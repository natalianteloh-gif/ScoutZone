// ScoutZone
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
// Deportes sin posiciones (lista vacía) usan una única opción común.
const POSICION_UNICA = "Posición única";
const posicionesDe = (deporte) => {
  if (!deporte) return [];
  const lista = POSICIONES_POR_DEPORTE[deporte] || [];
  return lista.length ? lista : [POSICION_UNICA];
};

// Enlaza un desplegable de deporte con el de posición: solo muestra las posiciones de ese deporte.
// En los deportes sin posiciones solo aparece "Posición única", ya elegida.
function enlazaDeportePosicion(selDeporte, selPosicion, wrap, placeholder, onChange) {
  const actualizar = () => {
    const lista = posicionesDe(selDeporte.value);
    const unica = lista.length === 1 && lista[0] === POSICION_UNICA;
    // En formularios se deja ya elegida; en los filtros se mantiene "Todas las posiciones".
    const esFiltro = placeholder === "Todas las posiciones";
    selPosicion.innerHTML = unica && !esFiltro ? opts(lista, POSICION_UNICA) : opts(lista, "", placeholder);
    selPosicion.disabled = lista.length === 0;
    wrap.hidden = false;
  };
  selDeporte.addEventListener("change", () => { actualizar(); onChange?.(); });
  actualizar();
}
const ESTADOS_PLAZA = ["Abierta", "Cerrada"];
const RESULTADOS = ["Pendiente", "Apto", "No apto"];

const app = document.getElementById("app");

// ---------- sesión ----------
// yo = { user, rol: "jugador" | "club" | null, jugador, club }
const yo = { user: null, rol: null, jugador: null, club: null };

async function cargarSesion() {
  const { data } = await db.auth.getSession();
  yo.user = data.session?.user ?? null;
  yo.jugador = yo.club = null;
  yo.rol = yo.user?.user_metadata?.rol ?? null;
  if (yo.user) {
    const [j, c] = await Promise.all([
      db.from("jugadores").select("*").eq("user_id", yo.user.id).maybeSingle(),
      db.from("club").select("*").eq("user_id", yo.user.id).maybeSingle(),
    ]);
    yo.jugador = j.data ?? null;
    yo.club = c.data ?? null;
    if (yo.jugador) yo.rol = "jugador";
    else if (yo.club) yo.rol = "club";
  }
  pintarCabecera();
}

function pintarCabecera() {
  const nav = document.getElementById("nav");
  const comun = `
    <a href="#/jugadores" data-nav="jugadores">Jugadores</a>
    <a href="#/plazas" data-nav="plazas">Plazas</a>
    <a href="#/clubes" data-nav="clubes">Clubes</a>`;
  if (!yo.user) {
    nav.innerHTML = comun + `
      <a href="#/entrar" data-nav="entrar">Entrar</a>
      <a href="#/registro" class="btn" data-nav="registro">Registrarse</a>`;
  } else {
    const perfil = yo.jugador ? `#/jugadores/${encodeURIComponent(yo.jugador.dni_jugador)}`
      : yo.club ? `#/clubes/${encodeURIComponent(yo.club.cif_club)}` : "#/completar";
    nav.innerHTML = comun + `
      <a href="#/pruebas" data-nav="pruebas">Mis pruebas</a>
      <a href="#/mensajes" data-nav="mensajes">Mensajes</a>
      <a href="${perfil}" data-nav="perfil">${esc(yo.jugador?.nombre_apellidos?.split(" ")[0] || yo.club?.nombre_club || "Mi perfil")}</a>
      <button class="ghost" id="btn-salir">Salir</button>`;
    document.getElementById("btn-salir").onclick = async () => {
      await db.auth.signOut();
      await cargarSesion();
      location.hash = "#/";
      toast("Sesión cerrada");
    };
  }
  marcarNav();
}

function marcarNav() {
  const seccion = location.hash.replace(/^#\/?/, "").split("/")[0];
  document.querySelectorAll("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.nav === seccion));
}

// Pide sesión iniciada (y ficha creada, si "conFicha"). Devuelve false y muestra un aviso si falta.
function requiere({ conFicha = true } = {}) {
  if (!yo.user) {
    app.innerHTML = `<div class="empty">Necesitas una cuenta para esto. <a href="#/entrar">Entra</a> o <a href="#/registro">regístrate</a>.</div>`;
    return false;
  }
  if (conFicha && !yo.jugador && !yo.club) { location.hash = "#/completar"; return false; }
  return true;
}

// ---------- utilidades ----------
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const opts = (list, selected = "", placeholder) =>
  (placeholder !== undefined ? `<option value="">${esc(placeholder)}</option>` : "") +
  list.map((o) => `<option ${o === selected ? "selected" : ""}>${esc(o)}</option>`).join("");
const fecha = (d) => (d ? new Date(d).toLocaleDateString("es-ES") : "—");
const hora = (d) => new Date(d).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const edad = (d) => {
  if (!d) return null;
  const n = new Date(d), h = new Date();
  let e = h.getFullYear() - n.getFullYear();
  if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) e--;
  return e;
};
const iniciales = (n) => esc((n || "?").split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase());
const avatar = (url, nombre) => url ? `<img class="avatar" src="${esc(url)}" alt="">` : `<span class="avatar">${iniciales(nombre)}</span>`;
const duracion = (s) => (s == null ? "" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
const resultadoTag = (r) => `<span class="tag ${r === "Apto" ? "ok" : r === "No apto" ? "bad" : "warn"}">${esc(r || "Pendiente")}</span>`;
const chatUrl = (dni, cif) => `#/chat/${encodeURIComponent(dni)}/${encodeURIComponent(cif)}`;

function toast(msg, bad = false) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = "show" + (bad ? " bad" : "");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.className = ""), 3500);
}

