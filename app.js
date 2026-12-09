// ScoutZone · primera versión
// App de una sola página (sin compilación) conectada a Supabase.
// La clave "publishable" es pública por diseño: la seguridad la ponen las reglas RLS de la base de datos.
// La librería de Supabase va incluida en /vendor (se carga antes en index.html).
const { createClient } = window.supabase;

const SUPABASE_URL = "https://dxabavraahtltkvvjzxg.supabase.co";
const SUPABASE_KEY = "sb_publishable_AR5VuSwve1f9zsTw1AR_8w_nlfZK0mT";
const db = createClient(SUPABASE_URL, SUPABASE_KEY);

const NIVELES = ["Iniciación", "Amateur", "Regional", "Nacional", "Profesional"];
// Deportes y sus posiciones. Una lista vacía significa que en ese deporte no se marca posición.
const POSICIONES_POR_DEPORTE = {
  "Fútbol": ["Portero", "Defensa central", "Lateral", "Mediocentro", "Mediapunta", "Extremo", "Delantero"],
  "Fútbol sala": ["Portero", "Cierre", "Ala", "Pívot", "Universal"],
  "Baloncesto": ["Base", "Escolta", "Alero", "Ala-pívot", "Pívot"],
  "Balonmano": ["Portero", "Central", "Lateral", "Extremo", "Pivote"],
  "Voleibol": ["Colocador", "Opuesto", "Central", "Receptor", "Líbero"],
  "Rugby": ["Pilier", "Talonador", "Segunda línea", "Tercera línea", "Medio melé", "Apertura", "Centro", "Ala", "Zaguero"],
  "Hockey hierba": ["Portero", "Defensa", "Centrocampista", "Delantero"],
  "Hockey patines": ["Portero", "Defensa", "Delantero"],
  "Hockey hielo": ["Portero", "Defensa", "Centro", "Ala"],
  "Waterpolo": ["Portero", "Boya", "Defensa", "Extremo", "Lateral"],
  "Béisbol": ["Lanzador", "Receptor", "Primera base", "Segunda base", "Tercera base", "Campocorto", "Jardinero"],
  "Sóftbol": ["Lanzador", "Receptor", "Primera base", "Segunda base", "Tercera base", "Campocorto", "Jardinero"],
  "Fútbol americano": ["Quarterback", "Running back", "Receptor", "Línea ofensiva", "Línea defensiva", "Linebacker", "Defensive back", "Pateador"],
  "Fútbol playa": ["Portero", "Defensa", "Ala", "Pívot"],
  "Vóley playa": ["Bloqueador", "Defensor"],
  "Lacrosse": ["Portero", "Defensa", "Centrocampista", "Ataque"],
  "Ultimate": ["Handler", "Cutter"],
  "Atletismo": [], "Natación": [], "Tenis": [], "Pádel": [], "Tenis de mesa": [], "Bádminton": [],
  "Ciclismo": [], "Triatlón": [], "Gimnasia artística": [], "Gimnasia rítmica": [], "Golf": [],
  "Boxeo": [], "Judo": [], "Kárate": [], "Taekwondo": [], "Lucha": [], "Esgrima": [],
  "Escalada": [], "Surf": [], "Remo": [], "Piragüismo": [], "Vela": [], "Patinaje": [], "Esquí": [],
  "Tiro con arco": [], "Hípica": [], "Halterofilia": [], "Crossfit": [],
};
const DEPORTES = Object.keys(POSICIONES_POR_DEPORTE).sort((a, b) => a.localeCompare(b, "es"));
const posicionesDe = (deporte) => POSICIONES_POR_DEPORTE[deporte] || [];

// Enlaza un desplegable de deporte con el de posición: solo muestra las posiciones de ese deporte
// y oculta la posición cuando el deporte no la usa. "wrap" es el elemento que se oculta.
function enlazaDeportePosicion(selDeporte, selPosicion, wrap, placeholder, onChange) {
  const actualizar = () => {
    const lista = posicionesDe(selDeporte.value);
    selPosicion.innerHTML = opts(lista, "", placeholder);
    selPosicion.disabled = lista.length === 0;
    wrap.hidden = selDeporte.value !== "" && lista.length === 0;
    if (!selDeporte.value) { selPosicion.disabled = true; wrap.hidden = false; }
  };
  selDeporte.addEventListener("change", () => { actualizar(); onChange?.(); });
  actualizar();
}
const ESTADOS_PLAZA = ["Abierta", "Cerrada"];
const RESULTADOS = ["Pendiente", "Apto", "No apto"];

