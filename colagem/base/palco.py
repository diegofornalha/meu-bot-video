"""O palco da colagem: os tempos da narração, a câmera, os elementos e o desenho de cada quadro.
A cena (cena.py, na pasta COLAGEM_CENA) faz `from palco import *` e define MAPA, pecas(), camera(), pintura() e
elementos(). O contrato completo está em colagem/CONTRATO.md.

Um elemento é E(tipo, em, ...): aparece no quadro `em` e some no quadro `ate`. Fica preso a um lugar do mapa com
ll=(lon, lat) mais dx/dy em px de tela, ou à tela com x/y. Tipos: peca, folha, etiqueta, recorte, bloco, movel,
titulo, nota, tinta, resgate."""
import os, sys, json, math, functools, unicodedata, re, importlib.util
import numpy as np, cv2
from PIL import Image, ImageDraw
from lib import *
import figuras as fg
import atlas

CENA = os.environ.get("COLAGEM_CENA") or os.getcwd()
VOZ_EM = 4            # a narração começa 4 quadros depois do início do vídeo
RESPIRO = 1.3         # segundos de imagem depois da última palavra


class ErroDeCena(Exception):
    pass


def norm(p):
    p = unicodedata.normalize("NFD", str(p).lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in p if unicodedata.category(c) != "Mn"))


def _tempos():
    f = os.path.join(CENA, "timing.json")
    if not os.path.exists(f): raise ErroDeCena(f"falta o timing.json (os tempos da narração) em {CENA}")
    t = json.load(open(f, encoding="utf-8"))
    for b in t["batidas"]:
        for p in b["palavras"]: p["n"] = norm(p["p"]); p["f"] = int(round(p["t"] * FPS))
    return t


T = _tempos()
BATIDAS = T["batidas"]
DUR = int(math.ceil((T["duracao"] + RESPIRO) * FPS)) + VOZ_EM
# cada batida começa 6 quadros antes da primeira palavra dela
INICIO = [0] + [b["palavras"][0]["f"] + VOZ_EM - 6 for b in BATIDAS[1:]]


def deixa(b, palavra, desloc=0, n=0):
    """O quadro em que a palavra é dita na batida b (a contar de 0), mais `desloc` quadros. Acento e maiúscula não
    contam, basta o começo da palavra; `n` escolhe a enésima quando ela se repete na batida."""
    if not 0 <= b < len(BATIDAS): raise ErroDeCena(f"deixa: a batida {b} não existe (há {len(BATIDAS)}, de 0 a {len(BATIDAS) - 1})")
    alvo = norm(palavra); ps = [p for p in BATIDAS[b]["palavras"] if p["n"].startswith(alvo)]
    if len(ps) <= n: raise ErroDeCena(f"deixa: a palavra {palavra!r}{f' (ocorrência {n})' if n else ''} não está na batida {b}: \"{BATIDAS[b]['texto']}\"")
    return ps[n]["f"] + VOZ_EM + desloc


# ------------------------------------------------------------------ peças (recortes feitos uma vez)
def peca(figura, escala=1.0, reticula=True, tom=None, semente=1, borda=7):
    """Uma figura (cinza, máscara, pontos) → recorte em retícula com borda de tesoura e sombra, na escala pedida."""
    g, m, pts = figura
    c = cutout(g, m, edge=borda if reticula else 0, ht=reticula, tint=tom, seed=semente, shadow=True)
    pad = (borda if reticula else 0) + 24
    if escala != 1: c = cv2.resize(c, None, fx=escala, fy=escala, interpolation=cv2.INTER_AREA)
    return {"img": c, "pts": {k: ((x + pad) * escala, (y + pad) * escala) for k, (x, y) in pts.items()}}


P = {}
CORES_DE_FOLHA = {"bege": BEIGE, "papel": PAPERW, "jornal": np.array([232, 227, 214], np.float32)}


