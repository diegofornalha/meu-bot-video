# mbv: a biblioteca do Estúdio de cinema do meu-bot-video. O cena.py de cada plano importa daqui o que é repetitivo
# (materiais, luz, câmera, quadros-chave, rótulos, laço) e deixa para si só o que é do plano. Roda dentro do Blender
# (4.2 ou mais novo), sem janela. Nada aqui usa rede nem arquivo de fora da pasta da cena.
import math
import bpy
from mathutils import Vector

ROTULOS = []      # objetos de texto que têm de ficar inteiros dentro do quadro (o palco confere)


def cor(h, alfa=1.0):
    """'#0038A8' → (r, g, b, a) em linear, que é o que os materiais do Blender esperam."""
    h = h.lstrip('#')
    def lin(c):
        c = c / 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(int(h[0:2], 16)), lin(int(h[2:4], 16)), lin(int(h[4:6], 16)), alfa)


def material(nome, base='#FFFFFF', rugosidade=0.5, metal=0.0, emissao=0.0, cor_emissao=None, transmissao=0.0):
    """Um material Principled. emissao > 0 faz o objeto brilhar (é fonte de luz de verdade no Cycles)."""
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = cor(base)
    b.inputs['Roughness'].default_value = rugosidade
    b.inputs['Metallic'].default_value = metal
    if transmissao:
        b.inputs['Transmission Weight'].default_value = transmissao
    if emissao:
        b.inputs['Emission Color'].default_value = cor(cor_emissao or base)
        b.inputs['Emission Strength'].default_value = emissao
    return m


def _pronto(o, nome, mat):
    o.name = nome
    if mat is not None:
        o.data.materials.append(mat)
    return o


