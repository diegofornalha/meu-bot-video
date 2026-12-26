# Exemplo da receita "cartão de oferta": um cartão preto acetinado chega girando, assenta de frente e uma faixa de luz
# passa por ele, acendendo as letras prateadas em relevo. Os textos são de mentira: troque pelos do pedido.
# É o ponto de partida do agente: substitua por inteiro.
import math
import bpy
import mbv
from mathutils import Matrix, Vector

LARGO, ALTO, ESPESSO, CANTO = 8.56, 5.40, 0.10, 0.42      # a proporção de um cartão de banco
MARCA, OFERTA, CONDICAO = 'Sua marca', 'Oferta', 'Válida por 3 dias'
COR_VIVA = '#2A63F5'
SIMBOLO = ['.11.11.', '1111111', '1111111', '.11111.', '..111..', '...1...']      # um coração em pixels


def trecho(t, a, b):
    return min(1.0, max(0.0, (t - a) / (b - a)))


def chega(x, n=4):
    return 1 - (1 - x) ** n


def macio(x):
    return x * x * (3 - 2 * x)


def entre(a, b, x):
    return a + (b - a) * x


def pose(inclina, guina, rola, volta=0.0):
    """O cartão nasce deitado, com a frente para cima; isto o põe de pé, virado para a câmera (que olha de -Y), em graus."""
    g = [math.radians(a) for a in (guina, 90 - inclina, rola, volta)]
    return (Matrix.Rotation(g[0], 4, 'Z') @ Matrix.Rotation(g[1], 4, 'X') @ Matrix.Rotation(g[2], 4, 'Z') @ Matrix.Rotation(g[3], 4, 'Y')).to_quaternion()


def acetinado():
    """Preto acetinado com um grão muito fino: é ele que segura o reflexo largo da luz."""
    m = mbv.material('pele', '#101114', rugosidade=0.36, metal=0.55)
    nos, liga = m.node_tree.nodes, m.node_tree.links.new
    b = nos['Principled BSDF']
    b.inputs['Coat Weight'].default_value = 0.12
    b.inputs['Coat Roughness'].default_value = 0.22
    onde, grao, relevo = nos.new('ShaderNodeTexCoord'), nos.new('ShaderNodeTexNoise'), nos.new('ShaderNodeBump')
    grao.inputs['Scale'].default_value = 90
    relevo.inputs['Strength'].default_value = 0.035
    relevo.inputs['Distance'].default_value = 0.01
    liga(onde.outputs['Object'], grao.inputs['Vector'])
    liga(grao.outputs[0], relevo.inputs['Height'])
    liga(relevo.outputs['Normal'], b.inputs['Normal'])
    return m


def corpo(pai, mat):
    """A placa: um contorno de cantos redondos com espessura e a quina chanfrada, que é onde a luz desenha a borda."""
    quina = 0.014
    c = bpy.data.curves.new('corpo', 'CURVE')
    c.dimensions, c.fill_mode = '2D', 'BOTH'
    pontos = []
    for sx, sy, inicio in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(17):
            a = math.radians(inicio + 90 * i / 16)
            pontos.append((sx * (LARGO / 2 - CANTO) + CANTO * math.cos(a), sy * (ALTO / 2 - CANTO) + CANTO * math.sin(a)))
    s = c.splines.new('POLY')
    s.points.add(len(pontos) - 1)
    s.use_cyclic_u = True
    for p, (x, y) in zip(s.points, pontos):
        p.co = (x, y, 0, 1)
    c.extrude, c.bevel_depth, c.bevel_resolution, c.offset = ESPESSO / 2 - quina, quina, 3, -quina
    c.materials.append(mat)
    o = bpy.data.objects.new('corpo', c)
    bpy.context.collection.objects.link(o)
    o.parent = pai


def letras(pai, conteudo, tamanho, x, y, mat, largura, peso=0.0):
    """Texto em relevo colado na frente do cartão. Se passar da largura dada, diminui até caber."""
    o = mbv.texto(conteudo, tamanho, (x, y, ESPESSO / 2 + 0.011), mat, alinhar='LEFT', espessura=0.018, de_frente=False)
    o.data.bevel_depth, o.data.bevel_resolution, o.data.offset = 0.006, 1, peso      # peso engrossa a letra
    o.data.space_character = 1.04              # letra engrossada encosta na vizinha: um pouco de ar entre elas
    bpy.context.view_layer.update()
    if o.dimensions.x > largura:
        o.data.size = tamanho * largura / o.dimensions.x
    o.parent = pai
    return o