@functools.lru_cache(None)
def folha_lisa(w, h, semente, cor="bege"):
    return sheet(w, h, CORES_DE_FOLHA[cor], semente)


@functools.lru_cache(None)
def bloco_de_tinta(w, h, semente, forma="rect"):
    return paint_block(w, h, semente, shape=forma)


def quebra(texto, fonte, tam, largura):
    palavras, linhas, atual = texto.split(), [], ""
    for p in palavras:
        t = (atual + " " + p).strip()
        if text_w(t, fonte, tam) <= largura: atual = t
        else: linhas.append(atual); atual = p
    linhas.append(atual); return linhas


@functools.lru_cache(None)
def recorte_de_jornal(titulo, linha, corpo, w=400, semente=1):
    pad = 26; hsz, dsz, bsz = 27, 17, 13.5
    hl = quebra(titulo.upper(), "serifb", hsz, w - 40); dl = quebra(linha, "italic", dsz, w - 40)
    colw = (w - 40 - 16) / 2
    bl = quebra(corpo, "serif", int(bsz), colw)
    meio = (len(bl) + 1) // 2
    h = int(22 + len(hl) * hsz * 1.08 + 10 + len(dl) * dsz * 1.25 + 14 + meio * bsz * 1.4 + 26)
    s = sheet(w, h, np.array([232, 226, 212], np.float32), semente)
    im = Image.new("L", s.shape[1::-1], 0); d = ImageDraw.Draw(im)
    y = pad + 18
    d.line([(pad + 20, pad + 10), (pad + w - 20, pad + 10)], fill=200, width=2)
    for l in hl: d.text((pad + 20, y), l, font=font("serifb", hsz), fill=255); y += hsz * 1.08
    y += 8
    for l in dl: d.text((pad + 20, y), l, font=font("italic", dsz), fill=230); y += dsz * 1.25
    y += 10; d.line([(pad + 20, y - 4), (pad + w - 20, y - 4)], fill=160, width=1)
    for ci in range(2):
        yy = y; x0 = pad + 20 + ci * (colw + 16)
        linhas = bl[ci * meio:(ci + 1) * meio]
        for li, l in enumerate(linhas):
            ws = l.split(); ultima = (li == len(linhas) - 1 and ci == 1)
            if len(ws) > 1 and not ultima:   # justificado
                tw = sum(font("serif", int(bsz)).getlength(x) for x in ws); vao = (colw - tw) / (len(ws) - 1); xx = x0
                for x in ws: d.text((xx, yy), x, font=font("serif", int(bsz)), fill=215); xx += font("serif", int(bsz)).getlength(x) + vao
            else:
                d.text((x0, yy), l, font=font("serif", int(bsz)), fill=215)
            yy += bsz * 1.4
    a = np.asarray(im, np.float32) / 255
    s[..., :3] = s[..., :3] * (1 - a[..., None]) + INK * a[..., None]
    return s


@functools.lru_cache(None)
def etiqueta(texto, tam=24):
    t = text_img(texto, "elite", tam, (29, 28, 32), 3, False)
    th, tw = t.shape[:2]
    s = sheet(tw + 10, th - 4, YEL, len(texto) * 7, shadow=False, deckle=1.2)
    blend_local(s, t, 26 + 5 - 6, 26 - 2 - 6 + 2)
    return s


# ------------------------------------------------------------------ câmera
def C(lon, lat, z=None, graus=None):
    """Um ponto de câmera: centro em lon/lat e zoom z (1 = o mapa em tamanho natural). Em vez de z, `graus` diz
    quantos graus de longitude cabem na largura do quadro."""
    x, y = atlas.M(lon, lat)
    if z is None:
        if not graus: raise ErroDeCena("C(lon, lat, z) ou C(lon, lat, graus=...): falta o zoom")
        z = W / (graus * atlas.COS * atlas.K)
    return (x, y, float(z))


CHAVES = []


