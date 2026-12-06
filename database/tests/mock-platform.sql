-- Disposable PostgreSQL CI only. Mock interfaces, NOT a Supabase authentication server.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create schema storage;
create schema extensions;
create table auth.users(id uuid primary key,email_confirmed_at timestamptz,email text,raw_user_meta_data jsonb,created_at timestamptz default now(),last_sign_in_at timestamptz,is_anonymous boolean default false,banned_until timestamptz);
create table auth.identities(user_id uuid not null references auth.users(id),provider text not null);
create table auth.sessions(id uuid primary key,user_id uuid not null references auth.users(id));
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
create function auth.uid() returns uuid language sql stable as $$select nullif(auth.jwt()->>'sub','')::uuid$$;
grant usage on schema auth,storage,public to anon,authenticated,service_role;
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text not null,name text not null,unique(bucket_id,name));
alter table storage.objects enable row level security;
grant select,insert on storage.objects to authenticated;
grant select on storage.objects to service_role;
