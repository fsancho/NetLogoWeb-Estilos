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
  `automata`, `axelrod`, `mayoria` y `bml`). Pega: cada exportación pesa ~7,4 MB (~5,9 MB sin sus fuentes: `--sin-fuentes`).

## Forma de trabajar con el autor

- Pruebas: `node herramientas/pruebas/todas.mjs` (todas; `--lista`, o por nombre; `--rehacer` rehace antes las
  páginas con editor). Tras un cambio, pasar las que le toquen y LEER lo que imprimen (no solo «bien»/«MIRAR»). Una
  prueba nueva va a `herramientas/pruebas/` (y a `PRUEBAS` de `todas.mjs`), no se queda en el scratchpad.
- Git: desde el 04-12-2026; remoto en GitHub, PRIVADO: https://github.com/fsancho/NetLogoWeb-Estilos (rama `main`;
  no hacerlo público sin que lo diga el autor). Commit y push solo cuando el autor lo pida. `gh` no está en el PATH de
  Bash: `"C:\Program Files\GitHub CLI\gh.exe"` desde PowerShell. `estilizados/` no va (se rehace); `.gitattributes` con `* -text` (los `.nlogox` son CRLF).

- Responder SIEMPRE en español.
- Commit y push solo cuando el autor lo pida (ver «Git» arriba: el repositorio de GitHub es privado).
- Antes de borrar o sobrescribir, mirar; lo retirado va a `_antiguos/`. Lo que hay en `exportados/` no se modifica nunca.
- Privacidad: en las capturas no deben salir el nombre de usuario de Windows ni la IP local. Los diálogos de HubNet
  muestran ambos, y la barra de título puede mostrar la ruta del usuario. No arrancar nunca un servidor HubNet.
- Al cambiar algo visual: generar la copia, capturarla con Chrome sin ventana y MIRAR la captura antes de darlo por hecho.

## Lo averiguado (03/04-12-2026)

**La exportación**
- Es un solo HTML con el motor (Tortoise), la interfaz (Ractive), las gráficas (Highcharts) y 15 bloques `<style>`;
  extraídos en `analisis/estilos-exportados.css`.
- Qué pesa (7,4 MB): Tortoise 1,6 + 1,8 MB; dos fuentes Open Sans (TTF variables en base64) 1,45 MB; Ractive 504 KB;
  el código de la página de NetLogo Web 450 KB; Highcharts 297 + 128 KB (accesibilidad); CodeMirror 5.62 390 KB (sin
  minificar, solo el núcleo; el modo `netlogo` va aparte); jQuery 88 KB; el CSS de verdad, ~70 KB. Ojo al buscar
  bloques con una expresión regular: jQuery lleva la cadena `<style` dentro.
- `estilizar.mjs --sin-fuentes` quita esas fuentes (siempre se piden con alternativa `sans-serif`): las páginas del
  tema profesional se generan así (−1,5 MB). Para regenerar una página con sus mismos ficheros: salen de sus
  `<script|style data-estilo="…">` y del `data-filename` del modelo.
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
  de Chrome: sexto argumento de `capturar.mjs` (el perfil se borra al acabar). Cada ejecución usa un perfil NUEVO
  (pid + hora) y espera a que Chrome salga antes de borrarlo: con el pid solo, quedaron 142 perfiles sin borrar y uno
  pasó su localStorage a otra prueba (una barra lateral salía plegada sin motivo).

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
- Desplegables (`"tipo": "desplegable"`, `"abierto"`): un marco de UNA pestaña con cabecera `button.nlw-dcab`
  (la clase `nlw-cab` ya es la cabecera del panel del editor). Plegado y fuera del modo edición: sus controles se
  ocultan y lo de debajo que se solapa en horizontal sube con `translate` en la hoja generada (no se toca `w.y`,
  así el `.nlogox` y el editor no se enteran). `nlwContenedores.vista(w)` da `{oculto, dy}` y `editor.js` lo usa
  para el alto del contenedor. Al entrar o salir del modo edición se vuelve a pintar (MutationObserver de la
  clase de `<html>`). Los marcos van en el DOM en orden INVERSO (`insertBefore` del primero).
- Columnas (`"tipo": "columnas"`, cada «pestaña» es una columna): `colocar(c)` pone `x`, `y` y `width` de sus
  controles (estas sí son posiciones reales, con `guardarPos`) y calcula `c.height`; lo llama `pintar()` y el
  arrastre del asa. Si cambia el alto, `empujar()` mueve lo de debajo que se solapa en horizontal (al subir, solo
  si no choca). Las cabeceras usan `calc()` en CSS para seguir al marco mientras se cambia su ancho. En
  `soltado()` el orden dentro de la columna sale del centro vertical del control soltado.
- Todo lo que se mueve SOLO A LA VISTA sale de `mover(x, y, w, h, propio)` → `{dx, dy}` (desplegable plegado: sube;
  columnas apiladas: baja lo de debajo y se corre lo de la derecha; barra lateral plegada: se corre lo de la
  derecha). `vista(w)` da `{oculto, dx, dy}` (dx, dy: lo que se traslada; antes `dy` era lo que subía, en positivo).
  Columnas apiladas (`apil`, calculado en `pintar()` si `izquierda del contenedor + x + width` > ancho de la
  ventana; en `resize` se vuelve a pintar). `planDeApiladas()` decide qué PIEZA (marco o control suelto) de su
  derecha no cabe ni corrida y la pasa debajo (`plan`: pieza → {dx, dy}; `g.extra`: lo que ocupan). Por eso
  `mover()` recibe la pieza (para un control de un marco, el marco): un marco y sus controles van juntos.
- Barras (`"tipo": "barra"`, `orientacion`, `fija`, `abierto`): `colocarFila()` para la horizontal; la vertical usa
  `colocar()` como una columna con cabecera `nlw-dcab`. Fijas: `pegar()` (en `scroll` con captura) pone
  `--nlw-fija-<i>` en `<html>`; la hoja generada traslada marco y controles con
  `translate: dx calc(dy + var(--nlw-fija-i))`, sin `transition` y con `z-index` 3/4. Las clases de los marcos son
  `nlw-bh`/`nlw-bv` (`nlw-barra` ya es la fila de pestañas). `"lado": "derecha"` (clase `nlw-der`, botón ⇤/⇥):
  plegada, la tira va en su borde derecho (`corrimiento(c)`) y `mover()` no corre nada.
- Los marcos se vuelven a crear en cada `pintar()`: para animar un desplegable o una barra lateral, `animar(el, antes)`
  les pone primero `top/height/left/width` del marco anterior.
- Para ver la página desplazada: `SOLO_VENTANA=1 node herramientas/capturar.mjs …` (la normal captura la página entera
  y eso deshace el desplazamiento).

