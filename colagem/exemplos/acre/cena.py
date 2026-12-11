"""Como o Brasil comprou o Acre: a cena de exemplo em vídeo vertical (9:16, 8 batidas).
O quadro tem 1080 x 1920: o cartão de título fica no alto, a ação no meio e embaixo, as peças empilhadas na vertical
e nada de leitura a menos de 120 px das bordas laterais. Copie a estrutura, não a história."""
from palco import *

# ------------------------------------------------------------------ o mapa
# O quadro vertical é alto: o enquadramento mais aberto mostra mais de 60 graus de latitude, e a janela tem de sobrar.
MAPA = dict(
    janela=(-104, -12, -66, 32),
    lat_ref=-10, k=58,
    regioes={"acre": [dict(estado="Acre", pais="Brazil")]},
    fronteiras=[dict(caixa=(-86, -58, -30, 14))],
    cidades={"la_paz": (-68.15, -16.5), "manaus": (-60.02, -3.1), "belem": (-48.5, -1.45), "xapuri": (-68.5, -10.65),
             "petropolis": (-43.18, -22.51), "porto_velho": (-63.9, -8.76), "guajara_mirim": (-65.34, -10.78)},
    rotulos=[("BRASIL", -51, -11.5, "serif", 110, 30), ("BOLÍVIA", -64.3, -17.6, "serif", 54, 12), ("PERU", -75.6, -9.6, "serif", 54, 14),
             ("ACRE", -70.6, -9.25, "serif", 30, 8), ("OCEANO  ATLÂNTICO", -27, -22, "italic", 90, 18),
             ("OCEANO  PACÍFICO", -92, -22, "italic", 90, 18), ("ARGENTINA", -65, -35, "serif", 64, 16)],
    rosa=(-90, -40, 150),
)

LPZ = (-68.15, -16.5); MAO = (-60.02, -3.1); BEL = (-48.5, -1.45); XAP = (-68.5, -10.65)
PET = (-43.18, -22.51); PVH = (-63.9, -8.76); GJM = (-65.34, -10.78)
MEIO_DO_ACRE = (-70.3, -9.1)


def pecas():
    return {
        "seringueiro": peca(fg.pessoa(roupa=0.5, barba=True), 0.42, semente=2),
        "saco": peca(fg.saco_de_dinheiro(False), 0.6), "espada": peca(fg.espada(), 0.5),
        "tratado": peca(fg.documento(), 0.34, reticula=False, tom=CREAM), "pena": peca(fg.pena(), 0.46),
        "trem": peca(fg.trem(), 0.5), "trem_p": peca(fg.trem(), 0.26),
    }


def camera():
    AC0 = C(-70, -6.6, 1.42); AC = C(-70, -6.8, 1.55)
    BOL = C(-67, -10.5, 0.92); AMZ = C(-59, -2.5, 0.62)
    XAPURI = C(-68.3, -8.4, 2.0); LONGE = C(-56, -14, 0.5)
    PETRO = C(-45.2, -19.6, 1.5); PETRO2 = C(-45.2, -19.6, 1.6)
    TRILHO = C(-64.7, -8.3, 3.0); FIM = C(-66, -7.5, 0.95); FIM2 = C(-66, -7.5, 1.0)
    I = INICIO
    return [(0, AC0), (I[1] - 4, AC), (I[1] + 18, BOL), (I[2], BOL), (I[2] + 20, AMZ), (I[3], AMZ), (I[3] + 20, XAPURI),
            (I[4] - 2, XAPURI), (I[4] + 12, LONGE), (I[4] + 26, PETRO), (I[6], PETRO2), (I[6] + 12, LONGE), (I[6] + 26, TRILHO),
            (I[7], TRILHO), (I[7] + 16, FIM), (DUR, FIM2)]


def pintura():
    return [dict(regiao="acre", em=deixa(0, "acre", -4), dur=16, sentido="oeste-leste")]


