"""Los modelos del libro para incrustar en él (decidido con el autor el 05-12-2026): de cada .nlogox del libro (que
solo se LEE) sale modelos/libro-<nombre>.nlogox con la Información en español y, con --publicar, su página incrustada
publicados/libro-<nombre>-incrustada.html y el cartel publicados/libro-<nombre>-cartel.png (la imagen que el libro
muestra antes de cargarla).

Los de «Propuesta de proyectos» van con el código oculto ('codigo': 'oculto'): esos proyectos piden al lector que
programe el modelo, y su Información dice qué es y los controles, no cómo está programado. Ojo: oculto no es secreto,
el modelo va en texto dentro del HTML (<script type="text/nlogo">), como en toda página de NetLogo Web.

Componentes (pedidos por el autor el 05-12-2026): 'interfaz' se mezcla con la nota @interfaz al publicar (opciones de
las gráficas, aspectos, tablas de agentes); 'nota' añade a la copia (no al modelo del libro) una nota que hace de sitio
para la tabla de agentes.

Uso: python herramientas/libro.py [nombres…] [--publicar]      (sin nombres: todos los de MODELOS)
Necesita estilizados/abrir.html (node herramientas/rehacer.mjs estilizados/abrir.html).
"""
import json, re, subprocess, sys

LIBRO = 'C:/Users/fsancho/Proyectos/NetLogo/'
CREDITO = ('Del libro *NetLogo. Una herramienta de modelado* (Juan Carlos García Vázquez y Fernando Sancho Caparrini), '
           'capítulo «{cap}».')