**El mundo oculto y el dibujo en pausa (`contenedores.js`, panel «Mundo»)**
- `cfg.mundo = {oculto, pausado}`. Oculto: la vista va a `ocultos` en `pintar()` y `huecoDelMundo()` da `hueco`
  `{v, dx, dy}` que usa `mover()` (lo de debajo sube si todo cabe en su ancho; si no, lo de la derecha se corre si no
  choca con lo que se queda; si no, nada). Clase `nlw-mundo-oculto` en `<html>` (en modo edición, atenuada).
- Pausa: `engancharDibujo()` pone en la INSTANCIA `viewController.repaint` una que salta el pintado (el original,
  enlazado, en `repintar`); `update()` de NetLogo Web llama a `this.repaint()`, así que también pasa por ahí. Para
  medir el pintado hay que envolver la instancia, no el prototipo. `pausa` (botón `.nlw-mundo-b` dentro de la vista,
  repuesto cada 500 ms) manda sobre `cfg.mundo.pausado` y no se guarda. `nlwContenedores.pausar(true|false|null)`,
  `mundo()`, `accionMundo('mundo-ver'|'mundo-dibujar')`.
- NO acelera: el bucle de NetLogo Web (`session.eventLoop`) corre ticks hasta `redrawDelay()` y pinta pocas veces;
  el tiempo es del modelo. Lo dice la guía.

**Aspectos alternativos (`estilo/aspectos.js`)**
- El nativo se oculta con una `<style>` propia; la capa `div.netlogo-widget.nlw-aspecto#nlw-aspecto-<id>` con
  `data-widget="<id>"` va al final del contenedor y se coloca en cada fotograma con `w.x/y/width/height`. Así
  funcionan con ella el editor (`widgetDe` lee `data-widget`) y las pestañas (`sel()` incluye `#nlw-aspecto-<id>`).
- Cambiar una variable: `session.setGlobal(variable, v)` y `w.currentValue = v`. Un selector: además
  `w.currentChoice = i`. Un botón: `.click()` en el nativo; el «para siempre», en su `input`.
- Ticks: `world.ticker.tickCount()` es un MÉTODO, y antes de `reset-ticks` se mira `ticksAreStarted()`.
- En un SVG, `fill: currentColor` en CSS gana a `fill="none"` del atributo: hace falta `svg[fill=none]{fill:none}`.
- La configuración es `nlwContenedores.config().aspectos` y se guarda con `nlwContenedores.guardar()`.

**Controles nuevos (`estilo/nuevos.js`, con `estilizar.mjs --pre`)**
- `wc.createWidget(tipo, clientX + scrollX, clientY + scrollY)` crea el control y abre el diálogo de NetLogo Web.
  Ese diálogo es UNO: `.widget-edit-form-overlay`, hijo directo del contenedor, con la tarjeta en
  `.widget-edit-popup`. Cancelar quita el control. Editar uno que ya existe: `componente.fire('edit-widget')`. Quitar:
  `componente.fire('unregister-widget', id, false, componente.getExtraNotificationArgs())`. El componente se busca
  con `ractive.findAllComponents('').find(c => c.get('widget') === w)`.
- Un botón recién creado no tiene `compilation`. Fuera del modo de edición de NetLogo Web, su plantilla la lee en
  cada fotograma (cientos de TypeError «reading 'success'», también en la exportación sin tocar). Por eso se crea
  con `ractive.set('isEditing', true)`, se le pone `{success: false}` y se vuelve a `false`.
- Al aceptar el diálogo de edición, NetLogo Web pone el tamaño estándar (un monitor de 100 de alto vuelve a 60): hay
  que guardar x, y, width y height antes y restaurarlos.
- `session.getNlogo().result` da el XML de cada control en el orden de `widgets()`, con el formato del `.nlogox`.
  Solo se toman de ahí los nuevos o editados; el resto conserva su texto. El n-ésimo hijo de `<widgets>` es el
  n-ésimo de `widgets()`: así `editor.js` empareja y así sigue valiendo tras quitar uno (se quita de los dos).
- NetLogo Web guarda su propio «trabajo en curso» en `localStorage.netLogoWebWip` (entrada
  `script-element://<fichero>`) al crear o editar controles. Al recargar carga ESA versión (rehecha, otro formato) con
  el aviso «Revert to Original». `nuevos.js` la borra antes de que se lea; manda lo suyo.
- La huella de `editor.js` usa `window.nlwModeloOriginal` (el modelo antes de que `nuevos.js` le meta lo guardado).
- Cambiar el nombre de un control (variable o rótulo) cambia su clave: `nuevos.js` la cambia también en las pestañas,
  los aspectos y las posiciones guardadas.

**Cabecera (`estilo/cabecera.js`)**
- La de NetLogo Web: `.netlogo-header` (con `h2.netlogo-model-title`, y «powered by» y «File/Export» ya ocultos) y,
  debajo, `.netlogo-display-horizontal` con `label.netlogo-speed-slider` (`.netlogo-speed-slider-layout`: rótulo
  «Model Speed», `.model-speed-input` y rótulo «ticks: N»). Las gestiona Ractive: no se mueven.
- `div.nlw-cabecera` va antes de `.netlogo-header` (oculto); la fila de la velocidad sube con `margin-top: -64px` y
  `pointer-events: none` (salvo el deslizador). La etiqueta `.netlogo-speed-slider` ocupaba casi todo el ancho:
  `flex: none; width: auto`. En modo edición deja 34 px debajo para los botones de encima de los marcos.
- Config: `nlwContenedores.config().cabecera = {titulo, subtitulo, logo, velocidad, ticks, fija}` (solo lo que difiere); un
  intervalo de 300 ms vuelve a pintar si cambia (p. ej., «Restablecer disposición») o si NetLogo Web la quita.
- Fija: `position: sticky; top: 8px` en la barra (z-index 40) y en la fila de la velocidad (41); `nlw-pegada` le pone
  sombra. `nlwCabecera.abajo()` da dónde acaba en la ventana: `pegar()` de `contenedores.js` pega las barras fijas
  debajo. Las barras fijas se apilan por capas según su `top` (`30 - 2n` el marco, `+1` sus controles).
- Logotipo: `nlwCabecera.logo(fichero | Blob | dataURL | null)` (un fichero se reduce con un `<canvas>` a 96 × 320 px
  como mucho, PNG o WebP). Para probarlo sin diálogo de ficheros: un Blob de un `<canvas>` (`prueba-estilo-1.js` del
  scratchpad de entonces). Los ficheros se eligen con `nlwEditor.elegirFichero(tipos, hecho)` (un `input type=file` oculto).
