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

# Abertura do Android (ícones "any" do app): igual à tela de carregamento do app, a foto em círculo com
# anel dourado fino sobre fundo transparente; o Android pinta o fundo com background_color do manifesto.
def abertura(tam=512, diametro=0.8, folga=4 / 132, anel=1.5 / 132, ouro=(168, 122, 51)):
    k = 4; T = tam * k
    im = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = int(T * diametro)
    f = foto.resize((d, d), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (d, d), 0)
    ImageDraw.Draw(m).ellipse((0, 0, d - 1, d - 1), fill=255)
    o = (T - d) // 2
    im.paste(f, (o, o), m)
    e = d * (folga + anel / 2)   # o anel fica do lado de fora da folga
    ImageDraw.Draw(im).ellipse((o - e, o - e, o + d + e, o + d + e), outline=ouro + (255,), width=max(1, int(d * anel)))
    return im.resize((tam, tam), Image.LANCZOS)

# O app usa só estes como "any" no manifesto (o Android escolhe um deles para a abertura);
# icon-192/512 continuam quadrados para a agenda, favicon e notificações.
abertura(512).save(f'{saida}/abertura-512.png', optimize=True)
abertura(192).save(f'{saida}/abertura-192.png', optimize=True)