MODELOS = {
    'fuego': {
        'fuente': 'Temas/Conjuntos_de_Agentes/modelos/fuego.nlogox', 'cap': 'Conjuntos de agentes',
        'titulo': 'Propagación de fuego', 'al_abrir': 'prepara-terreno',
        'info': '''Analiza cómo influye la densidad de madera seca del terreno en la propagación de un fuego que empieza en el patch central. Verde: madera fresca; marrón: madera seca; rojo: fuego; negro: quemado.

- **%-seco**: la densidad de madera seca.
- **prepara-terreno**: reparte la madera seca al azar y enciende el patch (0, 0).
- **propaga** (botón «para siempre»): en cada vuelta, los patches ardiendo propagan el fuego a sus vecinos con madera seca y se apagan; se detiene solo cuando ya no queda fuego.
- **% madera seca quemada**: el porcentaje de patches quemados.'''},
    'rumor': {
        'fuente': 'Temas/Conjuntos_de_Agentes/modelos/rumor.nlogox', 'cap': 'Conjuntos de agentes',
        'titulo': 'Propagación de mensajes entre individuos', 'al_abrir': 'prepara-mundo',
        'interfaz': {'controles': {'plot:Nº de portadores del mensaje': {'graf': {'cruz': True, 'ultimo': True}}}},
        'info': '''Analiza la rapidez con la que se difunde un mensaje en una población que se mueve al azar. Azul: individuos sin el mensaje; rojo: los que lo llevan.

- **Poblacion**: el número de individuos.
- **prepara-mundo**: reparte los individuos al azar y da el mensaje a uno de ellos.
- **propaga** (botón «para siempre»): en cada paso, cada individuo se mueve a un patch vecino y los que llevan el mensaje se lo pasan a los que comparten su patch; se detiene cuando todos lo tienen.
- **Nº de portadores del mensaje**: cuántos lo llevan en cada paso. Fíjate en la forma de la curva: es muy característica de este tipo de procesos.'''},
    'vida': {
        'fuente': 'Temas/Conjuntos_de_Agentes/modelos/vida.nlogox', 'cap': 'Conjuntos de agentes',
        'titulo': 'El juego de la vida', 'al_abrir': 'setup',
        'info': '''El juego de la vida de Conway: un juego de cero jugadores, sin azar, cuya evolución depende solo del estado inicial. Cada patch es una célula viva (blanco) o muerta (negro). En cada paso, todas cambian a la vez según sus 8 vecinas:

- una célula muerta con exactamente 3 vecinas vivas nace;
- una viva con 2 o 3 vecinas vivas sigue viva; las demás mueren o siguen muertas.

El mundo es finito, pero sin bordes: lo que sale por un lado entra por el opuesto.

- **densidad-inicial**: el porcentaje de células vivas al empezar.
- **setup**: enciende células al azar con esa densidad.
- **go** (botón «para siempre»): un paso. Cada célula guarda en `sc` su estado siguiente, mirando el actual de sus vecinas, y luego todas lo toman a la vez.
- **ticks**: los pasos dados.'''},
    'fuerte': {
        'fuente': 'Temas/Conjuntos_de_Agentes/modelos/fuerte.nlogox', 'cap': 'Conjuntos de agentes',
        'titulo': 'Juego del más fuerte', 'al_abrir': 'setup',
        'nota': '<note x="550" y="30" backgroundDark="0" fontSize="11" width="288" markdown="false" height="298" '
                'textColorDark="-1" textColorLight="-16777216" backgroundLight="0">jugadores</note>',
        'interfaz': {'controles': {'textBox:#0': {'agentes': {
            'de': 'turtles', 'cols': 'who\nfuerza | barra\nha-jugado?\nmuerta?', 'orden': '-fuerza', 'dec': 0}, 'letra': 88}}},
        'info': '''Unos jugadores se mueven al azar y se enfrentan con los que encuentran cerca. Cada uno tiene una fuerza, de 0 a 99, que lleva como etiqueta (los más fuertes son también más grandes). En cada enfrentamiento cada uno saca un número al azar menor que su fuerza y pierde el que saca menos: suele ganar el más fuerte, pero no siempre.

- **num-jugadores**: cuántos jugadores empiezan.
- **setup**: crea los jugadores en sitios al azar, cada uno con su fuerza.
- **juego** (botón «para siempre»): en cada turno, cada jugador se mueve a un patch vecino; los que tienen a otro a menos de 1 juegan con uno que aún no haya jugado ese turno, y el que pierde muere. Se detiene cuando queda uno.
- **jugadores**: cuántos quedan.

La tabla de la derecha muestra cada jugador con su fuerza y sus dos marcas de cada turno: `ha-jugado?` (ya se ha enfrentado en este turno) y `muerta?` (ha perdido y desaparecerá al acabar el turno). Empieza ordenada por fuerza, de mayor a menor; un clic en un título la ordena por esa columna, y un clic en una fila señala ese jugador en el mundo.'''},
    'automata': {
        'fuente': 'Temas/Proyectos/modelos/automata.nlogox', 'cap': 'Propuesta de proyectos', 'codigo': 'oculto',
        'titulo': 'Autómata celular elemental', 'al_abrir': 'setup-single',
        'interfaz': {'aspectos': {'slider:regla': {'tipo': 'pasos'}}},
        'info': '''Un autómata celular unidimensional: una fila de celdas, cada una en uno de dos estados (verde o negro), que cambian todas a la vez según su estado y el de sus dos vecinas. Cada una de las 256 reglas elementales se identifica con un número de 0 a 255. Cada fila del mundo es un instante, el primero arriba; al llegar abajo, el dibujo sube.

- **regla**: el número de la regla elemental: con − y + (mantenidos, corren) o con un clic en el número para escribirlo.
- **densidad**: el porcentaje de celdas encendidas al empezar con **setup random**.
- **setup single**: empieza con una sola celda encendida, en el centro.
- **setup random**: empieza con celdas encendidas al azar, con esa densidad.
- **go** (botón «para siempre»): calcula una fila tras otra.'''},
    'axelrod': {
        'fuente': 'Temas/Proyectos/modelos/axelrod.nlogox', 'cap': 'Propuesta de proyectos', 'codigo': 'oculto',
        'titulo': 'Diseminación cultural de Axelrod', 'al_abrir': 'setup',
        'info': '''El modelo de Axelrod (1997) sobre la persistencia de la diversidad cultural: si al relacionarse las personas tienden a parecerse, ¿por qué no desaparecen las diferencias culturales? Cada patch es un individuo con una cultura formada por varios rasgos; al interactuar con un vecino, cuanto más se parecen, más probable es que se parezcan aún más. El color de cada patch resume su cultura.

- **F**: el número de rasgos de cada cultura.
- **q**: el número de valores posibles de cada rasgo.
- **setup**: da a cada individuo una cultura al azar.
- **go** (botón «para siempre»): hace interactuar a los individuos; se detiene cuando ya no puede cambiar nada.
- **culturas distintas**: cuántas culturas diferentes quedan.'''},
    'mayoria': {
        'fuente': 'Temas/Proyectos/modelos/mayoria.nlogox', 'cap': 'Propuesta de proyectos', 'codigo': 'oculto',
        'titulo': 'La regla de la mayoría', 'al_abrir': 'setup',
        'info': '''Un problema de clasificación de mayorías: una población en la que cada individuo (un patch) tiene una de dos opiniones, azul o verde, repartidas al azar. En cada paso, todos a la vez, cada uno adopta la opinión mayoritaria entre la suya y la de sus 8 vecinos. ¿Llega la población a la opinión que era mayoritaria al principio?

- **opinion-azul**: el porcentaje de individuos con la opinión azul al empezar.
- **setup**: reparte las opiniones al azar.
- **go** (botón «para siempre»): un paso; se detiene cuando ya nadie cambia de opinión.
- **% opinión azul**: el porcentaje de individuos con la opinión azul.'''},
    'bml': {
        'fuente': 'Temas/Proyectos/modelos/bml.nlogox', 'cap': 'Propuesta de proyectos', 'codigo': 'oculto',
        'titulo': 'Tráfico BML', 'al_abrir': 'setup',
        'interfaz': {'controles': {'plot:velocidad': {'graf': {'media': 10, 'ultimo': True, 'cruz': True}}}},
        'info': '''El modelo de tráfico de Biham, Middleton y Levine (1992): coches rojos que van hacia el norte y azules que van hacia el este, en un mundo cerrado en ambas direcciones (un toro). En cada paso avanzan, primero los rojos y después los azules, los que tienen libre el patch de delante. Según la densidad de coches, el tráfico fluye o se atasca del todo.

- **p**: la densidad de coches (la probabilidad de que cada patch empiece con uno, de cualquiera de los dos colores).
- **setup**: coloca los coches al azar.
- **go** (botón «para siempre»): un paso.
- **velocidad v(t)**: la proporción de coches que se han movido en el último paso; la gráfica, su evolución, con su media de los últimos 10 pasos (en trazo suave) y el último valor.'''},
}

