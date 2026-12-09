# boneco: os personagens do Estúdio de fantasia. Um boneco é montado por peças (cabelo, chapéu, túnica, acessório)
# e atua por gestos: você diz o que ele faz e quando (em segundos), e o palco o posa em cada quadro.
# Não há esqueleto: cabeça, corpo, chapéu e mãos soltas se movem e giram, e as mangas acompanham as mãos.
# O boneco olha para -Y (para a câmera de frente) quando giro = 0. Altura de pé: cerca de 1,6 (com chapéu, 2,0).
import math
from mathutils import Vector
import mbv
import pecas
import rosto
from pecas import filho, fosco, aceso, contorno, torno, bola, cone, caixa, suave, entre

CABELOS = ('curto', 'longo', 'coques', 'espetado', 'tigela', 'careca')
CHAPEUS = ('bruxa', 'feltro', 'capuz', 'coroa', 'gorro', 'orelhas', None)
TUNICAS = ('sino', 'longa', 'capa', 'casaco')
ACESSORIOS = ('cajado', 'lanterna', 'lupa', 'frasco', 'livro', 'varinha', None)
R = 0.36            # raio da cabeça
CZ = 0.93           # altura do centro da cabeça
MAO = (0.34, -0.06, 0.40)
OMBRO = (0.12, 0.0, 0.53)


def _escolhe(valor, lista, o_que):
    if valor not in lista:
        raise ValueError(f'{o_que} desconhecido: {valor!r} (os que existem: {", ".join(str(x) for x in lista)})')
    return valor


def _cabelo(tipo, cab, m):
    if tipo == 'careca':
        return
    casca = bola('cabelo', R * 1.07, m, (1, 1, 1), 40, 20)
    if tipo == 'tigela':
        pecas.cortar(casca, (0, -0.1, 0.06), (0, -0.3, -1))
    else:
        pecas.cortar(casca, (0, -0.10, 0.13), (0, -1, -0.85))
    contorno(filho(casca, cab), 0.011)
    if tipo == 'tigela':
        return
    franja = [(-0.24, 0.20, 0.5, 0.2), (-0.12, 0.25, 0.25, 0.24), (0.0, 0.26, 0.0, 0.2), (0.13, 0.25, -0.3, 0.25), (0.25, 0.19, -0.55, 0.19)]
    if tipo == 'espetado':
        franja = franja[1:4]
    for x, z, giro, comp in franja:
        f = contorno(filho(cone('franja', 0.1, comp, m, 10), cab, (x, -math.sqrt(max(0.01, (R * 1.02) ** 2 - x * x - z * z)), z)), 0.008)
        f.scale = (1.0, 0.35, 1.0)
        f.rotation_euler = (math.radians(164), giro, 0)
    if tipo == 'curto':
        for s in (-1, 1):
            contorno(filho(bola('mecha', 0.13, m, (0.7, 0.85, 1.35)), cab, (s * 0.33, 0.03, -0.12), (0, s * -0.25, 0)), 0.009)
            contorno(filho(cone('ponta', 0.07, 0.2, m, 10), cab, (s * 0.30, 0.2, 0.2), (math.radians(-65), s * 0.6, 0)), 0.008)
    elif tipo == 'longo':
        contorno(filho(bola('costas', 0.34, m, (1.0, 0.5, 1.55)), cab, (0, 0.17, -0.3)), 0.01)
        for s in (-1, 1):
            contorno(filho(bola('mecha', 0.13, m, (0.6, 0.75, 2.1)), cab, (s * 0.34, 0.03, -0.26), (0, s * -0.12, 0)), 0.009)
    elif tipo == 'coques':
        for s in (-1, 1):
            contorno(filho(bola('coque', 0.15, m), cab, (s * 0.31, 0.06, 0.3)), 0.009)
            contorno(filho(bola('mecha', 0.11, m, (0.6, 0.8, 1.2)), cab, (s * 0.34, 0.0, -0.08)), 0.008)
    elif tipo == 'espetado':
        for i in range(9):
            a = math.radians(-100 + i * 25)
            for z0, comp in ((0.3, 0.26), (0.12, 0.22)):
                rr = math.sqrt(max(0.01, (R * 1.0) ** 2 - z0 * z0))
                p = Vector((rr * math.sin(a), rr * math.cos(a) * 0.9 + 0.02, z0))
                c = contorno(filho(cone('espeto', 0.09, comp, m, 8), cab, p), 0.008)
                c.rotation_euler = Vector((0, 0, 1)).rotation_difference(p.normalized() + Vector((0, 0, 0.35))).to_euler()


