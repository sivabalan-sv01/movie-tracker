create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  role text not null default 'user' check (role in ('admin', 'user')),
  approved boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, role, approved)
  values (new.id, lower(new.email), 'user', false)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  watched boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  watched_on timestamptz
);

create index if not exists movies_user_id_created_at_idx
  on public.movies (user_id, created_at desc);

create or replace function public.is_admin(user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users
    where id = user_id
      and role = 'admin'
      and approved = true
  );
$$;

grant execute on function public.is_admin(uuid) to authenticated;

alter table public.users enable row level security;
alter table public.movies enable row level security;

drop policy if exists "users_select_own_profile" on public.users;
create policy "users_select_own_profile"
on public.users
for select
to authenticated
using (auth.uid() = id);

drop policy if exists "admins_select_all_users" on public.users;
create policy "admins_select_all_users"
on public.users
for select
to authenticated
using (public.is_admin(auth.uid()));

drop policy if exists "users_insert_own_profile" on public.users;
create policy "users_insert_own_profile"
on public.users
for insert
to authenticated
with check (
  auth.uid() = id
  and role = 'user'
  and approved = false
);

drop policy if exists "admins_update_users" on public.users;
create policy "admins_update_users"
on public.users
for update
to authenticated
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

drop policy if exists "users_select_own_movies" on public.movies;
create policy "users_select_own_movies"
on public.movies
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "users_insert_own_movies" on public.movies;
create policy "users_insert_own_movies"
on public.movies
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "users_update_own_movies" on public.movies;
create policy "users_update_own_movies"
on public.movies
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "users_delete_own_movies" on public.movies;
create policy "users_delete_own_movies"
on public.movies
for delete
to authenticated
using (auth.uid() = user_id);

comment on table public.users is 'Application user profile rows tied to Supabase auth users.';
comment on table public.movies is 'Private movie rows owned by one approved user.';
