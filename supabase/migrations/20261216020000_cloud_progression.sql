create table public.progression (
  user_id uuid primary key references auth.users(id) on delete cascade,
  focus_minutes bigint not null default 0 check (focus_minutes >= 0),
  completed_sessions bigint not null default 0 check (completed_sessions >= 0),
  rest_credits bigint not null default 0 check (rest_credits >= 0),
  retreat_points smallint not null default 0 check (retreat_points between 0 and 99),
  retreat_tokens bigint not null default 0 check (retreat_tokens >= 0),
  equipped_keepsake text,
  revision bigint not null default 0,
  updated_at timestamptz not null default now()
);

create table public.focus_sessions (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 140),
  kind text not null check (kind in ('work','break','retreat')),
  planned_minutes integer not null check (planned_minutes > 0),
  actual_ms bigint check (actual_ms >= 0),
  mission_id text check (char_length(mission_id) between 1 and 80),
  scene_id text not null check (char_length(scene_id) between 1 and 80),
  pause_mode text check (pause_mode in ('pausable','unpausable')),
  status text not null check (status in ('ready','running','paused','completed')),
  outcome text check (outcome in ('elapsed','ended')),
  source text not null check (source in ('web','chrome','legacy')),
  started_at timestamptz,
  ended_at timestamptz,
  deadline timestamptz,
  running_since timestamptz,
  remaining_ms bigint check (remaining_ms >= 0),
  is_current boolean not null default true,
  revision bigint not null default 0,
  receipt jsonb,
  equipped_keepsake text,
  primary key(user_id,id),
  check ((status = 'running') = (deadline is not null and running_since is not null)),
  check ((status = 'completed') = (outcome is not null and ended_at is not null)),
  check (status <> 'paused' or (pause_mode = 'pausable' and remaining_ms is not null)),
  check (source = 'legacy' or (pause_mode is not null and planned_minutes <= 240)),
  check (source <> 'legacy' or (status = 'completed' and not is_current and started_at is null and actual_ms is null))
);
create unique index focus_sessions_one_current on public.focus_sessions(user_id) where is_current;
create index focus_sessions_history on public.focus_sessions(user_id,ended_at desc,id) where status='completed';

create table public.user_keepsakes (
  user_id uuid not null references auth.users(id) on delete cascade,
  keepsake_id text not null check (keepsake_id in ('leaf','lantern','prism','compass','pennant')),
  unlocked_at timestamptz,
  primary key(user_id,keepsake_id)
);
alter table public.progression add foreign key(user_id,equipped_keepsake)
  references public.user_keepsakes(user_id,keepsake_id);

create table public.reward_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id text not null,
  reward_type text not null check (reward_type in ('xp','focus_minutes','rest_credits','retreat_progress','retreat_tokens')),
  amount bigint not null check (amount <> 0),
  operation_id uuid not null,
  recorded_at timestamptz not null default now(),
  foreign key(user_id,session_id) references public.focus_sessions(user_id,id) on delete cascade,
  unique(user_id,session_id,reward_type),
  unique(user_id,operation_id,reward_type)
);
create table public.guest_imports (
  import_id uuid primary key,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  version integer not null check (version=1),
  status text not null default 'imported' check (status='imported'),
  baseline jsonb not null,
  imported_at timestamptz not null default now()
);
create table flodoro_private.session_operations (
  user_id uuid not null references auth.users(id) on delete cascade,
  operation_id uuid not null,
  action text not null,
  primary key(user_id,operation_id)
);

do $$
declare name text;
begin
  foreach name in array array['progression','focus_sessions','user_keepsakes','reward_transactions','guest_imports']
  loop
    execute format('alter table public.%I enable row level security',name);
    execute format('revoke all on public.%I from public, anon, authenticated',name);
    execute format('grant select on public.%I to authenticated',name);
    execute format('create policy read_own on public.%I for select to authenticated using ((select auth.uid())=user_id)',name);
  end loop;
end $$;

create function flodoro_private.mission_matches(mission text, scene text)
returns boolean language sql immutable set search_path = '' as $$
  select case scene
    when 'greenhouse' then mission in ('quiet','fern','glass','lantern','supply')
    when 'study' then mission in ('notes','observatory','lantern','moonlit')
    when 'harbor' then mission in ('notes','workshop','tide','supply')
    else false end
