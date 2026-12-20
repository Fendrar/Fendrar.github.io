#!/bin/sh
# Pone a cada CSS/JS un ?v=<hash de su contenido> en las páginas,
# para que el navegador nunca mezcle archivos nuevos con copias viejas.
cd "$(dirname "$0")"
for f in styles.css i18n.js main.js; do
  h=$(shasum "$f" | cut -c1-8)
  for page in index.html 404.html; do
    [ -f "$page" ] && sed -i '' -E "s#([\"/]$f)(\?v=[a-z0-9]+)?\"#\1?v=$h\"#" "$page"
  done
done
grep -n -E 'styles.css|i18n.js|main.js' index.html 404.html
node build-en.mjs
