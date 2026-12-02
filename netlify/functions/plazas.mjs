import { MAX_PLAZAS, json, listKeys, encuestaAbierta } from "../lib/shared.mjs";

export default async () => {
  const ocupadas = Math.min((await listKeys("insc/")).length, MAX_PLAZAS);
  return json({ total: MAX_PLAZAS, ocupadas, libres: MAX_PLAZAS - ocupadas, encuestaAbierta: encuestaAbierta() });
};

export const config = { path: "/api/plazas" };