def simbolo(pai, x, y, lado, mat):
    """O desenho de SIMBOLO em relevo, numa malha só, com o canto de cima à esquerda em (x, y)."""
    cheio = {(i, j) for j, linha in enumerate(SIMBOLO) for i, k in enumerate(linha) if k == '1'}
    pontos, faces = [], []
    for i, j in sorted(cheio):
        n = len(pontos)
        pontos += [((i + a) * lado, -(j + b) * lado, z) for z in (0, 0.05) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
        faces.append((n + 4, n + 7, n + 6, n + 5))
        for vizinho, face in (((i, j - 1), (0, 4, 5, 1)), ((i + 1, j), (1, 5, 6, 2)), ((i, j + 1), (2, 6, 7, 3)), ((i - 1, j), (3, 7, 4, 0))):
            if vizinho not in cheio:
                faces.append(tuple(n + k for k in face))
    m = bpy.data.meshes.new('simbolo')
    m.from_pydata(pontos, [], faces)
    m.materials.append(mat)
    o = bpy.data.objects.new('simbolo', m)
    bpy.context.collection.objects.link(o)
    o.location = (x, y, ESPESSO / 2 - 0.004)
    o.parent = pai


def clarao():
    """A parede do fundo: escura, com um clarão largo e fraco atrás do cartão. Dá profundidade sem mostrar chão."""
    m = bpy.data.materials.new('parede')
    m.use_nodes = True
    nos, liga = m.node_tree.nodes, m.node_tree.links.new
    nos.clear()
    onde, escala, bola = nos.new('ShaderNodeTexCoord'), nos.new('ShaderNodeMapping'), nos.new('ShaderNodeTexGradient')
    tons, emite, saida = nos.new('ShaderNodeValToRGB'), nos.new('ShaderNodeEmission'), nos.new('ShaderNodeOutputMaterial')
    escala.inputs['Scale'].default_value = (4.2, 4.2, 4.2)
    bola.gradient_type = 'QUADRATIC_SPHERE'
    tons.color_ramp.elements[0].color = mbv.cor('#0A0B0E')
    tons.color_ramp.elements[1].color = mbv.cor('#2A2F3B')
    liga(onde.outputs['Object'], escala.inputs['Vector'])
    liga(escala.outputs['Vector'], bola.inputs['Vector'])
    liga(bola.outputs[1], tons.inputs['Fac'])
    liga(tons.outputs['Color'], emite.inputs['Color'])
    liga(emite.outputs['Emission'], saida.inputs['Surface'])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 26, 0), rotation=(math.pi / 2, 0, 0))
    o = bpy.context.object
    o.scale = (160, 160, 1)
    o.data.materials.append(m)


def montar(ctx):
    dur, proporcao = ctx['duracao'], ctx['largura'] / ctx['altura']

    # o cartão
    cartao = mbv.vazio('cartao')
    cartao.rotation_mode = 'QUATERNION'
    prata = mbv.material('prata', '#BFC2C8', rugosidade=0.3, metal=0.75)
    cinza = mbv.material('cinza', '#8E9199', rugosidade=0.36, metal=0.7)
    viva = mbv.material('viva', COR_VIVA, rugosidade=0.55, emissao=0.35)
    corpo(cartao, acetinado())
    letras(cartao, MARCA, 0.62, -3.68, 1.62, prata, 5.6, 0.006)
    letras(cartao, OFERTA, 2.3, -3.74, -1.02, prata, 7.3, 0.015)
    letras(cartao, CONDICAO, 0.52, -3.68, -2.02, cinza, 7.3, 0.004)
    simbolo(cartao, 2.68, 2.14, 0.15, viva)

    # fundo e luz: uma macia do alto, um contraluz frio que desenha a borda, um azul fraco de lado e a faixa que passa
    mbv.fundo('#0C0D11', 0.55)
    clarao()
    for nome, pos, watts, tamanho, tom in (('alto', (-7, -6, 10), 150, 7, '#FFFFFF'), ('contraluz', (5, 9, 6), 1500, 3.5, '#CFDCFF'), ('lado', (10, -5, 1), 110, 5, '#7EA2FF')):
        mbv.luz(nome, pos, (0, 0, 0), watts, tamanho, tom).data.spread = math.radians(62)
    faixa = mbv.luz('faixa', (0, -5.5, 6.5), (0, 0, 0), 700)
    faixa.data.shape, faixa.data.size, faixa.data.size_y = 'RECTANGLE', 0.9, 9

    # câmera: lente longa; a distância sai de quantos metros cabem na largura do quadro, e cada formato tem a sua conta
    lente, sensor = 70.0, 36.0 * min(1.0, proporcao)
    longe, perto = (17.0, 12.2) if proporcao > 1.2 else (12.8, 11.4) if proporcao > 0.8 else (12.2, 11.2)
    cam, mira = mbv.camera((0, -20, 0), (0, 0, 0), lente, abertura=9.0)

    assenta = min(1.7, dur * 0.4)              # o giro acaba aqui; o resto do plano é do cartão quase parado, para ler
    antes = [None]

    def quadro(q, t):
        k, deriva = chega(trecho(t, 0, assenta)), macio(trecho(t, assenta * 0.7, dur))
        giro = pose(entre(5, 38, k) - 3 * deriva, entre(20, -16, k) + 7 * deriva, entre(-14, 5, k) - 2 * deriva, entre(-330, 0, k))
        if antes[0] and antes[0].dot(giro) < 0:      # o mesmo giro escrito com o sinal trocado faria o cartão rodar ao contrário
            giro.negate()
        antes[0] = giro.copy()
        mbv.chave(cartao, 'rotation_quaternion', q, giro)
        mbv.chave(cartao, 'location', q, (0, 0, entre(-0.8, 0, k)))
        d, sobe = lente * entre(longe, perto, chega(t / dur, 2)) / sensor, math.radians(5)
        mbv.chave(cam, 'location', q, (0, -d * math.cos(sobe), d * math.sin(sobe)))
        x = entre(-12, 8, trecho(t, assenta * 0.4, dur))
        mbv.chave(faixa, 'location', q, (x, -5.5, 6.5))
        mbv.chave(faixa, 'rotation_euler', q, (Vector((x * 0.25, 0, 0)) - faixa.location).to_track_quat('-Z', 'Y').to_euler())

    mbv.por_quadro(ctx, quadro)
    for o in (cartao, cam, faixa):             # cada quadro já está gravado: entre um e outro, linha reta
        mbv.linear(o)
    try:
        bpy.context.scene.view_settings.look = 'AgX - Medium High Contrast'
    except TypeError:                          # o nome do visual muda entre versões do Blender: sem ele, fica o padrão
        pass
