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
  /^1\.º de Primaria/.test(curso) ? "Minis" : /^(2|3)\.º de Primaria/.test(curso) ? "Explorers" : "Adventurers";

export const checkMonitor = (req) => {
  const k = req.headers.get("x-monitor-key");
  const m = process.env.MONITOR_PASSWORD, a = process.env.ADMIN_PASSWORD;
  return Boolean(k) && ((m && k === m) || (a && k === a));
};
