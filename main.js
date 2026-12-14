const root = document.documentElement;

/* ---------- Idioma ---------- */
const nodes = [...document.querySelectorAll("[data-i18n]")];
const ES = {
  "meta.title": document.title,
  "meta.desc": document.querySelector('meta[name="description"]').content,
};
nodes.forEach((n) => { ES[n.dataset.i18n] = n.innerHTML; });
const alts = [...document.querySelectorAll("[data-i18n-alt]")];
alts.forEach((n) => { ES[n.dataset.i18nAlt] = n.alt; });

const langBtn = document.getElementById("lang-toggle");

function setLang(lang, save) {
  const dict = lang === "en" ? window.I18N_EN : ES;
  nodes.forEach((n) => {
    const v = dict[n.dataset.i18n];
    if (v != null) n.innerHTML = v;
  });
  alts.forEach((n) => {
    const v = dict[n.dataset.i18nAlt];
    if (v != null) n.alt = v;
  });
  document.title = dict["meta.title"];
  document.querySelector('meta[name="description"]').content = dict["meta.desc"];
  root.lang = lang;
  langBtn.textContent = lang === "en" ? "ES" : "EN";
  langBtn.setAttribute("aria-label", lang === "en" ? "Cambiar a español" : "Switch to English");
  const tt = document.getElementById("totop");
  if (tt) tt.setAttribute("aria-label", lang === "en" ? "Back to top" : "Volver arriba");
  if (save) localStorage.setItem("lang", lang);
  updateClock();
  document.dispatchEvent(new Event("langchange"));
}
// Cambio de idioma con un fundido corto: el texto se apaga, cambia y vuelve
langBtn.addEventListener("click", () => {
  const next = root.lang === "en" ? "es" : "en";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setLang(next, true);
  root.classList.add("lang-swap");
  setTimeout(() => {
    setLang(next, true);
    requestAnimationFrame(() => root.classList.remove("lang-swap"));
  }, 180);
});

/* ---------- Tema ---------- */
const themeBtn = document.getElementById("theme-toggle");
// El tema nuevo se abre en círculo desde el botón (si el navegador lo permite)
themeBtn.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  const apply = () => { root.dataset.theme = next; localStorage.setItem("theme", next); };
  themeBtn.classList.toggle("is-flipped");
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
  const r = themeBtn.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => {
    root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
      { duration: 550, easing: "cubic-bezier(.4, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" });
  });
});
// Si el usuario no eligió, seguir al sistema
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  if (!localStorage.getItem("theme")) root.dataset.theme = e.matches ? "dark" : "light";
});

/* ---------- Hora de Madrid ---------- */
const clock = document.getElementById("clock");
function updateClock() {
  clock.textContent = new Intl.DateTimeFormat(root.lang === "en" ? "en-GB" : "es-ES", {
    hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid",
  }).format(new Date());
}
setInterval(updateClock, 30_000);

/* ---------- Cielo: estrellas del encabezado + constelación de trayectoria ---------- */
const NS = "http://www.w3.org/2000/svg";
const svgAdd = (svg, tag, attrs, text) => {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  if (text != null) el.textContent = text;
  svg.appendChild(el);
  return el;
};
// Azar con semilla fija: el mismo cielo para todos
let seed = 7;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function starField(svg, W, H, n, allowBig = true) {
  for (let i = 0; i < n; i++) {
    const big = allowBig && rand() < 0.12;
    const c = svgAdd(svg, "circle", { cx: (rand() * W).toFixed(1), cy: (rand() * H).toFixed(1), r: (big ? 1.6 + rand() : 0.6 + rand() * 0.9).toFixed(2) });
    c.style.setProperty("--o", (big ? 0.7 : 0.25 + rand() * 0.4).toFixed(2));
    c.style.setProperty("--t", (2.5 + rand() * 4).toFixed(1) + "s");
    c.style.setProperty("--dl", (rand() * 4).toFixed(1) + "s");
  }
}

(function heroSky() {
  const svg = document.getElementById("sky");
  if (!svg) return;
  const W = 1200, H = 520;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  starField(svg, W, H, 120, false);
  // Una estrella fugaz de vez en cuando
  svgAdd(svg, "line", { class: "shoot", x1: 980, y1: 40, x2: 1080, y2: 10 });
})();

