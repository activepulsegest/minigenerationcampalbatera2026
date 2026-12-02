import { store, json, clean, encuestaAbierta } from "../lib/shared.mjs";

export default async (req) => {
  if (req.method === "GET") return json({ abierta: encuestaAbierta() });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  if (!encuestaAbierta()) return json({ error: "La encuesta se abrirá al terminar el campus, el 30 de diciembre a las 13:00 h." }, 403);
  let b;
  try { b = await req.json(); } catch { return json({ error: "Datos no válidos" }, 400); }
  if (b.website) return json({ ok: true });
  const nota = (v) => { const n = Number(v); return n >= 1 && n <= 5 ? n : null; };
  const r = {
    general: nota(b.general), monitores: nota(b.monitores), actividades: nota(b.actividades),
    organizacion: nota(b.organizacion), instalaciones: nota(b.instalaciones),
    repetiria: clean(b.repetiria, 20), dia_favorito: clean(b.dia_favorito, 60),
    lo_mejor: clean(b.lo_mejor, 1500), mejorar: clean(b.mejorar, 1500),
  };
  if (!r.general) return json({ error: "Indica al menos la valoración general" }, 400);
  const ts = new Date().toISOString();
  await store().setJSON(`enc/${ts}-${Math.random().toString(36).slice(2, 8)}`, { ...r, fecha: ts });
  return json({ ok: true });
};

export const config = { path: "/api/encuesta" };