def _chapeu(tipo, chap, m, m_fita, m_cab):
    if tipo is None:
        return
    if tipo == 'bruxa':
        g = filho(pecas.grupo('bruxa'), chap, (0, 0.02, 0.24), (math.radians(-9), 0, math.radians(4)))
        contorno(filho(torno('aba', [(-0.05, 0.66), (-0.035, 0.665), (0.0, 0.5), (0.04, 0.33), (0.06, 0.30)], m, 40), g))
        contorno(filho(torno('copa', [(0.03, 0.31), (0.2, 0.25, 0, 0.01), (0.36, 0.17, 0.02, 0.05), (0.48, 0.10, 0.06, 0.12), (0.56, 0.05, 0.11, 0.2), (0.6, 0.0, 0.16, 0.27)], m, 32), g))
        filho(torno('fita', [(0.045, 0.325), (0.13, 0.295), (0.135, 0.27)], m_fita, 32), g)
    elif tipo == 'feltro':
        g = filho(pecas.grupo('feltro'), chap, (0, 0.0, 0.25), (math.radians(-7), 0, 0))
        contorno(filho(torno('aba', [(-0.02, 0.56), (-0.005, 0.565), (0.01, 0.45), (0.035, 0.31)], m, 40), g))
        contorno(filho(torno('copa', [(0.02, 0.30), (0.2, 0.275), (0.27, 0.23), (0.29, 0.15), (0.26, 0.0)], m, 32), g))
        filho(torno('fita', [(0.04, 0.308), (0.11, 0.298), (0.115, 0.27)], m_fita, 32), g)
    elif tipo == 'capuz':
        c = bola('capuz', R * 1.17, m, (1, 1.04, 1.02), 40, 20)
        pecas.cortar(c, (0, -0.17, 0.0), (0, -1, -0.12))
        contorno(filho(c, chap), 0.012)
        contorno(filho(cone('bico', 0.17, 0.3, m, 14), chap, (0, 0.2, 0.28), (math.radians(-50), 0, 0)), 0.01)
    elif tipo == 'coroa':
        g = filho(pecas.grupo('coroa'), chap, (0, 0.0, 0.29))
        ouro = pecas.mbv.material('ouro', '#F2C14E', 0.35, 0.6, 0.4)
        contorno(filho(torno('aro', [(0.0, 0.245), (0.1, 0.26), (0.1, 0.235), (0.0, 0.22)], ouro, 24, True, True), g), 0.008)
        for i in range(6):
            a = i * math.pi / 3
            contorno(filho(cone('ponta', 0.06, 0.13, ouro, 4), g, (0.248 * math.cos(a), 0.248 * math.sin(a), 0.09), (0, 0, a)), 0.006)
        filho(bola('joia', 0.035, aceso('joia', '#E0475C', 2.5), (1, 1, 1), 10, 6), g, (0, -0.255, 0.05))
    elif tipo == 'gorro':
        g = filho(pecas.grupo('gorro'), chap, (0, 0.01, 0.1), (math.radians(-6), 0, 0))
        contorno(filho(torno('gorro', [(0.03, 0.4), (0.14, 0.375), (0.24, 0.3), (0.31, 0.2), (0.35, 0.09), (0.36, 0.0)], m, 32), g))
        contorno(filho(torno('dobra', [(-0.02, 0.405), (0.0, 0.42), (0.07, 0.42), (0.09, 0.4)], m_fita, 32), g), 0.009)
        contorno(filho(bola('pompom', 0.085, m_fita), g, (0, 0, 0.4)), 0.008)
    elif tipo == 'orelhas':
        for s in (-1, 1):
            o = contorno(filho(cone('orelha', 0.13, 0.26, m or m_cab, 12), chap, (s * 0.2, 0.0, 0.27), (0, s * 0.35, 0)), 0.009)
            o.scale = (1, 0.55, 1)
            d = filho(cone('dentro', 0.08, 0.17, fosco('dentro', '#F7A8B8'), 10), chap, (s * 0.205, -0.045, 0.29), (0, s * 0.35, 0))
            d.scale = (1, 0.3, 1)


