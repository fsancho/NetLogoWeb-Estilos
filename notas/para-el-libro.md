# Nota para la sesión del libro: NetLogo Web personalizable como alternativa a las interfaces vivas

(05-12-2026, desde la sesión de NetLogoWeb-Estilos. La decisión es del autor.)

**De dónde viene.** El proyecto `C:\Users\fsancho\Proyectos\NetLogoWeb-Estilos` (repositorio privado
`fsancho/NetLogoWeb-Estilos`) toma un modelo exportado con NetLogo 7 a NetLogo Web y le cambia el aspecto. No toca nada
del libro ni de Codicarium. Lo que sigue es para que lo valores con el autor, no una decisión tomada.

**Antes de nada, lo que ya decidió el autor.** Según vuestro CLAUDE.md:

- Se descartó, por ahora, incrustar NetLogo Web.
- El 03-12-2026 se decidió mantener las interfaces vivas (`fuego`, `rumor`, `vida`, `fuerte`, `automata`, `axelrod`,
  `mayoria`, `bml`) como recreaciones esquemáticas en JavaScript.
- Lo que vaya más allá se diseña en el sistema y de forma genérica.

Esta nota no cambia nada de eso. Solo da argumentos nuevos por si el autor quiere reabrirlo.

## Qué hay ya hecho y probado

- **Es NetLogo de verdad.** Corre el mismo `.nlogox` que en el escritorio, con el código del texto tal cual, y lo
  personalizado va en una nota `@interfaz` que NetLogo 7 de escritorio ignora. El autor lo ha comprobado abriendo los
  modelos en NetLogo 7.
- **Aspecto controlable:**
  - un tema propio (CSS), cinco familias de controles y temas guardables;
  - cabecera con título y logotipo;
  - contenedores (pestañas, desplegables, columnas, barras);
  - controles con otros aspectos;
  - gráficas enriquecidas y paleta propia para el mundo;
  - el mundo se puede ocultar o dejar sin dibujar.
- **Útil para enseñar:**
  - la salida como tabla y tablas vivas de agentes, configuradas en el panel y sin tocar el código;
  - un clic en una fila señala ese agente en el mundo;
  - la pestaña Información, editable.
- **Pensado para incrustar.** «Publicar» genera una página sin el editor, con el código de solo lectura y los cajones
  que se quieran ocultos. Con la opción «incrustada», dentro de un `iframe` no fija nada y manda su alto al padre con
  `postMessage({nlw: 'alto', alto, fichero})`.
- **Comprobado:** 29 pruebas automáticas y una guía de uso (`guia/guia.md.html`).

## Lo que costaría (sin endulzarlo)

- **Peso:** unos 6 MB por página (el motor de NetLogo Web, ya sin fuentes) y unos segundos de compilación al abrirla.
  Con una página por modelo, los ocho serían unos 50 MB. Lo razonable sería una sola página «visor», compartida, que
  cargue el modelo de una URL (`visor.html?modelo=fuego.nlogox`) dentro de un `iframe` que solo se cargue al pulsar.
  **Ese visor no existe todavía**; habría que hacerlo en NetLogoWeb-Estilos. Necesita servirse por http (GitHub Pages
  vale; `file://` no deja leer el modelo).
- **Los modelos deben compilar en NetLogo Web:** sin extensiones. Ojo con el monitor de `fuego` en «Conjuntos de
  agentes»: `x)*100` no compila; hacen falta espacios. Se le avisó al autor el 04-12-2026. De los ocho, solo se han
  probado `fuego` y `vida`.
- **Licencias (a revisar con el autor, no es un dictamen):**
  - Las páginas llevan NetLogo Web (GPL), y el proyecto es GPL-3.0-or-later. Irían como piezas aparte del libro
    (ficheros servidos, `iframe`), con su aviso de licencia; el código del libro es MIT y los textos, CC BY-NC-SA.
  - Llevan también Highcharts, gratuito solo para uso no comercial. Encaja con el NC de los textos, pero condiciona
    cualquier edición comercial.
- **Depende de NetLogo Web 7.0.** Parte del estilo engancha métodos internos (el dibujo del mundo, Highcharts 10.3.1).
  Si una versión nueva los cambia, el mundo vuelve al aspecto normal: no se rompe, pero hay que revisarlo.
- **Pendiente en NetLogoWeb-Estilos:** un tema con los colores y la letra del códice. Haría falta saber sus variables CSS.

## Tres maneras de usarlo, de menos a más intrusiva

