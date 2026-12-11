import { MAX_PLAZAS, store, json, listKeys, clean } from "../lib/shared.mjs";

const REQUIRED = [
  "nino_nombre", "nino_apellidos", "nino_nacimiento", "nino_curso",
  "tutor_nombre", "tutor_apellidos", "tutor_dni", "tutor_relacion", "tutor_telefono", "tutor_email",
  "emergencia_nombre", "emergencia_telefono", "imagen_activepulse", "imagen_ayuntamiento",
];
const CHECKS = ["acepta_normas", "acepta_privacidad", "acepta_salud", "acepta_responsabilidad"];

// Nacidos en 2023 o antes (3 años) y como máximo 12 años al inicio
const NAC_MIN = "2013-12-23";
const NAC_MAX = "2023-12-31";

const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ error: "Datos no válidos" }, 400); }
  if (body.website) return json({ ok: true }); // honeypot anti-spam

  const d = {};
  for (const [k, v] of Object.entries(body)) {
    if (Array.isArray(v)) d[k] = v.slice(0, 20).map((x) => clean(String(x), 60));
    else d[k] = clean(v, k.includes("observaciones") || k.includes("info") ? 2000 : 300);
  }
  const falta = REQUIRED.filter((k) => !d[k]);
  if (falta.length) return json({ error: "Faltan campos obligatorios", campos: falta }, 400);
  if (CHECKS.some((k) => d[k] !== true)) return json({ error: "Debes aceptar las condiciones obligatorias" }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.tutor_email)) return json({ error: "El correo electrónico no es válido" }, 400);
  if (d.nino_nacimiento < NAC_MIN || d.nino_nacimiento > NAC_MAX)
    return json({ error: "El campus es para niños y niñas de 3 años ya cumplidos (nacidos en 2023 o antes) a 12 años (nacidos a partir del 23/12/2013)." }, 400);

  const s = store();
  const keys = await listKeys("insc/");
  if (keys.length >= MAX_PLAZAS) return json({ completo: true }, 409);

  const firma = norm(`${d.nino_nombre}|${d.nino_apellidos}|${d.nino_nacimiento}`);
  if (await s.get(`firma/${firma}`)) return json({ error: "Este niño o niña ya está inscrito en el campus. Si necesitas cambiar algún dato, escríbenos a activepulsegest@gmail.com." }, 409);

  const ts = new Date().toISOString();
  const key = `insc/${ts}-${Math.random().toString(36).slice(2, 8)}`;
  await s.setJSON(key, { ...d, fecha_inscripcion: ts });

  // Comprobación posterior por si dos familias se inscriben a la vez con la última plaza
  const after = await listKeys("insc/");
  const pos = after.indexOf(key) + 1;
  if (pos > MAX_PLAZAS) { await s.delete(key); return json({ completo: true }, 409); }

  await s.set(`firma/${firma}`, key);
  return json({ ok: true, plaza: pos, libres: Math.max(MAX_PLAZAS - after.length, 0) });
};

export const config = { path: "/api/inscripcion" };
