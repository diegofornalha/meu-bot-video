"""prep.py — fabrica as texturas de papel do motor "Colagem de papel" (assets/*.png, *.jpg, letras.json).

Tudo o que o filme mostra é papel: este script desenha as peças ANTES do filme (o main.js só as pendura na parede).
  retícula de jornal a 45 graus · borda rasgada por ruído · recorte a tesoura com margem creme · letras de bilhete ·
  formas vermelhas · o dono (de costas) e os agentes azuis, como bonecos articulados de papel.

Uso (da pasta do motor):   <python com numpy, opencv e pillow> tools/prep.py [parte ...] [--fotos <pasta>]
  partes: base letras formas dono agente jornal fotos folha   (sem nada = todas)
  --fotos: pasta com as fotos originais do Wikimedia Commons (nomes e créditos no CREDITS). Sem ela, a parte "fotos" é
           pulada e os PNGs já versionados em assets/ continuam valendo.
"""
import sys, os, json, math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__)); MOTOR = os.path.dirname(AQUI)
SAIDA = os.path.join(MOTOR, 'assets'); FONTES = os.path.join(MOTOR, 'fonts'); os.makedirs(SAIDA, exist_ok=True)
args = sys.argv[1:]; PASTA_FOTOS = None
if '--fotos' in args: i = args.index('--fotos'); PASTA_FOTOS = args[i + 1]; del args[i:i + 2]
PARTES = set(args)
quer = lambda p: not PARTES or p in PARTES

# ——— paleta do STYLE.md (RGB) ———
CREME = (236, 228, 210); FIBRA = (241, 234, 219); TINTA = (26, 23, 22); VERMELHO = (196, 26, 24); AZUL = (31, 111, 235)
JORNAL = (226, 217, 196); BRANCO = (250, 248, 242)

# ——— ruído, papel, rasgo, tesoura, retícula ———
def ruido(h, w, oitavas, semente):
    """ruído suave em −1..1: soma de grades aleatórias ampliadas (oitavas = [(tamanho da célula em px, peso)])"""
    r = np.random.default_rng(semente); o = np.zeros((h, w), np.float32); tot = 0
    for cel, peso in oitavas:
        g = r.uniform(-1, 1, (max(2, int(h / cel) + 3), max(2, int(w / cel) + 3))).astype(np.float32)
        o += peso * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); tot += peso
    return o / tot

def papel(cor, h, w, semente, forca=1.0):
    """folha de papel: cor chapada + manchas largas + grão + fibras curtas"""
    r = np.random.default_rng(semente)
    m = ruido(h, w, [(170, 1), (55, .5)], semente + 1) * 5.5 * forca + r.normal(0, 2.0 * forca, (h, w)).astype(np.float32)
    fib = np.zeros((h, w), np.float32)
    for _ in range(int(h * w / 7000)):
        x, y = r.uniform(0, w), r.uniform(0, h); a = r.uniform(0, math.pi); L = r.uniform(10, 38)
        cv2.line(fib, (int(x), int(y)), (int(x + L * math.cos(a)), int(y + L * math.sin(a))), float(r.choice([-1, 1]) * r.uniform(3, 8)), 1, cv2.LINE_AA)
    m += cv2.GaussianBlur(fib, (0, 0), .7) * forca
    return np.asarray(cor, np.float32)[None, None, :] + m[..., None] * np.array([1, 1, .93], np.float32)