def caixa(nome, tamanho=(1, 1, 1), pos=(0, 0, 0), mat=None, chanfro=0.0):
    """Um bloco. tamanho = (x, y, z) em metros; chanfro arredonda as quinas (pega luz nas bordas)."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    o = bpy.context.object
    o.scale = tamanho
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if chanfro:
        mod = o.modifiers.new('chanfro', 'BEVEL')
        mod.width = chanfro
        mod.segments = 3
    return _pronto(o, nome, mat)


def esfera(nome, raio=0.5, pos=(0, 0, 0), mat=None, lisa=True):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=raio, location=pos, segments=48, ring_count=24)
    o = bpy.context.object
    if lisa:
        bpy.ops.object.shade_smooth()
    return _pronto(o, nome, mat)


def cilindro(nome, raio=0.5, altura=1.0, pos=(0, 0, 0), mat=None, lados=64):
    bpy.ops.mesh.primitive_cylinder_add(radius=raio, depth=altura, location=pos, vertices=lados)
    o = bpy.context.object
    bpy.ops.object.shade_smooth()
    return _pronto(o, nome, mat)


def vazio(nome, pos=(0, 0, 0), giro=(0, 0, 0)):
    """Um ponto sem forma: serve de pé (pivô) de um objeto que tomba ou gira fora do próprio centro, e de alvo."""
    o = bpy.data.objects.new(nome, None)
    bpy.context.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = giro
    return o


def chao(base='#FFFFFF', tamanho=60.0, rugosidade=0.35, z=0.0):
    """O chão do plano: um plano grande que recebe sombra e um pouco de reflexo."""
    bpy.ops.mesh.primitive_plane_add(size=tamanho, location=(0, 0, z))
    return _pronto(bpy.context.object, 'chao', material('chao', base, rugosidade))


def fundo(base='#FFFFFF', forca=1.0):
    """A cor do mundo (o que se vê atrás de tudo e a luz ambiente). Nunca deixe preto puro."""
    w = bpy.context.scene.world or bpy.data.worlds.new('mundo')
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = cor(base)
    bg.inputs['Strength'].default_value = forca
    return w


def luz(nome, pos, alvo=(0, 0, 0), watts=600.0, tamanho=3.0, tom='#FFFFFF'):
    """Uma luz de área macia apontada para o alvo."""
    d = bpy.data.lights.new(nome, 'AREA')
    d.energy = watts
    d.size = tamanho
    d.color = cor(tom)[:3]
    o = bpy.data.objects.new(nome, d)
    bpy.context.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    return o


def tres_luzes(alvo=(0, 0, 1), distancia=8.0, forca=1.0, tom_chave='#FFFFFF', tom_contra='#DDE8FF'):
    """Chave macia do alto à esquerda, preenchimento fraco à direita e contraluz por trás: nada fica chapado."""
    a = Vector(alvo)
    return [
        luz('chave', a + Vector((-distancia * 0.7, -distancia * 0.6, distancia * 0.9)), alvo, 900 * forca, 4.0, tom_chave),
        luz('preenchimento', a + Vector((distancia * 0.8, -distancia * 0.5, distancia * 0.3)), alvo, 220 * forca, 6.0, tom_chave),
        luz('contraluz', a + Vector((distancia * 0.2, distancia * 0.9, distancia * 0.7)), alvo, 700 * forca, 2.5, tom_contra),
    ]


def camera(pos, alvo=(0, 0, 0), lente=50.0, foco=None, abertura=None):
    """A câmera do plano, sempre olhando para um alvo (um vazio que também pode ser animado). Devolve (camera, alvo)."""
    d = bpy.data.cameras.new('camera')
    d.lens = lente
    o = bpy.data.objects.new('camera', d)
    bpy.context.collection.objects.link(o)
    o.location = pos
    mira = bpy.data.objects.new('mira', None)
    bpy.context.collection.objects.link(mira)
    mira.location = alvo
    c = o.constraints.new('TRACK_TO')
    c.target = mira
    c.track_axis = 'TRACK_NEGATIVE_Z'
    c.up_axis = 'UP_Y'
    if abertura:
        d.dof.use_dof = True
        d.dof.focus_object = foco or mira
        d.dof.aperture_fstop = abertura
    bpy.context.scene.camera = o
    return o, mira


def q(ctx, segundos):
    """O quadro de um instante: q(ctx, 0) = 1."""
    return int(round(segundos * ctx['fps'])) + 1


def _curvas(o):
    ad = o.animation_data
    if not ad or not ad.action:
        return []
    acao = ad.action
    if hasattr(acao, 'fcurves') and len(acao.fcurves):
        return list(acao.fcurves)
    saida = []      # Blender 4.4+: as curvas moram em camadas e faixas
    for camada in getattr(acao, 'layers', []):
        for faixa in camada.strips:
            for canal in getattr(faixa, 'channelbags', []):
                saida.extend(canal.fcurves)
    return saida


def chave(o, propriedade, quadro, valor=None, indice=-1):
    """Um quadro-chave. Com valor, grava antes: chave(cubo, 'location', q(ctx, 1.5), (0, 0, 2))."""
    if valor is not None:
        setattr(o, propriedade, valor)
    o.keyframe_insert(data_path=propriedade, frame=quadro, index=indice)


def suavizar(o, modo='BEZIER', saida='AUTO_CLAMPED'):
    """A interpolação de todos os quadros-chave do objeto: 'BEZIER' (parte e chega devagar), 'LINEAR', 'BACK', 'BOUNCE'."""
    for fc in _curvas(o):
        for k in fc.keyframe_points:
            k.interpolation = modo
            k.handle_left_type = saida
            k.handle_right_type = saida
            if modo in ('BACK', 'BOUNCE', 'ELASTIC'):
                k.easing = 'EASE_OUT'


def linear(o):
    """Movimento em velocidade constante (giro contínuo, laço)."""
    for fc in _curvas(o):
        for k in fc.keyframe_points:
            k.interpolation = 'LINEAR'


def fase(ctx, quadro, ciclos=1):
    """Ângulo para um laço perfeito: dá `ciclos` voltas inteiras em exatamente ctx['quadros'] quadros."""
    return 2 * math.pi * ciclos * (quadro - 1) / ctx['quadros']


def por_quadro(ctx, f):
    """Chama f(quadro, t) em cada quadro do plano, para gravar quadros-chave por conta (ondas, laços, contagens)."""
    for quadro in range(1, ctx['quadros'] + 1):
        f(quadro, (quadro - 1) / ctx['fps'])


def texto(conteudo, tamanho=0.5, pos=(0, 0, 0), mat=None, alinhar='CENTER', espessura=0.0, de_frente=True, rotulo=True):
    """Texto como objeto. de_frente=True mantém virado para a câmera. rotulo=True entra na conferência "cabe no quadro"."""
    d = bpy.data.curves.new('texto', 'FONT')
    d.body = conteudo
    d.size = tamanho
    d.align_x = alinhar
    d.extrude = espessura
    o = bpy.data.objects.new('texto', d)
    bpy.context.collection.objects.link(o)
    o.location = pos
    if mat is not None:
        d.materials.append(mat)
    if de_frente and bpy.context.scene.camera:
        c = o.constraints.new('COPY_ROTATION')
        c.target = bpy.context.scene.camera
    if rotulo:
        ROTULOS.append(o)
    return o


def brilho(limiar=1.0, tamanho=7, forca=0.25):
    """Halo suave em volta do que é muito claro (emissão, reflexos). Use pouco; não funciona como luz."""
    try:
        cena = bpy.context.scene
        cena.use_nodes = True
        arv = cena.node_tree
        camadas = next(n for n in arv.nodes if n.type == 'R_LAYERS')
        saida = next(n for n in arv.nodes if n.type == 'COMPOSITE')
        g = arv.nodes.new('CompositorNodeGlare')
        if hasattr(g, 'glare_type'):
            g.glare_type = 'BLOOM' if 'BLOOM' in [i.identifier for i in g.bl_rna.properties['glare_type'].enum_items] else 'FOG_GLOW'
        for nome, valor in (('Threshold', limiar), ('Strength', forca), ('Size', tamanho / 10)):
            if nome in g.inputs:
                g.inputs[nome].default_value = valor
        if hasattr(g, 'threshold'):
            g.threshold = limiar
        arv.links.new(camadas.outputs['Image'], g.inputs['Image'])
        arv.links.new(g.outputs['Image'], saida.inputs['Image'])
    except Exception as e:      # o brilho é enfeite: a cena não quebra por causa dele
        print(f'AVISO: brilho desligado ({e})')
