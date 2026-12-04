# NetLogoWeb-Estilos — contexto para Claude Code

Proyecto independiente de Fernando Sancho Caparrini (empezado el 03/04-12-2026). Prueba hasta dónde se puede cambiar
el aspecto de un modelo exportado con NetLogo 7 a NetLogo Web: controles, gráficas y el dibujo del mundo. Qué hay en
cada carpeta, cómo se usa y qué se puede cambiar con qué: [README.md](README.md).

## Relación con el libro (IMPORTANTE)

- Nace del libro *NetLogo. Una herramienta de modelado*, un códice de Codicarium que está en
  `C:\Users\fsancho\Proyectos\NetLogo`. TODAVÍA NO va dentro del libro.
- Desde aquí NO se toca nada del libro ni de Codicarium (`C:\Users\fsancho\Proyectos\Codicarium`). Allí trabajan
  otras sesiones de Claude Code. Del libro solo se LEE, por ejemplo el código de un modelo en
  `Temas/<Capítulo>/index.html`.
- Si un día entra en el libro, se decide con el autor. Sería una alternativa a las «interfaces vivas» del libro, que son
  recreaciones esquemáticas en JavaScript (`md/libro/animaciones.js`, modelos `fuego`, `rumor`, `vida`, `fuerte`,
  `automata`, `axelrod`, `mayoria` y `bml`). Pega: cada exportación pesa ~7,4 MB.

## Forma de trabajar con el autor

- Responder SIEMPRE en español.
- Commit y push solo cuando el autor lo pida. El proyecto aún NO es un repositorio git; preguntar antes de crearlo y
  antes de crear un remoto.
- Antes de borrar o sobrescribir, mirar; lo retirado va a `_antiguos/`. Lo que hay en `exportados/` no se modifica nunca.
- Privacidad: en las capturas no deben salir el nombre de usuario de Windows ni la IP local. Los diálogos de HubNet
  muestran ambos, y la barra de título puede mostrar la ruta del usuario. No arrancar nunca un servidor HubNet.
- Al cambiar algo visual: generar la copia, capturarla con Chrome sin ventana y MIRAR la captura antes de darlo por hecho.

## Lo averiguado (03/04-12-2026)

**La exportación**
- Es un solo HTML con el motor (Tortoise), la interfaz (Ractive), las gráficas (Highcharts) y 15 bloques `<style>`;
  extraídos en `analisis/estilos-exportados.css`.
- El modelo va EN CRUDO en `<script type="text/nlogo" id="nlogo-code" data-filename="…">` y se compila al cargar.
  Por eso `estilizar.mjs --modelo` lo sustituye sin volver a exportar.

**Objetos globales de la página**
- `session`, con `session.widgetController.viewController`.
- `world`: por ejemplo, `world.turtles().toArray()`, `p.getVariable("pcolor")`, `p.setVariable(…)`.
- `workspace`, `Highcharts` (con `Highcharts.charts`) y `tortoise_require`:
  `tortoise_require('engine/core/colormodel').colorToRGB(c)`, llamada como MÉTODO, porque usa `this`.

**Clases de los controles** (los ids van numerados por orden: `#netlogo-button-2`…)
- Botones: `.netlogo-button.netlogo-command`; los «para siempre» llevan además `.netlogo-forever-button`, son un
  `<label>` y se activan con su `input` checkbox.
- Deslizador: `.netlogo-slider`, con `-bar`, `-bar-fill`, `-bar-handle` y `-value-input`.
- Monitor: `.netlogo-monitor`, con su `.netlogo-label` y su `output.netlogo-value`.
- Gráfica: `.netlogo-plot`, que contiene un SVG con las clases `.highcharts-*`.
- Vista: `.netlogo-view-container` y `.netlogo-canvas`.
- Pestañas: `.netlogo-tab` y `.netlogo-tab-text`.
- Interruptor: `label.netlogo-switcher` con `input` checkbox oculto, `.netlogo-label` y `.netlogo-switcher-element`
  (con `-knob`). Es VERTICAL: el botón se mueve con `top`.
- Selector: `label.netlogo-chooser` con `select.netlogo-chooser-select`. Entrada: `.netlogo-input-box` con
  `input.netlogo-multiline-input[data-type=number|string…]`. Nota: `pre.netlogo-text-box` con color en línea.
  Salida: `.netlogo-output-widget` con `pre.netlogo-output-area`.
