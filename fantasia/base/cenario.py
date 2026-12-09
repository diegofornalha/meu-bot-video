# cenario: as peças de cenário do Estúdio de fantasia, em low-poly. A câmera costuma ficar em -Y olhando para +Y:
# a parede do fundo fica em +Y, o chão em z = 0. Cada função devolve o objeto (ou o grupo) que criou.
import math
import random
from mathutils import Vector
import mbv
import pecas
from pecas import filho, fosco, aceso, contorno, torno, bola, cone, caixa, grupo, a_cada_quadro

CORES = ['#E05A4E', '#F2B84B', '#58B368', '#4FA3D9', '#B06FD8', '#F08AB1', '#7FD6C2']


def _clareia(h, k):
    h = h.lstrip('#')
    return '#' + ''.join(f'{max(0, min(255, round(int(h[i:i + 2], 16) * k))):02X}' for i in (0, 2, 4))


# ——— interior ———
def sala(largura=8.0, fundo=7.0, altura=3.6, parede='#8E5A3C', piso='#8A5532', direita=True, semente=7):
    """Um cômodo: piso de tábuas, parede do fundo (em y = fundo/2), parede esquerda e, se direita=True, a direita.
    Sem a parede da frente nem teto: a câmera entra por ali."""
    rnd = random.Random(semente)
    tons = [fosco(f'tabua-{i}', _clareia(piso, k)) for i, k in enumerate((1.0, 0.9, 1.08, 0.95))]
    n = int(math.ceil(largura / 0.5))
    for i in range(n):
        caixa('tabua', (0.5, fundo, 0.08), (-largura / 2 + 0.25 + i * 0.5, 0, -0.04 - rnd.random() * 0.008), tons[rnd.randrange(4)], 0.006)
    m1, m2, escuro = fosco('parede', parede), fosco('parede-lado', _clareia(parede, 0.86)), fosco('viga', _clareia(parede, 0.62))
    y = fundo / 2
    caixa('parede-fundo', (largura + 0.4, 0.2, altura), (0, y + 0.1, altura / 2), m1)
    caixa('parede-esquerda', (0.2, fundo, altura), (-largura / 2 - 0.1, 0, altura / 2), m2)
    if direita:
        caixa('parede-direita', (0.2, fundo, altura), (largura / 2 + 0.1, 0, altura / 2), m2)
    caixa('rodape', (largura, 0.06, 0.22), (0, y - 0.03, 0.11), escuro)
    for k in (-0.3, 0.02, 0.36):
        caixa('viga', (0.16, 0.1, altura), (largura * k, y - 0.05, altura / 2), escuro, 0.01)
    caixa('viga-alta', (largura, 0.12, 0.16), (0, y - 0.06, altura - 0.08), escuro, 0.01)


def janela(pos, largura=1.5, altura=1.2, ceu='#27348F', estrelas=14, moldura='#4A2C1E', semente=7):
    """Janela na parede do fundo (pos = centro, com y da face da parede), com céu aceso e estrelas. De dia, ceu claro e estrelas=0."""
    rnd = random.Random(semente)
    x, y, z = pos
    caixa('ceu', (largura, 0.05, altura), (x, y - 0.02, z), aceso('ceu', ceu, 2.2))
    m = fosco('moldura', moldura)
    for dx, dz, sx, sz in [(0, altura / 2 + 0.02, largura + 0.2, 0.1), (0, -altura / 2 - 0.02, largura + 0.2, 0.1), (-largura / 2 - 0.05, 0, 0.1, altura + 0.14),
                           (largura / 2 + 0.05, 0, 0.1, altura + 0.14), (0, 0, 0.06, altura), (0, 0, largura, 0.06)]:
        caixa('moldura', (sx, 0.1, sz), (x + dx, y - 0.07, z + dz), m, 0.008)
    caixa('peitoril', (largura + 0.4, 0.22, 0.06), (x, y - 0.12, z - altura / 2 - 0.06), m, 0.008)
    luz = aceso('estrela', '#FFFFFF', 12.0)
    for _ in range(estrelas):
        bola('estrela', 0.012, luz, (1, 1, 1), 8, 6).location = (x + rnd.uniform(-0.45, 0.45) * largura, y - 0.06, z + rnd.uniform(-0.42, 0.42) * altura)