- Icono de la pestaña: `icono(logo, corte)` en `pintar()` lo rehace solo si cambian el logotipo o el corte; un
  `<canvas>` de 64 px, como `link#nlw-icono[rel=icon]` (la exportación no trae icono). `cabecera.icono = false` lo
  apaga; `cabecera.iconoCorte` = `entero` | `izquierda` (sin él, `izquierda` si el logotipo mide más de 1,5 veces su
  alto: un apaisado entero queda ilegible en 16 px). La muestra del panel se actualiza al acabar el `<canvas>`
  (`nlwEditor.repintarPanel()` si el corte automático aún no se sabía). Los botones del corte llevan `data-corte`,
  no `data-v`: el `.nlw-seg` del panel cambiaría el aspecto.
- Color de la cabecera (`estilo.cabecera` de editor.js): clases `nlw-cab-acento` / `nlw-cab-oscura` en `<html>`; con
  el acento, la parte llena del deslizador de la velocidad (`.model-speed-slider-interface`, un `.netlogo-slider-bar`)
  se pone en blanco.

**El panel de personalizar (`estilo/editor.js`)**
- Abrir el panel ENCIENDE el modo edición (el interruptor «Edición», en su cabecera, lo apaga): en una prueba, no
  pulsar `[data-accion=editar]` tras abrirlo, que lo apaga.
- Secciones plegables: `plegables()`, al final de `pintarPanel()`, convierte cada `div.nlw-sec` cuyo primer hijo es
  `.nlw-titulo` (también las de `nuevos.js`, `cabecera.js`, `paneles.js`) en `button.nlw-sec-cab[data-sec]` +
  `.nlw-sec-cuerpo`; la clave sale de `SECCIONES` (título → clave). Abiertas: localStorage `nlw-panel`
  `{abiertas: {clave: bool}}`; sin dato, `ABIERTAS_DE_INICIO`. Plegar no vuelve a pintar el panel.
- Iconos: `ICONOS` (controles por su `type` de NetLogo Web, contenedores por su acción, acciones, secciones) y
  `nlwEditor.botonIcono(icono, nombre, {accion…}, clase)`: `data-tip` (la etiqueta `.nlw-tip`, propia, fija y a los
  200 ms: la de `title` tarda y el panel la cortaría) y `span.nlw-sr` (lector de pantalla; `textContent` sigue dando
  el nombre). El manejador de clics del panel sube al `button` más cercano: un clic sintético en el `svg` del icono
  no llevaría `data-accion`.

**Familias de controles (`estilo/familias.css`, detrás de `pro.css`; `FAMILIAS` de editor.js)**
- `estilo.familia` (tarjetas | plano | tactil | clasico | consola) → clase `nlw-fam-<k>` en `<html>` (tarjetas: sin
  clase). Las reglas llevan `html.nlw-fam-<k>` delante para ganar a las de `pro.css` (también con `!important`).
  Clásico y Consola ponen sus `--pro-*` con la clase: los de `:root` que dependen de ellas se resuelven bien porque
  están en el mismo elemento; lo que editor.js pone EN LÍNEA (colores propios, modo oscuro, `--pro-letra`,
  `--pro-acento`) manda. Por eso la consola, con letra «Sistema», cambia `--pro-letra` a la mono en editor.js.
- El tirador del deslizador: NetLogo Web lo coloca con `top` calculado para 10 px (`--circle-size`); una familia con
  otro tamaño de tirador o de pista pone su propio `top` (y `box-sizing: border-box` si tiene borde).
- Highcharts guarda lo que mide cada texto en `chart.renderer.cache` (clave: texto y estilo EN LÍNEA, no la letra del
  CSS): al cambiar de familia o de letra, `redibujarGraficas()` lo vacía (`cache = {}`, `cacheKeys = []`) antes de
  `legend.update({}, false)`. Si no, la leyenda se solapa con la monoespaciada. También al arrancar con una familia
  que no sea tarjetas.
- La muestra de cada familia en el panel es un SVG de 64 × 40 (el acento con `style="fill:var(--pro-acento)"`; en
  un atributo no vale `var()`). Los botones van en un `.nlw-seg[data-clave=familia]` con `data-v`: el manejador
  general del panel hace `cambiar('familia', v)`.

**Temas (`estilo/temas.js`, detrás de `editor.js`)**
- `INCLUIDOS` (nombre, ayuda, estilo) y los propios en localStorage `nlw-temas` (lista de `{nombre, estilo, logo}`;
  `file://` lo comparte entre todas las páginas: es lo que se quiere). Usa de editor.js `nlwEditor.estilo()`
  (lo de ahora, sin lo que vale lo de por defecto), `ponerEstilo(estilo, logo)` (SUSTITUYE el estilo entero; también
  lo usa `cargarEstilo`) y `POR_DEFECTO`. Acciones `tema-*` por el manejador del panel (`nlwTemas.accion`).
- Tema activo: el estilo de ahora y el del tema, sin lo que vale lo de por defecto y con las claves ordenadas, iguales.
- La muestra de cada ficha (SVG 72 × 44) sale de los colores del estilo (o de los del modo y la familia).
- El panel y `.nlw-tip` fijan `--pro-letra` a la del sistema: con la familia Consola, el panel entero iba en mono y
  la rejilla de temas desbordaba.

**Gráficas enriquecidas (`estilo/graficas-mas.js`, detrás de `graficas.js`)**
- Highcharts 10.3.1 de la exportación. NetLogo Web: `penToSeries` = `chart.series[_penNameToSeriesNum[nombre]]`, con el
  número tomado de `chart.series.length` al dar de alta el lápiz: NO añadir series (media, banda y último valor van con
  el renderer en `g.nlw-capa`, rehecha en cada `render`). Modo del lápiz (`seriesTypeOptions`, siempre con
  `boostThreshold`): Line = `scatter` con `lineWidth: 2` (sin etiqueta compartida: se pasa a `line`), Bar = `column`,
  Point = `scatter` con marcador. Puntos: `addPoint([x, y], false)`; reset: `setData([], false)` (dos veces); rango:
  `axis.setExtremes(min, max, false)` (3 argumentos; el zoom de Highcharts llega con 5 y `{trigger: 'zoom'}`);
  `chart.redraw()` una vez por fotograma. El histograma también cambia el modo del lápiz en cada tick.
- `Series.update` y `Axis.update` DESTRUYEN el objeto y lo rehacen (el mismo): `destroy()` borra todas sus propiedades
  propias. Lo de cada serie y cada eje va en un `WeakMap` (`estado`, `ejes`); `chart.nlwG` sí aguanta (`Chart.update`
  no destruye).
- Histograma en vivo: `setData([])` de una serie de barras se guarda en un búfer, los `addPoint` van a él y, en
  `redraw`, `setData(búfer, false, undefined, true)` (updatePoints) y `redraw({duration: 280})`.
- Etiqueta compartida con el modelo en marcha: cada `redraw` deja a Highcharts sin su kd-tree (lo rehace con un
  `setTimeout`) y la etiqueta se iba: se guarda el último `mousemove` y, 40 ms después de cada `render`,
  `pointer.runPointActions(pointer.normalize(ev))`.