$$;
revoke all on flodoro_private.session_operations from public, anon, authenticated;
revoke update (duration_min,duration_max,pause_mode,preferred_environment) on public.user_preferences from authenticated;

create function flodoro_private.eligible_keepsakes(sessions bigint, minutes bigint)
returns table(keepsake_id text)
language sql immutable set search_path = '' as $$
  select v.id from (values
    ('leaf',sessions >= 1), ('lantern',sessions*10+minutes >= 100),
    ('prism',sessions >= 3), ('compass',sessions*10+minutes >= 250), ('pennant',sessions >= 7)
  ) as v(id,eligible) where v.eligible
$$;

-- Called under the account progression row lock only.
create function flodoro_private.complete_session(owner_id uuid, at_time timestamptz)
returns void language plpgsql set search_path = '' as $$
declare
  s public.focus_sessions;
  p public.progression;
  earned integer;
  tokens integer;
  unlocked jsonb;
  result jsonb;
  award_id uuid := gen_random_uuid();
begin
  select * into s from public.focus_sessions where user_id=owner_id and is_current;
  if s.status is distinct from 'running' or s.deadline > at_time then return; end if;
  if s.kind='work' then
    select * into strict p from public.progression where user_id=owner_id;
    earned := s.planned_minutes;
    tokens := (p.retreat_points+earned)/100;
    with newly as (
      insert into public.user_keepsakes(user_id,keepsake_id,unlocked_at)
      select owner_id,k.keepsake_id,s.deadline
      from flodoro_private.eligible_keepsakes(p.completed_sessions+1,p.focus_minutes+earned) k
      on conflict do nothing returning keepsake_id
    )
    select coalesce(jsonb_agg(keepsake_id),'[]') into unlocked from newly;
    update public.progression set
      focus_minutes=p.focus_minutes+earned, completed_sessions=p.completed_sessions+1,
      rest_credits=p.rest_credits+earned, retreat_tokens=p.retreat_tokens+tokens,
      retreat_points=(p.retreat_points+earned)%100
    where user_id=owner_id;
    insert into public.reward_transactions(user_id,session_id,reward_type,amount,operation_id)
    select owner_id,s.id,v.kind,v.amount,award_id from (values
      ('xp',10+earned),('focus_minutes',earned),('rest_credits',earned),
      ('retreat_progress',earned),('retreat_tokens',tokens)
    ) v(kind,amount) where v.amount<>0;
    result := jsonb_build_object('sessionId',s.id,'xpBefore',p.completed_sessions*10+p.focus_minutes,
      'xpGained',10+earned,'unlockedIds',unlocked,
      'rest',jsonb_build_object('before',p.retreat_points,'earned',earned,'points',(p.retreat_points+earned)%100,'tokens',tokens),
      'credits',jsonb_build_object('earned',earned,'unlocked',p.rest_credits<15 and p.rest_credits+earned>=15));
  end if;
  update public.focus_sessions set status='completed', outcome='elapsed', ended_at=s.deadline,
    actual_ms=actual_ms+(extract(epoch from s.deadline-s.running_since)*1000)::bigint,
    deadline=null,running_since=null,remaining_ms=null,receipt=result,revision=revision+1
  where user_id=owner_id and id=s.id;
  update public.progression set revision=revision+1,updated_at=at_time where user_id=owner_id;
end $$;

create function flodoro_private.cloud_snapshot(owner_id uuid, at_time timestamptz, tz text, problem text)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'userId',owner_id,'serverNow',at_time,'error',problem,
    'progression',to_jsonb(p),
    'session',(select to_jsonb(s) from public.focus_sessions s where s.user_id=owner_id and s.is_current),
    'preferences',(select to_jsonb(u) from public.user_preferences u where u.user_id=owner_id),
    'keepsakes',coalesce((select jsonb_agg(k.keepsake_id order by k.keepsake_id) from public.user_keepsakes k where k.user_id=owner_id),'[]'),
    'importId',(select g.import_id from public.guest_imports g where g.user_id=owner_id),
    'hasProgress',p.completed_sessions>0 or exists(select 1 from public.focus_sessions s
      where s.user_id=owner_id and s.status<>'ready'),
    'history',coalesce((select jsonb_agg(to_jsonb(h) order by h.ended_at desc,h.id) from (
      select id,kind,mission_id,scene_id,outcome,planned_minutes,actual_ms,ended_at,source
      from public.focus_sessions where user_id=owner_id and status='completed'
      order by ended_at desc,id limit 50
    ) h),'[]'),
    'recentMissions',coalesce((select jsonb_agg(to_jsonb(m) order by m.stamp desc) from (
      select mission_id,scene_id,coalesce(started_at,ended_at) stamp from public.focus_sessions
      where user_id=owner_id and kind='work' and status<>'ready'
      order by coalesce(started_at,ended_at) desc limit 5
    ) m),'[]'),
    'days',coalesce((select jsonb_object_agg(d.focus_day,d.minutes) from (
      select (s.ended_at at time zone tz)::date as focus_day,sum(s.planned_minutes) as minutes
      from public.focus_sessions s where s.user_id=owner_id and s.kind='work' and s.outcome='elapsed'
        and s.ended_at>=(((at_time at time zone tz)::date-6)::timestamp at time zone tz)
      group by 1
    ) d),'{}')
  ) from public.progression p where p.user_id=owner_id
