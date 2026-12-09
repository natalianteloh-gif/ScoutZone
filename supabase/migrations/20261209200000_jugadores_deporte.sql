-- Añade el deporte del jugador para elegir primero el deporte y después la posición.
-- La posición queda vacía en los deportes que no la usan (tenis, atletismo…).
alter table public.jugadores add column deporte text;
create index on public.jugadores (deporte);