def _tunica(tipo, corpo, m, m_barra, m_gola):
    if tipo == 'longa':
        contorno(filho(torno('tunica', [(0.0, 0.35), (0.03, 0.365), (0.2, 0.29), (0.4, 0.2), (0.53, 0.14), (0.6, 0.12)], m), corpo))
        filho(torno('barra', [(0.0, 0.368), (0.07, 0.352), (0.075, 0.33)], m_barra, 32), corpo)
    elif tipo == 'casaco':
        contorno(filho(torno('tunica', [(0.07, 0.25), (0.1, 0.262), (0.33, 0.225), (0.52, 0.16), (0.6, 0.13)], m), corpo))
        contorno(filho(torno('cinto', [(0.29, 0.238), (0.35, 0.228), (0.35, 0.21), (0.29, 0.22)], m_barra, 32, True, True), corpo), 0.007)
        for z in (0.16, 0.24, 0.42, 0.49):
            r = 0.262 - (z - 0.1) * 0.19 if z < 0.33 else 0.225 - (z - 0.33) * 0.34
            filho(bola('botao', 0.022, m_barra, (1, 1, 1), 8, 6), corpo, (0, -r - 0.004, z))
    else:
        contorno(filho(torno('tunica', [(0.07, 0.30), (0.10, 0.315), (0.2, 0.27), (0.38, 0.19), (0.52, 0.14), (0.6, 0.12)], m), corpo))
        filho(torno('barra', [(0.07, 0.318), (0.13, 0.318), (0.135, 0.30)], m_barra, 32), corpo)
        if tipo == 'capa':
            c = torno('capa', [(0.04, 0.45), (0.07, 0.455), (0.3, 0.36), (0.52, 0.23), (0.62, 0.17)], m_gola, 32)
            pecas.cortar(c, (0, 0.02, 0), (0, -1, 0))
            contorno(filho(c, corpo), 0.01)
    contorno(filho(torno('gola', [(0.54, 0.17), (0.58, 0.2), (0.63, 0.19), (0.66, 0.13)], m_gola), corpo), 0.009)


