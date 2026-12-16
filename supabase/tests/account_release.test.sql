begin;
set local search_path = public, extensions;
select plan(24);

insert into auth.users(id,email,email_confirmed_at) values
 ('a1300000-0000-4000-8000-000000000001','release-a@example.test',now()),
 ('a1300000-0000-4000-8000-000000000002','release-b@example.test',now());
insert into auth.sessions(id,user_id,created_at) values
 ('d1300000-0000-4000-8000-000000000001','a1300000-0000-4000-8000-000000000001',now()),
 ('d1300000-0000-4000-8000-000000000002','a1300000-0000-4000-8000-000000000001',now()-interval '6 minutes'),
 ('d1300000-0000-4000-8000-000000000003','a1300000-0000-4000-8000-000000000002',now());
insert into auth.mfa_amr_claims(id,session_id,authentication_method,created_at,updated_at)
select gen_random_uuid(),id,'password',now(),now() from auth.sessions
where id::text like 'd1300000-%';

insert into public.focus_sessions(user_id,id,kind,planned_minutes,mission_id,scene_id,status,outcome,source,ended_at,is_current)
select 'a1300000-0000-4000-8000-000000000001',lpad(n::text,3,'0'),'work',37,
 'quiet','greenhouse','completed','elapsed','legacy',now()-interval '1 hour',false
from generate_series(1,60) n;

set local role anon;
select throws_ok($$select public.export_account('a1300000-0000-4000-8000-000000000001')$$,'42501',null,'guest export denied');
select throws_ok($$select public.delete_account('a1300000-0000-4000-8000-000000000001','DELETE')$$,'42501',null,'guest deletion denied');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub"='a1300000-0000-4000-8000-000000000001';
set local "request.jwt.claims"='{"session_id":"d1300000-0000-4000-8000-000000000001"}';
select is(public.export_account(auth.uid())#>>'{profile,email}','release-a@example.test','export contains own profile');
select is(jsonb_array_length(public.export_account(auth.uid())->'sessions'),60,'export includes complete history');
select ok(not public.export_account(auth.uid()) ?| array['password','access_token','refresh_token','identities','operations'],'export excludes auth and internal operations');
select throws_ok($$select public.export_account('a1300000-0000-4000-8000-000000000002')$$,'42501',null,'another account cannot be exported');
select throws_ok($$select public.account_history('a1300000-0000-4000-8000-000000000002',null,null)$$,'42501',null,'another account history cannot be paginated');
select is(jsonb_array_length(public.account_history(auth.uid(),null,null,200)->'items'),50,'page size capped');
select is(public.account_history(auth.uid(),now()-interval '1 hour','050',20)#>>'{items,0,id}','051','cursor handles equal timestamps without overlap');
select is(public.account_history(auth.uid(),now()-interval '1 hour','050',20)->>'hasMore','false','final page marker');
select is(public.cloud_session(auth.uid())->>'userId',auth.uid()::text,'live account may sync');
select is(public.cloud_session(auth.uid(),p_known_revision=>(select revision from public.progression))->>'unchanged','true','same revision gets compact reply');
select throws_ok($$select flodoro_private.set_membership(auth.uid(),'plus','active',null)$$,'42501',null,'client cannot grant membership');
select throws_ok($$select public.delete_account('a1300000-0000-4000-8000-000000000002','DELETE')$$,'42501',null,'cannot delete another account');
select throws_ok($$select public.delete_account(auth.uid(),'delete')$$,'42501',null,'delete requires explicit confirmation');

set local "request.jwt.claims"='{"session_id":"d1300000-0000-4000-8000-000000000002"}';
select is(public.delete_account(auth.uid(),'DELETE'),'reauthenticate','delete requires recent password authentication');
set local "request.jwt.claims"='{"session_id":"d1300000-0000-4000-8000-000000000001"}';
select public.cloud_session(auth.uid(),'prepare',gen_random_uuid(),(select revision from progression),
 '{"discovery":{"missionId":"quiet","sceneId":"greenhouse"}}') as draft \gset
select public.cloud_session(auth.uid(),'start-work',gen_random_uuid(),(select revision from progression),
 jsonb_build_object('sessionId',(:'draft'::jsonb)#>>'{session,id}','minutes',(:'draft'::jsonb)#>'{session,planned_minutes}',
 'mode',(:'draft'::jsonb)#>>'{session,pause_mode}','discovery',jsonb_build_object('missionId','quiet','sceneId','greenhouse'))) as started \gset
select is(public.delete_account(auth.uid(),'DELETE'),'active_session','delete is blocked during account work');
select public.cloud_session(auth.uid(),'end',gen_random_uuid(),(select revision from progression),
 jsonb_build_object('sessionId',(:'started'::jsonb)#>>'{session,id}')) as ended \gset
select is(public.delete_account(auth.uid(),'DELETE'),'deleted','confirmed owner deletes live account');
select is(public.delete_account(auth.uid(),'DELETE'),'deleted','lost response can be retried');
select is((select count(*) from public.profiles),0::bigint,'old JWT cannot read a profile');
select throws_ok($$select public.cloud_session(auth.uid())$$,'42501',null,'old JWT cannot access cloud RPC');
reset role;

select is((select count(*) from auth.users where id='a1300000-0000-4000-8000-000000000001'),0::bigint,'auth account removed');
select is((select count(*) from public.focus_sessions where user_id='a1300000-0000-4000-8000-000000000001'),0::bigint,'owned history cascades');

set local role service_role;
select lives_ok($$select flodoro_private.set_membership('a1300000-0000-4000-8000-000000000002','plus','canceled',now()+interval '1 day')$$,'server writer accepts canceled with expiry');
reset role;
select * from finish();
rollback;
