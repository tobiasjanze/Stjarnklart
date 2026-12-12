-- Stjärnklart: start-schema
-- Kör i Supabase SQL Editor i projektet Stjärnklart (inte BRF-projektet).
create table if not exists public.contact_requests (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  service text,
  message text not null,
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new','read','replied','closed'))
);

alter table public.contact_requests enable row level security;

-- Besökare kan skicka förfrågningar, men inte läsa dem.
drop policy if exists "Anyone can submit a contact request" on public.contact_requests;
create policy "Anyone can submit a contact request"
on public.contact_requests for insert
to anon, authenticated
with check (
  char_length(name) between 1 and 120
  and char_length(email) between 3 and 254
  and char_length(message) between 1 and 5000
);

-- Ingen SELECT/UPDATE/DELETE-policy för besökare.
-- Administrativ hantering ska senare byggas med autentisering och en skyddad adminvy.


-- Utöka befintlig kontakt-tabell för kontaktpreferens och telefon.
alter table public.contact_requests
  add column if not exists contact_method text not null default 'E-post',
  add column if not exists phone text;

-- Publika besökare får endast skicka giltiga förfrågningar.
drop policy if exists "Anyone can submit a contact request" on public.contact_requests;
create policy "Anyone can submit a contact request"
on public.contact_requests for insert
to anon, authenticated
with check (
  char_length(name) between 1 and 120
  and char_length(email) between 3 and 254
  and char_length(message) between 1 and 5000
  and contact_method in ('E-post','Telefon')
  and (contact_method <> 'Telefon' or (phone is not null and char_length(phone) between 5 and 40))
);