def _acessorio(tipo, mao, cor_):
    if tipo is None:
        return
    pau = fosco('madeira', '#7A5236')
    if tipo == 'cajado':
        contorno(filho(torno('cajado', [(-0.42, 0.024), (0.3, 0.022), (0.78, 0.018)], pau, 10), mao, (0, -0.03, 0)), 0.007)
        contorno(filho(torno('garra', [(0.0, 0.03), (0.05, 0.07), (0.1, 0.075)], pau, 8), mao, (0, -0.03, 0.76)), 0.006)
        filho(bola('orbe', 0.085, aceso('orbe', cor_, 5.0), (1, 1, 1), 16, 10), mao, (0, -0.03, 0.9)).visible_shadow = False
        filho(pecas.luz_ponto('orbe-luz', (0, 0, 0), 6, cor_, 0.1), mao, (0, -0.1, 0.9))
    elif tipo == 'lanterna':
        g = filho(pecas.grupo('lanterna'), mao, (0, -0.03, -0.1))
        contorno(filho(torno('alca', [(0.0, 0.06), (0.012, 0.06), (0.012, 0.048), (0.0, 0.048)], fosco('ferro', '#2B2A33'), 16, True, True), g, (0, 0, 0.03), (math.pi / 2, 0, 0)), 0.005)
        contorno(filho(torno('teto', [(0.0, 0.1), (0.07, 0.03), (0.09, 0.0)], fosco('ferro', '#2B2A33'), 4, False), g, (0, 0, -0.06)), 0.006)
        filho(caixa('vidro', (0.11, 0.11, 0.15), (0, 0, 0), aceso('lume', cor_, 7.0)), g, (0, 0, -0.135)).visible_shadow = False
        contorno(filho(caixa('base', (0.15, 0.15, 0.03), (0, 0, 0), fosco('ferro', '#2B2A33')), g, (0, 0, -0.225)), 0.006)
        filho(pecas.luz_ponto('lanterna-luz', (0, 0, 0), 12, cor_, 0.12), g, (0, -0.12, -0.13))
    elif tipo == 'lupa':
        g = filho(pecas.grupo('lupa'), mao, (0, -0.04, 0.0), (0, 0, 0))
        contorno(filho(torno('cabo', [(0.0, 0.026), (0.2, 0.022)], pau, 10), g), 0.006)
        contorno(filho(torno('aro', [(-0.02, 0.17), (0.02, 0.17), (0.02, 0.14), (-0.02, 0.14)], fosco('aro', '#D9DDE6', rugosidade=0.4), 28, True, True), g, (0, 0, 0.36), (math.pi / 2, 0, 0)), 0.007)
        filho(torno('lente', [(0.0, 0.0), (0.0, 0.145)], pecas.vidro('lente', '#BFE6FF', 0.3, 1.2), 28), g, (0, 0, 0.36), (math.pi / 2, 0, 0)).visible_shadow = False
    elif tipo == 'frasco':
        g = filho(pecas.grupo('frasco'), mao, (0, -0.02, 0.07))
        contorno(filho(torno('frasco', [(0, 0.05), (0.01, 0.075), (0.11, 0.075), (0.16, 0.03), (0.22, 0.03), (0.23, 0.038)], aceso('pocao', cor_, 2.5), 14), g), 0.006)
        filho(torno('rolha', [(0, 0.026), (0.04, 0.03)], fosco('rolha', '#A9805A'), 10), g, (0, 0, 0.225))
        filho(pecas.luz_ponto('pocao-luz', (0, 0, 0), 3, cor_, 0.08), g, (0, -0.1, 0.1))
    elif tipo == 'livro':
        g = filho(pecas.grupo('livro'), mao, (0.02, -0.09, 0.08), (math.radians(-20), 0, 0))
        contorno(filho(caixa('capa', (0.27, 0.06, 0.35), (0, 0, 0), fosco('capa', cor_), 0.008), g), 0.007)
        filho(caixa('folhas', (0.24, 0.045, 0.32), (0, 0, 0), fosco('folhas', '#F4EEDC')), g, (0.02, 0, 0))
    elif tipo == 'varinha':
        g = filho(pecas.grupo('varinha'), mao, (0, -0.03, 0.02), (math.radians(-25), math.radians(15), 0))
        contorno(filho(torno('varinha', [(-0.08, 0.016), (0.42, 0.008)], pau, 8), g), 0.005)
        filho(bola('ponta', 0.035, aceso('ponta', cor_, 9.0), (1, 1, 1), 10, 6), g, (0, 0, 0.44)).visible_shadow = False
        filho(pecas.luz_ponto('varinha-luz', (0, 0, 0), 3, cor_, 0.05), g, (0, 0, 0.46))


