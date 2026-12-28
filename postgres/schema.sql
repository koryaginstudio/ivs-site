-- PostgreSQL 17, Debian 13. Сайт ходит в эти таблицы напрямую.
create table if not exists ivs_content (
  id smallint primary key check (id = 1),
  version bigint not null default 0,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object')
);

create table if not exists ivs_admin_directory (
  id smallint primary key check (id = 1),
  version bigint not null default 0,
  data jsonb not null default '{"users":[],"sessions":[],"attempts":{}}'::jsonb,
  check (jsonb_typeof(data->'users') = 'array' and jsonb_typeof(data->'sessions') = 'array')
);

insert into ivs_content (id) values (1) on conflict (id) do nothing;
insert into ivs_admin_directory (id) values (1) on conflict (id) do nothing;

-- Пользователь сайта должен читать и писать обе таблицы, даже если схему применил другой владелец.
grant select, insert, update on ivs_content, ivs_admin_directory to current_user;