def rasgo(h, w, semente, amp=15, margem=24, largo=0.0):
    """borda rasgada: devolve (alfa 0..255, filete 0..1). O filete é a fibra clara que aparece onde o papel rasgou."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy))
    n = ruido(h, w, [(70, 1), (24, .55), (9, .3), (4, .12)], semente)
    if largo: n = n * .6 + ruido(h, w, [(min(h, w) / 2.2, 1)], semente + 9) * largo
    e = d - margem - amp * (n + .35) * 1.6
    alfa = np.clip(e * 1.5 + .5, 0, 1)
    fil = np.clip(1 - e / (7 + 5 * (ruido(h, w, [(12, 1)], semente + 5) + 1)), 0, 1) * (e > 0)
    return (alfa * 255).astype(np.uint8), fil.astype(np.float32)

def com_filete(rgb, fil, forca=.9):
    return rgb * (1 - fil[..., None] * forca) + np.asarray(FIBRA, np.float32) * fil[..., None] * forca

def tesoura(masc, margem=13, faceta=3.2, semente=0):
    """recorte a tesoura: o contorno da figura afastado de `margem` px e facetado (cortes retos)."""
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * margem + 1, 2 * margem + 1)); g = cv2.dilate(masc, k)
    cs, _ = cv2.findContours(g, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); o = np.zeros_like(masc)
    for c in cs:
        if cv2.contourArea(c) > 400: cv2.fillPoly(o, [cv2.approxPolyDP(c, faceta, True)], 255, cv2.LINE_AA)
    return o

def reticula(g, passo=8.0, ang=45.0, S=3):
    """retícula de jornal: g = luminância 0..1 (1 = branco) → cobertura de tinta 0..1, pontos numa grade a `ang` graus."""
    h, w = g.shape; yy, xx = (np.mgrid[0:h * S, 0:w * S].astype(np.float32) + .5) / S
    a = math.radians(ang); u = (xx * math.cos(a) + yy * math.sin(a)) / passo; v = (-xx * math.sin(a) + yy * math.cos(a)) / passo
    tela = .5 + .25 * (np.cos(2 * np.pi * u) + np.cos(2 * np.pi * v))
    G = cv2.resize(g.astype(np.float32), (w * S, h * S), interpolation=cv2.INTER_LINEAR)
    return cv2.resize((G < tela).astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)

def impresso(g, semente, passo=8.0, fundo=JORNAL, forca=.93):
    """foto em cinza (0..1) impressa em retícula preta sobre papel de jornal → RGB float"""
    h, w = g.shape; t = reticula(g, passo) * forca
    return papel(fundo, h, w, semente, .8) * (1 - t[..., None]) + np.asarray(TINTA, np.float32) * t[..., None]

def salva(nome, rgb, alfa=None, cores=0):
    """grava assets/<nome>.png (RGBA) ou .jpg (sem alfa). O RGB das áreas transparentes fica com a cor do papel (sem franja escura)."""
    rgb = np.clip(rgb, 0, 255).astype(np.uint8)
    if alfa is None:
        Image.fromarray(rgb).save(os.path.join(SAIDA, nome + '.jpg'), quality=90); return
    ys, xs = np.where(alfa > 8)
    if len(ys):                                             # apara a sobra transparente
        y0, y1, x0, x1 = max(0, ys.min() - 2), min(alfa.shape[0], ys.max() + 3), max(0, xs.min() - 2), min(alfa.shape[1], xs.max() + 3)
        rgb, alfa = rgb[y0:y1, x0:x1], alfa[y0:y1, x0:x1]
    fora = alfa < 128                                       # sangra a cor da borda para fora (o filtro linear não puxa preto)
    if fora.any() and (~fora).any():
        ch = [cv2.inpaint(rgb[..., c], fora.astype(np.uint8) * 255, 2, cv2.INPAINT_NS) if fora.mean() < .5 else rgb[..., c] for c in range(3)]
        b = cv2.blur(np.dstack(ch).astype(np.float32) * (~fora)[..., None], (15, 15)) / np.maximum(cv2.blur((~fora).astype(np.float32), (15, 15)), 1e-3)[..., None]
        rgb = np.where(fora[..., None], np.where(b.sum(2, keepdims=True) > 1, b, rgb), rgb).astype(np.uint8)
    im = Image.fromarray(np.dstack([rgb, alfa]))
    if cores: im = im.quantize(cores, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    im.save(os.path.join(SAIDA, nome + '.png'), optimize=True)
    print(f'  {nome}.png {im.size[0]}x{im.size[1]}')

def fonte(arq, tam, peso=None, largura=None):
    f = ImageFont.truetype(os.path.join(FONTES, arq), tam)
    if peso is not None:
        try:
            eixos = f.get_variation_axes(); f.set_variation_by_axes([peso if e['name'] in (b'Weight', 'Weight') else (largura or e['default']) for e in eixos])
        except Exception: pass
    return f
SERIFA = lambda t: fonte('IBMPlexSerif-SemiBold.ttf', t)
DECO = lambda t: fonte('Limelight-Regular.ttf', t)
GROT = lambda t: fonte('Archivo.ttf', t, 800)
COND = lambda t: fonte('BarlowCondensed-Bold.ttf', t)

def poli(masc, pts, v=255): cv2.fillPoly(masc, [np.asarray(pts, np.float32).round().astype(np.int32)], v, cv2.LINE_AA)
def curva(pts, n=14):
    """Catmull-Rom fechada passando pelos pontos (contorno arredondado)"""
    p = np.asarray(pts, np.float32); N = len(p); o = []
    for i in range(N):
        p0, p1, p2, p3 = p[(i - 1) % N], p[i], p[(i + 1) % N], p[(i + 2) % N]
        for k in range(n):
            t = k / n; o.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return np.array(o)
def torto(pts, semente, j=5):
    r = np.random.default_rng(semente); return np.asarray(pts, np.float32) + r.uniform(-j, j, (len(pts), 2))

# ============================================================ base: relevo e padrões lisos
if quer('base'):
    print('base')
    # relevo de fibra (bump), ladrilhável: ruído gerado com as bordas emendadas
    n = 512; r = np.random.default_rng(3); b = r.normal(0, 1, (n, n)).astype(np.float32)
    fib = np.zeros((n, n), np.float32)
    for _ in range(900):
        x, y = r.uniform(0, n), r.uniform(0, n); a = r.uniform(0, math.pi); L = r.uniform(14, 60); v = float(r.uniform(.6, 1.6) * r.choice([-1, 1]))
        for ox in (-n, 0, n):
            for oy in (-n, 0, n): cv2.line(fib, (int(x + ox), int(y + oy)), (int(x + ox + L * math.cos(a)), int(y + oy + L * math.sin(a))), v, 1, cv2.LINE_AA)
    def emenda(a, s): return cv2.GaussianBlur(np.tile(a, (3, 3)), (0, 0), s)[n:2 * n, n:2 * n]
    rel = emenda(b, 1.1) * 1.4 + emenda(b, 5) * 5 + emenda(b, 22) * 16 + emenda(fib, .8) * 1.3
    rel = (rel - rel.min()) / (rel.max() - rel.min())
    Image.fromarray((rel * 255).astype(np.uint8)).save(os.path.join(SAIDA, 'fibra.png'), optimize=True)
    # padrões lisos para as peças impressas na hora (cartões, balões, tiras): creme, preto, vermelho, azul, branco de carta
    for nome, cor, f in [('liso-creme', CREME, 1), ('liso-preto', TINTA, .55), ('liso-vermelho', VERMELHO, .9), ('liso-azul', AZUL, .7), ('liso-jornal', JORNAL, 1)]:
        p = papel(cor, n, n, hash(nome) % 1000, f); k = 40                # emenda as bordas com um degradê cruzado
        for ax in (0, 1):
            q = np.roll(p, n // 2, ax); wv = np.clip(np.abs(np.arange(n) - n / 2) / k, 0, 1); wv = wv[:, None, None] if ax == 0 else wv[None, :, None]
            p = q * wv + np.roll(q, -n // 2 + 7, 1 - ax)[::1] * (1 - wv) if False else q * wv + np.asarray(cor, np.float32) * (1 - wv)
        salva(nome, p)
    # retalhos lisos rasgados (creme, vermelho, preto) em três feitios
    for nome, cor, (h, w), sem, lg in [('creme-a', CREME, (760, 1150), 11, .5), ('creme-b', CREME, (1100, 820), 12, .7), ('creme-c', CREME, (900, 980), 13, .9),
                                        ('vermelho-a', VERMELHO, (700, 1050), 21, .7), ('vermelho-b', VERMELHO, (1000, 760), 22, .9), ('vermelho-c', VERMELHO, (560, 620), 23, .6),
                                        ('preto-a', (38, 34, 32), (640, 900), 31, .6)]:
        al, fil = rasgo(h, w, sem, amp=17, margem=30, largo=lg * 14 / 17)
        salva(nome, com_filete(papel(cor, h, w, sem, 1), fil, .85 if cor != CREME else .5), al, 128)
    # fita vermelha rasgada (duas em X riscam o que é ruim)
    h, w = 210, 1000; al, fil = rasgo(h, w, 42, amp=9, margem=16); salva('fita', com_filete(papel(VERMELHO, h, w, 41), fil, .8), al, 64)

# ============================================================ letras de bilhete (atlas)
GLIFOS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ÁÀÂÃÉÊÍÓÔÕÚÇ$:,.!?%-/'
JEITOS = [  # (fonte, cor da letra, cor do papel) — os 6 jeitos do STYLE.md, nesta ordem
    (SERIFA, TINTA, CREME), (GROT, CREME, TINTA), (COND, CREME, VERMELHO), (DECO, TINTA, JORNAL), (COND, CREME, (34, 30, 29)), (GROT, VERMELHO, CREME)]
if quer('letras'):
    print('letras')
    ALT = 150; LARG_ATLAS = 2048; x = y = 0; tiles = []; mapa = {}
    for j, (F, cor, fundo) in enumerate(JEITOS):
        f = F(int(ALT * (.74 if F in (COND,) else .62))); asc, desc = f.getmetrics(); mapa[j] = {}
        for gi, ch in enumerate(GLIFOS):
            x0, y0, x1, y1 = f.getbbox(ch); lg = x1 - x0; pequeno = ch in ',.:-'
            w = max(int(ALT * (.36 if pequeno else .56)), lg + int(ALT * .30)); h = ALT
            r = np.random.default_rng(1000 * j + gi)
            p = papel(fundo, h, w, 500 + 97 * j + gi, .9)
            im = Image.fromarray(np.clip(p, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
            cx0, cy0, cx1, cy1 = f.getbbox('H'); base = (h + (cy1 - cy0)) / 2 - cy1 + r.uniform(-4, 4)      # todas na mesma linha de base
            d.text(((w - lg) / 2 - x0 + r.uniform(-3, 3), base), ch, font=f, fill=cor)
            m = np.zeros((h, w), np.uint8); q = 7
            poli(m, torto([(q, q), (w - q, q), (w - q, h - q), (q, h - q)], 2000 * j + gi, 6))
            tiles.append((j, ch, np.array(im), m, w, h))
    linhas = []; x = 0; y = 0
    for j, ch, im, m, w, h in tiles:
        if x + w > LARG_ATLAS: x = 0; y += ALT
        mapa[j][ch] = [x, y, w, h]; linhas.append((x, y, im, m)); x += w
    H = y + ALT; atlas = np.zeros((H, LARG_ATLAS, 3), np.float32) + 128; alfa = np.zeros((H, LARG_ATLAS), np.uint8)
    for x, y, im, m in linhas: atlas[y:y + im.shape[0], x:x + im.shape[1]] = im; alfa[y:y + m.shape[0], x:x + m.shape[1]] = m
    # não usa o apara do salva(): as coordenadas do mapa são do atlas inteiro
    rgb = np.clip(atlas, 0, 255).astype(np.uint8)
    for (x, y, im, m) in linhas:                                # sangra a cor do papel dentro da própria célula
        cel = rgb[y:y + im.shape[0], x:x + im.shape[1]]; cel[m < 128] = im[m > 200].mean(0).astype(np.uint8)
    Image.fromarray(np.dstack([rgb, alfa])).quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(SAIDA, 'letras.png'), optimize=True)
    json.dump({'largura': LARG_ATLAS, 'altura': H, 'celula': ALT, 'jeitos': [mapa[j] for j in range(len(JEITOS))]}, open(os.path.join(SAIDA, 'letras.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'  letras.png {LARG_ATLAS}x{H}, {len(tiles)} letras')

# ============================================================ formas de papel (vermelhas na dor; relógio; lua)
if quer('formas'):
    print('formas')
    def forma(nome, pts, h, w, sem, cor=VERMELHO, j=6, cores=64):
        m = np.zeros((h, w), np.uint8); poli(m, torto(pts, sem, j)); salva(nome, papel(cor, h, w, sem + 1, 1), m, cores)
    forma('seta', [(260, 20), (500, 300), (352, 288), (362, 740), (158, 736), (168, 294), (20, 306)], 760, 520, 5, j=7)
    forma('raio', [(300, 15), (70, 400), (215, 394), (120, 745), (410, 300), (256, 306), (390, 20)], 760, 460, 7)
    # anel: o "círculo de caneta" em papel
    h, w = 640, 820; t = np.linspace(0, 2 * np.pi, 80, endpoint=False); r = np.random.default_rng(61)
    n1 = cv2.GaussianBlur(r.normal(0, 1, (1, 80)).astype(np.float32), (0, 0), 3)[0] * 60; n2 = cv2.GaussianBlur(r.normal(0, 1, (1, 80)).astype(np.float32), (0, 0), 3)[0] * 50
    m = np.zeros((h, w), np.uint8)
    poli(m, np.stack([w / 2 + (w / 2 - 34 + n1) * np.cos(t), h / 2 + (h / 2 - 34 + n1) * np.sin(t)], 1))
    poli(m, np.stack([w / 2 + (w / 2 - 92 + n2) * np.cos(t), h / 2 + (h / 2 - 88 + n2) * np.sin(t)], 1), 0)
    salva('anel', papel(VERMELHO, h, w, 63), m, 64)
    # relógio: mostrador creme com traços e números; ponteiros à parte (giram no filme)
    s = 900; c = s / 2; im = Image.fromarray(np.clip(papel(CREME, s, s, 91), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); F = SERIFA(104)
    d.ellipse((30, 30, s - 30, s - 30), outline=TINTA, width=20); d.ellipse((62, 62, s - 62, s - 62), outline=TINTA, width=4)
    for i in range(60):
        a = i * math.pi / 30; r0 = c - (118 if i % 5 == 0 else 92)
        d.line((c + r0 * math.sin(a), c - r0 * math.cos(a), c + (c - 74) * math.sin(a), c - (c - 74) * math.cos(a)), fill=TINTA, width=13 if i % 5 == 0 else 4)
    for i in range(1, 13):
        a = i * math.pi / 6; tx = str(i); x0, y0, x1, y1 = F.getbbox(tx); d.text((c + (c - 200) * math.sin(a) - (x0 + x1) / 2, c - (c - 200) * math.cos(a) - (y0 + y1) / 2), tx, font=F, fill=TINTA)
    d.ellipse((c - 30, c - 30, c + 30, c + 30), fill=TINTA)
    t = np.linspace(0, 2 * np.pi, 30, endpoint=False); m = np.zeros((s, s), np.uint8); poli(m, torto(np.stack([c + (c - 6) * np.cos(t), c + (c - 6) * np.sin(t)], 1), 92, 4))
    salva('relogio', np.array(im).astype(np.float32), m, 128)
    forma('ponteiro', [(45, 8), (80, 330), (67, 412), (23, 412), (10, 330)], 420, 90, 93, j=3)                      # dos minutos, vermelho (a urgência)
    forma('ponteiro-h', [(40, 8), (74, 220), (62, 292), (18, 292), (6, 220)], 300, 80, 95, cor=TINTA, j=3)         # das horas, preto
    forma('ponteiro-m', [(45, 8), (80, 330), (67, 412), (23, 412), (10, 330)], 420, 90, 96, cor=TINTA, j=3)        # dos minutos, preto (depois da virada)
    # lua de papel (a noite do alívio) e estrela
    s = 520; t = np.linspace(0, 2 * np.pi, 26, endpoint=False); m = np.zeros((s, s), np.uint8); poli(m, torto(np.stack([s / 2 + (s / 2 - 10) * np.cos(t), s / 2 + (s / 2 - 10) * np.sin(t)], 1), 97, 4))
    lua = papel(BRANCO, s, s, 98, 1.2); cr = ruido(s, s, [(60, 1), (25, .6)], 99)
    lua = lua * (1 - (reticula(.86 + .1 * cr, 9) * .55)[..., None]) + np.asarray(JORNAL, np.float32) * (reticula(.86 + .1 * cr, 9) * .55)[..., None]
    salva('lua', lua, m, 64)

# ============================================================ o dono (de costas, boneco articulado em retícula)
def sombreado(masc, lum, luz=(-.6, -.5), forca=.2, sem=0):
    """luminância com volume: mais clara do lado da luz, dobras suaves"""
    h, w = masc.shape; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = cv2.distanceTransform((masc > 128).astype(np.uint8), cv2.DIST_L2, 5); borda = np.clip(d / 70, 0, 1)
    g = lum * (.72 + .28 * borda) + forca * (luz[0] * (xx / w - .5) + luz[1] * (yy / h - .5)) * 1.6 + ruido(h, w, [(90, 1), (30, .4)], sem) * .07
    return g
if quer('dono'):
    print('dono')
    W, H = 1040, 1500; lum = np.ones((H, W), np.float32); masc = np.zeros((H, W), np.uint8)
    def pinta(pts, v, sem, arred=True, forca=.2):
        m = np.zeros((H, W), np.uint8); poli(m, curva(pts) if arred else pts); g = sombreado(m, v, sem=sem, forca=forca)
        k = (m > 0); lum[k] = g[k]; masc[k] = 255; return m
    # camisa (costas e ombros), colete escuro por cima, colarinho, pescoço, cabeça, orelhas, cabelo
    camisa = pinta([(385, 470), (250, 500), (110, 580), (66, 700), (60, 1000), (120, 1500), (920, 1500), (980, 1000), (974, 700), (930, 580), (790, 500), (655, 470)], .86, 1)
    colete = pinta([(400, 500), (300, 560), (250, 760), (240, 1100), (255, 1500), (785, 1500), (800, 1100), (790, 760), (740, 560), (640, 500), (520, 540)], .30, 2, forca=.12)
    cv2.line(lum, (520, 560), (520, 1500), .16, 5, cv2.LINE_AA)                                             # costura das costas
    for yy_ in (1180, 1210): cv2.line(lum, (300, yy_), (740, yy_ + 6), .14, 6, cv2.LINE_AA)                  # tira do colete
    cv2.rectangle(lum, (488, 1166), (556, 1232), .62, 7, cv2.LINE_AA)                                        # fivela
    for (x0_, x1_) in ((250, 110), (790, 930)):                                                              # dobras da manga
        for k in range(3): cv2.line(lum, (x0_, 640 + k * 90), (int((x0_ + x1_) / 2), 690 + k * 95), .66, 4, cv2.LINE_AA)
    pinta([(430, 380), (425, 500), (615, 500), (610, 380)], .56, 3, arred=False)                             # pescoço
    pinta([(398, 452), (388, 520), (520, 548), (652, 520), (642, 452), (520, 470)], .95, 4, arred=False)     # colarinho
    for cx in (352, 688): pinta([(cx - 30, 250), (cx - 34, 300), (cx - 14, 348), (cx + 22, 340), (cx + 30, 290), (cx + 18, 246)], .60, 5)   # orelhas
    pinta([(520, 60), (410, 88), (356, 190), (350, 300), (384, 400), (450, 446), (520, 456), (590, 446), (656, 400), (690, 300), (684, 190), (630, 88)], .58, 6)   # cabeça (nuca)
    cab = pinta([(520, 44), (400, 74), (338, 180), (336, 290), (372, 372), (440, 404), (520, 386), (600, 404), (668, 372), (704, 290), (702, 180), (640, 74)], .17, 7, forca=.3)
    r = np.random.default_rng(8)
    for _ in range(70):                                                                                      # mechas
        x = r.uniform(360, 680); y = r.uniform(70, 330); cv2.line(lum, (int(x), int(y)), (int(x + r.uniform(-14, 14)), int(y + r.uniform(40, 90))), float(r.uniform(.05, .34)), 3, cv2.LINE_AA)
    lum = np.where(cab > 0, np.minimum(lum, .42), lum)
    rgb = impresso(np.clip(lum, .02, .97), 301, 8.5, fundo=CREME); al = tesoura(masc, 14, 3.4)
    rgb = np.where((masc > 128)[..., None], rgb, papel(CREME, H, W, 302))
    salva('dono-corpo', rgb, al, 128)
    json.dump({'_': 'onde ficam as juntas do dono (fração da largura e da altura do PNG; y para baixo)', 'ombroE': [.115, .29], 'ombroD': [.885, .29], 'topo': [.5, 0]},
              open(os.path.join(SAIDA, 'dono.json'), 'w'), ensure_ascii=False)
    # braço (do ombro ao cotovelo) e antebraço com a mão; desenhados apontando para baixo, a junta no alto
    def membro(nome, pts_m, pinturas, h, w, sem, linhas=()):
        lum = np.ones((h, w), np.float32); masc = np.zeros((h, w), np.uint8)
        for pts, v, arred in pinturas:
            m = np.zeros((h, w), np.uint8); poli(m, curva(pts) if arred else pts); g = sombreado(m, v, sem=sem, forca=.16); k = m > 0; lum[k] = g[k]; masc[k] = 255
        for (a, b, v, e) in linhas: cv2.line(lum, a, b, v, e, cv2.LINE_AA)
        rgb = impresso(np.clip(lum, .02, .97), sem, 8.5, fundo=CREME); rgb = np.where((masc > 128)[..., None], rgb, papel(CREME, h, w, sem + 1))
        salva(nome, rgb, tesoura(masc, 12, 3.0), 128)
    membro('dono-braco', None, [([(105, 20), (40, 60), (28, 250), (48, 470), (105, 500), (162, 470), (182, 250), (170, 60)], .84, True)], 520, 210, 311,
           linhas=[((50, 200), (120, 240), .62, 4), ((60, 330), (150, 360), .62, 4)])
    membro('dono-mao', None, [([(100, 16), (46, 44), (40, 200), (52, 330), (100, 350), (148, 330), (160, 200), (154, 44)], .82, True),         # manga
                              ([(48, 318), (40, 360), (160, 360), (152, 318)], .96, False),                                                    # punho
                              ([(100, 352), (52, 372), (30, 440), (34, 520), (62, 580), (100, 592), (140, 580), (168, 520), (170, 440), (148, 372)], .60, True),   # mão
                              ([(30, 430), (6, 452), (2, 500), (22, 520), (44, 490)], .58, True)],                                             # polegar
           610, 200, 321, linhas=[((78, 500), (76, 584), .30, 3), ((104, 506), (104, 590), .30, 3), ((130, 500), (132, 582), .30, 3)])
    # a mão que aponta (aperta o Confirmar): antebraço vindo de baixo, indicador esticado para cima; a junta é a base
    membro('dono-dedo', None, [([(110, 880), (112, 560), (130, 520), (290, 520), (308, 560), (310, 880)], .84, False),                          # manga
                               ([(100, 500), (96, 560), (324, 560), (320, 500)], .96, False),                                                   # punho
                               ([(120, 504), (104, 380), (112, 270), (150, 236), (270, 240), (312, 280), (318, 400), (300, 504)], .60, True),   # dorso
                               ([(118, 300), (112, 80), (128, 36), (158, 30), (180, 44), (190, 90), (190, 300)], .62, True),                    # indicador
                               ([(312, 300), (356, 330), (372, 400), (350, 452), (310, 440)], .57, True)],                                      # polegar
           900, 420, 331, linhas=[((196, 250), (198, 330), .30, 3), ((238, 250), (240, 326), .30, 3), ((278, 258), (280, 322), .30, 3), ((128, 96), (176, 98), .36, 2)])

# ============================================================ o agente do meu-bot (papel azul #1f6feb com "mb" branco)
if quer('agente'):
    print('agente')
    def azul(nome, h, w, sem, desenha, margem=9):
        masc = np.zeros((h, w), np.uint8); im = Image.fromarray(np.clip(papel(AZUL, h, w, sem, .55), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
        desenha(masc, d)
        al = tesoura(masc, margem, 2.6); rgb = np.where((masc > 128)[..., None], np.array(im).astype(np.float32), papel(CREME, h, w, sem + 1))
        salva(nome, rgb, al, 64)
    def caixa(m, x0, y0, x1, y1, r):                                                                        # retângulo de cantos cortados (facetado)
        poli(m, [(x0 + r, y0), (x1 - r, y0), (x1, y0 + r), (x1, y1 - r), (x1 - r, y1), (x0 + r, y1), (x0, y1 - r), (x0, y0 + r)])
    def corpo(m, d):
        caixa(m, 130, 30, 470, 330, 70); caixa(m, 255, 320, 345, 370, 8); caixa(m, 150, 360, 450, 700, 50)      # cabeça, pescoço, tronco
        for cx in (236, 364): d.ellipse((cx - 34, 150, cx + 34, 218), fill=BRANCO); d.ellipse((cx - 13, 172, cx + 13, 198), fill=TINTA)   # olhos
        d.arc((250, 196, 350, 276), 25, 155, fill=BRANCO, width=9)                                              # sorriso
        f = GROT(150); x0, y0, x1, y1 = f.getbbox('mb'); d.text((300 - (x0 + x1) / 2, 530 - (y0 + y1) / 2), 'mb', font=f, fill=(255, 255, 255))
    azul('agente-corpo', 730, 600, 401, corpo)
    azul('agente-braco', 300, 120, 411, lambda m, d: (caixa(m, 30, 14, 90, 230, 26), poli(m, curva([(60, 200), (22, 226), (22, 268), (60, 288), (98, 268), (98, 226)]))))
    azul('agente-perna', 270, 150, 421, lambda m, d: (caixa(m, 40, 12, 104, 220, 22), caixa(m, 30, 196, 138, 256, 22)))
    # o ícone do cartão final: quadrado azul de cantos cortados com "mb" branco
    def icone(m, d):
        caixa(m, 20, 20, 500, 500, 96); f = GROT(250); x0, y0, x1, y1 = f.getbbox('mb'); d.text((260 - (x0 + x1) / 2, 262 - (y0 + y1) / 2), 'mb', font=f, fill=(255, 255, 255))
    azul('icone-mb', 520, 520, 431, icone, margem=7)

# ============================================================ jornal feito por código (bordas do quadro)
FRASES = ['O comércio abre às oito e o telefone já toca.', 'A fila anda devagar; o cliente olha o relógio.', 'Há contas na gaveta, recados no balcão, pedidos por anotar.',
          'Quem atende também compra, paga, cobra e entrega.', 'A proposta fica para amanhã, e amanhã tem mais.', 'Às dez da noite ainda chega mensagem.',
          'Um dia inteiro cabe numa parede de papel.', 'O dono é o gargalo, dizem os números.', 'Sobra serviço, falta braço, e a porta não fecha.']
def jornal(nome, h, w, sem, cab, titulos, foto=None):
    r = np.random.default_rng(sem); im = Image.fromarray(np.clip(papel(JORNAL, h, w, sem, .9), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    tam = 96
    while DECO(tam).getlength(cab) > w - 130: tam -= 2
    f = DECO(tam); x0, y0, x1, y1 = f.getbbox(cab); d.text(((w - (x1 - x0)) / 2 - x0, 60 + (96 - tam) // 2), cab, font=f, fill=TINTA)
    d.line((60, 190, w - 60, 190), fill=TINTA, width=6); d.line((60, 202, w - 60, 202), fill=TINTA, width=2)
    ft = SERIFA(58); fc = SERIFA(21); y = 226; ncol = 3; lc = (w - 120 - 30 * (ncol - 1)) / ncol
    d.text((60, y), titulos[0], font=ft, fill=TINTA); y += 86; topo = y
    for c in range(ncol):
        x = 60 + c * (lc + 30); y = topo
        if c == 1 and foto is not None:
            fh = int(lc * foto.shape[0] / foto.shape[1]); fg = cv2.resize(foto, (int(lc), fh), interpolation=cv2.INTER_AREA)
            t = reticula(fg, 6.5); reg = np.array(im)[y:y + fh, int(x):int(x) + int(lc)].astype(np.float32)
            im.paste(Image.fromarray(np.clip(reg * (1 - t[..., None] * .93) + np.asarray(TINTA) * t[..., None] * .93, 0, 255).astype(np.uint8)), (int(x), y)); d = ImageDraw.Draw(im); y += fh + 16
        if c == 2: d.text((x, y), titulos[1], font=SERIFA(34), fill=TINTA); y += 52
        while y < h - 70:
            linha = ''
            while fc.getlength(linha) < lc - 60: linha += FRASES[int(r.integers(len(FRASES)))] + ' '
            while fc.getlength(linha) > lc: linha = linha[:-1]
            d.text((x, y), linha, font=fc, fill=(52, 47, 44)); y += 28
    al, fil = rasgo(h, w, sem + 3, amp=18, margem=30, largo=.8)
    salva(nome, com_filete(np.array(im).astype(np.float32), fil, .6), al, 64)
def cinza(arq, caixa_=(0, 0, 1, 1), gama=1.0, larg=1100):
    im = Image.open(arq).convert('L'); W, H = im.size; im = im.crop((int(caixa_[0] * W), int(caixa_[1] * H), int(caixa_[2] * W), int(caixa_[3] * H)))
    g = np.array(im); g = cv2.createCLAHE(2.2, (6, 6)).apply(g).astype(np.float32) / 255; h = int(larg * g.shape[0] / g.shape[1])
    lo, hi = np.percentile(g, 2), np.percentile(g, 98); g = np.clip((g - lo) / max(hi - lo, 1e-3), 0, 1) ** gama
    return cv2.resize(g, (larg, h), interpolation=cv2.INTER_AREA)
if quer('jornal'):
    print('jornal')
    yy, xx = np.mgrid[0:300, 0:420].astype(np.float32); vit = .55 + .4 * np.sin(xx / 46) * np.cos(yy / 60) + .1 * (yy / 300)     # uma "foto" abstrata (vitrine)
    jornal('jornal-a', 1250, 940, 601, 'O EXPEDIENTE', ['Telefone não para', 'Fila na porta'], vit)
    jornal('jornal-b', 1100, 980, 611, 'GAZETA DO BALCÃO', ['Contas do mês', 'Cliente espera'], None)

# ============================================================ fotos de acervo (domínio público / CC0), em retícula e rasgadas
FOTOS = [  # (arquivo local, nome da peça, recorte x0 y0 x1 y1, gama, semente)
    ('maquina.jpg', 'foto-maquina', (.36, .40, .92, .98), .62, 701), ('telefone.jpg', 'foto-telefone', (.02, .05, .98, .97), .9, 702),
    ('escritorio.jpg', 'foto-escritorio', (.30, .02, 1, 1), .9, 703), ('arquivos.jpg', 'foto-arquivos', (.02, .06, .98, .46), 1.0, 704),
    ('relogio.jpg', 'foto-relogio', (.02, .08, .98, .68), .85, 705), ('caixa.jpg', 'foto-caixa', (.08, .12, .92, .66), .8, 706)]
if quer('fotos'):
    if not PASTA_FOTOS: print('fotos: sem --fotos <pasta>; mantidas as de assets/')
    else:
        print('fotos')
        for arq, nome, cx, gama, sem in FOTOS:
            g = cinza(os.path.join(PASTA_FOTOS, arq), cx, gama, 1000); h, w = g.shape
            al, fil = rasgo(h, w, sem, amp=16, margem=26, largo=.6)
            salva(nome, com_filete(impresso(g * .9 + .05, sem, 7.5), fil, .7), al, 64)

# ============================================================ a folha do dia (cobre o buraco) e as duas metades do rasgo
if quer('folha'):
    print('folha')
    h, w = 1400, 1180; al, fil = rasgo(h, w, 801, amp=16, margem=30, largo=.5); p = papel(CREME, h, w, 802, 1.1)
    # linhas de caderno bem leves: a folha é a agenda do dia
    for k in range(9): cv2.line(p, (90, 210 + k * 124), (w - 90, 214 + k * 124), (205, 196, 176), 3, cv2.LINE_AA)
    salva('folha', com_filete(p, fil, .5), al, 64)
    # o rasgo: uma linha torta de cima a baixo; cada metade leva o filete de fibra clara no lado rasgado
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); corte = w / 2 + ruido(h, w, [(160, 1), (50, .5), (14, .28), (5, .12)], 803)[:, :1] * 85 + (ruido(h, w, [(9, 1)], 804) * 5)
    e = xx - corte
    for nome, lado in (('folha-e', -1), ('folha-d', 1)):
        dd = e * lado; a2 = (np.clip(dd * 1.5 + .5, 0, 1) * (al / 255.)); f2 = np.maximum(fil, np.clip(1 - dd / (9 + 6 * (ruido(h, w, [(12, 1)], 805) + 1)), 0, 1) * (dd > 0))
        salva(nome, com_filete(p, f2, .6), (a2 * 255).astype(np.uint8), 64)
    json.dump({'_': 'folha.png: largura, altura e onde cada metade começa (fração da largura) depois do apara', 'w': w, 'h': h}, open(os.path.join(SAIDA, 'folha.json'), 'w'))

# folha de contato para conferir de olho (não entra no git: vai para out/)
if '--folha-de-contato' in sys.argv or not PARTES:
    nomes = sorted(f for f in os.listdir(SAIDA) if f.endswith('.png') and f != 'letras.png'); T = 300; cols = 8
    sh = Image.new('RGB', (cols * T, ((len(nomes) + cols - 1) // cols) * (T + 20)), (27, 24, 23)); d = ImageDraw.Draw(sh)
    for i, n in enumerate(nomes):
        im = Image.open(os.path.join(SAIDA, n)).convert('RGBA'); im.thumbnail((T - 10, T - 10)); x, y = (i % cols) * T, (i // cols) * (T + 20)
        sh.paste(im, (x + 5, y + 5), im); d.text((x + 6, y + T), n, fill=(255, 230, 0))
    os.makedirs(os.path.join(MOTOR, 'out'), exist_ok=True); sh.save(os.path.join(MOTOR, 'out', 'pecas.jpg'), quality=88); print('out/pecas.jpg')