def frasco(pos, cor='#58B368', brilho=0.0, altura=0.2):
    """Um frasco de poção com rolha. brilho > 0 acende o líquido."""
    f = torno('frasco', [(0, 0.05), (0.01, 0.065), (altura * 0.6, 0.065), (altura * 0.75, 0.025), (altura, 0.025), (altura + 0.01, 0.032)], mbv.material('frasco', cor, 0.25, 0.0, brilho), 14)
    f.location = pos
    filho(torno('rolha', [(0, 0.022), (0.035, 0.026)], fosco('rolha', '#A9805A'), 10), f, (0, 0, altura + 0.005))
    return f


def prateleira(pos, largura=2.2, itens='misto', madeira='#5E3826', semente=7):
    """Prateleira de parede cheia: itens = 'frascos', 'livros' ou 'misto'. pos = centro da tábua, encostada na parede (+Y)."""
    rnd = random.Random(semente)
    x0, y, z = pos
    m = fosco('prateleira', madeira)
    caixa('prateleira', (largura, 0.3, 0.06), (x0, y - 0.15, z), m, 0.008)
    for sx in (-largura / 2 + 0.15, largura / 2 - 0.15):
        caixa('mao-francesa', (0.05, 0.24, 0.2), (x0 + sx, y - 0.12, z - 0.12), m)
    x = x0 - largura / 2 + 0.16
    while x < x0 + largura / 2 - 0.12:
        if itens == 'frascos' or (itens == 'misto' and rnd.random() < 0.7):
            frasco((x, y - 0.17, z + 0.03), rnd.choice(CORES), 1.6 if rnd.random() < 0.4 else 0.0, rnd.uniform(0.16, 0.3))
            x += rnd.uniform(0.18, 0.26)
        else:
            for _ in range(rnd.randint(2, 4)):
                h, w = rnd.uniform(0.2, 0.3), rnd.uniform(0.04, 0.07)
                caixa('livro', (w, 0.2, h), (x, y - 0.17, z + 0.03 + h / 2), fosco('livro', rnd.choice(CORES)), 0.004)
                x += w + 0.004
            x += 0.1


def mesa(pos, largura=1.5, fundo=0.75, altura=0.8, madeira='#6A4028'):
    """Mesa de madeira. pos = (x, y) do centro no chão. O tampo fica em z = altura + 0.035."""
    x, y = pos[0], pos[1]
    m = fosco('mesa', madeira)
    g = grupo('mesa', (x, y, 0))
    filho(caixa('tampo', (largura, fundo, 0.07), (0, 0, 0), m, 0.012), g, (0, 0, altura))
    for dx in (-largura / 2 + 0.1, largura / 2 - 0.1):
        for dy in (-fundo / 2 + 0.08, fundo / 2 - 0.08):
            filho(caixa('perna', (0.08, 0.08, altura), (0, 0, 0), m, 0.008), g, (dx, dy, altura / 2))
    return g


def banco(pos, madeira='#6A4028'):
    """Banquinho de três pés."""
    g = grupo('banco', (pos[0], pos[1], 0))
    m = fosco('banco', madeira)
    filho(torno('assento', [(0.4, 0.2), (0.42, 0.22), (0.46, 0.22), (0.47, 0.2)], m, 16), g)
    for i in range(3):
        a = i * 2.094
        filho(torno('pe', [(0, 0.025), (0.42, 0.03)], m, 8), g, (0.14 * math.cos(a), 0.14 * math.sin(a), 0))
    return g


def vela(pos, altura=0.22, watts=18.0, tom='#FF9A45'):
    """Vela acesa: ilumina em volta e a chama treme sozinha."""
    x, y, z = pos
    torno('vela', [(0, 0.045), (altura, 0.04), (altura + 0.01, 0.02)], fosco('cera', '#F3E6C4'), 14).location = (x, y, z)
    ch = bola('chama', 0.03, aceso('chama', '#FFB347', 14.0), (0.8, 0.8, 1.8), 12, 8)
    ch.location = (x, y, z + altura + 0.06)
    ch.visible_shadow = False
    l = pecas.luz_ponto('vela-luz', (x, y, z + altura + 0.1), watts, tom)
    f = (x * 3.1 + y * 5.3) % 6.28

    @a_cada_quadro
    def _(t):
        k = 1 + 0.12 * math.sin(t * 27 + f) + 0.06 * math.sin(t * 69 + f)
        l.data.energy = watts * k
        ch.scale = (0.8, 0.8, 1.8 * k)
    return l