// Traduce los errores de Supabase/Postgres a algo comprensible.
function explicaError(error) {
  if (!error) return "";
  const m = error.message || "";
  if (error.code === "42501") return "No tienes permiso para hacer esto con tu cuenta.";
  if (error.code === "23505") return "Ya existe un registro con esa clave (DNI, CIF o solicitud repetida).";
  if (error.code === "23503") return "Falta un dato relacionado: revisa que el DNI o CIF exista.";
  if (/Invalid login credentials/i.test(m)) return "Correo o contraseña incorrectos.";
  if (/Email not confirmed/i.test(m)) return "Tienes que confirmar tu correo antes de entrar (revisa tu bandeja de entrada).";
  if (/already registered/i.test(m)) return "Ya hay una cuenta con ese correo. Prueba a entrar.";
  if (/Password should be at least/i.test(m)) return "La contraseña debe tener al menos 6 caracteres.";
  if (/rate limit/i.test(m)) return "Demasiados intentos seguidos. Espera un poco y vuelve a probar.";
  return m || "Error desconocido";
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

// Envía un formulario: bloquea el botón, ejecuta y avisa si falla.
function onSubmit(form, handler) {
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    if (btn) btn.disabled = true;
    try {
      await handler(formData(form), form);
    } catch (err) {
      console.error(err);
      toast(explicaError(err), true);
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}

const errorBox = (err) => `<div class="error"><b>No se han podido cargar los datos.</b><br>${esc(explicaError(err))}</div>`;

// ---------- inicio ----------
async function vistaInicio() {
  const contar = async (t) => (await db.from(t).select("*", { count: "exact", head: true })).count ?? "—";
  const botones = !yo.user
    ? `<a class="btn" href="#/registro?rol=jugador">Soy deportista</a>
       <a class="btn ghost" href="#/registro?rol=club">Soy un club</a>
       <a class="btn ghost" href="#/entrar">Ya tengo cuenta</a>`
    : yo.club
      ? `<a class="btn" href="#/jugadores">Buscar jugadores</a><a class="btn ghost" href="#/clubes/${encodeURIComponent(yo.club.cif_club)}">Mis plazas</a><a class="btn ghost" href="#/mensajes">Mensajes</a>`
      : yo.jugador
        ? `<a class="btn" href="#/plazas">Ver plazas abiertas</a><a class="btn ghost" href="#/jugadores/${encodeURIComponent(yo.jugador.dni_jugador)}">Mi ficha</a><a class="btn ghost" href="#/mensajes">Mensajes</a>`
        : `<a class="btn" href="#/completar">Completar mi perfil</a>`;
  app.innerHTML = `
    <section class="hero">
      <h1>${yo.user ? `Hola${yo.jugador ? ", " + esc(yo.jugador.nombre_apellidos.split(" ")[0]) : yo.club ? ", " + esc(yo.club.nombre_club) : ""}.` : "Que los clubes te encuentren."}</h1>
      <p>ScoutZone conecta a deportistas con clubes. Crea tu ficha, sube tus mejores jugadas y apúntate a pruebas.
      Si eres un club, publica tus plazas abiertas, busca jugadores por deporte, posición y nivel, cítalos a una prueba y habla con ellos por chat.</p>
      <div class="row">${botones}</div>
    </section>
    <div class="stats" id="stats"><div class="stat"><b>…</b><span>Cargando</span></div></div>`;
  const [j, c, p] = await Promise.all(["jugadores", "club", "plaza"].map(contar));
  document.getElementById("stats").innerHTML = `
    <div class="stat"><b>${j}</b><span>Jugadores</span></div>
    <div class="stat"><b>${c}</b><span>Clubes</span></div>
    <div class="stat"><b>${p}</b><span>Plazas</span></div>`;
}

// ---------- cuentas ----------
function vistaEntrar() {
  if (yo.user) { location.hash = "#/"; return; }
  app.innerHTML = `
    <h1>Entrar</h1>
    <form class="stack" id="form">
      <label>Correo<input type="email" name="email" required autocomplete="email"></label>
      <label>Contraseña<input type="password" name="password" required autocomplete="current-password"></label>
      <div class="row"><button type="submit">Entrar</button><a href="#/registro">No tengo cuenta</a></div>
    </form>`;
  onSubmit(document.getElementById("form"), async (d) => {
    const { error } = await db.auth.signInWithPassword({ email: d.email, password: d.password });
    if (error) throw error;
    await cargarSesion();
    toast("¡Bienvenido!");
    location.hash = yo.jugador || yo.club ? "#/" : "#/completar";
  });
}

function vistaRegistro(params) {
  if (yo.user) { location.hash = "#/"; return; }
  const rol = params.get("rol") === "club" ? "club" : "jugador";
  app.innerHTML = `
    <h1>Crear cuenta</h1>
    <form class="stack" id="form">
      <div class="row" role="radiogroup">
        <label class="choice"><input type="radio" name="rol" value="jugador" ${rol === "jugador" ? "checked" : ""}> Soy deportista</label>
        <label class="choice"><input type="radio" name="rol" value="club" ${rol === "club" ? "checked" : ""}> Soy un club</label>
      </div>
      <label>Correo<input type="email" name="email" required autocomplete="email"></label>
      <label>Contraseña (mínimo 6 caracteres)<input type="password" name="password" required minlength="6" autocomplete="new-password"></label>
      <div class="row"><button type="submit">Crear cuenta</button><a href="#/entrar">Ya tengo cuenta</a></div>
    </form>`;
  onSubmit(document.getElementById("form"), async (d) => {
    const { data, error } = await db.auth.signUp({
      email: d.email, password: d.password,
      options: { data: { rol: d.rol }, emailRedirectTo: location.origin + "/#/completar" },
    });
    if (error) throw error;
    if (!data.session) {
      app.innerHTML = `<div class="empty"><b>Revisa tu correo.</b><br>Te hemos enviado un enlace para confirmar la cuenta. Después vuelve y <a href="#/entrar">entra</a>.</div>`;
      return;
    }
    await cargarSesion();
    toast("Cuenta creada");
    location.hash = "#/completar";
  });
}

// Tras registrarse: crear la ficha de jugador o de club según el rol.
function vistaCompletar() {
  if (!requiere({ conFicha: false })) return;
  if (yo.jugador || yo.club) { location.hash = "#/"; return; }
  if (yo.rol === "club") return formularioClub();
  if (yo.rol === "jugador") return formularioJugador();
  app.innerHTML = `
    <h1>¿Cómo vas a usar ScoutZone?</h1>
    <div class="row"><button id="r-j">Soy deportista</button><button class="ghost" id="r-c">Soy un club</button></div>`;
  document.getElementById("r-j").onclick = () => formularioJugador();
  document.getElementById("r-c").onclick = () => formularioClub();
}

function formularioJugador() {
  app.innerHTML = `
    <h1>Tu ficha de deportista</h1>
    <p class="muted">Lo que verán los clubes. Después podrás añadir vídeos y trayectoria.</p>
    <form class="stack" id="form">
      <label>DNI *<input name="dni_jugador" required maxlength="12" placeholder="12345678A"></label>
      <label>Nombre y apellidos *<input name="nombre_apellidos" required></label>
      <label>Fecha de nacimiento<input type="date" name="fecha_nacimiento"></label>
      <label>Deporte *<select name="deporte" id="sel-dep" required>${opts(DEPORTES, "", "Elige deporte")}</select></label>
      <label id="pos-wrap">Posición<select name="posicion" id="sel-pos"></select></label>
      <label>Nivel<select name="nivel">${opts(NIVELES, "", "Elige nivel")}</select></label>
      <label>Foto de perfil (enlace a una imagen)<input type="url" name="foto_perfil" placeholder="https://…"></label>
      <div class="row"><button type="submit">Guardar ficha</button></div>
    </form>`;
  enlazaDeportePosicion(document.getElementById("sel-dep"), document.getElementById("sel-pos"), document.getElementById("pos-wrap"), "Elige primero el deporte");
  document.getElementById("sel-dep").addEventListener("change", (e) => {
    const o = document.getElementById("sel-pos").options[0];
    if (o && o.value === "") o.textContent = e.target.value ? "Elige posición" : "Elige primero el deporte";
  });
  onSubmit(document.getElementById("form"), async (d) => {
    d.dni_jugador = d.dni_jugador.toUpperCase();
    await q(db.from("jugadores").insert({ ...d, user_id: yo.user.id }));
    await db.auth.updateUser({ data: { rol: "jugador" } });
    await cargarSesion();
    toast("Ficha creada");
    location.hash = `#/jugadores/${encodeURIComponent(d.dni_jugador)}`;
  });
}

function formularioClub() {
  app.innerHTML = `
    <h1>Datos de tu club</h1>
    <form class="stack" id="form">
      <label>CIF *<input name="cif_club" required maxlength="12" placeholder="G12345678"></label>
      <label>Nombre del club *<input name="nombre_club" required></label>
      <label>Ciudad<input name="ciudad"></label>
      <label>Año de fundación<input type="number" name="anio_fundacion" min="1850" max="2100"></label>
      <label>Escudo (enlace a una imagen)<input type="url" name="escudo" placeholder="https://…"></label>
      <label>Cuota (€)<input type="number" step="0.01" min="0" name="cuota"></label>
      <div class="row"><button type="submit">Guardar club</button></div>
    </form>`;
  onSubmit(document.getElementById("form"), async (d) => {
    d.cif_club = d.cif_club.toUpperCase();
    if (d.anio_fundacion) d.anio_fundacion = Number(d.anio_fundacion);
    if (d.cuota) d.cuota = Number(d.cuota);
    await q(db.from("club").insert({ ...d, user_id: yo.user.id }));
    await db.auth.updateUser({ data: { rol: "club" } });
    await cargarSesion();
    toast("Club registrado");
    location.hash = `#/clubes/${encodeURIComponent(d.cif_club)}`;
  });
}

// ---------- jugadores ----------
// Formas de ordenar la lista de jugadores. Los datos vacíos van siempre al final.
const nivelNum = (n) => { const i = NIVELES.indexOf(n); return i < 0 ? null : i; };
const fechaNum = (d) => (d ? new Date(d).getTime() : null);
const porTexto = (campo) => (a, b) => (a[campo] ?? "").localeCompare(b[campo] ?? "", "es");
const ORDENES = {
  nombre:      { texto: "Nombre",               campo: (j) => j.nombre_apellidos, txt: true },
  nivel_asc:   { texto: "Nivel: menor a mayor",   campo: (j) => nivelNum(j.nivel) },
  nivel_desc:  { texto: "Nivel: mayor a menor",   campo: (j) => nivelNum(j.nivel), desc: true },
  posicion:    { texto: "Posición",             campo: (j) => j.posicion, txt: true },
  deporte:     { texto: "Deporte",              campo: (j) => j.deporte, txt: true },
  edad_asc:    { texto: "Edad: menor a mayor",    campo: (j) => fechaNum(j.fecha_nacimiento), desc: true },
  edad_desc:   { texto: "Edad: mayor a menor",    campo: (j) => fechaNum(j.fecha_nacimiento) },
  videos:      { texto: "Más vídeos",                 campo: (j) => j.video?.[0]?.count ?? 0, desc: true },
};
function ordenarJugadores(lista, clave) {
  const o = ORDENES[clave] || ORDENES.nombre;
  return [...lista].sort((a, b) => {
    const va = o.campo(a), vb = o.campo(b);
    const vacioA = va == null || va === "", vacioB = vb == null || vb === "";
    if (vacioA || vacioB) return vacioA === vacioB ? porTexto("nombre_apellidos")(a, b) : vacioA ? 1 : -1;
    const c = o.txt ? String(va).localeCompare(String(vb), "es") : va - vb;
    return (o.desc ? -c : c) || porTexto("nombre_apellidos")(a, b);
  });
}
async function vistaJugadores() {
  app.innerHTML = `
    <h1>Jugadores</h1>
    <p class="muted">Busca deportistas por nombre, deporte, posición y nivel.</p>
    <div class="filters">
      <input id="f-texto" placeholder="Buscar por nombre…" style="width:170px">
      <select id="f-dep">${opts(DEPORTES, "", "Todos los deportes")}</select>
      <span id="f-pos-wrap"><select id="f-pos"></select></span>
      <select id="f-nivel">${opts(NIVELES, "", "Todos los niveles")}</select>
      <span class="ordenar">Ordenar por <select id="f-orden">${Object.entries(ORDENES).map(([k, o]) => `<option value="${k}">${esc(o.texto)}</option>`).join("")}</select></span>
    </div>
    <div id="lista" class="grid"><p class="muted">Cargando…</p></div>`;
  const lista = document.getElementById("lista");
  const cargar = async () => {
    let query = db.from("jugadores").select("dni_jugador, nombre_apellidos, fecha_nacimiento, deporte, posicion, nivel, foto_perfil, video(count)").order("nombre_apellidos");
    const t = document.getElementById("f-texto").value.trim();
    const dep = document.getElementById("f-dep").value;
    const p = document.getElementById("f-pos").value;
    const n = document.getElementById("f-nivel").value;
    if (t) query = query.ilike("nombre_apellidos", `%${t}%`);
    if (dep) query = query.eq("deporte", dep);
    if (p) query = query.eq("posicion", p);
    if (n) query = query.eq("nivel", n);
    try {
      const data = ordenarJugadores(await q(query), document.getElementById("f-orden").value);
      lista.innerHTML = data.length ? data.map((j) => `
        <a class="card" href="#/jugadores/${encodeURIComponent(j.dni_jugador)}">
          <div class="row">${avatar(j.foto_perfil, j.nombre_apellidos)}<div>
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
  document.getElementById("f-orden").addEventListener("change", cargar);
  cargar();
}

async function vistaFichaJugador(dni) {
  app.innerHTML = `<p class="muted">Cargando ficha…</p>`;
  let j;
  try {
    j = await q(db.from("jugadores").select("*, video(*), trayectoria(*)").eq("dni_jugador", dni).maybeSingle());
  } catch (err) { app.innerHTML = errorBox(err); return; }
  if (!j) { app.innerHTML = `<div class="empty">No existe ningún jugador con DNI ${esc(dni)}.</div>`; return; }
  const mio = !!yo.user && j.user_id === yo.user.id;

  const videos = (j.video || []).sort((a, b) => b.codigo_video - a.codigo_video);
  const tray = (j.trayectoria || []).sort((a, b) => String(b.temporada).localeCompare(String(a.temporada)));

  // Acciones para clubes: escribir y citar a prueba
  let accionesClub = "";
  let plazasClub = [];
  if (yo.club) {
    plazasClub = await q(db.from("plaza").select("codigo_plaza, deporte, posicion_buscada, equipo").eq("cif_club", yo.club.cif_club).eq("estado", "Abierta")).catch(() => []);
    accionesClub = `
      <div class="row" style="margin:10px 0">
        <a class="btn" href="${chatUrl(j.dni_jugador, yo.club.cif_club)}">💬 Enviar mensaje</a>
      </div>
      <details class="panel"><summary>📅 Citar a una prueba</summary>
        ${plazasClub.length ? `
        <form class="inline" id="f-citar">
          <label>Plaza<select name="codigo_plaza" required>${plazasClub.map((p) => `<option value="${p.codigo_plaza}">${esc([p.deporte, p.posicion_buscada, p.equipo].filter(Boolean).join(" · "))}</option>`).join("")}</select></label>
          <label>Fecha<input type="date" name="fecha" required></label>
          <button type="submit">Citar</button>
        </form>` : `<p class="muted">Primero publica una plaza abierta en <a href="#/clubes/${encodeURIComponent(yo.club.cif_club)}">tu club</a>.</p>`}
      </details>`;
  }

  // Pruebas: solo las ve el propio jugador (o el club, en "Mis pruebas")
  let pruebasHtml = "";
  if (mio) {
    const pruebas = await q(db.from("solicita_prueba").select("*, plaza(deporte, posicion_buscada, equipo, club(cif_club, nombre_club))").eq("dni_jugador", j.dni_jugador)).catch(() => []);
    pruebasHtml = `
      <h2>🏟️ Mis pruebas</h2>
      ${pruebas.length ? tablaPruebas(pruebas, "jugador") : `<div class="empty">Todavía no tienes pruebas. <a href="#/plazas">Ver plazas abiertas</a></div>`}`;
  }

  app.innerHTML = `
    <a href="#/jugadores" class="muted">← Jugadores</a>
    <div class="row" style="margin:14px 0">${avatar(j.foto_perfil, j.nombre_apellidos)}<div>
      <h1>${esc(j.nombre_apellidos)}${mio ? ` <span class="tag ok">Tu ficha</span>` : ""}</h1>
      <p class="muted" style="margin:0">${edad(j.fecha_nacimiento) != null ? edad(j.fecha_nacimiento) + " años · " : ""}Nacimiento: ${fecha(j.fecha_nacimiento)}</p>
      <p>${j.deporte ? `<span class="tag">${esc(j.deporte)}</span>` : ""}${j.posicion ? `<span class="tag">${esc(j.posicion)}</span>` : ""}${j.nivel ? `<span class="tag ok">${esc(j.nivel)}</span>` : ""}</p>
    </div></div>
    ${accionesClub}

    <h2>🎬 Mejores jugadas (${videos.length})</h2>
    ${videos.length ? `<div class="grid">${videos.map((v) => `
      <div class="card"><h3>${esc(v.titulo)}</h3>
      <p>${v.tipo_jugada ? `<span class="tag">${esc(v.tipo_jugada)}</span>` : ""}${v.duracion != null ? `<span class="tag">⏱ ${duracion(v.duracion)}</span>` : ""}</p>
      ${mio ? `<button class="ghost small" data-borrar-video="${v.codigo_video}">Borrar</button>` : ""}</div>`).join("")}</div>`
      : `<div class="empty">Aún no hay vídeos.</div>`}
    ${mio ? `<details class="panel"><summary>+ Añadir vídeo</summary>
      <form class="inline" id="f-video">
        <label>Título *<input name="titulo" required></label>
        <label>Tipo de jugada<input name="tipo_jugada" placeholder="Gol, regate, parada…"></label>
        <label>Duración (seg.)<input type="number" min="0" name="duracion" style="width:110px"></label>
        <button type="submit">Añadir</button>
      </form>
    </details>` : ""}

    <h2>📋 Trayectoria</h2>
    ${tray.length ? `<table><thead><tr><th>Temporada</th><th>Club</th><th>Categoría</th></tr></thead><tbody>
      ${tray.map((t) => `<tr><td>${esc(t.temporada)}</td><td>${esc(t.club)}</td><td>${esc(t.categoria)}</td></tr>`).join("")}</tbody></table>`
      : `<div class="empty">Sin trayectoria registrada.</div>`}
    ${mio ? `<details class="panel"><summary>+ Añadir temporada</summary>
      <form class="inline" id="f-tray">
        <label>Temporada<input name="temporada" placeholder="2025/26" style="width:110px"></label>
        <label>Club<input name="club"></label>
        <label>Categoría<input name="categoria" placeholder="Juvenil A…"></label>
        <button type="submit">Añadir</button>
      </form>
    </details>` : ""}
    ${pruebasHtml}`;

  onSubmit(document.getElementById("f-video"), async (d) => {
    await q(db.from("video").insert({ ...d, dni_jugador: j.dni_jugador, duracion: d.duracion == null ? null : Number(d.duracion) }));
    toast("Vídeo añadido"); vistaFichaJugador(dni);
  });
  onSubmit(document.getElementById("f-tray"), async (d) => {
    await q(db.from("trayectoria").insert({ ...d, dni_jugador: j.dni_jugador }));
    toast("Temporada añadida"); vistaFichaJugador(dni);
  });
  onSubmit(document.getElementById("f-citar"), async (d) => {
    await q(db.from("solicita_prueba").insert({ codigo_plaza: Number(d.codigo_plaza), dni_jugador: j.dni_jugador, fecha: d.fecha, resultado: "Pendiente" }));
    toast("Jugador citado a la prueba"); location.hash = "#/pruebas";
  });
  app.querySelectorAll("[data-borrar-video]").forEach((b) => b.addEventListener("click", async () => {
    try { await q(db.from("video").delete().eq("codigo_video", Number(b.dataset.borrarVideo))); toast("Vídeo borrado"); vistaFichaJugador(dni); }
    catch (err) { toast(explicaError(err), true); }
  }));
}

// ---------- clubes ----------
async function vistaClubes() {
  app.innerHTML = `
    <h1>Clubes</h1>
    <div id="lista" class="grid" style="margin-top:16px"><p class="muted">Cargando…</p></div>`;
  const lista = document.getElementById("lista");
  try {
    const data = await q(db.from("club").select("*, plaza(count)").order("nombre_club"));
    lista.innerHTML = data.length ? data.map((c) => `
      <a class="card" href="#/clubes/${encodeURIComponent(c.cif_club)}">
        <div class="row">${avatar(c.escudo, c.nombre_club)}
        <div><h3>${esc(c.nombre_club)}</h3><p>${esc(c.ciudad || "")}${c.anio_fundacion ? ` · desde ${esc(c.anio_fundacion)}` : ""}</p></div></div>
        <p><span class="tag ok">${c.plaza?.[0]?.count ?? 0} plazas</span></p>
      </a>`).join("") : `<div class="empty">Aún no hay clubes.</div>`;
  } catch (err) { lista.innerHTML = errorBox(err); }
}

async function vistaClub(cif) {
  app.innerHTML = `<p class="muted">Cargando club…</p>`;
  let c;
  try {
    c = await q(db.from("club").select("*, plaza(*)").eq("cif_club", cif).maybeSingle());
  } catch (err) { app.innerHTML = errorBox(err); return; }
  if (!c) { app.innerHTML = `<div class="empty">No existe ningún club con CIF ${esc(cif)}.</div>`; return; }
  const mio = !!yo.user && c.user_id === yo.user.id;
  const plazas = (c.plaza || []).sort((a, b) => b.codigo_plaza - a.codigo_plaza);
  app.innerHTML = `
    <a href="#/clubes" class="muted">← Clubes</a>
    <div class="row" style="margin:14px 0">${avatar(c.escudo, c.nombre_club)}
      <div><h1>${esc(c.nombre_club)}${mio ? ` <span class="tag ok">Tu club</span>` : ""}</h1>
      <p class="muted" style="margin:0">${esc(c.ciudad || "")}${c.anio_fundacion ? ` · Fundado en ${esc(c.anio_fundacion)}` : ""}${c.cuota != null ? ` · Cuota ${Number(c.cuota).toLocaleString("es-ES", { style: "currency", currency: "EUR" })}` : ""}</p></div></div>
    ${yo.jugador ? `<div class="row"><a class="btn" href="${chatUrl(yo.jugador.dni_jugador, c.cif_club)}">💬 Escribir al club</a></div>` : ""}
    <h2>Plazas publicadas</h2>
    ${plazas.length ? `<table><thead><tr><th>Deporte</th><th>Posición</th><th>Equipo</th><th>Estado</th>${mio ? "<th></th>" : ""}</tr></thead><tbody>
      ${plazas.map((p) => `<tr><td>${esc(p.deporte)}</td><td>${esc(p.posicion_buscada || "—")}</td><td>${esc(p.equipo)}</td>
        <td><span class="tag ${p.estado === "Abierta" ? "ok" : ""}">${esc(p.estado || "—")}</span></td>
        ${mio ? `<td><button class="ghost small" data-plaza="${p.codigo_plaza}" data-estado="${p.estado === "Abierta" ? "Cerrada" : "Abierta"}">${p.estado === "Abierta" ? "Cerrar" : "Reabrir"}</button></td>` : ""}</tr>`).join("")}</tbody></table>`
      : `<div class="empty">Este club aún no ha publicado plazas.</div>`}
    ${mio ? `<details class="panel" open><summary>+ Publicar plaza</summary>
      <form class="inline" id="f-plaza">
        <label>Deporte<select name="deporte" id="pl-dep" required>${opts(DEPORTES, "", "Elige deporte")}</select></label>
        <label id="pl-pos-wrap">Posición buscada<select name="posicion_buscada" id="pl-pos"></select></label>
        <label>Equipo<input name="equipo" placeholder="Juvenil A, Senior…"></label>
        <label>Estado<select name="estado">${opts(ESTADOS_PLAZA, "Abierta")}</select></label>
        <button type="submit">Publicar</button>
      </form>
    </details>
    <p><a href="#/jugadores">Buscar jugadores →</a></p>` : ""}`;
  if (mio) {
    enlazaDeportePosicion(document.getElementById("pl-dep"), document.getElementById("pl-pos"), document.getElementById("pl-pos-wrap"), "Cualquiera");
    onSubmit(document.getElementById("f-plaza"), async (d) => {
      await q(db.from("plaza").insert({ ...d, cif_club: c.cif_club }));
      toast("Plaza publicada"); vistaClub(cif);
    });
    app.querySelectorAll("button[data-plaza]").forEach((b) => b.addEventListener("click", async () => {
      try { await q(db.from("plaza").update({ estado: b.dataset.estado }).eq("codigo_plaza", Number(b.dataset.plaza))); vistaClub(cif); }
      catch (err) { toast(explicaError(err), true); }
    }));
  }
}

// ---------- plazas ----------
async function vistaPlazas() {
  app.innerHTML = `
    <h1>Plazas</h1>
    <p class="muted">Plazas que publican los clubes.${yo.jugador ? " Apúntate a una prueba con un clic." : yo.user ? "" : " Entra como deportista para apuntarte."}</p>
    <div class="filters">
      <select id="f-dep">${opts(DEPORTES, yo.jugador?.deporte || "", "Todos los deportes")}</select>
      <span id="f-pos-wrap"><select id="f-pos"></select></span>
      <select id="f-est">${opts(ESTADOS_PLAZA, "Abierta", "Cualquier estado")}</select>
    </div>
    <div id="lista" class="grid"><p class="muted">Cargando…</p></div>`;
  const lista = document.getElementById("lista");
  let misSolicitudes = new Set();
  if (yo.jugador) {
    const s = await q(db.from("solicita_prueba").select("codigo_plaza").eq("dni_jugador", yo.jugador.dni_jugador)).catch(() => []);
    misSolicitudes = new Set(s.map((x) => x.codigo_plaza));
  }
  const cargar = async () => {
    let query = db.from("plaza").select("*, club(cif_club, nombre_club, ciudad)").order("codigo_plaza", { ascending: false });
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
          <p>${p.equipo ? `<span class="tag">${esc(p.equipo)}</span>` : ""}<span class="tag ${p.estado === "Abierta" ? "ok" : ""}">${esc(p.estado || "—")}</span></p>
          ${yo.jugador && p.estado === "Abierta" ? (misSolicitudes.has(p.codigo_plaza)
            ? `<p><span class="tag warn">Ya te has apuntado</span></p>`
            : `<div class="row" style="margin-top:8px"><button data-solicitar="${p.codigo_plaza}">Solicitar prueba</button>
               <a class="btn ghost" href="${chatUrl(yo.jugador.dni_jugador, p.cif_club)}">💬</a></div>`) : ""}
        </div>`).join("") : `<div class="empty">No hay plazas con esos filtros.</div>`;
      lista.querySelectorAll("button[data-solicitar]").forEach((b) => b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          await q(db.from("solicita_prueba").insert({ codigo_plaza: Number(b.dataset.solicitar), dni_jugador: yo.jugador.dni_jugador, resultado: "Pendiente" }));
          misSolicitudes.add(Number(b.dataset.solicitar));
          toast("Solicitud enviada al club"); cargar();
        } catch (err) { b.disabled = false; toast(explicaError(err), true); }
      }));
    } catch (err) { lista.innerHTML = errorBox(err); }
  };
  enlazaDeportePosicion(document.getElementById("f-dep"), document.getElementById("f-pos"), document.getElementById("f-pos-wrap"), "Todas las posiciones", cargar);
  ["f-pos", "f-est"].forEach((id) => document.getElementById(id).addEventListener("change", cargar));
  cargar();
}

