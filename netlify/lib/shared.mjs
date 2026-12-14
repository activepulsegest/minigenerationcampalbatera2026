import { getStore } from "@netlify/blobs";

export const MAX_PLAZAS = Number(process.env.MAX_PLAZAS || 60);
// Fin de la actividad: 30/12/2026 13:00 h (Europe/Madrid, UTC+1)
export const FIN_ACTIVIDAD = new Date("2026-12-30T12:00:00Z");

export const store = () => getStore({ name: "mini-generation-camp", consistency: "strong" });

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export async function listKeys(prefix) {
  const { blobs } = await store().list({ prefix });
  return blobs.map((b) => b.key).sort();
}

export const encuestaAbierta = () =>
  process.env.SURVEY_FORCE_OPEN === "true" || Date.now() >= FIN_ACTIVIDAD.getTime();

export const clean = (v, max = 500) =>
  typeof v === "string" ? v.trim().slice(0, max) : typeof v === "boolean" ? v : "";

export const checkAdmin = (req) => {
  const pass = process.env.ADMIN_PASSWORD;
  return Boolean(pass) && req.headers.get("x-admin-key") === pass;
};

export const grupoDe = (curso = "") =>
  /^Infantil/.test(curso) ? "Minis" : /^(1|2|3)\.º de Primaria/.test(curso) ? "Explorers" : "Adventurers";

// Equipo del campus. Cada contraseña se crea en Netlify como variable de entorno.
export const EQUIPO = {
  pedro:     { nombre: "Pedro",      rol: "Coordinador",            bloque: "coordinacion", coord: true, env: "MONITOR_PEDRO" },
  felix:     { nombre: "Félix",      rol: "Deportes colectivos",    bloque: "colectivos",   env: "MONITOR_FELIX" },
  alejandro: { nombre: "Alejandro",  rol: "Deportes alternativos",  bloque: "alternativos", env: "MONITOR_ALEJANDRO" },
  mario:     { nombre: "Mario Leal", rol: "Deportes individuales",  bloque: "individuales", env: "MONITOR_MARIO" },
};

/** Devuelve el usuario del equipo si usuario y contraseña son correctos; si no, null. */
export const authMonitor = (req) => {
  const u = (req.headers.get("x-user") || "").trim().toLowerCase();
  const p = req.headers.get("x-pass") || "";
  const m = EQUIPO[u];
  if (!m) return null;
  const pass = process.env[m.env];
  if (!pass || p !== pass) return null;
  const { env, ...pub } = m;
  return { usuario: u, ...pub };
};