def lampiao(pos, watts=35.0, tom='#FFC36B'):
    """Lampião de mesa ou de chão: uma caixa de luz quente com base e teto."""
    x, y, z = pos
    ferro = fosco('ferro', '#2B2A33')
    caixa('lampiao-base', (0.16, 0.16, 0.03), (x, y, z + 0.015), ferro)
    caixa('lampiao-lume', (0.12, 0.12, 0.18), (x, y, z + 0.12), aceso('lume', tom, 7.0)).visible_shadow = False
    torno('lampiao-teto', [(0.0, 0.11), (0.07, 0.03), (0.1, 0.0)], ferro, 4, False).location = (x, y, z + 0.21)
    return pecas.luz_ponto('lampiao-luz', (x, y - 0.12, z + 0.14), watts, tom)


def cartaz(pos, cor='#EADFC0', desenho='#58B368', forma='circulo', giro=0.05):
    """Cartaz na parede do fundo, com uma forma simples: 'circulo', 'losango' ou 'faixas'. Sem texto."""
    x, y, z = pos
    caixa('cartaz', (0.55, 0.02, 0.75), (x, y - 0.01, z), fosco('papel', cor)).rotation_euler = (0, giro, 0)
    m = fosco('desenho', desenho)
    if forma == 'faixas':
        for dz in (-0.2, 0, 0.2):
            caixa('faixa', (0.4, 0.01, 0.09), (x, y - 0.025, z + dz), m).rotation_euler = (0, giro, 0)
    else:
        d = bola('desenho', 0.15, m, (1, 0.05, 1.3), 4 if forma == 'losango' else 20, 2 if forma == 'losango' else 10, forma != 'losango')
        d.location = (x, y - 0.025, z + 0.03)
        d.rotation_euler = (0, giro, 0)


def vaso(pos, cor='#B5603C', folhas=9, semente=7):
    """Vaso de barro com planta de folhas pontudas."""
    rnd = random.Random(semente)
    x, y = pos[0], pos[1]
    z = pos[2] if len(pos) > 2 else 0.0
    torno('vaso', [(0, 0.16), (0.02, 0.2), (0.3, 0.26), (0.33, 0.28), (0.36, 0.27), (0.36, 0.22)], fosco('vaso', cor), 16).location = (x, y, z)
    for i in range(folhas):
        fl = cone('folha', 0.07, rnd.uniform(0.45, 0.8), fosco('folha', rnd.choice(['#3E8F52', '#58B368', '#2F7A48'])), 8)
        fl.location = (x, y, z + 0.32)
        fl.scale = (1, 0.3, 1)
        fl.rotation_euler = (rnd.uniform(0.15, 0.6), 0, i * 0.7)


def livros(pos, n=4, semente=7):
    """Pilha de livros deitados. pos = (x, y, z da base)."""
    rnd = random.Random(semente)
    x, y = pos[0], pos[1]
    z = pos[2] if len(pos) > 2 else 0.0
    for _ in range(n):
        h = rnd.uniform(0.06, 0.1)
        caixa('livro', (0.36, 0.27, h), (x, y, z + h / 2), fosco('capa', rnd.choice(CORES)), 0.006).rotation_euler = (0, 0, rnd.uniform(-0.3, 0.35))
        z += h
    return z


def caldeirao(pos, caldo='#5CF08A', watts=25.0):
    """Caldeirão de ferro com caldo aceso."""
    x, y = pos[0], pos[1]
    c = contorno(torno('caldeirao', [(0, 0.2), (0.05, 0.36), (0.25, 0.44), (0.42, 0.4), (0.5, 0.33), (0.53, 0.37), (0.5, 0.3)], fosco('ferro', '#2B2A33', rugosidade=0.6), 24))
    c.location = (x, y, 0)
    torno('caldo', [(0.46, 0.0), (0.46, 0.33)], aceso('caldo', caldo, 5.0), 24).location = (x, y, 0)
    pecas.luz_ponto('caldo-luz', (x, y, 0.75), watts, caldo, 0.2)
    return c


