-- Auth session liveness, bounded history, account lifecycle, and membership.
create function flodoro_private.live_account_session()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.sessions s join auth.users u on u.id=s.user_id
    where s.id = nullif(auth.jwt()->>'session_id','')::uuid and s.user_id = auth.uid()
      and (s.not_after is null or s.not_after > now())
      and u.email_confirmed_at is not null
  )
$$;
revoke all on function flodoro_private.live_account_session() from public, anon, authenticated;
grant usage on schema flodoro_private to authenticated;
grant execute on function flodoro_private.live_account_session() to authenticated;

-- JWTs can outlive a logout or deletion. Sensitive Data API policies also require a live session.
alter policy profiles_read_own on public.profiles
  using ((select auth.uid())=id and (select flodoro_private.live_account_session()));
alter policy profiles_update_own on public.profiles
  using ((select auth.uid())=id and (select flodoro_private.live_account_session()))
  with check ((select auth.uid())=id and (select flodoro_private.live_account_session()));
alter policy preferences_read_own on public.user_preferences
  using ((select auth.uid())=user_id and (select flodoro_private.live_account_session()));
alter policy entitlements_read_own on public.entitlements
  using ((select auth.uid())=user_id and (select flodoro_private.live_account_session()));
do $$
declare name text;
begin
  foreach name in array array['progression','focus_sessions','user_keepsakes','reward_transactions','guest_imports']
  loop
    execute format('alter policy read_own on public.%I using ((select auth.uid())=user_id and (select flodoro_private.live_account_session()))',name);
  end loop;
end $$;

