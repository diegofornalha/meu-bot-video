"""Figuras desenhadas por código, em tons de cinza, para virar recorte em retícula (palco.peca).
Toda figura devolve (cinza, máscara, pontos): cinza e máscara são float 0..1, pontos são lugares com nome na figura.
Figura nova: use o pintor Pic (poly, ell, line com um valor de cinza ou um degradê lin/rad) e termine com p.done().
Pessoas reais são sempre figuras genéricas, nomeadas por uma etiqueta na cena: nunca um retrato."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
import math
import numpy as np, cv2
from PIL import Image, ImageDraw

S = 2   # supersample


class Pic:
    """Grayscale painter: shapes are filled with a value field (constant or gradient), drawn in order."""

    def __init__(self, w, h):
        self.w, self.h = w, h
        self.g = np.ones((h * S, w * S), np.float32); self.m = np.zeros((h * S, w * S), np.float32)
        yy, xx = np.mgrid[0:h * S, 0:w * S].astype(np.float32); self.xx, self.yy = xx / S, yy / S

    def shape(self, draw_fn, value, blur=0.6, into_mask=True, opacity=1.0):
        im = Image.new("L", (self.w * S, self.h * S), 0); d = ImageDraw.Draw(im)
        draw_fn(d, S)
        m = np.asarray(im, np.float32) / 255
        if blur: m = cv2.GaussianBlur(m, (0, 0), blur * S)
        v = value(self.xx, self.yy) if callable(value) else value
        m = m * opacity
        self.g = self.g * (1 - m) + v * m
        if into_mask: self.m = np.maximum(self.m, m)
        return m

    def poly(self, pts, value, **k):
        return self.shape(lambda d, s: d.polygon([(x * s, y * s) for x, y in pts], fill=255), value, **k)

    def ell(self, cx, cy, rx, ry, value, **k):
        return self.shape(lambda d, s: d.ellipse([(cx - rx) * s, (cy - ry) * s, (cx + rx) * s, (cy + ry) * s], fill=255), value, **k)

    def line(self, pts, width, value, **k):
        k.setdefault("into_mask", False)
        return self.shape(lambda d, s: d.line([(x * s, y * s) for x, y in pts], fill=255, width=int(width * s), joint="curve"), value, **k)

    def shade(self, mask, field, amt):
        """Darken (amt>0) inside mask by a field 0..1."""
        self.g = np.clip(self.g - amt * field * mask, 0, 1)

    def grain_strokes(self, mask, n, length, value, width=1, seed=1, ang=None):
        r = np.random.default_rng(seed); im = Image.new("L", (self.w * S, self.h * S), 0); d = ImageDraw.Draw(im)
        ys, xs = np.nonzero(mask > 0.5)
        if not len(xs): return
        for i in r.integers(0, len(xs), n):
            x, y = xs[i] / S, ys[i] / S; a = r.uniform(0, math.pi) if ang is None else ang + r.normal(0, 0.25)
            l = r.uniform(.5, 1) * length
            d.line([(x * S, y * S), ((x + math.cos(a) * l) * S, (y + math.sin(a) * l) * S)], fill=255, width=int(width * S))
        m = cv2.GaussianBlur(np.asarray(im, np.float32) / 255, (0, 0), 0.5 * S) * mask
        self.g = self.g * (1 - m) + value * m

    def done(self):
        g = cv2.resize(self.g, (self.w, self.h), interpolation=cv2.INTER_AREA)
        m = cv2.resize(self.m, (self.w, self.h), interpolation=cv2.INTER_AREA)
        return np.clip(g, 0, 1), np.clip(m, 0, 1)


def lin(x0, y0, x1, y1, v0, v1):
    """Linear gradient value field from point 0 (v0) to point 1 (v1)."""
    def f(xx, yy):
        dx, dy = x1 - x0, y1 - y0; L2 = dx * dx + dy * dy
        t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / L2, 0, 1)
        return v0 + (v1 - v0) * t
    return f


def rad(cx, cy, r, v0, v1):
    def f(xx, yy):
        t = np.clip(np.hypot(xx - cx, yy - cy) / r, 0, 1)
        return v0 + (v1 - v0) * t
    return f


# =============================================================== the king (photo)
def rei(humor="satisfeito"):
    w, h = 760, 860; p = Pic(w, h)
    cx, hy = 380, 318
    # robe body with rounded shoulders
    p.poly([(60, 860), (95, 610), (150, 540), (250, 500), (510, 500), (610, 540), (665, 610), (700, 860)], lin(0, 500, 0, 860, 0.34, 0.2))
    p.ell(170, 600, 95, 85, lin(0, 520, 0, 690, 0.36, 0.28)); p.ell(590, 600, 95, 85, lin(0, 520, 0, 690, 0.36, 0.28))
    for x0 in (180, 260, 500, 590):
        p.line([(x0, 660), (x0 + 10, 760), (x0 - 6, 860)], 14, 0.12, blur=6)
    # inner tunic + buttons
    p.poly([(330, 540), (430, 540), (452, 860), (308, 860)], lin(0, 540, 0, 860, 0.55, 0.42))
    for y in range(620, 860, 60): p.ell(380, y, 9, 9, 0.85)
    # ermine cape draped over the shoulders, scalloped hem
    hem = [(130, 585)]
    for k in range(13):
        x = 130 + k * 38.5; hem += [(x + 19, 612 + (8 if k % 2 else 0)), (x + 38.5, 590)]
    cape = [(150, 540), (240, 492), (330, 470), (430, 470), (520, 492), (610, 540), (630, 588)] + hem[::-1]
    p.poly(cape, lin(0, 470, 0, 610, 0.95, 0.78))
    p.poly([(320, 476), (440, 476), (420, 545), (380, 560), (340, 545)], lin(0, 476, 0, 560, 0.45, 0.3))
    r = np.random.default_rng(3)
    for _ in range(30):
        x, y = r.uniform(165, 600), r.uniform(505, 585)
        if 315 < x < 445 and y < 560: continue
        p.poly([(x - 4, y - 6), (x + 4, y - 6), (x, y + 10)], 0.08)
    # neck
    p.poly([(335, 400), (425, 400), (420, 480), (340, 480)], 0.55)
    # hair sides (curls)
    for side in (-1, 1):
        for i, (dx, dy, rr) in enumerate([(112, -40, 34), (122, 0, 36), (118, 42, 34), (104, 82, 30), (86, 116, 26)]):
            p.ell(cx + side * dx, hy + dy, rr, rr * 1.05, rad(cx + side * dx - 8, hy + dy - 10, rr * 1.3, 0.62, 0.35))
    # face
    face = p.ell(cx, hy, 104, 128, lambda xx, yy: 0.74 - 0.16 * np.clip((xx - cx + 30) / 140, 0, 1) - 0.06 * np.clip((yy - hy) / 128, 0, 1))
    # beard
    beard = p.poly([(282, 330), (300, 420), (340, 470), (380, 486), (420, 470), (460, 420), (478, 330), (452, 360), (420, 395), (380, 402), (340, 395), (308, 360)],
                   lin(0, 340, 0, 486, 0.42, 0.28))
    p.grain_strokes(beard, 260, 14, 0.15, 1, seed=4, ang=math.pi / 2)
    # mustache
    p.poly([(338, 380), (360, 368), (380, 374), (400, 368), (424, 380), (412, 392), (380, 386), (348, 392)], 0.22)
    # mouth
    if humor == "satisfeito":
        p.line([(352, 403), (372, 408), (396, 404), (414, 394)], 4, 0.1)
    else:
        p.line([(350, 412), (366, 403), (394, 403), (412, 413)], 4, 0.1)
    # nose
    p.poly([(372, 300), (366, 352), (380, 362), (396, 352), (388, 300)], lambda xx, yy: 0.68 - 0.12 * np.clip((xx - 372) / 24, 0, 1))
    p.line([(366, 352), (374, 358)], 3, 0.25); p.line([(386, 358), (396, 352)], 3, 0.25)
    # eyes
    for side in (-1, 1):
        ex, ey = cx + side * 42, 290
        p.ell(ex, ey, 17, 8, 0.93)
        look = 0 if humor == "satisfeito" else 5
        p.ell(ex + side * 2, ey + 1 + look * 0.4, 6.5, 6.5, 0.08)
        if humor == "satisfeito":   # heavy lid
            p.poly([(ex - 19, ey - 1), (ex + 19, ey - 1), (ex + 19, ey - 12), (ex - 19, ey - 12)], 0.6, blur=1)
            p.line([(ex - 19, ey - 1), (ex + 19, ey - 1)], 3, 0.18)
        else:
            p.line([(ex - 18, ey - 7), (ex, ey - 10), (ex + 18, ey - 7)], 3, 0.2)
        # brows
        if humor == "satisfeito":
            by = 258 if side == -1 else 252
            p.line([(ex - 24, by + 4), (ex, by - 4 - (6 if side == 1 else 0)), (ex + 24, by + 2)], 9, 0.25)
        else:
            p.line([(ex - side * 24, 246), (ex + side * 22, 258)], 9, 0.25)
        p.ell(ex, ey + 22, 18, 6, 0.6, opacity=0.4, blur=4, into_mask=False)
    # crown
    band = p.poly([(282, 168), (478, 168), (472, 214), (288, 214)], lin(282, 0, 478, 0, 0.88, 0.55))
    for i, x in enumerate([295, 338, 380, 422, 465]):
        top = 92 if i == 2 else 112
        p.poly([(x - 20, 172), (x, top), (x + 20, 172)], lin(x - 20, 0, x + 20, 0, 0.9, 0.55))
        p.ell(x, top - 4, 9, 9, 0.92)
        p.ell(x - 2, top - 6, 3, 3, 1.0, into_mask=False)
    p.poly([(372, 92), (388, 92), (388, 76), (372, 76)], 0.85); p.poly([(366, 80), (394, 80), (394, 88), (366, 88)], 0.85)
    for x in (305, 345, 380, 415, 455):
        p.ell(x, 191, 10, 12, 0.15); p.ell(x - 3, 187, 3, 3, 0.8, into_mask=False)
    p.line([(286, 206), (474, 206)], 2, 0.4)
    g, m = p.done()
    return g, m, {"face": (380, 318), "crown": (380, 150), "mouth": (382, 404), "chest": (380, 650)}


# =============================================================== fish (photo)
def peixe():
    w, h = 640, 400; p = Pic(w, h)
    # tail
    p.poly([(470, 200), (620, 80), (590, 200), (625, 320)], lin(470, 0, 625, 0, 0.5, 0.3))
    for k in range(6): p.line([(490, 200), (600, 95 + k * 42)], 2, 0.25)
    # fins
    p.poly([(230, 92), (300, 30), (380, 50), (400, 100)], lin(0, 30, 0, 100, 0.35, 0.55))
    p.poly([(260, 300), (300, 360), (360, 345), (360, 300)], 0.45)
    body = p.ell(285, 200, 225, 118, lambda xx, yy: 0.35 + 0.5 * np.clip((yy - 90) / 220, 0, 1))
    # scales
    r = np.random.default_rng(2)
    for row in range(-3, 4):
        for col in range(0, 9):
            x = 170 + col * 38 + (row % 2) * 19; y = 200 + row * 30
            if ((x - 285) / 225) ** 2 + ((y - 200) / 118) ** 2 < 0.8:
                p.shape(lambda d, s, x=x, y=y: d.arc([(x - 18) * s, (y - 18) * s, (x + 18) * s, (y + 18) * s], 300, 60, fill=255, width=int(2.4 * s)), 0.2, into_mask=False)
    # gill
    p.shape(lambda d, s: d.arc([110 * s, 120 * s, 200 * s, 290 * s], 290, 70, fill=255, width=int(5 * s)), 0.2, into_mask=False)
    # eye
    p.ell(118, 165, 30, 30, 0.95); p.ell(124, 166, 15, 15, 0.05); p.ell(119, 159, 5, 5, 1.0, into_mask=False)
    # happy mouth
    p.shape(lambda d, s: d.arc([66 * s, 186 * s, 116 * s, 232 * s], 20, 160, fill=255, width=int(5 * s)), 0.08, into_mask=False)
    # pectoral fin
    p.poly([(215, 215), (275, 250), (250, 280), (205, 245)], 0.6)
    g, m = p.done()
    return g, m, {"face": (115, 185), "body": (300, 200)}


# =============================================================== small props (photos)
def bau():
    w, h = 380, 330; p = Pic(w, h)
    front = p.poly([(30, 120), (250, 120), (250, 315), (30, 315)], lin(30, 0, 250, 0, 0.72, 0.58))
    top = p.poly([(30, 120), (130, 40), (350, 40), (250, 120)], lin(0, 40, 0, 120, 0.9, 0.8))
    side = p.poly([(250, 120), (350, 40), (350, 235), (250, 315)], lin(250, 0, 350, 0, 0.45, 0.32))
    for y in (168, 216, 264): p.line([(32, y), (248, y)], 2, 0.35)
    for t in (0.33, 0.66): p.line([(30 + 100 * t, 120 - 80 * t), (250 + 100 * t, 120 - 80 * t)], 2, 0.6)
    p.grain_strokes(front, 160, 30, 0.5, 1, seed=8, ang=0)
    for (a, b) in [((30, 130), (250, 130)), ((30, 305), (250, 305))]: p.line([a, b], 10, 0.25)
    for x, y in [(42, 130), (238, 130), (42, 305), (238, 305), (140, 130), (140, 305)]: p.ell(x, y, 4, 4, 0.9, into_mask=False)
    # stencilled diamond mark (no letters)
    p.poly([(140, 180), (185, 218), (140, 256), (95, 218)], 0.42, opacity=0.8, into_mask=False)
    p.poly([(140, 196), (166, 218), (140, 240), (114, 218)], 0.66, into_mask=False)
    g, m = p.done(); return g, m, {"c": (190, 180)}


def xicara():
    w, h = 320, 220; p = Pic(w, h)
    p.ell(160, 185, 150, 30, lin(0, 160, 0, 215, 0.9, 0.6))
    p.ell(160, 180, 100, 16, 0.55, into_mask=False)
    p.shape(lambda d, s: d.ellipse([228 * s, 70 * s, 300 * s, 150 * s], outline=255, width=int(14 * s)), 0.7)
    p.shape(lambda d, s: d.chord([60 * s, -10 * s, 260 * s, 190 * s], 0, 180, fill=255), lin(60, 0, 260, 0, 0.92, 0.62))
    p.poly([(60, 82), (260, 82), (260, 92), (60, 92)], 0.92)
    p.ell(160, 88, 100, 20, 0.95); p.ell(160, 90, 88, 14, 0.25)
    for x in range(85, 245, 32): p.ell(x, 130, 9, 9, 0.35, into_mask=False)
    p.line([(72, 112), (248, 112)], 3, 0.45)
    g, m = p.done(); return g, m, {}


def pena():
    w, h = 460, 170; p = Pic(w, h)
    pts = [(30, 150), (120, 105), (240, 55), (360, 20), (440, 10), (400, 40), (300, 95), (180, 140), (60, 160)]
    v = p.poly(pts, lin(30, 150, 440, 10, 0.55, 0.9))
    for k in range(30):
        t = k / 30; x, y = 60 + 370 * t, 150 - 135 * t
        p.line([(x, y), (x + 30 - 10 * t, y - 26 + 10 * t)], 1.4, 0.3)
        p.line([(x, y), (x + 14, y + 20 - 8 * t)], 1.4, 0.35)
    p.line([(20, 160), (440, 12)], 3, 0.25)
    p.poly([(4, 168), (30, 150), (40, 162)], 0.1)
    g, m = p.done(); return g, m, {}


def tambor():
    w, h = 300, 300; p = Pic(w, h)
    p.poly([(40, 90), (260, 90), (260, 250), (40, 250)], lin(40, 0, 260, 0, 0.7, 0.4))
    p.ell(150, 250, 110, 28, 0.4)
    p.ell(150, 90, 110, 28, lin(0, 62, 0, 118, 0.95, 0.82))
    p.line([(42, 104), (258, 104)], 10, 0.3); p.line([(42, 238), (258, 238)], 10, 0.3)
    for k in range(7):
        x = 50 + k * 32; p.line([(x, 108), (x + 16, 234), (x + 32, 108)], 3, 0.92)
    for a, b in [((70, 20), (200, 120)), ((240, 12), (120, 116))]:
        p.line([a, b], 9, 0.55, into_mask=True); p.ell(a[0], a[1], 10, 10, 0.75)
    g, m = p.done(); return g, m, {}


def linha_rabiscada(d, x0, x1, y, size, r, S2, width=1.6, gaps=True):
    x = x0; pts = []
    while x < x1:
        wl = r.uniform(25, 70) * size / 10 if gaps else (x1 - x0)
        xe = min(x1, x + wl); n = max(3, int((xe - x) / (size * 0.45)))
        xs = np.linspace(x, xe, n)
        ys = y + np.sin(np.linspace(0, n * 2.1, n) + r.uniform(0, 6)) * size * 0.32 + r.normal(0, size * 0.08, n)
        for k in range(n):
            if r.random() < 0.18: ys[k] = y - size * 0.8   # ascenders
        d.line([(a * S2, b * S2) for a, b in zip(xs, ys)], fill=255, width=max(1, int(width * S2)), joint="curve")
        x = xe + size * 0.7


def documento():
    w, h = 700, 860; S2 = 2
    im = Image.new("L", (w * S2, h * S2), 0); d = ImageDraw.Draw(im); r = np.random.default_rng(12)
    # heading: two big ornate lines
    for i, (y, sz) in enumerate([(70, 26), (120, 30)]):
        linha_rabiscada(d, 90 + i * 20, w - 90 - i * 20, y, sz, r, S2, width=3.2)
    # body text block
    for k in range(26):
        y = 190 + k * 17.5
        linha_rabiscada(d, 56, w - 56 - (r.uniform(0, 200) if k % 7 == 6 else 0), y, 7.5, r, S2, width=1.2)
    # signatures in columns, with one big signature in the middle
    sig_y = 680
    big = [(240, 668), (262, 640), (280, 676), (300, 642), (318, 680), (342, 646), (360, 682), (392, 650), (420, 686), (450, 660), (470, 672), (430, 700), (260, 698)]
    d.line([(x * S2, y * S2) for x, y in big], fill=255, width=int(4 * S2), joint="curve")
    for col in range(5):
        for row in range(5):
            x = 60 + col * 128; y = sig_y + 40 + row * 24
            if 210 < x < 480 and row < 1: continue
            linha_rabiscada(d, x, x + r.uniform(60, 100), y, 8, r, S2, width=1.3, gaps=False)
    ink = cv2.resize(np.asarray(im, np.float32) / 255, (w, h), interpolation=cv2.INTER_AREA)
    # aged paper: stains, darker edges, rolled top/bottom shading
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    edge = np.minimum.reduce([xx, w - xx, yy, h - yy])
    stain = cv2.GaussianBlur(r.normal(0, 1, (h, w)).astype(np.float32), (0, 0), 40); stain /= stain.std()
    tone = 0.97 - 0.10 * np.clip(1 - edge / 60, 0, 1) - 0.035 * np.clip(stain, -1, 2)
    roll = 0.12 * (np.clip(1 - yy / 26, 0, 1) + np.clip(1 - (h - yy) / 26, 0, 1))
    gray = np.clip(tone - roll - ink * 0.85, 0, 1)
    # hatch shading on the rolls (engraving style)
    hat = (np.abs((xx % 6) - 3) < 0.7) & ((yy < 26) | (yy > h - 26))
    gray = np.where(hat, gray * 0.55, gray)
    return gray, np.ones((h, w), np.float32), {"sig": (355, 668), "head": (350, 95), "body": (350, 400)}


# =============================================================== Alaska story props (photos)
def coroa():
    w, h = 360, 260; p = Pic(w, h)
    band = p.poly([(50, 170), (310, 170), (300, 236), (60, 236)], lin(50, 0, 310, 0, 0.88, 0.5))
    for i, x in enumerate([60, 120, 180, 240, 300]):
        top = 30 if i == 2 else 62
        p.poly([(x - 30, 176), (x, top), (x + 30, 176)], lin(x - 30, 0, x + 30, 0, 0.92, 0.5))
        p.ell(x, top - 6, 13, 13, 0.95); p.ell(x - 3, top - 9, 4, 4, 1.0, into_mask=False)
    p.poly([(60, 150), (300, 150), (304, 178), (56, 178)], lin(0, 150, 0, 178, 0.35, 0.22))
    for x in (85, 135, 180, 225, 275):
        p.ell(x, 203, 14, 17, 0.15); p.ell(x - 4, 197, 4, 4, 0.85, into_mask=False)
    p.line([(58, 226), (302, 226)], 3, 0.35)
    g, m = p.done(); return g, m, {}


def saco_de_dinheiro(vazio=True):
    w, h = 300, 340; p = Pic(w, h)
    if vazio:   # limp, nearly flat sack
        body = p.poly([(40, 330), (30, 250), (70, 190), (120, 160), (180, 160), (235, 195), (270, 260), (262, 330)], lin(30, 0, 270, 0, 0.78, 0.45))
    else:
        body = p.ell(150, 230, 125, 105, lin(30, 0, 270, 0, 0.8, 0.45))
    p.poly([(115, 165), (100, 90), (130, 110), (150, 80), (172, 110), (200, 88), (186, 165)], lin(0, 80, 0, 165, 0.82, 0.55))
    p.line([(108, 160), (194, 160)], 12, 0.22)
    p.grain_strokes(body, 120, 26, 0.55, 1, seed=6, ang=1.4)
    p.line([(70, 300), (120, 290), (180, 296), (240, 305)], 3, 0.35)
    g, m = p.done(); return g, m, {}


def bandeira(arriada=False):
    """A plain three-band flag on a pole (no emblem)."""
    w, h = 380, 520; p = Pic(w, h)
    p.poly([(40, 20), (52, 20), (52, 520), (40, 520)], lin(40, 0, 52, 0, 0.75, 0.35))
    p.ell(46, 16, 12, 12, 0.85)
    y0 = 300 if arriada else 40
    for k, v in enumerate([0.94, 0.5, 0.26]):
        y = y0 + k * 62
        wave = [(52, y), (180, y - 10), (330, y + 6), (330, y + 62 + 6), (180, y + 62 - 10), (52, y + 62)]
        p.poly(wave, v)
    p.line([(52, y0), (180, y0 - 10), (330, y0 + 6), (330, y0 + 192), (180, y0 + 176), (52, y0 + 186)], 3, 0.2)
    g, m = p.done(); return g, m, {}


def bateia():
    w, h = 380, 230; p = Pic(w, h)
    p.ell(190, 120, 180, 100, lin(0, 20, 0, 220, 0.55, 0.3))
    p.ell(190, 112, 150, 78, lin(0, 40, 0, 190, 0.35, 0.6))
    r = np.random.default_rng(9)
    for _ in range(9):
        x, y = r.uniform(110, 270), r.uniform(85, 150); rr = r.uniform(9, 17)
        pts = [(x + math.cos(a) * rr * r.uniform(.7, 1.2), y + math.sin(a) * rr * r.uniform(.7, 1.1)) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]
        p.poly(pts, rad(x - 4, y - 4, rr * 1.4, 0.95, 0.55))
    g, m = p.done(); return g, m, {}


def torre_de_petroleo():
    w, h = 300, 520; p = Pic(w, h)
    L, R, T = (30, 510), (270, 510), (150, 30)
    for a, b in [(L, T), (R, T)]: p.line([a, b], 12, 0.25, into_mask=True)
    for k in range(1, 7):
        y = 510 - k * 70; t = (510 - y) / 480
        xl, xr = 30 + 120 * t, 270 - 120 * t
        p.line([(xl, y), (xr, y)], 6, 0.3, into_mask=True)
        y2 = y + 70; t2 = (510 - y2) / 480; xl2, xr2 = 30 + 120 * t2, 270 - 120 * t2
        p.line([(xl, y), (xr2, y2)], 4, 0.4, into_mask=True); p.line([(xr, y), (xl2, y2)], 4, 0.4, into_mask=True)
    p.poly([(120, 20), (180, 20), (180, 46), (120, 46)], 0.2)
    # oil gusher
    p.poly([(140, 30), (110, -20), (150, 0), (190, -20), (160, 30)], 0.1)
    p.poly([(10, 500), (290, 500), (290, 520), (10, 520)], 0.3)
    g, m = p.done(); return g, m, {}


def moeda(texto="2"):
    w, h = 170, 170; p = Pic(w, h)
    p.ell(85, 85, 78, 78, lin(0, 0, 170, 170, 0.92, 0.5))
    p.ell(85, 85, 62, 62, lin(0, 0, 170, 170, 0.75, 0.55))
    p.shape(lambda d, s: d.ellipse([30 * s, 30 * s, 140 * s, 140 * s], outline=255, width=int(3 * s)), 0.4, into_mask=False)
    p.shape(lambda d, s: d.text((85 * s, 88 * s), str(texto)[:3], fill=255, anchor="mm", font=__import__("lib").font("serifb", (64 if len(str(texto)) < 2 else 46) * s)), 0.3, into_mask=False)
    g, m = p.done(); return g, m, {}


def relogio(hora=4):
    w, h = 260, 260; p = Pic(w, h)
    p.ell(130, 130, 120, 120, lin(0, 0, 260, 260, 0.5, 0.25))
    p.ell(130, 130, 100, 100, 0.95)
    for k in range(12):
        a = k * math.pi / 6; r0 = 82 if k % 3 else 72
        p.line([(130 + math.cos(a) * r0, 130 + math.sin(a) * r0), (130 + math.cos(a) * 94, 130 + math.sin(a) * 94)], 5 if k % 3 == 0 else 3, 0.2)
    a4 = math.radians((hora % 12) * 30 - 90)
    p.line([(130, 130), (130 + math.cos(a4) * 55, 130 + math.sin(a4) * 55)], 11, 0.1)   # hour hand on 4
    p.line([(130, 130), (130, 50)], 7, 0.1)                                               # minute hand on 12
    p.ell(130, 130, 10, 10, 0.1)
    g, m = p.done(); return g, m, {}


# =============================================================== figuras gerais (viagens, gente, guerra, lugares)
def navio():
    """Veleiro de dois mastros, de lado, proa para a direita."""
    w, h = 560, 520; p = Pic(w, h)
    for x, topo in ((210, 40), (350, 70)):                                   # mastros
        p.poly([(x - 5, topo), (x + 5, topo), (x + 6, 372), (x - 6, 372)], lin(x - 6, 0, x + 6, 0, 0.5, 0.25))
    for x0, y0, lw, lh in ((120, 70, 170, 110), (130, 200, 190, 130), (268, 100, 150, 100), (276, 218, 168, 116)):   # velas enfunadas
        p.poly([(x0, y0), (x0 + lw, y0 + 6), (x0 + lw + 22, y0 + lh * 0.5), (x0 + lw + 4, y0 + lh), (x0 - 6, y0 + lh - 4), (x0 + 14, y0 + lh * 0.5)],
               lin(x0, 0, x0 + lw + 22, 0, 0.96, 0.72))
        p.line([(x0 + 14, y0 + lh * 0.5), (x0 + lw + 22, y0 + lh * 0.5)], 2, 0.55)
    p.poly([(440, 372), (540, 300), (452, 330)], lin(440, 0, 540, 0, 0.9, 0.7))          # vela de proa
    p.line([(205, 44), (540, 300)], 2, 0.3); p.line([(210, 40), (60, 360)], 2, 0.3)
    p.poly([(210, 40), (262, 52), (210, 64)], 0.3)                                        # flâmula
    casco = p.poly([(40, 362), (540, 362), (500, 410), (462, 452), (120, 452), (70, 420)], lin(0, 362, 0, 452, 0.42, 0.16))
    p.poly([(40, 362), (540, 362), (530, 380), (48, 380)], 0.62)
    for x in range(110, 480, 46): p.ell(x, 408, 7, 7, 0.08)
    p.grain_strokes(casco, 90, 40, 0.1, 1, seed=14, ang=0.0)
    g, m = p.done(); return g, m, {"proa": (540, 362), "convés": (290, 362)}


def pessoa(roupa=0.42, cabeca=None, barba=False, cajado=False, humor="neutro"):
    """Figura genérica de túnica, de frente: nunca o retrato de alguém (o nome vai numa etiqueta).
    roupa = tom da túnica (0 escuro a 1 claro); cabeca = None, "turbante", "coroa", "capacete" ou "veu"."""
    w, h = 380, 680; p = Pic(w, h); cx = 190; claro = min(0.95, roupa + 0.22)
    if cajado:
        p.poly([(318, 110), (330, 110), (334, 670), (322, 670)], lin(318, 0, 334, 0, 0.5, 0.25)); p.ell(324, 108, 12, 12, 0.4)
    p.poly([(70, 680), (92, 330), (130, 262), (250, 262), (288, 330), (310, 680)], lin(70, 0, 310, 0, claro, roupa * 0.75))   # túnica
    p.poly([(92, 330), (130, 262), (150, 280), (128, 470), (84, 480)], lin(84, 0, 150, 0, claro, roupa))                     # mangas
    p.poly([(288, 330), (250, 262), (230, 280), (252, 470), (296, 480)], lin(230, 0, 296, 0, roupa, roupa * 0.7))
    p.ell(106, 486, 22, 20, 0.7); p.ell(274, 486, 22, 20, 0.62)                                                            # mãos
    p.poly([(96, 420), (284, 420), (286, 446), (94, 446)], roupa * 0.5)                                                    # faixa
    for x in (140, 190, 240): p.line([(x, 450), (x + (x - cx) * 0.12, 680)], 6, roupa * 0.62, blur=3)
    p.poly([(162, 232), (218, 232), (222, 276), (158, 276)], 0.6)                                                          # pescoço
    if cabeca == "veu": p.poly([(96, 300), (104, 150), (150, 80), (230, 80), (276, 150), (284, 300), (240, 250), (140, 250)], lin(96, 0, 284, 0, 0.9, 0.6))
    else: p.ell(cx, 150, 86, 92, rad(cx - 20, 120, 130, 0.3, 0.14))                                                        # cabelo
    p.ell(cx, 168, 70, 84, lambda xx, yy: 0.76 - 0.14 * np.clip((xx - cx + 20) / 100, 0, 1))                               # rosto
    if barba:
        b = p.poly([(126, 186), (138, 250), (166, 286), (190, 296), (214, 286), (242, 250), (254, 186), (232, 216), (190, 228), (148, 216)], lin(0, 190, 0, 296, 0.36, 0.2))
        p.grain_strokes(b, 140, 12, 0.1, 1, seed=8, ang=math.pi / 2)
    for lado in (-1, 1):
        p.ell(cx + lado * 28, 160, 6, 7, 0.08)
        p.line([(cx + lado * 16, 142 + (4 if humor == "triste" else 0)), (cx + lado * 42, 142 + (-4 if humor == "triste" else 0 if humor == "neutro" else 4))], 5, 0.2)
    p.line([(cx - 4, 168), (cx - 8, 194), (cx + 6, 196)], 3, 0.4)
    boca = {"neutro": [(172, 220), (208, 220)], "feliz": [(170, 214), (190, 224), (210, 214)], "triste": [(170, 224), (190, 214), (210, 224)]}[humor if humor in ("feliz", "triste") else "neutro"]
    p.line(boca, 4, 0.12)
    if cabeca == "turbante":
        p.ell(cx, 98, 96, 56, lin(94, 0, 286, 0, 0.94, 0.62))
        for k in range(4): p.line([(100 + k * 8, 96 + k * 10), (190, 62 + k * 14), (282 - k * 8, 100 + k * 8)], 3, 0.5)
    elif cabeca == "coroa":
        p.poly([(118, 96), (262, 96), (258, 128), (122, 128)], lin(118, 0, 262, 0, 0.9, 0.55))
        for x in (128, 159, 190, 221, 252): p.poly([(x - 16, 98), (x, 50), (x + 16, 98)], lin(x - 16, 0, x + 16, 0, 0.92, 0.55)); p.ell(x, 48, 7, 7, 0.92)
    elif cabeca == "capacete":
        p.poly([(104, 150), (112, 86), (150, 52), (230, 52), (268, 86), (276, 150), (240, 132), (140, 132)], lin(104, 0, 276, 0, 0.82, 0.4))
        p.poly([(182, 40), (198, 40), (202, 132), (178, 132)], 0.3)
    g, m = p.done(); return g, m, {"rosto": (190, 168), "mao": (274, 486), "pes": (190, 676)}


def tenda():
    w, h = 460, 340; p = Pic(w, h)
    p.poly([(20, 330), (230, 30), (440, 330)], lin(20, 0, 440, 0, 0.9, 0.5))
    for k in range(1, 6): p.line([(230, 30), (20 + k * 70, 330)], 4, 0.42)
    p.poly([(176, 330), (230, 150), (284, 330)], lin(0, 150, 0, 330, 0.2, 0.08))
    p.poly([(224, 30), (236, 30), (234, 4), (226, 4)], 0.3); p.poly([(234, 4), (276, 14), (234, 26)], 0.25)
    p.line([(20, 330), (440, 330)], 5, 0.25)
    g, m = p.done(); return g, m, {"porta": (230, 320)}


def espada():
    w, h = 170, 560; p = Pic(w, h)
    p.poly([(72, 400), (98, 400), (96, 60), (85, 14), (74, 60)], lin(72, 0, 98, 0, 0.96, 0.55))
    p.line([(85, 30), (85, 392)], 3, 0.6)
    p.poly([(20, 398), (150, 398), (144, 424), (26, 424)], lin(20, 0, 150, 0, 0.6, 0.28))
    p.poly([(74, 424), (96, 424), (94, 510), (76, 510)], 0.22)
    for y in range(436, 506, 14): p.line([(74, y), (96, y + 6)], 3, 0.45)
    p.ell(85, 528, 20, 20, lin(65, 0, 105, 0, 0.7, 0.3))
    g, m = p.done(); return g, m, {"ponta": (85, 14)}


def estrela():
    w, h = 320, 320; p = Pic(w, h); cx = cy = 160; pts = []
    for k in range(16):
        a = k * math.pi / 8 - math.pi / 2; r = (150 if k % 4 == 0 else 96) if k % 2 == 0 else 44
        pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    p.poly(pts, rad(cx, cy, 150, 0.98, 0.6))
    for k in range(8):
        a = k * math.pi / 4 - math.pi / 2; r = 150 if k % 2 == 0 else 96
        p.line([(cx, cy), (cx + math.cos(a) * r, cy + math.sin(a) * r)], 3, 0.45)
    g, m = p.done(); return g, m, {}


def montanha():
    w, h = 560, 380; p = Pic(w, h)
    p.poly([(300, 370), (430, 120), (550, 370)], lin(300, 0, 550, 0, 0.6, 0.28))
    p.poly([(10, 370), (230, 30), (450, 370)], lin(10, 0, 450, 0, 0.78, 0.3))
    p.poly([(230, 30), (176, 114), (208, 100), (232, 126), (258, 98), (288, 120)], 0.97)           # neve
    p.poly([(430, 120), (402, 174), (424, 164), (440, 182), (458, 174)], 0.95)
    r = np.random.default_rng(21)
    for _ in range(26):
        x = r.uniform(60, 400); y = r.uniform(160, 350)
        if abs(x - 230) * 1.55 < (y - 30): p.line([(x, y), (x - 14, y + 30)], 3, 0.32)
    g, m = p.done(); return g, m, {"cume": (230, 30)}


def trem():
    """Locomotiva a vapor, de lado, andando para a direita."""
    w, h = 640, 380; p = Pic(w, h)
    p.poly([(40, 120), (210, 120), (210, 290), (40, 290)], lin(0, 120, 0, 290, 0.5, 0.26))                     # cabine
    p.poly([(26, 96), (224, 96), (224, 124), (26, 124)], 0.2)
    p.poly([(70, 150), (180, 150), (180, 220), (70, 220)], 0.9)                                                # janela
    p.poly([(210, 170), (520, 170), (520, 290), (210, 290)], lin(0, 170, 0, 290, 0.62, 0.22))                   # caldeira
    p.ell(520, 230, 30, 60, lin(490, 0, 550, 0, 0.5, 0.2))
    for x in (290, 380, 470): p.line([(x, 172), (x, 288)], 5, 0.18)
    p.poly([(440, 60), (492, 60), (484, 172), (448, 172)], lin(440, 0, 492, 0, 0.55, 0.22)); p.poly([(428, 44), (504, 44), (498, 66), (434, 66)], 0.2)   # chaminé
    p.ell(330, 160, 26, 22, 0.3)                                                                              # domo
    for cx_, cy_, r_ in ((470, 6, 34), (420, -4, 26), (530, 0, 22)): p.ell(cx_, cy_ + 20, r_, r_ * 0.8, rad(cx_, cy_ + 12, r_ * 1.4, 0.98, 0.72))   # fumaça
    p.poly([(550, 290), (620, 340), (550, 340)], lin(550, 0, 620, 0, 0.5, 0.2))                                 # limpa-trilhos
    p.poly([(30, 286), (560, 286), (560, 306), (30, 306)], 0.16)
    for x, r_ in ((96, 50), (212, 50), (330, 44), (430, 44), (516, 30)):                                       # rodas
        y = 346 - r_ + 20
        p.ell(x, y, r_, r_, 0.14); p.ell(x, y, r_ * 0.62, r_ * 0.62, 0.72); p.ell(x, y, r_ * 0.2, r_ * 0.2, 0.14)
        for k in range(6):
            a = k * math.pi / 3; p.line([(x, y), (x + math.cos(a) * r_ * 0.6, y + math.sin(a) * r_ * 0.6)], 3, 0.2)
    p.line([(96, 334), (430, 334)], 8, 0.3)
    g, m = p.done(); return g, m, {"frente": (620, 330)}
