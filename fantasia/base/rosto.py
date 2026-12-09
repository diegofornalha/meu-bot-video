# rosto: os rostos dos bonecos, desenhados por código (numpy, que já vem no Blender) e aplicados numa calota
# na frente da cabeça. Uma imagem por expressão; o boneco troca de calota para trocar de expressão.
import math
import bpy
import bmesh
import numpy as np
import pecas

EXPRESSOES = ('neutro', 'feliz', 'susto', 'bravo', 'triste', 'falando', 'piscando')
N = 512
_v, _u = np.mgrid[0:N, 0:N]
U = (_u + 0.5) / N * 2 - 1
V = (_v + 0.5) / N * 2 - 1
PX = 2.0 / N
PRETO, BRANCO, ROSA, BOCA, LINGUA = (0.06, 0.05, 0.08), (1, 1, 1), (1.0, 0.45, 0.5), (0.55, 0.12, 0.16), (1.0, 0.55, 0.55)


def _cob(d):
    return np.clip(0.5 - d / PX, 0, 1)


def _elipse(cx, cy, rx, ry):
    return _cob((np.sqrt(((U - cx) / rx) ** 2 + ((V - cy) / ry) ** 2) - 1) * min(rx, ry))


def _traco(pts, esp):
    a = np.zeros((N, N))
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        dx, dy = x2 - x1, y2 - y1
        t = np.clip(((U - x1) * dx + (V - y1) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
        a = np.maximum(a, _cob(np.hypot(U - (x1 + t * dx), V - (y1 + t * dy)) - esp / 2))
    return a


def _arco(cx, cy, rx, ry, a0, a1, esp, n=24):
    return _traco([(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)], esp)


def _pinta(img, a, rgb, forca=1.0):
    a = a * forca
    fora = a + img[..., 3] * (1 - a)
    for k in range(3):
        img[..., k] = np.where(fora > 0, (rgb[k] * a + img[..., k] * img[..., 3] * (1 - a)) / np.maximum(fora, 1e-6), 0)
    img[..., 3] = fora


def desenho(expr):
    """A imagem (N × N × 4, 0 a 1) de uma expressão, com fundo transparente."""
    im = np.zeros((N, N, 4))
    ox, oy = 0.36, 0.02
    _pinta(im, _elipse(-0.56, -0.24, 0.16, 0.09), ROSA, 0.45)
    _pinta(im, _elipse(0.56, -0.24, 0.16, 0.09), ROSA, 0.45)
    for s in (-1, 1):
        x = s * ox
        if expr in ('neutro', 'falando', 'bravo', 'triste'):
            _pinta(im, _elipse(x, oy, 0.105, 0.17), PRETO)
            _pinta(im, _elipse(x + 0.035, oy + 0.07, 0.035, 0.05), BRANCO)
        elif expr == 'piscando':
            _pinta(im, _arco(x, oy + 0.04, 0.12, 0.07, 200, 340, 0.045), PRETO)
        elif expr == 'feliz':
            _pinta(im, _arco(x, oy - 0.06, 0.13, 0.13, 20, 160, 0.05), PRETO)
        elif expr == 'susto':
            _pinta(im, _elipse(x, oy + 0.02, 0.17, 0.2), PRETO)
            _pinta(im, _elipse(x, oy + 0.02, 0.135, 0.165), BRANCO)
            _pinta(im, _elipse(x, oy + 0.02, 0.045, 0.055), PRETO)
            _pinta(im, _traco([(x - s * 0.16, oy + 0.34), (x + s * 0.16, oy + 0.3)], 0.04), PRETO)
        if expr == 'bravo':       # sobrancelha descendo para o meio
            _pinta(im, _traco([(x - s * 0.17, oy + 0.17), (x + s * 0.15, oy + 0.31)], 0.055), PRETO)
        if expr == 'triste':      # sobrancelha subindo para o meio
            _pinta(im, _traco([(x - s * 0.15, oy + 0.33), (x + s * 0.15, oy + 0.25)], 0.04), PRETO)
    if expr in ('neutro', 'piscando'):
        _pinta(im, _arco(0, -0.26, 0.09, 0.05, 200, 340, 0.04), PRETO)
    elif expr == 'feliz':
        m = _elipse(0, -0.28, 0.17, 0.16) * (V < -0.26)
        _pinta(im, m, BOCA)
        _pinta(im, _elipse(0, -0.4, 0.09, 0.05) * m, LINGUA)
        _pinta(im, _traco([(-0.17, -0.26), (0.17, -0.26)], 0.04), PRETO)
        _pinta(im, _arco(0, -0.28, 0.17, 0.16, 180, 360, 0.04), PRETO)
    elif expr == 'susto':
        _pinta(im, _traco([(-0.12, -0.32), (-0.06, -0.28), (0, -0.32), (0.06, -0.28), (0.12, -0.32)], 0.04), PRETO)
    elif expr == 'bravo':
        _pinta(im, _arco(0, -0.38, 0.11, 0.07, 30, 150, 0.045), PRETO)
    elif expr == 'triste':
        _pinta(im, _arco(0, -0.37, 0.09, 0.05, 30, 150, 0.04), PRETO)
    elif expr == 'falando':
        _pinta(im, _elipse(0, -0.31, 0.085, 0.1), PRETO)
        _pinta(im, _elipse(0, -0.31, 0.055, 0.07), BOCA)
        _pinta(im, _elipse(0, -0.35, 0.04, 0.03), LINGUA)
    return im


_imagens = {}


def imagem(expr):
    if expr not in EXPRESSOES:
        raise ValueError(f'expressão desconhecida: {expr} (as que existem: {", ".join(EXPRESSOES)})')
    img = _imagens.get(expr)
    try:
        if img is not None and img.name:
            return img
    except ReferenceError:
        pass
    img = bpy.data.images.new('rosto-' + expr, N, N, alpha=True)
    img.pixels.foreach_set(desenho(expr).astype(np.float32).ravel())
    img.pack()
    _imagens[expr] = img
    return img


def calota(nome, raio, expr, lon=62, lat=56, n=20):
    """A parte da frente de uma esfera com o desenho do rosto. Olha para -Y, como o boneco."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('uv')
    g = []
    for j in range(n + 1):
        la = math.radians(-lat + 2 * lat * j / n)
        linha = []
        for i in range(n + 1):
            lo = math.radians(-lon + 2 * lon * i / n)
            linha.append((bm.verts.new((raio * math.cos(la) * math.sin(lo), -raio * math.cos(la) * math.cos(lo), raio * math.sin(la))), (i / n, j / n)))
        g.append(linha)
    for j in range(n):
        for i in range(n):
            quad = [g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]]
            f = bm.faces.new([v for v, _ in quad])
            for l, (_, t) in zip(f.loops, quad):
                l[uv].uv = t
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tx = nt.nodes.new('ShaderNodeTexImage')
    tx.image = imagem(expr)
    tx.extension = 'CLIP'
    nt.links.new(tx.outputs['Color'], b.inputs['Base Color'])
    nt.links.new(tx.outputs['Alpha'], b.inputs['Alpha'])
    nt.links.new(tx.outputs['Color'], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 0.35
    b.inputs['Roughness'].default_value = 1.0
    try:
        m.surface_render_method = 'BLENDED'
    except Exception:
        m.blend_method = 'BLEND'
    o = pecas.malha(nome, bm, m)
    o.visible_shadow = False
    return o