$$;

create function flodoro_private.import_guest(owner_id uuid, body jsonb)
returns text language plpgsql set search_path = '' as $$
declare
  import_key uuid := (body->>'importId')::uuid;
  items jsonb := body->'history';
  keepsakes jsonb := coalesce(body->'unlockedIds','[]');
  minutes bigint := (body->>'focusMinutes')::bigint;
  sessions bigint := (body->>'completedSessions')::bigint;
  credits bigint := (body->>'restCredits')::bigint;
  points integer := (body->>'retreatPoints')::integer;
  tokens bigint := (body->>'retreatTokens')::bigint;
  equipped text := body->>'equippedId';
  saved_key uuid;
begin
  select import_id into saved_key from public.guest_imports where user_id=owner_id;
  if saved_key is not null then
    return case when saved_key=import_key then null else 'account_has_progress' end;
  end if;
  if exists(select 1 from public.focus_sessions where user_id=owner_id and status<>'ready')
    or exists(select 1 from public.progression where user_id=owner_id and completed_sessions>0)
    then return 'account_has_progress'; end if;
  if import_key is null or body->>'version' is distinct from '1' or
    jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items)>50 or
    jsonb_typeof(keepsakes) is distinct from 'array' or jsonb_array_length(keepsakes)>5 or
    not coalesce(minutes between 0 and 100000000 and sessions between 0 and 1000000
      and sessions<=minutes and (sessions>0 or minutes=0)
      and credits between 0 and minutes and points between 0 and least(99,minutes)
      and tokens between 0 and minutes/100, false)
    then return 'invalid_import'; end if;
  if minutes=0 and jsonb_array_length(items)=0 then return 'empty_import'; end if;
  if exists(select 1 from jsonb_to_recordset(items) h(id text,minutes integer,outcome text,
    "finishedAt" bigint,"missionId" text,"sceneId" text)
    where not coalesce(char_length(h.id) between 1 and 128 and h.minutes between 1 and 100000000
      and h.outcome in ('elapsed','ended') and h."finishedAt" between 0 and (extract(epoch from now())*1000)::bigint+86400000
      and char_length(h."missionId") between 1 and 80 and char_length(h."sceneId") between 1 and 80,false))
    then return 'invalid_import'; end if;
  if exists(select 1 from jsonb_to_recordset(items) h(id text) group by h.id having count(*)>1)
    or sessions < (select count(*) from jsonb_to_recordset(items) h(outcome text) where h.outcome='elapsed')
    or minutes < (select coalesce(sum(h.minutes),0) from jsonb_to_recordset(items) h(minutes integer,outcome text) where h.outcome='elapsed')
    then return 'invalid_import'; end if;
  insert into public.guest_imports(import_id,user_id,version,baseline)
  values(import_key,owner_id,1,jsonb_build_object('minutes',minutes,'sessions',sessions,'credits',credits,
    'points',points,'tokens',tokens,'historyCount',jsonb_array_length(items)))
  on conflict do nothing;
  if not found then return 'import_already_used'; end if;
  insert into public.focus_sessions(user_id,id,kind,planned_minutes,mission_id,scene_id,status,outcome,source,ended_at,is_current)
  select owner_id,'legacy:'||h.id,'work',h.minutes,h."missionId",h."sceneId",'completed',h.outcome,'legacy',
    to_timestamp(h."finishedAt"/1000.0),false
  from jsonb_to_recordset(items) h(id text,minutes integer,outcome text,"finishedAt" bigint,"missionId" text,"sceneId" text);
  insert into public.user_keepsakes(user_id,keepsake_id)
  select owner_id,k.keepsake_id from (
    select keepsake_id from flodoro_private.eligible_keepsakes(sessions,minutes)
    union select value from jsonb_array_elements_text(keepsakes)
      where value in ('leaf','lantern','prism','compass','pennant')
  ) k on conflict do nothing;
  if not exists(select 1 from public.user_keepsakes where user_id=owner_id and keepsake_id=equipped) then equipped:=null; end if;
  update public.progression set focus_minutes=minutes,completed_sessions=sessions,rest_credits=credits,
    retreat_points=points,retreat_tokens=tokens,equipped_keepsake=equipped where user_id=owner_id;
  return null;