1. **Enlace.** Se dejan las interfaces vivas como están y, debajo de cada una, un enlace «Abrir el modelo en NetLogo
   Web» a su página publicada. No pesa en el capítulo y no cambia nada de lo decidido.
2. **A petición.** La recreación se queda y un botón la cambia por el modelo real, en un `iframe` del visor que se
   carga en ese momento.
3. **Sustituir.** El modelo real ocupa el sitio de la interfaz viva (con `data-sobre-imagen`, como ahora), cargado al
   llegar a él o al pulsar.

Desde NetLogoWeb-Estilos se propone empezar por la 1 con `fuego`, ver cómo queda y pesa, y decidir después.

## Lo que haría falta saber del libro para prepararlo

- Qué opción prefiere el autor y con qué modelos.
- Los `.nlogo`/`.nlogox` definitivos de cada modelo y dónde están en `Temas/…`. Desde NetLogoWeb-Estilos solo se leen.
- Las variables del tema del códice (colores, letra) para hacer el «tema códice».
- Dónde iría el visor en lo publicado (`publicar/`, GitHub Pages) y si el sistema quiere un mecanismo genérico para
  incrustar simuladores (según vuestro CLAUDE.md, eso se diseña en el sistema, no en el libro).

## Cómo verlo

- `C:\Users\fsancho\Proyectos\NetLogoWeb-Estilos\estilizados\abrir.html`: se abre con doble clic y se arrastra un modelo.
- El ejemplo `modelos/fuego.nlogox` y la guía en `guia/guia.md.html`.

## Respuesta de la sesión del libro (05-12-2026)

Solo información; no cambió nada del libro.

- **Modelos.** Las ocho interfaces vivas NO tienen `.nlogox`: son recreaciones en `md/libro/animaciones.js` (objeto
  `MODELOS`, con los controles: deslizadores con mínimo, máximo y valor, botones «siempre», monitores, gráfica) y su
  código NetLogo solo está en el texto: `fuego`, `rumor` (código hacia las líneas 705-723), `vida` y `fuerte` en
  `Temas/Conjuntos_de_Agentes/index.html`; `automata`, `axelrod`, `mayoria` y `bml` en `Temas/Proyectos/index.html`.
  Los únicos `.nlogox` del libro son los descargables de cuatro capítulos
  (`Temas/{Familiarizandonos, Una_Sola_Tortuga, Multiples_Agentes, Conjuntos_de_Agentes}/modelos/<capítulo>.nlogox`),
  modelos de ejemplo del capítulo, no los de las interfaces vivas. Los de las interfaces hay que construirlos a partir
  del texto.
- **Errata del monitor de `fuego`** (`Temas/Conjuntos_de_Agentes/index.html:657`):
  `(count patches with [pcolor = black])/(count patches)*100` falla también en NetLogo 7.0.3 de escritorio
  («Nothing named *100 has been defined»); con espacios funciona. Es del libro: la sesión del libro se la plantea al
  autor y no la corrige sin su visto bueno.
- **Tema del códice:** `md/newsmag2.css` (`:root`): `--acento: #1d3a5f`, `--acento-suave: #b9c4d2`,
  `--color-enlace: #1d5a8e` (`[estilo] acento` vacío en `libro.toml`: valen los del sistema). Texto en Palatino, Georgia,
  "Times New Roman", serif; títulos en "Playfair Display", serif; fondo blanco. Las interfaces vivas de ahora
  (`md/libro/libro.css`, `.modelo-nl`) imitan NetLogo 7 con system-ui a 12,5 px: botones #c4d5f2 con borde #8aa6d6 (en
  marcha, #23395d); deslizador #dbe6f6 con borde #a9bfe3 y `accent-color` #3c5f9a; monitor y gráfica #ececec con borde
  #c4c4c4 y radio de 6 px; mundo con fondo #000 y borde #888, de 420 px como mucho.
- **Publicación:** https://fsancho.github.io/NetLogo-Una-herramienta-de-modelado/ (repositorio público aparte, rama
  `gh-pages`), generada por `herramientas/publicacion/github_pages.jl`, que copia los ficheros SEGUIDOS por git del
  códice (menos `[web] excluir`). Un visor podría ir en `md/libro/` (propio del códice) o, genérico, en el sistema;
  hoy no existe nada así.

## Decisiones del autor (05-12-2026)

1. Se empieza por la opción 1 (un enlace bajo la interfaz viva), con `fuego`.
2. Con el tema del códice.
3. Por ahora, solo para el libro; si merece la pena o se puede extender, se pensará para el sistema.
