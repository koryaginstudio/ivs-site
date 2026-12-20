create table public.ivs_content (
  id smallint primary key check (id=1),
  version bigint not null default 0,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data)='object')
);
alter table public.ivs_content enable row level security;
revoke all on public.ivs_content from public, anon, authenticated;
grant select,update on public.ivs_content to service_role;
insert into public.ivs_content(id) values(1);
