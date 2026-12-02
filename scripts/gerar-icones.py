# Gera os ícones do app a partir de public/app/assets/carol.jpg (rodar na raiz: python3 scripts/gerar-icones.py public/app/icons).
# A foto é um círculo (fundo escuro) com cantos de outra cor: o círculo é recortado com borda suave sobre um fundo
# da mesma cor escura, um pouco menor e mais para baixo, para a cabeça ficar com espaço acima e fora do contorno dourado.
import sys
from PIL import Image, ImageDraw, ImageFilter
saida = sys.argv[1]
foto = Image.open('public/app/assets/carol.jpg').convert('RGB')
FUNDO = (24, 16, 20)       # cor do fundo da foto, ao redor dela
OURO = (214, 173, 98)

def icone(tam, raio_canto, inset, espessura, escala=0.98, descer=0.075):
    k = 4; T = tam * k
    im = Image.new('RGB', (T, T), FUNDO)
    d = int(T * escala)
    f = foto.resize((d, d), Image.LANCZOS)
    m = Image.new('L', (d, d), 0)
    ImageDraw.Draw(m).ellipse((d * 0.02, d * 0.02, d * 0.98, d * 0.98), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(d * 0.025))   # borda suave: o círculo se funde no fundo
    im.paste(f, ((T - d) // 2, int(T * descer) + (T - d) // 2), m)
    dr = ImageDraw.Draw(im)
    i = inset * T
    dr.rounded_rectangle((i, i, T - i, T - i), radius=max(1, (raio_canto - inset) * T), outline=OURO, width=int(espessura * T))
    return im.resize((tam, tam), Image.LANCZOS)

# iPhone e "any": o iOS recorta com cantos de ~22,5%; o contorno acompanha essa forma por dentro.
for tam, nome in [(180, 'apple-touch-icon'), (192, 'icon-192'), (512, 'icon-512')]:
    icone(tam, raio_canto=0.225, inset=0.025, espessura=0.022).save(f'{saida}/{nome}.png', optimize=True)
# Android (maskable): só ~85% do centro aparece; foto um pouco menor para a cabeça não encostar no contorno.
icone(512, raio_canto=0.265, inset=0.095, espessura=0.02, escala=0.86, descer=0.06).save(f'{saida}/maskable-512.png', optimize=True)