// ---------- pruebas ----------
function tablaPruebas(data, como) {
  return `<table><thead><tr><th>${como === "club" ? "Jugador" : "Club"}</th><th>Plaza</th><th>Fecha</th><th>Resultado</th><th></th></tr></thead><tbody>
    ${data.map((s) => `<tr>
      <td>${como === "club"
        ? `<a href="#/jugadores/${encodeURIComponent(s.dni_jugador)}">${esc(s.jugadores?.nombre_apellidos)}</a><br><span class="muted">${esc([s.jugadores?.posicion, s.jugadores?.nivel].filter(Boolean).join(" · "))}</span>`
        : `<a href="#/clubes/${encodeURIComponent(s.plaza?.club?.cif_club)}">${esc(s.plaza?.club?.nombre_club)}</a>`}</td>
      <td>${esc([s.plaza?.deporte, s.plaza?.posicion_buscada, s.plaza?.equipo].filter(Boolean).join(" · "))}</td>
      <td>${como === "club"
        ? `<input type="date" value="${esc(s.fecha || "")}" data-fecha="${s.codigo_plaza}|${esc(s.dni_jugador)}">`
        : fecha(s.fecha)}</td>
      <td>${como === "club"
        ? `<select data-resultado="${s.codigo_plaza}|${esc(s.dni_jugador)}">${opts(RESULTADOS, s.resultado || "Pendiente")}</select>`
        : resultadoTag(s.resultado)}</td>
      <td><a class="btn ghost small" href="${chatUrl(s.dni_jugador, s.plaza?.club?.cif_club || s.plaza?.cif_club)}">💬</a></td></tr>`).join("")}</tbody></table>`;
}