def bau(pos, cor='#7A4A2B', giro=0.0):
    """Baú de madeira com ferragens."""
    g = grupo('bau', (pos[0], pos[1], 0), (0, 0, giro))
    contorno(filho(caixa('bau', (0.8, 0.5, 0.4), (0, 0, 0), fosco('bau', cor), 0.02), g, (0, 0, 0.2)), 0.01)
    t = filho(torno('tampa', [(-0.4, 0.25), (0.4, 0.25)], fosco('bau-tampa', _clareia(cor, 0.85)), 16), g, (0, 0, 0.4), (0, math.pi / 2, 0))
    t.scale = (0.5, 1, 1)
    for dx in (-0.28, 0.28):
        filho(caixa('cinta', (0.06, 0.52, 0.42), (0, 0, 0), fosco('cinta', '#D9A441', rugosidade=0.5)), g, (dx, 0, 0.21))
    filho(caixa('fecho', (0.1, 0.03, 0.12), (0, 0, 0), fosco('fecho', '#D9A441', rugosidade=0.5)), g, (0, -0.26, 0.36))
    return g


def tapete(pos, raio=1.2, cor='#7A2F3A', borda='#F2B84B'):
    """Tapete redondo no chão."""
    torno('tapete', [(0.002, 0.0), (0.006, raio * 0.9)], fosco('tapete', cor), 40, False).location = (pos[0], pos[1], 0)
    torno('tapete-borda', [(0.001, raio * 0.88), (0.004, raio)], fosco('tapete-borda', borda), 40, False, False, False).location = (pos[0], pos[1], 0)


def circulo_magico(pos, raio=0.95, cor='#FFFFFF', brilho=1.3, pontas=5):
    """Círculo de giz no chão, com estrela dentro. Aceso de leve."""
    x, y = pos[0], pos[1]
    giz = mbv.material('giz', cor, 0.9, 0, brilho)
    g = grupo('circulo', (x, y, 0))
    for r in (raio, raio * 0.84):
        filho(torno('giz', [(0.001, r), (0.006, r), (0.006, r - 0.025), (0.001, r - 0.025)], giz, 64, False, True), g)
    passo = 2 if pontas % 2 else 3
    for i in range(pontas):
        a0, a1 = math.radians(90 + i * 360 / pontas * passo), math.radians(90 + (i + 1) * 360 / pontas * passo)
        r = raio * 0.84
        p0, p1 = Vector((r * math.cos(a0), r * math.sin(a0), 0.004)), Vector((r * math.cos(a1), r * math.sin(a1), 0.004))
        filho(caixa('giz-linha', ((p1 - p0).length, 0.022, 0.004), (0, 0, 0), giz), g, (p0 + p1) / 2, (0, 0, math.atan2(p1.y - p0.y, p1.x - p0.x)))
    return g


# ——— exterior ———
def ceu(alto='#2B2F77', horizonte='#F2A65A', forca=1.0):
    """O céu: uma cúpula com degradê do horizonte ao alto, que também ilumina a cena de leve."""
    import bpy
    w = bpy.context.scene.world or bpy.data.worlds.new('mundo')
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    co = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    rampa = nt.nodes.new('ShaderNodeValToRGB')
    rampa.color_ramp.elements[0].position = 0.5
    rampa.color_ramp.elements[0].color = mbv.cor(horizonte)
    rampa.color_ramp.elements[1].position = 0.66
    rampa.color_ramp.elements[1].color = mbv.cor(alto)
    soma = nt.nodes.new('ShaderNodeMath')
    soma.operation = 'MULTIPLY_ADD'
    soma.inputs[1].default_value = 0.5
    soma.inputs[2].default_value = 0.5
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = forca
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(co.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs['Z'], soma.inputs[0])
    nt.links.new(soma.outputs[0], rampa.inputs[0])
    nt.links.new(rampa.outputs['Color'], bg.inputs['Color'])
    nt.links.new(bg.outputs[0], out.inputs['Surface'])