alter function public.cloud_session(uuid,text,uuid,bigint,jsonb,text) set schema flodoro_private;
revoke all on function flodoro_private.cloud_session(uuid,text,uuid,bigint,jsonb,text) from public, anon, authenticated;
create function public.cloud_session(
  p_user uuid, p_action text default 'sync', p_operation uuid default null,
  p_revision bigint default null, p_payload jsonb default '{}', p_timezone text default 'UTC',
  p_known_revision bigint default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare at_time timestamptz := clock_timestamp();
begin
  if auth.uid() is distinct from p_user or not flodoro_private.live_account_session() then
    raise exception 'account session is unavailable' using errcode='42501';
  end if;
  if p_action='sync' and p_known_revision is not null
    and exists(select 1 from public.progression where user_id=p_user and revision=p_known_revision)
    and not exists(select 1 from public.focus_sessions
      where user_id=p_user and is_current and status='running' and deadline<=at_time) then
    return jsonb_build_object('userId',p_user,'serverNow',at_time,'unchanged',true);
  end if;
  return flodoro_private.cloud_session(p_user,p_action,p_operation,p_revision,p_payload,p_timezone);
end $$;
revoke all on function public.cloud_session(uuid,text,uuid,bigint,jsonb,text,bigint) from public, anon, authenticated;
grant execute on function public.cloud_session(uuid,text,uuid,bigint,jsonb,text,bigint) to authenticated;

create index focus_sessions_recent_work on public.focus_sessions
  (user_id,(coalesce(started_at,ended_at)) desc) where kind='work' and status<>'ready';
create index focus_sessions_daily_work on public.focus_sessions(user_id,ended_at)
  include (planned_minutes) where kind='work' and outcome='elapsed';

create function public.account_history(p_user uuid, p_before timestamptz, p_after_id text, p_size integer default 20)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare page_size integer := least(50,greatest(1,coalesce(p_size,20)));
begin
  if p_user is distinct from auth.uid() or not flodoro_private.live_account_session() then
    raise exception 'account session is unavailable' using errcode='42501';
  end if;
  if (p_before is null) <> (p_after_id is null) then
    raise exception 'invalid history cursor' using errcode='22023';
  end if;
  return (
    with page as (
      select id,kind,mission_id,scene_id,outcome,planned_minutes,actual_ms,ended_at,source
      from public.focus_sessions
      where user_id=p_user and status='completed'
        and (p_before is null or (ended_at<=p_before and (ended_at<p_before or id>p_after_id)))
      order by ended_at desc,id
      limit page_size+1
    )
    select jsonb_build_object(
      'items',coalesce((select jsonb_agg(to_jsonb(row) order by ended_at desc,id) from (
        select * from page order by ended_at desc,id limit page_size
      ) row),'[]'),
      'hasMore',(select count(*)>page_size from page)
    )
  );
end $$;
revoke all on function public.account_history(uuid,timestamptz,text,integer) from public, anon, authenticated;
grant execute on function public.account_history(uuid,timestamptz,text,integer) to authenticated;

create function public.export_account(p_user uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if p_user is distinct from auth.uid() or not flodoro_private.live_account_session() then
    raise exception 'account session is unavailable' using errcode='42501';
  end if;
  return jsonb_build_object(
    'format','flodoro-account','version',1,'exportedAt',clock_timestamp(),
    'profile',(select jsonb_build_object('email',u.email,'displayName',p.display_name,
      'timezone',p.timezone,'createdAt',p.created_at,'updatedAt',p.updated_at)
      from auth.users u join public.profiles p on p.id=u.id where u.id=p_user),
    'preferences',(select to_jsonb(p)-'user_id'-'revision' from public.user_preferences p where user_id=p_user),
    'sessions',coalesce((select jsonb_agg(to_jsonb(s) order by s.started_at desc nulls last,s.id) from (
      select id,kind,planned_minutes,actual_ms,mission_id,scene_id,pause_mode,
        status,outcome,source,started_at,ended_at,deadline,remaining_ms,equipped_keepsake
      from public.focus_sessions where user_id=p_user and status<>'ready'
    ) s),'[]'),
    'progression',(select to_jsonb(p)-'user_id'-'revision' from public.progression p where user_id=p_user),
    'keepsakes',coalesce((select jsonb_agg(to_jsonb(k)-'user_id' order by k.keepsake_id)
      from public.user_keepsakes k where user_id=p_user),'[]'),
    'rewardTransactions',coalesce((select jsonb_agg(to_jsonb(r)-'id'-'user_id'-'operation_id' order by r.id)
      from public.reward_transactions r where user_id=p_user),'[]'),
    'guestImport',(select jsonb_build_object('version',g.version,'baseline',g.baseline,'importedAt',g.imported_at)
      from public.guest_imports g where user_id=p_user),
    'membership',(select to_jsonb(e)-'user_id' from public.entitlements e where user_id=p_user)
  );
end $$;
revoke all on function public.export_account(uuid) from public, anon, authenticated;
grant execute on function public.export_account(uuid) to authenticated;

create function public.delete_account(p_expected_user uuid, p_confirmation text)
returns text language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid();
begin
  if owner_id is null or p_expected_user is distinct from owner_id or p_confirmation is distinct from 'DELETE' then
    raise exception 'account deletion is unavailable' using errcode='42501';
  end if;
  -- The still-valid signed subject permits an idempotent retry after a lost response.
  if not exists(select 1 from auth.users where id=owner_id) then return 'deleted'; end if;
  if not flodoro_private.live_account_session() or not exists (
    select 1 from auth.sessions s join auth.mfa_amr_claims a on a.session_id=s.id
    where s.user_id=owner_id and s.id=nullif(auth.jwt()->>'session_id','')::uuid
      and s.created_at>=clock_timestamp()-interval '5 minutes'
      and a.authentication_method='password'
  ) then return 'reauthenticate'; end if;
  -- Share the timer mutation lock. A concurrent delete can remove the FK
  -- before this insert waits, so recheck the signed subject on FK failure.
  begin
    insert into public.progression(user_id) values(owner_id) on conflict do nothing;
  exception when foreign_key_violation then
    if not exists(select 1 from auth.users where id=owner_id) then return 'deleted'; end if;
    raise;
  end;
  perform 1 from public.progression where user_id=owner_id for update;
  if not exists(select 1 from auth.users where id=owner_id) then return 'deleted'; end if;
  if not flodoro_private.live_account_session() then return 'reauthenticate'; end if;
  perform flodoro_private.complete_session(owner_id,clock_timestamp());
  if exists(select 1 from public.focus_sessions where user_id=owner_id and is_current and status in ('running','paused')) then
    return 'active_session';
  end if;
  delete from auth.users where id=owner_id;
  return 'deleted';
end $$;
revoke all on function public.delete_account(uuid,text) from public, anon, authenticated;
grant execute on function public.delete_account(uuid,text) to authenticated;

alter table public.entitlements drop constraint entitlements_status_check;
alter table public.entitlements add constraint entitlements_status_check
  check (status in ('active','inactive','revoked','canceled') and (status<>'canceled' or access_expires_at is not null));
create or replace function flodoro_private.has_active_plus(owner_id uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists(select 1 from public.entitlements where user_id=owner_id and plan='plus'
    and status in ('active','canceled') and (access_expires_at is null or access_expires_at>now()))
$$;

create function flodoro_private.set_membership(owner_id uuid, next_plan text, next_status text, expires timestamptz)
returns void language sql set search_path = '' as $$
  insert into public.entitlements(user_id,plan,status,access_expires_at)
  values(owner_id,next_plan,next_status,expires)
  on conflict(user_id) do update set plan=excluded.plan,status=excluded.status,access_expires_at=excluded.access_expires_at
$$;
revoke all on function flodoro_private.set_membership(uuid,text,text,timestamptz) from public, anon, authenticated;
grant usage on schema flodoro_private to service_role;
grant execute on function flodoro_private.set_membership(uuid,text,text,timestamptz) to service_role;
