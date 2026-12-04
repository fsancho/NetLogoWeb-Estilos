// Rehace cada página con el tema profesional con los mismos modelo y scripts que lleva, más --sin-fuentes (y lo que
// les falte: familias.css, highcharts-more.js, graficas-mas.js, temas.js). Uso: node herramientas/rehacer.mjs <pagina.html>…
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const paginas = process.argv.slice(2);
for (const p of paginas) {
  const h = readFileSync(p, 'utf8');
  const modelo = /<script type="text\/nlogo" id="nlogo-code" data-filename="([^"]*)"/.exec(h)[1];
  const fin = h.lastIndexOf('</body>');
  const args = ['herramientas/estilizar.mjs', 'exportados/rumor.html', p, '--modelo', 'modelos/' + modelo];
  for (const m of h.matchAll(/<(script|style) data-estilo="([^"]+)">/g)) {
    if (!/\.(js|css)$/.test(m[2])) continue;   // p. ej. el texto de abrir.js, que escribe <script data-estilo="publicado">
    const f = 'estilo/' + m[2];
    if (m[1] === 'style') { args.push('--css', f); if (m[2] === 'pro.css' && h.includes('data-estilo="editor.js"') && !h.includes('data-estilo="familias.css"')) args.push('--css', 'estilo/familias.css'); }
    else if (['nuevos.js', 'abrir.js', 'publicado.js'].includes(m[2])) args.push('--pre', f);
    else { if (m[2] === 'graficas.js' && h.includes('data-estilo="editor.js"') && !h.includes('data-estilo="highcharts-more.js"')) args.push('--js', 'estilo/highcharts-more.js'); args.push('--js', f); if (m[2] === 'graficas.js' && h.includes('data-estilo="editor.js"') && !h.includes('data-estilo="graficas-mas.js"')) args.push('--js', 'estilo/graficas-mas.js'); if (m[2] === 'editor.js' && !h.includes('data-estilo="temas.js"')) args.push('--js', 'estilo/temas.js'); }
  }
  args.push('--sin-fuentes');
  console.log(execFileSync('node', args, { encoding: 'utf8' }).trim());
}