/* ---------- Cohete: easter egg ----------
   Sale del punto "hoy" al hacer clic. Y de vez en cuando cruza solo el cielo. */
const rocket = document.getElementById("rocket");
let flying = false;
function fly(x1, y1, x2, y2, ms) {
  if (!rocket || flying || !rocket.animate) return;
  if (!document.documentElement.classList.contains("motion")) return;
  flying = true;
  const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI + 90;
  const mx = (x1 + x2) / 2 + (y2 - y1) * 0.15, my = (y1 + y2) / 2 - (x2 - x1) * 0.15;
  const at = (x, y, o) => ({ transform: `translate(${x - 13}px, ${y - 22}px) rotate(${ang}deg)`, opacity: o });
  rocket.animate([at(x1, y1, 0), at(x1, y1, 1), at(mx, my, 1), at(x2, y2, 1), at(x2, y2, 0)],
    { duration: ms, easing: "ease-in", fill: "forwards" }).onfinish = () => { flying = false; };
}
function launchRocket(fromEl) {
  const r = fromEl.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  fly(x, y, x + innerWidth * 0.35, -120, 2200);
}
// Pasada ocasional por el cielo del encabezado
setInterval(() => {
  if (document.hidden || scrollY > 300 || Math.random() > 0.35) return;
  fly(-40, innerHeight * 0.55, innerWidth + 40, innerHeight * 0.1, 5200);
}, 20000);

/* Trayectoria: el lienzo usa los píxeles reales del ancho disponible.
   En pantallas anchas es una curva que sube hacia "hoy"; en móvil, una línea vertical. */
const STOPS = [
  { year: "2020", key: "traj.1", es: "Ingeniería de Software · ESPOCH" },
  { year: "2024", key: "traj.2", es: "Prácticas de datos · UPROCACH" },
  { year: "2025", key: "traj.3", es: "Aliware · Quito" },
  { year: "2026", key: "traj.4", es: "Máster en la UCM · Madrid" },
  { year: "", key: "traj.5", es: "hoy", now: true },
];
STOPS.forEach((s) => { ES[s.key] = s.es; });
let trajW = 0;

// Curva suave que pasa por todos los puntos (Catmull-Rom convertida a Bézier)
function smooth(p) {
  let d = `M${p[0].x} ${p[0].y}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    const c1x = b.x + (c.x - a.x) / 6, c1y = b.y + (c.y - a.y) / 6;
    const c2x = c.x - (e.x - b.x) / 6, c2y = c.y - (e.y - b.y) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${c.x} ${c.y}`;
  }
  return d;
}

