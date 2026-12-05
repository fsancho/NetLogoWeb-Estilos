# NetLogo Web con otro estilo (prueba)

Proyecto independiente, todavía FUERA del libro *NetLogo. Una herramienta de modelado*: hasta dónde se puede cambiar el
aspecto de un modelo exportado con NetLogo 7 (File → Save As NetLogo Web…) sin tocar NetLogo Web.

Una exportación es UN fichero HTML (~7,4 MB) con todo dentro: el motor (Tortoise), la interfaz (Ractive), las gráficas
(Highcharts), 15 hojas de estilo y el modelo en crudo, `<script type="text/nlogo" id="nlogo-code">`, que se compila
en el navegador al abrir la página.

## Carpetas

- `guia/`: la GUÍA DE USO, `guia/guia.md.html` (Markdeep; se abre con doble clic, con `markdeep.min.js` 1.20 local y el
  CDN como alternativa). Para quien personaliza y publica modelos sin programar: recorrido completo, referencia del panel,
  gráficas, la nota `@interfaz`, dónde se guarda cada cosa, atajos, límites y un apartado para quien prepara páginas.
  Sus imágenes, en `guia/img/`: `node herramientas/guia-capturas.mjs [nombres]` las rehace (r01… el recorrido, c-… los
  contenedores, a-… los aspectos, p-… del panel; j-… son parejas juntadas con `python herramientas/guia-juntar.py`; x-…,
  copias de `capturas/`, para que la guía no enlace nada fuera de su carpeta); `node
  herramientas/guia-revisar.mjs <carpeta> [ancho alto] [guía]` espera a Markdeep, dice qué imágenes no cargan, qué enlaces
  internos no llevan a nada y qué «sección [Nombre]» no se resolvió, y la captura en trozos para MIRARLA.
- `dist/` (no va en git): el PAQUETE para quien solo quiere usarlo, de `node herramientas/paquete.mjs [versión]` (por
  defecto v0.1): `dist/NetLogoWeb-Estilos-<v>/` con `abrir.html` (generado de nuevo, sin fuentes, 6,1 MB), la guía
  (solo las imágenes que usa, 6,4 MB), `ejemplos/` (fuego, fuego-barras, fuego-aspectos, graficas y tabla) y `LEEME.txt`; y al
  lado el `.zip` (7,5 MB, con el `tar` de Windows). Para repartirlo: una «Release» de GitHub con el `.zip`.
- `modelos/`: los modelos. `rumor.nlogox` es el del capítulo «Conjuntos de agentes» (código del libro y su interfaz:
  deslizador, dos botones, dos monitores y la gráfica); `rumor-solo-grafica.nlogox`, el que se exportó.
  `fuego.nlogox` y `vida.nlogox`, los del mismo capítulo (código del libro; en fuego, `propaga` va como botón «para
  siempre», un paso por tick, para ver avanzar el fuego, y se añade la gráfica que pide la actividad).
  `fuego-completo.nlogox`: fuego con UN CONTROL DE CADA TIPO (deslizadores, interruptor, selector, entrada, nota,
  botones de una vez y «para siempre», monitores, gráfica con tres lápices y leyenda, salida) y brasas que se apagan
  poco a poco (matices de rojo): el banco de pruebas de los estilos.
  `fuego-pestanas.nlogox`: el mismo con los controles repartidos en tres pestañas (Simulación, Parámetros,
  Gráficas), definidas en su nota `@interfaz`, y una nota con Markdown.
  `fuego-aspectos.nlogox`: las mismas pestañas con ASPECTOS ALTERNATIVOS (rueda, pasos, segmentado, indicador,
  mini-gráfica, botones con icono), también en su nota `@interfaz`.
  `fuego-desplegables.nlogox`: el fuego completo con una columna de tres DESPLEGABLES (Simulación, Parámetros
  —empieza plegado— y Evolución).
  `fuego-columnas.nlogox`: el fuego completo con un marco de tres COLUMNAS (Control, Parámetros, Resultados); la
  gráfica, suelta debajo.
  `fuego-barras.nlogox`: el fuego completo con una BARRA DE HERRAMIENTAS (botones y monitores) y una BARRA LATERAL
  (parámetros), las dos fijas. `fuego-barras-derecha.nlogox`: lo mismo con la barra lateral a la derecha, que se
  pliega hacia su borde derecho.
  `vacio.nlogox`: un modelo sin nada (solo el mundo), el de la página para abrir modelos (`abrir.html`).
  `fuego-escritorio.nlogox`: para probar en NetLogo 7 DE ESCRITORIO lo que los demás no tienen: dos controles creados
  desde la página (deslizador `viento` y botón `chispas`, con el formato de NetLogo Web) y una imagen propia en la
  Información. Lo hace `node herramientas/escritorio.mjs [abrir.html] [modelo] [salida] [capturas]` como un usuario
  (abre `fuego.nlogox` en `abrir.html`, usa los diálogos y la barra de la Información, guarda y lo vuelve a abrir).
  `tabla.nlogox`: ovejas que comen hierba, con la SALIDA COMO TABLA (en su nota `@interfaz`): el selector «vista»
  elige entre una foto de las 20 ovejas con más energía y un registro por tick (`estilizados/tabla.html`, como
  `graficas.html`; prueba `herramientas/pruebas/tabla.mjs`).
  `libro-<n>.nlogox` (fuego, rumor, vida, fuerte; automata, axelrod, mayoria, bml): los modelos del libro que van
  INCRUSTADOS en él (decidido por el autor el 05-12-2026), copias de los suyos (`Temas/Conjuntos_de_Agentes/modelos/`
  y `Temas/Proyectos/modelos/`) con la Información en español. Los rehace `python herramientas/libro.py [nombres]
  [--publicar]`, que tiene en `MODELOS` el título, la orden al abrir, la Información, los componentes (`interfaz`:
  gráficas de rumor y bml, «pasos» en el autómata, tabla de agentes en fuerte, en una nota añadida a la copia) y, en
  los de Proyectos, el código oculto. `--publicar`: `publicados/libro-<n>-incrustada.html` y `libro-<n>-cartel.png`
  (la imagen que el libro muestra antes de cargar el modelo).
