begin;
set local search_path = public, extensions;
select plan(36);

insert into auth.users(id,email,email_confirmed_at) values
 ('a1200000-0000-4000-8000-000000000001','sync-a@example.test',now()),
 ('a1200000-0000-4000-8000-000000000002','sync-b@example.test',now()),
 ('a1200000-0000-4000-8000-000000000003','sync-c@example.test',now());
insert into auth.sessions(id,user_id) values
 ('d1200000-0000-4000-8000-000000000001','a1200000-0000-4000-8000-000000000001'),
 ('d1200000-0000-4000-8000-000000000002','a1200000-0000-4000-8000-000000000002'),
 ('d1200000-0000-4000-8000-000000000003','a1200000-0000-4000-8000-000000000003');

create function public.test_cloud(op text, args jsonb default '{}', rev bigint default null,
  opid uuid default gen_random_uuid()) returns jsonb language sql as $$
  select public.cloud_session(auth.uid(),op,opid,coalesce(rev,(select revision from public.progression)),args)
$$;
create function public.test_current() returns jsonb language sql as $$
  select jsonb_build_object('sessionId',id,'minutes',planned_minutes,'mode',pause_mode,
    'discovery',jsonb_build_object('missionId',mission_id,'sceneId',scene_id))
  from public.focus_sessions where is_current
$$;
grant execute on function public.test_cloud(text,jsonb,bigint,uuid),public.test_current() to authenticated;

set local role anon;
select throws_ok($$select public.cloud_session('a1200000-0000-4000-8000-000000000001')$$,'42501',null,'guest RPC denied');
reset role;
set local role authenticated;
set local "request.jwt.claim.sub"='a1200000-0000-4000-8000-000000000001';
set local "request.jwt.claims" = '{"session_id":"d1200000-0000-4000-8000-000000000001"}';
select is(test_cloud('sync')#>>'{progression,focus_minutes}','0','empty account');
select is(test_cloud('set-mode','{"mode":"unpausable","notAfter":1}')->>'error','operation_expired','expired offline request cannot change state');
select is(test_cloud('import-guest','{"importId":"b1200000-0000-4000-8000-000000000001","version":1,"focusMinutes":0,"completedSessions":0,"restCredits":0,"retreatPoints":0,"retreatTokens":0,"history":[]}')->>'error','empty_import','empty import rejected');
select is(test_cloud('start-break','{"minutes":5}')->>'error','insufficient_balance','cannot spend unavailable credits');
select is(test_cloud('set-range','{"range":{"min":1,"max":1}}')->>'error',null,'validated whole-minute range');
select is(test_cloud('prepare','{"discovery":{"missionId":"quiet","sceneId":"greenhouse"}}')#>>'{session,planned_minutes}','1','server issues equal-bound draft');
select is(test_cloud('start-work',test_current(),null,'c1200000-0000-4000-8000-000000000001')#>>'{session,status}','running','start revealed server draft');
select is(test_cloud('start-work',test_current(),0)->>'error','stale_revision','old start revision rejected');
select is(test_cloud('complete',test_current())->>'error','not_elapsed','cannot claim early completion');
select is(test_cloud('start-work',test_current(),0,'c1200000-0000-4000-8000-000000000001')->>'error',null,'lost start response replays safely');
select is(test_cloud('pause',test_current())#>>'{session,status}','paused','pausable work pauses');
select is(test_cloud('resume',test_current(),0)->>'error','stale_revision','stale resume rejected');
select is(test_cloud('resume',test_current())#>>'{session,status}','running','valid resume');
select throws_ok($$update public.progression set rest_credits=100$$,'42501',null,'client cannot set reward balances');
select throws_ok($$update public.focus_sessions set deadline=now()$$,'42501',null,'client cannot rewrite deadline');

reset role;
update public.progression set retreat_points=99
where user_id='a1200000-0000-4000-8000-000000000001';
update public.focus_sessions set running_since=clock_timestamp()-interval '61 seconds',
  deadline=clock_timestamp()-interval '1 second'
where user_id='a1200000-0000-4000-8000-000000000001' and is_current;
set local role authenticated;
select is(test_cloud('sync')#>>'{session,outcome}','elapsed','server reconciles elapsed work');
select is(test_cloud('sync')#>>'{session,receipt,xpGained}','11','XP formula uses server duration');
select is(test_cloud('complete',test_current())#>>'{progression,rest_credits}','1','duplicate reconciliation awards one credit');
select is(test_cloud('sync')#>>'{progression,retreat_points}','0','retreat milestone carries the remainder');
select is(test_cloud('sync')#>>'{progression,retreat_tokens}','1','retreat token unlocks once');
select is((select count(*) from public.reward_transactions),5::bigint,'unique ledger rows for completed work');
select is((select count(*) from public.user_keepsakes where keepsake_id='leaf'),1::bigint,'first keepsake awarded');
select is(test_cloud('import-guest','{"importId":"b1200000-0000-4000-8000-000000000003"}')->>'error','account_has_progress','nonempty account kept intact');
select is(test_cloud('acknowledge',test_current())->>'error',null,'acknowledge result');
select is(test_cloud('set-mode','{"mode":"unpausable"}')->>'error',null,'account preference changes');
select is(test_cloud('prepare','{"discovery":{"missionId":"quiet","sceneId":"greenhouse"}}')->>'error',null,'prepare challenge');
select is(test_cloud('start-work',test_current())#>>'{session,pause_mode}','unpausable','pause policy locked');
select is(test_cloud('pause',test_current())->>'error','invalid_transition','unpausable rejects pause');
select is(test_cloud('end',test_current())#>>'{progression,focus_minutes}','1','early exit earns nothing');

set local "request.jwt.claim.sub"='a1200000-0000-4000-8000-000000000002';
set local "request.jwt.claims" = '{"session_id":"d1200000-0000-4000-8000-000000000002"}';
select is((select count(*) from public.focus_sessions),0::bigint,'B cannot read A history');
select throws_ok($$select public.cloud_session('a1200000-0000-4000-8000-000000000001')$$,'42501',null,'B cannot address A via RPC');
select is(test_cloud('sync')#>>'{progression,focus_minutes}','0','B starts independently');
select is(test_cloud('import-guest','{"version":1,"importId":"b1200000-0000-4000-8000-000000000002","focusMinutes":870,"completedSessions":28,"restCredits":19,"retreatPoints":70,"retreatTokens":2,"history":[{"id":"short-history","minutes":25,"outcome":"elapsed","finishedAt":1760000000000,"missionId":"quiet","sceneId":"greenhouse"}]}')#>>'{progression,focus_minutes}','870','legacy lifetime aggregate survives truncated history');
select is(test_cloud('start-break','{"minutes":6}')#>>'{progression,rest_credits}','1','previously spent credits and exact break charge preserved');
select is(test_cloud('start-break','{"minutes":5}')->>'error','invalid_transition','concurrent break slot unavailable');
reset role;
select * from finish();
rollback;