- Zoom: el ratón lee `chart.options.chart.zooming.type` en cada arrastre (más `pointer.zoomX/zoomY`). Con zoom
  (`chart.resetZoomButton`), los cambios de rango de NetLogo se guardan y no se aplican; al quitarlo (evento
  `selection` con `resetSelection`), el último de NetLogo.
- «Quitar el zoom»: `.highcharts-reset-zoom` oculto con CSS; `barra(c)` (en cada `render` y tras `selection`) pone un
  icono `.nlw-gb-zoom` en `.nlw-gbar`, en la esquina del control, mientras exista `chart.resetZoomButton`
  (las descargas, `.nlw-gb-desc`, solo al pasar el ratón); el clic hace `chart.zoomOut()`.
- El último valor: `R.text` + `R.rect` medidos con `element.getBBox()`; `R.label` salía más estrecho que su texto.
- Acumulada (`acum`) y diferencias (`dif`), en `DERIVADAS`: cada una, un eje propio
  `c.addAxis({id: 'nlw-acum' | 'nlw-dif', opposite: true, showEmpty: true…})` (un eje no cambia la posición de las
  series; NetLogo Web solo usa `xAxis[0]`/`yAxis[0]`); su rango, con `setExtremes` en cada `redraw`
  (`ponerDerivadas`; el de diferencias, siempre con el 0, marcado con un `plotLine`); las líneas, en la capa con
  `eje2.toPixels` (`derivada(c, k)`; la diferencia del primer punto es `null`; `difMedia` N, numérica como `media`: la media de las
  últimas N diferencias). Sin la opción, `axis.remove(false)`.
- Anotaciones: `notas` (`[{x, t}]`, solo de cada gráfica; «Como las demás gráficas» las conserva) y los lápices `@`:
  `modoDe(s) === 'nota'` (por el nombre) los deja fuera de todo lo de las líneas (capa, último valor, ventana, CSV) y
  `opcSerie` los oculta (`lineWidth: 0`, `showInLegend: false`, `enableMouseTracking: false`), también sin opciones.
  Rótulos arriba del área, en filas para no montarse, con caja del color `--pro-panel`.
- Filas: `chart.inverted` (`c.update({chart: {inverted}})`) y las barras de tipo `bar`; girada, sin capa (la capa
  calcula en x/y sin girar).
- Vistas (tarta, indicador, radar, caja, burbujas; `VISTAS`): otra gráfica en `div.nlw-vista` (`position: absolute;
  inset: 0; z-index: 2`) dentro de `c.renderTo`; la de NetLogo sigue (con `visibility: hidden` en su `container`) y
  en cada `render` llama a `programar(c)` (150 ms, `ch.update(datos, true, true)` si cambia su JSON). `esVista(c)` deja
  la vista fuera de todos los ganchos (update, setExtremes, load, aplicar, barra). Bubble, gauge, boxplot y polar están
  en `estilo/highcharts-more.js` (10.3.1 de `npm pack highcharts@10.3.1`; el CDN daba 403), cargado ANTES de
  `graficas.js` (`herramientas/rehacer.mjs` lo añade); `MAS` mira si están. NetLogo Web apaga los marcadores y pone
  `lineWidth` a todas las series: un `scatter` o `bubble` propio necesita `lineWidth: 0` y `marker: {enabled: true}`.
- Opciones de las vistas y otras (en `g`): `NUM` (> 0: `media`, `ventana`, `difMedia`, `bandaN`, `burbN`), `REAL`
  (cualquier número, también 0: `indMin`, `indMax`) y `TXT` (`''` = lo de siempre: `ejeX`, `ejeY`, `tam` (`'-'`: todas
  iguales), `etiquetas`, `hueco`, `radarMedia`, `cajaAhora`, `bigotes` (`'ric'`: `cajaDe(pares, ric)` lleva los bigotes al último
  valor dentro de 1,5 × RIC y da los de fuera, sin repetir, a una serie `scatter` «atípico»)); `norm`, `valor` y `limpio` las tratan según eso.
  `controlesVista()` solo pinta las del tipo elegido; los lápices (`lapicesDe(w)`), solo en la de una gráfica. Lo que
  cambia en una vista va en `datosVista` (no en `baseVista`): su JSON es la huella que decide el `update`. Un
  `formatter` no entra en el JSON: la tarta lleva al lado `et` para que cambie la huella.
- `select` largos en el panel: `max-width: 62%` (el tipo, con sus textos largos, sacaba una barra horizontal).
- PNG: el SVG clonado con el estilo CALCULADO de cada elemento en línea (el CSS de la página no entra en una imagen),
  sin `.highcharts-tooltip` ni cruz, a un `<canvas>` al doble. CSV sin la serie vacía «placeholder» de NetLogo Web.
- Las de TODAS las gráficas: `estilo.grafs` (objeto; `POR_DEFECTO.grafs = ''`), por `nlwEditor.cambiarEstilo`; van en
  los temas (`normal()` de temas.js ordena también las claves de un objeto) y en el `.json`. Las de una gráfica mandan:
  `opcionesDe(w) = {...grafs, ...graf}`, y `false`, `0` o `'xy'` apagan lo de todas. `poner()` guarda lo elegido aunque
  coincida con lo de todas (si no, se perdía al cambiar de tema); solo no guarda lo de NetLogo si todas lo tienen igual.
  Claves en orden fijo (`ORDEN`). Panel: `nlwGraficas.seccionPagina()` en «Más opciones»; `grafp-*` y `data-grafp`.
- Opciones de cada gráfica en `cfg.controles[clave].graf` (editor.js: `nlwEditor.ajustes(w)` / `ponerAjuste(w, 'graf', g)`);
  `pintarAjustes()` llama a `nlwGraficas.aplicar()`, y también `estiloGraficas.area()` de graficas.js. Panel:
  `nlwGraficas.seccion(w)` en «Solo este control»; acciones `graf-*` y `select`/`input` con `data-graf`.
- Pruebas: `graficas.mjs`, `graficas-demo.mjs`, `notas.mjs`, `vistas.mjs`… de `herramientas/pruebas/` (CDP propio; `Input.dispatchMouseEvent`
  para pasar el ratón, `Browser.setDownloadBehavior` para las descargas).
- En un `.nlogox`, `<` y `>` en el código de un lápiz van en CDATA (`&lt;` da «No closing bracket» en NetLogo Web).

