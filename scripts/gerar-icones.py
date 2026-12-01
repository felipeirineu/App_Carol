# Gera os ícones do app a partir de public/app/assets/carol.jpg (rodar na raiz: python3 scripts/gerar-icones.py public/app/icons).
import sys
from PIL import Image, ImageDraw
saida = sys.argv[1]
foto = Image.open('public/app/assets/carol.jpg').convert('RGB')
OURO = (214, 173, 98)

def icone(tam, raio_canto, inset, espessura, escala_foto=1.0):
    k = 4; T = tam * k
    f = foto.resize((int(T * escala_foto), int(T * escala_foto)), Image.LANCZOS)
    im = Image.new('RGB', (T, T), (18, 13, 15))
    im.paste(f, ((T - f.width) // 2, (T - f.height) // 2))
    d = ImageDraw.Draw(im)
    i = inset * T; w = espessura * T
    d.rounded_rectangle((i, i, T - i, T - i), radius=max(1, (raio_canto - inset) * T), outline=OURO, width=int(w))
    return im.resize((tam, tam), Image.LANCZOS)

# iPhone e "any": o iOS recorta com cantos de ~22,5%; o contorno acompanha essa forma por dentro.
for tam, nome in [(180, 'apple-touch-icon'), (192, 'icon-192'), (512, 'icon-512')]:
    icone(tam, raio_canto=0.225, inset=0.025, espessura=0.022).save(f'{saida}/{nome}.png', optimize=True)
# Android (maskable): a forma depende do celular; contorno pensado para o quadrado arredondado (Xiaomi, Samsung).
icone(512, raio_canto=0.265, inset=0.095, espessura=0.02).save(f'{saida}/maskable-512.png', optimize=True)
