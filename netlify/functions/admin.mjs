import { store, json, listKeys, checkAdmin, MAX_PLAZAS, clean } from "../lib/shared.mjs";

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

export default async (req) => {
  if (!process.env.ADMIN_PASSWORD) return json({ error: "Falta configurar la variable ADMIN_PASSWORD en Netlify." }, 500);
  if (!checkAdmin(req)) return json({ error: "Contraseña incorrecta" }, 401);
  const s = store();

  if (req.method === "DELETE") {
    const key = new URL(req.url).searchParams.get("key");
    if (!key || !/^(insc|diario|asist)\//.test(key)) return json({ error: "Clave no válida" }, 400);
    if (key.startsWith("diario/") || key.startsWith("asist/")) { await s.delete(key); return json({ ok: true }); }
    const d = await s.get(key, { type: "json" });
    if (d) await s.delete(`firma/${norm(`${d.nino_nombre}|${d.nino_apellidos}|${d.nino_nacimiento}`)}`);
    await s.delete(key);
    return json({ ok: true });
  }

  // Alta manual desde el panel: no tiene en cuenta el límite de plazas ni el cierre de inscripciones
  if (req.method === "POST") {
    let b = {};
    try { b = await req.json(); } catch {}
    if (b.action !== "add") return json({ error: "Acción no válida" }, 400);
    const d = {};
    for (const [k, v] of Object.entries(b.datos || {})) d[k] = Array.isArray(v) ? v.slice(0, 20).map((x) => clean(String(x), 60)) : clean(String(v ?? ""), 2000);
    const req_ = ["nino_nombre", "nino_apellidos", "nino_nacimiento", "nino_curso", "tutor_nombre", "tutor_apellidos", "tutor_telefono"];
    const falta = req_.filter((k) => !d[k]);
    if (falta.length) return json({ error: "Faltan datos obligatorios: nombre, apellidos, fecha de nacimiento y curso del menor; nombre, apellidos y teléfono del tutor/a." }, 400);
    const firma = norm(`${d.nino_nombre}|${d.nino_apellidos}|${d.nino_nacimiento}`);
    if (await s.get(`firma/${firma}`)) return json({ error: `${d.nino_nombre} ${d.nino_apellidos} ya está inscrito/a.` }, 409);
    const ts = new Date().toISOString();
    const key = `insc/${ts}-manual${Math.random().toString(36).slice(2, 6)}`;
    await s.setJSON(key, {
      ...d,
      alergenos: d.alergenos && d.alergenos.length ? d.alergenos : ["Pendiente de confirmar"],
      imagen_activepulse: d.imagen_activepulse || "Pendiente",
      imagen_ayuntamiento: d.imagen_ayuntamiento || "Pendiente",
      origen: "Alta manual (panel)",
      fecha_inscripcion: ts,
    });
    await s.set(`firma/${firma}`, key);
    return json({ ok: true, key });
  }

  const load = async (prefix) =>
    Promise.all((await listKeys(prefix)).map(async (key) => ({ key, ...(await s.get(key, { type: "json" })) })));
  const [inscripciones, encuestas, diario, asistencia] = await Promise.all([load("insc/"), load("enc/"), load("diario/"), load("asist/")]);
  return json({ total: MAX_PLAZAS, inscripciones, encuestas, diario, asistencia });
};

export const config = { path: "/api/admin" };
