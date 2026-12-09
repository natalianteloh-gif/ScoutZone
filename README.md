# ScoutZone

ScoutZone conecta a deportistas con clubes: fichas de jugadores con vídeos y trayectoria, plazas abiertas de los clubes y solicitudes de prueba.

Web publicada: https://scoutzone.natalianteloh.workers.dev

## Estructura

- `index.html`, `styles.css`, `app.js`: la app (una sola página, sin compilación). Cloudflare publica la raíz del repositorio.
- `vendor/`: librería oficial de Supabase (`@supabase/supabase-js` 2.120.0), incluida para no depender de un CDN.
- `supabase/migrations/`: esquema de la base de datos (a partir del modelo entidad-correspondencia) y reglas de seguridad.

## Cómo funciona

- **Cuentas**: registro e inicio de sesión con correo y contraseña (Supabase Auth). Al registrarte eliges *deportista* o *club* y creas tu ficha.
- **Deportistas**: ficha con deporte, posición y nivel, vídeos y trayectoria; se apuntan a plazas y ven sus pruebas.
- **Clubes**: publican y cierran plazas, buscan jugadores, los citan a pruebas y ponen fecha y resultado.
- **Chat**: mensajes entre un club y un jugador, en tiempo real.

## Seguridad

La clave de `app.js` es la clave pública (*publishable*) de Supabase. Lo que puede hacer cada cuenta lo deciden las reglas RLS de `supabase/migrations/`:

- Todo el mundo ve jugadores, clubes, plazas, vídeos y trayectorias.
- Cada cuenta solo crea y edita su ficha, sus vídeos, su trayectoria o sus plazas.
- Las pruebas solo las ven el jugador y el club implicados; el resultado solo lo pone el club.
- Los mensajes solo los ven sus dos participantes.
- `tutor_legal` y `representa` siguen cerradas.
