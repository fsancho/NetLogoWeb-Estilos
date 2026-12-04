// Prepara una copia de una exportación de NetLogo Web con otro modelo, otra hoja de estilo y otro script.
// La exportación original no se toca.
// Uso: node estilizar.mjs <exportado.html> <salida.html> [--modelo m.nlogox] [--css a.css ...] [--js b.js ...] [--pre c.js ...]
// --pre: un script que va justo después del modelo, ANTES del cargador de NetLogo Web (puede cambiar el modelo antes de compilarse).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, basename } from 'node:path';

const [entrada, salida, ...resto] = process.argv.slice(2);
if (!entrada || !salida) { console.error('Uso: node estilizar.mjs <exportado.html> <salida.html> [--modelo m.nlogox] [--css a.css] [--js b.js]'); process.exit(1); }
const opciones = { modelo: [], css: [], js: [], pre: [] };
for (let i = 0; i < resto.length; i += 2) opciones[resto[i].replace(/^--/, '')].push(resto[i + 1]);

let html = readFileSync(entrada, 'utf8');
const sustituir = (patron, nuevo, que) => {
  const n = html.replace(patron, nuevo);
  if (n === html) { console.error('No encuentro ' + que); process.exit(1); }
  html = n;
};
// 1. El modelo: va en crudo dentro de <script type="text/nlogo" id="nlogo-code">; Tortoise lo compila al cargar
if (opciones.modelo.length) {
  const m = opciones.modelo[0];
  const xml = readFileSync(m, 'utf8');
  sustituir(/(<script type="text\/nlogo" id="nlogo-code" data-filename=")[^"]*(">)[\s\S]*?(<\/script>)/,
    (_, a, b, c) => a + basename(m) + b + xml + c, 'el modelo (nlogo-code)');
}
// 1b. Scripts que van antes del cargador de NetLogo Web: justo después del modelo
if (opciones.pre.length) {
  const pre = opciones.pre.map(f => `<script data-estilo="${basename(f)}">\n${readFileSync(f, 'utf8')}\n</script>`).join('\n');
  sustituir(/(<script type="text\/nlogo" id="nlogo-code"[\s\S]*?<\/script>)/, (_, a) => a + '\n' + pre, 'el modelo (nlogo-code)');
}
// 2. Estilos y scripts propios, al final del documento: ganan a los de la exportación
const extra = opciones.css.map(f => `<style data-estilo="${basename(f)}">\n${readFileSync(f, 'utf8')}\n</style>`)
  .concat(opciones.js.map(f => `<script data-estilo="${basename(f)}">\n${readFileSync(f, 'utf8')}\n</script>`)).join('\n');
if (extra) sustituir(/<\/body>(?![\s\S]*<\/body>)/, () => extra + '\n</body>', '</body>');
mkdirSync(dirname(salida), { recursive: true });
writeFileSync(salida, html);
console.log(`${salida}: ${(html.length / 1e6).toFixed(1)} MB (modelo: ${opciones.modelo[0] || 'el exportado'}; css: ${opciones.css.join(', ') || '-'}; js: ${opciones.js.join(', ') || '-'}${opciones.pre.length ? '; pre: ' + opciones.pre.join(', ') : ''})`);
