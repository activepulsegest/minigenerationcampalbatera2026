(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const DEMO = new URLSearchParams(location.search).has("demo") || location.protocol === "file:";

  /* =====================================================================
     CONFIGURACIÓN DEL CAMPUS (horario, grupos y rotaciones)
     ===================================================================== */
  const DIAS = [
    { f: "2026-12-22", d: "Lun", n: 22, tema: "Welcome Day" },
    { f: "2026-12-23", d: "Mar", n: 23, tema: "Sports Day" },
    { f: "2026-12-28", d: "Lun", n: 28, tema: "Discovery Day" },
    { f: "2026-12-29", d: "Mar", n: 29, tema: "Inclusion Day" },
    { f: "2026-12-30", d: "Mié", n: 30, tema: "Big Final Party" },
  ];
  const GRUPOS = [
    { id: "Minis", edad: "Infantil · 3 a 5 años", color: "#16B26A" },
    { id: "Explorers", edad: "1.º a 3.º de Primaria", color: "#3B4BFF" },
    { id: "Adventurers", edad: "4.º a 6.º de Primaria", color: "#FF6B2C" },
  ];
  const BLOQUES = {
    individuales: { nombre: "Deportes individuales", monitor: "Mario Leal", usuario: "mario", color: "#FFC72C", ej: "Atletismo, tenis, pádel, habilidades motrices" },
    colectivos: { nombre: "Deportes colectivos", monitor: "Félix", usuario: "felix", color: "#3B4BFF", ej: "Fútbol, baloncesto, voleibol, balonmano" },
    alternativos: { nombre: "Deportes alternativos", monitor: "Alejandro", usuario: "alejandro", color: "#8B3FD9", ej: "Ultimate, colpbol, floorball, juegos de puntería" },
  };
  // Rotación: bloque que hace cada grupo en el turno 1, 2 y 3
  const ROTACION = {
    Minis: ["individuales", "colectivos", "alternativos"],
    Explorers: ["colectivos", "alternativos", "individuales"],
    Adventurers: ["alternativos", "individuales", "colectivos"],
  };
  const HORARIO = [
    { ini: "09:00", fin: "09:15", tipo: "comun", titulo: "Recepción", lugar: "Pabellón Municipal “Santiago Sanz”", nota: "Pasar lista de cada grupo." },
    { ini: "09:15", fin: "10:15", tipo: "turno", turno: 0, titulo: "1.er turno de actividad" },
    { ini: "10:15", fin: "10:45", tipo: "almuerzo", titulo: "Almuerzo · todos los grupos", lugar: "Lateral exterior del pabellón", nota: "Sacar papeleras para que todo quede limpio." },
    { ini: "10:45", fin: "11:45", tipo: "turno", turno: 1, titulo: "Cambio de bloque" },
    { ini: "11:45", fin: "12:45", tipo: "turno", turno: 2, titulo: "Última rotación" },
    { ini: "12:45", fin: "13:00", tipo: "comun", titulo: "Salida de todos los grupos", lugar: "Pabellón Municipal", nota: "Entrega solo a familias o personas autorizadas." },
  ];
  const INSTALACIONES = ["Pabellón", "Campo de fútbol", "Pistas de tenis", "Pistas de pádel", "Pista de atletismo"];
  const MATERIAL = ["Balones de fútbol", "Balones de baloncesto", "Balones de voleibol", "Balones de balonmano", "Raquetas de tenis", "Palas de pádel", "Pelotas", "Conos", "Picas", "Aros", "Petos", "Vallas", "Colchonetas", "Discos voladores", "Sticks de floorball", "Bolas de boccia", "Cuerdas", "Testigos", "Escalera de agilidad"];
  const VALORACIONES = [
    ["participacion", "Participación e implicación del alumnado"],
    ["comportamiento", "Comportamiento del grupo"],
    ["horario", "Cumplimiento del horario"],
    ["adecuacion", "Actividades adecuadas a la edad"],
    ["seguridad", "Seguridad durante la sesión"],
    ["material", "Estado de instalaciones y material"],
    ["equipo", "Coordinación con el equipo"],
    ["general", "Valoración general de la sesión"],
  ];
  const TIPOS_INC = ["Lesión o golpe", "Salud / malestar", "Conducta (2.º o 3.º aviso)", "Aparato electrónico requisado", "Material o instalación", "Recogida / familia", "Otra"];

  /* =====================================================================
     ESTADO Y API
     ===================================================================== */
  let CRED = null, YO = null, ALUMNOS = [];
  const hoyISO = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
  const diaPorDefecto = (DIAS.find((d) => d.f === hoyISO) || DIAS.find((d) => d.f > hoyISO) || DIAS[DIAS.length - 1]).f;
  const sel = { hoy: diaPorDefecto, lista: diaPorDefecto, diario: diaPorDefecto, coord: diaPorDefecto };
  let grupoLista = null;

  const demoAlumnos = () => [
    { id: "a1", nombre: "Lucía", apellidos: "Pérez García", grupo: "Minis", edad: 4, curso: "Infantil 4 años", tutor: "Ana García (madre)", telefono: "600000001", emergencia: "Juan Pérez · 600000002", alergias: "Frutos secos", medicacion: "", salud: "", observaciones: "", recogida: "Abuela Carmen Sáez", imagen: "Sí" },
    { id: "a2", nombre: "Mario", apellidos: "López Ruiz", grupo: "Minis", edad: 5, curso: "Infantil 5 años", tutor: "Pedro López (padre)", telefono: "600000003", emergencia: "", alergias: "", medicacion: "", salud: "", observaciones: "Le cuesta separarse de mamá al llegar", recogida: "", imagen: "ActivePulse: Sí · Ayto.: No" },
    { id: "a3", nombre: "Ana", apellidos: "Martínez Sáez", grupo: "Explorers", edad: 7, curso: "2.º de Primaria", tutor: "Rosa Sáez (madre)", telefono: "600000004", emergencia: "Tío Luis · 600000005", alergias: "", medicacion: "Ventolin si tiene tos fuerte", salud: "Asma leve", observaciones: "", recogida: "", imagen: "Sí" },
    { id: "a4", nombre: "Hugo", apellidos: "Sánchez Gil", grupo: "Adventurers", edad: 11, curso: "6.º de Primaria", tutor: "Marta Gil (madre)", telefono: "600000006", emergencia: "", alergias: "", medicacion: "", salud: "", observaciones: "", recogida: "", imagen: "Sí" },
  ];
  const demoStore = { asist: {} };

  async function api(action, payload = {}) {
    if (DEMO) {
      await new Promise((r) => setTimeout(r, 200));
      const yo = { usuario: CRED.u, ...({ pedro: { nombre: "Pedro", rol: "Coordinador", bloque: "coordinacion", coord: true }, felix: { nombre: "Félix", rol: "Deportes colectivos", bloque: "colectivos" }, alejandro: { nombre: "Alejandro", rol: "Deportes alternativos", bloque: "alternativos" }, mario: { nombre: "Mario Leal", rol: "Deportes individuales", bloque: "individuales" } }[CRED.u]) };
      if (action === "login") return { ok: true, yo };
      if (action === "datos") return { ok: true, yo, alumnos: demoAlumnos() };
      if (action === "asistencia_get") return { ok: true, registro: demoStore.asist[payload.fecha + payload.grupo] || null };
      if (action === "asistencia_set") { const r = { ...payload, monitor: yo.nombre, registrado: new Date().toISOString() }; demoStore.asist[payload.fecha + payload.grupo] = r; return { ok: true, registro: r }; }
      if (action === "diario") return { ok: true };
      if (action === "resumen") return { ok: true, asistencia: Object.values(demoStore.asist).filter((a) => a.fecha === payload.fecha), diarios: [] };
    }
    const r = await fetch("/api/monitores", {
      method: "POST",
      headers: { "content-type": "application/json", "x-user": CRED.u, "x-pass": CRED.p },
      body: JSON.stringify({ action, ...payload }),
    });
    const b = await r.json().catch(() => ({}));
    if (r.status === 401) { logout(); throw new Error(b.error || "Sesión caducada"); }
    if (!r.ok) throw new Error(b.error || "No se ha podido conectar. Revisa la cobertura.");
    return b;
  }

  const toast = (msg, ok = true) => {
    const t = $("#toast");
    t.textContent = msg; t.className = "mon-toast " + (ok ? "is-ok" : "is-err"); t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3200);
  };

  /* =====================================================================
     LOGIN
     ===================================================================== */
  $("#form-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, err = $(".mon-error", f);
    if (!f.usuario.value || !f.pass.value) { err.textContent = "Elige tu usuario y escribe la contraseña."; err.hidden = false; return; }
    CRED = { u: f.usuario.value, p: f.pass.value };
    try { await start(); try { sessionStorage.setItem("mgsc-mon2", JSON.stringify(CRED)); } catch {} }
    catch (x) { CRED = null; err.textContent = x.message; err.hidden = false; }
  });
  function logout() {
    try { sessionStorage.removeItem("mgsc-mon2"); } catch {}
    CRED = null; YO = null; ALUMNOS = [];
    $("#app").hidden = true; $("#login").hidden = false; $("#form-login").reset();
  }
  $("#salir").addEventListener("click", logout);

  async function start() {
    const d = await api("datos");
    YO = d.yo; ALUMNOS = d.alumnos || [];
    $("#login").hidden = true; $("#app").hidden = false;
    $("#yo-nombre").textContent = YO.nombre; $("#yo-rol").textContent = YO.rol;
    $("#yo-ini").textContent = YO.nombre[0];
    $("#yo-ini").style.background = BLOQUES[YO.bloque]?.color || "#FFC72C";
    $("#diario-yo").textContent = `${YO.nombre} · ${YO.rol}`;
    $$("[data-coord]").forEach((b) => (b.hidden = !YO.coord));
    renderDays(); renderHorario(); renderListaGrupos(); renderDiario(); renderContactos();
    if (YO.coord) renderCoord();
  }
  try { const c = JSON.parse(sessionStorage.getItem("mgsc-mon2") || "null"); if (c) { CRED = c; start().catch(logout); } } catch {}

  /* =====================================================================
     NAVEGACIÓN
     ===================================================================== */
  $$(".mon-tabs button").forEach((b) => b.addEventListener("click", () => {
    $$(".mon-tabs button").forEach((x) => x.classList.toggle("is-active", x === b));
    $$(".mon-panel").forEach((p) => p.classList.toggle("is-active", p.dataset.panel === b.dataset.tab));
    if (b.dataset.tab === "coord") renderCoord();
    scrollTo(0, 0);
  }));

  function renderDays() {
    $$("[data-days]").forEach((box) => {
      const k = box.dataset.days;
      box.innerHTML = DIAS.map((d) => `<button type="button" data-f="${d.f}" class="${d.f === sel[k] ? "is-on" : ""} ${d.f === hoyISO ? "is-today" : ""}"><small>${d.d}</small><b>${d.n}</b></button>`).join("");
      box.onclick = (e) => {
        const b = e.target.closest("button"); if (!b) return;
        sel[k] = b.dataset.f;
        $$("button", box).forEach((x) => x.classList.toggle("is-on", x === b));
        if (k === "hoy") renderHorario();
        if (k === "lista" && grupoLista) loadLista();
        if (k === "coord") renderCoord();
      };
    });
    const t = DIAS.find((d) => d.f === hoyISO);
    $("#top-dia").textContent = t ? `Hoy · ${t.tema}` : "";
  }

  /* =====================================================================
     HORARIO
     ===================================================================== */
  const ahoraMin = () => { const n = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Madrid" })); return n.getHours() * 60 + n.getMinutes(); };
  const toMin = (h) => +h.slice(0, 2) * 60 + +h.slice(3);
  const isNow = (s) => sel.hoy === hoyISO && ahoraMin() >= toMin(s.ini) && ahoraMin() < toMin(s.fin);
  const bloqueTag = (b) => `<span class="mon-bloque" style="--c:${BLOQUES[b].color}">${BLOQUES[b].nombre}</span>`;

  function slotHTML(s, inner) {
    return `<li class="mon-slot mon-slot--${s.tipo} ${isNow(s) ? "is-now" : ""}">
      <time>${s.ini}<span>${s.fin}</span></time>
      <div class="mon-slot__body">${isNow(s) ? '<em class="mon-now">Ahora</em>' : ""}<h4>${s.titulo}</h4>${inner}</div></li>`;
  }
  function renderHorario() {
    const d = DIAS.find((x) => x.f === sel.hoy);
    $("#hoy-titulo").textContent = `${d.n} de diciembre · ${d.tema}`;
    // Mi horario
    let mio;
    if (YO.bloque && BLOQUES[YO.bloque]) {
      const b = BLOQUES[YO.bloque];
      mio = `<p class="mon-lead">Tu bloque: <b>${b.nombre}</b>. Los grupos rotan y vienen a ti. <small>${b.ej}</small></p><ol class="mon-timeline">` +
        HORARIO.map((s) => {
          if (s.tipo !== "turno") return slotHTML(s, `<p>${s.lugar ? esc(s.lugar) + ". " : ""}${s.nota || ""}</p>`);
          const g = GRUPOS.find((g) => ROTACION[g.id][s.turno] === YO.bloque);
          return slotHTML(s, `<p class="mon-grp" style="--c:${g.color}"><b>${g.id}</b> <small>${g.edad}</small></p>`);
        }).join("") + "</ol>";
    } else {
      mio = `<p class="mon-lead">Coordinación general: recepción, almuerzo y salida en el pabellón, apoyo a los tres bloques y apertura y cierre de la instalación.</p><ol class="mon-timeline">` +
        HORARIO.map((s) => s.tipo !== "turno"
          ? slotHTML(s, `<p>${s.lugar ? esc(s.lugar) + ". " : ""}${s.nota || ""}</p>`)
          : slotHTML(s, `<div class="mon-mini">${GRUPOS.map((g) => `<p><b style="color:${g.color}">${g.id}</b> → ${BLOQUES[ROTACION[g.id][s.turno]].nombre} <small>(${BLOQUES[ROTACION[g.id][s.turno]].monitor})</small></p>`).join("")}</div>`)
        ).join("") + `<li class="mon-slot mon-slot--comun"><time>13:00</time><div class="mon-slot__body"><h4>Cierre</h4><p>Luces apagadas, instalación cerrada y alarma puesta.</p></div></li></ol>`;
    }
    $("#vista-mio").innerHTML = mio;
    // Por grupo
    $("#vista-grupos").innerHTML = GRUPOS.map((g) => `<article class="mon-gcard" style="--c:${g.color}"><h3>${g.id}<small>${g.edad}</small></h3><ol class="mon-timeline">` +
      HORARIO.map((s) => s.tipo !== "turno"
        ? slotHTML(s, `<p>${s.lugar ? esc(s.lugar) + ". " : ""}${s.nota || ""}</p>`)
        : slotHTML(s, `<p>${bloqueTag(ROTACION[g.id][s.turno])} con ${BLOQUES[ROTACION[g.id][s.turno]].monitor}</p>`)
      ).join("") + "</ol></article>").join("");
    // Rotación
    const turnos = HORARIO.filter((s) => s.tipo === "turno");
    $("#vista-rotacion").innerHTML = `<div class="mon-table"><table><thead><tr><th>Turno</th>${GRUPOS.map((g) => `<th style="color:${g.color}">${g.id}</th>`).join("")}</tr></thead><tbody>` +
      turnos.map((s) => `<tr class="${isNow(s) ? "is-now" : ""}"><th>${s.ini}<br>${s.fin}</th>${GRUPOS.map((g) => { const b = BLOQUES[ROTACION[g.id][s.turno]]; return `<td style="--c:${b.color}"><b>${b.nombre.replace("Deportes ", "")}</b><small>${b.monitor}</small></td>`; }).join("")}</tr>`).join("") +
      `</tbody></table></div><p class="mon-hint">Recepción 9:00–9:15, almuerzo 10:15–10:45 y salida 12:45–13:00: todos los grupos juntos en el pabellón.</p>`;
  }
  $$(".mon-seg button").forEach((b) => b.addEventListener("click", () => {
    $$(".mon-seg button").forEach((x) => x.classList.toggle("is-on", x === b));
    ["mio", "grupos", "rotacion"].forEach((v) => ($("#vista-" + v).hidden = v !== b.dataset.vista));
  }));
  setInterval(() => { if (YO && $('[data-panel="hoy"]').classList.contains("is-active")) renderHorario(); }, 60000);

  /* =====================================================================
     LISTA DE ASISTENCIA
     ===================================================================== */
  const gruposDatos = () => {
    const ids = GRUPOS.map((g) => g.id);
    ALUMNOS.forEach((a) => { if (a.grupo && !ids.includes(a.grupo)) ids.push(a.grupo); });
    return ids;
  };
  const alertas = (a) => [
    a.alergias && `<span class="tag tag--alg">Alergia: ${esc(a.alergias)}</span>`,
    a.medicacion && `<span class="tag tag--med">Medicación</span>`,
    a.salud && `<span class="tag tag--sal">Salud</span>`,
    a.imagen && a.imagen !== "Sí" && `<span class="tag tag--img">Sin fotos</span>`,
    a.salida_solo && `<span class="tag tag--ok">Puede salir solo</span>`,
  ].filter(Boolean).join("");

  function renderListaGrupos() {
    $("#lista-grupos").innerHTML = gruposDatos().map((g) => {
      const n = ALUMNOS.filter((a) => a.grupo === g).length;
      return `<button type="button" data-g="${esc(g)}">${esc(g)} <small>${n}</small></button>`;
    }).join("");
    $("#lista-grupos").onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      grupoLista = b.dataset.g;
      $$("#lista-grupos button").forEach((x) => x.classList.toggle("is-on", x === b));
      loadLista();
    };
  }
  async function loadLista() {
    const kids = ALUMNOS.filter((a) => a.grupo === grupoLista);
    const roll = $("#roll");
    if (!kids.length) { roll.innerHTML = `<p class="mon-empty">Todavía no hay alumnos en ${esc(grupoLista)}. Las listas aparecerán cuando estén cargadas.</p>`; $("#roll-bar").hidden = true; $("#lista-estado").hidden = true; return; }
    roll.innerHTML = `<p class="mon-empty">Cargando…</p>`;
    let reg = null;
    try { reg = (await api("asistencia_get", { fecha: sel.lista, grupo: grupoLista })).registro; } catch (x) { toast(x.message, false); }
    const prev = Object.fromEntries((reg?.lista || []).map((x) => [x.id, x]));
    roll.innerHTML = `<div class="mon-roll__all"><button type="button" data-all>Marcar todos presentes</button></div><ul>` + kids.map((a) => {
      const st = prev[a.id]?.estado || "presente";
      return `<li class="mon-kid is-${st}" data-id="${esc(a.id)}" data-nombre="${esc(a.nombre + " " + a.apellidos)}">
        <button type="button" class="mon-kid__main" aria-label="Cambiar presente o falta">
          <span class="mon-check" aria-hidden="true"></span>
          <span class="mon-kid__name"><b>${esc(a.nombre)} ${esc(a.apellidos)}</b>${alertas(a) ? `<span class="mon-kid__tags">${alertas(a)}</span>` : ""}</span>
        </button>
        <div class="mon-kid__st" role="group" aria-label="Estado">
          <button type="button" data-st="presente" title="Presente">P</button>
          <button type="button" data-st="falta" title="Falta">F</button>
          <button type="button" data-st="retraso" title="Retraso">R</button>
        </div>
        <input class="mon-kid__note" placeholder="Nota (opcional)" value="${esc(prev[a.id]?.nota || "")}">
      </li>`;
    }).join("") + "</ul>";
    $("#roll-bar").hidden = false;
    const est = $("#lista-estado");
    if (reg) { est.hidden = false; est.textContent = `Guardada por ${reg.monitor} a las ${new Date(reg.registrado).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}. Puedes corregirla y volver a guardar.`; }
    else { est.hidden = false; est.textContent = "Lista sin guardar todavía para este día."; }
    count();
  }
  const setSt = (li, st) => { li.classList.remove("is-presente", "is-falta", "is-retraso"); li.classList.add("is-" + st); };
  $("#roll").addEventListener("click", (e) => {
    if (e.target.closest("[data-all]")) { $$(".mon-kid").forEach((li) => setSt(li, "presente")); return count(); }
    const li = e.target.closest(".mon-kid"); if (!li) return;
    const b = e.target.closest("[data-st]");
    if (b) setSt(li, b.dataset.st);
    else if (e.target.closest(".mon-kid__main")) setSt(li, li.classList.contains("is-presente") ? "falta" : "presente");
    count();
  });
  function count() {
    $("#c-pres").textContent = $$(".mon-kid.is-presente").length;
    $("#c-falta").textContent = $$(".mon-kid.is-falta").length;
    $("#c-ret").textContent = $$(".mon-kid.is-retraso").length;
  }
  $("#guardar-lista").addEventListener("click", async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    const lista = $$(".mon-kid").map((li) => ({ id: li.dataset.id, nombre: li.dataset.nombre, estado: ["presente", "falta", "retraso"].find((s) => li.classList.contains("is-" + s)), nota: $(".mon-kid__note", li).value }));
    try {
      const r = await api("asistencia_set", { fecha: sel.lista, grupo: grupoLista, lista });
      toast(`Asistencia de ${grupoLista} guardada`);
      $("#lista-estado").textContent = `Guardada por ${r.registro.monitor} a las ${new Date(r.registro.registrado).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}.`;
    } catch (x) { toast(x.message, false); } finally { btn.disabled = false; }
  });

  /* =====================================================================
     DIARIO DE CAMPO
     ===================================================================== */
  const pick = (name, items, type = "checkbox") => items.map((v) => `<label><input type="${type}" name="${name}" value="${esc(v)}"><span>${esc(v)}</span></label>`).join("");
  function renderDiario() {
    $("#d-inst").innerHTML = pick("instalaciones", INSTALACIONES);
    $("#d-grupos").innerHTML = pick("grupos", GRUPOS.map((g) => g.id));
    $("#d-material").innerHTML = pick("material", MATERIAL);
    $("#d-vals").innerHTML = VALORACIONES.map(([k, l]) => `<div class="mon-rate"><p>${l}</p><div class="mon-scale" role="radiogroup" aria-label="${l}">${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="v_${k}" value="${n}"><span>${n}</span></label>`).join("")}</div></div>`).join("");
    $("#d-incs").innerHTML = ""; addInc();
    // Preselecciona los grupos que pasan por el bloque del monitor
    if (YO.bloque && BLOQUES[YO.bloque]) $$('[name="grupos"]').forEach((c) => (c.checked = true));
    renderActs();
  }
  function renderActs() {
    const gs = $$('[name="grupos"]:checked').map((c) => c.value);
    const prev = Object.fromEntries($$("#d-acts textarea").map((t) => [t.dataset.g, t.value]));
    $("#d-acts").innerHTML = gs.length ? gs.map((g) => {
      const c = GRUPOS.find((x) => x.id === g)?.color || "#121A6B";
      return `<label class="mon-act" style="--c:${c}"><span>${esc(g)}</span><textarea rows="2" data-g="${esc(g)}" placeholder="Deportes, juegos y ejercicios realizados…">${esc(prev[g] || "")}</textarea></label>`;
    }).join("") : `<p class="mon-hint">Marca primero los grupos.</p>`;
  }
  $("#d-grupos").addEventListener("change", renderActs);
  function addInc() {
    const i = $$(".mon-inc").length + 1;
    const div = document.createElement("div");
    div.className = "mon-inc";
    div.innerHTML = `<p class="mon-inc__n">Incidencia ${i}</p>
      <div class="mon-grid2">
        <label>Tipo<select data-k="tipo"><option value="">Selecciona…</option>${TIPOS_INC.map((t) => `<option>${t}</option>`).join("")}</select></label>
        <label>Grupo<select data-k="grupo"><option value="">—</option>${GRUPOS.map((g) => `<option>${g.id}</option>`).join("")}</select></label>
      </div>
      <label>Alumno/a implicado <small>(si procede)</small><input data-k="alumno" list="dl-alumnos"></label>
      <label>¿Qué ha pasado?<textarea data-k="descripcion" rows="3"></textarea></label>
      <label>Medidas tomadas<textarea data-k="medidas" rows="2" placeholder="Cura con botiquín, pausa, se habló con la familia…"></textarea></label>
      <div class="mon-grid2">
        <div><p class="mon-small">¿Comunicada a Pedro?</p><div class="mon-pick mon-pick--sm"><label><input type="radio" name="ap${i}" data-k="aviso_pedro" value="Sí"><span>Sí</span></label><label><input type="radio" name="ap${i}" data-k="aviso_pedro" value="No"><span>No</span></label></div></div>
        <div><p class="mon-small">¿Avisada la familia?</p><div class="mon-pick mon-pick--sm"><label><input type="radio" name="af${i}" data-k="aviso_familia" value="Sí"><span>Sí</span></label><label><input type="radio" name="af${i}" data-k="aviso_familia" value="No"><span>No</span></label></div></div>
      </div>`;
    $("#d-incs").append(div);
    if (!$("#dl-alumnos")) {
      const dl = document.createElement("datalist"); dl.id = "dl-alumnos";
      dl.innerHTML = ALUMNOS.map((a) => `<option value="${esc(a.nombre + " " + a.apellidos)}">`).join("");
      document.body.append(dl);
    }
  }
  $("#add-inc").addEventListener("click", addInc);
  $("#form-diario").addEventListener("change", (e) => {
    if (e.target.name === "hay_incidencias") {
      const si = e.target.value === "Sí";
      $("#d-incs").hidden = !si; $("#add-inc").hidden = !si;
    }
  });
  $("#form-diario").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, err = $(".mon-error", f);
    const vals = (n) => $$(`[name="${n}"]:checked`, f).map((c) => c.value);
    const datos = {
      fecha: sel.diario, instalaciones: vals("instalaciones"), grupos: vals("grupos"),
      material: vals("material"), material_otro: f.material_otro.value,
      actividades: Object.fromEntries($$("#d-acts textarea").map((t) => [t.dataset.g, t.value])),
      valoraciones: Object.fromEntries(VALORACIONES.map(([k]) => [k, $(`[name="v_${k}"]:checked`, f)?.value || null])),
      hay_incidencias: $('[name="hay_incidencias"]:checked', f).value,
      incidencias: $$(".mon-inc").map((d) => Object.fromEntries($$("[data-k]", d).filter((el) => el.type !== "radio" || el.checked).map((el) => [el.dataset.k, el.value]))).filter((i) => i.descripcion || i.tipo),
      observaciones: f.observaciones.value,
    };
    const falta = !datos.instalaciones.length ? "Marca al menos una instalación." : !datos.grupos.length ? "Marca al menos un grupo." :
      VALORACIONES.some(([k]) => !datos.valoraciones[k]) ? "Completa todas las valoraciones de 1 a 5." :
      datos.hay_incidencias === "Sí" && !datos.incidencias.some((i) => i.descripcion?.trim()) ? "Describe la incidencia." : "";
    if (falta) { err.textContent = falta; err.hidden = false; err.scrollIntoView({ block: "center" }); return; }
    err.hidden = true;
    const btn = $("button[type=submit]", f); btn.disabled = true;
    try {
      await api("diario", { datos });
      const d = DIAS.find((x) => x.f === datos.fecha);
      $("#diario-ok-txt").textContent = `${d.n} de diciembre · ${datos.grupos.join(", ")}${datos.hay_incidencias === "Sí" ? " · con incidencias (Pedro las verá en Coordinación)" : ""}.`;
      f.hidden = true; $("#diario-ok").hidden = false; $("#diario-ok").focus(); scrollTo(0, 0);
    } catch (x) { err.textContent = x.message; err.hidden = false; } finally { btn.disabled = false; }
  });
  $("#diario-otro").addEventListener("click", () => {
    const f = $("#form-diario"); f.reset(); renderDiario();
    $("#d-incs").hidden = true; $("#add-inc").hidden = true;
    $("#diario-ok").hidden = true; f.hidden = false; $(".mon-error", f).hidden = true;
  });

  /* =====================================================================
     CONTACTOS
     ===================================================================== */
  let cGrupo = "";
  function renderContactos() {
    $("#c-grupos").innerHTML = [`<button type="button" data-g="" class="is-on">Todos <small>${ALUMNOS.length}</small></button>`]
      .concat(gruposDatos().map((g) => `<button type="button" data-g="${esc(g)}">${esc(g)} <small>${ALUMNOS.filter((a) => a.grupo === g).length}</small></button>`)).join("");
    $("#c-grupos").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; cGrupo = b.dataset.g; $$("#c-grupos button").forEach((x) => x.classList.toggle("is-on", x === b)); drawContactos(); };
    drawContactos();
  }
  const tel = (t) => t ? `<a class="mon-tel" href="tel:${esc(String(t).replace(/[^\d+]/g, ""))}">${esc(t)}</a>` : "";
  function drawContactos() {
    const q = $("#c-buscar").value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const soloAl = $("#c-alertas").checked;
    const list = ALUMNOS.filter((a) => (!cGrupo || a.grupo === cGrupo) &&
      (!soloAl || a.alergias || a.medicacion || a.salud || a.observaciones || (a.imagen && a.imagen !== "Sí")) &&
      (!q || JSON.stringify(a).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q)));
    if (!ALUMNOS.length) { $("#contactos").innerHTML = `<p class="mon-empty">Los contactos aparecerán cuando estén cargados los listados de inscritos.</p>`; return; }
    $("#contactos").innerHTML = list.length ? list.map((a) => {
      const g = GRUPOS.find((x) => x.id === a.grupo);
      const info = [
        a.alergias && `<p class="mon-c__alert"><b>Alergias:</b> ${esc(a.alergias)}</p>`,
        a.medicacion && `<p class="mon-c__alert"><b>Medicación:</b> ${esc(a.medicacion)}</p>`,
        a.salud && `<p class="mon-c__alert"><b>Salud:</b> ${esc(a.salud)}</p>`,
        a.observaciones && `<p><b>A tener en cuenta:</b> ${esc(a.observaciones)}</p>`,
        a.recogida && `<p><b>Autorizados a recoger:</b> ${esc(a.recogida)}</p>`,
        a.imagen && a.imagen !== "Sí" && `<p class="mon-c__img"><b>Imagen:</b> ${esc(a.imagen)}</p>`,
      ].filter(Boolean).join("");
      return `<article class="mon-c" style="--c:${g?.color || "#121A6B"}">
        <header><div><h3>${esc(a.nombre)} ${esc(a.apellidos)}</h3><p>${esc(a.grupo)}${a.edad !== "" && a.edad != null ? ` · ${esc(a.edad)} años` : ""}${a.curso ? ` · ${esc(a.curso)}` : ""}</p></div>${tel(a.telefono) ? `<a class="mon-call" href="tel:${esc(String(a.telefono).replace(/[^\d+]/g, ""))}" aria-label="Llamar a ${esc(a.tutor)}"><svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg></a>` : ""}</header>
        <p><b>${esc(a.tutor || "Familia")}</b> ${tel(a.telefono)}</p>
        ${a.emergencia ? `<p><b>Emergencia:</b> ${esc(a.emergencia).replace(/(\+?\d[\d\s]{7,})/g, (m) => `<a class="mon-tel" href="tel:${m.replace(/\s/g, "")}">${m}</a>`)}</p>` : ""}
        ${info}
      </article>`;
    }).join("") : `<p class="mon-empty">Sin resultados.</p>`;
  }
  $("#c-buscar").addEventListener("input", drawContactos);
  $("#c-alertas").addEventListener("change", drawContactos);

  /* =====================================================================
     COORDINACIÓN (Pedro)
     ===================================================================== */
  async function renderCoord() {
    if (!YO?.coord) return;
    const box = $("#coord-res");
    box.innerHTML = `<p class="mon-empty">Cargando…</p>`;
    try {
      const r = await api("resumen", { fecha: sel.coord });
      const asis = gruposDatos().map((g) => {
        const a = r.asistencia.find((x) => x.grupo === g);
        const total = ALUMNOS.filter((x) => x.grupo === g).length;
        if (!a) return `<article class="mon-sum is-pending"><h3>${esc(g)}</h3><p>Lista sin pasar${total ? ` · ${total} inscritos` : ""}</p></article>`;
        const f = a.lista.filter((x) => x.estado === "falta"), rt = a.lista.filter((x) => x.estado === "retraso");
        return `<article class="mon-sum"><h3>${esc(g)}</h3><p class="mon-sum__n"><b>${a.lista.length - f.length}</b> / ${a.lista.length} presentes</p>
          ${f.length ? `<p><b>Faltan:</b> ${f.map((x) => esc(x.nombre)).join(", ")}</p>` : ""}${rt.length ? `<p><b>Retrasos:</b> ${rt.map((x) => esc(x.nombre)).join(", ")}</p>` : ""}
          <small>Pasada por ${esc(a.monitor)} · ${new Date(a.registrado).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}</small></article>`;
      }).join("");
      const incs = r.diarios.flatMap((d) => (d.incidencias || []).map((i) => ({ ...i, monitor: d.monitor })));
      const quien = ["Félix", "Alejandro", "Mario Leal", "Pedro"].map((n) => `<span class="tag ${r.diarios.some((d) => d.monitor === n) ? "tag--ok" : "tag--pend"}">${n}</span>`).join(" ");
      box.innerHTML = `<h3 class="mon-sub">Asistencia</h3><div class="mon-sums">${asis}</div>
        <h3 class="mon-sub">Diarios de campo recibidos</h3><p>${quien}</p>
        <h3 class="mon-sub">Incidencias del día</h3>${incs.length ? incs.map((i) => `<article class="mon-incard"><p><b>${esc(i.tipo || "Incidencia")}</b>${i.grupo ? ` · ${esc(i.grupo)}` : ""}${i.alumno ? ` · ${esc(i.alumno)}` : ""}</p><p>${esc(i.descripcion)}</p>${i.medidas ? `<p><b>Medidas:</b> ${esc(i.medidas)}</p>` : ""}<small>${esc(i.monitor)} · Pedro avisado: ${esc(i.aviso_pedro || "—")} · Familia avisada: ${esc(i.aviso_familia || "—")}</small></article>`).join("") : `<p class="mon-empty">Sin incidencias registradas.</p>`}
        ${r.diarios.length ? `<h3 class="mon-sub">Actividades y valoraciones</h3>` + r.diarios.map((d) => `<article class="mon-incard mon-incard--info"><p><b>${esc(d.monitor)}</b> · ${esc((d.instalaciones || []).join(", "))}</p>${Object.entries(d.actividades || {}).map(([g, t]) => t ? `<p><b>${esc(g)}:</b> ${esc(t)}</p>` : "").join("")}<small>Valoración general: ${d.valoraciones?.general ?? "—"}/5 · Comportamiento: ${d.valoraciones?.comportamiento ?? "—"}/5</small></article>`).join("") : ""}
        <p class="mon-hint">El histórico completo y la descarga a Excel están en el panel de administración.</p>`;
    } catch (x) { box.innerHTML = `<p class="mon-error">${esc(x.message)}</p>`; }
  }
})();
