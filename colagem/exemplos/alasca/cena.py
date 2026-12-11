"""Como os Estados Unidos compraram o Alasca: a cena de exemplo do Estúdio de colagem (16:9, 13 batidas).
Um mapa centrado no Pacífico (Rússia à esquerda, Alasca no meio, Estados Unidos à direita), uma câmera com pontos
marcados nas palavras e os elementos de cada batida. Copie a estrutura, não a história."""
from palco import *

# ------------------------------------------------------------------ o mapa
# Só as fronteiras que existiam em 1867 e os nomes da época (IMPÉRIO RUSSO, AMÉRICA DO NORTE BRITÂNICA).
MAPA = dict(
    janela=(-20, 335, 2, 86),          # atravessa o antimeridiano: 335 = 25 graus oeste
    lat_ref=55, k=58,
    regioes={"alasca": [dict(pais="United States of America", caixa=(170, 50, -129.6, 72))]},
    fronteiras=[dict(caixa=(-170, 24, -60, 86))],      # Alasca/britânicos (1825), EUA/britânicos (1818-46), EUA/México (1848-54)
    cidades={"sao_petersburgo": (30.32, 59.94), "sebastopol": (33.52, 44.6), "washington": (-77.04, 38.9), "sitka": (-135.34, 57.05),
             "juneau": (-134.42, 58.30), "nome": (-165.41, 64.50), "prudhoe": (-148.34, 70.26), "victoria": (-123.37, 48.43)},
    rotulos=[("OCEANO  PACÍFICO", -165, 38, "italic", 130, 24), ("OCEANO  ÁRTICO", -165, 80.5, "italic", 90, 18),
             ("MAR DE BERING", 179, 57.5, "italic", 54, 10), ("IMPÉRIO  RUSSO", 95, 63, "serif", 130, 30),
             ("AMÉRICA  DO  NORTE  BRITÂNICA", -109, 57.6, "serif", 64, 14), ("ESTADOS  UNIDOS", -101, 41.6, "serif", 90, 22),
             ("ALASCA", -153, 63.6, "serif", 58, 14), ("CHINA", 105, 36, "serif", 64, 16)],
    rosa=(168, 24, 170),
)

# lugares (lon, lat)
SPB = (30.32, 59.94); SEB = (33.52, 44.6); WAS = (-77.04, 38.9); SIT = (-135.34, 57.05)
JUN = (-134.42, 58.30); NOME = (-165.41, 64.50); PRU = (-148.34, 70.26); VIC = (-123.37, 48.43)
CENTRO_DO_ALASCA = (-152.5, 63.5)


def pecas():
    return {
        "czar": peca(fg.rei("satisfeito"), 0.34, semente=2), "czar_triste": peca(fg.rei("triste"), 0.4, semente=3),
        "coroa": peca(fg.coroa(), 0.5), "saco": peca(fg.saco_de_dinheiro(), 0.55),
        "tratado": peca(fg.documento(), 0.3, reticula=False, tom=CREAM), "tratado_p": peca(fg.documento(), 0.17, reticula=False, tom=CREAM),
        "pena": peca(fg.pena(), 0.42), "relogio": peca(fg.relogio(4), 0.6), "moeda": peca(fg.moeda("2"), 0.62),
        "bandeira": peca(fg.bandeira(), 0.42), "bandeira_arriada": peca(fg.bandeira(True), 0.42),
        "bateia": peca(fg.bateia(), 0.5), "torre": peca(fg.torre_de_petroleo(), 0.42),
    }


