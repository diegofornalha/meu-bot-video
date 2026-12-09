# Exemplo de cena de interior: a aprendiz tenta um feitiço no quarto de poções e dá certo. Quatro planos, dois bonecos.
# É o ponto de partida do agente: leia o formato e reescreva por inteiro para o roteiro aprovado.
import mbv
import pecas
import planos
import cenario
import efeitos
from boneco import boneco


def montar(ctx):
    d = ctx['duracao']                      # os tempos abaixo são frações da duração: a cena estica sem quebrar
    T = lambda k: round(d * k, 2)
    deitado = ctx['largura'] > ctx['altura']
    lente = 1.0 if deitado else 0.62        # em pé, a lente abre para o cenário caber

    # 1. cenário
    mbv.fundo('#1B1530', 0.5)
    cenario.sala(8, 7)
    cenario.janela((1.6, 3.5, 2.0))
    cenario.prateleira((-1.1, 3.5, 1.55), 2.3)
    cenario.prateleira((-1.3, 3.5, 2.15), 1.9, 'frascos', semente=11)
    cenario.cartaz((-2.9, 3.5, 2.2))
    cenario.cartaz((2.95, 3.5, 2.25), '#3D3566', '#F2B84B', 'losango', -0.05)
    cenario.mesa((-2.5, 2.3))
    cenario.livros((-2.1, 2.4, 0.835), 3)
    cenario.vela((-2.95, 2.45, 0.835), 0.2, 22)
    cenario.vela((-1.25, -0.55, 0), 0.26, 16)
    cenario.vela((1.35, -0.35, 0), 0.18, 16)
    cenario.vaso((2.9, 2.6))
    cenario.caldeirao((2.3, 1.3))
    cenario.livros((-1.95, 0.9), 4, semente=3)
    cenario.circulo_magico((0, 0.3))

    # 2. elenco
    aprendiz = boneco('aprendiz', (-2.6, -0.6), giro=90, acessorio='varinha', cor_acessorio='#FFE08A')
    mestra = boneco('mestra', (4.6, 0.9), giro=-90, escala=1.12, cabelo='longo', cor_cabelo='#D9DDE6', chapeu='capuz', cor_chapeu='#2F5D62',
                    tunica='longa', cor_tunica='#2F5D62', cor_gola='#F2B84B', acessorio='cajado', cor_acessorio='#7FF0FF', mao='esquerda')

    # 3. luz
    mbv.luz('chave', (-2.6, -3.2, 3.0), (0, 0.3, 0.9), 520, 3.0, '#FFC58A')
    mbv.luz('preenche', (3.0, -2.6, 1.6), (0, 0.3, 0.8), 140, 5.0, '#8FA0FF')
    mbv.luz('contra', (1.2, 2.6, 2.8), (0, 0.3, 1.0), 380, 1.5, '#B58CFF')

    # 4. atuação (tempos em segundos). Quem atua fica de frente ou de três quartos para a câmera, nunca de costas
    aprendiz.andar(T(0.02), T(0.2), (-0.9, 0.2)).virar(T(0.2), para=(0, 0.3))
    aprendiz.expressao(T(0.25), 'bravo', ate=T(0.46)).estender(T(0.27), T(0.46)).falar(T(0.3), T(0.44))
    aprendiz.expressao(T(0.46), 'susto', ate=T(0.7)).inclinar(T(0.47), T(0.7), -14).tremer(T(0.47), T(0.6))
    aprendiz.virar(T(0.7), 25).expressao(T(0.7), 'feliz').pular(T(0.72)).levantar_maos(T(0.72), T(0.98)).pular(T(0.86), 0.2)
    mestra.andar(T(0.7), T(0.84), (1.7, 0.7)).virar(T(0.84), -15).olhar(T(0.84), d, aprendiz).expressao(T(0.86), 'feliz').assentir(T(0.88))

    # 5. efeitos
    efeitos.poeira()
    efeitos.cone_de_luz((0, 0.3, 3.4), (0, 0.3, 0), 0.9, '#C59BFF', 900, t0=T(0.46))
    efeitos.clarao(T(0.46), '#E9DDFF')
    efeitos.cristal((0, 0.3, 0.75), 0.6, '#A06BFF', t=T(0.46))
    efeitos.faiscas(T(0.46), (0, 0.3, 0.6), 30, '#FFE08A')
    efeitos.faiscas(T(0.72), (0, 0.3, 0.9), 18, '#C59BFF', semente=3)

    # 6. planos: do segundo 0 ao fim, sem buraco
    planos.plano(0, T(0.25), (0.9, -5.6, 1.6), (-0.6, 0.3, 0.9), 34 * lente, ate_pos=(0.6, -5.0, 1.5))
    planos.plano(T(0.25), T(0.46), (1.3, -2.2, 1.25), aprendiz, 42 * lente, ate_pos=(1.1, -2.0, 1.2), abertura=2.8, acima=-0.1)
    planos.plano(T(0.46), T(0.7), (1.4, -3.4, 0.7), (-0.3, 0.3, 0.9), 36 * lente, tremor=(T(0.46), T(0.56), 0.04))
    planos.plano(T(0.7), d, (0.4, -5.2, 1.5), (0.3, 0.4, 0.95), 38 * lente, ate_pos=(0.3, -4.6, 1.4))

    # 7. acabamento
    efeitos.acabamento()
