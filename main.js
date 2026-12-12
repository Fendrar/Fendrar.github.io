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
  if (save) localStorage.setItem("lang", lang);
  updateClock();
}
langBtn.addEventListener("click", () => setLang(root.lang === "en" ? "es" : "en", true));

/* ---------- Tema ---------- */
const themeBtn = document.getElementById("theme-toggle");
themeBtn.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  localStorage.setItem("theme", next);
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

(function trajectory() {
  const svg = document.getElementById("trajectory");
  if (!svg) return;
  // En móvil el lienzo es más estrecho para que los textos no queden diminutos
  const narrow = window.matchMedia("(max-width: 640px)").matches;
  const W = narrow ? 560 : 1000, H = narrow ? 230 : 200;
  const sx = narrow ? 0.5 : 1, oy = narrow ? 20 : 0;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  starField(svg, W, H, narrow ? 40 : 60);
  // Etapas: año, lugar (traducible) y posición
  const stops = [
    { x: 70,  y: 150, year: "2020", key: "traj.1", es: "Inicio de Ingeniería de Software · ESPOCH" },
    { x: 300, y: 122, year: "2024", key: "traj.2", es: "Prácticas de datos · UPROCACH" },
    { x: 530, y: 96,  year: "2025", key: "traj.3", es: "Aliware · Quito" },
    { x: 760, y: 70,  year: "2026", key: "traj.4", es: "Madrid · UCM" },
    { x: 930, y: 40,  year: "",     key: "traj.5", es: "hoy", now: true },
  ];
  stops.forEach((s) => { s.x = Math.round(s.x * sx + (narrow ? 10 : 0)); s.y += oy; });
  const path = stops.map((s, i) => (i ? "L" : "M") + s.x + " " + s.y).join(" ");
  svgAdd(svg, "path", { class: "route", d: path });
  stops.forEach((s) => {
    if (s.now) {
      svgAdd(svg, "circle", { class: "ring", cx: s.x, cy: s.y, r: 16 });
      const moon = svgAdd(svg, "circle", { class: "moon", r: 2.6, cx: 0, cy: 0 });
      const anim = svgAdd(moon, "animateMotion", { dur: "6s", repeatCount: "indefinite",
        path: `M ${s.x + 16} ${s.y} a 16 16 0 1 1 -32 0 a 16 16 0 1 1 32 0` });
      anim; // la luna da vueltas alrededor de "hoy"
    }
    if (s.now) {
      const hit = svgAdd(svg, "circle", { class: "launch", cx: s.x, cy: s.y, r: 22, fill: "transparent", tabindex: 0, role: "button", "aria-label": "🚀" });
      const go = () => launchRocket(hit);
      hit.addEventListener("click", go);
      hit.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    }
    svgAdd(svg, "circle", { class: s.now ? "stop now" : "stop", cx: s.x, cy: s.y, r: s.now ? 5 : 4 });
    if (s.year) svgAdd(svg, "text", { class: "yr", x: s.x, y: s.y + 26, "text-anchor": "middle" }, s.year);
    const t = svgAdd(svg, "text", { class: s.now ? "pl nowlbl" : "pl", x: s.now ? s.x + (narrow ? -26 : 26) : (s === stops[0] ? s.x - 12 : s.x), y: s.now ? s.y + 5 : s.y + 42, "text-anchor": s.now ? (narrow ? "end" : "start") : (s === stops[0] ? "start" : "middle") }, s.es);
    t.setAttribute("data-i18n", s.key);
    nodes.push(t);
    ES[s.key] = s.es;
  });
})();

/* ---------- Calendario vacío del proyecto ---------- */
const cal = document.getElementById("calendar");
const weeks = innerWidth < 700 ? 22 : 52; // un año en escritorio
const todayIdx = (weeks - 1) * 7 + ((new Date().getDay() + 6) % 7); // lunes = 0
const frag = document.createDocumentFragment();
for (let i = 0; i < weeks * 7; i++) {
  const c = document.createElement("i");
  if (i === todayIdx) c.className = "today";
  frag.appendChild(c);
}
cal.appendChild(frag);
cal.style.gridTemplateColumns = `repeat(${weeks}, 1fr)`;

/* ---------- Navegación ---------- */
const nav = document.querySelector(".nav");
const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 8);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

const burger = document.querySelector(".nav__burger");
const menu = document.getElementById("menu");
burger.addEventListener("click", () => {
  const open = menu.classList.toggle("is-open");
  burger.setAttribute("aria-expanded", String(open));
});
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => {
  menu.classList.remove("is-open");
  burger.setAttribute("aria-expanded", "false");
}));

const links = [...menu.querySelectorAll('a[href^="#"]')];
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      links.forEach((a) => a.classList.toggle("is-active", a.hash === "#" + e.target.id));
    }
  });
}, { rootMargin: "-40% 0px -55% 0px" });
links.forEach((a) => { const s = document.querySelector(a.hash); if (s) io.observe(s); });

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