function trajectory(force) {
  const svg = document.getElementById("trajectory");
  if (!svg) return;
  const W = Math.max(260, Math.round(svg.parentElement.clientWidth));
  if (W === trajW && !force) return;
  trajW = W;
  const narrow = W < 820;
  const n = STOPS.length, H = narrow ? 34 + (n - 1) * 74 + 30 : 262;
  svg.replaceChildren();
  svg.classList.toggle("is-narrow", narrow);
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("height", H);
  seed = 11;
  starField(svg, W, H, Math.round((W * H) / 3600), false);
  const dict = root.lang === "en" ? window.I18N_EN : ES;

  // Posiciones: en ancho la curva sube de izquierda a derecha; en móvil baja ondulando
  const pts = STOPS.map((s, i) => narrow
    ? { ...s, x: 26 + (i % 2) * 14, y: 24 + i * 74 }
    : { ...s, x: Math.round(W * (0.06 + i * 0.215)), y: Math.round(196 - 160 * Math.pow(i / (n - 1), 1.8)) });

  const defs = svgAdd(svg, "defs", {});
  const g = svgAdd(defs, "linearGradient", { id: "routeFade", x1: "0", y1: "0", x2: narrow ? "0" : "1", y2: narrow ? "1" : "0" });
  svgAdd(g, "stop", { offset: "0", "stop-color": "currentColor", "stop-opacity": ".25" });
  svgAdd(g, "stop", { offset: "1", "stop-color": "currentColor", "stop-opacity": "1" });
  const d = smooth(pts);
  svgAdd(svg, "path", { class: "route-glow", d });
  svgAdd(svg, "path", { class: "route", d, stroke: "url(#routeFade)" });

  pts.forEach((s, i) => {
    const grp = svgAdd(svg, "g", { class: "pt" });
    grp.style.setProperty("--dl", (0.25 + i * 0.22).toFixed(2) + "s");
    if (s.now) {
      svgAdd(grp, "circle", { class: "ring", cx: s.x, cy: s.y, r: 16 });
      const moon = svgAdd(grp, "circle", { class: "moon", r: 2.6, cx: 0, cy: 0 });
      // la luna da vueltas alrededor de "hoy"
      svgAdd(moon, "animateMotion", { dur: "6s", repeatCount: "indefinite",
        path: `M ${s.x + 16} ${s.y} a 16 16 0 1 1 -32 0 a 16 16 0 1 1 32 0` });
      const hit = svgAdd(grp, "circle", { class: "launch", cx: s.x, cy: s.y, r: 22, fill: "transparent", tabindex: 0, role: "button", "aria-label": root.lang === "en" ? "Launch a rocket" : "Lanzar un cohete" });
      const go = () => launchRocket(hit);
      hit.addEventListener("click", go);
      hit.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    }
    svgAdd(grp, "circle", { class: s.now ? "stop now" : "stop", cx: s.x, cy: s.y, r: s.now ? 5 : 4.5 });

    const [title, place] = (dict[s.key] || s.es).split(" · ");
    if (s.now) {
      // En móvil va a la derecha, como las demás etiquetas; en ancho, encima del punto
      svgAdd(grp, "text", narrow ? { class: "nowlbl", x: 74, y: s.y + 4 } : { class: "nowlbl", x: s.x, y: s.y - 28, "text-anchor": "middle" }, title);
      return;
    }
    // Año, qué y dónde: a la derecha en móvil, debajo del punto en ancho
    const lx = narrow ? 74 : s.x, anchor = narrow ? "start" : (i === 0 ? "start" : "middle");
    const ax = narrow ? lx : (i === 0 ? s.x - 8 : s.x);
    const y0 = narrow ? s.y - 8 : s.y + 28;
    svgAdd(grp, "text", { class: "yr", x: ax, y: y0, "text-anchor": anchor }, s.year);
    svgAdd(grp, "text", { class: "pl", x: ax, y: y0 + 18, "text-anchor": anchor }, title);
    if (place) svgAdd(grp, "text", { class: "pp", x: ax, y: y0 + 34, "text-anchor": anchor }, place);
  });
  // Con "reducir movimiento" la luna se queda quieta
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) svg.pauseAnimations();
}
trajectory();
let trajTimer;
addEventListener("resize", () => { clearTimeout(trajTimer); trajTimer = setTimeout(trajectory, 150); });
document.addEventListener("langchange", () => trajectory(true));

/* ---------- Calendario vacío del proyecto ---------- */
const cal = document.getElementById("calendar");
// Semanas según el ancho: cuadros de ~12 px como mínimo; un año como máximo
const weeks = Math.max(12, Math.min(52, Math.floor((cal.clientWidth + 3) / 15)));
const todayIdx = (weeks - 1) * 7 + ((new Date().getDay() + 6) % 7); // lunes = 0
const frag = document.createDocumentFragment();
for (let i = 0; i < weeks * 7; i++) {
  const c = document.createElement("i");
  if (i === todayIdx) c.className = "today";
  else if (i > todayIdx) c.className = "future";
  c.dataset.off = i - todayIdx; // días respecto a hoy
  frag.appendChild(c);
}
cal.appendChild(frag);
cal.style.gridTemplateColumns = `repeat(${weeks}, 1fr)`;

