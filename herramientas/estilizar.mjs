// Prepara una copia de una exportación de NetLogo Web con otro modelo, otra hoja de estilo y otro script.
// La exportación original no se toca.
// Uso: node estilizar.mjs <exportado.html> <salida.html> [--modelo m.nlogox] [--css a.css ...] [--js b.js ...] [--pre c.js ...]
// --pre: un script que va justo después del modelo, ANTES del cargador de NetLogo Web (puede cambiar el modelo antes de compilarse).
// --sin-fuentes (sin valor): quita las fuentes que la exportación lleva dentro (Open Sans normal y cursiva, TTF en base64:
//   unos 1,4 MB). NetLogo Web siempre la pide con alternativa ('Open Sans', sans-serif), y el tema profesional usa la
//   letra del sistema, así que no se echa en falta.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, basename } from 'node:path';

const [entrada, salida, ...resto] = process.argv.slice(2);
if (!entrada || !salida) { console.error('Uso: node estilizar.mjs <exportado.html> <salida.html> [--modelo m.nlogox] [--css a.css] [--js b.js] [--pre c.js] [--sin-fuentes]'); process.exit(1); }
const opciones = { modelo: [], css: [], js: [], pre: [] }, marcas = new Set(['sin-fuentes']), activas = new Set();
for (let i = 0; i < resto.length; i++) {
  const k = resto[i].replace(/^--/, '');
  if (marcas.has(k)) { activas.add(k); continue; }
  if (!opciones[k] || resto[i + 1] == null) { console.error('Opción desconocida o sin valor: ' + resto[i]); process.exit(1); }
  opciones[k].push(resto[++i]);
}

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
// 1c. Sin las fuentes de dentro: cada @font-face cuyo src es un data:font/… (el base64 no lleva «}»)
let sinFuentes = '';
if (activas.has('sin-fuentes')) {
  const antes = html.length;
  sustituir(/@font-face\s*\{[^}]*?url\(\s*['"]?data:font\/[^}]*\}/g, () => '/* @font-face quitada por estilizar.mjs --sin-fuentes */', 'fuentes dentro de la exportación');
  sinFuentes = `; sin fuentes: −${((antes - html.length) / 1e6).toFixed(1)} MB`;
}
// 2. Estilos y scripts propios, al final del documento: ganan a los de la exportación
const extra = opciones.css.map(f => `<style data-estilo="${basename(f)}">\n${readFileSync(f, 'utf8')}\n</style>`)
  .concat(opciones.js.map(f => `<script data-estilo="${basename(f)}">\n${readFileSync(f, 'utf8')}\n</script>`)).join('\n');
if (extra) sustituir(/<\/body>(?![\s\S]*<\/body>)/, () => extra + '\n</body>', '</body>');
mkdirSync(dirname(salida), { recursive: true });
writeFileSync(salida, html);
console.log(`${salida}: ${(html.length / 1e6).toFixed(1)} MB (modelo: ${opciones.modelo[0] || 'el exportado'}; css: ${opciones.css.join(', ') || '-'}; js: ${opciones.js.join(', ') || '-'}${opciones.pre.length ? '; pre: ' + opciones.pre.join(', ') : ''}${sinFuentes})`);
