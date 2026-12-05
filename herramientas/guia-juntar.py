# Junta en una imagen las parejas (y el trío y el cuarteto) de capturas de la guía: guia/img/j-*.png.
# Markdeep descoloca dos imágenes en la misma línea. Uso: python herramientas/guia-juntar.py (desde la raíz del proyecto),
# después de herramientas/guia-capturas.mjs.
from PIL import Image

I, C = 'guia/img/', 'capturas/'


def junta(fs, salida, cols=None, alto=700, hueco=24, corte=None):
    ims = [Image.open(f).convert('RGB') for f in fs]
    if corte:   # (izquierda, arriba, derecha, abajo), el mismo para todas
        ims = [im.crop(corte) for im in ims]
    ims = [im.resize((round(im.width * alto / im.height), alto), Image.LANCZOS) for im in ims]
    cols = cols or len(ims)
    filas = [ims[i:i + cols] for i in range(0, len(ims), cols)]
    ancho = max(sum(i.width for i in f) + hueco * (len(f) - 1) for f in filas)
    out = Image.new('RGB', (ancho, len(filas) * alto + hueco * (len(filas) - 1)), 'white')
    y = 0
    for f in filas:
        x = 0
        for im in f:
            out.paste(im, (x, y))
            x += im.width + hueco
        y += alto + hueco
    out.save(salida, optimize=True)
    print(salida, out.size)


junta([I + 'c-pestanas.png', I + 'c-pestanas-parametros.png'], I + 'j-pestanas.png')
junta([I + 'c-desplegables.png', I + 'c-desplegables-plegado.png'], I + 'j-desplegables.png')
junta([I + 'c-barras-plegada.png', I + 'c-barras-desplazada.png'], I + 'j-barras.png')
junta([I + 'a-simulacion.png', I + 'a-parametros.png'], I + 'j-aspectos.png')
junta([C + 'paneles-codigo.png', C + 'paneles-fijado.png'], I + 'j-paneles.png')
junta([C + 'tema-pizarra.png', C + 'tema-codice.png', C + 'tema-alto-contraste.png'], I + 'j-temas.png')
junta([C + 'familia-plano.png', C + 'familia-tactil.png', C + 'familia-clasico.png', C + 'familia-consola.png'],
      I + 'j-familias.png', cols=2)
# la salida como tabla: capturas de herramientas/pruebas/tabla.mjs (copiadas a capturas/), sin el margen vacío
junta([C + 'tabla-foto.png', C + 'tabla-registro.png'], I + 'j-tabla.png', corte=(20, 10, 925, 745))