async function vistaPruebas() {
  if (!requiere()) return;
  app.innerHTML = `
    <h1>Mis pruebas</h1>
    <p class="muted">${yo.club ? "Solicitudes y citas en las plazas de tu club. Cambia la fecha o el resultado y se guarda solo." : "Las pruebas a las que te has apuntado o te han citado."}</p>
    <div id="lista" style="margin-top:16px"><p class="muted">Cargando…</p></div>`;
  const lista = document.getElementById("lista");
  try {
    const data = await q(db.from("solicita_prueba")
      .select("*, jugadores(dni_jugador, nombre_apellidos, deporte, posicion, nivel), plaza(cif_club, deporte, posicion_buscada, equipo, club(cif_club, nombre_club))")
      .order("fecha", { ascending: false, nullsFirst: true }));
    const como = yo.club ? "club" : "jugador";
    lista.innerHTML = data.length ? tablaPruebas(data, como)
      : `<div class="empty">${yo.club ? "Aún no hay solicitudes. <a href=\"#/jugadores\">Busca jugadores</a> y cítalos." : "Aún no tienes pruebas. <a href=\"#/plazas\">Ver plazas abiertas</a>"}</div>`;
    const guardar = async (key, cambios) => {
      const [codigo, dni] = key.split("|");
      try { await q(db.from("solicita_prueba").update(cambios).eq("codigo_plaza", Number(codigo)).eq("dni_jugador", dni)); toast("Guardado"); }
      catch (err) { toast(explicaError(err), true); }
    };
    lista.querySelectorAll("select[data-resultado]").forEach((s) => s.addEventListener("change", () => guardar(s.dataset.resultado, { resultado: s.value })));
    lista.querySelectorAll("input[data-fecha]").forEach((i) => i.addEventListener("change", () => guardar(i.dataset.fecha, { fecha: i.value || null })));
  } catch (err) { lista.innerHTML = errorBox(err); }
}