**Estilo avanzado (`estilo/editor.js`, «Más opciones»)**
- Con `contenedores.js`, el aspecto se guarda en `cfg.estilo` (solo lo que difiere de `POR_DEFECTO`): va al
  navegador y a la nota `@interfaz`. Lo que había en `nlw-estilo:<fichero>`.aspecto pasa ahí la primera vez
  (`almacen()`). Sin `contenedores.js`, sigue en `guardado.aspecto`. `contenedores.js` llama a
  `nlwEditor.aplicarAspecto()` al leer su configuración (arranque y «Restablecer disposición»): editor.js arranca
  antes y aún no la tiene (`nlwContenedores.listo()`).
- Colores propios: `--pro-fondo`, `--pro-panel` y `--pro-texto`; los matices (bordes, campos, textos secundarios)
  con `color-mix()` desde ellos. Todas son claves de `OSCURO`, así que se borran antes de cada aplicación.
- Clases en `<html>`: `nlw-botones-relleno`, `nlw-botones-suave`, `nlw-sin-bordes`, `nlw-sin-versales`.
  Líneas o áreas: `estiloGraficas.area(si)` de `graficas.js`.
- `<input type=color>`: en `input` se aplica sin volver a pintar el panel (se cerraría el selector); en `change`, sí.
- Estilo en .json: `{tipo: 'nlw-estilo', v: 1, estilo, logo}`; `nlwEditor.cargarEstilo(texto)` (solo claves de
  `POR_DEFECTO`).
- La clase `nlw-mas` ya era «+ Pestaña» de `contenedores.js`: «Más opciones» es `nlw-masop`.
- Tamaño de letra (`estilo.tamano`, en %): `--pro-escala` (en `:root` de `pro.css`) multiplica con
  `calc(Npx * var(--pro-escala, 1))` todos los tamaños de `pro.css` y los del CONTENIDO en `cabecera.js`,
  `contenedores.js` (pestañas, cabeceras) y `aspectos.js`; no los del panel ni los de las herramientas del modo
  edición. Highcharts mide sus textos al colocarlos: tras cambiarlo, `ponerEscala()` marca leyenda, caja y ejes como
  sucios y hace `redraw`. Un tamaño nuevo en esos ficheros debe llevar también el `calc()`.
- Densidad (`estilo.densidad`: compacta 0,75 / normal 1 / amplia 1,25): `--pro-densidad` multiplica
  `--widget-padding-x/y` (en `:root` de `pro.css`: NetLogo Web las usa en deslizador, interruptor, monitor, selector y
  entrada), los rellenos de `pro.css` (selector, entrada, monitor, salida, nota) y de las capas de `aspectos.js`, y el
  alto, el relleno y el logotipo de la cabecera (el `margin-top` negativo de la fila de la velocidad, con el mismo
  `calc()`). Las gráficas: `chart.update({chart: {spacing}})` desde el `spacing` del tema (y las que se creen
  después, en su `load`). NO las cabeceras de los marcos: `contenedores.js` usa `BARRA`/`CAB` para colocar los
  controles de columnas y barras, y cambiarían posiciones reales.

**Ajustes de cada control (`estilo/editor.js`, «Control elegido» → «Solo este control»)**
- `cfg.controles = {clave: {acento, fondo, letra, marco: false, visible: false}}` (sin `contenedores.js`,
  `guardado.controles`); `nuevos.js` los renombra con el control. `pintarAjustes()` (desde `aplicarAspecto` y al
  cambiar la letra de la página) escribe `style#nlw-ajustes`, con reglas para `#<id nativo>, #nlw-aspecto-<id>`.
- Las variables de `:root` que dependen de otras (`--color-widget-button: var(--pro-acento)`) se RESUELVEN en `:root`:
  cambiar `--pro-acento` en un control no las cambia. Hay que volver a declararlas en el control (acento: las
  `--color-widget-*` del acento; fondo: `--pro-panel` y sus matices con `color-mix`, y las `--color-widget-*`).
  `--pro-escala` sí funciona por control: el `calc()` está en la propiedad, no en una variable de `:root`.
- Fondo oscuro (luminancia < 0,22): `--pro-texto` claro. Un botón de una vez con acento, en «Contorno», lleva el
  acento en el texto y el borde (si no, no se notaría).
- Highcharts: con otra letra, `legend.update({}, false)` antes de `redraw` para que vuelva a medir los rótulos (con
  `isDirtyLegend` solo, quedaban pegados). Vale también para el tamaño de letra de la página.
- Salida con Markdown (`md: true`, solo `type === 'output'`): NetLogo Web trae el intérprete de sus notas,
  `window.markdown.toHTML` (markdown-js) + `window.html_sanitize`; se usan igual (enlaces solo `http(s)`).
  `pre.netlogo-output-area` con `visibility: hidden` (hoja de ajustes) y `div.nlw-md` (`position: absolute; inset: 0`)
  dentro del control; `revisarMd()` cada 200 ms vuelve a pintar si cambió `pre.textContent` (sigue el final si
  estaba abajo) y vuelve a meter el `div` si NetLogo Web pinta otra vez el control. Aquí las citas `>` SÍ salen
  (el texto no pasa por el escape de las notas).
- Ejecutar código de NetLogo desde una prueba: `session.run('observer', 'output-print "…"')`.
- Salida como tabla (ajuste `tabla`, también con `md`): `modoSalida(a)` ('t', 'm', 'tm') decide; `bloques(texto)`
  parte el texto en `{texto}` y `{cab, filas}` (líneas `|…|`; la primera, títulos; `|---|` y una igual a los títulos
  se saltan). `anadirFilas()` añade al `tbody` si lo nuevo son solo filas al final de la última tabla, sin ordenar
  (si no, `pintarSalida()` rehace). Orden en `o.orden {b, col, dir}`. `MAX_FILAS` 1000 a la vista; el CSV
  (`csvTabla`, con BOM), todas. Clase `nlw-md-t`: sin relleno arriba, para que el título fijo (`sticky`) no deje un
  hueco. Botón `.nlw-tbar` en el control (al pasar el ratón). Modelo `tabla.nlogox`; prueba `pruebas/tabla.mjs`.
- Tabla de agentes (ajuste `agentes = {de, cols, dec, orden}` de una NOTA o de la salida; manda sobre `tabla`/`md`;
  `orden`, sin sitio en el panel: el título de una columna, con `-` delante de mayor a menor, el orden de partida):
  `modoDe(w, a)` da 'a'; `compilarAgentes(o)` compila una vez `map [ nlw-agente -> [ (list (e1) (e2) …) ] of
  nlw-agente ] sort (de)` (sort: filas en orden fijo) y, si falla, dice qué: primero `[ 0 ] of (de)` (¿son agentes?),
  luego cada columna. `pintarAgentes(o)` cada 500 ms si el control se ve (`offsetParent`), solo repinta si cambia
  la huella de los datos; usa `tablaHTML` (bloque 1; el 0 es «N agentes»). Una nota es un `<pre>` con su texto
  directo: se pone `color: transparent` y el `div.nlw-md` dentro. Columna `color`/`pcolor` → muestra (`rgbDe` con
  `colorToRGB`). Prueba: secciones 8 y 9 de `pruebas/tabla.mjs` (la 9: la misma semilla, paso a paso con la tabla
  calculándose, da lo mismo que sin ella). La salida de una prueba no debe llevar `"error":` (todas.mjs lo toma por fallo).
