# Exemplo da receita "dominó": uma fila curva de peças que cai em cadeia até a última, maior, que é o ponto do plano.
# A queda é por conta (cada peça gira no pé, na hora dela), não por física: o mesmo quadro sai sempre igual.
# É o ponto de partida do agente: substitua por inteiro.
import math
import mbv

PECAS = 34


def montar(ctx):
    mbv.fundo('#F4F6FA', 0.8)
    mbv.chao('#FFFFFF', rugosidade=0.3)
    pedra = mbv.material('pedra', '#1B2540', rugosidade=0.45)
    ponto = mbv.material('ponto', '#D52B1E', rugosidade=0.3)

    alt, esp, vao = 1.0, 0.14, 0.55
    fim = ctx['duracao'] - 1.2                 # a última peça pequena cai aqui; sobra tempo para a grande tombar
    caminho = []
    for i in range(PECAS + 1):
        s = i * vao
        caminho.append((s - PECAS * vao / 2, 1.6 * math.sin(s * 0.33)))
    for i in range(PECAS + 1):
        (x, y), (x2, y2) = caminho[i], caminho[min(i + 1, PECAS)] if i < PECAS else (caminho[i][0] + 1, caminho[i][1] + (caminho[i][1] - caminho[i - 1][1]))
        rumo = math.atan2(y2 - y, x2 - x)
        grande = i == PECAS
        k = 2.6 if grande else 1.0
        if grande:
            x, y = x + math.cos(rumo) * 0.5, y + math.sin(rumo) * 0.5
        # o pé da peça é um vazio no chão, virado para o rumo da fila; a peça gira em volta dele
        peca = mbv.caixa(f'peca-{i}', (esp * k, 0.5 * k, alt * k), (0, 0, alt * k / 2), ponto if grande else pedra, chanfro=0.015)
        pe = mbv.vazio(f'pe-{i}', (x, y, 0), (0, 0, rumo))
        peca.parent = pe
        cai = 0.35 + (fim - 0.35) * i / PECAS
        dura = 0.9 if grande else 0.32
        deita = math.radians(88 if grande else 68)      # as pequenas param apoiadas na seguinte; a grande deita no chão
        for quadro, ang in ((1, 0.0), (mbv.q(ctx, cai), 0.0), (mbv.q(ctx, cai + dura), deita)):
            mbv.chave(pe, 'rotation_euler', quadro, (0, ang, rumo))
        mbv.suavizar(pe, 'BOUNCE' if grande else 'BEZIER')

    mbv.tres_luzes(alvo=(0, 0, 0.6), distancia=10, forca=1.5)
    # a câmera acompanha a frente da queda, baixa e de lado, e termina de frente para a peça grande
    x0, x1 = caminho[0][0], caminho[-1][0]
    cam, mira = mbv.camera(pos=(x0 + 1, -6.5, 2.2), alvo=(x0 + 2, 0, 0.5), lente=42 if ctx['largura'] > ctx['altura'] else 26, abertura=4.0)
    mbv.chave(cam, 'location', 1)
    mbv.chave(mira, 'location', 1)
    mbv.chave(cam, 'location', ctx['quadros'], (x1 + 6.5, -7.5, 3.2))
    mbv.chave(mira, 'location', ctx['quadros'], (x1 + 1.2, caminho[-1][1], 0.5))
    mbv.suavizar(cam)
    mbv.suavizar(mira)