// ---------- mensajes ----------
async function vistaMensajes() {
  if (!requiere()) return;
  app.innerHTML = `<h1>Mensajes</h1><div id="lista"><p class="muted">Cargando…</p></div>`;
  const lista = document.getElementById("lista");
  try {
    const data = await q(db.from("mensaje")
      .select("*, jugadores(dni_jugador, nombre_apellidos, foto_perfil), club(cif_club, nombre_club, escudo)")
      .order("fecha_hora", { ascending: false }));
    // Una conversación por pareja jugador-club, con su último mensaje
    const convs = new Map();
    for (const m of data) {
      const k = m.dni_jugador + "|" + m.cif_club;
      if (!convs.has(k)) convs.set(k, m);
    }
    lista.innerHTML = convs.size ? `<div class="convs">${[...convs.values()].map((m) => {
      const otro = yo.club ? { nombre: m.jugadores?.nombre_apellidos, img: m.jugadores?.foto_perfil } : { nombre: m.club?.nombre_club, img: m.club?.escudo };
      const mioUltimo = (yo.club && m.remitente === "club") || (yo.jugador && m.remitente === "jugador");
      return `<a class="card conv" href="${chatUrl(m.dni_jugador, m.cif_club)}">
        ${avatar(otro.img, otro.nombre)}
        <div class="conv-txt"><h3>${esc(otro.nombre)}</h3><p>${mioUltimo ? "Tú: " : ""}${esc(m.texto)}</p></div>
        <span class="muted small">${hora(m.fecha_hora)}</span></a>`;
    }).join("")}</div>`
      : `<div class="empty">Aún no tienes conversaciones. ${yo.club ? `<a href="#/jugadores">Busca un jugador</a> y escríbele.` : `Escribe a un club desde <a href="#/plazas">sus plazas</a>.`}</div>`;
  } catch (err) { lista.innerHTML = errorBox(err); }
}

