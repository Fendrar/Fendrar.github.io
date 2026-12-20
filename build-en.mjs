import fs from "node:fs";
import vm from "node:vm";
import crypto from "node:crypto";

const here = new URL(".", import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, here), "utf8");
const ctx = { window: {} };
vm.runInNewContext(read("i18n.js"), ctx);
const EN = ctx.window.I18N_EN;
let html = read("index.html");
const missing = [];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const t = (k) => {
  if (EN[k] == null) missing.push(k);
  return EN[k];
};

function closeOf(src, tag, from) {
  const re = new RegExp(`<${tag}\\b[^>]*>|</${tag}>`, "gi");
  re.lastIndex = from;
  let depth = 1, m;
  while ((m = re.exec(src))) {
    depth += m[0][1] === "/" ? -1 : 1;
    if (depth === 0) return m.index;
  }
  throw new Error(`sin cierre para <${tag}> en ${from}`);
}

const ranges = [];
for (const m of html.matchAll(/<([a-z0-9]+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>/gi)) {
  const start = m.index + m[0].length;
  ranges.push({ start, end: closeOf(html, m[1], start), key: m[2] });
}
const top = ranges.filter((r) => !ranges.some((o) => o !== r && o.start <= r.start && r.end <= o.end));
for (const r of top.sort((a, b) => b.start - a.start)) {
  const v = t(r.key);
  if (v != null) html = html.slice(0, r.start) + v + html.slice(r.end);
}

html = html.replace(/<img\b[^>]*\bdata-i18n-alt="([^"]+)"[^>]*>/g, (tag, k) => {
  const v = t(k);
  return v == null ? tag : tag.replace(/\balt="[^"]*"/, `alt="${esc(v)}"`);
});

const swap = (from, to) => {
  if (!html.includes(from)) throw new Error(`no encontrado: ${from}`);
  html = html.split(from).join(to);
};
const attr = (re, value) => {
  if (!re.test(html)) throw new Error(`no encontrado: ${re}`);
  html = html.replace(re, (_, a, b) => a + esc(value) + b);
};

swap('<html lang="es">', '<html lang="en">');
attr(/(<title>)[^<]*(<\/title>)/, t("meta.title"));
attr(/(<meta name="description" content=")[^"]*(")/, t("meta.desc"));
attr(/(<meta property="og:title" content=")[^"]*(")/, t("meta.title"));
attr(/(<meta property="og:description" content=")[^"]*(")/, "From data to models in production.");
attr(/(<meta property="og:image:alt" content=")[^"]*(")/, "Fernando Novillo Aguirre, data & ML engineer in Madrid");
swap('<meta property="og:url" content="https://novillo.dev/" />', '<meta property="og:url" content="https://novillo.dev/en/" />');
swap('<meta property="og:locale" content="es_ES" />', '<meta property="og:locale" content="en_US" />');
swap('<meta property="og:locale:alternate" content="en_US" />', '<meta property="og:locale:alternate" content="es_ES" />');
swap('<link rel="canonical" href="https://novillo.dev/" />', '<link rel="canonical" href="https://novillo.dev/en/" />');

swap('aria-label="novillo.dev — inicio"', 'aria-label="novillo.dev — home"');
swap('aria-label="Principal"', 'aria-label="Main"');
swap('aria-label="Switch to English">EN</button>', 'aria-label="Cambiar a español">ES</button>');
swap('aria-label="Cambiar tema"', 'aria-label="Change theme"');
swap('aria-label="Menú"', 'aria-label="Menu"');
html = html.replace('aria-label="Volver arriba"', 'aria-label="Back to top"');

html = html.replace(/\b(href|src|srcset)="(?!https?:|mailto:|tel:|data:|#|\/)([^"]+)"/g, '$1="/$2"');

const hash = crypto.createHash("sha1").update(fs.readFileSync(new URL("i18n.js", here))).digest("hex").slice(0, 8);
html = html.replace(/(\n\s*)<script src="\/main\.js/, `$1<script src="/i18n.js?v=${hash}"></script>$1<script src="/main.js`);

if (missing.length) throw new Error("faltan traducciones: " + missing.join(", "));
fs.mkdirSync(new URL("en/", here), { recursive: true });
fs.writeFileSync(new URL("en/index.html", here), html);
console.log(`en/index.html generado (${top.length} textos)`);