- Un botón con `disableUntilTicks` lleva `.netlogo-disabled` hasta el primer `reset-ticks`; uno «para siempre» en
  marcha, `.netlogo-active`.

**Estilo**
- Variables CSS de NetLogo Web: `--color-widget-*`, `--color-tab-*`, `--font-widget`, `--widget-outer-radius`,
  `--widget-inner-radius`, `--widget-padding-x` y `--widget-padding-y`. Algunas reglas propias necesitan `!important`.
- En la gráfica, CSS gana a los atributos del SVG. Los textos de Highcharts llevan estilo en línea, así que necesitan
  `!important`.
- El tipo de serie y el cuadro del ratón se cambian con `chart.update()` (`estilo/graficas.js`).
- Los lápices llegan a Highcharts como `'rgb(r, g, b)'` (a veces algo distinto del color base: el `.nlogox` guarda
  ARGB). `graficas.js` envuelve `Chart.prototype.addSeries` y `Series.prototype.update` y los cambia por el color de
  `window.PALETA_MUNDO` (de `mundo.js`) más cercano, sin negro ni blanco.
- Un TEMA = un CSS + un JS de configuración que va ANTES de `graficas.js` y `mundo.js`: pone `window.PALETA_MUNDO` y
  `window.ESTILO_GRAFICAS = {area, opciones}` (ver `estilo/tema-pro.js`). Sin él, lo del códice.
- Trampas del CSS de la exportación: `.netlogo-monitor .netlogo-value` lleva `overflow-x: hidden` (sale una barra con
  flechas si el valor no cabe: poner `overflow: hidden`); el rótulo del selector y de la entrada tiene la altura
  justa de la letra y se corta (`height: auto`).

**Mover controles (`estilo/editor.js`)**
- `session.widgetController.widgets()` da los objetos de los controles (`id`, `type`, `x`, `y`, `width`, `height`;
  el DOM lleva `id="netlogo-<tipo>-<id>"`, el mundo `#netlogo-view-0`). Cambiarlos y llamar a
  `session.widgetController.ractive.update()` los recoloca.
- El contenedor (`.netlogo-widget-container`) toma `ractive.get('width'/'height')`; NetLogo Web solo lo recalcula en
  su modo de edición: hay que hacer `ractive.set({width, height})`.
- Para que un clic no llegue a un control: `stopPropagation` + `preventDefault` en la fase de CAPTURA de `window`
  (pointerdown, mousedown, click…). Una gráfica redimensionada necesita `chart.reflow()`.
- Exportar la disposición: `session.getNlogo()` de NetLogo Web da el `.nlogox` actual, pero lo rehace entero
  (`version="NetLogo 7.0.0-beta0"`, mundo de 412 × 413 en vez de 404, otro formato). Por eso `editor.js` parchea
  el texto de `#nlogo-code`: el control con id N es el N-ésimo hijo de `<widgets>` (comprueba el tipo).
- Para probarlo: `PointerEvent` sintéticos con `dispatchEvent`; para probar lo guardado, recargar en el MISMO perfil
  de Chrome (`capturar.mjs` borra el perfil al acabar).

**Contenedores (`estilo/contenedores.js`)**
- Los marcos son `div.nlw-cont` metidos al principio de `.netlogo-widget-container` (debajo de los controles); un
  MutationObserver los repone si NetLogo Web vuelve a pintar. Los controles NO se mueven en el DOM (Ractive los
  gestiona): los de pestañas inactivas se ocultan con una `<style>` generada por `id`.
- Cada control se nombra `tipo:variable|rótulo|source` o `tipo:#n` (orden entre los de su tipo): `slider:%-seco`,
  `button:prepara`, `textBox:#0`, `output:#0`. La nota `@interfaz` se añade AL FINAL de `<widgets>`, así no cambia
  el `#n` de las otras notas.
- Prioridad: localStorage > nota `@interfaz` del modelo > nada, PERO solo si la huella coincide. «Restablecer
  disposición» vuelve a la nota.
- Lo guardado (posiciones en `nlw-estilo:<fichero>`, pestañas en `nlw-contenedores:<fichero>` y su `:huella`) va con
  la huella de la interfaz del modelo (`nlwEditor.huella()`: etiqueta + x, y, width, height de cada control y el
  texto de la nota `@interfaz`). Si no coincide, se descarta con un aviso. Las posiciones van por `nlwEditor.clave(w)`
  (dos controles con el mismo nombre: `#1`, `#2`…); las numéricas antiguas se convierten al cargar.
