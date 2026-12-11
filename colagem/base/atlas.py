"""O mapa gravado em papel, desenhado uma vez a partir da configuração MAPA da cena e guardado com 4 níveis de redução.
Litorais, países e fronteiras vêm do Natural Earth 1:50m (domínio público): são aproximações nesta escala.

MAPA = dict(
    janela=(lon0, lon1, lat0, lat1),   # graus; lon1 pode passar de 180 para atravessar o antimeridiano (ex.: -20, 322)
    lat_ref=55,                        # latitude em que a escala leste-oeste fica certa (padrão: o meio da janela)
    k=58,                              # px por grau de latitude (padrão: 58, ou menos se o mapa passar de ~60 megapixels)
    regioes={"alasca": [dict(pais="United States of America", caixa=(170, 50, -129.6, 72))]},
    fronteiras=[dict(caixa=(-170, 24, -60, 75))],     # ou dict(linha=[(lon, lat), ...]) ou "todas"
    cidades={"washington": (-77.04, 38.9)},
    rotulos=[("OCEANO  PACÍFICO", -165, 38, "italic", 130, 24)],   # texto, lon, lat, fonte, tamanho, espaço entre letras
    rosa=(168, 24, 170),               # rosa dos ventos: lon, lat, raio em px (ou None)
)
Uma região é uma lista de pedaços: dict(pais=...), dict(estado=..., pais=...) ou dict(poligono=[(lon, lat), ...]);
`caixa=(lon0, lat0, lon1, lat1)` fica só com os polígonos cujo centro cai dentro dela."""
import os, math, json, hashlib, shutil
import numpy as np, cv2
from PIL import Image, ImageDraw
from lib import font

HERE = os.path.dirname(os.path.abspath(__file__))
GEO = os.environ.get("COLAGEM_GEO") or os.path.join(HERE, "geo")
VERSAO = 1            # muda quando o desenho do mapa muda: os mapas guardados deixam de valer
TETO_PX = 60e6        # o mapa inteiro em memória: acima disto o computador sofre
CFG = None
L0 = L1 = A0 = A1 = COS = K = 0.0
MW = MH = 0


class ErroDeMapa(Exception):
    pass


def configurar(mapa):
    """Lê o MAPA da cena e fixa a projeção. Tem de ser chamada antes de M()."""
    global CFG, L0, L1, A0, A1, COS, K, MW, MH
    if not isinstance(mapa, dict) or "janela" not in mapa: raise ErroDeMapa("MAPA precisa de janela=(lon0, lon1, lat0, lat1)")
    try: L0, L1, A0, A1 = (float(v) for v in mapa["janela"])
    except Exception: raise ErroDeMapa("MAPA['janela'] tem de ser (lon0, lon1, lat0, lat1), em graus")
    if not (L1 > L0 and L1 - L0 <= 360): raise ErroDeMapa(f"janela: lon1 ({L1}) tem de ser maior que lon0 ({L0}) e a largura não passa de 360 graus")
    if not (A1 > A0 and A0 >= -89 and A1 <= 89): raise ErroDeMapa(f"janela: as latitudes ({A0} a {A1}) têm de ficar entre -89 e 89, com lat1 maior que lat0")
    COS = math.cos(math.radians(float(mapa.get("lat_ref", (A0 + A1) / 2))))
    cabe = math.sqrt(TETO_PX / ((L1 - L0) * COS * (A1 - A0)))
    K = float(mapa["k"]) if mapa.get("k") else min(58.0, math.floor(cabe * 10) / 10)
    if K > cabe * 1.02: raise ErroDeMapa(f"o mapa ficaria com {(L1 - L0) * COS * (A1 - A0) * K * K / 1e6:.0f} megapixels: use k de até {cabe:.1f} ou uma janela menor")
    MW, MH = int(round((L1 - L0) * COS * K)), int(round((A1 - A0) * K))
    CFG = mapa


