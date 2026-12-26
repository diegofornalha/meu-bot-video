# Exemplo da receita "equipe no mural": três bonecos de brinquedo montam um mural de trabalhos prontos, as peças viram em
# onda e o verso delas revela a frase. A frase e as cores são de mentira: troque pelas do pedido.
# É o ponto de partida do agente: substitua por inteiro.
import math
import random
import bpy
import mbv

FRASE = 'Tudo pronto antes do almoço'           # até umas 6 palavras; '' deixa o verso liso, sem texto nenhum
CORES = ['#7A5CFF', '#2F6BFF', '#19B5A5', '#FFB52E', '#FF7A4A', '#F0445E']      # uma por coluna, da esquerda para a direita
FUNDO, VERSO, CREME, TINTA = '#16246E', '#1743C8', '#FFF3DC', '#141A33'
DESENHOS = ['barras', 'visto', 'tocar', 'pagina', 'conversa']
PASSO, LADO = 1.0, 0.92                         # de centro a centro, e o tamanho da peça


def trecho(t, a, b):
    return min(1.0, max(0.0, (t - a) / (b - a)))


def macio(x):
    return x * x * (3 - 2 * x)


def chega(x):
    """Vai rápido, passa um pouco do ponto e volta: o jeito de pousar de tudo neste plano."""
    return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2


def acolchoado(nome, tom, passo=0.24, rugosidade=0.3):
    """Vinil inflado com costura em quadradinhos, na parede e no verso das peças."""
    m = mbv.material(nome, tom, rugosidade=rugosidade)
    nos, liga = m.node_tree.nodes, m.node_tree.links.new
    b = nos['Principled BSDF']
    b.inputs['Coat Weight'].default_value = 0.3 if rugosidade < 0.5 else 0.0      # verniz só no que está perto: na parede ele vira mancha de luz
    onde, eixos = nos.new('ShaderNodeTexCoord'), nos.new('ShaderNodeSeparateXYZ')
    liga(onde.outputs['Object'], eixos.inputs[0])

    def conta(op, a, valor=None, outro=None):
        n = nos.new('ShaderNodeMath')
        n.operation = op
        liga(a, n.inputs[0])
        if valor is not None:
            n.inputs[1].default_value = valor
        if outro is not None:
            liga(outro, n.inputs[1])
        return n.outputs[0]

    gomos = [conta('POWER', conta('ABSOLUTE', conta('SINE', conta('MULTIPLY', eixos.outputs[e], math.pi / passo))), 0.35) for e in ('X', 'Z')]
    relevo = nos.new('ShaderNodeBump')
    relevo.inputs['Strength'].default_value = 0.5
    relevo.inputs['Distance'].default_value = 0.04
    liga(conta('MULTIPLY', gomos[0], outro=gomos[1]), relevo.inputs['Height'])
    liga(relevo.outputs['Normal'], b.inputs['Normal'])
    return m


