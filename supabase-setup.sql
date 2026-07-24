-- Run this once in Supabase Dashboard -> SQL Editor -> New Query -> Run
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  rating int2 not null,
  comment text not null,
  name text not null,
  email text not null
);

alter table public.feedback enable row level security;

create policy "Allow public insert"
  on public.feedback
  for insert
  to anon
  with check (true);
