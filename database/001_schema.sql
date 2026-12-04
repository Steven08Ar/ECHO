-- ECHO: esquema PostgreSQL (compatible con Supabase). Se puede ejecutar varias veces.
create table if not exists users (
  id            bigint generated always as identity primary key,
  email         text not null unique,
  nombre        text not null,
  password_hash text not null,
  created_at    timestamptz not null default now()
);

create table if not exists objects (
  id             bigint generated always as identity primary key,
  codigo         text not null unique,          -- va dentro del QR: /o/{codigo}
  nombre         text not null,
  marca          text,
  modelo         text,
  descripcion    text,
  created_at     timestamptz not null default now()
);

create table if not exists object_permissions (
  user_id   bigint not null references users(id) on delete cascade,
  object_id bigint not null references objects(id) on delete cascade,
  rol       text not null check (rol in ('propietario','tecnico','autorizado')),
  primary key (user_id, object_id)
);

-- Memoria episodica. Solo se insertan eventos confirmados por una persona.
create table if not exists events (
  id          bigint generated always as identity primary key,
  object_id   bigint not null references objects(id) on delete cascade,
  fecha       date not null,
  tipo        text not null check (tipo in ('compra','uso','falla','mantenimiento')),
  descripcion text not null,
  costo       numeric(12,2) check (costo >= 0),
  autor_id    bigint references users(id) on delete set null,
  rol_autor   text not null,
  origen      text not null default 'manual' check (origen in ('manual','ia')),
  publico     boolean not null default false,   -- visible para visitantes del QR
  created_at  timestamptz not null default now()
);
create index if not exists events_object_fecha on events (object_id, fecha desc);

-- Conocimiento estatico: fragmentos del manual.
create table if not exists manual_chunks (
  id        bigint generated always as identity primary key,
  object_id bigint not null references objects(id) on delete cascade,
  fuente    text not null,                      -- nombre del documento
  seccion   text not null,                      -- p. ej. pagina o titulo
  contenido text not null
);
create index if not exists manual_chunks_fts
  on manual_chunks using gin (to_tsvector('spanish', contenido));

-- En Supabase las tablas de "public" quedan expuestas por su API REST.
-- Con RLS activo y sin politicas, solo el backend (dueno de las tablas) las usa.
alter table users              enable row level security;
alter table objects            enable row level security;
alter table object_permissions enable row level security;
alter table events             enable row level security;
alter table manual_chunks      enable row level security;
