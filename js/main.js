(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const params = new URLSearchParams(location.search);
  // Vista previa sin servidor: ?demo  ·  ?demo=full (plazas completas)  ·  ?demo=survey (encuesta abierta)
  const DEMO = params.has("demo") || location.protocol === "file:";
  const DEMO_MODE = params.get("demo") || "";
  const START = new Date("2026-12-22T09:00:00+01:00");
  const SURVEY_OPENS = new Date("2026-12-30T13:00:00+01:00");

  /* ---------- Menú móvil ---------- */
  const toggle = $(".topbar__toggle"), nav = $("#menu");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", open);
    nav.classList.toggle("is-open", open);
  });
  $$("#menu a").forEach(a => a.addEventListener("click", () => { toggle.setAttribute("aria-expanded", "false"); nav.classList.remove("is-open"); }));

  /* ---------- Balón que rueda con el scroll + sección activa ---------- */
  const track = $(".track");
  let ticking = false;
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    track.style.setProperty("--p", max > 0 ? Math.min(scrollY / max, 1).toFixed(4) : 0);
    ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  const links = new Map($$("#menu a:not(.btn)").map(a => [a.getAttribute("href").slice(1), a]));
  const spy = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting && links.has(e.target.id)) { links.forEach(l => l.classList.remove("is-current")); links.get(e.target.id).classList.add("is-current"); }
  }), { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach(s => spy.observe(s));

  /* ---------- Revelados ---------- */
  $$(".h2").forEach(h => { h.classList.add("reveal"); h.parentElement.dataset.reveal = ""; });
  $$(".days__track .day").forEach((d, i) => d.style.setProperty("--i", i));
  $$(".cards3 .card").forEach((d, i) => d.style.setProperty("--i", i));
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    // Un elemento recortado con clip-path no "intersecta": se observa su contenedor
    (e.target.hasAttribute("data-reveal") ? e.target.querySelector(".reveal") : e.target).classList.add("is-in");
    io.unobserve(e.target);
  }), { threshold: .2 });
  $$("[data-reveal], .days__track, .cards3").forEach(el => io.observe(el));

  /* ---------- Cuenta atrás ---------- */
  const cd = { d: $('[data-cd="d"]'), h: $('[data-cd="h"]'), m: $('[data-cd="m"]') };
  const pad = n => String(n).padStart(2, "0");
  const tick = () => {
    let s = Math.max(0, Math.floor((START - Date.now()) / 1000));
    if (s === 0) { $(".sb-label").textContent = Date.now() < SURVEY_OPENS ? "¡El campus está en marcha!" : "¡Gracias por participar!"; }
    cd.d.textContent = pad(Math.floor(s / 86400)); s %= 86400;
    cd.h.textContent = pad(Math.floor(s / 3600)); s %= 3600;
    cd.m.textContent = pad(Math.floor(s / 60));
  };
  tick(); setInterval(tick, 20000);

  /* ---------- Plazas ---------- */
  const formIns = $("#form-inscripcion"), okIns = $("#ok-inscripcion"), fullIns = $("#full-inscripcion");
  let total = 60;
  const paintPlazas = (libres, tot) => {
    total = tot;
    $$("[data-libres]").forEach(el => el.textContent = libres);
    $$("[data-total]").forEach(el => el.textContent = tot);
    $("[data-bar]").style.width = `${((tot - libres) / tot) * 100}%`;
    $(".meter").classList.toggle("is-low", libres > 0 && libres <= 10);
    $(".hero__plazas").classList.toggle("is-low", libres > 0 && libres <= 10);
    $(".hero__plazas").classList.toggle("is-full", libres <= 0);
  };
  const showFull = () => {
    paintPlazas(0, total);
    formIns.hidden = true; okIns.hidden = true; fullIns.hidden = false;
  };
  async function loadPlazas() {
    try {
      if (DEMO) {
        const d = DEMO_MODE === "full" ? { libres: 0, total: 60, encuestaAbierta: false } : { libres: 23, total: 60, encuestaAbierta: DEMO_MODE === "survey" };
        return apply(d);
      }
      const r = await fetch("/api/plazas", { cache: "no-store" });
      if (!r.ok) throw new Error();
      apply(await r.json());
    } catch { /* sin conexión: se mantiene el formulario y el servidor valida al enviar */ }
    function apply(d) {
      paintPlazas(d.libres, d.total);
      if (d.libres <= 0 && okIns.hidden) showFull();
      setSurvey(d.encuestaAbierta);
    }
  }

  /* ---------- Formulario por pasos ---------- */
  const steps = $$(".step", formIns), stepTabs = $$(".steps li", formIns);
  const btnPrev = $("[data-prev]", formIns), btnNext = $("[data-next]", formIns), btnSubmit = $("[data-submit]", formIns);
  const errBox = $(".form__error", formIns);
  let current = 0;

  const showError = (box, msg) => { box.textContent = msg; box.hidden = !msg; };
  const goTo = (i, back = false) => {
    steps[current].classList.remove("is-active", "from-left");
    current = i;
    steps[i].classList.add("is-active");
    steps[i].classList.toggle("from-left", back);
    stepTabs.forEach((t, k) => { t.classList.toggle("is-active", k === i); t.classList.toggle("is-done", k < i); });
    btnPrev.hidden = i === 0;
    btnNext.hidden = i === steps.length - 1;
    btnSubmit.hidden = i !== steps.length - 1;
    showError(errBox, "");
    $("#inscripcion").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const validateStep = step => {
    let firstBad = null;
    $$("input, select, textarea", step).forEach(el => {
      if (el.type === "radio") return;
      const bad = !el.checkValidity();
      (el.type === "checkbox" ? el.closest(".check") : el)?.classList.toggle("is-invalid", bad);
      if (bad && !firstBad) firstBad = el;
    });
    $$(".yesno", step).forEach(g => {
      const bad = !$("input:checked", g);
      g.classList.toggle("is-invalid", bad);
      if (bad && !firstBad) firstBad = $("input", g);
    });
    if (step.dataset.step === "2" && !$('input[name="alergenos"]:checked', step)) {
      if (!firstBad) { showError(errBox, "Marca “Ninguna” o las alergias que tenga."); $(".chips input", step).focus(); return false; }
    }
    if (firstBad) {
      let msg = "Revisa los campos marcados en rojo.";
      const n = firstBad.name;
      if (n === "nino_nacimiento" && firstBad.value) msg = "El campus es para niños y niñas de 3 años ya cumplidos (nacidos en 2023 o antes) a 12 años (nacidos a partir del 23/12/2013).";
      else if (n === "tutor_dni" && firstBad.value) msg = "El DNI o NIE no tiene un formato válido (por ejemplo, 12345678Z o X1234567L).";
      else if (n === "tutor_email" && firstBad.value) msg = "Revisa el correo electrónico.";
      else if (n?.startsWith("acepta_")) msg = "Para completar la inscripción hay que aceptar las condiciones marcadas.";
      else if (n?.startsWith("imagen_")) msg = "Indica si autorizas o no el uso de imagen a cada entidad.";
      showError(errBox, msg);
      firstBad.focus({ preventScroll: false });
      return false;
    }
    showError(errBox, "");
    return true;
  };

  formIns.addEventListener("input", e => {
    const el = e.target;
    if (el.classList.contains("is-invalid") && el.checkValidity()) el.classList.remove("is-invalid");
    if (el.type === "checkbox" && el.checked) el.closest(".check")?.classList.remove("is-invalid");
    if (el.type === "radio") el.closest(".yesno")?.classList.remove("is-invalid");
  });
  // "Ninguna" es excluyente con el resto de alérgenos
  $$('input[name="alergenos"]', formIns).forEach(cb => cb.addEventListener("change", () => {
    if (!cb.checked) return;
    if (cb.dataset.none !== undefined) $$('input[name="alergenos"]:not([data-none])', formIns).forEach(o => o.checked = false);
    else $('input[data-none]', formIns).checked = false;
  }));
  $('input[name="tutor_dni"]', formIns).addEventListener("blur", e => e.target.value = e.target.value.replace(/[\s-]/g, "").toUpperCase());

  btnNext.addEventListener("click", () => { if (validateStep(steps[current])) goTo(current + 1); });
  btnPrev.addEventListener("click", () => goTo(current - 1, true));

  formIns.addEventListener("submit", async e => {
    e.preventDefault();
    if (!validateStep(steps[current])) return;
    const fd = new FormData(formIns), data = {};
    for (const [k, v] of fd.entries()) {
      if (k === "alergenos") (data.alergenos ||= []).push(v);
      else data[k] = v;
    }
    $$('input[type="checkbox"][name^="acepta_"]', formIns).forEach(c => data[c.name] = c.checked);
    btnSubmit.disabled = true; btnSubmit.textContent = "Enviando…";
    try {
      let res, body;
      if (DEMO) { await new Promise(r => setTimeout(r, 700)); res = { ok: true, status: 200 }; body = { ok: true, libres: 22 }; }
      else { res = await fetch("/api/inscripcion", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) }); body = await res.json().catch(() => ({})); }
      if (body.completo) return showFull();
      if (!res.ok || !body.ok) throw new Error(body.error || "No se ha podido completar la inscripción. Inténtalo de nuevo en unos minutos.");
      $("[data-ok-nombre]").textContent = data.nino_nombre;
      formIns.hidden = true; okIns.hidden = false; okIns.focus();
      if (typeof body.libres === "number") paintPlazas(body.libres, total);
      okIns.scrollIntoView({ block: "center" });
    } catch (err) {
      showError(errBox, err.message || "Error de conexión. Revisa tu conexión a internet e inténtalo de nuevo.");
    } finally {
      btnSubmit.disabled = false; btnSubmit.textContent = "Confirmar inscripción";
    }
  });

  $("[data-otra]").addEventListener("click", () => {
    // Mantiene los datos de la familia y borra los del menor
    $$('[data-step="1"] input, [data-step="1"] select, [data-step="2"] input:not([type=checkbox]), [data-step="2"] textarea', formIns).forEach(el => el.value = "");
    $$('[data-step="2"] input[type=checkbox], [data-step="4"] input[type=checkbox]', formIns).forEach(c => c.checked = false);
    okIns.hidden = true; formIns.hidden = false; goTo(0, true);
    loadPlazas();
  });

  /* ---------- Encuesta ---------- */
  const formEnc = $("#form-encuesta"), lockedEnc = $("#survey-locked"), okEnc = $("#survey-ok");
  const ballStar = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16"/></svg>`;
  $$(".rate", formEnc).forEach(r => {
    const name = r.dataset.name, label = $("p", r).textContent;
    const wrap = document.createElement("div");
    wrap.className = "stars"; wrap.setAttribute("role", "radiogroup"); wrap.setAttribute("aria-label", label);
    for (let i = 1; i <= 5; i++) {
      const l = document.createElement("label");
      l.innerHTML = `<input type="radio" name="${name}" value="${i}" aria-label="${i} de 5">${ballStar}`;
      wrap.append(l);
    }
    r.append(wrap);
    const paint = v => $$("label", wrap).forEach((l, k) => l.classList.toggle("on", k < v));
    wrap.addEventListener("change", e => paint(+e.target.value));
    wrap.addEventListener("mouseover", e => { const l = e.target.closest("label"); if (l) paint($$("label", wrap).indexOf(l) + 1); });
    wrap.addEventListener("mouseleave", () => paint(+($("input:checked", wrap)?.value || 0)));
  });
  function setSurvey(open) {
    const isOpen = open || Date.now() >= SURVEY_OPENS;
    const done = (() => { try { return localStorage.getItem("mgsc-encuesta") === "1"; } catch { return false; } })();
    lockedEnc.hidden = isOpen;
    formEnc.hidden = !isOpen || done;
    okEnc.hidden = !(isOpen && done);
  }
  setSurvey(false);
  formEnc.addEventListener("submit", async e => {
    e.preventDefault();
    const err = $(".form__error", formEnc);
    const data = Object.fromEntries(new FormData(formEnc));
    if (!data.general) return showError(err, "Indica al menos la valoración general del campus.");
    const btn = $("button[type=submit]", formEnc);
    btn.disabled = true;
    try {
      if (!DEMO) {
        const r = await fetch("/api/encuesta", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
        const b = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(b.error || "No se ha podido enviar la encuesta.");
      }
      try { localStorage.setItem("mgsc-encuesta", "1"); } catch {}
      formEnc.hidden = true; okEnc.hidden = false; okEnc.focus();
    } catch (x) { showError(err, x.message); } finally { btn.disabled = false; }
  });

  /* ---------- Contacto (abre el correo) ---------- */
  $("#form-contacto").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target;
    let ok = true;
    $$("[required]", f).forEach(el => { const bad = !el.value.trim(); el.classList.toggle("is-invalid", bad); if (bad) ok = false; });
    if (!ok) return;
    const subject = `Mini Generation Sport Camp · ${f.asunto.value}`;
    const body = `${f.mensaje.value}\n\n${f.nombre.value}`;
    location.href = `mailto:activepulsegest@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  loadPlazas();
  setInterval(() => { if (!document.hidden) loadPlazas(); }, 60000);

  /* ---------- Modales ---------- */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-modal]");
    if (b) { e.preventDefault(); $("#" + b.dataset.modal)?.showModal(); return; }
    if (e.target.tagName === "DIALOG") e.target.close(); // clic fuera
  });
})();