def cam(f):
    for (f0, a), (f1, b) in zip(CHAVES, CHAVES[1:]):
        if f0 <= f <= f1:
            t = ease((f - f0) / max(1, f1 - f0))
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, math.exp(math.log(a[2]) + (math.log(b[2]) - math.log(a[2])) * t))
    return CHAVES[-1][1] if f > CHAVES[-1][0] else CHAVES[0][1]


def S(lon, lat, c, dx=0, dy=0):
    """lon/lat → px de tela, para a câmera c."""
    x, y = atlas.M(lon, lat)
    return ((x - c[0]) * c[2] + W / 2 + dx, (y - c[1]) * c[2] + H / 2 + dy)


MIPS = None
TINTAS = {}
PINTURAS = []
SENTIDOS = {"sul-norte": ("y_sul", "y_norte", 1), "norte-sul": ("y_norte", "y_sul", 1), "oeste-leste": ("x_oeste", "x_leste", 0), "leste-oeste": ("x_leste", "x_oeste", 0)}


def desenhar_mapa(cv, c, f):
    cx, cy, z = c
    L = int(min(3, max(0, math.floor(math.log2(1 / z) + 0.15))))
    sL = 0.5 ** L; Az = z / sL
    Mx = np.float32([[Az, 0, W / 2 - cx * z], [0, Az, H / 2 - cy * z]])
    g = cv2.warpAffine(MIPS[L], Mx, (W, H), flags=cv2.INTER_LINEAR, borderValue=255).astype(np.float32) / 255
    cv[:] = BOARD[None, None] * g[..., None] + INK[None, None] * (1 - g[..., None])
    for p in PINTURAS:   # a região pinta de amarelo, varrendo num sentido, na palavra que a nomeia
        if f < p["em"]: continue
        t = TINTAS[p["regiao"]]
        My = np.float32([[z * 2, 0, (t["x0"] - cx) * z + W / 2], [0, z * 2, (t["y0"] - cy) * z + H / 2]])
        a = cv2.warpAffine(t["a"], My, (W, H), flags=cv2.INTER_LINEAR, borderValue=0)
        if a.max() <= 0: continue
        sh = cv2.warpAffine(t["s"], My, (W, H), flags=cv2.INTER_LINEAR, borderValue=1)
        prog = min(1, (f - p["em"]) / max(1, p.get("dur", 16)))
        if prog < 1:
            de, para, eixo_y = SENTIDOS[p.get("sentido", "sul-norte")]
            lim = t[de] + (t[para] - t[de]) * prog; sinal = 1 if t[de] > t[para] else -1
            if eixo_y:
                ys = (np.arange(H, dtype=np.float32) - H / 2) / z + cy
                a = a * np.clip(sinal * (ys[:, None] - lim) / 40 + 0.5, 0, 1)
            else:
                xs = (np.arange(W, dtype=np.float32) - W / 2) / z + cx
                a = a * np.clip(sinal * (xs[None, :] - lim) / 40 + 0.5, 0, 1)
        a = (a * 0.9)[..., None]
        cv[:] = cv * (1 - a) + cv * (YEL[None, None] / 255 * sh[..., None]) * a


# ------------------------------------------------------------------ elementos
TIPOS = {"peca": ("nome",), "folha": ("w", "h"), "etiqueta": ("texto",), "recorte": ("titulo", "linha", "corpo"), "bloco": ("w", "h"),
         "movel": ("nome", "caminho", "fim"), "titulo": ("texto", "tam"), "nota": ("texto", "tam"), "tinta": (), "resgate": ("texto", "tam")}


def E(tipo, em, **k):
    k.update(tipo=tipo, em=int(round(em)))
    if "ate" in k: k["ate"] = int(round(k["ate"]))
    return k


def ancora(el, c):
    if "ll" in el: return S(*el["ll"], c, el.get("dx", 0), el.get("dy", 0))
    return el["x"], el["y"]


