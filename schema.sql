create table public.thelatecomer_progress (
 reader uuid primary key, page smallint not null check(page between 0 and 417)
);
alter table public.thelatecomer_progress enable row level security;
revoke all on public.thelatecomer_progress from public, anon, authenticated;
grant select, insert, update on public.thelatecomer_progress to anon;
create policy browser_progress on public.thelatecomer_progress for all to anon
using (reader::text = (select current_setting('request.headers', true)::json ->> 'x-reader'))
with check (reader::text = (select current_setting('request.headers', true)::json ->> 'x-reader'));
create table public.thelatecomer_notes (
 id uuid primary key, reader uuid not null, page smallint not null check(page between 1 and 417),
 note text not null check(length(trim(note)) between 1 and 20000),
 created_at timestamptz not null default now()
);
create index thelatecomer_reader on public.thelatecomer_notes(reader,page);
alter table public.thelatecomer_notes enable row level security;
revoke all on public.thelatecomer_notes from public, anon, authenticated;
grant select, insert, update, delete on public.thelatecomer_notes to anon;
create policy browser_notes on public.thelatecomer_notes for all to anon
using (reader = (select (current_setting('request.headers', true)::json ->> 'x-reader')::uuid))
with check (reader = (select (current_setting('request.headers', true)::json ->> 'x-reader')::uuid));
