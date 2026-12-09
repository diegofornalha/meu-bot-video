# efeitos: o que dá magia à cena. Tudo é função do instante (nada de física): o mesmo quadro sai sempre igual.
import math
import random
import bpy
from mathutils import Vector, Matrix
import mbv
import pecas
from pecas import bola, torno, aceso, vidro, entre, a_cada_quadro


def poeira(de=(-2.5, -1.5, 0.2), ate=(2.5, 2.0, 2.6), n=30, cor='#FFD98A', semente=7):
    """Pontinhos de luz que sobem devagar no ar (poeira à luz de vela, vaga-lumes, pólen)."""
    rnd = random.Random(semente)
    m = aceso('poeira', cor, 6.0)
    pts = []
    for _ in range(n):
        o = bola('poeira', rnd.uniform(0.004, 0.008), m, (1, 1, 1), 6, 4)
        o.visible_shadow = False
        pts.append((o, Vector([rnd.uniform(de[i], ate[i]) for i in range(3)]), Vector((rnd.uniform(-0.03, 0.03), rnd.uniform(-0.02, 0.02), rnd.uniform(0.03, 0.08))), rnd.uniform(0, 6.28)))

    @a_cada_quadro
    def _(t):
        for o, p, v, f in pts:
            z = de[2] + (p.z - de[2] + v.z * t) % max(0.1, ate[2] - de[2])
            o.location = (p.x + v.x * t + 0.04 * math.sin(t * 0.8 + f), p.y + v.y * t, z)


def faiscas(t, pos, n=24, cor='#FFE08A', forca=1.6, dur=0.9, semente=7):
    """Um estouro de faíscas em `pos` no instante t (feitiço, batida, surpresa)."""
    rnd = random.Random(semente)
    m = aceso('faisca', cor, 14.0)
    pts = []
    for _ in range(n):
        o = bola('faisca', rnd.uniform(0.012, 0.024), m, (1, 1, 1), 6, 4)
        o.visible_shadow = False
        a, e = rnd.uniform(0, 2 * math.pi), rnd.uniform(0.1, 1.3)
        pts.append((o, Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * forca * rnd.uniform(0.5, 1.0), rnd.uniform(0.7, 1.0)))
    p0 = Vector(pos)

    @a_cada_quadro
    def _(tt):
        k = tt - t
        for o, v, vida in pts:
            if k < 0 or k > dur * vida:
                o.scale = (0, 0, 0)
                continue
            o.location = p0 + v * k * (1 - 0.35 * k / dur) + Vector((0, 0, -1.6 * k * k))
            s = 1 - k / (dur * vida)
            o.scale = (s, s, s)


def fumaca(t, pos, cor='#B58CFF', n=9, dur=1.3, tamanho=0.28, semente=7):
    """Tufos de fumaça que crescem, sobem e somem a partir do instante t (sumiço, poção, transformação)."""
    rnd = random.Random(semente)
    pts = []
    for i in range(n):
        m = vidro(f'fumaca-{i}', cor, 0.0, 1.5)
        o = bola('fumaca', tamanho * rnd.uniform(0.6, 1.0), m, (1, 1, 1), 12, 8)
        o.visible_shadow = False
        pts.append((o, m, Vector((rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), rnd.uniform(0.0, 0.5))), rnd.uniform(0, 0.25)))
    p0 = Vector(pos)

    @a_cada_quadro
    def _(tt):
        for o, m, d, atraso in pts:
            k = (tt - t - atraso) / dur
            if k <= 0 or k >= 1:
                o.scale = (0, 0, 0)
                continue
            o.location = p0 + d * (0.4 + k) + Vector((0, 0, 0.5 * k))
            s = 0.4 + 0.9 * math.sqrt(k)
            o.scale = (s, s, s)
            pecas.alfa(m, 0.55 * (1 - k) ** 1.5)