def ponto_da_curva(pts, t):
    sp = spline(pts, 30); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(sp, axis=0).T))])
    s = t * L[-1]; i = int(np.clip(np.searchsorted(L, s), 1, len(sp) - 1))
    k = (s - L[i - 1]) / max(1e-6, L[i] - L[i - 1]); p = sp[i - 1] + (sp[i] - sp[i - 1]) * k
    d = sp[i] - sp[i - 1]; return p, math.degrees(math.atan2(-d[1], d[0]))


def tracos_da_tinta(el, c):
    """Os traços (em px de tela) de um elemento de tinta, para a câmera c."""
    if "caminho" in el:
        st = [spline([S(lo, la, c) for lo, la in el["caminho"]], 30)]
        return arrow_strokes(st[0], el.get("ponta", 26)) if el.get("seta") else st
    if "circulo" in el:
        x, y = S(*el["circulo"], c, el.get("dx", 0), el.get("dy", 0)); rx, ry = el.get("r", (46, 36))
        return [ellipse_pts(x, y, rx, ry, seed=el.get("semente", 1))]
    if "xis" in el:
        x, y = S(*el["xis"], c, el.get("dx", 0), el.get("dy", 0)); r = el.get("r", 22)
        return [np.array([(x - r, y - r), (x + r, y + r)]), np.array([(x + r, y - r), (x - r, y + r)])]
    return [spline(el["pts"], 20)]


def imagem_de(el):
    k = el["tipo"]
    if k == "peca": return P[el["nome"]]["img"]
    if k == "folha": return folha_lisa(el["w"], el["h"], el.get("semente", 3), el.get("cor", "bege"))
    if k == "recorte": return recorte_de_jornal(el["titulo"], el["linha"], el["corpo"], el.get("w", 400), el.get("semente", 4))
    if k == "bloco": return bloco_de_tinta(el["w"], el["h"], el.get("semente", 1), el.get("forma", "rect"))
    return etiqueta(el["texto"], el.get("tam", 24))


def desenhar(el, cv, f, c):
    em = el["em"]
    if f < em or f >= el.get("ate", 10 ** 9): return
    t = f - em; chave = el["id"]
    bx, by, br = boil(chave, f, el.get("ferve", 1.3))
    k = el["tipo"]
    if k in ("peca", "folha", "etiqueta", "recorte", "bloco"):
        x, y = ancora(el, c)
        if x < -500 or x > W + 500 or y < -500 or y > H + 500: return
        sc = (slap(t) if el.get("tapa", True) else 1.0) * el.get("escala", 1.0)
        place(cv, imagem_de(el), x + bx, y + by, el.get("ang", 0) + br, sc)
    elif k == "movel":   # uma peça que anda pelo caminho (lon/lat) entre `em` e `fim`
        pts = [S(lo, la, c) for lo, la in el["caminho"]]
        pos, _ = ponto_da_curva(pts, min(1, ease((f - em) / max(1, el["fim"] - em))))
        place(cv, P[el["nome"]]["img"], pos[0] + bx, pos[1] + by, el.get("ang", 0) + math.sin(t / 3) * 4, slap(t))
    elif k == "titulo":   # linha datilografada, uma letra por quadro
        x, y = ancora(el, c); n = int(t * el.get("cps", 1.0)) + 1
        draw_text(cv, el["texto"], x, y, el.get("fonte", "serif"), el["tam"], n=n, spacing=el.get("esp", 0), anchor=el.get("alinha", "lt"))
    elif k == "nota":     # letra de marcador, escrita depressa
        x, y = ancora(el, c); linhas = el["texto"].split("\n"); n = int(t * 1.3) + 1
        for i, l in enumerate(linhas):
            draw_text(cv, l, x + bx * .5, y + i * el["tam"] * 1.05 + by * .5, "marker", el["tam"], n=n, ang=el.get("ang", 0))
            n -= len(l)
            if n <= 0: break
    elif k == "tinta":
        frac = min(1.0, (t + 1) / max(1, el.get("dur", 12)))
        ink(cv, tracos_da_tinta(el, c), frac, f, weight=el.get("w", 5), key=chave, color=el.get("cor", INK),
            kind="highlight" if el.get("estilo") == "marca-texto" else "marker", dashed=el.get("tracejado", False))
    elif k == "resgate":  # letras de bilhete de resgate, uma a cada `cada` quadros
        x, y = ancora(el, c)
        ransom(cv, el["texto"], x, y, el["tam"], f, em, seed=el.get("semente", 3), every=el.get("cada", 3))