class Boneco:
    def __init__(self, nome, pos, giro, escala):
        self.nome = nome
        self.base = Vector((pos[0], pos[1], pos[2] if len(pos) > 2 else 0.0))
        self.giro0 = math.radians(giro)
        self.escala = escala
        self.fase = len(pecas.BONECOS) * 1.7
        self._andar, self._virar, self._gestos, self._expr, self._fala = [], [], [], [(-1e9, 'neutro', 1e9)], []
        self._surge = None
        self._posando = False

    # ——— gestos: o que o boneco faz e quando (tempos em segundos) ———
    def expressao(self, t, nome, ate=None):
        """A partir de t o rosto é `nome` (até `ate`, se dado; depois volta ao que era)."""
        rosto.imagem(nome)
        self._expr.append((t, nome, 1e9 if ate is None else ate))
        return self

    def falar(self, t0, t1):
        """A boca abre e fecha de t0 a t1 (a cena é muda: é só o gesto de falar)."""
        self._fala.append((t0, t1))
        return self

    def andar(self, t0, t1, para, olhando=True):
        """Vai de onde está até para=(x, y), de t0 a t1, com o gingado do passo. olhando=True vira para onde vai."""
        de = self._andar[-1][3] if self._andar else Vector((self.base.x, self.base.y))
        ate = Vector((para[0], para[1]))
        self._andar.append((t0, t1, de, ate))
        if olhando and (ate - de).length > 1e-4:
            self.virar(t0, para=para, dur=min(0.3, max(0.05, (t1 - t0) / 2)))
        return self

    def virar(self, t, graus=None, para=None, dur=0.3):
        """Vira o corpo: para um ângulo (0 = de frente para -Y, 90 = para +X) ou para um ponto (x, y) ou um boneco."""
        if para is not None:
            alvo = para.onde(t) if isinstance(para, Boneco) else Vector((para[0], para[1]))
            d = alvo - self.onde(t)
            ang = math.atan2(d.x, -d.y)
        else:
            ang = math.radians(graus)
        antes = self._virar[-1][1] if self._virar else self.giro0
        ang = antes + (ang - antes + math.pi) % (2 * math.pi) - math.pi      # o caminho mais curto
        self._virar.append((t, ang, dur))
        return self

    def girar(self, t, voltas=1, dur=0.8):
        """Uma pirueta: `voltas` voltas inteiras a partir de t."""
        antes = self._virar[-1][1] if self._virar else self.giro0
        self._virar.append((t, antes + 2 * math.pi * voltas, dur))
        return self

    def pular(self, t, altura=0.3, dur=0.75):
        """Um pulo com agachada antes e amassada na chegada."""
        def g(tt, p):
            k = (tt - t) / dur
            if k <= 0 or k >= 1:
                return
            if k < 0.2:
                p['achata'] -= 0.16 * math.sin(k / 0.2 * math.pi / 2)
            elif k < 0.75:
                u = (k - 0.2) / 0.55
                p['alt'] += altura * 4 * u * (1 - u)
                p['achata'] += 0.12 * (1 - abs(2 * u - 1))
            else:
                p['achata'] -= 0.14 * math.cos((k - 0.75) / 0.25 * math.pi / 2)
        self._gestos.append(g)
        return self

    def levantar_maos(self, t0, t1):
        """As duas mãos para o alto (comemora, se espanta), balançando um pouco."""
        def g(tt, p):
            k = entre(tt, t0, t0 + 0.2) * (1 - entre(tt, t1 - 0.25, t1))
            if k <= 0:
                return
            for s, m in ((-1, 'me'), (1, 'md')):
                ac = 0.07 * math.sin(tt * 2 * math.pi * 2.2 + s * 1.2)
                p[m] += Vector((s * (0.12 + ac), -0.05, 0.62 + abs(ac) * 0.5)) * k
        self._gestos.append(g)
        return self

    def acenar(self, t0, t1, mao='direita'):
        """Uma mão sobe ao lado da cabeça e acena."""
        s, m = (1, 'md') if mao == 'direita' else (-1, 'me')
        def g(tt, p):
            k = entre(tt, t0, t0 + 0.2) * (1 - entre(tt, t1 - 0.2, t1))
            if k > 0:
                p[m] += Vector((s * (0.2 + 0.09 * math.sin(tt * 2 * math.pi * 3)), -0.06, 0.6)) * k
                p['cab'][1] += s * 0.08 * k
        self._gestos.append(g)
        return self

    def apontar(self, t0, t1, para, mao='direita'):
        """Estica uma mão na direção de um ponto (x, y, z) ou de um boneco."""
        s, m = (1, 'md') if mao == 'direita' else (-1, 'me')
        def g(tt, p):
            k = entre(tt, t0, t0 + 0.2) * (1 - entre(tt, t1 - 0.2, t1))
            if k <= 0:
                return
            alvo = para.cabeca_em(tt) if isinstance(para, Boneco) else Vector(para)
            ombro = Vector((s * OMBRO[0], OMBRO[1], OMBRO[2]))
            d = self._para_local(alvo, p) - ombro
            if d.length > 1e-5:
                p[m] += (ombro + d.normalized() * 0.5 - Vector((s * MAO[0], MAO[1], MAO[2]))) * k
        self._gestos.append(g)
        return self

    def estender(self, t0, t1, mao='direita', frente=0.3, alto=0.15):
        """Leva uma mão à frente do corpo (mostra o que segura, oferece, mexe o caldeirão)."""
        s, m = (1, 'md') if mao == 'direita' else (-1, 'me')
        def g(tt, p):
            k = entre(tt, t0, t0 + 0.25) * (1 - entre(tt, t1 - 0.25, t1))
            if k > 0:
                p[m] += Vector((-s * 0.12, -frente, alto)) * k
        self._gestos.append(g)
        return self

    def olhar(self, t0, t1, para):
        """Vira a cabeça para um ponto (x, y, z) ou para um boneco, sem virar o corpo."""
        def g(tt, p):
            k = entre(tt, t0, t0 + 0.2) * (1 - entre(tt, t1 - 0.2, t1))
            if k <= 0:
                return
            alvo = para.cabeca_em(tt) if isinstance(para, Boneco) else Vector(para)
            d = self._para_local(alvo, p) - Vector((0, 0, CZ))
            p['cab'][2] += max(-0.6, min(0.6, math.atan2(d.x, -d.y))) * k
            p['cab'][0] += max(-0.45, min(0.45, -math.atan2(d.z, math.hypot(d.x, d.y)))) * k
        self._gestos.append(g)
        return self

    def assentir(self, t, vezes=2, dur=0.9):
        """Faz que sim com a cabeça."""
        def g(tt, p):
            k = (tt - t) / dur
            if 0 < k < 1:
                p['cab'][0] += 0.22 * math.sin(k * math.pi * 2 * vezes) * math.sin(k * math.pi)
        self._gestos.append(g)
        return self

    def negar(self, t, vezes=2, dur=0.9):
        """Faz que não com a cabeça."""
        def g(tt, p):
            k = (tt - t) / dur
            if 0 < k < 1:
                p['cab'][2] += 0.35 * math.sin(k * math.pi * 2 * vezes) * math.sin(k * math.pi)
        self._gestos.append(g)
        return self

    def inclinar(self, t0, t1, graus=12):
        """Inclina o corpo para a frente (curioso, espiando) ou para trás (graus negativos: recua, se assusta)."""
        def g(tt, p):
            p['inclina'] += math.radians(graus) * entre(tt, t0, t0 + 0.25) * (1 - entre(tt, t1 - 0.25, t1))
        self._gestos.append(g)
        return self

    def tremer(self, t0, t1, forca=0.012):
        """Treme no lugar (medo, frio, magia)."""
        def g(tt, p):
            if t0 <= tt <= t1:
                p['dx'] += forca * math.sin(tt * 97.0 + self.fase)
                p['dy'] += forca * math.sin(tt * 71.0 + self.fase * 2)
        self._gestos.append(g)
        return self

    def flutuar(self, t0, t1, altura=0.5):
        """Sobe do chão, fica pairando e desce."""
        def g(tt, p):
            k = entre(tt, t0, t0 + 0.6) * (1 - entre(tt, t1 - 0.5, t1))
            if k > 0:
                p['alt'] += (altura + 0.04 * math.sin(tt * 2 * math.pi * 0.7)) * k
                p['inclina'] -= 0.06 * k
        self._gestos.append(g)
        return self

    def aparecer(self, t, dur=0.3):
        """Antes de t o boneco não existe; em t ele surge crescendo."""
        self._surge = (t, dur, self._surge[2] if self._surge else None)
        return self

    def sumir(self, t, dur=0.25):
        """Em t o boneco encolhe e some."""
        self._surge = (self._surge[0] if self._surge else None, self._surge[1] if self._surge else 0.3, (t, dur))
        return self

    # ——— onde o boneco está (para outro boneco olhar, apontar, ou a câmera seguir) ———
    def onde(self, t):
        """(x, y) do boneco no instante t."""
        xy = Vector((self.base.x, self.base.y))
        for t0, t1, de, ate in self._andar:
            if t >= t0:
                xy = de.lerp(ate, max(0.0, min(1.0, (t - t0) / max(1e-6, t1 - t0))))
        return xy

    def cabeca_em(self, t):
        """(x, y, z) do centro da cabeça no instante t."""
        p = self._pose(t)
        return Vector((p['x'], p['y'], self.base.z + p['alt'] + CZ * self.escala))

    def _para_local(self, ponto, p):
        d = Vector(ponto) - Vector((p['x'], p['y'], self.base.z + p['alt']))
        c, s = math.cos(-p['giro']), math.sin(-p['giro'])
        return Vector((c * d.x - s * d.y, s * d.x + c * d.y, d.z)) / self.escala

    def _pose(self, t):
        xy = self.onde(t)
        p = {'x': xy.x, 'y': xy.y, 'dx': 0.0, 'dy': 0.0, 'alt': 0.0, 'achata': 0.0, 'inclina': 0.0, 'rola': 0.0, 'giro': self.giro0,
             'cab': [0.0, 0.0, 0.0], 'me': Vector((0, 0, 0)), 'md': Vector((0, 0, 0)), 'tam': 1.0}
        antes = self.giro0
        for t0, ang, dur in self._virar:
            if t >= t0:
                p['giro'] = antes + (ang - antes) * suave((t - t0) / max(1e-6, dur))
            antes = ang
        for t0, t1, de, ate in self._andar:        # o gingado do passo
            if t0 < t < t1:
                passos = max(1, round((ate - de).length / 0.32))
                k = (t - t0) / (t1 - t0)
                p['alt'] += 0.05 * abs(math.sin(k * math.pi * passos))
                p['rola'] += 0.07 * math.sin(k * math.pi * passos)
        if not self._posando:      # dois bonecos que se olham: o segundo usa só onde o primeiro está, sem os gestos dele
            self._posando = True
            try:
                for g in self._gestos:
                    g(t, p)
            finally:
                self._posando = False
        if self._surge:
            a, dur, some = self._surge
            if a is not None:
                k = (t - a) / dur
                p['tam'] *= 0.0 if k <= 0 else 1.0 if k >= 1 else 1 + 0.25 * math.sin(k * math.pi) - (1 - k) ** 2
            if some and t >= some[0]:
                p['tam'] *= max(0.0, 1 - (t - some[0]) / some[1]) ** 2
        return p

    def rosto_em(self, t):
        expr = 'neutro'
        for t0, nome, ate in self._expr:
            if t0 <= t < ate:
                expr = nome
        if any(t0 <= t < t1 for t0, t1 in self._fala) and expr in ('neutro', 'falando', 'bravo', 'triste'):
            expr = 'falando' if math.sin(t * 2 * math.pi * 5.5 + self.fase) > -0.2 else expr if expr != 'falando' else 'neutro'
        elif expr in ('neutro', 'bravo', 'triste') and (t + self.fase * 0.9) % 2.9 < 0.1:
            expr = 'piscando'
        return expr

    def posar(self, t):
        """Põe o boneco na pose do instante t. O palco chama em cada quadro."""
        p, q = self._pose(t), self._pose(t - 0.1)
        E = self.escala * p['tam']
        a = p['achata']
        resp = 0.018 * math.sin(t * 2 * math.pi * 0.9 + self.fase)
        self.raiz.location = (p['x'] + p['dx'], p['y'] + p['dy'], self.base.z + p['alt'])
        self.raiz.rotation_euler = (p['inclina'], p['rola'], p['giro'])
        self.raiz.scale = (max(1e-4, E * (1 - a * 0.55)), max(1e-4, E * (1 - a * 0.55)), max(1e-4, E * (1 + a)))
        self.corpo.scale = (1 - resp * 0.5, 1 - resp * 0.5, 1 + resp)
        self.cabeca.location = (0, 0, CZ + resp * 0.6 + 0.012 * math.sin(t * 2 * math.pi * 0.9 + self.fase - 0.6))
        self.cabeca.rotation_euler = (p['cab'][0] + 0.2 * a, p['cab'][1] + 0.05 * math.sin(t * 2 * math.pi * 0.45 + self.fase), p['cab'][2])
        self.chapeu.location = (0, 0, max(-0.05, min(0.12, (q['alt'] - p['alt']) * 0.22)))
        for s, m, o in ((-1, 'me', self.mao_e), (1, 'md', self.mao_d)):
            o.location = Vector((s * MAO[0], MAO[1], MAO[2] + 0.03 * math.sin(t * 2 * math.pi * 0.9 + self.fase + s))) + p[m]
        expr = self.rosto_em(t)
        for nome, o in self.rostos.items():
            o.hide_render = nome != expr or p['tam'] <= 0
        self.visivel = p['tam'] > 0.05


