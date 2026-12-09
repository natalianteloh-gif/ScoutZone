-- ScoutZone: esquema inicial a partir del modelo E-C
-- Entidades -> tablas; REPRESENTA y SOLICITA PRUEBA -> tablas propias;
-- SUBE, TIENE, PUBLICA, INTERCAMBIA (1:N) -> foránea propagada al lado N.

create table public.tutor_legal (
  dni_tutor   text primary key,
  nombre      text not null,
  telefono    text,
  email       text
);

create table public.jugadores (
  dni_jugador        text primary key,
  nombre_apellidos   text not null,
  fecha_nacimiento   date,
  posicion           text,
  nivel              text,
  foto_perfil        text
);

create table public.club (
  cif_club          text primary key,
  nombre_club       text not null,
  ciudad            text,
  anio_fundacion    integer,
  escudo            text,
  cuota             numeric(10,2)
);

-- REPRESENTA (TUTOR LEGAL 1 : N JUGADORES): clave = DNI del jugador
create table public.representa (
  dni_jugador  text primary key references public.jugadores(dni_jugador) on delete cascade,
  dni_tutor    text not null references public.tutor_legal(dni_tutor) on delete cascade
);

-- SUBE (JUGADORES 1 : N VÍDEO)
create table public.video (
  codigo_video   bigint generated always as identity primary key,
  dni_jugador    text not null references public.jugadores(dni_jugador) on delete cascade,
  titulo         text not null,
  tipo_jugada    text,
  duracion       integer check (duracion is null or duracion >= 0)  -- en segundos
);

-- TIENE (JUGADORES 1 : N TRAYECTORIA)
create table public.trayectoria (
  codigo_trayectoria  bigint generated always as identity primary key,
  dni_jugador         text not null references public.jugadores(dni_jugador) on delete cascade,
  temporada           text,
  club                text,
  categoria           text
);

-- PUBLICA (CLUB 1 : N PLAZA)
create table public.plaza (
  codigo_plaza      bigint generated always as identity primary key,
  cif_club          text not null references public.club(cif_club) on delete cascade,
  posicion_buscada  text,
  equipo            text,
  estado            text,
  deporte           text
);

-- SOLICITA PRUEBA (JUGADORES M : N PLAZA)
create table public.solicita_prueba (
  codigo_plaza  bigint not null references public.plaza(codigo_plaza) on delete cascade,
  dni_jugador   text not null references public.jugadores(dni_jugador) on delete cascade,
  fecha         date,
  resultado     text,
  primary key (codigo_plaza, dni_jugador)
);

-- INTERCAMBIA (JUGADORES 1 : N MENSAJE y CLUB 1 : N MENSAJE)
create table public.mensaje (
  codigo_mensaje  bigint generated always as identity primary key,
  dni_jugador     text not null references public.jugadores(dni_jugador) on delete cascade,
  cif_club        text not null references public.club(cif_club) on delete cascade,
  fecha_hora      timestamptz not null default now(),
  texto           text not null,
  remitente       text not null check (remitente in ('jugador', 'club'))
);

-- Índices para las foráneas
create index on public.representa (dni_tutor);
create index on public.video (dni_jugador);
create index on public.trayectoria (dni_jugador);
create index on public.plaza (cif_club);
create index on public.solicita_prueba (dni_jugador);
create index on public.mensaje (dni_jugador);
create index on public.mensaje (cif_club);

-- Seguridad: RLS activado en todas las tablas (sin políticas = cerradas a la API pública)
alter table public.tutor_legal     enable row level security;
alter table public.jugadores       enable row level security;
alter table public.club            enable row level security;
alter table public.representa      enable row level security;
alter table public.video           enable row level security;
alter table public.trayectoria     enable row level security;
alter table public.plaza           enable row level security;
alter table public.solicita_prueba enable row level security;
alter table public.mensaje         enable row level security;
