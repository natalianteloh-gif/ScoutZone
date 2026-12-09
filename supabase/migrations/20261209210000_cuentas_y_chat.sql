-- ScoutZone · cuentas de usuario (jugador o club) y chat
-- Cada ficha de jugador y de club queda vinculada a la cuenta que la crea.
-- Cada cuenta solo puede editar lo suyo; el chat solo lo ven sus dos participantes.

-- 1. Vincular fichas con cuentas (las fichas antiguas quedan sin dueño)
alter table public.jugadores add column user_id uuid unique references auth.users(id) on delete set null default auth.uid();
alter table public.club      add column user_id uuid unique references auth.users(id) on delete set null default auth.uid();

-- 2. Funciones de ayuda: DNI / CIF de la cuenta que está usando la app
create or replace function public.mi_dni() returns text
language sql stable security definer set search_path = '' as $$
  select dni_jugador from public.jugadores where user_id = (select auth.uid())
$$;
create or replace function public.mi_cif() returns text
language sql stable security definer set search_path = '' as $$
  select cif_club from public.club where user_id = (select auth.uid())
$$;
create or replace function public.es_mi_plaza(p_codigo bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.plaza p join public.club c on c.cif_club = p.cif_club
                 where p.codigo_plaza = p_codigo and c.user_id = (select auth.uid()))
$$;
revoke execute on function public.mi_dni(), public.mi_cif(), public.es_mi_plaza(bigint) from public, anon;
grant execute on function public.mi_dni(), public.mi_cif(), public.es_mi_plaza(bigint) to authenticated;

-- 3-7. Se reescriben las políticas de la primera versión (alter, sin borrar) y se añaden las nuevas.
-- Jugadores y clubes: todos los ven; cada cuenta crea y edita solo su ficha
alter policy "alta publica" on public.jugadores rename to "crear mi ficha";
alter policy "crear mi ficha" on public.jugadores to authenticated with check (user_id = (select auth.uid()));
create policy "editar mi ficha" on public.jugadores for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
alter policy "alta publica" on public.club rename to "crear mi club";
alter policy "crear mi club" on public.club to authenticated with check (user_id = (select auth.uid()));
create policy "editar mi club" on public.club for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Vídeos y trayectoria: solo el jugador dueño
alter policy "alta publica" on public.video rename to "subir mis videos";
alter policy "subir mis videos" on public.video to authenticated with check (dni_jugador = (select public.mi_dni()));
create policy "borrar mis videos" on public.video for delete to authenticated using (dni_jugador = (select public.mi_dni()));
alter policy "alta publica" on public.trayectoria rename to "añadir mi trayectoria";
alter policy "añadir mi trayectoria" on public.trayectoria to authenticated with check (dni_jugador = (select public.mi_dni()));
create policy "editar mi trayectoria" on public.trayectoria for update to authenticated using (dni_jugador = (select public.mi_dni())) with check (dni_jugador = (select public.mi_dni()));

-- Plazas: solo el club dueño las publica y edita
alter policy "alta publica" on public.plaza rename to "publicar mis plazas";
alter policy "publicar mis plazas" on public.plaza to authenticated with check (cif_club = (select public.mi_cif()));
create policy "editar mis plazas" on public.plaza for update to authenticated using (cif_club = (select public.mi_cif())) with check (cif_club = (select public.mi_cif()));

-- Pruebas: las ven el jugador y el club implicados
alter policy "lectura publica" on public.solicita_prueba rename to "ver mis pruebas";
alter policy "ver mis pruebas" on public.solicita_prueba to authenticated
  using (dni_jugador = (select public.mi_dni()) or public.es_mi_plaza(codigo_plaza));
-- el jugador se apunta (siempre Pendiente) o el club cita a un jugador a una de sus plazas
alter policy "alta publica" on public.solicita_prueba rename to "pedir o citar prueba";
alter policy "pedir o citar prueba" on public.solicita_prueba to authenticated
  with check (
    (dni_jugador = (select public.mi_dni()) and coalesce(resultado, 'Pendiente') = 'Pendiente')
    or public.es_mi_plaza(codigo_plaza)
  );
-- solo el club pone el resultado y la fecha
create policy "club evalua prueba" on public.solicita_prueba for update to authenticated
  using (public.es_mi_plaza(codigo_plaza)) with check (public.es_mi_plaza(codigo_plaza));

-- 8. Chat: solo sus dos participantes lo leen; cada uno escribe con su propio rol
create policy "ver mis mensajes" on public.mensaje for select to authenticated
  using (dni_jugador = (select public.mi_dni()) or cif_club = (select public.mi_cif()));
create policy "enviar mensaje" on public.mensaje for insert to authenticated
  with check (
    (remitente = 'jugador' and dni_jugador = (select public.mi_dni()))
    or (remitente = 'club' and cif_club = (select public.mi_cif()))
  );
create index on public.mensaje (dni_jugador, cif_club, fecha_hora);

-- 9. Mensajes en tiempo real
alter publication supabase_realtime add table public.mensaje;