- Señalar el agente de una fila: la lista lleva delante `self` (`(list self (e1) …)`); el agente va en `fila.ag` (no
  en los textos ni en el CSV) y `tablaHTML` guarda en `o.agVer` las filas que se ven (`tr[data-r]`). `senalar({o, ag})`
  / `senalar(null)`; `moverFoco()` (un `requestAnimationFrame` mientras haya foco) coloca `div.nlw-foco` dentro de
  `.netlogo-view-container` con `xcor/ycor` (tortuga, `getVariable('size')`) o `pxcor/pycor` (parcela,
  `nlw-foco-p`) y `world.topology`; lo quita si `ag.isDead()`, con Esc o si cambia `agClave`. La huella de la tabla
  lleva la fila marcada. Prueba: sección 10 de `pruebas/tabla.mjs`.
- Columnas en el panel: `compilarAgentes` compila aparte `[ 0 ] of (de)` (`o.agErrDe`) y cada columna (`c.err`, con
  `c.n`, su línea); la tabla va con `o.agBuenas`. Si falla AL CALCULARSE, `porColumnas(o)` evalúa `sort (de)` y cada
  columna por separado (`c.errRun`; sus celdas, «—»). `avisosAg(o)` → banda `.nlw-ag-avisos` sobre la tabla. El panel
  no se repinta al escribir: `input` (400 ms) y `change` → `aplicarAg(k, v)` → `ponerAjuste` + `refrescarAg()`, que
  pone los errores, el fondo del textarea (`.nlw-ag-fondo`, mismas líneas en transparente; `.mal` las que fallan;
  partido igual que el textarea: `pre-wrap` y el ancho de su `clientWidth`; el textarea crece con `field-sizing:
  content` y, sin él, con tantas filas como líneas) y las variables. Variables: `tipoAg(o, de)` evalúa una vez por texto
  `is-turtle-set?`/`is-patch-set?`/`is-link-set?` y `remove-duplicates [ (word breed) ] of (de)` (sin agentes: la
  primera palabra); `world.breedManager.breeds()` da cada raza (`name` en mayúsculas, `varNames`: las propias; las de
  `turtles-own` en TURTLES); `session.compiler.listPatchVars()` (las de NetLogo, luego `patches-own`). Botones
  `data-accion="ag-var"` (añade o quita la línea; manda la expresión, no el título) y `ag-todas`. Prueba: sección 11.
- Formato por columna: `columnaDe()` toma lo que va tras la ÚLTIMA `|` si no lleva comillas, corchetes ni paréntesis
  (así `(word "a | b")` no es formato): `c.fmt = {barra, calor, pct, dec}`; un elemento desconocido va en `c.errFmt`
  (error de su línea). `%` y `dec` se aplican al texto (el CSV y el orden van con el número ya por 100); barra y
  calor, al pintar: `rangos(tb)` (mín. y máx. de TODAS las filas; la barra, desde 0 si no hay negativos; valores
  iguales: calor mínimo) y `filaHTML(…, fmt)`: `span.nlw-ag-barra` (absoluta, `calc((100% - 6px) * p)`, sin barra
  para p = 0) con el texto en `span.nlw-ag-v` (relativo, si no la barra lo tapa) y el calor en `style` (4–44 % del
  acento). Prueba: sección 12.
- Python: un heredoc de Bash pasado por la entrada estándar estropea los caracteres no ASCII (la «í» de «energía»
  no coincide): escribir el script en un fichero con la herramienta de ficheros.
- Edit sobre un fichero CRLF mete las líneas nuevas en LF (y `sed -i` de Bash lo pasa entero a LF): editar con
  Python leyendo en binario, trabajar en LF y volver a escribir en CRLF. Comprobar con `git diff --stat`.
- Evaluar un reporter desde la página:
  `session.compiler.compileReporter(expr)` → `{success, result}`; `result` es una EXPRESIÓN (`return ( … );`) y va
  envuelta en `ProcedurePrims.rng.withAux(function () { … })` como los monitores, o `of`/`ask` gastan números al azar
  del modelo y cambian sus resultados. Ver «Pendiente» del README (tiempos medidos).
- El rótulo del monitor trae `height: 12px` de la exportación: con más letra se cortaba. `pro.css` le pone
  `height: auto`.

**Paneles de abajo como cajones (`estilo/paneles.js`, va el último)**
- Son `label.netlogo-tab` con casilla `#console-toggle`, `#code-tab-toggle`, `#info-toggle`; marcada, Ractive crea
  `div.netlogo-tab-content` (`.netlogo-command-center`, `.netlogo-code-container`, `.netlogo-info`). No se mueven: se
  marcan las casillas y el contenido va con `position: fixed` (z 61) sobre un marco propio `div.nlw-cajon` (z 60).
  CodeMirror 5 necesita `refresh()` al mostrarse.
- Clases en `<html>`: `nlw-cajon-<k>`, `nlw-cajon-abierto`, `nlw-cajon-fijo`, `nlw-info-editando`. Fijado: un hueco
  `.nlw-cajon-hueco` y `window.nlwReserva` (contenedores.js lo resta del ancho de la ventana al apilar columnas).
- Botones en la cabecera: `nlwCabecera.extra(f)` (se llama tras cada `pintar()` de cabecera.js); el sitio que ocupan,
  `--nlw-cab-reserva` (relleno derecho de la fila de la velocidad).
- Error al compilar: NetLogo Web solo muestra `.alert-dialog .alert-text` («(Line N) …»); `mirarErrores()` (400 ms)
  abre el código en esa línea con `nlw-linea-error`.
- Info: `ractive.get('info')` es el Markdown; el editor propio de NetLogo Web solo sale con `isEditing`. Aquí, un
  CodeMirror (modo markdown) en `div.nlw-info-editor` y `ractive.set('info', …)` repinta la vista. Se guarda con
  `nlwNuevos.info(texto)` (nuevos.js: `<info>` del texto del modelo, CDATA o escapado, y `info` en `nlw-nuevos:`).