end $$;

create function public.cloud_session(
  p_user uuid, p_action text default 'sync', p_operation uuid default null,
  p_revision bigint default null, p_payload jsonb default '{}', p_timezone text default 'UTC'
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  s public.focus_sessions;
  p public.progression;
  pref public.user_preferences;
  at_time timestamptz;
  tz text := 'UTC';
  problem text;
  status_now text;
  source_platform text := coalesce(p_payload->>'source','web');
  from_minutes integer;
  to_minutes integer;
  chosen integer;
  price integer;
  left_ms bigint;
  mission text := p_payload#>>'{discovery,missionId}';
  scene text := p_payload#>>'{discovery,sceneId}';
  session_key text;
  equip text;
  prepare_new boolean := false;
begin
  if owner_id is null or p_user is distinct from owner_id then
    raise exception 'account mismatch' using errcode='42501';
  end if;
  if char_length(p_timezone)<=64 and exists(select 1 from pg_timezone_names where name=p_timezone) then tz:=p_timezone; end if;
  insert into public.progression(user_id) values(owner_id) on conflict do nothing;
  perform 1 from public.progression where user_id=owner_id for update;
  at_time:=clock_timestamp();
  perform flodoro_private.complete_session(owner_id,at_time);
  select * into strict p from public.progression where user_id=owner_id;
  select * into strict pref from public.user_preferences where user_id=owner_id;
  select * into s from public.focus_sessions where user_id=owner_id and is_current;
  status_now:=coalesce(s.status,'idle');
  from_minutes:=coalesce(pref.duration_min,25);
  to_minutes:=coalesce(pref.duration_max,55);

  if p_action='sync' then return flodoro_private.cloud_snapshot(owner_id,at_time,tz,null); end if;
  if p_operation is null or source_platform not in ('web','chrome') then
    return flodoro_private.cloud_snapshot(owner_id,at_time,tz,'invalid_operation');
  end if;
  if exists(select 1 from flodoro_private.session_operations where user_id=owner_id and operation_id=p_operation) then
    return flodoro_private.cloud_snapshot(owner_id,at_time,tz,null);
  end if;
  if p_payload ? 'notAfter' and (p_payload->>'notAfter')::bigint < (extract(epoch from at_time)*1000)::bigint then
    return flodoro_private.cloud_snapshot(owner_id,at_time,tz,'operation_expired');
  end if;
  if p_action='complete' then
    problem:=case when status_now='completed' and s.outcome='elapsed' and s.id=p_payload->>'sessionId'
      then null else 'not_elapsed' end;
    return flodoro_private.cloud_snapshot(owner_id,at_time,tz,problem);
  end if;
  if p_revision is distinct from p.revision then
    return flodoro_private.cloud_snapshot(owner_id,at_time,tz,'stale_revision');
  end if;

  case p_action
    when 'prepare','reroll','acknowledge' then
      if p_action='acknowledge' and status_now='completed' and s.id=p_payload->>'sessionId' then
        if coalesce((p_payload->>'prepareNext')::boolean,false)
          and not coalesce(flodoro_private.mission_matches(mission,scene),false) then
          problem:='invalid_mission';
        else
          update public.focus_sessions set is_current=false,revision=revision+1 where user_id=owner_id and id=s.id;
          prepare_new:=coalesce((p_payload->>'prepareNext')::boolean,false);
        end if;
      elsif p_action='prepare' and status_now in ('idle','ready')
        and coalesce(flodoro_private.mission_matches(mission,scene),false) then
        if status_now='idle' then prepare_new:=true;
        elsif coalesce((p_payload->>'replaceDiscovery')::boolean,false) then
          update public.focus_sessions set mission_id=mission,scene_id=scene,revision=revision+1 where user_id=owner_id and id=s.id;
        else problem:='invalid_transition'; end if;
      elsif p_action='reroll' and status_now='ready' then
        update public.focus_sessions set planned_minutes=floor(random()*(to_minutes-from_minutes+1))::integer+from_minutes,
          revision=revision+1 where user_id=owner_id and id=s.id;
      else problem:='invalid_transition'; end if;
    when 'set-range' then
      if status_now not in ('idle','ready') then problem:='invalid_transition';
      elsif p_payload->'range' is distinct from 'null'::jsonb
        and not coalesce(jsonb_typeof(p_payload#>'{range,min}')='number' and jsonb_typeof(p_payload#>'{range,max}')='number'
          and (p_payload#>>'{range,min}')::integer between 1 and 240
          and (p_payload#>>'{range,max}')::integer between (p_payload#>>'{range,min}')::integer and 240,false)
        then problem:='invalid_range';
      else
        update public.user_preferences set duration_min=(p_payload#>>'{range,min}')::smallint,
          duration_max=(p_payload#>>'{range,max}')::smallint where user_id=owner_id;
        if status_now='ready' and (from_minutes<>coalesce((p_payload#>>'{range,min}')::integer,25)
          or to_minutes<>coalesce((p_payload#>>'{range,max}')::integer,55)) then
          from_minutes:=coalesce((p_payload#>>'{range,min}')::integer,25);
          to_minutes:=coalesce((p_payload#>>'{range,max}')::integer,55);
          update public.focus_sessions set planned_minutes=floor(random()*(to_minutes-from_minutes+1))::integer+from_minutes,
            revision=revision+1 where user_id=owner_id and id=s.id;
        end if;
      end if;
    when 'set-mode' then
      if status_now not in ('idle','ready') or not coalesce(p_payload->>'mode' in ('pausable','unpausable'),false)
        then problem:='invalid_transition';
      else update public.user_preferences set pause_mode=p_payload->>'mode' where user_id=owner_id;
      end if;
    when 'set-environment' then
      scene:=p_payload->>'sceneId';
      if scene is not null and scene not in ('greenhouse','study','harbor') then problem:='invalid_mission';
      else
        update public.user_preferences set preferred_environment=scene where user_id=owner_id;
        if status_now='ready' and scene is not null then
          update public.focus_sessions set scene_id=scene, mission_id=case
            when flodoro_private.mission_matches(s.mission_id,scene) then s.mission_id
            when scene='greenhouse' then 'quiet' else 'notes' end, revision=revision+1
          where user_id=owner_id and id=s.id;
        end if;
      end if;
    when 'start-work' then
      if status_now<>'ready' or s.id is distinct from p_payload->>'sessionId'
        or s.planned_minutes is distinct from (p_payload->>'minutes')::integer
        or pref.pause_mode is distinct from p_payload->>'mode'
        or s.scene_id is distinct from p_payload#>>'{discovery,sceneId}'
        or s.mission_id is distinct from p_payload#>>'{discovery,missionId}'
        then problem:='invalid_transition';
      else
        chosen:=s.planned_minutes;
        update public.focus_sessions set status='running', started_at=at_time, running_since=at_time,
          deadline=at_time+make_interval(mins=>chosen),remaining_ms=chosen*60000,actual_ms=0,
          pause_mode=pref.pause_mode, source=source_platform,equipped_keepsake=p.equipped_keepsake,revision=revision+1
        where user_id=owner_id and id=s.id;
      end if;
    when 'pause','resume','reset','end' then
      if status_now not in ('running','paused') or s.id is distinct from p_payload->>'sessionId'
        or (p_action<>'end' and s.pause_mode<>'pausable')
        or (p_action='pause' and status_now<>'running') or (p_action='resume' and status_now<>'paused')
        or (p_action='reset' and s.kind<>'work') then problem:='invalid_transition';
      elsif p_action='resume' then
        update public.focus_sessions set status='running',running_since=at_time,
          deadline=at_time+s.remaining_ms*interval '1 millisecond',revision=revision+1 where user_id=owner_id and id=s.id;
      else
        left_ms:=case when status_now='running' then greatest(1,(extract(epoch from s.deadline-at_time)*1000)::bigint)
          else s.remaining_ms end;
        update public.focus_sessions set
          actual_ms=actual_ms+case when status_now='running' then greatest(0,(extract(epoch from at_time-s.running_since)*1000)::bigint) else 0 end,
          status=case when p_action='end' then 'completed' else 'paused' end,
          outcome=case when p_action='end' then 'ended' end,ended_at=case when p_action='end' then at_time end,
          deadline=null,running_since=null,remaining_ms=case when p_action='reset' then s.planned_minutes*60000
            when p_action='pause' then left_ms end,revision=revision+1 where user_id=owner_id and id=s.id;
      end if;
    when 'start-break','start-rest' then
      chosen:=case when p_action='start-rest' then 20 else (p_payload->>'minutes')::integer end;
      price:=case when p_action='start-rest' then 1 else chosen*3 end;
      scene:=case when p_action='start-rest' then 'rest-retreat'
        else coalesce(s.scene_id,p_payload->>'sceneId',pref.preferred_environment,'greenhouse') end;
      if not coalesce(
        (status_now in ('idle','ready') and p_payload->>'resultId' is null)
        or (status_now='completed' and s.kind='work' and s.outcome='elapsed' and s.id=p_payload->>'resultId'),false)
        or (p_action='start-break' and not coalesce(chosen between 5 and 15 and scene in ('greenhouse','study','harbor'),false))
        then problem:='invalid_transition';
      elsif (p_action='start-break' and p.rest_credits<price) or (p_action='start-rest' and p.retreat_tokens<1)
        then problem:='insufficient_balance';
      else
        delete from public.focus_sessions where user_id=owner_id and id=s.id and status='ready';
        update public.focus_sessions set is_current=false,revision=revision+1 where user_id=owner_id and id=s.id;
        session_key:=gen_random_uuid()::text;
        insert into public.focus_sessions(user_id,id,kind,planned_minutes,actual_ms,scene_id,pause_mode,
          status,source,started_at,running_since,deadline,remaining_ms)
        values(owner_id,session_key,case when p_action='start-rest' then 'retreat' else 'break' end,
          chosen,0,scene,'pausable','running',source_platform,at_time,at_time,at_time+make_interval(mins=>chosen),chosen*60000);
        update public.progression set rest_credits=rest_credits-case when p_action='start-break' then price else 0 end,
          retreat_tokens=retreat_tokens-case when p_action='start-rest' then 1 else 0 end where user_id=owner_id;
        insert into public.reward_transactions(user_id,session_id,reward_type,amount,operation_id)
        values(owner_id,session_key,case when p_action='start-rest' then 'retreat_tokens' else 'rest_credits' end,-price,p_operation);
      end if;
    when 'equip-keepsake' then
      equip:=p_payload->>'id';
      if status_now not in ('idle','ready') or (equip is not null and not exists(
        select 1 from public.user_keepsakes where user_id=owner_id and keepsake_id=equip)) then problem:='invalid_transition';
      else update public.progression set equipped_keepsake=equip where user_id=owner_id; end if;
    when 'import-guest' then
      problem:=flodoro_private.import_guest(owner_id,p_payload);
    else problem:='invalid_operation';
  end case;

  if problem is null then
    if prepare_new then
      insert into public.focus_sessions(user_id,id,kind,planned_minutes,mission_id,scene_id,pause_mode,status,source)
      values(owner_id,gen_random_uuid()::text,'work',floor(random()*(to_minutes-from_minutes+1))::integer+from_minutes,
        mission,scene,pref.pause_mode,'ready',source_platform);
    end if;
    insert into flodoro_private.session_operations(user_id,operation_id,action) values(owner_id,p_operation,p_action);
    update public.progression set revision=revision+1,updated_at=at_time where user_id=owner_id;
  end if;
  return flodoro_private.cloud_snapshot(owner_id,at_time,tz,problem);
end $$;

revoke all on function public.cloud_session(uuid,text,uuid,bigint,jsonb,text) from public, anon, authenticated;
grant execute on function public.cloud_session(uuid,text,uuid,bigint,jsonb,text) to authenticated;

create function flodoro_private.has_active_plus(owner_id uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists(select 1 from public.entitlements where user_id=owner_id and plan='plus' and status='active'
    and (access_expires_at is null or access_expires_at>now()))
$$;
revoke all on all functions in schema flodoro_private from public, anon, authenticated;