def astro(pos=(6, 40, 14), raio=3.0, cor='#FFE9B0', forca=3.0):
    """O sol ou a lua no céu: um disco aceso, longe."""
    o = bola('astro', raio, aceso('astro', cor, forca), (1, 1, 1), 32, 16)
    o.location = pos
    o.visible_shadow = False
    return o


def piso_de_pedra(pos=(0, 0), largura=8.0, fundo=6.0, cor='#C9A48A', lado=0.5, semente=7):
    """Calçamento de lajotas (praça, ponte, pátio). pos = centro."""
    rnd = random.Random(semente)
    tons = [fosco(f'lajota-{i}', _clareia(cor, k)) for i, k in enumerate((1.0, 0.92, 1.06, 0.86))]
    nx, ny = int(largura / lado), int(fundo / lado)
    for i in range(nx):
        for j in range(ny):
            caixa('lajota', (lado - 0.02, lado - 0.02, 0.1), (pos[0] - largura / 2 + lado / 2 + i * lado, pos[1] - fundo / 2 + lado / 2 + j * lado, -0.05 - rnd.random() * 0.012), tons[rnd.randrange(4)], 0.01)
    caixa('base', (largura, fundo, 0.3), (pos[0], pos[1], -0.22), fosco('base', _clareia(cor, 0.6)))


def gramado(pos=(0, 0), raio=6.0, cor='#5FA85A'):
    """Um chão redondo de grama, com a borda mais escura."""
    torno('gramado', [(-0.3, raio * 0.92), (-0.02, raio), (0.0, raio * 0.97), (0.0, 0.0)], fosco('grama', cor), 24, False).location = (pos[0], pos[1], 0)


def ilha(pos, raio=2.0, altura=1.8, grama='#6DB56A', rocha='#6B4A5E', semente=7):
    """Ilha que flutua: grama em cima, rocha facetada em cunha por baixo. pos = centro do topo."""
    rnd = random.Random(semente)
    g = grupo('ilha', pos)
    filho(torno('grama', [(-0.18, raio * 0.96), (-0.03, raio), (0.0, raio * 0.95), (0.0, 0.0)], fosco('grama', grama), 9, False), g)
    perfil = [(-altura, 0.0), (-altura * 0.7, raio * 0.28, rnd.uniform(-0.2, 0.2), rnd.uniform(-0.2, 0.2)), (-altura * 0.35, raio * 0.62, rnd.uniform(-0.15, 0.15), 0), (-0.18, raio * 0.94)]
    filho(torno('rocha', perfil, fosco('rocha', rocha), 9, False), g)
    return g


def torre(pos, altura=4.0, raio=0.9, pedra='#B48A9C', telhado='#5B3E91', janelas=3, luz='#FFD166'):
    """Torre redonda de pedra com telhado em cone e janelas acesas viradas para a câmera (-Y)."""
    g = grupo('torre', (pos[0], pos[1], pos[2] if len(pos) > 2 else 0.0))
    contorno(filho(torno('torre', [(0, raio * 1.08), (0.2, raio), (altura, raio * 0.94), (altura + 0.12, raio * 1.12), (altura + 0.3, raio * 1.12)], fosco('pedra', pedra), 14, False), g), 0.02)
    contorno(filho(torno('telhado', [(altura + 0.3, raio * 1.3), (altura + 0.3 + raio * 2.2, 0.0)], fosco('telhado', telhado), 14, False), g), 0.02)
    m = aceso('janela', luz, 5.0)
    for i in range(janelas):
        z = altura * (0.35 + 0.5 * i / max(1, janelas - 1)) if janelas > 1 else altura * 0.6
        a = math.radians(-90 + (i % 2) * 34 - 17)
        filho(bola('janela', 0.2, m, (0.9, 0.35, 1.3), 12, 8), g, (raio * 0.95 * math.cos(a), raio * 0.95 * math.sin(a), z)).rotation_euler = (0, 0, a + math.pi / 2)
    return g


