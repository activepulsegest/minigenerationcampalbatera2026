import { store, json, listKeys, checkAdmin, MAX_PLAZAS } from "../lib/shared.mjs";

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

  const load = async (prefix) =>
    Promise.all((await listKeys(prefix)).map(async (key) => ({ key, ...(await s.get(key, { type: "json" })) })));
  const [inscripciones, encuestas, diario, asistencia] = await Promise.all([load("insc/"), load("enc/"), load("diario/"), load("asist/")]);
  return json({ total: MAX_PLAZAS, inscripciones, encuestas, diario, asistencia });
};

export const config = { path: "/api/admin" };