// Al pasar por un cuadro: su fecha y su estado
const tip = document.createElement("span");
tip.className = "cal-tip mono";
cal.parentElement.appendChild(tip);
ES["cal.none"] = "sin datos"; ES["cal.today"] = "hoy · aquí empieza"; ES["cal.future"] = "por jugar";
cal.addEventListener("mouseover", (e) => {
  const c = e.target.closest("i");
  if (!c) return;
  const dict = root.lang === "en" ? window.I18N_EN : ES;
  const d = new Date(); d.setDate(d.getDate() + +c.dataset.off);
  const date = d.toLocaleDateString(root.lang === "en" ? "en-GB" : "es-ES", { weekday: "short", day: "numeric", month: "short" });
  const state = c.classList.contains("today") ? dict["cal.today"] : c.classList.contains("future") ? dict["cal.future"] : dict["cal.none"];
  tip.textContent = `${date} · ${state}`;
  const r = c.getBoundingClientRect(), p = cal.parentElement.getBoundingClientRect();
  const x = Math.min(Math.max(r.left - p.left + r.width / 2, 70), p.width - 70);
  tip.style.transform = `translate(${x}px, ${r.top - p.top - 8}px) translate(-50%, -100%)`;
  tip.classList.add("is-on");
});
cal.addEventListener("mouseleave", () => tip.classList.remove("is-on"));

/* ---------- Navegación ---------- */
const nav = document.querySelector(".nav");
const bar = document.querySelector(".progress");
const onScroll = () => {
  nav.classList.toggle("is-scrolled", scrollY > 8);
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.setProperty("--p", max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
};
addEventListener("scroll", onScroll, { passive: true });
onScroll();

const burger = document.querySelector(".nav__burger");
const menu = document.getElementById("menu");
burger.addEventListener("click", () => {
  const open = menu.classList.toggle("is-open");
  burger.setAttribute("aria-expanded", String(open));
});
const closeMenu = () => { menu.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); };
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));
// Cerrar con Escape o tocando fuera del menú
addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("is-open")) { closeMenu(); burger.focus(); } });
addEventListener("click", (e) => { if (menu.classList.contains("is-open") && !nav.contains(e.target)) closeMenu(); });

const links = [...menu.querySelectorAll('a[href^="#"]')];
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      links.forEach((a) => a.classList.toggle("is-active", a.hash === "#" + e.target.id));
    }
  });
}, { rootMargin: "-40% 0px -55% 0px" });
links.forEach((a) => { const s = document.querySelector(a.hash); if (s) io.observe(s); });

/* ---------- Paralaje del cielo ----------
   Las estrellas se mueven un poco con el ratón y más lento que el scroll,
   como si estuvieran lejos. Solo con ratón y sin "reducir movimiento". */
(function parallax() {
  const sky = document.getElementById("sky");
  if (!sky || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let mx = 0, my = 0, tx = 0, ty = 0, raf = 0;
  const frame = () => {
    tx += (mx - tx) * 0.08; ty += (my - ty) * 0.08;
    const sy = Math.min(scrollY, 900) * 0.25;
    sky.style.transform = `translate3d(${tx.toFixed(2)}px, ${(ty + sy).toFixed(2)}px, 0)`;
    raf = Math.abs(mx - tx) > 0.1 || Math.abs(my - ty) > 0.1 ? requestAnimationFrame(frame) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  if (matchMedia("(pointer: fine)").matches) {
    addEventListener("mousemove", (e) => {
      mx = (e.clientX / innerWidth - 0.5) * -18;
      my = (e.clientY / innerHeight - 0.5) * -12;
      kick();
    }, { passive: true });
  }
  addEventListener("scroll", () => { if (scrollY < 1000) kick(); }, { passive: true });
})();

/* ---------- Volver arriba ---------- */
(function toTop() {
  const btn = document.getElementById("totop");
  if (!btn) return;
  const toggle = () => btn.classList.toggle("is-on", scrollY > innerHeight * 1.2);
  addEventListener("scroll", toggle, { passive: true });
  toggle();
  btn.addEventListener("click", () => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm) {
      btn.classList.add("is-launch");
      setTimeout(() => btn.classList.remove("is-launch"), 900);
    }
    scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    document.querySelector(".logo").focus({ preventScroll: true });
  });
})();

/* ---------- Easter egg: lluvia de meteoritos ----------
   Escribe "space" (o "espacio") en cualquier parte de la página. */
