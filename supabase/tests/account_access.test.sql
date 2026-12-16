begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
grant usage on schema extensions to anon, authenticated;
select plan(21);

insert into auth.users (id,email,email_confirmed_at) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'alder@example.test',now()),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'birch@example.test',now());
insert into auth.sessions(id,user_id) values
 ('daaaaaaa-0000-4000-8000-000000000001','aaaaaaaa-0000-4000-8000-000000000001'),
 ('dbbbbbbb-0000-4000-8000-000000000002','bbbbbbbb-0000-4000-8000-000000000002');

select is((select count(*) from public.profiles where id in (
  'aaaaaaaa-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002'
)), 2::bigint, 'Auth initializes both profiles');

set local role anon;
select throws_ok('select * from public.profiles', '42501', null, 'guests cannot read profiles');
select throws_ok('select * from public.user_preferences', '42501', null, 'guests cannot read preferences');
select throws_ok('select * from public.entitlements', '42501', null, 'guests cannot read entitlements');
select throws_ok($$update public.profiles set display_name = 'Guest'$$, '42501', null, 'guests cannot write profiles');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" = 'aaaaaaaa-0000-4000-8000-000000000001';
set local "request.jwt.claims" = '{"session_id":"daaaaaaa-0000-4000-8000-000000000001"}';
select results_eq('select id from public.profiles', $$values ('aaaaaaaa-0000-4000-8000-000000000001'::uuid)$$, 'A reads only their own profile');
select results_eq('select user_id from public.user_preferences', $$values ('aaaaaaaa-0000-4000-8000-000000000001'::uuid)$$, 'A reads only their own preferences');
select results_eq('select user_id, plan from public.entitlements',
  $$values ('aaaaaaaa-0000-4000-8000-000000000001'::uuid, 'free'::text)$$, 'A reads only their own free plan');
select lives_ok($$update public.profiles set display_name = 'Alder'$$, 'A can update their display name');
select is_empty($$update public.profiles set display_name = 'Other' where id = 'bbbbbbbb-0000-4000-8000-000000000002' returning id$$, 'A cannot update B’s profile');
select throws_ok($$update public.user_preferences set pause_mode = 'unpausable' where user_id = 'bbbbbbbb-0000-4000-8000-000000000002'$$, '42501', null, 'A cannot update preferences directly');
select throws_ok($$update public.profiles set id = 'bbbbbbbb-0000-4000-8000-000000000002'$$, '42501', null, 'user cannot change profile ownership');
select is(public.cloud_session(auth.uid(),'set-range',gen_random_uuid(),0,'{"range":{"min":18}}')->>'error','invalid_range','partial range rejected');
select is(public.cloud_session(auth.uid(),'set-range',gen_random_uuid(),0,'{"range":{"min":41,"max":40}}')->>'error','invalid_range','inverted range rejected');
select is(public.cloud_session(auth.uid(),'set-range',gen_random_uuid(),0,'{"range":{"min":37,"max":37}}')->>'error',null,'equal whole-minute bounds are valid');
select is((select revision from public.user_preferences), 1, 'server increments revision');
select throws_ok('update public.user_preferences set revision = 0', '42501', null, 'clients cannot set revision');
select throws_ok($$update public.entitlements set plan = 'plus'$$, '42501', null, 'user cannot upgrade their own plan');
select throws_ok('delete from public.entitlements', '42501', null, 'user cannot delete entitlements');
select throws_ok('select flodoro_private.initialize_account()', '42501', null, 'account initializer is internal');

set local "request.jwt.claim.sub" = 'bbbbbbbb-0000-4000-8000-000000000002';
set local "request.jwt.claims" = '{"session_id":"dbbbbbbb-0000-4000-8000-000000000002"}';
select results_eq('select id, display_name from public.profiles',
  $$values ('bbbbbbbb-0000-4000-8000-000000000002'::uuid, null::text)$$, 'B cannot see A’s profile change');

reset role;
select * from finish();
rollback;