TOPO = 120 if H > W else 0     # no vídeo vertical o cartão desce: o alto da tela é dos botões do aplicativo


def cartao(b, linhas, ate, h=None, nota=None, fig=None):
    """O cartão de título da batida b, no canto de cima à esquerda: folha bege, etiqueta FIG. e linhas datilografadas.
    linhas = [(texto, quadro)]; nota = (texto, quadro) em letra de marcador."""
    s = INICIO[b]; y0 = TOPO
    h = h or (90 + len(linhas) * 78 + (100 if nota else 0))
    els = [E("folha", s, x=330, y=y0 + 40 + h / 2, w=560, h=h, semente=80 + b, ang=-1.2, ate=ate),
           E("etiqueta", s + 2, x=110, y=y0 + 72, texto=fig or f"FIG. {b + 1:02d}", ate=ate)]
    for i, (texto, em) in enumerate(linhas):
        els.append(E("titulo", em, x=78, y=y0 + 100 + i * 78, texto=texto, tam=68, ate=ate))
    if nota:
        els.append(E("nota", nota[1], x=90, y=y0 + 100 + len(linhas) * 78 + 4, texto=nota[0], tam=74, ang=-3, ate=ate))
    return els


# ------------------------------------------------------------------ montagem da cena
ELS = []
SONS = []     # (nome, quadro, volume): os efeitos saem dos elementos
MODULO = None


def _som(nome, em, vol=1.0): SONS.append((nome, int(em), vol))


def _conferir_elemento(i, e):
    onde = f"elemento {i} ({e.get('tipo')}, quadro {e.get('em')})"
    if e.get("tipo") not in TIPOS: raise ErroDeCena(f"{onde}: tipo desconhecido; os tipos são {', '.join(TIPOS)}")
    falta = [k for k in TIPOS[e["tipo"]] if k not in e]
    if falta: raise ErroDeCena(f"{onde}: falta {', '.join(falta)}")
    k = e["tipo"]
    if k in ("peca", "movel") and e["nome"] not in P: raise ErroDeCena(f"{onde}: a peça {e['nome']!r} não está em pecas() (há: {', '.join(sorted(P)) or 'nenhuma'})")
    if k == "tinta":
        if not any(q in e for q in ("caminho", "circulo", "xis", "pts")): raise ErroDeCena(f"{onde}: a tinta precisa de caminho, circulo, xis ou pts")
    elif k != "movel" and "ll" not in e and not ("x" in e and "y" in e): raise ErroDeCena(f"{onde}: falta o lugar: ll=(lon, lat) ou x e y")
    if k == "folha" and e.get("cor", "bege") not in CORES_DE_FOLHA: raise ErroDeCena(f"{onde}: cor de folha é {', '.join(CORES_DE_FOLHA)}")
    if k == "titulo" and e.get("alinha", "lt") not in ("lt", "mt"): raise ErroDeCena(f"{onde}: `alinha` é \"lt\" (x é a esquerda do texto) ou \"mt\" (x é o meio)")
    if e.get("ate", 10 ** 9) <= e["em"]: raise ErroDeCena(f"{onde}: `ate` ({e['ate']}) tem de vir depois de `em`")


