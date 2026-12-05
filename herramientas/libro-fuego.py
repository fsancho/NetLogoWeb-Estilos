"""modelos/libro-fuego.nlogox a partir del modelo del libro (que solo se LEE).

Uso: python herramientas/libro-fuego.py [modelo del libro]
Luego, la página: node herramientas/publicar.mjs … (ver README, «herramientas/publicar.mjs»).

Toma Temas/Conjuntos_de_Agentes/modelos/fuego.nlogox del libro y le cambia la Información (allí es la plantilla en
inglés) por una en español. Si el modelo aún tuviera propaga con el «while» del texto, lo pasa a la forma habitual
(decidido con el autor el 05-12-2026: «if … [ stop ]» y botón «para siempre»; el «while», en NetLogo Web, corre de un
tirón sin que se vea el fuego avanzar). Desde el 05-12-2026 el del libro ya lo trae así.
"""
import re, sys

LIBRO = sys.argv[1] if len(sys.argv) > 1 else 'C:/Users/fsancho/Proyectos/NetLogo/Temas/Conjuntos_de_Agentes/modelos/fuego.nlogox'
s = open(LIBRO, 'rb').read().decode('utf-8')

WHILE = '''to propaga
  while [any? patches with [pcolor = red]] [
      ask patches with [pcolor = red] [
        ask neighbors4 with [pcolor = brown] [
          set pcolor red ]
        set pcolor black ] ]
end'''
if WHILE in s:
    s = s.replace(WHILE, '''to propaga
  if not any? patches with [pcolor = red] [ stop ]
  ask patches with [pcolor = red] [
    ask neighbors4 with [pcolor = brown] [
      set pcolor red ]
    set pcolor black ]
end''')
    s = s.replace('forever="false" kind="Observer" width="190">propaga<', 'forever="true" kind="Observer" width="190">propaga<')
assert 'if not any? patches with [pcolor = red] [ stop ]' in s, 'propaga no está en la forma esperada'
assert re.search(r'forever="true"[^>]*>propaga<', s), 'el botón propaga no es «para siempre»'

info = '''<info>## Propagación de fuego por un terreno

Del libro *NetLogo. Una herramienta de modelado* (Juan Carlos García Vázquez y Fernando Sancho Caparrini), capítulo «Conjuntos de agentes».

Analiza cómo influye la densidad de madera seca del terreno en la propagación de un fuego que empieza en el patch central. Verde: madera fresca; marrón: madera seca; rojo: fuego; negro: quemado.

- **%-seco**: la densidad de madera seca.
- **prepara-terreno**: reparte la madera seca al azar y enciende el patch (0, 0).
- **propaga** (botón «para siempre»): en cada vuelta, los patches ardiendo propagan el fuego a sus vecinos con madera seca y se apagan; se detiene solo cuando ya no queda fuego.
- **% madera seca quemada**: el porcentaje de patches quemados.

El código es el del texto, salvo `propaga`: allí el bucle es un `while` dentro del procedimiento; aquí, como se suele hacer en NetLogo, cada llamada da una vuelta, `if … [ stop ]` la detiene cuando no queda fuego y el botón «para siempre» la repite. Así se ve avanzar el fuego también en NetLogo Web, que ejecuta un `while` de una sola vez.</info>'''
s = re.sub(r'<info>.*?</info>', lambda m: info, s, flags=re.S)
assert s.count('<info>') == 1
open('modelos/libro-fuego.nlogox', 'w', encoding='utf-8', newline='').write(s)
print('modelos/libro-fuego.nlogox:', len(s), 'caracteres')