const app = document.getElementById("app");

// ---------- utilidades ----------
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const opts = (list, selected = "", placeholder) =>
  (placeholder !== undefined ? `<option value="">${esc(placeholder)}</option>` : "") +
  list.map((o) => `<option ${o === selected ? "selected" : ""}>${esc(o)}</option>`).join("");
const fecha = (d) => (d ? new Date(d).toLocaleDateString("es-ES") : "—");
const edad = (d) => {
  if (!d) return null;
  const n = new Date(d), h = new Date();
  let e = h.getFullYear() - n.getFullYear();
  if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) e--;
  return e;
};
const iniciales = (n) => esc((n || "?").split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase());
const avatar = (j) => j.foto_perfil
  ? `<img class="avatar" src="${esc(j.foto_perfil)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'avatar',textContent:'${iniciales(j.nombre_apellidos)}'}))">`
  : `<span class="avatar">${iniciales(j.nombre_apellidos)}</span>`;
const duracion = (s) => (s == null ? "" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
const resultadoTag = (r) => `<span class="tag ${r === "Apto" ? "ok" : r === "No apto" ? "bad" : "warn"}">${esc(r || "Pendiente")}</span>`;

function toast(msg, bad = false) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = "show" + (bad ? " bad" : "");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.className = ""), 3200);
}

// Traduce los errores de Supabase/Postgres a algo comprensible.
function explicaError(error) {
  if (!error) return "";
  if (error.code === "42501") return "La base de datos no permite esta acción todavía (reglas de seguridad).";
  if (error.code === "23505") return "Ya existe un registro con esa clave (DNI, CIF o solicitud repetida).";
  if (error.code === "23503") return "Falta un dato relacionado: revisa que el DNI o CIF exista.";
  return error.message || "Error desconocido";
}

async function q(promise) {
  const { data, error } = await promise;
  if (error) throw error;
  return data;
}

function formData(form) {
  const out = {};
  for (const [k, v] of new FormData(form)) out[k] = String(v).trim() === "" ? null : String(v).trim();
  return out;
}