def camera():
    AK0 = C(-157, 61.5, 0.62); AK = C(-156, 61.8, 0.72)
    LONGE = C(128, 48, 0.25); LONGE2 = C(128, 48, 0.262)
    RUS = C(42, 52, 0.6); BC = C(-150, 57, 0.62); MEIO1 = C(-108, 50, 0.42)
    WASH = C(-80, 39.5, 1.35); WASH2 = C(-80, 39.5, 1.48); WASH3 = C(-80.6, 39.7, 1.3)
    MEIO2 = C(-106, 52, 0.36); SITKA = C(-138, 57.5, 1.15); SITKA2 = C(-138, 57.5, 1.22)
    OURO = C(-152, 62.3, 0.72); OLEO = C(-153, 65.2, 0.74)
    I = INICIO
    # um trajeto longo entre lugares distantes passa por um ponto do meio, mais afastado
    return [(0, AK0), (I[1] + 4, AK), (I[1] + 40, LONGE), (I[2], LONGE), (I[2] + 20, RUS),
            (I[3] + 4, RUS), (I[3] + 22, C(-160, 55, 0.31)), (I[3] + 46, BC),
            (I[4], BC), (I[4] + 14, MEIO1), (I[4] + 30, WASH), (I[7], WASH2), (I[8], WASH3),
            (I[8] + 16, MEIO2), (I[8] + 22, MEIO2), (deixa(8, "bandeira", -2), SITKA), (I[9], SITKA2),
            (I[9] + 20, OURO), (I[10], OURO), (I[10] + 18, OLEO), (I[11], OLEO), (I[11] + 26, LONGE), (DUR, LONGE2)]


def pintura():
    # o Alasca pinta de amarelo, do sul para o norte, na palavra "Alasca"
    return [dict(regiao="alasca", em=deixa(0, "alasca", -4), dur=16, sentido="sul-norte")]