- `file://` comparte localStorage entre todas las páginas locales: la clave va por el NOMBRE del modelo, así que dos
  páginas con el mismo `.nlogox` comparten ajustes.
- NetLogo Web escapa `>` antes del Markdown de las notas: no hay citas.
- El evento `dblclick` no sirve en algo que se vuelve a pintar con el primer clic (el segundo cae en otro
  elemento): las pestañas cuentan ellas mismas dos clics seguidos (< 450 ms) y renombran en un `<input>` en su
  sitio. El editor no atiende teclas que vengan de un `input` (Esc saldría del modo edición).
- Al probar con eventos sintéticos: cerrar el panel desactiva el modo edición del editor (no basta la clase
  `nlw-editando`).

**El mundo**
- El dibujante de la vista tiene tres métodos de PROTOTIPO: `patchDrawer.clearPatches` (fondo negro, cuando todos los
  patches son negros), `patchDrawer.colorPatches(patches)` y `turtleDrawer.drawTurtle(tortuga, …)`.
- `estilo/mundo.js` los sustituye con una PALETA. Son métodos internos de NetLogo Web 7.0: si cambian, el script no
  hace nada. La paleta da los colores BASE (0, 9.9, 5, 15…135); los matices (`red - 2`) se mezclan hacia el negro o
  el blanco de la paleta, así las brasas de `fuego-completo` se funden con el fondo.
- Solo con CSS: `filter: invert() hue-rotate(180deg)` pone el fondo claro y conserva los tonos.

**Rarezas del navegador**
- La exportación tarda unos segundos en aparecer: `capturar.mjs` espera a que exista `.netlogo-widget`.
- Highcharts avisa en la consola de que falta `accessibility.js`; es inofensivo.
- Un error de NetLogo sale como un diálogo «NetLogo Notification» en la página: MIRAR la captura.
- `x)*100` no compila: NetLogo lee `*100` como un nombre. Hacen falta espacios. El monitor de fuego del libro
  («Conjuntos de agentes») lo tiene así; se le avisó al autor el 04-12-2026.

## Exportar otro modelo desde NetLogo 7 (sin ratón)

- NetLogo 7.0.3 está en `C:\Program Files\NetLogo 7.0.3`. Sus modelos de la biblioteca, en `models\Sample Models`.
- Los scripts de PowerShell para manejarlo con el teclado están en `herramientas/netlogo-gui/`; `gui.ps1` explica sus
  órdenes al principio.
  - `abrir.ps1 <modelo> <ventana actual>`: abre un modelo con Ctrl+O.
  - `orden.ps1 <#handle> <orden>`: escribe una orden en el Centro de Comandos y la ejecuta.
  - `colocar.ps1`: coloca la ventana. `pantalla.ps1`: captura la pantalla.
- Exportar: menú File, 8.º elemento («Save As NetLogo Web…»: `%f` y `{DOWN 7}`), y en el diálogo, la ruta.
- Escollos del teclado:
  - SendKeys pierde `^` (tecla muerta en el teclado español) y `+`: pegarlos con `Set-Clipboard` + `^v`.
  - Antes de Intro, poner delante la ventana (`gui.ps1 front`) y comprobar con una captura que el menú es el de
    NetLogo. Una vez las teclas fueron a un Explorador de Windows.
  - El fichero puede acabar en la carpeta del modelo y no en la ruta escrita: buscarlo después.
- Casi nunca hace falta exportar: una exportación vale para cualquier modelo sin extensiones (`--modelo`).
- Sintaxis de los controles en `.nlogox`: copiar de un modelo de la biblioteca, por ejemplo
  `Sample Models/Earth Science/Fire.nlogox`.

## Pendiente

Ver «Pendiente» en el README. En resumen:
- después de las pestañas, MÁS CONTENEDORES: desplegables, columnas, barras, etc. (pedido por el autor el 04-12-2026);
- hecho el 04-12-2026: fuego, vida, `fuego-completo` (todos los controles) y el tema profesional (`pro.css`);
- la cabecera del tema profesional, como una barra con el título a la izquierda;
- editor: ajustes por control, y con el tema del códice; abrir en NetLogo de escritorio un `.nlogox` exportado;
- decidir con el autor si entra en el libro.