def volta(lon):
    """A longitude dentro da janela (somando ou tirando 360 quando a janela atravessa o antimeridiano)."""
    for d in (0, 360, -360):
        if L0 <= lon + d <= L1: return lon + d
    meio = (L0 + L1) / 2
    return min((lon, lon + 360, lon - 360), key=lambda v: abs(v - meio))


def M(lon, lat):
    """lon/lat → px do mapa."""
    return ((volta(lon) - L0) * COS * K, (A1 - lat) * K)


def _geo(nome):
    f = os.path.join(GEO, nome + ".geojson")
    if not os.path.exists(f): raise ErroDeMapa(f"falta o arquivo de mapa {nome}.geojson em {GEO}")
    return json.load(open(f, encoding="utf-8"))


def _poligonos(geom):
    if not geom: return []
    return [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"] if geom["type"] == "MultiPolygon" else []


def _copias(anel):
    """Um anel em lon/lat bruto → as cópias dele (em px) que tocam a janela. Devolve [(px, costura)], onde costura marca
    os vértices sobre o meridiano 180 ou no polo: os segmentos entre dois deles não são litoral."""
    a = np.asarray(anel, np.float64)[:, :2]
    if a[:, 1].max() < A0 - 3 or a[:, 1].min() > A1 + 3: return []
    costura = (np.abs(np.abs(a[:, 0]) - 180) < 1e-6) | (a[:, 1] < -89.9)
    out = []
    for d in (-360, 0, 360):
        lo = a[:, 0] + d
        if lo.max() < L0 - 3 or lo.min() > L1 + 3: continue
        out.append((np.stack([(lo - L0) * COS * K, (A1 - a[:, 1]) * K], 1), costura))
    return out


def _centro(anel):
    a = np.asarray(anel, np.float64)
    return volta(float(a[:, 0].mean())), float(a[:, 1].mean())


def _na_caixa(c, caixa):
    if not caixa: return True
    lo0, la0, lo1, la1 = caixa; lo0, lo1 = volta(lo0), volta(lo1)
    if lo1 < lo0: lo0, lo1 = lo1, lo0
    return lo0 <= c[0] <= lo1 and min(la0, la1) <= c[1] <= max(la0, la1)


_paises = _estados = None


def _aneis_da_regiao(nome, pedacos):
    """Os anéis de fora (lon/lat bruto) de uma região da configuração."""
    global _paises, _estados
    if isinstance(pedacos, dict): pedacos = [pedacos]
    aneis = []
    for p in pedacos:
        achou = []
        if "poligono" in p:
            achou = [[list(map(float, q)) for q in p["poligono"]]]
        elif "estado" in p:
            _estados = _estados or _geo("ne_50m_admin_1_states_provinces")
            alvo = str(p["estado"]).lower(); pais = str(p.get("pais", "")).lower()
            for ft in _estados["features"]:
                pr = ft["properties"]
                if alvo in (str(pr.get("name", "")).lower(), str(pr.get("name_pt", "")).lower()) and (not pais or pais in (str(pr.get("admin", "")).lower(), str(pr.get("iso_a2", "")).lower())):
                    achou += [poly[0] for poly in _poligonos(ft["geometry"])]
            if not achou: raise ErroDeMapa(f"região {nome}: não achei o estado {p['estado']!r} (o Natural Earth 1:50m só traz estados de Brasil, EUA, Canadá, Rússia, Índia, China, Indonésia, Austrália e África do Sul; para outros, use poligono=[(lon, lat), ...])")
        elif "pais" in p:
            _paises = _paises or _geo("ne_50m_admin_0_countries")
            alvo = str(p["pais"]).lower()
            for ft in _paises["features"]:
                pr = ft["properties"]
                if alvo in (str(pr.get(k, "")).lower() for k in ("ADMIN", "NAME", "NAME_LONG", "NAME_PT", "ISO_A3")):
                    achou += [poly[0] for poly in _poligonos(ft["geometry"])]
            if not achou: raise ErroDeMapa(f"região {nome}: não achei o país {p['pais']!r} (use o nome em inglês do Natural Earth, o nome em português ou a sigla ISO de 3 letras)")
        else:
            raise ErroDeMapa(f"região {nome}: cada pedaço é dict(pais=...), dict(estado=...) ou dict(poligono=[...])")
        dentro = [a for a in achou if _na_caixa(_centro(a), p.get("caixa"))]
        if not dentro: raise ErroDeMapa(f"região {nome}: a caixa {p.get('caixa')} não pegou nenhum polígono")
        aneis += dentro
    return aneis


def _fronteiras():
    linhas = []
    pedidos = CFG.get("fronteiras") or []
    if pedidos == "todas": pedidos = ["todas"]
    arquivo = None
    for p in pedidos:
        if isinstance(p, dict) and "linha" in p:
            linhas.append(np.array([M(lo, la) for lo, la in p["linha"]], np.float64)); continue
        arquivo = arquivo or _geo("ne_50m_admin_0_boundary_lines_land")
        caixa = None if p == "todas" else p.get("caixa") if isinstance(p, dict) else None
        if p != "todas" and not caixa: raise ErroDeMapa("fronteiras: cada item é dict(caixa=(lon0, lat0, lon1, lat1)), dict(linha=[(lon, lat), ...]) ou \"todas\"")
        for ft in arquivo["features"]:
            g = ft["geometry"]
            for ln in ([g["coordinates"]] if g["type"] == "LineString" else g["coordinates"]):
                a = np.asarray(ln, np.float64)[:, :2]
                if caixa and not all(_na_caixa((volta(lo), la), caixa) for lo, la in a): continue
                if a[:, 1].max() < A0 or a[:, 1].min() > A1: continue
                linhas.append(np.array([M(lo, la) for lo, la in a], np.float64))
    return linhas


def chave():
    return hashlib.sha1(json.dumps([VERSAO, CFG, round(K, 3)], sort_keys=True, default=str, ensure_ascii=False).encode()).hexdigest()[:12]


def montar(pasta):
    """Devolve (mips, pinturas). Desenha o mapa se ainda não há um guardado para esta configuração."""
    destino = os.path.join(pasta, chave())
    if not os.path.exists(os.path.join(destino, "pronto")):
        if os.path.isdir(pasta):   # só um mapa guardado por cena: o da configuração de agora
            for velho in os.listdir(pasta): shutil.rmtree(os.path.join(pasta, velho), ignore_errors=True)
        os.makedirs(destino, exist_ok=True)
        _desenhar(destino)
        open(os.path.join(destino, "pronto"), "w").write("1")
    return _carregar(destino)


def _desenhar(destino):
    w, h = MW, MH
    terra_g = _geo("ne_50m_land")
    fora, buracos = [], []
    for ft in terra_g["features"]:
        for poly in _poligonos(ft["geometry"]):
            fora += _copias(poly[0])
            for b in poly[1:]: buracos += _copias(b)
    im = Image.new("L", (w, h), 0); d = ImageDraw.Draw(im)
    for r, _ in fora: d.polygon([tuple(p) for p in r], fill=255)
    for r, _ in buracos: d.polygon([tuple(p) for p in r], fill=0)
    terra = np.asarray(im) > 127
    # regiões em destaque: hachura cruzada no mapa e uma camada de tinta amarela para cada uma
    regioes = {}
    destaque = np.zeros((h, w), bool)
    for nome, pedacos in (CFG.get("regioes") or {}).items():
        im = Image.new("L", (w, h), 0); d = ImageDraw.Draw(im)
        for anel in _aneis_da_regiao(nome, pedacos):
            for r, _ in _copias(anel): d.polygon([tuple(p) for p in r], fill=255)
        m = (np.asarray(im) > 127) & terra
        if not m.any(): raise ErroDeMapa(f"região {nome}: ficou fora da janela do mapa")
        regioes[nome] = m; destaque |= m
    tinta = np.zeros((h, w), np.float32)
    dist = cv2.distanceTransform((~terra).astype(np.uint8), cv2.DIST_L2, 5)
    for d0, wd in [(8, 2.2), (19, 1.8), (32, 1.5), (48, 1.3)]:      # o mar: 4 linhas paralelas ao litoral
        tinta = np.maximum(tinta, np.clip(1 - np.abs(dist - d0) / wd, 0, 1) * 0.85)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    onda = np.abs(((yy + 4 * np.sin(xx / 46)) % 22) - 11) < 1.1      # e linhas onduladas a cada 22 px
    tinta = np.maximum(tinta, onda * (dist > 64) * 0.42); del onda, dist
    h1 = np.abs(((xx + yy) % 13) - 6.5) < 1.2
    tinta = np.maximum(tinta, destaque * h1 * 0.7); del h1
    h2 = np.abs(((xx - yy) % 13) - 6.5) < 1.1
    tinta = np.maximum(tinta, destaque * h2 * 0.45); del h2
    tinta = np.maximum(tinta, (terra & ~destaque) * (np.abs(((xx + yy * 0.3) % 22) - 11) < 1.0) * 0.38)
    del xx, yy
    im = Image.fromarray((tinta * 255).astype(np.uint8)); del tinta
    d = ImageDraw.Draw(im)

    def tracejado(q, wd, cheio=22, periodo=40):
        res = np.asarray(q, np.float64)
        if len(res) < 2: return
        seg = np.hypot(*np.diff(res, axis=0).T); L = np.concatenate([[0], np.cumsum(seg)])
        s = np.arange(0, L[-1], 2.0); px, py = np.interp(s, L, res[:, 0]), np.interp(s, L, res[:, 1]); on = (s % periodo) < cheio
        for i in range(1, len(s)):
            if on[i]: d.line([(px[i - 1], py[i - 1]), (px[i], py[i])], fill=255, width=wd)
    # quadrícula pontilhada a cada 10 graus
    for lon in range(int(math.ceil(L0 / 10) * 10), int(L1) + 1, 10):
        x = (lon - L0) * COS * K; tracejado([(x, 0), (x, h)], 2)
    for lat in range(int(math.ceil(A0 / 10) * 10), int(A1) + 1, 10):
        y = (A1 - lat) * K; tracejado([(0, y), (w, y)], 2)
    # litorais: o contorno de cada anel (os segmentos sobre a costura do meridiano 180 não são litoral)
    for r, costura in fora + buracos:
        if len(r) < 4: continue
        q = np.vstack([r, r[:1]]); c = np.concatenate([costura, costura[:1]]); wd = 6 if np.ptp(r[:, 0]) > 60 else 4
        corte = c[:-1] & c[1:]
        trecho = [tuple(q[0])]
        for i in range(len(q) - 1):
            if corte[i]:
                if len(trecho) > 1: d.line(trecho, fill=255, width=wd, joint="curve")
                trecho = [tuple(q[i + 1])]
            else: trecho.append(tuple(q[i + 1]))
        if len(trecho) > 1: d.line(trecho, fill=255, width=wd, joint="curve")
    for b in _fronteiras(): tracejado([tuple(p) for p in b], 4)
    for c in (CFG.get("cidades") or {}).values():
        x, y = M(*c); d.ellipse([x - 10, y - 10, x + 10, y + 10], fill=255)
    if CFG.get("rosa"):
        lon, lat, R = CFG["rosa"]; cx, cy = M(lon, lat)
        d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=255, width=4); d.ellipse([cx - R * .8, cy - R * .8, cx + R * .8, cy + R * .8], outline=255, width=2)
        for k in range(8):
            a = k * math.pi / 4 - math.pi / 2; rr = R * (1.3 if k % 2 == 0 else 0.8)
            ponta = (cx + math.cos(a) * rr, cy + math.sin(a) * rr)
            e = (cx + math.cos(a + 0.35) * R * .2, cy + math.sin(a + 0.35) * R * .2); r_ = (cx + math.cos(a - 0.35) * R * .2, cy + math.sin(a - 0.35) * R * .2)
            d.polygon([ponta, e, (cx, cy)], fill=255); d.line([ponta, r_, (cx, cy)], fill=255, width=3)
    for rot in (CFG.get("rotulos") or []):
        try: texto, lon, lat, fname, size, sp = rot
        except Exception: raise ErroDeMapa(f"rótulo {rot!r}: o formato é (texto, lon, lat, fonte, tamanho, espaço)")
        f = font(fname, int(size)); x, y = M(lon, lat)
        x -= (sum(f.getlength(c) for c in texto) + sp * (len(texto) - 1)) / 2
        for c in texto:
            d.text((x, y), c, font=f, fill=235); x += f.getlength(c) + sp
    a = np.asarray(im, np.float32) / 255
    cv2.imwrite(os.path.join(destino, "mapa.png"), (255 - a * 230).astype(np.uint8))
    # tinta amarela de cada região, em meia resolução e recortada na caixa dela (multiplicada sobre o mapa)
    indice = {}
    for i, (nome, m) in enumerate(regioes.items()):
        ys, xs = np.nonzero(m); F = 24
        x0, x1, y0, y1 = max(0, xs.min() - F), min(w, xs.max() + F), max(0, ys.min() - F), min(h, ys.max() + F)
        x0 -= x0 % 2; y0 -= y0 % 2
        rec = m[y0:y1, x0:x1].astype(np.uint8) * 255
        cm = cv2.resize(rec, (max(1, rec.shape[1] // 2), max(1, rec.shape[0] // 2)), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        r = np.random.default_rng(5 + i)
        st = cv2.blur(r.normal(0, 1, cm.shape).astype(np.float32), (61, 3)); st /= st.std() + 1e-6
        aspero = cv2.GaussianBlur(r.normal(0, 1, cm.shape).astype(np.float32), (0, 0), 4)
        am = np.clip(cv2.GaussianBlur(cm, (0, 0), 1.5) * 1.2 + aspero * 0.25 - 0.1, 0, 1) * (cv2.GaussianBlur(cm, (0, 0), 3) > 0.02)
        am *= 1 - 0.35 * (cv2.GaussianBlur(r.normal(0, 1, cm.shape).astype(np.float32), (0, 0), 1.0) > 0.7)
        np.savez_compressed(os.path.join(destino, f"tinta{i}.npz"), a=am.astype(np.float16), s=np.clip(1 + 0.05 * st, 0.85, 1.1).astype(np.float16))
        indice[nome] = {"arquivo": f"tinta{i}.npz", "x0": int(x0), "y0": int(y0), "y_sul": int(ys.max()), "y_norte": int(ys.min()), "x_oeste": int(xs.min()), "x_leste": int(xs.max())}
    json.dump(indice, open(os.path.join(destino, "tintas.json"), "w"))


def _carregar(destino):
    g0 = cv2.imread(os.path.join(destino, "mapa.png"), cv2.IMREAD_GRAYSCALE)
    mips = [g0]
    for _ in range(3): mips.append(cv2.resize(mips[-1], (mips[-1].shape[1] // 2, mips[-1].shape[0] // 2), interpolation=cv2.INTER_AREA))
    pinturas = {}
    for nome, r in json.load(open(os.path.join(destino, "tintas.json"))).items():
        z = np.load(os.path.join(destino, r["arquivo"]))
        pinturas[nome] = dict(r, a=z["a"].astype(np.float32), s=z["s"].astype(np.float32))
    return mips, pinturas
