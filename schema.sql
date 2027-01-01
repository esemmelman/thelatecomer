create table public.thelatecomer_progress (
 reader uuid primary key, page smallint not null check(page between 0 and 417)
);
alter table public.thelatecomer_progress enable row level security;
revoke all on public.thelatecomer_progress from public, anon, authenticated;
grant select, insert, update on public.thelatecomer_progress to anon;
create policy browser_progress on public.thelatecomer_progress for all to anon
using (reader::text = (select current_setting('request.headers', true)::json ->> 'x-reader'))
with check (reader::text = (select current_setting('request.headers', true)::json ->> 'x-reader'));