def boneco(nome, pos=(0, 0), giro=0, escala=1.0, pele='#F7E4D6', cabelo='curto', cor_cabelo='#3B4A8C',
           chapeu='bruxa', cor_chapeu='#7A3FD0', cor_fita='#F2B84B', tunica='sino', cor_tunica='#6B3FA0',
           cor_barra=None, cor_gola='#C8553D', cor_maos='#2A2230', acessorio=None, cor_acessorio='#FFD166', mao='direita'):
    """Monta um boneco de pé em pos=(x, y) (ou (x, y, z)), de frente para -Y quando giro = 0.
    cabelo: curto, longo, coques, espetado, tigela, careca · chapeu: bruxa, feltro, capuz, coroa, gorro, orelhas, None
    tunica: sino, longa, capa, casaco · acessorio (na mão `mao`): cajado, lanterna, lupa, frasco, livro, varinha, None
    Devolve o Boneco: use os gestos dele (andar, pular, olhar, expressao…) com os tempos em segundos."""
    _escolhe(cabelo, CABELOS, 'cabelo'); _escolhe(chapeu, CHAPEUS, 'chapéu'); _escolhe(tunica, TUNICAS, 'túnica'); _escolhe(acessorio, ACESSORIOS, 'acessório')
    b = Boneco(nome, pos, giro, escala)
    m_tun, m_pele, m_cab = fosco('tunica', cor_tunica), fosco('pele', pele), fosco('cabelo', cor_cabelo)
    m_chap, m_fita, m_gola = fosco('chapeu', cor_chapeu), fosco('fita', cor_fita), fosco('gola', cor_gola)
    b.raiz = pecas.grupo(nome)
    b.corpo = filho(pecas.grupo(nome + '-corpo'), b.raiz)
    _tunica(tunica, b.corpo, m_tun, fosco('barra', cor_barra or cor_fita), m_gola)
    for s in (-1, 1):
        contorno(filho(bola('pe', 0.075, fosco('pe', '#3A2A22'), (1.0, 1.35, 0.7)), b.raiz, (s * 0.11, -0.07, 0.05)), 0.009)
    m_mao = fosco('mao', cor_maos)
    b.mao_e, b.mao_d = [contorno(filho(bola('mao', 0.078, m_mao), b.raiz, (s * MAO[0], MAO[1], MAO[2])), 0.009) for s in (-1, 1)]
    for s, mo in ((-1, b.mao_e), (1, b.mao_d)):
        mg = pecas.deitar(torno('manga', [(0.0, 0.06), (0.5, 0.085), (0.8, 0.115), (0.82, 0.09)], m_tun, 16))
        contorno(filho(mg, b.corpo, (s * OMBRO[0], OMBRO[1], OMBRO[2])), 0.009)
        k = mg.constraints.new('STRETCH_TO')
        k.target = mo
        k.rest_length = 1.0
        k.volume = 'NO_VOLUME'
    b.cabeca = filho(pecas.grupo(nome + '-cabeca'), b.raiz, (0, 0, CZ))
    contorno(filho(bola('cranio', R, m_pele, (1.0, 0.96, 0.95), 48, 24), b.cabeca), 0.012)
    b.rostos = {}
    for e in rosto.EXPRESSOES:
        b.rostos[e] = filho(rosto.calota(f'{nome}-rosto-{e}', R * 0.972, e), b.cabeca)
        b.rostos[e].scale = (1.0, 1.0, 0.95)
    _cabelo(cabelo, b.cabeca, m_cab)
    b.chapeu = filho(pecas.grupo(nome + '-chapeu'), b.cabeca)
    _chapeu(chapeu, b.chapeu, m_chap if chapeu != 'orelhas' else fosco('orelha', cor_chapeu if cor_chapeu != '#7A3FD0' else cor_cabelo), m_fita, m_cab)
    _acessorio(acessorio, b.mao_d if mao == 'direita' else b.mao_e, cor_acessorio)
    b.visivel = True
    pecas.BONECOS.append(b)
    b.posar(0.0)
    return b