def fio(pai, pontos, raio, mat):
    """Um tubo que passa pelos pontos: sorriso, visto, braço."""
    c = bpy.data.curves.new('fio', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = '3D', raio, 4, True
    s = c.splines.new('POLY')
    s.points.add(len(pontos) - 1)
    for p, xyz in zip(s.points, pontos):
        p.co = (*xyz, 1)
    c.materials.append(mat)
    o = bpy.data.objects.new('fio', c)
    bpy.context.collection.objects.link(o)
    o.parent = pai
    return o


def peca(o, pai, escala=None):
    o.parent = pai
    if escala:
        o.scale = escala
    return o


# ——— o mural ———
def desenho(pai, tipo, m):
    """O trabalho pronto que cada peça mostra: só forma, sem texto, porque a peça é pequena demais para ler."""
    y = -0.12
    if tipo == 'barras':
        for i, h in enumerate((0.18, 0.3, 0.24, 0.46)):
            peca(mbv.caixa('barra', (0.11, 0.06, h), (-0.24 + i * 0.16, y, -0.23 + h / 2), m, 0.015), pai)
    elif tipo == 'visto':
        fio(pai, [(-0.22, y, 0.0), (-0.06, y, -0.17), (0.24, y, 0.2)], 0.055, m)
    elif tipo == 'tocar':
        o = peca(mbv.cilindro('tocar', 0.27, 0.07, (-0.04, y, 0), m, lados=3), pai)
        o.rotation_euler = (math.pi / 2, math.pi / 2, 0)
        for p in o.data.polygons:
            p.use_smooth = False
    elif tipo == 'pagina':
        for i, w in enumerate((0.5, 0.38, 0.44)):
            peca(mbv.caixa('linha', (w, 0.06, 0.09), (-0.25 + w / 2, y, 0.18 - i * 0.18), m, 0.02), pai)
    else:
        peca(mbv.caixa('fala', (0.52, 0.06, 0.32), (0, y, 0.06), m, 0.028), pai)
        fio(pai, [(-0.14, y, -0.08), (-0.2, y, -0.22)], 0.04, m)


def mural(ctx, colunas, linhas, base, comeca, termina, vira, sorte):
    """As peças voam dos lados e pousam de baixo para cima; em `vira` giram em onda, da esquerda para a direita."""
    verso = acolchoado('verso', VERSO)
    creme = mbv.material('creme', CREME, rugosidade=0.45)
    tons = [mbv.material(f'tom-{i}', c, rugosidade=0.35) for i, c in enumerate(CORES)]
    ordem = sorted(range(colunas * linhas), key=lambda i: i // colunas + sorte.random() * 1.4)
    voo = 0.55
    for vez, i in enumerate(ordem):
        lin, col = divmod(i, colunas)
        x, z = (col - (colunas - 1) / 2) * PASSO, base + (lin + 0.5) * PASSO
        tom, claro = tons[min(len(tons) - 1, col * len(tons) // colunas)], (lin + col) % 2 == 0
        g = mbv.vazio(f'peca-{i}')
        peca(mbv.caixa('verso', (LADO, 0.1, LADO), (0, 0.02, 0), verso, 0.045), g)
        peca(mbv.caixa('frente', (LADO, 0.06, LADO), (0, -0.06, 0), creme if claro else tom, 0.028), g)
        desenho(g, DESENHOS[sorte.randrange(len(DESENHOS))], tom if claro else creme)
        t0 = comeca + (termina - comeca - voo) * vez / max(1, len(ordem) - 1)
        lado = 1 if x > 0 or (x == 0 and sorte.random() > 0.5) else -1
        de = (x + lado * sorte.uniform(1.5, 3.0), sorte.uniform(-3.2, -2.0), z - sorte.uniform(1.0, 2.5))
        torto = [sorte.uniform(-2.4, 2.4) for _ in range(3)]
        q0, q1 = mbv.q(ctx, t0), mbv.q(ctx, t0 + voo)
        for q in range(max(1, q0), q1 + 1):
            k = chega(trecho(q, q0, q1))
            mbv.chave(g, 'location', q, tuple(a + (b - a) * k for a, b in zip(de, (x, 0, z))))
            mbv.chave(g, 'rotation_euler', q, [a * (1 - k) for a in torto])
            s = min(1.0, max(0.001, trecho(q, q0, q1) * 3))
            mbv.chave(g, 'scale', q, (s, s, s))
        if q0 > 1:
            mbv.chave(g, 'scale', 1, (0.0, 0.0, 0.0))
            mbv.chave(g, 'scale', q0 - 1, (0.0, 0.0, 0.0))
        v0 = vira + 0.55 * col / max(1, colunas - 1) + 0.04 * lin
        for q in range(mbv.q(ctx, v0), mbv.q(ctx, v0 + 0.45) + 1):
            k = trecho(q, mbv.q(ctx, v0), mbv.q(ctx, v0 + 0.45))
            mbv.chave(g, 'rotation_euler', q, (0, 0, math.pi * chega(k)))
            mbv.chave(g, 'location', q, (x, -0.5 * math.sin(math.pi * k), z))
        mbv.linear(g)


# ——— a equipe ———
def rosto(pai, y, z, raio, vao, escuro, branco):
    """Dois olhos e um sorriso. Devolve as pupilas, que o plano move para dar direção ao olhar."""
    pupilas = []
    for lado in (-1, 1):
        peca(mbv.esfera('olho', raio, (lado * vao, y, z), branco), pai, (1, 0.45, 1.08))
        pupilas.append(peca(mbv.esfera('pupila', raio * 0.55, (lado * vao, y - raio * 0.36, z), escuro), pai, (1, 0.4, 1.1)))
    fio(pai, [(math.sin(a) * raio * 0.85, y - 0.03, z - raio * 1.5 - math.cos(a) * raio * 0.5) for a in [math.radians(g) for g in range(-70, 71, 14)]], raio * 0.13, escuro)
    return pupilas


def boneco(tipo, pos, tamanho, escuro, branco):
    """tipo: 'caixa' (traz os números), 'lapis' (escreve) ou 'bola' (escuta). Devolve o corpo, os dois braços e as pupilas."""
    pe = mbv.vazio(f'boneco-{tipo}', pos)
    pe.scale = (tamanho,) * 3
    corpo = peca(mbv.vazio('corpo'), pe)
    if tipo == 'caixa':
        peca(mbv.caixa('tronco', (0.95, 0.7, 0.9), (0, 0, 0.67), mbv.material('roxo', '#7A5CFF', 0.28), 0.17), corpo)
        for x, h, c in ((-0.26, 0.24, CREME), (0, 0.38, '#FFC02E'), (0.26, 0.54, '#27C9A4')):
            peca(mbv.caixa('coluna', (0.2, 0.22, h), (x, 0, 1.08 + h / 2), mbv.material('coluna', c, 0.3), 0.05), corpo)
        pupilas, ombro, altura = rosto(corpo, -0.36, 0.82, 0.14, 0.19, escuro, branco), 0.46, 0.66
    elif tipo == 'lapis':
        amarelo = mbv.material('amarelo', '#FFC02E', 0.3)
        peca(mbv.cilindro('borracha', 0.35, 0.22, (0, 0, 0.23), mbv.material('rosa', '#FF8FA0', 0.5)), corpo)
        peca(mbv.cilindro('anel', 0.37, 0.14, (0, 0, 0.38), mbv.material('anel', '#C9D2DE', 0.25, metal=0.9)), corpo)
        peca(mbv.cilindro('tronco', 0.35, 0.95, (0, 0, 0.9), amarelo), corpo)
        for nome, r1, r2, h, z, c in (('madeira', 0.35, 0.12, 0.38, 1.565, '#F0C893'), ('ponta', 0.12, 0.01, 0.15, 1.83, '#27304F')):
            bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=h, location=(0, 0, z), vertices=48)
            o = bpy.context.object
            bpy.ops.object.shade_smooth()
            o.data.materials.append(mbv.material(nome, c, 0.5))
            peca(o, corpo)
        pupilas, ombro, altura = rosto(corpo, -0.33, 1.08, 0.12, 0.14, escuro, branco), 0.33, 0.8
    else:
        peca(mbv.esfera('tronco', 0.55, (0, 0, 0.72), mbv.material('verde', '#27C9A4', 0.28)), corpo)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.57, minor_radius=0.05, location=(0, 0, 0.78), rotation=(math.pi / 2, 0, 0), major_segments=64)
        bpy.ops.object.shade_smooth()
        bpy.context.object.data.materials.append(escuro)
        peca(bpy.context.object, corpo)
        for lado in (-1, 1):
            o = peca(mbv.cilindro('fone', 0.21, 0.17, (lado * 0.56, 0, 0.76), mbv.material('fone', '#FFC02E', 0.3)), corpo)
            o.rotation_euler = (0, math.pi / 2, 0)
        pupilas, ombro, altura = rosto(corpo, -0.49, 0.86, 0.13, 0.18, escuro, branco), 0.5, 0.56
    bracos = []
    for lado in (-1, 1):
        peca(mbv.esfera('pe', 0.17, (lado * 0.2, -0.1, 0.1), escuro), corpo, (1, 1.35, 0.62))
        o = peca(mbv.vazio('braco', (lado * ombro, -0.05, altura)), corpo)
        fio(o, [(0, 0, 0), (lado * 0.2, 0, -0.03), (lado * 0.4, 0, 0)], 0.05, escuro)
        peca(mbv.esfera('mao', 0.11, (lado * 0.43, 0, 0), branco), o)
        bracos.append(o)
    return corpo, bracos, pupilas


def anima(ctx, partes, vez, comemora):
    """Enquanto monta, o boneco balança e joga os braços alternados; na virada pula e fica de braços para cima."""
    corpo, bracos, pupilas = partes
    casa = [p.location.copy() for p in pupilas]

    def quadro(q, t):
        festa, passo = macio(trecho(t, comemora, comemora + 0.3)), t * 7.5 + vez * 1.9
        pulo = abs(math.sin(passo)) * 0.07 * (1 - festa) + 0.42 * math.sin(math.pi * trecho(t, comemora + vez * 0.1, comemora + vez * 0.1 + 0.5))
        respira = 0.025 * math.sin(t * 5 + vez) * festa
        mbv.chave(corpo, 'location', q, (0, 0, pulo))
        mbv.chave(corpo, 'rotation_euler', q, (0, 0.07 * math.sin(passo) * (1 - festa) + 0.05 * math.sin(t * 3 + vez) * festa, 0))
        mbv.chave(corpo, 'scale', q, (1 - respira, 1 - respira, 1 + respira))
        for lado, braco in zip((-1, 1), bracos):
            trabalha = 0.15 + 0.75 * math.sin(passo + (0 if lado < 0 else math.pi))
            alto = 0.95 + 0.16 * math.sin(t * 6 + vez + lado)
            mbv.chave(braco, 'rotation_euler', q, (0, -lado * (trabalha * (1 - festa) + alto * festa), 0))
        olha_x, olha_z = 0.045 * math.sin(t * 2.6 + vez * 2) * (1 - festa), 0.035
        for p, c in zip(pupilas, casa):
            mbv.chave(p, 'location', q, (c.x + olha_x, c.y, c.z + olha_z))

    mbv.por_quadro(ctx, quadro)
    for o in (corpo, *bracos, *pupilas):
        mbv.linear(o)


def papelzinhos(ctx, largura, altura, quando, sorte):
    """Um punhado de papel picado na virada: sobe, cai e some atrás do piso. A conta é do tempo, sem física simulada."""
    tons = [mbv.material('papel', c, 0.5) for c in (*CORES, CREME)]
    for i in range(70):
        lado = -1 if i % 2 else 1
        o = mbv.caixa('papel', (0.17, 0.02, 0.11), (0, 0, 0), tons[i % len(tons)])
        x0, vx, vz = lado * largura * 0.5, -lado * sorte.uniform(0.4, 3.0), sorte.uniform(4.0, 7.5)
        giro, y = [sorte.uniform(-7, 7) for _ in range(3)], sorte.uniform(-1.6, -0.6)
        q0 = mbv.q(ctx, quando + sorte.uniform(0, 0.25))
        mbv.chave(o, 'scale', 1, (0, 0, 0))
        mbv.chave(o, 'scale', q0, (0, 0, 0))
        mbv.chave(o, 'scale', q0 + 1, (1, 1, 1))
        for q in range(q0, ctx['quadros'] + 1):
            u = (q - q0) / ctx['fps']
            z = altura * 0.45 + vz * u - 4.2 * u * u
            mbv.chave(o, 'location', q, (x0 + vx * u, y, z))
            mbv.chave(o, 'rotation_euler', q, [g * u for g in giro])
            if z < -1.5:
                break
        mbv.linear(o)


def quebras(palavras, ate):
    """Todas as formas de dividir a frase em até `ate` linhas, sem mudar a ordem das palavras."""
    if ate == 1 or len(palavras) == 1:
        return [[' '.join(palavras)]]
    todas = [[' '.join(palavras)]]
    for i in range(1, len(palavras)):
        todas += [[' '.join(palavras[:i])] + resto for resto in quebras(palavras[i:], ate - 1)]
    return todas


def frase(ctx, conteudo, largura, altura, meio, quando):
    """A frase no verso das peças, com a quebra de linhas que deixa a letra maior neste mural."""
    m = mbv.material('letra', '#FFFFFF', rugosidade=0.4, emissao=0.55)

    def linha(l):
        o = mbv.texto(l, 1.0, (0, -0.2, 0), m, espessura=0.03, de_frente=False)
        o.data.offset, o.data.align_y = 0.012, 'CENTER'
        o.rotation_euler = (math.pi / 2, 0, 0)
        return o

    opcoes = quebras(conteudo.split(), 4)
    provas = {l: linha(l) for l in {l for o in opcoes for l in o}}
    bpy.context.view_layer.update()
    cabe = {l: (largura - 1.1) / o.dimensions.x for l, o in provas.items()}
    corpo, linhas = max(((min(1.5, (altura - 0.9) / (1.12 * len(o)), *(cabe[l] for l in o)), o) for o in opcoes), key=lambda c: (round(c[0], 3), -len(c[1])))
    for o in provas.values():                  # as linhas de prova saem da cena e da conferência de textos
        mbv.ROTULOS.remove(o)
        bpy.data.objects.remove(o)
    for i, l in enumerate(linhas):
        o = linha(l)
        o.data.size = corpo
        o.location.z = meio + ((len(linhas) - 1) / 2 - i) * corpo * 1.12
        q0 = mbv.q(ctx, quando + i * 0.12)
        mbv.chave(o, 'scale', 1, (0, 0, 0))
        for q in range(q0, q0 + 12):
            s = max(0.0, chega(trecho(q, q0, q0 + 11)))
            mbv.chave(o, 'scale', q, (s, s, s))
        mbv.linear(o)


def montar(ctx):
    sorte, dur, proporcao = random.Random(ctx['semente']), ctx['duracao'], ctx['largura'] / ctx['altura']
    colunas, linhas, visto = (9, 4, 12.2) if proporcao > 1.2 else (6, 5, 8.3) if proporcao > 0.8 else (5, 7, 6.2)
    base, largura = 1.75, colunas * PASSO
    topo = base + linhas * PASSO
    termina = dur * 0.46                       # o mural fica cheio um instante e só então vira
    vira = termina + min(0.45, dur * 0.07)

    escuro, branco = mbv.material('escuro', TINTA, 0.3), mbv.material('branco', '#FFFFFF', 0.15)
    mbv.fundo(FUNDO, 0.45)
    mbv.caixa('parede', (40, 0.3, 30), (0, 1.1, 6), acolchoado('parede', FUNDO, 0.5, 0.75))
    mbv.caixa('piso', (40, 8, 0.6), (0, -2.8, -0.3), acolchoado('piso', '#22389C', 0.5, 0.6))
    mural(ctx, colunas, linhas, base, 0.1, termina, vira, sorte)
    if FRASE:
        frase(ctx, FRASE, largura, topo - base, (base + topo) / 2, vira + 1.0)      # só depois que a última coluna pousou: antes, a peça atravessa a letra
    papelzinhos(ctx, largura, topo, vira + 0.25, sorte)
    vao = largura * 0.36
    for vez, tipo in enumerate(('caixa', 'lapis', 'bola')):
        anima(ctx, boneco(tipo, ((vez - 1) * vao, -1.7, 0), min(1.0, largura / 5.7), escuro, branco), vez, vira + 0.1)

    # luz: uma quente do alto que abre junto com o trabalho, um roxo de lado, um azul por trás das peças
    meio = (0, 0, topo * 0.5)
    quente = mbv.luz('quente', (-largura * 0.6, -7.5, topo + 3), meio, 900, 4.0, '#FFE2C2')
    for q, w in ((1, 0.35), (mbv.q(ctx, termina * 0.7), 1.0)):
        mbv.chave(quente.data, 'energy', q, 105 * topo * largura * 0.55 * w)
    mbv.luz('lado', (largura * 0.9, -5, topo * 0.7), meio, 14 * topo * largura, 4.0, '#8F8CFF')
    mbv.luz('bonecos', (0, -6.5, 3.2), (0, -1.7, 0.8), 130, 3.0, '#FFFFFF')

    # câmera: a distância sai de quantos metros cabem na largura do quadro; ela chega devagar o plano inteiro
    lente = 50.0
    longe = lente * visto / (36.0 * min(1.0, proporcao))
    alvo = (0, 0, topo * 0.5)
    cam, mira = mbv.camera((-0.7, -longe * 1.12, alvo[2] + 0.6), alvo, lente)

    def anda(q, t):
        k = macio(t / dur)
        mbv.chave(cam, 'location', q, (-0.7 + 1.0 * k, -longe * (1.12 - 0.12 * k), alvo[2] + 0.6 - 0.3 * k))

    mbv.por_quadro(ctx, anda)
    mbv.linear(cam)
    try:
        bpy.context.scene.view_settings.look = 'AgX - Medium High Contrast'
    except TypeError:                          # o nome do visual muda entre versões do Blender: sem ele, fica o padrão
        pass
