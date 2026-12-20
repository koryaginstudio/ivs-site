-- Только серверный ключ. У браузерных ролей нет доступа даже к чтению.
create table if not exists public.ivs_admin_directory (
  id smallint primary key check (id=1),
  version bigint not null default 0,
  data jsonb not null default '{"users":[],"sessions":[],"attempts":{}}'::jsonb,
  check (jsonb_typeof(data->'users')='array' and jsonb_typeof(data->'sessions')='array')
);
alter table public.ivs_admin_directory enable row level security;
revoke all on public.ivs_admin_directory from public, anon, authenticated;
grant select, update on public.ivs_admin_directory to service_role;
insert into public.ivs_admin_directory (id) values (1) on conflict (id) do nothing;
