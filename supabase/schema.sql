-- STJÄRNKLART – säker databas för bokningsförfrågningar
-- Kör hela filen i SQL Editor i projektet daimfxuhwloqatpmzpwf (Stjärnklart).
-- Kontrollera att detta INTE är BRF Umeälvens Supabase-projekt.

create table if not exists public.contact_requests (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  service text,
  message text not null,
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new','read','replied','closed')),
  contact_method text not null default 'E-post' check (contact_method in ('E-post','Telefon')),
  phone text,
  privacy_consent boolean not null default false
);
alter table public.contact_requests
  add column if not exists contact_method text not null default 'E-post',
  add column if not exists phone text,
  add column if not exists privacy_consent boolean not null default false;
alter table public.contact_requests enable row level security;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;

create or replace function public.is_stjarnklart_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()));
$$;
revoke all on function public.is_stjarnklart_admin() from public;
grant execute on function public.is_stjarnklart_admin() to authenticated;

revoke all on public.contact_requests from anon, authenticated;
grant insert (name, email, service, message, contact_method, phone, privacy_consent) on public.contact_requests to anon, authenticated;
grant select on public.contact_requests to authenticated;
grant update (status) on public.contact_requests to authenticated;

drop policy if exists "Anyone can submit a contact request" on public.contact_requests;
create policy "Anyone can submit a contact request" on public.contact_requests for insert to anon, authenticated
with check (
  char_length(trim(name)) between 1 and 120
  and char_length(trim(email)) between 3 and 254
  and char_length(trim(coalesce(message, ''))) between 0 and 5000
  and service is not null and char_length(trim(service)) between 1 and 120
  and status = 'new'
  and contact_method in ('E-post','Telefon')
  and (contact_method <> 'Telefon' or (phone is not null and char_length(trim(phone)) between 5 and 40))
  and privacy_consent is true
);
drop policy if exists "Stjärnklart admins can read requests" on public.contact_requests;
create policy "Stjärnklart admins can read requests" on public.contact_requests for select to authenticated
using (public.is_stjarnklart_admin());
drop policy if exists "Stjärnklart admins can update requests" on public.contact_requests;
create policy "Stjärnklart admins can update requests" on public.contact_requests for update to authenticated
using (public.is_stjarnklart_admin()) with check (public.is_stjarnklart_admin());

-- Ingen publik kan läsa, ändra eller radera förfrågningar.
-- Endast användare som lagts in i admin_users kan läsa och ändra status.