WHILE_FUEGO = '''to propaga
  while [any? patches with [pcolor = red]] [
      ask patches with [pcolor = red] [
        ask neighbors4 with [pcolor = brown] [
          set pcolor red ]
        set pcolor black ] ]
end'''


def modelo(n, m):
    s = open(LIBRO + m['fuente'], 'rb').read().decode('utf-8')
    if n == 'fuego':
        # el «while» del texto, en NetLogo Web, corre de un tirón sin que se vea el fuego avanzar; el libro ya lo
        # trae como «if … [ stop ]» con botón «para siempre» desde el 05-12-2026 (por si volviera)
        if WHILE_FUEGO in s:
            s = s.replace(WHILE_FUEGO, '''to propaga
  if not any? patches with [pcolor = red] [ stop ]
  ask patches with [pcolor = red] [
    ask neighbors4 with [pcolor = brown] [
      set pcolor red ]
    set pcolor black ]
end''').replace('forever="false" kind="Observer" width="190">propaga<', 'forever="true" kind="Observer" width="190">propaga<')
        assert 'if not any? patches with [pcolor = red] [ stop ]' in s, 'propaga no está en la forma esperada'
    info = '<info>## ' + m['titulo'] + '\n\n' + CREDITO.format(cap=m['cap']) + '\n\n' + m['info'] + '</info>'
    assert s.count('<info>') == 1, 'sin <info> (o con más de una)'
    if m.get('nota'):
        assert s.count('</widgets>') == 1
        s = s.replace('</widgets>', '  ' + m['nota'] + '\n  </widgets>')
    s = re.sub(r'<info>.*?</info>', lambda _: info, s, flags=re.S)
    salida = 'modelos/libro-' + n + '.nlogox'
    open(salida, 'w', encoding='utf-8', newline='').write(s)
    print(salida + ':', len(s), 'caracteres')
    return salida


def publicar(n, m, nlogox):
    orden = ['node', 'herramientas/publicar.mjs', 'estilizados/abrir.html', nlogox,
             'publicados/libro-' + n + '-incrustada.html', '--tema', 'Códice', '--titulo', m['titulo'], '--sin-ticks',
             '--incrustada', '--al-abrir', m['al_abrir'], '--cartel', 'publicados/libro-' + n + '-cartel.png']
    if m.get('codigo'):
        orden += ['--codigo', m['codigo']]
    if m.get('interfaz'):
        orden += ['--interfaz', json.dumps(m['interfaz'], ensure_ascii=False)]
    r = subprocess.run(orden, capture_output=True, text=True, encoding='utf-8')
    print('\n'.join(l for l in (r.stdout + r.stderr).splitlines() if not l.startswith('{') and 'accessibility' not in l))
    if r.returncode:
        sys.exit('FALLO al publicar ' + n)


args = [a for a in sys.argv[1:] if not a.startswith('--')]
for n in args or list(MODELOS):
    if n not in MODELOS:
        sys.exit('no hay un modelo «' + n + '»; los que hay: ' + ', '.join(MODELOS))
    f = modelo(n, MODELOS[n])
    if '--publicar' in sys.argv:
        publicar(n, MODELOS[n], f)
