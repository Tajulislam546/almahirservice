-- Al Mahir Adam fix — run ONCE in Al Mahir Supabase: SQL Editor -> paste -> Run.
-- Success message: almahir adam fix ready
-- Fixes: permission denied for table it_tickets (missing grants).

grant usage on schema public to authenticated;
grant select, insert, update on public.it_tickets to authenticated;

alter table public.it_tickets enable row level security;

drop policy if exists "adam tickets owner only" on public.it_tickets;
create policy "adam tickets owner only" on public.it_tickets
  for all to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

select 'almahir adam fix ready' as result;