def montar():
    """Carrega a cena.py, desenha (ou reabre) o mapa e deixa tudo pronto para quadro(f)."""
    global MIPS, TINTAS, PINTURAS, ELS, CHAVES, MODULO
    arq = os.path.join(CENA, "cena.py")
    if not os.path.exists(arq): raise ErroDeCena(f"falta a cena.py em {CENA}")
    sys.modules.setdefault("palco", sys.modules[__name__])   # a cena faz `from palco import *` e tem de receber este módulo
    spec = importlib.util.spec_from_file_location("cena", arq); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    for nome in ("MAPA", "pecas", "camera", "elementos"):
        if not hasattr(m, nome): raise ErroDeCena(f"a cena.py não define {nome}")
    MODULO = m
    atlas.configurar(m.MAPA)
    P.clear(); P.update(m.pecas() or {})
    MIPS, TINTAS = atlas.montar(os.path.join(CENA, "mapa_guardado"))
    CHAVES[:] = sorted(((int(round(f)), tuple(c)) for f, c in m.camera()), key=lambda x: x[0])
    if len(CHAVES) < 1: raise ErroDeCena("camera() tem de devolver pelo menos um ponto: [(quadro, C(lon, lat, z)), ...]")
    if CHAVES[0][0] > 0: CHAVES.insert(0, (0, CHAVES[0][1]))
    if CHAVES[-1][0] < DUR: CHAVES.append((DUR, CHAVES[-1][1]))
    for f, c in CHAVES:
        if not (0.02 <= c[2] <= 8): raise ErroDeCena(f"camera(): zoom {c[2]:.3f} no quadro {f} está fora do razoável (0,02 a 8)")
    PINTURAS[:] = []
    for p in (m.pintura() if hasattr(m, "pintura") else []) or []:
        if p.get("regiao") not in TINTAS: raise ErroDeCena(f"pintura(): a região {p.get('regiao')!r} não está em MAPA['regioes'] (há: {', '.join(TINTAS) or 'nenhuma'})")
        if p.get("sentido", "sul-norte") not in SENTIDOS: raise ErroDeCena(f"pintura(): sentido é {', '.join(SENTIDOS)}")
        PINTURAS.append(dict(p, em=int(round(p["em"]))))
    els = list(m.elementos() or [])
    for i, e in enumerate(els): _conferir_elemento(i, e); e["id"] = ("m", i)
    ELS[:] = els
    SONS[:] = []
    for e in els:
        k, em = e["tipo"], e["em"]
        if e.get("mudo"): continue
        if k in ("peca", "recorte", "bloco") and e.get("tapa", True): _som("slap", em, 0.45)
        elif k in ("folha", "etiqueta"): _som("slap", em, 0.35)
        elif k == "titulo": _som("type", em, 0.45)
        elif k == "nota": _som("marker", em, 0.55)
        elif k == "tinta": _som("scribble" if e.get("estilo") == "marca-texto" else "marker", em, 0.35 if e.get("estilo") == "marca-texto" else 0.45)
        elif k == "movel": _som("slide", em, 0.5)
        elif k == "resgate":
            for i, ch in enumerate(e["texto"]):
                if ch not in " .,": _som("slap", em + i * e.get("cada", 3), 0.38)
    for (f0, a), (f1, b) in zip(CHAVES, CHAVES[1:]):
        if a != b and f1 - f0 < 40: _som("slide", f0, 0.35)
    for p in PINTURAS: _som("scribble", p["em"], 0.4)
    return m


PAPEL = PINTAS = None


def quadro(f, cru=False):
    """O quadro f em RGB uint8 (HxWx3). A animação anda de dois em dois quadros."""
    global PAPEL, PINTAS
    sf = (f // 2) * 2
    c = cam(sf)
    cv = np.empty((H, W, 3), np.float32)
    desenhar_mapa(cv, c, sf)
    for el in ELS: desenhar(el, cv, sf, c)
    if not cru:
        if PAPEL is None:
            PAPEL = make_paper(); PINTAS = [make_specks(s) for s in (1, 2, 3)]
        cv *= PAPEL[..., None]
        cv *= PINTAS[(f // 8) % 3][..., None] * 0.35 + 0.65
    return np.clip(cv, 0, 255).astype(np.uint8)
