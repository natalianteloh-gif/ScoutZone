# ScoutZone

ScoutZone conecta a deportistas con clubes: fichas de jugadores con vídeos y trayectoria, plazas abiertas de los clubes y solicitudes de prueba.

Web publicada: https://scoutzone.natalianteloh.workers.dev

## Estructura

- `index.html`, `styles.css`, `app.js`: la app (una sola página, sin compilación). Cloudflare publica la raíz del repositorio.
- `vendor/`: librería oficial de Supabase (`@supabase/supabase-js` 2.120.0), incluida para no depender de un CDN.
- `supabase/migrations/`: esquema de la base de datos (a partir del modelo entidad-correspondencia) y reglas de seguridad.

## Pantallas (primera versión)

| Pantalla | Qué hace | Tablas |
|---|---|---|
| Inicio | Presentación y contadores | jugadores, club, plaza, solicita_prueba |
| Jugadores | Buscar por nombre, posición y nivel; crear ficha | jugadores, video |
| Ficha de jugador | Vídeos, trayectoria y pruebas; añadir vídeo y temporada | jugadores, video, trayectoria, solicita_prueba |
| Plazas | Filtrar por deporte, posición y estado; solicitar prueba con el DNI | plaza, club, solicita_prueba |
| Clubes / ficha de club | Registrar club, ver y publicar plazas | club, plaza |
| Pruebas | Todas las solicitudes con su resultado | solicita_prueba, jugadores, plaza, club |

## Seguridad

La clave de `app.js` es la clave pública (*publishable*) de Supabase: puede estar en el repositorio. Lo que se puede hacer lo deciden las reglas RLS de `supabase/migrations/20261209190000_scoutzone_politicas_v1.sql`:

- Cualquiera puede **ver y crear** jugadores, clubes, plazas, vídeos, trayectorias y solicitudes de prueba.
- Nadie puede **editar ni borrar** desde la app.
- `tutor_legal`, `representa` y `mensaje` están **cerradas**.
