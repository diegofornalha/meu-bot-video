# Exemplo da receita "fundo em laço": uma grade de blocos que sobe e desce numa onda calma e fecha o laço sem emenda.
# É o ponto de partida do agente: leia o formato e substitua por inteiro pela cena do pedido.
import math
import mbv


def montar(ctx):
    mbv.fundo('#F4F6FA', 0.9)
    claro = mbv.material('claro', '#FFFFFF', rugosidade=0.4)
    azul = mbv.material('azul', '#0038A8', rugosidade=0.35)
    destaque = mbv.material('destaque', '#D52B1E', rugosidade=0.35)

    n, passo, blocos = 11, 1.0, []
    for i in range(n):
        for j in range(n):
            x, y = (i - n // 2) * passo, (j - n // 2) * passo
            mat = destaque if (i, j) == (n // 2 + 2, n // 2 - 1) else azul if (i + j) % 5 == 0 else claro
            blocos.append((mbv.caixa(f'bloco-{i}-{j}', (0.86, 0.86, 2.0), (x, y, 0), mat, chanfro=0.05), math.hypot(x, y)))

    # a onda sai do centro; duas voltas inteiras em ctx['quadros'] quadros: o quadro depois do último seria o primeiro
    def onda(quadro, t):
        for bloco, raio in blocos:
            bloco.location.z = 0.55 * math.sin(mbv.fase(ctx, quadro, 2) - raio * 0.7)
            bloco.keyframe_insert('location', index=2, frame=quadro)
    mbv.por_quadro(ctx, onda)

    mbv.tres_luzes(alvo=(0, 0, 1), distancia=11, forca=1.6)
    deitado = ctx['largura'] > ctx['altura']
    mbv.camera(pos=(9.5, -9.5, 12.0) if deitado else (10.5, -10.5, 15.0), alvo=(0, 0, 0.4), lente=46 if deitado else 38)