def elementos():
    I = INICIO; els = []
    # ---- batida 0: em 1867 os Estados Unidos compraram o Alasca
    e = I[1]
    els += cartao(0, [("Os EUA compram", 4), ("o Alasca.", deixa(0, "alasca", -4))], e)
    els += [
        E("resgate", deixa(0, "mil", -4), ll=(-150, 55.2), texto="1867", tam=130, semente=5, cada=4, ate=e + 8),
        E("tinta", deixa(0, "alasca", 14), pts=[(72, 250), (300, 245), (345, 252)], w=30, cor=YEL, estilo="marca-texto", dur=8, ate=e),
        E("nota", deixa(0, "compraram", 4), ll=(-134, 66.8), texto="vendido!", tam=80, ang=-6, ate=e),
    ]
    # ---- batida 1: quem vendeu foi a Rússia, do outro lado do mundo
    e = I[2]; s = I[1]
    arco = [SPB, (60, 66.5), (100, 70.5), (150, 70.0), (-172, 66.5), (-150, 61.5), (-136.5, 57.6)]
    els += cartao(1, [("Quem vendeu:", s + 6), ("a Rússia.", deixa(1, "russia", -4))], e)
    els += [
        E("tinta", deixa(1, "russia", 6), circulo=SPB, r=(44, 34), semente=3, w=5, dur=10, ate=e + 20),
        E("etiqueta", deixa(1, "russia", 10), ll=SPB, dx=40, dy=48, texto="SÃO PETERSBURGO", tam=22, ate=I[3]),
        E("peca", deixa(1, "russia", 2), nome="czar", ll=SPB, dx=170, dy=170, ang=-3, ate=I[3]),
        E("tinta", deixa(1, "outro", -4), caminho=arco, tracejado=True, w=5, dur=deixa(1, "mundo", 4) - deixa(1, "outro", -4), seta=True, ate=I[3]),
        E("etiqueta", deixa(1, "lado", 0), ll=(128, 70.3), dy=-46, texto="A 6.900 KM", tam=26, ate=e + 10),
        E("nota", deixa(1, "mundo", 6), ll=(150, 70.0), dx=-40, dy=40, texto="longe, bem longe.", tam=56, ang=3, ate=e),
    ]
    # ---- batida 2: quebrada depois de perder a Guerra da Crimeia
    e = I[3]; s = I[2]
    els += cartao(2, [("A Rússia:", s + 6), ("quebrada.", deixa(2, "quebrada", -4))], e)
    els += [
        E("peca", deixa(2, "quebrada", -2), nome="saco", ll=SPB, dx=380, dy=40, ang=6, ate=e),
        E("nota", deixa(2, "quebrada", 6), ll=SPB, dx=470, dy=-40, texto="$0", tam=96, ang=-6, ate=e),
        E("tinta", deixa(2, "perder", -2), xis=SEB, r=22, w=7, dur=6, ate=e),
        E("tinta", deixa(2, "perder", 6), caminho=[(SEB[0] - 1.5, SEB[1] + 1.6), (27.5, 50.5), (28.5, 56.0), (29.8, 58.5)], seta=True, w=5, dur=14, ate=e),
        E("etiqueta", deixa(2, "perder", 10), ll=SEB, dx=190, dy=70, texto="GUERRA DA CRIMEIA 1853-1856", tam=24, ate=e),
        E("nota", deixa(2, "guerra", 0), ll=SEB, dx=60, dy=110, texto="perdeu.", tam=74, ang=-4, ate=e),
    ]
    # ---- batida 3: temia que a Grã-Bretanha tomasse o Alasca de qualquer jeito
    e = I[4]; s = I[3]
    tomada = [(VIC[0] - 0.6, VIC[1] + 1.0), (-128.5, 55.5), (-136, 60.5), (-146.5, 63.2)]
    els += cartao(3, [("Ao lado:", s + 6), ("os britânicos.", deixa(3, "gra", -4))], e)
    els += [
        E("peca", deixa(3, "gra", -2), nome="coroa", ll=VIC, dx=150, dy=-20, ang=-8, ate=e),
        E("etiqueta", deixa(3, "gra", 6), ll=VIC, dx=150, dy=80, texto="COLÚMBIA BRITÂNICA", tam=24, ate=e),
        E("tinta", deixa(3, "tomasse", -4), caminho=tomada, seta=True, w=6, dur=14, ate=e),
        E("nota", deixa(3, "qualquer", -2), ll=(-132, 62), dx=60, dy=-40, texto="é meu?", tam=84, ang=-5, ate=e),
    ]
    # ---- batida 4: em Washington, às quatro da manhã, eles assinaram
    e = I[5]; s = I[4]
    els += cartao(4, [("Washington,", deixa(4, "washington", -4)), ("30 mar. 1867.", deixa(4, "quatro", -10))], e)
    els += [
        E("tinta", deixa(4, "washington", 4), circulo=WAS, r=(52, 40), semente=11, w=5, dur=10, ate=e),
        E("etiqueta", deixa(4, "washington", 8), ll=WAS, dx=0, dy=70, texto="WASHINGTON", tam=24, ate=I[8]),
        E("peca", deixa(4, "quatro", -4), nome="relogio", ll=WAS, dx=330, dy=-200, ang=-6, ate=I[6]),
        E("etiqueta", deixa(4, "manha", -6), ll=WAS, dx=330, dy=-40, texto="4 DA MANHÃ", tam=30, ate=I[6]),
        E("peca", deixa(4, "assinaram", -6), nome="tratado", ll=WAS, dx=-330, dy=110, ang=-5, ate=I[8] + 2),
        E("peca", deixa(4, "assinaram", -2), nome="pena", ll=WAS, dx=-240, dy=200, ang=18, ate=I[8]),
        E("nota", deixa(4, "assinaram", 6), ll=WAS, dx=-600, dy=290, texto="assinado.", tam=70, ang=-4, ate=deixa(5, "sete", -6)),
    ]
    # ---- batida 5: o preço, sete milhões e duzentos mil dólares
    e = I[6]; s = I[5]
    els += cartao(5, [("O preço:", s + 6)], e)
    els += [
        E("folha", deixa(5, "sete", -6), x=1290, y=860, w=1000, h=250, semente=55, ang=1.2, ate=I[8]),
        E("resgate", deixa(5, "sete", -2), x=1290, y=860, texto="$7.200.000", tam=120, semente=4, cada=3, ate=I[8]),
        E("tinta", deixa(5, "dolares", 4), pts=[(830, 950), (1290, 944), (1750, 952)], w=26, cor=YEL, estilo="marca-texto", dur=10, ate=I[8]),
    ]
    # ---- batida 6: cerca de dois centavos por acre
    e = I[7]; s = I[6]
    els += cartao(6, [("Uns 2 centavos", deixa(6, "dois", -6)), ("por acre.", deixa(6, "acre", -6))], e)
    for i, (x, y, a) in enumerate([(1580, 300, -8), (1700, 380, 12), (1570, 470, 4)]):
        els.append(E("peca", deixa(6, "centavos", -2 + i * 4), nome="moeda", x=x, y=y, ang=a, ate=e))
    els += [E("nota", deixa(6, "acre", 4), x=1180, y=560, texto="uma pechincha.", tam=72, ang=-5, ate=e)]
    # ---- batida 7: os jornais zombaram, chamaram de a Loucura de Seward
    e = I[8]; s = I[7]
    FX, FY, FS = 1010, 400, 1.45
    loucura = dict(titulo="Loucura de Seward", linha="Opositores zombam da compra", w=440, semente=72,
                   corpo="O tratado com a Rússia foi assinado em Washington antes do amanhecer de 30 de março de 1867. Os opositores "
                         "da compra zombaram: dinheiro jogado fora numa terra distante que poucos americanos tinham visto.")
    rec = recorte_de_jornal(loucura["titulo"], loucura["linha"], loucura["corpo"], loucura["w"], loucura["semente"])
    ch, cw = rec.shape[:2]
    hw = text_w("LOUCURA DE SEWARD", "serifb", 27) * FS + 20        # o marca-texto passa por baixo da manchete
    hx0 = FX - cw * FS / 2 + 44 * FS; hy = FY - ch * FS / 2 + (26 + 18 + 27) * FS
    els += cartao(7, [("Os jornais:", s + 4)], e, h=340, nota=("que piada.", deixa(7, "zombaram", 2)))
    els += [
        E("recorte", deixa(7, "jornais", -2), x=1530, y=330, w=420, semente=71, ang=3, escala=1.45,
          titulo="A geladeira de Seward", linha="Críticos riem do negócio do Alasca",
          corpo="O secretário de Estado William Seward aceitou comprar a América Russa por 7,2 milhões de dólares. Os críticos chamaram "
                "a terra de deserto gelado e lhe deram apelidos. O Senado aprovou o tratado em 9 de abril de 1867.", ate=e),
        E("recorte", deixa(7, "zombaram", -2), x=FX, y=FY, ang=0, escala=FS, ate=e, **loucura),
        E("tinta", deixa(7, "loucura", 2), pts=[(hx0, hy), (hx0 + hw / 2, hy - 6), (hx0 + hw, hy + 2)], w=34, cor=YEL, estilo="marca-texto", dur=8, ate=e),
    ]
    # ---- batida 8: em Sitka a bandeira russa desceu (antes, o tratado atravessa o mapa)
    e = I[9]; s = I[8]
    viagem = [WAS, (-98, 50.5), (-120, 57.5), SIT]
    els += cartao(8, [("Sitka,", deixa(8, "sitka", -4)), ("18 out. 1867.", deixa(8, "bandeira", -6))], e)
    els += [
        E("movel", s + 4, fim=s + 36, nome="tratado_p", caminho=viagem, ate=s + 36),
        E("tinta", s + 6, caminho=viagem, tracejado=True, w=4, dur=30, ate=deixa(8, "bandeira", 6)),
        E("tinta", deixa(8, "bandeira", 0), circulo=SIT, r=(46, 36), semente=13, w=5, dur=10, ate=e),
        E("etiqueta", deixa(8, "bandeira", 4), ll=SIT, dx=0, dy=70, texto="SITKA", tam=24, ate=e),
        E("peca", deixa(8, "bandeira", 4), nome="bandeira", ll=SIT, dx=230, dy=-170, ate=deixa(8, "desceu", 2)),
        E("peca", deixa(8, "desceu", 2), nome="bandeira_arriada", ll=SIT, dx=230, dy=-170, tapa=False, ate=e),
        E("tinta", deixa(8, "desceu", 0), caminho=[(SIT[0] + 7.6, SIT[1] + 3.2), (SIT[0] + 7.7, SIT[1] + 1.4)], seta=True, ponta=20, w=5, dur=8, ate=e),
        E("nota", deixa(8, "desceu", 8), ll=SIT, dx=-420, dy=-160, texto="tchau!", tam=84, ang=-5, ate=e),
    ]
    # ---- batida 9: depois veio o ouro
    e = I[10]; s = I[9]
    els += cartao(9, [("Depois:", s + 6), ("ouro.", deixa(9, "ouro", -4))], e)
    els += [E("peca", deixa(9, "ouro", -2), nome="bateia", ll=(-151, 66.4), ang=-6, ate=I[11])]
    for (nome, ll, em, dx, dy) in [("JUNEAU 1880", JUN, deixa(9, "juneau", -2), 34, -14), ("NOME 1899", NOME, deixa(9, "nome", -2), -210, -64)]:
        els += [E("tinta", em, xis=ll, r=20, w=7, dur=6, ate=I[11]),
                E("etiqueta", em + 4, ll=ll, dx=dx + (110 if dx > 0 else 80), dy=dy + 14, texto=nome, tam=26, ate=I[11])]
    els += [E("nota", deixa(9, "oitenta", 0), ll=JUN, dx=60, dy=60, texto="achou!", tam=64, ang=-4, ate=deixa(9, "nome", -6)),
            E("tinta", deixa(9, "nome", 8), circulo=NOME, r=(60, 46), semente=17, w=5, dur=10, ate=I[11]),
            E("nota", deixa(9, "noventa", 0), ll=NOME, dx=-330, dy=40, texto="mais ouro.", tam=60, ang=-3, ate=e)]
    # ---- batida 10: depois, o petróleo
    e = I[11]; s = I[10]
    els += cartao(10, [("Depois:", s + 6), ("petróleo.", deixa(10, "petroleo", -4))], e)
    els += [E("peca", deixa(10, "petroleo", -2), nome="torre", ll=PRU, dx=-200, dy=70, ang=3, ate=e),
            E("tinta", deixa(10, "prudhoe", -2), xis=PRU, r=20, w=7, dur=6, ate=e),
            E("etiqueta", deixa(10, "prudhoe", 4), ll=PRU, dx=200, dy=0, texto="BAÍA DE PRUDHOE 1968", tam=26, ate=e),
            E("tinta", deixa(10, "novecentos", 0), circulo=PRU, r=(70, 52), semente=19, w=5, dur=10, ate=e),
            E("nota", deixa(10, "oito", 6), ll=PRU, dx=60, dy=60, texto="bingo.", tam=70, ang=-4, ate=e)]
    # ---- batida 11: a loucura virou o negócio do século (os elementos das duas últimas batidas ficam até o fim)
    s = I[11]
    els += cartao(11, [("A \"loucura\"", s + 6), ("virou...", deixa(11, "virou", -4))], DUR + 1)
    els += [
        E("tinta", deixa(11, "negocio", 0), circulo=CENTRO_DO_ALASCA, r=(150, 100), semente=21, w=6, dur=12, ate=DUR + 1),
        E("resgate", deixa(11, "negocio", -2), x=1300, y=600, texto="NEGÓCIO DO", tam=64, semente=8, cada=2, ate=DUR + 1),
        E("resgate", deixa(11, "seculo", -4), x=1300, y=715, texto="SÉCULO.", tam=84, semente=9, cada=3, ate=DUR + 1),
    ]
    # ---- batida 12: e a Rússia? vendeu por uns trocados
    els += [
        E("peca", deixa(12, "russia", -4), nome="czar_triste", ll=SPB, dx=170, dy=190),
        E("nota", deixa(12, "russia", 6), ll=SPB, dx=330, dy=40, texto="ops.", tam=72, ang=-6),
        E("folha", deixa(12, "vendeu", -10), x=1020, y=920, w=900, h=250, semente=90, ang=0.8),
        E("titulo", deixa(12, "vendeu", -6), x=660, y=820, texto="VENDEU POR", tam=60, fonte="serifb", cps=1.4),
        E("resgate", deixa(12, "uns", -2), x=1020, y=945, texto="UNS TROCADOS.", tam=78, semente=6, cada=2),
        E("tinta", deixa(12, "trocados", 14), pts=[(640, 1010), (1020, 1004), (1400, 1012)], w=24, cor=YEL, estilo="marca-texto", dur=10),
    ]
    return els