// Envía un formulario: bloquea el botón, inserta y avisa.
function onSubmit(form, handler) {
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    if (btn) btn.disabled = true;
    try {
      await handler(formData(form));
    } catch (err) {
      console.error(err);
      toast(explicaError(err), true);
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}

const errorBox = (err) => `<div class="error"><b>No se han podido cargar los datos.</b><br>${esc(explicaError(err))}</div>`;

// ---------- vistas ----------
async function vistaInicio() {
  const contar = async (t) => (await db.from(t).select("*", { count: "exact", head: true })).count ?? "—";
  app.innerHTML = `
    <section class="hero">
      <h1>Que los clubes te encuentren.</h1>
      <p>ScoutZone conecta a deportistas con clubes. Crea tu ficha, sube tus mejores jugadas y apúntate a pruebas.
      Si eres un club, publica tus plazas abiertas, busca jugadores por posición y nivel, y cítalos a una prueba.</p>
      <div class="row">
        <a class="btn" href="#/jugadores/nuevo">Crear mi ficha</a>
        <a class="btn ghost" href="#/plazas">Ver plazas abiertas</a>
        <a class="btn ghost" href="#/clubes/nuevo">Soy un club</a>
      </div>
    </section>
    <div class="stats" id="stats"><div class="stat"><b>…</b><span>Cargando</span></div></div>`;
  const [j, c, p, s] = await Promise.all(["jugadores", "club", "plaza", "solicita_prueba"].map(contar));
  document.getElementById("stats").innerHTML = `
    <div class="stat"><b>${j}</b><span>Jugadores</span></div>
    <div class="stat"><b>${c}</b><span>Clubes</span></div>
    <div class="stat"><b>${p}</b><span>Plazas</span></div>
    <div class="stat"><b>${s}</b><span>Pruebas</span></div>`;
}

async function vistaJugadores() {
  app.innerHTML = `
    <div class="row spread"><h1>Jugadores</h1><a class="btn" href="#/jugadores/nuevo">+ Crear ficha</a></div>
    <p class="muted">Busca deportistas por nombre, posición y nivel.</p>
    <div class="filters">
      <input id="f-texto" placeholder="Buscar por nombre…">
      <select id="f-dep">${opts(DEPORTES, "", "Todos los deportes")}</select>
      <span id="f-pos-wrap"><select id="f-pos"></select></span>
      <select id="f-nivel">${opts(NIVELES, "", "Todos los niveles")}</select>
    </div>
    <div id="lista" class="grid"><p class="muted">Cargando…</p></div>`;
  const lista = document.getElementById("lista");
  const cargar = async () => {
    let query = db.from("jugadores").select("dni_jugador, nombre_apellidos, fecha_nacimiento, deporte, posicion, nivel, foto_perfil, video(count)").order("nombre_apellidos");
    const t = document.getElementById("f-texto").value.trim();
    const dep = document.getElementById("f-dep").value;
    if (dep) query = query.eq("deporte", dep);
    const p = document.getElementById("f-pos").value;
    const n = document.getElementById("f-nivel").value;
    if (t) query = query.ilike("nombre_apellidos", `%${t}%`);
    if (p) query = query.eq("posicion", p);
    if (n) query = query.eq("nivel", n);
    try {
      const data = await q(query);
      lista.innerHTML = data.length ? data.map((j) => `
        <a class="card" href="#/jugadores/${encodeURIComponent(j.dni_jugador)}">
          <div class="row">${avatar(j)}<div>
            <h3>${esc(j.nombre_apellidos)}</h3>
            <p>${edad(j.fecha_nacimiento) != null ? edad(j.fecha_nacimiento) + " años" : "Edad no indicada"}</p>
          </div></div>
          <p>${j.deporte ? `<span class="tag">${esc(j.deporte)}</span>` : ""}${j.posicion ? `<span class="tag">${esc(j.posicion)}</span>` : ""}${j.nivel ? `<span class="tag ok">${esc(j.nivel)}</span>` : ""}
          <span class="tag">🎬 ${j.video?.[0]?.count ?? 0} vídeos</span></p>
        </a>`).join("") : `<div class="empty">No hay jugadores con esos filtros.</div>`;
    } catch (err) { lista.innerHTML = errorBox(err); }
  };
  let t;
  document.getElementById("f-texto").addEventListener("input", () => { clearTimeout(t); t = setTimeout(cargar, 250); });
  enlazaDeportePosicion(document.getElementById("f-dep"), document.getElementById("f-pos"), document.getElementById("f-pos-wrap"), "Todas las posiciones", cargar);
  document.getElementById("f-pos").addEventListener("change", cargar);
  document.getElementById("f-nivel").addEventListener("change", cargar);
  cargar();
}

function vistaNuevoJugador() {
  app.innerHTML = `
    <h1>Crear mi ficha</h1>
    <p class="muted">Tus datos básicos como deportista. Después podrás añadir vídeos y trayectoria.</p>
    <form class="stack" id="form">
      <label>DNI *<input name="dni_jugador" required maxlength="12" placeholder="12345678A"></label>
      <label>Nombre y apellidos *<input name="nombre_apellidos" required></label>
      <label>Fecha de nacimiento<input type="date" name="fecha_nacimiento"></label>
      <label>Deporte *<select name="deporte" id="sel-dep" required>${opts(DEPORTES, "", "Elige deporte")}</select></label>
      <label id="pos-wrap">Posición<select name="posicion" id="sel-pos"></select></label>
      <label>Nivel<select name="nivel">${opts(NIVELES, "", "Elige nivel")}</select></label>
      <label>Foto de perfil (enlace a una imagen)<input type="url" name="foto_perfil" placeholder="https://…"></label>
      <div class="row"><button type="submit">Guardar ficha</button><a class="btn ghost" href="#/jugadores">Cancelar</a></div>
    </form>`;
  enlazaDeportePosicion(document.getElementById("sel-dep"), document.getElementById("sel-pos"), document.getElementById("pos-wrap"), "Elige primero el deporte");
  document.getElementById("sel-dep").addEventListener("change", (e) => {
    document.getElementById("sel-pos").options[0].textContent = e.target.value ? "Elige posición" : "Elige primero el deporte";
  });
  onSubmit(document.getElementById("form"), async (d) => {
    d.dni_jugador = d.dni_jugador.toUpperCase();
    if (!posicionesDe(d.deporte).length) d.posicion = null;
    await q(db.from("jugadores").insert(d));
    toast("Ficha creada");
    location.hash = `#/jugadores/${encodeURIComponent(d.dni_jugador)}`;
  });
}

async function vistaFichaJugador(dni) {
  app.innerHTML = `<p class="muted">Cargando ficha…</p>`;
  let j;
  try {
    j = await q(db.from("jugadores")
      .select("*, video(*), trayectoria(*), solicita_prueba(*, plaza(codigo_plaza, equipo, deporte, posicion_buscada, club(nombre_club)))")
      .eq("dni_jugador", dni).maybeSingle());
  } catch (err) { app.innerHTML = errorBox(err); return; }
  if (!j) { app.innerHTML = `<div class="empty">No existe ningún jugador con DNI ${esc(dni)}.</div>`; return; }

  const videos = (j.video || []).sort((a, b) => b.codigo_video - a.codigo_video);
  const tray = (j.trayectoria || []).sort((a, b) => String(b.temporada).localeCompare(String(a.temporada)));
  const pruebas = j.solicita_prueba || [];

  app.innerHTML = `
    <a href="#/jugadores" class="muted">← Jugadores</a>
    <div class="row" style="margin:14px 0">${avatar(j)}<div>
      <h1>${esc(j.nombre_apellidos)}</h1>
      <p class="muted" style="margin:0">${edad(j.fecha_nacimiento) != null ? edad(j.fecha_nacimiento) + " años · " : ""}Nacimiento: ${fecha(j.fecha_nacimiento)}</p>
      <p>${j.deporte ? `<span class="tag">${esc(j.deporte)}</span>` : ""}${j.posicion ? `<span class="tag">${esc(j.posicion)}</span>` : ""}${j.nivel ? `<span class="tag ok">${esc(j.nivel)}</span>` : ""}</p>
    </div></div>

    <h2>🎬 Mejores jugadas (${videos.length})</h2>
    ${videos.length ? `<div class="grid">${videos.map((v) => `
      <div class="card"><h3>${esc(v.titulo)}</h3>
      <p>${v.tipo_jugada ? `<span class="tag">${esc(v.tipo_jugada)}</span>` : ""}${v.duracion != null ? `<span class="tag">⏱ ${duracion(v.duracion)}</span>` : ""}</p></div>`).join("")}</div>`
      : `<div class="empty">Aún no hay vídeos.</div>`}
    <details class="panel"><summary>+ Añadir vídeo</summary>
      <form class="inline" id="f-video">
        <label>Título *<input name="titulo" required></label>
        <label>Tipo de jugada<input name="tipo_jugada" placeholder="Gol, regate, parada…"></label>
        <label>Duración (seg.)<input type="number" min="0" name="duracion" style="width:110px"></label>
        <button type="submit">Añadir</button>
      </form>
    </details>

    <h2>📋 Trayectoria</h2>
    ${tray.length ? `<table><thead><tr><th>Temporada</th><th>Club</th><th>Categoría</th></tr></thead><tbody>
      ${tray.map((t) => `<tr><td>${esc(t.temporada)}</td><td>${esc(t.club)}</td><td>${esc(t.categoria)}</td></tr>`).join("")}</tbody></table>`
      : `<div class="empty">Sin trayectoria registrada.</div>`}
    <details class="panel"><summary>+ Añadir temporada</summary>
      <form class="inline" id="f-tray">
        <label>Temporada<input name="temporada" placeholder="2025/26" style="width:110px"></label>
        <label>Club<input name="club"></label>
        <label>Categoría<input name="categoria" placeholder="Juvenil A…"></label>
        <button type="submit">Añadir</button>
      </form>
    </details>

    <h2>🏟️ Pruebas</h2>
    ${pruebas.length ? `<table><thead><tr><th>Club</th><th>Plaza</th><th>Fecha</th><th>Resultado</th></tr></thead><tbody>
      ${pruebas.map((p) => `<tr><td>${esc(p.plaza?.club?.nombre_club)}</td><td>${esc([p.plaza?.deporte, p.plaza?.posicion_buscada, p.plaza?.equipo].filter(Boolean).join(" · "))}</td><td>${fecha(p.fecha)}</td><td>${resultadoTag(p.resultado)}</td></tr>`).join("")}</tbody></table>`
      : `<div class="empty">Todavía no tiene pruebas. <a href="#/plazas">Ver plazas abiertas</a></div>`}`;

  onSubmit(document.getElementById("f-video"), async (d) => {
    await q(db.from("video").insert({ ...d, dni_jugador: j.dni_jugador, duracion: d.duracion == null ? null : Number(d.duracion) }));
    toast("Vídeo añadido"); vistaFichaJugador(dni);
  });
  onSubmit(document.getElementById("f-tray"), async (d) => {
    await q(db.from("trayectoria").insert({ ...d, dni_jugador: j.dni_jugador }));
    toast("Temporada añadida"); vistaFichaJugador(dni);
  });
}

async function vistaClubes() {
  app.innerHTML = `
    <div class="row spread"><h1>Clubes</h1><a class="btn" href="#/clubes/nuevo">+ Registrar club</a></div>
    <div id="lista" class="grid" style="margin-top:16px"><p class="muted">Cargando…</p></div>`;
  const lista = document.getElementById("lista");
  try {
    const data = await q(db.from("club").select("*, plaza(count)").order("nombre_club"));
    lista.innerHTML = data.length ? data.map((c) => `
      <a class="card" href="#/clubes/${encodeURIComponent(c.cif_club)}">
        <div class="row">${c.escudo ? `<img class="avatar" src="${esc(c.escudo)}" alt="">` : `<span class="avatar">${iniciales(c.nombre_club)}</span>`}
        <div><h3>${esc(c.nombre_club)}</h3><p>${esc(c.ciudad || "")}${c.anio_fundacion ? ` · desde ${esc(c.anio_fundacion)}` : ""}</p></div></div>
        <p><span class="tag ok">${c.plaza?.[0]?.count ?? 0} plazas</span></p>
      </a>`).join("") : `<div class="empty">Aún no hay clubes.</div>`;
  } catch (err) { lista.innerHTML = errorBox(err); }
}

function vistaNuevoClub() {
  app.innerHTML = `
    <h1>Registrar club</h1>
    <form class="stack" id="form">
      <label>CIF *<input name="cif_club" required maxlength="12" placeholder="G12345678"></label>
      <label>Nombre del club *<input name="nombre_club" required></label>
      <label>Ciudad<input name="ciudad"></label>
      <label>Año de fundación<input type="number" name="anio_fundacion" min="1850" max="2100"></label>
      <label>Escudo (enlace a una imagen)<input type="url" name="escudo" placeholder="https://…"></label>
      <label>Cuota (€)<input type="number" step="0.01" min="0" name="cuota"></label>
      <div class="row"><button type="submit">Guardar club</button><a class="btn ghost" href="#/clubes">Cancelar</a></div>
    </form>`;
  onSubmit(document.getElementById("form"), async (d) => {
    d.cif_club = d.cif_club.toUpperCase();
    if (d.anio_fundacion) d.anio_fundacion = Number(d.anio_fundacion);
    if (d.cuota) d.cuota = Number(d.cuota);
    await q(db.from("club").insert(d));
    toast("Club registrado");
    location.hash = `#/clubes/${encodeURIComponent(d.cif_club)}`;
  });
}

async function vistaClub(cif) {
  app.innerHTML = `<p class="muted">Cargando club…</p>`;
  let c;
  try {
    c = await q(db.from("club").select("*, plaza(*, solicita_prueba(count))").eq("cif_club", cif).maybeSingle());
  } catch (err) { app.innerHTML = errorBox(err); return; }
  if (!c) { app.innerHTML = `<div class="empty">No existe ningún club con CIF ${esc(cif)}.</div>`; return; }
  const plazas = (c.plaza || []).sort((a, b) => b.codigo_plaza - a.codigo_plaza);
  app.innerHTML = `
    <a href="#/clubes" class="muted">← Clubes</a>
    <div class="row" style="margin:14px 0">${c.escudo ? `<img class="avatar" src="${esc(c.escudo)}" alt="">` : `<span class="avatar">${iniciales(c.nombre_club)}</span>`}
      <div><h1>${esc(c.nombre_club)}</h1>
      <p class="muted" style="margin:0">${esc(c.ciudad || "")}${c.anio_fundacion ? ` · Fundado en ${esc(c.anio_fundacion)}` : ""}${c.cuota != null ? ` · Cuota ${Number(c.cuota).toLocaleString("es-ES", { style: "currency", currency: "EUR" })}` : ""}</p></div></div>
    <h2>Plazas publicadas</h2>
    ${plazas.length ? `<table><thead><tr><th>Deporte</th><th>Posición</th><th>Equipo</th><th>Estado</th><th>Solicitudes</th></tr></thead><tbody>
      ${plazas.map((p) => `<tr><td>${esc(p.deporte)}</td><td>${esc(p.posicion_buscada)}</td><td>${esc(p.equipo)}</td>
        <td><span class="tag ${p.estado === "Abierta" ? "ok" : ""}">${esc(p.estado || "—")}</span></td><td>${p.solicita_prueba?.[0]?.count ?? 0}</td></tr>`).join("")}</tbody></table>`
      : `<div class="empty">Este club aún no ha publicado plazas.</div>`}
    <details class="panel" open><summary>+ Publicar plaza</summary>
      <form class="inline" id="f-plaza">
        <label>Deporte<select name="deporte" id="pl-dep" required>${opts(DEPORTES, "", "Elige deporte")}</select></label>
        <label id="pl-pos-wrap">Posición buscada<select name="posicion_buscada" id="pl-pos"></select></label>
        <label>Equipo<input name="equipo" placeholder="Juvenil A, Senior…"></label>
        <label>Estado<select name="estado">${opts(ESTADOS_PLAZA, "Abierta")}</select></label>
        <button type="submit">Publicar</button>
      </form>
    </details>
    <p><a href="#/jugadores">Buscar jugadores →</a></p>`;
  enlazaDeportePosicion(document.getElementById("pl-dep"), document.getElementById("pl-pos"), document.getElementById("pl-pos-wrap"), "Cualquiera");
  onSubmit(document.getElementById("f-plaza"), async (d) => {
    await q(db.from("plaza").insert({ ...d, cif_club: c.cif_club }));
    toast("Plaza publicada"); vistaClub(cif);
  });
}

async function vistaPlazas() {
  app.innerHTML = `
    <h1>Plazas</h1>
    <p class="muted">Plazas que publican los clubes. Apúntate a una prueba con tu DNI.</p>
    <div class="filters">
      <select id="f-dep">${opts(DEPORTES, "", "Todos los deportes")}</select>
      <span id="f-pos-wrap"><select id="f-pos"></select></span>
      <select id="f-est">${opts(ESTADOS_PLAZA, "Abierta", "Cualquier estado")}</select>
    </div>
    <div id="lista" class="grid"><p class="muted">Cargando…</p></div>`;
  const lista = document.getElementById("lista");
  const cargar = async () => {
    let query = db.from("plaza").select("*, club(cif_club, nombre_club, ciudad), solicita_prueba(count)").order("codigo_plaza", { ascending: false });
    const dep = document.getElementById("f-dep").value, pos = document.getElementById("f-pos").value, est = document.getElementById("f-est").value;
    if (dep) query = query.eq("deporte", dep);
    if (pos) query = query.eq("posicion_buscada", pos);
    if (est) query = query.eq("estado", est);
    try {
      const data = await q(query);
      lista.innerHTML = data.length ? data.map((p) => `
        <div class="card">
          <h3>${esc([p.deporte, p.posicion_buscada].filter(Boolean).join(" · ") || "Plaza")}</h3>
          <p><a href="#/clubes/${encodeURIComponent(p.club?.cif_club)}">${esc(p.club?.nombre_club)}</a>${p.club?.ciudad ? " · " + esc(p.club.ciudad) : ""}</p>
          <p>${p.equipo ? `<span class="tag">${esc(p.equipo)}</span>` : ""}<span class="tag ${p.estado === "Abierta" ? "ok" : ""}">${esc(p.estado || "—")}</span>
          <span class="tag">${p.solicita_prueba?.[0]?.count ?? 0} solicitudes</span></p>
          ${p.estado === "Abierta" ? `
          <details><summary class="muted" style="cursor:pointer;margin-top:8px">Solicitar prueba</summary>
            <form class="inline" data-plaza="${p.codigo_plaza}" style="margin-top:8px">
              <label>Tu DNI<input name="dni_jugador" required placeholder="12345678A" style="width:130px"></label>
              <label>Fecha<input type="date" name="fecha"></label>
              <button type="submit">Enviar</button>
            </form>
          </details>` : ""}
        </div>`).join("") : `<div class="empty">No hay plazas con esos filtros.</div>`;
      lista.querySelectorAll("form[data-plaza]").forEach((f) => onSubmit(f, async (d) => {
        await q(db.from("solicita_prueba").insert({ codigo_plaza: Number(f.dataset.plaza), dni_jugador: d.dni_jugador.toUpperCase(), fecha: d.fecha, resultado: "Pendiente" }));
        toast("Solicitud enviada"); cargar();
      }));
    } catch (err) { lista.innerHTML = errorBox(err); }
  };
  enlazaDeportePosicion(document.getElementById("f-dep"), document.getElementById("f-pos"), document.getElementById("f-pos-wrap"), "Todas las posiciones", cargar);
  ["f-pos", "f-est"].forEach((id) => document.getElementById(id).addEventListener("change", cargar));
  cargar();
}

async function vistaPruebas() {
  app.innerHTML = `
    <h1>Pruebas</h1>
    <p class="muted">Todas las solicitudes de prueba entre jugadores y plazas.</p>
    <div id="lista" style="margin-top:16px"><p class="muted">Cargando…</p></div>`;
  const lista = document.getElementById("lista");
  try {
    const data = await q(db.from("solicita_prueba")
      .select("*, jugadores(dni_jugador, nombre_apellidos, deporte, posicion, nivel), plaza(deporte, posicion_buscada, equipo, club(cif_club, nombre_club))")
      .order("fecha", { ascending: false, nullsFirst: false }));
    lista.innerHTML = data.length ? `<table><thead><tr><th>Jugador</th><th>Club</th><th>Plaza</th><th>Fecha</th><th>Resultado</th></tr></thead><tbody>
      ${data.map((s) => `<tr>
        <td><a href="#/jugadores/${encodeURIComponent(s.dni_jugador)}">${esc(s.jugadores?.nombre_apellidos)}</a><br><span class="muted">${esc([s.jugadores?.deporte, s.jugadores?.posicion, s.jugadores?.nivel].filter(Boolean).join(" · "))}</span></td>
        <td><a href="#/clubes/${encodeURIComponent(s.plaza?.club?.cif_club)}">${esc(s.plaza?.club?.nombre_club)}</a></td>
        <td>${esc([s.plaza?.deporte, s.plaza?.posicion_buscada, s.plaza?.equipo].filter(Boolean).join(" · "))}</td>
        <td>${fecha(s.fecha)}</td><td>${resultadoTag(s.resultado)}</td></tr>`).join("")}</tbody></table>`
      : `<div class="empty">Aún no hay pruebas solicitadas.</div>`;
  } catch (err) { lista.innerHTML = errorBox(err); }
}

// ---------- router ----------
async function router() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  const [seccion, id] = parts;
  document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("active", a.dataset.nav === seccion));
  window.scrollTo(0, 0);
  try {
    if (seccion === "jugadores" && id === "nuevo") return vistaNuevoJugador();
    if (seccion === "jugadores" && id) return await vistaFichaJugador(id);
    if (seccion === "jugadores") return await vistaJugadores();
    if (seccion === "clubes" && id === "nuevo") return vistaNuevoClub();
    if (seccion === "clubes" && id) return await vistaClub(id);
    if (seccion === "clubes") return await vistaClubes();
    if (seccion === "plazas") return await vistaPlazas();
    if (seccion === "pruebas") return await vistaPruebas();
    return await vistaInicio();
  } catch (err) {
    console.error(err);
    app.innerHTML = errorBox(err);
  }
}
window.addEventListener("hashchange", router);
router();
