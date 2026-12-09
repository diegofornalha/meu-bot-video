# Exemplo da receita "gráfico de barras": cinco barras que sobem do chão, uma depois da outra, com a altura exata do
# número de cada uma; a última é o ponto do plano. É o ponto de partida do agente: substitua por inteiro.
import mbv

VALORES = [12, 18, 31, 47, 82]        # a altura de cada barra é proporcional a estes números, medida do chão
ROTULOS = ['2021', '2022', '2023', '2024', '2025']
COM_TEXTO = True                      # False: o plano conta a história só com as alturas e a cor


def montar(ctx):
    mbv.fundo('#F4F6FA', 0.8)
    mbv.chao('#FFFFFF', rugosidade=0.25)
    cinza = mbv.material('cinza', '#AEB9CC', rugosidade=0.3)
    ponto = mbv.material('ponto', '#0038A8', rugosidade=0.25)
    tinta = mbv.material('tinta', '#1B2540', rugosidade=0.6)

    n, vao, largura, teto = len(VALORES), 1.5, 0.9, 5.0
    deitado = ctx['largura'] > ctx['altura']
    cam, mira = mbv.camera(pos=(-1.4, -14.5, 3.6) if deitado else (-1.2, -19.0, 4.2), alvo=(0, 0, 2.7), lente=40)
    for i, v in enumerate(VALORES):
        x, alt = (i - (n - 1) / 2) * vao, teto * v / max(VALORES)
        barra = mbv.caixa(f'barra-{i}', (largura, largura, 1.0), (x, 0, 0.5), ponto if i == n - 1 else cinza, chanfro=0.03)
        # a base fica no chão: escala em z a partir de z = 0
        sobe, chega = mbv.q(ctx, 0.4 + i * 0.45), mbv.q(ctx, 0.4 + i * 0.45 + 0.7)
        for quadro, h in ((1, 0.001), (sobe, 0.001), (chega, alt)):
            barra.scale.z = h
            barra.location.z = h / 2
            barra.keyframe_insert('scale', index=2, frame=quadro)
            barra.keyframe_insert('location', index=2, frame=quadro)
        mbv.suavizar(barra, 'BACK')
        if COM_TEXTO:
            mbv.texto(ROTULOS[i], 0.3, (x, -0.85, 0.12), tinta)      # de pé, na frente da barra
            numero = mbv.texto(str(v), 0.42, (x, 0, alt + 0.35), tinta)
            for quadro, s in ((1, 0.0), (chega - 3, 0.0), (chega + 5, 1.0)):
                mbv.chave(numero, 'scale', quadro, (s, s, s))
            mbv.suavizar(numero)

    mbv.tres_luzes(alvo=(0, 0, 2), distancia=10, forca=1.5)
    # a câmera chega devagar e deriva um pouco para o lado da última barra
    mbv.chave(cam, 'location', 1)
    mbv.chave(cam, 'location', ctx['quadros'], (0.8, -13.2, 3.3) if deitado else (0.6, -17.5, 3.9))
    mbv.chave(mira, 'location', 1)
    mbv.chave(mira, 'location', ctx['quadros'], (0.4, 0, 2.8))
    mbv.suavizar(cam)
    mbv.suavizar(mira)
