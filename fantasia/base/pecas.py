# pecas: as formas de base do Estúdio de fantasia. Tudo o que é boneco, cenário e efeito é montado com isto,
# em cima do mbv do Estúdio de cinema. Roda dentro do Blender (4.2 ou mais novo), sem janela.
import math
import bpy
import bmesh
from mathutils import Matrix
import mbv

A_CADA_QUADRO = []      # funções f(t) que o palco chama em cada quadro, depois de escolher a câmera do plano
BONECOS = []            # os bonecos da cena (o palco os posa em cada quadro e confere se aparecem)
_tinta = None


def zerar():
    """O palco chama antes de montar a cena: nada sobra de uma cena para a outra."""
    global _tinta
    A_CADA_QUADRO.clear()
    BONECOS.clear()
    _tinta = None


def a_cada_quadro(f):
    """Registra f(t): chamada em todo quadro, com t em segundos. É assim que algo seu se mexe sem quadro-chave."""
    A_CADA_QUADRO.append(f)
    return f


def liga(o):
    bpy.context.collection.objects.link(o)
    return o


def filho(o, pai, pos=None, giro=None):
    """Prende o objeto a um pai; pos e giro passam a ser em relação ao pai."""
    o.parent = pai
    if pos is not None:
        o.location = pos
    if giro is not None:
        o.rotation_euler = giro
    return o


def grupo(nome, pos=(0, 0, 0), giro=(0, 0, 0)):
    """Um ponto sem forma que carrega os filhos: mova o grupo e tudo vai junto."""
    return mbv.vazio(nome, pos, giro)


def fosco(nome, base, emissao=0.0, rugosidade=0.9):
    """Material de desenho: sem brilho de plástico. emissao > 0 faz a peça acender."""
    m = mbv.material(nome, base, rugosidade, 0.0, emissao)
    b = m.node_tree.nodes['Principled BSDF']
    if 'Specular IOR Level' in b.inputs:
        b.inputs['Specular IOR Level'].default_value = 0.1
    return m


def aceso(nome, base, forca=4.0):
    """Material que brilha (chama, estrela, poção, janela acesa)."""
    return mbv.material(nome, base, 0.5, 0.0, forca)


def vidro(nome, base, alfa=0.35, emissao=0.0):
    """Material translúcido (cone de luz, fumaça, brilho no ar). Não faz sombra."""
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = mbv.cor(base)
    e.inputs['Strength'].default_value = max(emissao, 0.0) or 1.0
    t = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    mix.inputs[0].default_value = alfa
    mix.name = 'alfa'
    s = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(t.outputs[0], mix.inputs[1])
    nt.links.new(e.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], s.inputs['Surface'])
    try:
        m.surface_render_method = 'BLENDED'
    except Exception:
        m.blend_method = 'BLEND'
    return m


def alfa(mat, valor):
    """Muda a transparência de um material feito com vidro(): 0 some, 1 cobre."""
    mat.node_tree.nodes['alfa'].inputs[0].default_value = max(0.0, min(1.0, valor))


def tinta():
    global _tinta
    if _tinta is None:
        m = bpy.data.materials.new('tinta')
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        e = nt.nodes.new('ShaderNodeEmission')
        e.inputs['Color'].default_value = (0.012, 0.008, 0.02, 1)
        s = nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(e.outputs[0], s.inputs['Surface'])
        m.use_backface_culling = True
        try:
            m.use_backface_culling_shadow = True
        except Exception:
            pass
        _tinta = m
    return _tinta


def contorno(o, espessura=0.012):
    """Contorno de tinta escura em volta do objeto (uma casca invertida). É o que dá cara de desenho."""
    o.data.materials.append(tinta())
    md = o.modifiers.new('contorno', 'SOLIDIFY')
    md.thickness = espessura
    md.offset = 1.0
    md.use_flip_normals = True
    md.use_rim = False
    md.material_offset = len(o.data.materials) - 1
    return o