def arvore(pos, altura=2.6, copa='#C2575F', tronco='#5A3A2E', semente=7):
    """Árvore de copa em bolas facetadas."""
    rnd = random.Random(semente)
    g = grupo('arvore', (pos[0], pos[1], pos[2] if len(pos) > 2 else 0.0))
    contorno(filho(torno('tronco', [(0, 0.2), (altura * 0.5, 0.12), (altura * 0.7, 0.1)], fosco('tronco', tronco), 7, False), g), 0.012)
    m = fosco('copa', copa)
    for i in range(5):
        a = i * 1.257
        r = altura * rnd.uniform(0.2, 0.28)
        contorno(filho(bola('copa', r, m, (1, 1, 0.85), 7, 5, False), g, (math.cos(a) * r * 0.8 * (i > 0), math.sin(a) * r * 0.8 * (i > 0), altura * (0.8 if i else 0.95))), 0.014)
    return g


def pedra(pos, tamanho=0.3, cor='#7B7386', semente=7):
    """Pedra facetada."""
    rnd = random.Random(semente)
    o = bola('pedra', tamanho, fosco('pedra', cor), (1, rnd.uniform(0.7, 1.0), rnd.uniform(0.5, 0.75)), 6, 4, False)
    o.location = (pos[0], pos[1], (pos[2] if len(pos) > 2 else 0.0) + tamanho * 0.3)
    o.rotation_euler = (0, 0, rnd.uniform(0, 3))
    return o


def nuvem(pos, tamanho=1.5, cor='#F6D9C9'):
    """Nuvem de bolas, acesa de leve para não escurecer contra o céu."""
    g = grupo('nuvem', pos)
    m = mbv.material('nuvem', cor, 1.0, 0, 0.5)
    for dx, dz, k in ((0, 0, 1.0), (-0.8, -0.1, 0.7), (0.85, -0.12, 0.75), (0.3, 0.3, 0.7)):
        filho(bola('nuvem', tamanho * 0.5 * k, m, (1.3, 0.8, 0.8), 12, 8), g, (dx * tamanho * 0.6, 0, dz * tamanho * 0.6)).visible_shadow = False
    return g


def mureta(de, ate, altura=0.5, cor='#A58596', postes=True):
    """Mureta de pedra de um ponto (x, y) a outro, com postes nas pontas."""
    a, b = Vector((de[0], de[1], 0)), Vector((ate[0], ate[1], 0))
    d = b - a
    m = fosco('mureta', cor)
    caixa('mureta', (d.length, 0.22, altura), (a + b) / 2 + Vector((0, 0, altura / 2)), m, 0.02).rotation_euler = (0, 0, math.atan2(d.y, d.x))
    if postes:
        for p in (a, b):
            contorno(caixa('poste', (0.34, 0.34, altura + 0.25), p + Vector((0, 0, (altura + 0.25) / 2)), m, 0.03), 0.012)
            bola('pinha', 0.14, m, (1, 1, 1), 8, 6, False).location = p + Vector((0, 0, altura + 0.36))


def varal_de_luzes(de, ate, n=10, barriga=0.35, cores=None, watts=3.0):
    """Um fio de lâmpadas coloridas pendurado entre dois pontos (x, y, z), com barriga no meio."""
    a, b = Vector(de), Vector(ate)
    cores = cores or ['#FFD166', '#EF476F', '#06D6A0', '#4FA3D9']
    fio = fosco('fio', '#2B2A33')
    pts = [a.lerp(b, i / (n + 1)) - Vector((0, 0, barriga * 4 * (i / (n + 1)) * (1 - i / (n + 1)))) for i in range(n + 2)]
    for p, q in zip(pts, pts[1:]):
        d = q - p
        s = caixa('fio', (d.length, 0.012, 0.012), (p + q) / 2, fio)
        s.rotation_euler = Vector((1, 0, 0)).rotation_difference(d.normalized()).to_euler()
    for i, p in enumerate(pts[1:-1]):
        c = cores[i % len(cores)]
        bola('lampada', 0.055, aceso('lampada', c, 6.0), (1, 1, 1.25), 10, 6).location = p - Vector((0, 0, 0.07))
        if watts and i % 2 == 0:
            pecas.luz_ponto('lampada-luz', p - Vector((0, 0.1, 0.1)), watts, c, 0.06)