let canalChat = null;
async function vistaChat(dni, cif) {
  if (!requiere()) return;
  const soyJugador = yo.jugador?.dni_jugador === dni;
  const soyClub = yo.club?.cif_club === cif;
  if (!soyJugador && !soyClub) { app.innerHTML = `<div class="empty">Esta conversación no es tuya.</div>`; return; }
  const remitente = soyClub ? "club" : "jugador";
  const [j, c] = await Promise.all([
    db.from("jugadores").select("dni_jugador, nombre_apellidos, foto_perfil, deporte, posicion").eq("dni_jugador", dni).maybeSingle(),
    db.from("club").select("cif_club, nombre_club, escudo, ciudad").eq("cif_club", cif).maybeSingle(),
  ]);
  if (!j.data || !c.data) { app.innerHTML = `<div class="empty">No se encuentra el jugador o el club.</div>`; return; }
  const otro = soyClub
    ? { nombre: j.data.nombre_apellidos, img: j.data.foto_perfil, url: `#/jugadores/${encodeURIComponent(dni)}`, sub: [j.data.deporte, j.data.posicion].filter(Boolean).join(" · ") }
    : { nombre: c.data.nombre_club, img: c.data.escudo, url: `#/clubes/${encodeURIComponent(cif)}`, sub: c.data.ciudad || "" };
  app.innerHTML = `
    <a href="#/mensajes" class="muted">← Mensajes</a>
    <div class="row" style="margin:12px 0">${avatar(otro.img, otro.nombre)}<div><h1 style="margin:0"><a href="${otro.url}" style="color:inherit;text-decoration:none">${esc(otro.nombre)}</a></h1><p class="muted" style="margin:0">${esc(otro.sub)}</p></div></div>
    <div class="chat" id="chat"><p class="muted">Cargando…</p></div>
    <form class="chat-form" id="f-msg">
      <input name="texto" placeholder="Escribe un mensaje…" autocomplete="off" required maxlength="2000">
      <button type="submit">Enviar</button>
    </form>`;
  const caja = document.getElementById("chat");
  const vistos = new Set();
  const pintar = (m) => {
    if (vistos.has(m.codigo_mensaje)) return;
    vistos.add(m.codigo_mensaje);
    caja.querySelector(".muted")?.remove();
    const div = document.createElement("div");
    div.className = "burbuja" + (m.remitente === remitente ? " mia" : "");
    div.innerHTML = `${esc(m.texto)}<span>${hora(m.fecha_hora)}</span>`;
    caja.appendChild(div);
    caja.scrollTop = caja.scrollHeight;
  };
  const cargar = async () => {
    const data = await q(db.from("mensaje").select("*").eq("dni_jugador", dni).eq("cif_club", cif).order("fecha_hora"));
    if (!data.length && !vistos.size) caja.innerHTML = `<p class="muted">Todavía no hay mensajes. ¡Saluda!</p>`;
    data.forEach(pintar);
  };
  try { await cargar(); } catch (err) { caja.innerHTML = errorBox(err); return; }

  // Mensajes nuevos en tiempo real (y, por si acaso, un repaso cada 10 s)
  if (canalChat) db.removeChannel(canalChat);
  canalChat = db.channel(`chat-${dni}-${cif}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "mensaje", filter: `dni_jugador=eq.${dni}` }, (p) => { if (p.new.cif_club === cif) pintar(p.new); })
    .subscribe();
  const repaso = setInterval(() => { if (location.hash.startsWith("#/chat/")) cargar().catch(() => {}); else clearInterval(repaso); }, 10000);

  onSubmit(document.getElementById("f-msg"), async (d, form) => {
    const nuevo = await q(db.from("mensaje").insert({ dni_jugador: dni, cif_club: cif, texto: d.texto, remitente }).select().single());
    pintar(nuevo);
    form.reset();
    form.texto.focus();
  });
  document.querySelector("#f-msg input").focus();
}

// ---------- router ----------
async function router() {
  const [ruta, qs] = location.hash.replace(/^#\/?/, "").split("?");
  const params = new URLSearchParams(qs || "");
  const [seccion, a, b] = ruta.split("/").map(decodeURIComponent);
  marcarNav();
  if (seccion !== "chat" && canalChat) { db.removeChannel(canalChat); canalChat = null; }
  window.scrollTo(0, 0);
  try {
    if (seccion === "entrar") return vistaEntrar();
    if (seccion === "registro") return vistaRegistro(params);
    if (seccion === "completar") return vistaCompletar();
    if (seccion === "jugadores" && a) return await vistaFichaJugador(a);
    if (seccion === "jugadores") return await vistaJugadores();
    if (seccion === "clubes" && a) return await vistaClub(a);
    if (seccion === "clubes") return await vistaClubes();
    if (seccion === "plazas") return await vistaPlazas();
    if (seccion === "pruebas") return await vistaPruebas();
    if (seccion === "mensajes") return await vistaMensajes();
    if (seccion === "chat" && a && b) return await vistaChat(a, b);
    return await vistaInicio();
  } catch (err) {
    console.error(err);
    app.innerHTML = errorBox(err);
  }
}

db.auth.onAuthStateChange((evento) => {
  if (evento === "SIGNED_IN" || evento === "SIGNED_OUT" || evento === "USER_UPDATED") setTimeout(() => cargarSesion(), 0);
});
window.addEventListener("hashchange", router);
await cargarSesion();
router();
