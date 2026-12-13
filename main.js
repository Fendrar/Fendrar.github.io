const root = document.documentElement;

/* ---------- Idioma ---------- */
const nodes = [...document.querySelectorAll("[data-i18n]")];
const ES = {
  "meta.title": document.title,
  "meta.desc": document.querySelector('meta[name="description"]').content,
};
nodes.forEach((n) => { ES[n.dataset.i18n] = n.innerHTML; });

const langBtn = document.getElementById("lang-toggle");

function setLang(lang, save) {
  const dict = lang === "en" ? window.I18N_EN : ES;
  nodes.forEach((n) => {
    const v = dict[n.dataset.i18n];
    if (v != null) n.innerHTML = v;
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

/* Trayectoria: el lienzo usa los píxeles reales del ancho disponible,
   así los textos miden lo mismo en móvil, tablet y escritorio. */
const STOPS = [
  { f: 0.07, y: 150, year: "2020", key: "traj.1", es: "Inicio de Ingeniería de Software · ESPOCH" },
  { f: 0.30, y: 122, year: "2024", key: "traj.2", es: "Prácticas de datos · UPROCACH" },
  { f: 0.53, y: 96,  year: "2025", key: "traj.3", es: "Aliware · Quito" },
  { f: 0.76, y: 70,  year: "2026", key: "traj.4", es: "Madrid · UCM" },
  { f: 0.93, y: 40,  year: "",     key: "traj.5", es: "hoy", now: true },
];
STOPS.forEach((s) => { ES[s.key] = s.es; });
let trajW = 0;
function trajectory() {
  const svg = document.getElementById("trajectory");
  if (!svg) return;
  const W = Math.max(280, Math.round(svg.parentElement.clientWidth));
  if (W === trajW) return;
  trajW = W;
  const narrow = W < 600, H = 190;
  svg.replaceChildren();
  svg.classList.toggle("is-narrow", narrow);
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  seed = 11;
  starField(svg, W, H, Math.round(W / 16));
  const dict = root.lang === "en" ? window.I18N_EN : ES;
  const pts = STOPS.map((s) => ({ ...s, x: Math.round(s.f * W), y: s.y + (narrow ? 10 : 0) }));
  svgAdd(svg, "path", { class: "route", d: pts.map((s, i) => (i ? "L" : "M") + s.x + " " + s.y).join(" ") });
  pts.forEach((s, i) => {
    if (s.now) {
      svgAdd(svg, "circle", { class: "ring", cx: s.x, cy: s.y, r: 16 });
      const moon = svgAdd(svg, "circle", { class: "moon", r: 2.6, cx: 0, cy: 0 });
      // la luna da vueltas alrededor de "hoy"
      svgAdd(moon, "animateMotion", { dur: "6s", repeatCount: "indefinite",
        path: `M ${s.x + 16} ${s.y} a 16 16 0 1 1 -32 0 a 16 16 0 1 1 32 0` });
      const hit = svgAdd(svg, "circle", { class: "launch", cx: s.x, cy: s.y, r: 22, fill: "transparent", tabindex: 0, role: "button", "aria-label": root.lang === "en" ? "Launch a rocket" : "Lanzar un cohete" });
      const go = () => launchRocket(hit);
      hit.addEventListener("click", go);
      hit.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    }
    svgAdd(svg, "circle", { class: s.now ? "stop now" : "stop", cx: s.x, cy: s.y, r: s.now ? 5 : 4 });
    if (s.year) svgAdd(svg, "text", { class: "yr", x: s.x, y: s.y + 24, "text-anchor": "middle" }, s.year);
    const first = i === 0;
    const t = svgAdd(svg, "text", {
      class: s.now ? "pl nowlbl" : "pl",
      x: s.now ? s.x + (narrow ? -24 : 24) : (first ? s.x - 12 : s.x),
      y: s.now ? s.y + 4 : s.y + 40,
      "text-anchor": s.now ? (narrow ? "end" : "start") : (first ? "start" : "middle"),
    }, dict[s.key] || s.es);
    t.setAttribute("data-i18n", s.key);
    nodes.push(t);
  });
  // Con "reducir movimiento" la luna se queda quieta
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) svg.pauseAnimations();
}
trajectory();
let trajTimer;
addEventListener("resize", () => { clearTimeout(trajTimer); trajTimer = setTimeout(trajectory, 150); });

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
  console.log("%c🚀 comtex.dev", "font: 600 14px monospace; color: #ff8a5c",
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
  const groups = [".block__title", ".role", ".feature", ".other", ".tools > div", ".edu li",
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
