-- ScoutZone · reglas de seguridad (RLS) de la primera versión
-- Decisión del grupo: cualquiera puede VER y CREAR, nadie puede EDITAR ni BORRAR.
-- tutor_legal, representa y mensaje siguen cerradas (datos personales y privados).

-- Lectura pública
create policy "lectura publica" on public.jugadores       for select to anon, authenticated using (true);
create policy "lectura publica" on public.club            for select to anon, authenticated using (true);
create policy "lectura publica" on public.plaza           for select to anon, authenticated using (true);
create policy "lectura publica" on public.video           for select to anon, authenticated using (true);
create policy "lectura publica" on public.trayectoria     for select to anon, authenticated using (true);
create policy "lectura publica" on public.solicita_prueba for select to anon, authenticated using (true);

-- Alta pública (sin edición ni borrado)
create policy "alta publica" on public.jugadores       for insert to anon, authenticated with check (true);
create policy "alta publica" on public.club            for insert to anon, authenticated with check (true);
create policy "alta publica" on public.plaza           for insert to anon, authenticated with check (true);
create policy "alta publica" on public.video           for insert to anon, authenticated with check (true);
create policy "alta publica" on public.trayectoria     for insert to anon, authenticated with check (true);
-- Una solicitud nueva siempre entra como "Pendiente": el resultado lo pondrá el club más adelante.
create policy "alta publica" on public.solicita_prueba for insert to anon, authenticated
  with check (resultado is null or resultado = 'Pendiente');