- Markdown de la Información (markdown-js, probado): SÍ `#`, `**negrita**`, `_cursiva_`, `` `código` ``, enlaces,
  imágenes `![](https://…)`, listas, `>` citas (aquí sí), `---`, bloque de código SANGRADO 4 espacios. NO ```` ``` ````
  (sale como código en la línea), tablas, `~~tachado~~`, `***las dos***` (roto; `**_así_**` sí). Una lista o cita
  necesita línea en blanco delante y DETRÁS (si no, el párrafo siguiente se une al último punto); `---` tras un
  párrafo lo hace título. La barra (`BARRA_MD`) escribe en consecuencia. CodeMirror 5.62 de NetLogo Web solo tiene el
  modo `netlogo`: el editor usa un modo propio `nlw-markdown` (clases `cm-nlwmd-*`), y `getTokenTypeAt` marca los
  botones. Los botones de la barra hacen `preventDefault` en `mousedown` para no quitar el foco al editor.
- Imágenes en la Información: `html_sanitize` de NetLogo Web QUITA los `src` `data:` (también con un permiso propio).
  Se guardan como referencia (`![alt][img-N]` + `[img-N]: data:image/…;base64,…` al final; markdown-js entiende las
  referencias) y `ponerImagenes()` pone el `src` a cada `<img>` vacío en el orden del texto, comprobando el `alt`
  (lo llama el MutationObserver de `.netlogo-tab-area`). Solo `data:image/(png|jpeg|webp|gif);base64`. En el editor,
  `markText` con `replacedWith` (pastilla) y `atomic`. Se quitan las no usadas al TERMINAR de editar (no antes: así
  se puede deshacer). `nlwNuevos.info()` devuelve `false` si `localStorage` no tiene sitio.
- Probar ficheros sin diálogo: sustituir `nlwEditor.elegirFichero` por `(t, hecho) => hecho(fichero)`; pegar o
  arrastrar: `ClipboardEvent('paste', {clipboardData})` en `cm.getInputField()` y `DragEvent('drop', {dataTransfer})`
  en `.CodeMirror-lines`, con un `DataTransfer` al que se añade un `File` de un `<canvas>`.
- Bash no admite un heredoc con comillas invertidas dentro de un `python - <<'EOF'` largo («unexpected EOF»): escribir
  el script a un fichero con la herramienta de ficheros.
- Por modelo: `cfg.cajones = {ocultos: [...], inicio}`. Por quien mira: localStorage `nlw-cajones` `{ancho, fijo}`.
- Para no repintar si no cambia, comparar con el ÚLTIMO HTML puesto, nunca con `innerHTML`: el navegador lo reescribe
  (`<path …/>` → `<path …></path>`) y no coincide nunca. Los botones se rehacían cada 500 ms y se perdían clics.
  Para probar clics de verdad: `Input.dispatchMouseEvent` de CDP con pausa entre pulsar y soltar (`herramientas/raton.mjs`); `.click()` no lo detecta.
- La página está en modo QUIRKS: lo que se desplaza es `body` (`document.scrollingElement`), no `html`.

**Página para abrir modelos (`estilo/abrir.js`, el PRIMERO de los `--pre`, luego `publicado.js` y `nuevos.js`; `estilizados/abrir.html` con
`modelos/vacio.nlogox`)**
- El fichero abierto va a `sessionStorage` `nlw-abrir` (`{id, nombre, texto, hash, nuevo, convertir}`) y la página se
  recarga; `abrir.js` lo pone en `#nlogo-code` (y `data-filename`) antes del cargador. Clases en `<html>`:
  `nlw-sin-modelo` (portada), `nlw-convirtiendo`, `nlw-con-modelo`.
- `window.nlwClaveModelo = 'abrir:<id>'`: `editor.js`, `contenedores.js` y `nuevos.js` la usan en vez del nombre del
  fichero para sus claves de localStorage. Abrir otro fichero borra las claves de la sesión anterior (las que acaban
  en `:abrir:<id>` o lo llevan seguido de `:`); registro con fechas en `nlw-abrir-sesiones` (14 días).
- Un `.nlogo` se carga, se toma `session.getNlogo().result` y se recarga como `.nlogox`. Durante esa carga,
  `nuevos.js` no arranca (clase `nlw-convirtiendo`).
- Cambios sin guardar: resumen FNV-1a de `nlwEditor.nlogox()` frente al último abierto o guardado (cada 2 s y antes
  de abrir otro). Guardar: `showSaveFilePicker`; sin él, un diálogo propio con el nombre y una descarga. Diálogos y
  avisos propios: `window.confirm` pararía Chrome sin ventana. `editor.js` (`descargarNlogox`) pasa a
  `nlwAbrir.guardarComo()` si `nlwAbrir.activo()`.
- Botones en la cabecera: grupo `.nlw-cab-archivo.nlw-cab-grupo` delante de `.nlw-cab-cajones` (paneles.js).
  `nlwCabecera.reservar()` (→ `ajustar()`, también al final de `pintar()`) mide los `.nlw-cab-grupo`: pone
  `--nlw-cab-reserva` y `--nlw-cab-min` (ancho mínimo de la barra y de la fila de la velocidad: con un modelo
  estrecho, la velocidad tapaba el título).
- Al abrir, CRLF → LF (como hace el navegador al leer la página): con un `\r` en una cadena de varias líneas del
  modelo, el JavaScript que compila NetLogo Web falla («SyntaxError: Invalid or unexpected token» y la rueda de carga
  no se va). Los `.nlogox` de `modelos/` son CRLF.
- Publicar (`estilo/publicado.js`, decidido con el autor el 04-12-2026: la exportada NO se personaliza; el código, de
  solo lectura): `abrir.js` guarda al arrancar (antes de que nada cambie) la etiqueta `<html>`, el `<head>` y los
  nodos de `<body>` hasta él (`FUENTE`); al exportar añade el modelo de ahora, `window.nlwPublicado = {codigo, consola,
  info, incrustada}` + el texto de `script[data-estilo="publicado.js"]` y, de lo que va detrás, los `<script>` (sin
  `abrir.js`, `nuevos.js`, `publicado.js`) y los `<style data-estilo>`. Las opciones, en `cfg.publicar` de
  contenedores.js (va en la nota). Con `nlwPublicado`: `editor.js` no pone botón ni panel; `paneles.js` oculta los
  cajones según las opciones (`ocultoAlPublicar`); `publicado.js` usa la clave `publicado:<fichero>` y la BORRA al
  cargar (también el `netLogoWebWip` de ese fichero), pone `readOnly` al CodeMirror del código y oculta
  `.netlogo-recompilation-button` y `.netlogo-autocomplete-*`. NetLogo Web tiene su propio `isReadOnly` (oculta
  también la consola): no se usa. Incrustada y dentro de un `iframe`: `window.nlwSinFijar = true` (cabecera.js `fija()` y contenedores.js `fija(c)`
  no fijan nada; pedido por el autor). Incrustada (05-12-2026, para el libro): `.netlogo-model` con 6/4 px de relleno
  y sin `min-width`; la cabecera y la fila de la velocidad, con `min-width` a lo sumo `100vw - 8px` (su
  `--nlw-cab-min` ensanchaba la página); a ≤ 620 px, la velocidad sin rótulo y de 64 px (la barra trae `min-width:
  200px` de NetLogo Web: por eso el `width: 120px` de cabecera.js no hacía nada); `.netlogo-widget-container` con
  `zoom` (≥ 0,5) si no cabe (`ajustarAncho()`); a ≤ 440 px, sin la velocidad; el alto suma la barra horizontal si la hay. `publicar.alAbrir`:
  órdenes con `session.run('observer', …)` cuando hay `session.run`, `world` y `.netlogo-widget`. `parent.postMessage({nlw: 'alto', alto, fichero}, '*')` con el fondo
  de `.netlogo-model-container`. Prueba: `nlwAbrir.pagina()` da el HTML (`herramientas/pruebas/publicar.mjs`).
