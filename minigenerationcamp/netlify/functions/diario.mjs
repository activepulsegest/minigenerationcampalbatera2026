import { store, json, listKeys, clean, grupoDe, checkMonitor } from "../lib/shared.mjs";

const DIAS = ["2026-12-22", "2026-12-23", "2026-12-28", "2026-12-29", "2026-12-30"];
const GRUPOS = ["Minis", "Explorers", "Adventurers", "Todos los grupos"];

export default async (req) => {
  if (!process.env.MONITOR_PASSWORD && !process.env.ADMIN_PASSWORD)
    return json({ error: "Falta configurar la variable MONITOR_PASSWORD en Netlify." }, 500);
  if (!checkMonitor(req)) return json({ error: "Contraseña incorrecta" }, 401);
  const s = store();

  // Listado de participantes por grupo (solo nombre y apellidos) para pasar lista
  if (req.method === "GET") {
    const grupos = { Minis: [], Explorers: [], Adventurers: [] };
    for (const key of await listKeys("insc/")) {
      const d = await s.get(key, { type: "json" });
      if (!d) continue;
      grupos[grupoDe(d.nino_curso)].push({
        nombre: `${d.nino_nombre} ${d.nino_apellidos}`,
        alergias: (d.alergenos || []).filter((a) => a !== "Ninguna").concat(d.otras_alergias ? [d.otras_alergias] : []).join(", "),
      });
    }
    Object.values(grupos).forEach((g) => g.sort((a, b) => a.nombre.localeCompare(b.nombre, "es")));
    return json({ grupos });
  }

  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  let b;
  try { b = await req.json(); } catch { return json({ error: "Datos no válidos" }, 400); }
  const e = {
    monitor: clean(b.monitor, 120),
    fecha: clean(b.fecha, 10),
    grupo: clean(b.grupo, 30),
    asistentes: Number.isFinite(+b.asistentes) ? +b.asistentes : null,
    faltas: Array.isArray(b.faltas) ? b.faltas.slice(0, 60).map((x) => clean(String(x), 120)) : [],
    faltas_otras: clean(b.faltas_otras, 500),
    satisfaccion: Number(b.satisfaccion),
    actividades: Array.isArray(b.actividades) ? b.actividades.slice(0, 20).map((x) => clean(String(x), 80)) : [],
    actividades_detalle: clean(b.actividades_detalle, 2000),
    hay_incidencias: clean(b.hay_incidencias, 5),
    incidencias: clean(b.incidencias, 2000),
    observaciones: clean(b.observaciones, 2000),
  };
  if (!e.monitor || !DIAS.includes(e.fecha) || !GRUPOS.includes(e.grupo) || !(e.satisfaccion >= 1 && e.satisfaccion <= 5))
    return json({ error: "Completa nombre, jornada, grupo y grado de satisfacción." }, 400);
  if (e.hay_incidencias === "Sí" && !e.incidencias) return json({ error: "Describe la incidencia." }, 400);
  const ts = new Date().toISOString();
  await s.setJSON(`diario/${e.fecha}-${ts}-${Math.random().toString(36).slice(2, 6)}`, { ...e, registrado: ts });
  return json({ ok: true });
};

export const config = { path: "/api/diario" };
