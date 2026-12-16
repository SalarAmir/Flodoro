create schema flodoro_private;
revoke all on schema flodoro_private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (
    display_name is null or (
      display_name = btrim(display_name) and char_length(display_name) between 1 and 60
    )
  ),
  timezone text check (
    timezone is null or (
      timezone = btrim(timezone) and char_length(timezone) between 1 and 64
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  duration_min smallint,
  duration_max smallint,
  pause_mode text not null default 'pausable' check (pause_mode in ('pausable', 'unpausable')),
  preferred_environment text check (preferred_environment in ('greenhouse', 'study', 'harbor')),
  revision integer not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now(),
  constraint duration_range check (
    (duration_min is null and duration_max is null) or (
      duration_min is not null and duration_max is not null
      and duration_min >= 1 and duration_max <= 240 and duration_min <= duration_max
    )
  )
);

create table public.entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'plus')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  access_expires_at timestamptz check (plan <> 'free' or access_expires_at is null),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.entitlements enable row level security;

revoke all on public.profiles, public.user_preferences, public.entitlements from public, anon, authenticated;
grant select on public.profiles, public.user_preferences, public.entitlements to authenticated;
grant update (display_name, timezone) on public.profiles to authenticated;
grant update (duration_min, duration_max, pause_mode, preferred_environment)
  on public.user_preferences to authenticated;
grant select, insert, update, delete on public.profiles, public.user_preferences, public.entitlements to service_role;

create policy profiles_read_own on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy preferences_read_own on public.user_preferences
  for select to authenticated using ((select auth.uid()) = user_id);
create policy preferences_update_own on public.user_preferences
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy entitlements_read_own on public.entitlements
  for select to authenticated using ((select auth.uid()) = user_id);

create function flodoro_private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create function flodoro_private.advance_preference_revision() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create trigger set_profile_updated_at before update on public.profiles
  for each row execute function flodoro_private.set_updated_at();
create trigger set_entitlement_updated_at before update on public.entitlements
  for each row execute function flodoro_private.set_updated_at();
create trigger advance_preference_revision before update on public.user_preferences
  for each row execute function flodoro_private.advance_preference_revision();

create function flodoro_private.initialize_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  insert into public.user_preferences (user_id) values (new.id) on conflict (user_id) do nothing;
  insert into public.entitlements (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function flodoro_private.set_updated_at(),
  flodoro_private.advance_preference_revision(), flodoro_private.initialize_account()
  from public, anon, authenticated;

create trigger initialize_flodoro_account after insert on auth.users
  for each row execute function flodoro_private.initialize_account();

-- Fill only missing rows if this migration is used with existing Auth accounts.
insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;
insert into public.user_preferences (user_id) select id from auth.users on conflict (user_id) do nothing;
insert into public.entitlements (user_id) select id from auth.users on conflict (user_id) do nothing;
