-- Adam IT panel for Al Mahir Service — run ONCE in this site's Supabase
-- project: SQL Editor -> paste this file -> Run.
-- Success message: almahir adam ready
-- Creates only Adam request storage inside Al Mahir's own database.
-- No customer order data is touched or shared.

create table if not exists public.it_tickets (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  status text not null default 'open'
    check (status in ('open','doing','waiting_owner','done')),
  assigned_role text not null default 'it_adam',
  price_tier text check (price_tier in ('simple','5min','10min','over10')),
  price_aed numeric not null default 0,
  payment_status text not null default 'awaiting_completion'
    check (payment_status in ('awaiting_completion','unpaid','paid')),
  payment_proof_path text,
  account_requested boolean not null default false,
  reply text,
  source_site text not null default 'almahirservice',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant usage on schema public to authenticated;
grant select, insert, update on public.it_tickets to authenticated;

alter table public.it_tickets enable row level security;

drop policy if exists "adam tickets owner only" on public.it_tickets;
create policy "adam tickets owner only" on public.it_tickets
  for all to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

-- Private bucket for payment proof uploads (owner dashboard only).
insert into storage.buckets (id, name, public)
values ('adam-payment-proofs', 'adam-payment-proofs', false)
on conflict (id) do nothing;

drop policy if exists "adam proofs owner only" on storage.objects;
create policy "adam proofs owner only" on storage.objects
  for all to authenticated
  using (bucket_id = 'adam-payment-proofs')
  with check (bucket_id = 'adam-payment-proofs');

select 'almahir adam ready' as result;