def cone_de_luz(pos, alvo=(0, 0, 0), raio=0.9, cor='#C59BFF', watts=900.0, t0=None, t1=None, nevoa=0.10):
    """Um refletor que desce do alto com o cone de luz visível no ar. Com t0/t1, acende e apaga nesses instantes."""
    pos, alvo = Vector(pos), Vector(alvo)
    h = (pos - alvo).length
    m = vidro('cone-de-luz', cor, nevoa, 2.0)
    c = torno('cone-de-luz', [(0.0, raio), (h, 0.04)], m, 28, True, False, False)
    c.location = alvo
    c.rotation_euler = Vector((0, 0, 1)).rotation_difference((pos - alvo).normalized()).to_euler()
    c.visible_shadow = False
    l = pecas.foco('refletor', pos, alvo, watts, cor, math.degrees(2 * math.atan2(raio, h)) + 6, 0.4)
    if t0 is not None or t1 is not None:
        @a_cada_quadro
        def _(tt):
            k = (entre(tt, t0, t0 + 0.25) if t0 is not None else 1.0) * (1 - entre(tt, t1, t1 + 0.3) if t1 is not None else 1.0)
            l.data.energy = watts * k
            pecas.alfa(m, nevoa * k)
    return l


def cristal(pos, altura=0.5, cor='#A06BFF', t=None, luz=40.0):
    """Um cristal aceso que gira e paira. Com t, ele surge crescendo nesse instante."""
    g = pecas.grupo('cristal', pos)
    c = pecas.filho(torno('cristal', [(-altura * 0.45, 0.0), (-altura * 0.1, altura * 0.26), (altura * 0.25, altura * 0.22), (altura * 0.55, 0.0)], aceso('cristal', cor, 3.0), 6, False), g)
    pecas.contorno(c, 0.008)
    l = pecas.filho(pecas.luz_ponto('cristal-luz', (0, 0, 0), luz, cor, 0.2), g)
    p0 = Vector(pos)

    @a_cada_quadro
    def _(tt):
        k = 1.0 if t is None else (0.0 if tt < t else min(1.0, (tt - t) / 0.35))
        s = k * (1 + 0.25 * math.sin(min(1.0, k) * math.pi))
        g.scale = (s, s, s)
        g.location = p0 + Vector((0, 0, 0.05 * math.sin(tt * 2.2)))
        g.rotation_euler = (0, 0, tt * 1.4)
        l.data.energy = luz * k * (1 + 0.15 * math.sin(tt * 5.0))
    return g


_veus = 0


def _veu(cor, alfa_de_t):
    """Um véu de cor na frente da câmera do plano: alfa_de_t(t) diz quanto cobre em cada instante."""
    global _veus
    _veus += 1
    m = vidro(f'veu-{_veus}', cor, 0.0, 1.0)
    bpy.ops.mesh.primitive_plane_add(size=2.0)
    o = bpy.context.object
    o.name = 'veu'
    o.data.materials.append(m)
    o.visible_shadow = False

    @a_cada_quadro
    def _(tt):
        a = alfa_de_t(tt)
        cam = bpy.context.scene.camera
        if a <= 0.001 or cam is None:
            o.hide_render = True
            return
        o.hide_render = False
        bpy.context.view_layer.update()
        o.matrix_world = cam.matrix_world @ Matrix.Translation((0, 0, -0.25 - 0.002 * _veus)) @ Matrix.Scale(1.2, 4)
        pecas.alfa(m, a)
    return o


def clarao(t, cor='#FFFFFF', dur=0.4, forca=0.85):
    """A tela inteira acende de uma vez em t e apaga em `dur` segundos (raio, feitiço, impacto)."""
    return _veu(cor, lambda tt: forca * (1 - (tt - t) / dur) ** 2 if t <= tt < t + dur else 0.0)


def tingir(t0, t1, cor='#C2182B', forca=0.3):
    """Um véu de cor sobre a cena de t0 a t1 (perigo em vermelho, frio em azul, sonho em rosa)."""
    return _veu(cor, lambda tt: forca * entre(tt, t0, t0 + 0.25) * (1 - entre(tt, t1 - 0.25, t1)))


def escurecer(t0, t1, abre=False):
    """A cena some no preto de t0 a t1 (ou, com abre=True, sai do preto)."""
    return _veu('#000000', lambda tt: (1 - entre(tt, t0, t1)) if abre else entre(tt, t0, t1))


def acabamento(brilho=0.35, limiar=1.0):
    """O halo em volta do que é aceso (velas, poções, janelas). Chame uma vez, no fim da cena."""
    mbv.brilho(limiar, 6, brilho)
