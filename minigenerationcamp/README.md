# Mini Generation Sport Camp · Albatera 2026

Web informativa e inscripciones del campus multideportivo de Navidad (22, 23, 28, 29 y 30 de diciembre de 2026, 9:00–13:00 h).
Propiedad de ActivePulse Gestión Deportiva.

## Publicar en Netlify

Las inscripciones, el contador de 60 plazas y la encuesta funcionan con **Netlify Functions + Netlify Blobs**,
así que la web **no funciona con "arrastrar y soltar"**: hay que publicarla desde GitHub (o con Netlify CLI).

1. Sube esta carpeta tal cual a un repositorio de GitHub.
2. En Netlify: *Add new site → Import an existing project →* elige el repositorio. No hace falta tocar la configuración de build (ya está en `netlify.toml`).
3. En *Site configuration → Environment variables* crea:
   - `ADMIN_PASSWORD` → la contraseña del panel de organización (obligatoria).
   - `MONITOR_PASSWORD` → la contraseña que daréis a los monitores para el diario (obligatoria).
   - `MAX_PLAZAS` → opcional, por defecto 60.
   - `SURVEY_FORCE_OPEN` → opcional, ponlo a `true` solo para probar la encuesta antes del 30/12.
4. Vuelve a desplegar (*Deploys → Trigger deploy*) para que lea las variables.

## Panel de organización

`https://TU-WEB.netlify.app/admin.html` → inscritos con alergias resaltadas, reparto por grupos (Minis, Explorers, Adventurers),
autorizaciones de imagen, encuestas con medias, descarga a Excel (CSV) y opción de eliminar una inscripción (libera la plaza).

## Diario de monitores

`https://TU-WEB.netlify.app/monitores.html` (también enlazado en el pie de la web como "Acceso monitores").
Cada día el monitor o monitora indica su nombre, jornada y grupo, pasa lista tocando a quien falte (la lista sale de las inscripciones),
valora la sesión, marca las actividades realizadas e indica si hubo incidencias. Todo aparece en la pestaña "Diario de monitores" del panel,
con filtros por jornada, grupo e incidencias y descarga a Excel.

## Foto del pabellón

Guarda una foto del Pabellón Municipal "Santiago Sanz" como `img/pabellon.jpg` (horizontal, ~1600 px de ancho).
Mientras no exista, la web muestra una ilustración del pabellón.

## Probar sin servidor

Abre `index.html?demo` (plazas de ejemplo), `?demo=full` (plazas agotadas) o `?demo=survey` (encuesta abierta). En modo demo no se guarda nada.

## Fechas automáticas

- La cuenta atrás apunta al 22/12/2026 a las 9:00 h.
- La encuesta se abre sola el 30/12/2026 a las 13:00 h (hora peninsular).
- Edad admitida: nacidos entre el 23/12/2013 y el 22/12/2020 (6 años cumplidos a 12 años).
