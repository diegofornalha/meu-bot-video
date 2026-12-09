# Exemplo de cena de exterior: no pátio do castelo, ao entardecer, o viajante encontra a princesa e ganha uma poção.
# Quatro planos, dois bonecos. É o ponto de partida do agente: leia o formato e reescreva para o roteiro aprovado.
import mbv
import pecas
import planos
import cenario
import efeitos
from boneco import boneco


def montar(ctx):
    d = ctx['duracao']
    T = lambda k: round(d * k, 2)
    deitado = ctx['largura'] > ctx['altura']
    lente = 1.0 if deitado else 0.62

    # 1. cenário: pátio de pedra, mureta, torres, ilhas ao longe
    cenario.ceu('#3A2F7A', '#F2A65A', 0.9)
    cenario.astro((-9, 46, 9), 3.2, '#FFE9B0', 3.0)
    cenario.piso_de_pedra((0, 1.0), 12, 8, '#C9A48A')
    cenario.mureta((-6, 5.0), (-1.2, 5.0))
    cenario.mureta((1.2, 5.0), (6, 5.0))
    cenario.torre((-4.4, 6.6), 4.2, 0.95)
    cenario.torre((4.8, 7.2), 5.4, 1.1, telhado='#8A3F5E')
    cenario.arvore((3.2, 3.6), 2.4)
    cenario.arvore((-5.2, 2.4), 2.0, '#D98A4F', semente=4)
    cenario.pedra((2.2, 0.2), 0.22)
    cenario.pedra((-3.4, 3.9), 0.3, semente=5)
    cenario.ilha((-9, 24, 3.5), 3.2, 3.0)
    cenario.torre((-9, 24, 3.5), 3.0, 0.7, telhado='#3F6B8A', janelas=2)
    cenario.ilha((8, 30, 6.5), 4.0, 3.6, semente=9)
    cenario.arvore((8.6, 30, 6.5), 3.0, '#E0A84F', semente=2)
    cenario.ilha((1, 38, 1.5), 2.4, 2.2, semente=12)
    cenario.nuvem((-3, 34, 9), 3.0)
    cenario.nuvem((12, 40, 11), 4.0, '#F2B9A8')
    cenario.varal_de_luzes((-4.4, 5.6, 3.4), (4.8, 6.1, 3.9), 12, 0.9)
    cenario.lampiao((-1.2, 5.0, 0.86))
    cenario.lampiao((1.2, 5.0, 0.86))

    # 2. elenco
    viajante = boneco('viajante', (-5.2, 0.4), giro=90, cabelo='espetado', cor_cabelo='#E07A3F', chapeu='feltro', cor_chapeu='#7A5236', cor_fita='#3A2A22',
                      tunica='casaco', cor_tunica='#4E7A5C', cor_gola='#F4EEDC', acessorio='lanterna', cor_acessorio='#FFC36B', mao='esquerda')
    princesa = boneco('princesa', (2.0, 1.6), giro=-60, cabelo='coques', cor_cabelo='#F2D16B', chapeu='coroa', tunica='capa', cor_tunica='#C2577A',
                      cor_gola='#F4EEDC', acessorio='frasco', cor_acessorio='#7FF0FF')

    # 3. luz: sol baixo e quente por trás, céu frio preenchendo
    mbv.luz('sol', (-7, 9, 6), (0, 1, 1), 5200, 6.0, '#FFB070')
    mbv.luz('frente', (2, -7, 4), (0, 1, 1), 900, 8.0, '#C8C0FF')

    # 4. atuação. Quem atua fica de frente ou de três quartos para a câmera, nunca de costas
    viajante.andar(T(0.02), T(0.3), (-0.4, 1.0)).virar(T(0.3), 15).olhar(T(0.3), d, princesa).expressao(T(0.3), 'susto', ate=T(0.45)).inclinar(T(0.31), T(0.45), -8)
    princesa.virar(T(0.3), -15).olhar(T(0.3), d, viajante).acenar(T(0.34), T(0.5), 'esquerda').expressao(T(0.34), 'feliz', ate=T(0.52))
    princesa.andar(T(0.5), T(0.62), (0.7, 1.1)).virar(T(0.62), -15).estender(T(0.62), T(0.9)).falar(T(0.63), T(0.76))
    viajante.expressao(T(0.45), 'neutro', ate=T(0.78)).assentir(T(0.7)).expressao(T(0.78), 'feliz').pular(T(0.8), 0.25).levantar_maos(T(0.8), d)
    princesa.expressao(T(0.78), 'feliz')

    # 5. efeitos
    efeitos.poeira((-5, -1, 0.3), (5, 5, 3.2), 36, '#FFE9B0')
    efeitos.faiscas(T(0.78), (0.3, 1.0, 1.1), 22, '#7FF0FF')

    # 6. planos
    planos.plano(0, T(0.3), (0.5, -8.4, 2.3), (-0.6, 2.4, 1.5), 32 * lente, ate_pos=(0.2, -7.6, 2.1))
    planos.plano(T(0.3), T(0.5), (0.6, -1.6, 1.3), princesa, 44 * lente, abertura=2.8, acima=-0.1)
    planos.plano(T(0.5), T(0.78), (0.1, -3.4, 1.15), (0.15, 1.0, 0.95), 46 * lente, ate_pos=(0.1, -3.0, 1.1), abertura=4.0)
    planos.plano(T(0.78), d, (2.6, -5.6, 0.8), (0.0, 1.4, 1.3), 30 * lente, ate_pos=(2.2, -5.0, 0.8))

    # 7. acabamento
    efeitos.acabamento(0.3)