(function meteors() {
  const words = ["space", "espacio"];
  let typed = "";
  addEventListener("keydown", (e) => {
    if (e.target.closest?.("input, textarea") || !e.key || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-10);
    if (words.some((w) => typed.endsWith(w))) { typed = ""; shower(); }
  });
  function shower() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (let i = 0; i < 28; i++) {
      const m = document.createElement("i");
      m.className = "meteor";
      m.style.left = Math.random() * 120 - 10 + "vw";
      m.style.top = Math.random() * -40 - 10 + "vh";
      m.style.setProperty("--len", 60 + Math.random() * 90 + "px");
      m.style.animationDuration = 0.9 + Math.random() * 1.1 + "s";
      m.style.animationDelay = Math.random() * 1.8 + "s";
      m.addEventListener("animationend", () => m.remove());
      document.body.appendChild(m);
    }
  }
  console.log("%c🚀 novillo.dev", "font: 600 14px monospace; color: #ff8a5c",
    '\nHola, curioso. Escribe "space" en la página para ver algo.');
})();

/* ---------- Copiar el correo ---------- */
ES["contact.copied"] = "Copiado ✓";
document.querySelectorAll("[data-copy]").forEach((btn) => {
  const ok = btn.parentElement.querySelector(".copy__ok");
  let t;
  btn.addEventListener("click", async () => {
    let done = false;
    try { await navigator.clipboard.writeText(btn.dataset.copy); done = true; } catch {
      // Plan B para navegadores sin permiso de portapapeles
      const ta = Object.assign(document.createElement("textarea"), { value: btn.dataset.copy });
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta); ta.select();
      try { done = document.execCommand("copy"); } catch {}
      ta.remove();
    }
    if (!done) return;
    const dict = root.lang === "en" ? window.I18N_EN : ES;
    ok.textContent = dict["contact.copied"];
    ok.classList.add("is-on");
    clearTimeout(t);
    t = setTimeout(() => ok.classList.remove("is-on"), 1800);
  });
});

/* ---------- Movimiento ---------- */
const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!calmo && "IntersectionObserver" in window) {
  root.classList.add("motion");

  // Bloques que aparecen al hacer scroll (con un pequeño escalonado por grupo)
  const groups = [".orbit", ".block__title", ".role", ".feature", ".other", ".tools > div", ".edu li",
    ".offline__lede", ".offline__list li", ".contact .wrap > *", ".query"];
  groups.forEach((sel) => document.querySelectorAll(sel).forEach((el, i) => {
    el.classList.add("reveal");
    el.style.setProperty("--d", (i % 4) * 0.08 + "s");
  }));

  const seen = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      if (e.target.dataset.count) countUp(e.target);
      seen.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal, .steps, .calendar__grid, [data-count]").forEach((el) => seen.observe(el));

  // Ola diagonal en el calendario
  [...cal.children].forEach((c, i) => {
    const col = Math.floor(i / 7), row = i % 7;
    c.style.setProperty("--d", ((col + row) * 0.012).toFixed(3) + "s");
  });
}