- Probarlo: `nlwAbrir.abrirFichero(new File([texto], 'x.nlogox'))` y esperar a la recarga (CDP propio:
  `herramientas/pruebas/abrir.mjs`; `capturar.mjs` no sigue recargas que haga la página). Descargas con
  `Browser.setDownloadBehavior`.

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

**La guía (`guia/guia.md.html`, Markdeep)**
- Cabeceras con `#`/`##`: `(#)` son las SIN número de Markdeep y no entran en la tabla de contenidos ni en las
  referencias. Una referencia a una sección: `sección [Nombre exacto]` (palabra clave en español con `lang="es"`;
  sale «sección 3.2»). Dos secciones con el mismo nombre se confunden.
- `<iframe>` o `<script>` en el texto o en un bloque de código: escribir `&lt;`; si no, el navegador los interpreta
  antes que Markdeep (y la página sale en crudo).
- Dos imágenes en la misma línea se descolocan: las parejas se juntan en una imagen (`guia/img/j-*.png`, `herramientas/guia-juntar.py`, 700 px
  de alto y 24 de separación). `guia-capturas.mjs` rehace las demás; las `j-` y las `x-` (copias de `capturas/`) no.
- La guía no debe enlazar nada fuera de su carpeta (`../`): `herramientas/paquete.mjs` se niega a empaquetarla.

## El paquete (`herramientas/paquete.mjs`, 04-12-2026)

- `node herramientas/paquete.mjs [versión]` → `dist/NetLogoWeb-Estilos-<v>/` (abrir.html, guia/, ejemplos/ con
  fuego, fuego-barras, fuego-aspectos, graficas y tabla, LEEME.txt con BOM y CRLF) y su `.zip`. `dist/` no va en git.
- Probarlo descomprimido: `pruebas/abrir.mjs <abrir.html> <carpeta> <ejemplo>` (la carpeta debe existir) y
  `guia-revisar.mjs <carpeta> 1100 1400 <guia.md.html>`.
- Licencia (decidida con el autor el 04-12-2026): GPL-3.0-or-later (`LICENSE`, texto oficial) y `AVISOS.md` con los
  componentes de terceros. Highcharts NO es libre (gratis solo sin fines comerciales). Un componente nuevo → a AVISOS.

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
- contenedores (pedidos por el autor el 04-12-2026): hechos ese día las pestañas, los desplegables, las columnas
  (apiladas en ventana estrecha) y las barras (modelos `fuego-pestanas`, `fuego-desplegables`, `fuego-columnas` y
  `fuego-barras` y `fuego-barras-derecha`);
- hecho el 04-12-2026: fuego, vida, `fuego-completo` (todos los controles) y el tema profesional (`pro.css`);
- hecho el 04-12-2026: aspectos alternativos (`aspectos.js`, modelo `fuego-aspectos`). Siguiente, acordado con el
  autor: crear controles nativos NUEVOS desde la página;
- hecho el 04-12-2026: controles nuevos (`nuevos.js`): crear, editar y quitar con los diálogos de NetLogo Web, y
  guardarlos y exportarlos al `.nlogox` junto con el código;
- hecho el 04-12-2026: la cabecera del tema profesional (`cabecera.js`), editable, fija y con logotipo; el estilo
  avanzado del editor («Más opciones»), que va en el `.nlogox`;
- hecho el 04-12-2026: ajustes por control en el editor, salida con Markdown, los paneles de abajo como cajones
  (`paneles.js`, opción «encima con chincheta» elegida por el autor) y la Información editable con barra de
  Markdown e imágenes propias. Comprobado por el autor (05-12-2026): NetLogo de escritorio abre todos los de `modelos/` (8 con `@interfaz`). `modelos/fuego-escritorio.nlogox` (lo rehace `herramientas/escritorio.mjs`) también se abre y sus controles creados desde la página funcionan, pero la imagen `data:` de la Información sale ROTA en NetLogo de escritorio (lo dice la guía). Falta: el editor con el tema del códice;
- hecho el 04-12-2026: el panel de personalizar por secciones plegables y con iconos (nombre al pasar el ratón);
- hecho el 04-12-2026: las familias de controles (`familias.css`), los temas (`temas.js`) y las gráficas
  enriquecidas (`graficas-mas.js`, modelo `graficas`: apiladas, cruz, último valor, media móvil, banda, ventana, escala
  log, zoom, histograma en vivo, PNG/CSV, acumulada, diferencias, anotaciones del panel o de lápices `@`, filas y vistas de tarta, indicador, radar, cajas y
  burbujas), personalizables por
  gráfica y para todas (en el estilo: van en los temas);
- hecho el 04-12-2026: la página para abrir y guardar modelos (`abrir.js`, `abrir.html`) y «Publicar» (`publicado.js`);
- hecho el 04-12-2026: la guía de uso en Markdeep (`guia/guia.md.html`) y el mundo oculto o sin dibujar (pedido por
  el autor);
- en marcha (05-12-2026, decidido con el autor): la opción 1 de `notas/para-el-libro.md`, un enlace bajo la interfaz
  viva de `fuego` a su página publicada con el tema Códice (blanco, Palatino, títulos en Playfair Display de Google
  Fonts, `#1d3a5f`, «para siempre» parado `#c4d5f2` y en marcha `#23395d` (claves `parado` y `activo` del estilo), paleta NetLogo; el aspecto de antes es ahora el tema «Papel»). Modelo `modelos/libro-fuego.nlogox`
  (`python herramientas/libro-fuego.py`: el del libro, que el autor ya cambió a `if … [ stop ]` con botón «para
  siempre» y sin vuelta en los bordes, con la Información en español), página con
  `herramientas/publicar.mjs` (ver README). Después (05-12-2026), el autor decidió INCRUSTAR todos los modelos del
  libro (iframe en el sitio de la interfaz viva, cargado al pulsar sobre un cartel; mecanismo `md/incrustados.js` del
  sistema): `python herramientas/libro.py [nombres] --publicar` hace los ocho (página incrustada y cartel). La sesión
  del libro los copia; desde aquí solo se leen sus modelos.
