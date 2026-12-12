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

/* ---------- Cielo del encabezado ---------- */
(function drawSky() {
  const svg = document.getElementById("sky");
  if (!svg) return;
  const NS = "http://www.w3.org/2000/svg";
  const W = 500, H = 360;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  // Azar con semilla fija: el mismo cielo para todos
  let a = 7;
  const rand = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const add = (tag, attrs) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    svg.appendChild(el);
    return el;
  };
  // Constelación: cinco puntos unidos, como una serie de datos que sube
  const pts = [[70, 250], [150, 205], [235, 220], [320, 140], [420, 70]];
  pts.slice(1).forEach((p, i) => add("line", { x1: pts[i][0], y1: pts[i][1], x2: p[0], y2: p[1] }));
  // Estrellas de fondo
  for (let i = 0; i < 46; i++) {
    const c = add("circle", { cx: (rand() * W).toFixed(1), cy: (rand() * H).toFixed(1), r: (0.6 + rand() * 1.2).toFixed(2) });
    c.style.setProperty("--o", (0.15 + rand() * 0.35).toFixed(2));
    c.style.setProperty("--t", (3 + rand() * 4).toFixed(1) + "s");
    c.style.setProperty("--dl", (rand() * 4).toFixed(1) + "s");
  }
  pts.forEach(([x, y], i) => add("circle", { cx: x, cy: y, r: i === pts.length - 1 ? 3.6 : 2.4, class: i === pts.length - 1 ? "bright" : "" }));
  const label = add("text", { x: 432, y: 64 });
  label.textContent = "hoy";
  label.setAttribute("data-i18n", "sky.today");
  nodes.push(label);
  ES["sky.today"] = "hoy";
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