def elementos():
    I = INICIO; els = []
    # ---- batida 0: em 1903 o Brasil comprou o Acre
    e = I[1]
    els += cartao(0, [("O Brasil", 4), ("compra o Acre.", deixa(0, "acre", -4))], e)
    els += [
        E("resgate", deixa(0, "mil", -4), x=540, y=1420, texto="1903", tam=150, semente=5, cada=4, ate=e),
        E("nota", deixa(0, "comprou", 4), x=250, y=1560, texto="comprado!", tam=92, ang=-5, ate=e),
    ]
    # ---- batida 1: a terra era da Bolívia, mas quem vivia ali eram seringueiros brasileiros
    e = I[2]; s = I[1]
    els += cartao(1, [("Era da Bolívia.", deixa(1, "bolivia", -4))], e, nota=("no papel.", deixa(1, "mas", 0)))
    els += [
        E("tinta", deixa(1, "bolivia", 4), circulo=LPZ, r=(50, 38), semente=3, w=5, dur=10, ate=e),
        E("etiqueta", deixa(1, "bolivia", 8), ll=LPZ, dx=0, dy=78, texto="LA PAZ", tam=30, ate=e),
        E("tinta", deixa(1, "quem", 0), caminho=[(LPZ[0] - 0.4, LPZ[1] + 1.2), (-69.6, -13.2), (-69.4, -10.9)], seta=True, tracejado=True, w=5, dur=14, ate=e),
        E("peca", deixa(1, "seringueiros", -4), nome="seringueiro", ll=MEIO_DO_ACRE, dx=40, dy=-250, ang=-3, ate=e),
        E("etiqueta", deixa(1, "seringueiros", 2), ll=MEIO_DO_ACRE, dx=40, dy=-90, texto="SERINGUEIROS", tam=30, ate=e),
        E("nota", deixa(1, "brasileiros", 0), ll=MEIO_DO_ACRE, dx=-250, dy=120, texto="brasileiros.", tam=84, ang=-4, ate=e),
    ]
    # ---- batida 2: era o auge da borracha, e a Amazônia valia ouro
    e = I[3]; s = I[2]
    rio = [(-67.8, -9.9), (-64.5, -7.4), (MAO[0] - 0.5, MAO[1] - 0.6), (-54.5, -2.2), (BEL[0] - 0.8, BEL[1] - 0.3)]
    els += cartao(2, [("O auge da", s + 6), ("borracha.", deixa(2, "borracha", -4))], e)
    els += [
        E("tinta", deixa(2, "borracha", 2), caminho=rio, seta=True, tracejado=True, w=5, dur=22, ate=e),
        E("etiqueta", deixa(2, "borracha", 10), ll=MAO, dx=0, dy=-60, texto="MANAUS", tam=30, ate=e),
        E("etiqueta", deixa(2, "amazonia", -2), ll=BEL, dx=-40, dy=-60, texto="BELÉM", tam=30, ate=e),
        E("peca", deixa(2, "valia", -2), nome="saco", ll=MAO, dx=-40, dy=330, ang=6, ate=e),
        E("resgate", deixa(2, "ouro", -4), x=540, y=1500, texto="OURO", tam=130, semente=7, cada=3, ate=e),
    ]
    # ---- batida 3: em 1902 eles pegaram em armas, com Plácido de Castro à frente
    e = I[4]; s = I[3]
    els += cartao(3, [("Xapuri,", s + 6), ("6 ago. 1902.", deixa(3, "mil", -4))], e)
    els += [
        E("tinta", deixa(3, "dois", 0), xis=XAP, r=26, w=8, dur=6, ate=e),
        E("etiqueta", deixa(3, "dois", 6), ll=XAP, dx=150, dy=10, texto="XAPURI", tam=30, ate=e),
        E("peca", deixa(3, "armas", -4), nome="espada", ll=XAP, dx=-190, dy=180, ang=-24, ate=e),
        E("nota", deixa(3, "armas", 4), ll=XAP, dx=-60, dy=120, texto="revolta!", tam=96, ang=-5, ate=e),
        E("folha", deixa(3, "placido", -6), x=540, y=1560, w=820, h=150, semente=33, ang=1, ate=e),
        E("titulo", deixa(3, "placido", -2), x=540, y=1524, texto="Plácido de Castro", tam=62, fonte="serifb", cps=1.6, alinha="mt", ate=e),
    ]
    # ---- batida 4: a saída veio em Petrópolis, pelas mãos do Barão do Rio Branco
    e = I[5]; s = I[4]
    els += cartao(4, [("Petrópolis,", deixa(4, "petropolis", -6)), ("17 nov. 1903.", deixa(4, "petropolis", 8))], e)
    els += [
        E("tinta", deixa(4, "petropolis", 2), circulo=PET, r=(54, 42), semente=11, w=5, dur=10, ate=I[6]),
        E("etiqueta", deixa(4, "petropolis", 6), ll=PET, dx=-40, dy=84, texto="PETRÓPOLIS", tam=30, ate=I[6]),
        E("peca", deixa(4, "maos", -4), nome="tratado", ll=PET, dx=-250, dy=-330, ang=-5, ate=I[6]),
        E("peca", deixa(4, "maos", 2), nome="pena", ll=PET, dx=-130, dy=-230, ang=18, ate=I[6]),
        E("etiqueta", deixa(4, "barao", 0), ll=PET, dx=-250, dy=-120, texto="BARÃO DO RIO BRANCO", tam=28, ate=I[6]),
    ]
    # ---- batida 5: o preço, dois milhões de libras e a promessa de uma ferrovia na selva
    e = I[6]; s = I[5]
    els += cartao(5, [("O preço:", s + 6)], e)
    els += [
        E("folha", deixa(5, "dois", -6), x=540, y=1330, w=900, h=330, semente=55, ang=1.2, ate=e),
        E("resgate", deixa(5, "dois", -2), x=540, y=1270, texto="2 MILHÕES", tam=100, semente=4, cada=3, ate=e),
        E("resgate", deixa(5, "libras", -4), x=540, y=1400, texto="DE LIBRAS", tam=84, semente=6, cada=2, ate=e),
        E("peca", deixa(5, "ferrovia", -4), nome="trem", x=330, y=1660, ang=-3, ate=e),
        E("nota", deixa(5, "ferrovia", 4), x=520, y=1625, texto="+ 1 ferrovia", tam=68, ang=-4, ate=e),
    ]
    # ---- batida 6: a Madeira-Mamoré ficou pronta em 1912, quando a borracha já perdia valor
    e = I[7]; s = I[6]
    trilho = [PVH, (-64.9, -9.3), (-65.35, -10.0), GJM]
    els += cartao(6, [("Madeira-Mamoré", deixa(6, "madeira", -4)), ("1912.", deixa(6, "mil", -4))], e)
    els += [
        E("tinta", deixa(6, "madeira", 0), caminho=trilho, w=7, dur=20, ate=DUR + 1),
        E("movel", deixa(6, "madeira", 2), fim=deixa(6, "pronta", 6), nome="trem_p", caminho=trilho, ate=e),
        E("etiqueta", deixa(6, "madeira", 8), ll=PVH, dx=150, dy=-50, texto="PORTO VELHO", tam=30, ate=e),
        E("etiqueta", deixa(6, "pronta", 0), ll=GJM, dx=60, dy=120, texto="GUAJARÁ-MIRIM", tam=30, ate=e),
        E("nota", deixa(6, "quando", 0), x=180, y=1500, texto="tarde demais.", tam=92, ang=-4, ate=e),
    ]
    # ---- batida 7: e o Acre ficou brasileiro
    s = I[7]
    els += cartao(7, [("E o Acre...", s + 6)], DUR + 1)
    els += [
        E("tinta", deixa(7, "acre", 4), circulo=MEIO_DO_ACRE, r=(250, 130), semente=21, w=6, dur=12, ate=DUR + 1),
        E("folha", deixa(7, "ficou", -6), x=540, y=1440, w=900, h=250, semente=90, ang=0.8),
        E("resgate", deixa(7, "ficou", -2), x=540, y=1440, texto="BRASILEIRO.", tam=74, semente=9, cada=2),
    ]
    return els
