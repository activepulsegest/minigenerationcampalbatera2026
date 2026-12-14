import { store, json, listKeys, clean, grupoDe, authMonitor } from "../lib/shared.mjs";
import { LISTAS } from "../lib/listas.mjs";

const DIAS = ["2026-12-22", "2026-12-23", "2026-12-28", "2026-12-29", "2026-12-30"];
const slug = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const edad = (nac) => {
  if (!nac) return "";
  const b = new Date(nac + "T12:00:00"), s = new Date("2026-12-22T12:00:00");
  let a = s.getFullYear() - b.getFullYear();
  if (s.getMonth() < b.getMonth() || (s.getMonth() === b.getMonth() && s.getDate() < b.getDate())) a--;
  return a;
};

async function alumnos() {
  if (LISTAS.length) {
    return LISTAS.map((a) => ({ id: slug(`${a.nombre}-${a.apellidos}`), ...a }));
  }
  const s = store();
  const out = [];
  for (const key of await listKeys("insc/")) {
    const d = await s.get(key, { type: "json" });
    if (!d) continue;
    const alg = (d.alergenos || []).filter((x) => x !== "Ninguna").concat(d.otras_alergias ? [d.otras_alergias] : []).join(", ");
    out.push({
      id: slug(`${d.nino_nombre}-${d.nino_apellidos}-${d.nino_nacimiento}`),
      nombre: d.nino_nombre, apellidos: d.nino_apellidos, grupo: grupoDe(d.nino_curso),
      edad: edad(d.nino_nacimiento), curso: d.nino_curso,
      tutor: `${d.tutor_nombre} ${d.tutor_apellidos} (${(d.tutor_relacion || "").toLowerCase()})`,
      telefono: d.tutor_telefono, email: d.tutor_email,
      emergencia: [d.emergencia_nombre, d.emergencia_telefono].filter(Boolean).join(" · "),
      alergias: alg, medicacion: d.medicacion || "", salud: d.salud_info || "", observaciones: d.info_relevante || "",
      recogida: d.autorizados_recogida || "", salida_solo: false,
      imagen: d.imagen_activepulse === "No" || d.imagen_ayuntamiento === "No"
        ? `ActivePulse: ${d.imagen_activepulse} · Ayto.: ${d.imagen_ayuntamiento}` : "Sí",
    });
  }
  return out;
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  const yo = authMonitor(req);
  if (!yo) return json({ error: "Usuario o contraseña incorrectos" }, 401);
  let b = {};
  try { b = await req.json(); } catch {}
  const s = store();

  switch (b.action) {
    case "login":
      return json({ ok: true, yo });

    case "datos": {
      const lista = (await alumnos()).sort((a, c) => `${a.apellidos} ${a.nombre}`.localeCompare(`${c.apellidos} ${c.nombre}`, "es"));
      return json({ ok: true, yo, alumnos: lista });
    }

    case "asistencia_get": {
      if (!DIAS.includes(b.fecha) || !b.grupo) return json({ error: "Fecha o grupo no válidos" }, 400);
      const r = await s.get(`asist/${b.fecha}/${slug(b.grupo)}`, { type: "json" });
      return json({ ok: true, registro: r || null });
    }

    case "asistencia_set": {
      if (!DIAS.includes(b.fecha) || !b.grupo || !Array.isArray(b.lista)) return json({ error: "Datos de asistencia no válidos" }, 400);
      const lista = b.lista.slice(0, 80).map((x) => ({
        id: clean(x.id, 120), nombre: clean(x.nombre, 160),
        estado: ["presente", "falta", "retraso"].includes(x.estado) ? x.estado : "presente",
        nota: clean(x.nota, 300),
      }));
      const reg = { fecha: b.fecha, grupo: clean(b.grupo, 40), monitor: yo.nombre, registrado: new Date().toISOString(), lista };
      await s.setJSON(`asist/${b.fecha}/${slug(b.grupo)}`, reg);
      return json({ ok: true, registro: reg });
    }

    case "diario": {
      const d = b.datos || {};
      const nota = (v) => { const n = Number(v); return n >= 1 && n <= 5 ? n : null; };
      const e = {
        fecha: clean(d.fecha, 10), monitor: yo.nombre, rol: yo.rol,
        instalaciones: (d.instalaciones || []).slice(0, 10).map((x) => clean(String(x), 60)),
        grupos: (d.grupos || []).slice(0, 5).map((x) => clean(String(x), 40)),
        material: (d.material || []).slice(0, 30).map((x) => clean(String(x), 60)),
        material_otro: clean(d.material_otro, 500),
        actividades: Object.fromEntries(Object.entries(d.actividades || {}).slice(0, 5).map(([g, t]) => [clean(g, 40), clean(t, 1500)])),
        valoraciones: Object.fromEntries(Object.entries(d.valoraciones || {}).slice(0, 12).map(([k, v]) => [clean(k, 60), nota(v)])),
        hay_incidencias: d.hay_incidencias === "Sí" ? "Sí" : "No",
        incidencias: (d.incidencias || []).slice(0, 10).map((i) => ({
          tipo: clean(i.tipo, 40), grupo: clean(i.grupo, 40), alumno: clean(i.alumno, 160), descripcion: clean(i.descripcion, 2000),
          medidas: clean(i.medidas, 1500), aviso_pedro: clean(i.aviso_pedro, 5), aviso_familia: clean(i.aviso_familia, 5),
        })),
        observaciones: clean(d.observaciones, 2000),
      };
      if (!DIAS.includes(e.fecha) || !e.grupos.length || !e.instalaciones.length) return json({ error: "Indica la fecha, al menos un grupo y una instalación." }, 400);
      if (e.hay_incidencias === "Sí" && !e.incidencias.some((i) => i.descripcion)) return json({ error: "Describe la incidencia." }, 400);
      const ts = new Date().toISOString();
      await s.setJSON(`diario/${e.fecha}-${ts}-${yo.usuario}`, { ...e, registrado: ts });
      return json({ ok: true });
    }

    case "resumen": {
      if (!yo.coord) return json({ error: "Solo para coordinación" }, 403);
      const fecha = DIAS.includes(b.fecha) ? b.fecha : DIAS[0];
      const asist = await Promise.all((await listKeys(`asist/${fecha}/`)).map((k) => s.get(k, { type: "json" })));
      const diarios = await Promise.all((await listKeys(`diario/${fecha}-`)).map((k) => s.get(k, { type: "json" })));
      return json({ ok: true, fecha, asistencia: asist.filter(Boolean), diarios: diarios.filter(Boolean) });
    }

    default:
      return json({ error: "Acción desconocida" }, 400);
  }
};

export const config = { path: "/api/monitores" };
