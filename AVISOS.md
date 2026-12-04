# Avisos: licencia y componentes de terceros

## NetLogo Web con estilo

Copyright © 2026 Fernando Sancho Caparrini.

Este programa es software libre: puedes redistribuirlo y modificarlo según los términos de la Licencia Pública
General de GNU publicada por la Free Software Foundation, ya sea la versión 3 de la Licencia o (a tu elección)
cualquier versión posterior.

Este programa se distribuye con la esperanza de que sea útil, pero SIN NINGUNA GARANTÍA; ni siquiera la garantía
implícita de COMERCIABILIDAD o IDONEIDAD PARA UN PROPÓSITO PARTICULAR. Consulta la Licencia Pública General de GNU
para más detalles. Su texto completo, en inglés (el único con validez legal), está en el fichero `LICENSE`; también en
<https://www.gnu.org/licenses/gpl-3.0.html>.

Identificador SPDX: `GPL-3.0-or-later`. Cubre lo propio de este proyecto: los ficheros de `estilo/`, `herramientas/`
y `guia/` (salvo `markdeep.min.js`), los modelos de `modelos/` que no vienen de otros sitios y la documentación.

## Lo que va dentro de cada página

Cada página generada (`abrir.html` y las páginas que publica) es una exportación de NetLogo Web con los ficheros de
este proyecto añadidos. Lleva dentro, sin cambios, estos componentes de terceros con sus propias licencias:

| Componente | Versión | Licencia |
|---|---|---|
| NetLogo Web (Tortoise y Galapagos), © Uri Wilensky y el Center for Connected Learning and Computer-Based Modeling, Northwestern University | 7.0 | GPL 2 o posterior (`LICENSE.md` de Tortoise y `LICENSE.txt` de Galapagos, en GitHub) |
| Highcharts y su módulo de accesibilidad, © Highsoft AS | 10.3.1 | Licencia propia de Highsoft: **ver abajo** |
| `highcharts-more.js` (añadido por este proyecto, del paquete `highcharts` de npm), © Highsoft AS | 10.3.1 | Licencia propia de Highsoft: **ver abajo** |
| Ractive.js | 1.4.1 | MIT |
| jQuery | 3.6.1 | MIT |
| CodeMirror, © Marijn Haverbeke y otros | 5.62.3 | MIT |
| Chosen, © Harvest | 1.8.7 | MIT |
| localForage, © Mozilla | 1.10.0 | Apache 2.0 |
| markdown-js, © Dominic Baggott, Ash Berlin y Christoph Dorn | | MIT |
| html-sanitizer de Google Caja, con su módulo URI (la exportación no trae su cabecera: identificado por su código) | | Apache 2.0 |
| Mousetrap | 1.6.5 | Apache 2.0 |
| FileSaver.js | | MIT |
| ColorBrewer, © Cynthia Brewer, Mark Harrower y The Pennsylvania State University | | Apache-Style Software License 1.1 |
| tslib, © Microsoft Corporation | | 0BSD |
| safe-buffer, © Feross Aboukhadijeh | | MIT |
| Biblioteca de Scala.js (en el motor compilado) | 1.19.0 | Apache 2.0 |
| scalaz (en el motor compilado) | | BSD de 3 cláusulas |
| Mori (en el motor) | | Eclipse Public License |
| crypto-js, csv-parse, iframe-phone, Tone.js y vectorious (en el motor) | | MIT |
| Fuentes Open Sans, © The Open Sans Project Authors (solo en las páginas generadas con ellas; no en el paquete) | | SIL Open Font License 1.1 |

La guía (`guia/`) usa **Markdeep** 1.20, © Morgan McGuire, con **highlight.js** 11.11.1, © Ivan Sagalaev: licencia
BSD (<https://casual-effects.com/markdeep>).

Los avisos de copyright y las licencias de cada componente van en su propio código, dentro de la página (salvo el
html-sanitizer, que llega sin cabecera). Las licencias de las bibliotecas del motor son las que da la propia Tortoise
en su `LICENSE.md` y su `README.md`.

## Highcharts no es software libre

Highcharts (las gráficas) tiene una licencia propia de Highsoft AS (<https://www.highcharts.com/license>). Es
gratuita para uso **no comercial**: personal, en la enseñanza y en organizaciones sin ánimo de lucro. Para un uso
comercial hace falta comprar una licencia a Highsoft. La GPL de este proyecto no cambia eso: quien use estas páginas
con fines comerciales debe resolverlo por su cuenta.

## Los modelos de ejemplo

Los modelos de `modelos/` (y de `ejemplos/` en el paquete) parten de los del libro *NetLogo. Una herramienta de
modelado*, de Fernando Sancho Caparrini, con la interfaz cambiada para estas pruebas; `graficas` se hizo para probar
las gráficas. Van con la misma licencia que el resto del proyecto.