def malha(nome, bm, mat=None, liso=True, quina=45):
    """Fecha um bmesh num objeto. liso=True alisa, mantendo viva a quina mais fechada que `quina` graus."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    if liso:
        for p in me.polygons:
            p.use_smooth = True
        try:
            me.set_sharp_from_angle(angle=math.radians(quina))
        except Exception:
            pass
    o = liga(bpy.data.objects.new(nome, me))
    if mat is not None:
        me.materials.append(mat)
    return o


def torno(nome, perfil, mat=None, lados=32, liso=True, anel=False, tampas=True):
    """Sólido de revolução em volta do eixo Z. perfil = [(z, raio) ou (z, raio, dx, dy), ...] de baixo para cima;
    dx, dy entortam (ponta de chapéu). anel=True fecha o perfil nele mesmo (aro, argola); tampas=False deixa aberto em cima e embaixo."""
    bm = bmesh.new()
    aneis = []
    for pt in perfil:
        z, r = pt[0], pt[1]
        dx, dy = (pt[2], pt[3]) if len(pt) > 2 else (0.0, 0.0)
        if r <= 1e-6:
            aneis.append([bm.verts.new((dx, dy, z))])
        else:
            aneis.append([bm.verts.new((dx + r * math.cos(2 * math.pi * i / lados), dy + r * math.sin(2 * math.pi * i / lados), z)) for i in range(lados)])
    for a, b in zip(aneis, aneis[1:] + ([aneis[0]] if anel else [])):
        for i in range(lados):
            j = (i + 1) % lados
            if len(a) == 1 and len(b) == 1:
                continue
            if len(a) == 1:
                bm.faces.new((a[0], b[i], b[j]))
            elif len(b) == 1:
                bm.faces.new((a[i], a[j], b[0]))
            else:
                bm.faces.new((a[i], a[j], b[j], b[i]))
    if tampas and not anel and len(aneis[0]) > 1:
        bm.faces.new(list(reversed(aneis[0])))
    if tampas and not anel and len(aneis[-1]) > 1:
        bm.faces.new(aneis[-1])
    return malha(nome, bm, mat, liso)


def bola(nome, raio, mat=None, escala=(1, 1, 1), u=32, v=16, liso=True):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=raio)
    o = malha(nome, bm, mat, liso)
    o.scale = escala
    return o


def cone(nome, raio, altura, mat=None, lados=12, liso=True):
    return torno(nome, [(0, raio), (altura, 0)], mat, lados, liso)


def caixa(nome, tamanho, pos=(0, 0, 0), mat=None, chanfro=0.0, giro=None):
    o = mbv.caixa(nome, tamanho, pos, mat, chanfro)
    if giro is not None:
        o.rotation_euler = giro
    return o


def deitar(o):
    """Vira a malha para que o eixo Z dela passe a ser o Y (para peças que esticam até um alvo)."""
    o.data.transform(Matrix.Rotation(-math.pi / 2, 4, 'X'))
    return o


def luz_ponto(nome, pos, watts=20.0, tom='#FF9A45', raio=0.1, sombra=False):
    """Luz pequena que sai de um ponto (vela, lanterna, poção). Sem sombra por padrão: muitas sombras pesam."""
    d = bpy.data.lights.new(nome, 'POINT')
    d.energy = watts
    d.color = mbv.cor(tom)[:3]
    d.shadow_soft_size = raio
    d.use_shadow = sombra
    o = liga(bpy.data.objects.new(nome, d))
    o.location = pos
    return o


def foco(nome, pos, alvo=(0, 0, 0), watts=800.0, tom='#FFFFFF', abertura=40.0, borda=0.5):
    """Refletor: um cone de luz de `abertura` graus apontado para o alvo."""
    from mathutils import Vector
    d = bpy.data.lights.new(nome, 'SPOT')
    d.energy = watts
    d.color = mbv.cor(tom)[:3]
    d.spot_size = math.radians(abertura)
    d.spot_blend = borda
    o = liga(bpy.data.objects.new(nome, d))
    o.location = pos
    o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    return o


def suave(x):
    """0 a 1 partindo e chegando devagar."""
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def entre(t, t0, t1):
    """Quanto de t0 a t1 já passou em t, de 0 a 1 (suave)."""
    return 1.0 if t1 <= t0 and t >= t0 else suave((t - t0) / max(1e-6, t1 - t0))


def cortar(o, ponto, normal):
    """Corta a malha por um plano e joga fora o lado para onde a normal aponta (franja, capuz, capa)."""
    from mathutils import Vector
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=ponto, plane_no=Vector(normal).normalized(), clear_outer=True)
    bm.to_mesh(o.data)
    bm.free()
    return o