function countUp(el) {
  const to = +el.dataset.count, pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
  const t0 = performance.now();
  const tick = (now) => {
    const p = Math.min((now - t0) / 1400, 1);
    el.textContent = pre + Math.round(to * (1 - Math.pow(1 - p, 4))) + suf;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- Arranque ---------- */
setLang(root.lang, false);

/* ---------- Easter egg: el cubo de Rubik de "Fuera del trabajo" ----------
   El icono es un cubo 3D que gira. Al tocarlo se mezcla y se resuelve solo, con cronómetro. */
(() => {
  const card = document.querySelector(".offline__list li:nth-child(5)");
  const old = card && card.querySelector(".ticon");
  if (!old) return;
  const COLORS = ["#f4f2ea", "#f2c230", "#d8402f", "#f07a26", "#2f6fd8", "#2aa860"]; // blanco, amarillo, rojo, naranja, azul, verde
  // Botón con el icono de línea de siempre; el cubo 3D de colores está escondido detrás
  const cube = document.createElement("button");
  cube.type = "button";
  cube.className = "rubik";
  const label = () => (root.lang === "en" ? "Scramble the cube" : "Mezclar el cubo");
  cube.setAttribute("aria-label", label());
  document.addEventListener("langchange", () => cube.setAttribute("aria-label", label()));
  old.removeAttribute("aria-hidden");
  old.setAttribute("aria-hidden", "true");
  const body = document.createElement("span");
  body.className = "rubik__c";
  body.setAttribute("aria-hidden", "true");
  const stickers = [];
  COLORS.forEach((col, f) => {
    const face = document.createElement("span");
    face.className = "rubik__f f" + f;
    for (let k = 0; k < 9; k++) {
      const s = document.createElement("i");
      s.style.background = col;
      s.dataset.c = col;
      face.appendChild(s);
      stickers.push(s);
    }
    body.appendChild(face);
  });
  old.replaceWith(cube);
  cube.append(old, body);
  const time = document.createElement("small");
  time.className = "rubik__time mono";
  time.setAttribute("aria-live", "polite");
  card.appendChild(time);

  let busy = false;
  cube.addEventListener("click", () => {
    if (busy) return;
    busy = true;
    cube.classList.add("is-open", "is-mixing");
    const t0 = performance.now();
    const tick = setInterval(() => {
      stickers.forEach((s) => { s.style.background = COLORS[(Math.random() * 6) | 0]; });
      time.textContent = ((performance.now() - t0) / 1000).toFixed(2) + " s";
    }, 90);
    const total = 1200 + Math.random() * 900;
    setTimeout(() => {
      clearInterval(tick);
      stickers.forEach((s) => { s.style.background = s.dataset.c; });
      cube.classList.remove("is-mixing");
      time.textContent = (total / 1000).toFixed(2) + " s ✓";
      time.classList.add("is-done");
      // tras un momento el cubo vuelve a ser el icono de línea
      setTimeout(() => { cube.classList.remove("is-open"); time.classList.remove("is-done"); time.textContent = ""; busy = false; }, 2600);
    }, total);
  });
})();

/* ---------- Visor de fotos ----------
   Cualquier enlace dentro de .gallery abre su foto grande; flechas, Escape y deslizar con el dedo. */
(() => {
  let box, img, cap, count, list = [], idx = 0;
  const t = (es, en) => (root.lang === "en" ? en : es);
  function build() {
    box = document.createElement("dialog");
    box.className = "lightbox";
    box.innerHTML = `<span class="lb-count"></span><figure><img alt=""><figcaption></figcaption></figure>
      <button type="button" class="lb-prev">←</button><button type="button" class="lb-next">→</button><button type="button" class="lb-close">✕</button>`;
    document.body.appendChild(box);
    img = box.querySelector("img"); cap = box.querySelector("figcaption"); count = box.querySelector(".lb-count");
    box.querySelector(".lb-prev").onclick = () => show(idx - 1);
    box.querySelector(".lb-next").onclick = () => show(idx + 1);
    box.querySelector(".lb-close").onclick = () => box.close();
    box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
    box.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
    });
    let x0 = null;
    box.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }
  function show(i) {
    idx = (i + list.length) % list.length;
    const a = list[idx], small = a.querySelector("img");
    img.src = a.href;
    img.alt = small ? small.alt : "";
    const fc = a.closest("figure")?.querySelector("figcaption");
    cap.textContent = fc ? fc.textContent : "";
    count.textContent = `${idx + 1} / ${list.length}`;
    const many = list.length > 1;
    box.querySelector(".lb-prev").hidden = box.querySelector(".lb-next").hidden = !many;
    box.querySelector(".lb-prev").setAttribute("aria-label", t("Foto anterior", "Previous photo"));
    box.querySelector(".lb-next").setAttribute("aria-label", t("Foto siguiente", "Next photo"));
    box.querySelector(".lb-close").setAttribute("aria-label", t("Cerrar", "Close"));
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest(".gallery a");
    if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (!box) build();
    list = [...a.closest(".gallery").querySelectorAll("a")];
    show(list.indexOf(a));
    box.showModal();
  });
})();