- `publicados/` (no va en git): páginas publicadas con `herramientas/publicar.mjs`.
- `exportados/`: las exportaciones tal cual salen de NetLogo. NO se tocan.
- `estilo/`: lo propio.
  - `codice.css`: el aspecto del códice (papel, azul del códice, Palatino, versalitas).
  - `temas.js` (va detrás de `editor.js`): TEMAS, en la sección «Temas» del panel. Un tema es todo lo de «Aspecto»
    (familia, modo, acento, esquinas, letra, tamaño, densidad, sombras, colores propios, cabecera, botones, gráficas,
    bordes, versales, paleta del mundo, opciones de todas las gráficas) y, si se quiere, el logotipo; nada de la disposición ni de los ajustes de cada
    control. Incluidos: Profesional, Oscuro, Minimal, Aula, Pizarra, Códice (el del libro: blanco, Palatino, títulos en
    Playfair Display, `#1d3a5f` y la paleta de NetLogo), Papel, Alto contraste, NetLogo y Consola. Los
    propios («Guardar como tema…») van en el navegador (`nlw-temas`) y sirven para todos los modelos; cada uno se
    exporta a un `.json` y se importa (el formato de «Descargar el estilo», con `nombre`: un estilo descargado también
    se importa como tema). Un clic aplica el tema al modelo (sustituye su aspecto; «Deshacer» vuelve al de antes) y la
    ficha del tema que coincide con el aspecto de ahora sale marcada.
  - `familias.css` (va detrás de `pro.css`, en las páginas con `editor.js`): FAMILIAS DE CONTROLES, que cambian de
    una vez forma y relleno de todos los controles: Tarjetas (la de `pro.css`), Plano (sin tarjetas, líneas finas),
    Táctil (grandes y redondeados), Clásico (como NetLogo de escritorio: botones lila, deslizadores verdes, monitores
    beis) y Consola (oscuro, monoespaciada, bordes de 1 px). Se eligen en «Aspecto» → «Controles» (con una muestra de
    cada una) y van en el estilo (`familia`), así que viajan con el `.nlogox` y con el estilo en `.json`. Clásico y
    Consola traen sus colores; si se eligen colores propios o el modo oscuro, mandan esos. Una familia nueva es un
    bloque de CSS con su clase (`html.nlw-fam-<nombre>`) y una entrada en `FAMILIAS` de `editor.js` (nombre, ayuda y
    una muestra en SVG de 64 × 40).
  - `pro.css` + `tema-pro.js`: aspecto de herramienta profesional (paneles blancos sobre gris claro, letra de interfaz,
    cifras tabulares, un acento azul, interruptor en píldora; el mundo como visor oscuro y la salida como consola).
    `tema-pro.js` pone la paleta del mundo y las opciones de la gráfica, y va ANTES de `graficas.js` y `mundo.js`.
  - `editor.js`: personalizar la página desde ella misma, con un botón «Personalizar» (abrir el panel pone la página
    en MODO EDICIÓN —interruptor «Edición» en la cabecera del panel para apagarlo sin cerrar—; cerrarlo, la deja
    normal). El panel va por SECCIONES PLEGABLES (Disposición, Contenedores, Control elegido, Añadir un control,
    Cabecera, Paneles de NetLogo, Aspecto, Mundo: también las de los otros scripts), con icono y flecha; cuáles están
    abiertas lo recuerda el navegador (`nlw-panel`), y «Control elegido» se abre al elegir un control. Las acciones
    van con ICONOS (añadir cada tipo de control y de contenedor, descargar el `.nlogox`, restablecer, editar y quitar
    un control, descargar y cargar el estilo) y su nombre sale al pasar el ratón; las ayudas largas, en «Cómo se
    usa». Con todo eso: mover y redimensionar los
    controles (rejilla de 10 px, flechas para el ajuste fino; mientras se edita, los controles no se disparan),
    modo claro/oscuro, color de acento, esquinas, letra, TAMAÑO DE LETRA (del 85 al 125 %; doble clic: 100 %),
    DENSIDAD (compacta, normal o amplia: el relleno de dentro de los controles, el alto de la cabecera y el margen de
    las gráficas; no el tamaño ni el sitio de los controles, ni las cabeceras de los marcos), sombras
    y paleta del mundo (actual, códice, NetLogo). En
    «Más opciones»: colores propios de fondo, paneles y texto (los matices salen de ellos), color de la cabecera
    (panel, acento u oscura), botones (contorno, relleno o suaves), gráficas con líneas o con áreas, bordes y rótulos
    en versales; y «Descargar el estilo (.json)» / «Cargar un estilo…», para dar a otro modelo el mismo aspecto (el
    .json lleva también el logotipo). AJUSTES DE CADA CONTROL: en modo edición, al elegir un control, «Solo este
    control»: su acento, su fondo (con fondo oscuro, el texto se aclara solo), su tamaño de letra (80-160 %, sobre el
    de la página), sin marco (sin fondo, borde ni sombra) y visible u oculto (oculto no se ve fuera del modo edición;
    en él, atenuado; su sitio queda libre). Al mundo, solo «Visible». Una SALIDA puede ser, además, «Markdown»: lo
    que escribe el modelo (`output-print`, `output-type`) se ve interpretado (# títulos, **negrita**, *cursiva*,
    listas, `código`, > citas, enlaces), como una nota con `markdown="true"` pero cambiando con la simulación; con
    `clear-output` se vacía. Un párrafo nuevo necesita una línea en blanco (`output-print ""`). Y «Tabla» (ajuste
    `tabla`, también junto con «Markdown»): las líneas que empiezan por `|` (`output-print "| a | b |"`) se ven como
    una tabla (títulos fijos, columnas de números a la derecha); un clic en un título ordena, un botón la descarga en
    CSV; se ven las últimas 1000 filas. Una foto (con `clear-output` en cada tick) o un registro (sin él: las filas
    nuevas se añaden sin rehacer la tabla). En NetLogo de escritorio se ve el texto tal cual. Una NOTA o la salida pueden ser,
    además, «Tabla de agentes» (ajuste `agentes = {de, cols, dec}`): una tabla viva de un conjunto de agentes, con
    una columna por expresión, sin código en el modelo (ver «Tabla de agentes» abajo). Se guarda en el navegador (localStorage), por modelo; con `contenedores.js`, el
    aspecto va además en la nota `@interfaz` (`estilo`), así que viaja con el `.nlogox`. Cada cambio se guarda al momento. Las posiciones van por el NOMBRE estable del control
    (`slider:%-seco`, `button:prepara`…), no por su número; junto a ellas, una huella de la interfaz del modelo
    (etiqueta y coordenadas de cada control y la nota `@interfaz`, no el código): si al abrir la página el modelo
    trae otra, lo guardado se descarta y sale un aviso. Sin `contenedores.js`, el aspecto no depende del modelo y se conserva. Va con el tema profesional (usa sus variables `--pro-*`),
    el ÚLTIMO.
    «Descargar el modelo con esta disposición» da el `.nlogox` con las posiciones y tamaños nuevos: parte del
    modelo que va dentro de la página y cambia SOLO `x`, `y`, `width` y `height` de cada control (el resto, igual
    letra por letra). También desde la consola: `nlwEditor.nlogox()` (el texto) y `nlwEditor.descargar()`.
  - `contenedores.js` también lleva el MUNDO OCULTO y el DIBUJO EN PAUSA (panel «Mundo»: «Visible» y «Dibujar al
    empezar»; `cfg.mundo = {oculto, pausado}`, en la nota `@interfaz`). Oculto: no se ve (en modo edición, atenuado,
    con «Oculto al usar la página») y, solo a la vista, lo de debajo sube a su sitio si todo cabe en su ancho; si no,
    lo de su derecha se corre a la izquierda si así no choca con nada; si no, nada se mueve. En pausa: se salta el
    `repaint` de NetLogo Web (el modelo y las gráficas siguen), el lienzo queda quieto y atenuado y un botón en la
    esquina del mundo («Dibujo en pausa» / pausar) lo reanuda o lo pausa al usar la página (no se guarda). NO acelera
    el modelo: medido en fuego-barras a velocidad máxima, pintar se lleva ~3 ms de ~1,9 s (el modelo, ~1,7 s) y NetLogo
    Web solo pinta ~17 fotogramas en toda la ejecución. Prueba: `herramientas/pruebas/mundo.mjs`.
  - `contenedores.js`: PESTAÑAS, DESPLEGABLES, COLUMNAS y BARRAS. Un marco con barra de pestañas; cada control de NetLogo va a una
    pestaña y solo se ven los de la activa (los ocultos siguen funcionando: las gráficas reciben datos). Un
    desplegable es un marco con una cabecera: un clic lo pliega y lo despliega; plegado, sus controles no se ven y
    lo que tiene debajo (controles y marcos que se solapan con él en horizontal) sube con una animación. Solo cambia
    lo que se ve: las posiciones del modelo no se tocan. En modo edición todos se ven desplegados, cada cosa en su
    sitio, y la cabecera dice «empieza plegado»; un clic cambia cómo empieza. En unas COLUMNAS los controles se
    colocan solos: apilados en su columna, en orden, con el ancho de la columna (la vista conserva el suyo); el alto
    del marco es el de la columna más larga. Soltar un control en una columna lo pone en el sitio que le toca por su
    altura (así se reordenan); el asa cambia el ancho y recoloca todo; «+ Columna», «×». Estas posiciones SÍ cambian
    en el modelo. Si el marco crece o encoge, lo que tiene debajo y se solapa con él en horizontal baja o sube lo
    mismo (al subir, solo si no choca con algo que se queda quieto). Si la ventana es más estrecha que el marco, las
    columnas se ven una debajo de otra, cada una con su título, y lo que hay a su derecha se corre a la izquierda;
    lo que ni así cabe en la ventana pasa debajo del marco, uno debajo de otro (un marco, con sus controles), y lo
    de debajo baja lo necesario (solo a la vista: el modelo no cambia). En las BARRAS los controles también se colocan solos: en la de
    herramientas, en fila (centrados en alto; si no caben, otra fila); en la lateral, apilados como en una columna,
    y con una cabecera que la pliega a una tira estrecha (lo de su derecha se corre a la izquierda; con «⇥» se pliega
    hacia su borde derecho y no se corre nada: para una barra a la derecha de la página). Las dos son
    FIJAS: al bajar por la página se quedan arriba de la ventana, una debajo de otra, hasta el final del contenedor
    («✓ Fija» / «No fija» encima del marco, o en la cabecera de la lateral). En modo edición:
    soltar un control dentro de un marco lo mete en la pestaña abierta, soltarlo sobre el nombre de una pestaña lo
    lleva a ella (y soltarlo sobre la cabecera de un desplegable, de una columna o de una barra lateral, a ellos); el marco se arrastra con sus controles y se
    redimensiona; «+ Pestaña», «×», doble clic para renombrar, «Quitar marco». La definición va en el modelo, en una nota normal que empieza por `@interfaz` + JSON
    (NetLogo de escritorio la ve como una nota más; aquí se oculta); la escribe la descarga del `.nlogox`. Lo que
    cambie el usuario se guarda además en el navegador y manda sobre la nota. Va después de `editor.js`:

          --css estilo/pro.css --css estilo/familias.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/graficas-mas.js --js estilo/mundo.js --js estilo/editor.js --js estilo/temas.js --js estilo/contenedores.js

  - `aspectos.js`: ASPECTOS ALTERNATIVOS de los controles nativos. El control de NetLogo se oculta y en su sitio va
    una capa propia que lee su valor en cada fotograma y lo cambia con `session.setGlobal` (o pulsando el botón
    nativo); el modelo no cambia y NetLogo de escritorio ve los controles de siempre.
    - deslizador → «Rueda» (arrastrar arriba/abajo, rueda del ratón, flechas; doble clic: valor inicial) o
      «Pasos» (− valor +; mantener pulsado repite);
    - selector → «Segmentado» (un botón por opción);
    - monitor → «Indicador» (semicírculo; mínimo y máximo configurables, si no 0–100 para un `%` o automático) o
      «Mini-gráfica» (el valor y su historia, un punto por tick; se vacía con `reset-ticks`);
    - botón → «Icono» (reproducir/pausa si es «para siempre»; reiniciar si su nombre o código dice `prepara`,
      `setup`, `reset`…; si no, paso).

    Se elige en modo edición: al pulsar un control, el panel muestra «Control elegido» con su lista de aspectos.
    Va en la configuración de `contenedores.js` (`aspectos: {"slider:%-seco": {"tipo": "rueda"}}`), así que se
    guarda en el navegador y en la nota `@interfaz` al descargar el `.nlogox`. Va después de `contenedores.js`:

          --css estilo/pro.css --css estilo/familias.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/graficas-mas.js --js estilo/mundo.js --js estilo/editor.js --js estilo/temas.js --js estilo/contenedores.js --js estilo/aspectos.js

  - `cabecera.js`: la CABECERA del tema profesional. Una barra con el título (y un subtítulo, si se quiere) a la
    izquierda, y la velocidad y los ticks de NetLogo Web a la derecha, alineada con los controles. En modo edición,
    un clic en el título o en el subtítulo los cambia en su sitio (título vacío: el del modelo; subtítulo vacío: no
    hay). En el panel, «Cabecera»: el LOGOTIPO (una imagen a la izquierda del título; se reduce a 96 px de alto como
    mucho y se guarda dentro, en PNG o WebP, el que ocupe menos; en modo edición, un clic en él lo cambia; también es
    el ICONO DE LA PESTAÑA, entero o solo su parte izquierda, con una muestra en el panel; un logotipo apaisado usa la
    izquierda, donde suele ir el símbolo), si se ven
    la velocidad y los ticks y si es FIJA (por defecto, sí: al bajar por la página se queda arriba de la ventana, con
    sombra, y las barras fijas de `contenedores.js` se pegan debajo). El título también va a la pestaña del
    navegador. Se guarda en la configuración de `contenedores.js` (`cabecera`), así que va al navegador y a la nota
    `@interfaz`. Los nodos de NetLogo Web no se mueven: su título se oculta y la fila de la velocidad se sube con CSS
    dentro de la barra. Va después de `contenedores.js`: `--js estilo/contenedores.js --js estilo/cabecera.js`.
  - `paneles.js`: los PANELES de debajo del modelo (Command Center, NetLogo Code, Model Info) como CAJONES que salen
    por la derecha. Sus pestañas se ocultan; en la cabecera hay tres botones, Consola, Código e Información
    (Alt+1, Alt+2, Alt+3; sin `cabecera.js`, en una tira en el borde derecho). Abrir uno cierra el otro; se cierra con
    su ×, con Esc o con su botón. No tapa la página con un velo: el modelo se puede usar con él abierto.
    - Con la CHINCHETA queda FIJADO: la página le deja sitio (y las columnas que no quepan se apilan). El ancho se
      cambia arrastrando su borde izquierdo. Chincheta y anchos son de quien mira (localStorage `nlw-cajones`).
    - Un error al compilar abre el Código en su línea, marcada (NetLogo Web solo lo avisa en un diálogo).
    - La INFORMACIÓN se EDITA en la página: en modo edición, «Editar» en su cabecera. Arriba, el Markdown (el
      CodeMirror de NetLogo Web); debajo, cómo queda, al momento. Se guarda con `nuevos.js`: en el navegador y en
      el `.nlogox` (`<info>`, con CDATA o escapado, como estuviera). Esc o «Hecho» terminan.
    - Encima del editor, una BARRA DE MARKDOWN: títulos (T1, T2, T3), negrita, cursiva, código, enlace, imagen,
      lista, lista numerada, cita, bloque de código, línea, deshacer y rehacer; atajos Ctrl+B, Ctrl+I, Ctrl+E y
      Ctrl+K; Intro dentro de una lista la sigue (en un punto vacío, la acaba). Cada botón pone o quita, y se marca si
      el cursor está en eso. Escribe solo lo que entiende el intérprete de NetLogo Web: cursiva con `_`, bloque de
      código sangrado con 4 espacios (no entiende ```` ``` ````), y deja las líneas en blanco que necesitan las
      listas, las citas y la línea. «?» abre una chuleta con lo que funciona y lo que no (tablas, tachado).
    - El editor tiene colores (títulos, negrita, código, enlaces…) con un modo propio de CodeMirror: NetLogo Web solo
      trae el de NetLogo.
    - IMÁGENES PROPIAS: botón de subir, o arrastrar o pegar una imagen en el editor. Se reduce a 1000 px de lado como
      mucho y se guarda en WebP o PNG (la que ocupe menos; un GIF pequeño, tal cual, para no perder la animación).
      En el texto queda `![nombre][img-1]` en su propio párrafo y, al final, `[img-1]: data:image/webp;base64,…`, que
      en el editor se ve como una pastilla con miniatura y tamaño. Va dentro del modelo (`.nlogox`). Al terminar de
      editar se quitan las que ya no se usan. Si ya no cabe en el navegador, lo avisa (hay que descargar el modelo).
    - El filtro de NetLogo Web quita las imágenes `data:` (el `<img>` queda sin `src`): `paneles.js` se lo pone después
      de que NetLogo Web pinte la Información. Por eso esas imágenes solo se ven en estas páginas; en una exportación
      sin `paneles.js` no salen, y en NetLogo de escritorio está sin probar.
    - Por modelo («Paneles de NetLogo» en el panel; `cajones` en la nota `@interfaz`): cuáles se ocultan y cuál se
      abre al cargar.
    - Va al final: `... --js estilo/cabecera.js --js estilo/paneles.js`.
  - `nuevos.js`: CONTROLES NUEVOS de NetLogo desde la página. En modo edición, el panel tiene «Añadir un control»
    (botón, deslizador, interruptor, selector, entrada, monitor, gráfica, salida, nota). Abre el diálogo del propio
    NetLogo Web, con el estilo del tema. Al aceptarlo, el control va a la pestaña abierta, o debajo de todo si no
    hay marco. En «Control elegido», «Editar…» (el mismo diálogo, para cualquier control) y «Quitar» (dos
    pulsaciones). Son controles de NetLogo de verdad: entran en el texto del modelo y, con «Descargar el modelo»,
    en el `.nlogox`. Los que no cambian quedan igual letra por letra; los nuevos o editados salen de
    `session.getNlogo()`. Si se cambia el código en «NetLogo Code», también va; y la Información editada con
    `paneles.js`.
    - Se guarda en el navegador (`nlw-nuevos:<fichero>`, con la huella del modelo tal como viene).
    - Va ANTES del cargador de NetLogo Web, porque mete lo guardado en el modelo antes de que se compile:

          --pre estilo/nuevos.js --css estilo/pro.css --css estilo/familias.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/graficas-mas.js --js estilo/mundo.js --js estilo/editor.js --js estilo/temas.js --js estilo/contenedores.js --js estilo/aspectos.js

    - Ojo: quitar un control cuya variable usa el código, o un botón que llama a un procedimiento que no existe,
      deja el modelo sin compilar (NetLogo lo avisa). Los procedimientos nuevos se escriben en «NetLogo Code».

  - `abrir.js`: la PÁGINA PARA ABRIR MODELOS (`estilizados/abrir.html`). Se abre sin modelo, con una portada: se
    elige («Abrir un modelo…», Ctrl+O) o se arrastra un `.nlogox` (NetLogo 7) o un `.nlogo` (NetLogo 6.4, que se pasa
    a `.nlogox` con lo que da NetLogo Web). Con el modelo abierto se cambia como en las demás páginas (Personalizar,
    controles nuevos, código, Información) y «Guardar como…» (Ctrl+S) lo graba con el nombre que se quiera: en Chrome
    y Edge, eligiendo carpeta; en otros, como descarga. Los dos botones van en la cabecera, junto a los de los
    paneles. Arrastrar otro modelo encima de la página abierta lo abre (las imágenes arrastradas a la Información,
    no). Si hay cambios sin guardar: un punto en el botón de guardar y en el título de la pestaña, una pregunta al
    abrir otro y el aviso del navegador al cerrar.
    - Cómo: el fichero abierto va a `sessionStorage` y la página se recarga; `abrir.js` lo pone en el modelo antes
      de que NetLogo Web lo compile. Por eso recargar no pierde nada.
    - Lo que los scripts guardan en el navegador va con una SESIÓN (`window.nlwClaveModelo = 'abrir:<id>'`), no con el
      nombre del fichero: abrir otro fichero empieza otra (y borra lo de la anterior), así manda siempre lo que trae
      el fichero; las sesiones de más de 14 días se borran.
    - Va el PRIMERO de los `--pre`:

          node herramientas/estilizar.mjs exportados/rumor.html estilizados/abrir.html --modelo modelos/vacio.nlogox --pre estilo/abrir.js --pre estilo/publicado.js --pre estilo/nuevos.js --css estilo/pro.css --css estilo/familias.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/graficas-mas.js --js estilo/mundo.js --js estilo/editor.js --js estilo/temas.js --js estilo/contenedores.js --js estilo/aspectos.js --js estilo/cabecera.js --js estilo/paneles.js --sin-fuentes

    - PUBLICAR (sección del panel, solo en `abrir.html`): «Exportar página (.html)…» graba una página que se abre
      con doble clic y muestra el modelo con su diseño, SIN poder personalizarlo (ni «Personalizar», ni controles
      nuevos, ni editar la Información). Opciones, que van en la nota `@interfaz` (`publicar`): el código de solo
      lectura (sin «Recompile Code»; queda «Jump to Procedure») u oculto; la consola (oculta si no se pide); la
      Información; y «Para insertar»: sin fondo ni márgenes y, dentro de un `<iframe>`, avisa a la página que la
      contiene de su alto (el panel da el código del `iframe` y del aviso, y un botón para copiarlo). Dentro de un
      `iframe`, la cabecera y las barras fijas NO se fijan (lo que baja es la página de fuera). En la página
      publicada, lo guardado en el navegador no cuenta: manda siempre el modelo. No es una protección: el modelo va
      en texto dentro del HTML.
    - La página publicada es la misma `abrir.html` con el modelo de ahora, sin `abrir.js` ni `nuevos.js` y con
      `publicado.js` activado (`window.nlwPublicado = {opciones}`). Pesa lo mismo (6,2 MB).
    - Probado con `fuego.nlogox`, `fuego-barras.nlogox` y con un `.nlogo` del libro (solo leído). Un modelo con extensiones no funcionará
      (tampoco en la exportación).

  - `publicado.js`: lo que hace de la página exportada una página «publicada» (ver `abrir.js`). Va como `--pre` en
    `abrir.html` (sin hacer nada allí) para poder copiarlo al exportar.

  - `mundo-papel.css`: opcional; el mundo «en papel» con un filtro CSS.
  - `graficas.js`: lo que CSS no alcanza en la gráfica (área bajo la línea, cuadro del ratón) y, si va con
    `mundo.js`, los lápices con la paleta del mundo (salvo negro y blanco: el fondo de la gráfica sigue claro).
  - `graficas-mas.js` (va detrás de `graficas.js`, en las páginas con `editor.js`): GRÁFICAS ENRIQUECIDAS, en vivo y
    cada una con sus opciones («Control elegido» → «Gráfica», con una gráfica elegida): tipo (líneas, áreas, áreas
    apiladas, apiladas al 100 %, columnas, FILAS: columnas en horizontal, con la gráfica girada), lectura con cruz (una línea vertical y el valor de todos los lápices a la
    vez, también con el modelo en marcha), último valor al final de cada línea, media móvil de N puntos (discontinua),
    banda con el mínimo y el máximo de los últimos N, ventana con las últimas N unidades de x (el eje vertical se
    ajusta a lo que se ve), escala logarítmica, zoom (libre, solo horizontal o ninguno; ya no lo deshace un cambio
    de rango de NetLogo), histograma en vivo (las barras cambian animadas, con esquinas suaves) y descargas (botones
    PNG, tal como se ve y al doble de resolución, y CSV con una columna por lápiz; con zoom, un icono pequeño en la esquina
    del control lo quita: el botón grande de Highcharts, encima de la gráfica, se oculta), serie acumulada (la suma de cada
    lápiz, en discontinua larga, con su escala a la derecha), serie de DIFERENCIAS (lo que cambia cada lápiz de un
    punto al siguiente, en punteada y tenue, con su escala a la derecha y el 0 marcado; con la acumulada, dos escalas; «Suavizar
    diferencias»: N, la media de las últimas N, más marcada) y
    ANOTACIONES (una línea vertical con su texto en un
    tick). Las anotaciones se ponen en el panel («Anotaciones», en la gráfica elegida; sin tick, la del tick de ahora) o
    desde el MODELO: un lápiz cuyo nombre empieza por `@` (`create-temporary-plot-pen "@sequía"`, `set-plot-pen-color
    red` y `plotxy ticks 0`) no se dibuja ni sale en la leyenda ni en el CSV: cada punto suyo es una anotación con su
    nombre y su color (el modelo `graficas` anota así «alguien sin nada» y «verdes > 150»; `clear-all` las quita).
    VISTAS DE RESUMEN («Lo de ahora», en el mismo menú del tipo): TARTA (el último valor de cada lápiz, o las barras
    de un histograma), INDICADOR (una aguja por lápiz, en el rango vertical de la gráfica), RADAR (un eje por lápiz,
    con lo de ahora y la media; o las barras del histograma), CAJAS (la distribución de cada lápiz, con el valor de
    ahora como un punto; un histograma, con sus pesos) y BURBUJAS (el 1.º lápiz frente al 2.º, el tamaño del 3.º; los
    últimos N puntos, o 60, más opacos los recientes). Cada vista tiene sus opciones en el panel, debajo del tipo:
    burbujas, cuántos puntos y qué lápiz va en cada eje y en el tamaño (o todas iguales); tarta, anillo o llena y qué
    dicen las etiquetas (porcentaje, valor, los dos o nada); indicador, mínimo y máximo propios; radar, con o sin la
    media; cajas, con o sin el punto de ahora, y los bigotes del mínimo al máximo o hasta 1,5 veces el rango
    intercuartílico, con los ATÍPICOS de más allá como círculos huecos (en un histograma, cada barra de fuera). La banda mín.–máx. tiene también su número de puntos («Banda (puntos)»;
    sin él, los de la media móvil, o 20). Son otra gráfica de Highcharts ENCIMA de la de NetLogo (que
    sigue recibiendo los puntos, oculta): se rehace como mucho cada 150 ms; el PNG es el de la vista, el CSV los datos
    de los lápices. Burbujas, indicador, radar y cajas necesitan `highcharts-more.js` (Highcharts 10.3.1, el mismo de
    la exportación, sacado de npm: 106 KB, con la licencia de Highcharts, como el resto); sin él no salen en el menú.
    Se hace sobre el Highcharts que
    ya trae la exportación: escucha los puntos que NetLogo Web le manda. Las de una gráfica van en
    sus ajustes (`graf`); las de TODAS, en «Aspecto» → «Más opciones» → «Todas las gráficas», van en el estilo
    (`grafs`), y por eso en los TEMAS (Aula y Consola traen cruz y último valor; Alto contraste, último valor) y en el
    estilo `.json`. Cada gráfica toma las de todas y puede cambiar cualquiera, también para apagarla; lo que se elige
    en una gráfica no se pierde al cambiar de tema. Todo viaja en la nota `@interfaz` y en la página publicada. Modelo
    de prueba: `graficas`.
  - `mundo.js`: otra PALETA para pintar el mundo (la de `window.PALETA_MUNDO` si un tema la pone; si no, la del
    códice). Cambia también los matices de cada color (`red - 2`, `red + 2`), hacia el negro y el blanco de la paleta.
- `herramientas/estilizar.mjs`: hace una copia de una exportación con otro modelo, otras hojas y otros scripts
  (`--js` al final de la página; `--pre`, justo después del modelo, antes del cargador de NetLogo Web):

      node herramientas/estilizar.mjs exportados/rumor.html estilizados/rumor-codice-paleta.html --modelo modelos/rumor.nlogox --css estilo/codice.css --js estilo/graficas.js --js estilo/mundo.js
      node herramientas/estilizar.mjs exportados/rumor.html estilizados/fuego-completo-pro.html --modelo modelos/fuego-completo.nlogox --css estilo/pro.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/mundo.js --sin-fuentes
      node herramientas/estilizar.mjs exportados/rumor.html estilizados/fuego-completo-editor.html --modelo modelos/fuego-completo.nlogox --css estilo/pro.css --css estilo/familias.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/graficas-mas.js --js estilo/mundo.js --js estilo/editor.js --js estilo/temas.js --sin-fuentes
      node herramientas/estilizar.mjs exportados/rumor.html estilizados/fuego-barras-derecha.html --modelo modelos/fuego-barras-derecha.nlogox --pre estilo/nuevos.js --css estilo/pro.css --css estilo/familias.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/graficas-mas.js --js estilo/mundo.js --js estilo/editor.js --js estilo/temas.js --js estilo/contenedores.js --js estilo/aspectos.js --js estilo/cabecera.js --js estilo/paneles.js --sin-fuentes
      node herramientas/estilizar.mjs exportados/rumor.html estilizados/fuego-barras.html --modelo modelos/fuego-barras.nlogox --pre estilo/nuevos.js --css estilo/pro.css --css estilo/familias.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/graficas-mas.js --js estilo/mundo.js --js estilo/editor.js --js estilo/temas.js --js estilo/contenedores.js --js estilo/aspectos.js --js estilo/cabecera.js --js estilo/paneles.js --sin-fuentes
      node herramientas/estilizar.mjs exportados/rumor.html estilizados/fuego-columnas.html --modelo modelos/fuego-columnas.nlogox --pre estilo/nuevos.js --css estilo/pro.css --css estilo/familias.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/graficas-mas.js --js estilo/mundo.js --js estilo/editor.js --js estilo/temas.js --js estilo/contenedores.js --js estilo/aspectos.js --js estilo/cabecera.js --js estilo/paneles.js --sin-fuentes
      node herramientas/estilizar.mjs exportados/rumor.html estilizados/fuego-desplegables.html --modelo modelos/fuego-desplegables.nlogox --pre estilo/nuevos.js --css estilo/pro.css --css estilo/familias.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/graficas-mas.js --js estilo/mundo.js --js estilo/editor.js --js estilo/temas.js --js estilo/contenedores.js --js estilo/aspectos.js --js estilo/cabecera.js --js estilo/paneles.js --sin-fuentes
      node herramientas/estilizar.mjs exportados/rumor.html estilizados/graficas.html --modelo modelos/graficas.nlogox --pre estilo/nuevos.js --css estilo/pro.css --css estilo/familias.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/graficas-mas.js --js estilo/mundo.js --js estilo/editor.js --js estilo/temas.js --js estilo/contenedores.js --js estilo/aspectos.js --js estilo/cabecera.js --js estilo/paneles.js --sin-fuentes

  Con `--sin-fuentes` (sin valor) quita las fuentes que la exportación lleva dentro: Open Sans normal y cursiva, TTF en
  base64, unos 1,5 MB de los 7,4 (el CSS de verdad de NetLogo Web son unos 70 KB). NetLogo Web siempre la pide con
  alternativa (`'Open Sans', sans-serif`) y el tema profesional usa la letra del sistema, así que no se nota (ni en los
  diálogos de NetLogo Web). Las páginas del tema profesional se generan así: 6,2 MB en vez de 7,6. Las del códice no
  (no se ha comprobado su letra).

  El modelo se cambia SIN volver a exportar: basta con sustituir el `.nlogox` que va dentro (así una sola exportación
  sirve para todos los modelos que no usen extensiones).
- `herramientas/capturar.mjs`: abre una página en Chrome sin ventana, ejecuta un código (p. ej. pulsar los botones) y
  hace una captura. Cada ejecución usa un perfil de Chrome nuevo y lo borra al acabar (antes, uno que no se podía
  borrar pasaba su localStorage a la siguiente). Con un sexto argumento, recarga la página en el mismo perfil (con su localStorage) y ejecuta ese
  otro código: para probar lo que se guarda en el navegador. Con `SOLO_VENTANA=1` delante, captura solo lo que se ve
  en la ventana, tal como está (la captura normal es de la página entera y deshace el desplazamiento).
- `herramientas/rehacer.mjs <pagina.html>…`: rehace una página del tema profesional con los mismos modelo, hojas y
  scripts que lleva (los saca de sus `data-estilo` y de su `data-filename`), más lo que le falte de lo añadido después
  (`familias.css`, `highcharts-more.js`, `graficas-mas.js`, `temas.js`). Tras cambiar algo de `estilo/`, para todas
  las del editor: `node herramientas/pruebas/todas.mjs --rehacer` (o una a una).
- `herramientas/publicar.mjs <abrir.html> <modelo.nlogox> <salida.html> [--tema <nombre>] [--titulo …] [--subtitulo …]
  [--sin-ticks] [--al-abrir <órdenes>] [--cartel <f.png> [--ancho <px>]] [--interfaz '<json>'] [--incrustada] [--consola] [--sin-info] [--codigo lectura|oculto] [--nlogox <salida.nlogox>] [--captura <f.png>]`:
  «Publicar» sin el panel (abre el modelo en `abrir.html`, le pone un tema incluido y la cabecera, y guarda
  `nlwAbrir.pagina()`). `--al-abrir` (`publicar.alAbrir`, sin sitio en el panel): órdenes que la página ejecuta
  una vez al cargar, sin tocar el modelo. Incrustada, la página se ajusta al ancho del iframe (cabecera, márgenes;
  los controles y el mundo, con `zoom` si no caben; en un móvil, ≤ 440 px, sin la velocidad). `--cartel`: la página
  en un iframe de `--ancho` px (846, la columna del libro), capturada a escala 2. `--interfaz`: un JSON que se mezcla,
  clave a clave, con la configuración de la nota `@interfaz` (`controles`, `aspectos`…). Las del libro, con
  `python herramientas/libro.py --publicar`.
- `herramientas/pruebas/`: las PRUEBAS. `node herramientas/pruebas/todas.mjs` las pasa todas (de tres en tres, unos
  minutos; `--lista` da sus nombres, y se pueden pedir solo algunas: `todas.mjs graficas temas`). Marca «MIRAR» las
  que fallan, lanzan excepciones o errores en la consola, o dicen «errores: N». Que no se marque no garantiza que los
  valores sean los buenos: cada prueba imprime lo que mide y deja su captura, en una carpeta nueva de `%TEMP%`
  (`nlw-pruebas-<fecha>`) que se dice al acabar. Las `.mjs` manejan Chrome por su cuenta (CDP: ratón de verdad,
  descargas, recargas); las de `en-pagina/` son código que `capturar.mjs` ejecuta en la página (la segunda, tras
  recargar). `compila.mjs <abrir.html> <modelo>` dice si un modelo compila. La de «abrir» prueba la conversión de un
  `.nlogo` con uno del libro (solo lo lee); si no está, se salta ese paso.
- `herramientas/raton.mjs <pagina> <prefijo> <selector>…`: clics de verdad (CDP) en el centro de cada selector, con
  una captura tras cada uno (`.click()` no prueba lo mismo).
- `herramientas/netlogo-gui/`: scripts de PowerShell para manejar NetLogo 7 con el teclado (abrir un modelo, exportarlo).
- `estilizados/`: las copias generadas (NO van en git: se rehacen); `capturas/`: sus capturas; `analisis/`: las hojas de estilo de la exportación.

## Qué se puede cambiar, y cómo

| Qué | Con qué | Notas |
|---|---|---|
| Colores de los controles y pestañas | CSS: variables `--color-widget-*`, `--color-tab-*`, `--font-widget`, `--widget-*-radius` | NetLogo Web ya las define: lo más limpio |
| Forma de cada control (bordes, sombras, letras, tamaño de los valores) | CSS sobre `.netlogo-button`, `.netlogo-forever-button`, `.netlogo-slider*`, `.netlogo-monitor`, `.netlogo-plot`, `.netlogo-tab*` | algunas reglas necesitan `!important` |
| Cabecera de NetLogo Web («powered by», Fichero/Exportar, modo de edición) | CSS (`display: none`) | |
| Gráfica: fondo, rejilla, ejes, letras, grosor de línea, menú ≡ | CSS sobre las clases `.highcharts-*` del SVG | |
| Gráfica: tipo de serie (área, columnas…), cuadro del ratón, animación | JS: `chart.update()` de Highcharts (`graficas.js`) | |
| Gráfica enriquecida (apiladas, cruz, último valor, media móvil, banda, ventana, escala log, zoom, histograma animado, PNG/CSV) | `graficas-mas.js` + la nota `@interfaz` (ajuste `graf` de cada gráfica) | envuelve `addPoint`, `setData`, `redraw` y `setExtremes` de Highcharts; NO añade series (NetLogo Web busca la de cada lápiz por su posición): media, banda y último valor se dibujan con el renderer |
| Mundo: marco, sombra, filtros globales | CSS sobre `.netlogo-view-container` y `.netlogo-canvas` | un filtro (`invert` + `hue-rotate`) pasa el fondo negro a claro conservando los tonos |
| Mundo: paleta exacta (cada color de NetLogo → otro) | JS: sustituye tres métodos del dibujante de la vista (`mundo.js`) | métodos INTERNOS de NetLogo Web 7.0: pueden cambiar en otra versión (el script entonces no hace nada) |
| Interruptor, selector, entrada, nota, salida | CSS sobre `.netlogo-switcher*`, `.netlogo-chooser*`, `.netlogo-input-box` / `.netlogo-multiline-input`, `.netlogo-text-box`, `.netlogo-output-widget` / `.netlogo-output-area` | el interruptor es vertical: para hacerlo horizontal, mover el botón con `left` en vez de `top` (`pro.css`) |
| Nota con texto enriquecido | el modelo: `markdown="true"` en la nota (NetLogo 7 ya lo admite) + CSS en `pro.css` | títulos, listas, negrita, cursiva, `código`, enlaces; NO citas (`>` sale como `&gt;`); una lista necesita una línea en blanco delante |
| Agrupar controles en pestañas, desplegables, columnas o barras | `contenedores.js` + la nota `@interfaz` del modelo | los controles no se mueven en el HTML: los de las pestañas inactivas o los desplegables plegados se ocultan con una hoja de estilo por `id`; lo que sube, con `translate`. Las columnas y las barras sí cambian `x`, `y` (y en una columna, `width`) de sus controles. Las barras fijas: `translate` con una variable CSS por barra que cambia al desplazar la página |
| Otro aspecto para un control (rueda, indicador, icono…) | `aspectos.js` + la nota `@interfaz` | el nativo se oculta; una capa en su sitio lo lee y lo cambia con `session.setGlobal`. Usa las variables `--pro-*` |
| Cabecera (título, subtítulo, logotipo, velocidad, ticks, fija) | `cabecera.js` + la nota `@interfaz` | una barra propia; el título de NetLogo Web se oculta y su fila de velocidad se sube con CSS (`margin-top` negativo, `pointer-events`); fija con `position: sticky`; el logotipo, como data: URL |
| Tabla de agentes | `editor.js` (ajuste `agentes` de una nota o de la salida) | `session.compiler.compileReporter('map [ a -> [ (list …) ] of a ] sort (de)')`, envuelto en `ProcedurePrims.rng.withAux` (como los monitores: no gasta números al azar del modelo), cada 500 ms si se ve; la misma tabla que la salida como tabla. Un clic en una fila pone un aro (`div.nlw-foco`) sobre el agente en la vista, colocado en cada fotograma con su posición (no es `watch`). Tiempos: 1,2 ms con 2000 tortugas |
| Salida como tabla | `editor.js` (ajuste `tabla` de la salida) | las líneas `|…|` del texto de la salida, en una tabla propia que se ordena y se descarga en CSV; un registro añade filas sin rehacerla |
| Salida con Markdown | `editor.js` (ajuste `md` de la salida) | su `pre` se oculta y encima un `div` lo muestra pasado por `window.markdown.toHTML` + `window.html_sanitize` de NetLogo Web (lo de las notas); se mira cada 200 ms si ha cambiado |
| Acento, fondo, letra, marco y visibilidad de UN control | `editor.js` («Control elegido») + la nota `@interfaz` (`controles`) | una hoja generada por `id` que vuelve a declarar en el control las variables del tema |
| Colores de fondo, paneles y texto; estilo de botones, cabecera, bordes, rótulos; líneas o áreas | `editor.js` («Más opciones») + la nota `@interfaz` (`estilo`) | variables `--pro-*` en `<html>` (los matices, con `color-mix`) y clases `nlw-*` en `<html>`; las áreas, con `estiloGraficas.area()` de `graficas.js` |
| Paneles de NetLogo Web (consola, código, información) como cajones; editar la Información | `paneles.js` + la nota `@interfaz` (`cajones`) | sus nodos no se mueven: se marcan las casillas de sus pestañas y su contenido se pone con `position: fixed` en un marco propio; la Información, con `ractive.set('info')` y `nlwNuevos.info()` |
| Controles nuevos (o editar y quitar los que hay) | `nuevos.js`: los diálogos de NetLogo Web (`createWidget`, `edit-widget`, `unregister-widget`) | son controles nativos y van al `.nlogox`; el código cambiado también |
| Formas de las tortugas | el modelo (Turtle Shapes Editor) | no es cosa de estilo |
| Posición y tamaño de los controles | el modelo (van en el `.nlogox`), o el usuario con `editor.js` | `editor.js` cambia `widget.x/y/width/height` y llama a `ractive.update()`; el tamaño del contenedor lo recalcula él |

El modelo no se entera de nada de esto: para él una tortuga roja sigue siendo `red`, y los informadores, los monitores y
la gráfica dan lo mismo.

## Licencia

GPL 3.0 o posterior (`LICENSE`). Los componentes de terceros que lleva cada página (NetLogo Web, GPL; Highcharts,
gratuito solo para uso no comercial; y otros libres) y sus licencias, en [AVISOS.md](AVISOS.md). El paquete lleva los
dos como `LICENSE.txt` y `AVISOS.txt`.

## Pendiente (si se sigue)

- PEDIDOS POR EL AUTOR (04-12-2026): hechas las FAMILIAS DE CONTROLES (se pueden añadir más), los TEMAS y las
  GRÁFICAS enriquecidas (`graficas-mas.js`, con Highcharts, la librería que ya trae NetLogo Web), también con serie
  acumulada, de diferencias, anotaciones, filas y vistas de resumen (tarta, indicador, radar, cajas, burbujas). Con
  letra al 115 % y densidad
  amplia, un deslizador bajo saca la pista de su caja (por eso los temas incluidos no pasan del 110 %).
- PÁGINA PARA ABRIR MODELOS (pedida por el autor el 04-12-2026): hecha (`abrir.js`, `abrir.html`), con «Publicar»
  (página exportada no personalizable, para demos y para insertar; decidido con el autor: código de solo lectura). Los scripts
  siguen insertados en la página (una sola página sirve para cualquier modelo). Falta: un «Guardar» directo (sobre el
  mismo fichero, sin preguntar) cuando se abrió con el selector de ficheros del navegador; recordar los últimos
  modelos abiertos; probar el `.nlogox` guardado en NetLogo 7 de escritorio.

- CONTENEDORES (decidido con el autor el 04-12-2026): hechos las pestañas, los desplegables, las columnas (que se
  apilan si la ventana es estrecha) y las barras. Hechas también (04-12-2026) la barra lateral que se pliega hacia la
  derecha y, en ventana estrecha, que pase debajo lo que no cabe a la derecha de unas columnas apiladas. Lo que es
  más ancho que la ventana por sí mismo (una gráfica de 640) sigue sin caber: habría que cambiar su tamaño. Para los desplegables, quizá un modo «acordeón» (abrir
  uno cierra los demás).

- Hechos (04-12-2026) la cabecera del tema profesional (`cabecera.js`), editable, fija y con logotipo, y el estilo
  avanzado del editor (colores propios, botones, cabecera de color, líneas o áreas, estilo en un .json) y el tamaño de
  letra y la densidad. Los controles conservan el tamaño del modelo: con letra grande, un botón estrecho corta su
  rótulo («propa…»); con densidad compacta vuelve a caber. Ideas: una escala de toda la interfaz (controles,
  posiciones y letra juntos; habría que corregir el arrastre, los marcos, el ratón del mundo y Highcharts). Hecho
  también el logotipo como icono de la pestaña.
- Editor: hechos (04-12-2026) los ajustes de cada control. Falta que funcione también con el tema del códice. Un
  control oculto deja su hueco (en una columna o una barra, también: no se recoloca lo demás). Comprobado por el autor (05-12-2026): NetLogo 7 de escritorio abre todos los modelos de `modelos/`
  (8 con la nota `@interfaz`). También `fuego-escritorio.nlogox` (05-12-2026): se abre y los controles creados desde la página funcionan, pero
  la imagen propia de la Información sale ROTA (icono de imagen no encontrada): NetLogo de escritorio no muestra
  imágenes `data:`. Lo dice la guía. Idea: guardar la imagen como fichero aparte, junto al modelo, si NetLogo de
  escritorio la encuentra así (por comprobar; la página no puede leer ficheros locales).
- Paneles (`paneles.js`, 04-12-2026): hechos los cajones, la chincheta, el error que abre el código y la
  Información editable con su barra de Markdown e imágenes propias. NetLogo de escritorio NO muestra las imágenes
  `data:` (sale el icono de imagen rota; comprobado por el autor el 05-12-2026). Idea: que la consola recuerde sus órdenes
  entre visitas.
- Controles nuevos: NetLogo de escritorio abre un `.nlogox` con controles añadidos desde la página (salen de
  `session.getNlogo()`, con el formato de NetLogo Web 7.0.0-beta0) y funcionan (`fuego-escritorio.nlogox`, comprobado
  por el autor el 05-12-2026). Los diálogos de NetLogo Web están en inglés.
- TABLA DE AGENTES: hecha (05-12-2026), también señalar en el mundo el agente de una fila y, en el panel, las
  variables de esos agentes para añadir columnas con un clic y los errores en su línea (una columna mala no apaga la
  tabla) y el formato por columna (`| barra`, `| calor`, `| %`, `| 1 dec`); todo en la guía (5.4). Otras ideas: fila de resumen, buscador, ocultar o reordenar columnas desde la tabla; un clic en el mundo marca su fila.
- Probar los controles en otros tamaños (un monitor estrecho con un número largo, un deslizador vertical).
- Decidir si un día entra en el libro: como alternativa a las interfaces recreadas en JavaScript de
  `md/libro/animaciones.js`, las exportaciones serían NetLogo de verdad, pero pesan 7,4 MB cada una (unos 6 MB con `--sin-fuentes`).
