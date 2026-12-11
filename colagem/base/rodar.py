"""Roda a cena da pasta COLAGEM_CENA. Quem chama é o colagem/python.mjs (o Estúdio e o foto.mjs do agente).
  rodar.py palavras                                   os quadros de cada palavra, por batida
  rodar.py foto --quadros 30,120 --saida pasta        quadros soltos em PNG (q00030.png ...)
  rodar.py folha --quadros 30,120 --saida folha.jpg   os quadros lado a lado, com o número de cada um
  rodar.py conferir                                   confere a cena; a última linha é um JSON
  rodar.py render --saida v.mp4 --voz voz.mp3         o vídeo com a voz e os efeitos
Erro de cena sai como "ERRO: ..." e código 2."""
import os, sys, json, math, subprocess, argparse, traceback, wave, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
SR = 44100


def _erro(e):
    import palco, atlas
    if isinstance(e, (palco.ErroDeCena, atlas.ErroDeMapa)): print(f"ERRO: {e}")
    else:
        # erro de Python na cena: a linha da cena.py é o que interessa a quem vai corrigir
        tb = traceback.extract_tb(e.__traceback__); na_cena = [t for t in tb if os.path.basename(t.filename) == "cena.py"]
        onde = f" (cena.py, linha {na_cena[-1].lineno}: {na_cena[-1].line})" if na_cena else f" ({os.path.basename(tb[-1].filename)}, linha {tb[-1].lineno})" if tb else ""
        print(f"ERRO: {type(e).__name__}: {e}{onde}")
    sys.exit(2)


def _lista(txt):
    return [int(x) for x in str(txt).split(",") if x.strip() != ""]


# ---------------------------------------------------------------- fotos
def fotos(quadros, saida, largura=None):
    import cv2, palco
    palco.montar(); os.makedirs(saida, exist_ok=True); feitos = []
    for f in quadros:
        f = max(0, min(palco.DUR - 1, f))
        im = cv2.cvtColor(palco.quadro(f), cv2.COLOR_RGB2BGR)
        if largura and largura < im.shape[1]: im = cv2.resize(im, (largura, round(im.shape[0] * largura / im.shape[1])), interpolation=cv2.INTER_AREA)
        arq = os.path.join(saida, f"q{f:05d}.png"); cv2.imwrite(arq, im); feitos.append(arq)
    print(json.dumps({"fotos": feitos, "quadros": palco.DUR}))


def folha(quadros, saida, colunas=None, largura=None):
    import cv2, numpy as np, palco
    palco.montar()
    deitado = palco.W >= palco.H
    colunas = colunas or (3 if deitado else 6); largura = largura or (640 if deitado else 320)
    altura = round(largura * palco.H / palco.W); pecas = []
    for f in quadros:
        f = max(0, min(palco.DUR - 1, f))
        im = cv2.resize(cv2.cvtColor(palco.quadro(f), cv2.COLOR_RGB2BGR), (largura, altura), interpolation=cv2.INTER_AREA)
        rot = f"{f}  {f / palco.FPS:.1f}s"
        cv2.putText(im, rot, (8, altura - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 5); cv2.putText(im, rot, (8, altura - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
        pecas.append(im)
    while len(pecas) % colunas: pecas.append(np.full_like(pecas[0], 255))
    linhas = [np.hstack(pecas[i:i + colunas]) for i in range(0, len(pecas), colunas)]
    os.makedirs(os.path.dirname(os.path.abspath(saida)), exist_ok=True)
    cv2.imwrite(saida, np.vstack(linhas), [cv2.IMWRITE_JPEG_QUALITY, 88])
    print(json.dumps({"folha": saida, "quadros": palco.DUR}))


def palavras():
    import palco
    for b, bt in enumerate(palco.BATIDAS):
        print(f"batida {b} (começa no quadro {palco.INICIO[b]}): {bt['texto']}")
        print("   " + "  ".join(f"{p['f'] + palco.VOZ_EM}:{p['p']}" for p in bt["palavras"]))
    print(f"fim: quadro {palco.DUR} ({palco.DUR / palco.FPS:.1f} s)")


# ---------------------------------------------------------------- conferência
def _caixa(el, c, palco):
    """A caixa (x0, y0, x1, y1) em px de tela do que o elemento mostra, ou None quando não se aplica."""
    k = el["tipo"]
    if k in ("tinta", "movel"): return None
    x, y = palco.ancora(el, c)
    if k == "titulo":
        w = palco.text_w(el["texto"], el.get("fonte", "serif"), el["tam"], el.get("esp", 0)); x0 = x - w / 2 if el.get("alinha") == "mt" else x
        return (x0, y, x0 + w, y + el["tam"] * 1.1)
    if k == "nota":
        ls = el["texto"].split("\n"); w = max(palco.text_w(l, "marker", el["tam"]) for l in ls)
        return (x, y, x + w, y + len(ls) * el["tam"] * 1.05)
    if k == "resgate":
        sem = el.get("semente", 3)   # a largura de verdade: cada letra recortada tem o seu tamanho
        w = sum(el["tam"] * 0.35 if ch == " " else palco.ransom_char(ch, el["tam"], i, sem)[0].shape[1] - 40 for i, ch in enumerate(el["texto"])) + 4 * (len(el["texto"]) - 1)
        return (x - w / 2, y - el["tam"] * 0.65, x + w / 2, y + el["tam"] * 0.65)
    im = palco.imagem_de(el); h, w = im.shape[:2]; s = el.get("escala", 1.0)
    return (x - w * s / 2, y - h * s / 2, x + w * s / 2, y + h * s / 2)


def conferir():
    import numpy as np, palco, atlas
    palco.montar()
    W, H, FPS, DUR = palco.W, palco.H, palco.FPS, palco.DUR
    seg = lambda f: f"{f / FPS:.1f} s"
    problemas, avisos = [], []
    # 1. o mapa não pode acabar dentro do quadro
    fora = []
    for f in range(0, DUR, 4):
        cx, cy, z = palco.cam(f); mw, mh = W / 2 / z, H / 2 / z
        lados = [n for n, ruim in (("esquerda", cx - mw < 0), ("direita", cx + mw > atlas.MW), ("cima", cy - mh < 0), ("baixo", cy + mh > atlas.MH)) if ruim]
        if lados: fora.append((f, lados))
    if fora:
        lados = sorted({l for _, ls in fora for l in ls})
        problemas.append(f"o mapa acaba dentro do quadro ({', '.join(lados)}) entre {seg(fora[0][0])} e {seg(fora[-1][0])}: aumente a janela do MAPA (pelo menos 25 graus além de qualquer enquadramento) ou aproxime a câmera")
    # 2. cada elemento desenha sem erro e aparece dentro do quadro
    tela = np.zeros((H, W, 3), np.float32); ultima = palco.INICIO[-1]
    for i, el in enumerate(palco.ELS):
        em, ate = el["em"], el.get("ate", DUR); nome = f"{el['tipo']} {str(el.get('texto') or el.get('nome') or el.get('titulo') or '')[:30]!r} (quadro {em}, {seg(em)})"
        if em >= DUR: problemas.append(f"{nome}: entra depois do fim do vídeo (quadro {DUR})"); continue
        try:
            for f in {min(em + 2, ate - 1), min(max(em, (em + min(ate, DUR)) // 2), ate - 1)}: palco.desenhar(el, tela, (f // 2) * 2, palco.cam(f))
        except Exception as e:
            problemas.append(f"{nome}: erro ao desenhar: {type(e).__name__}: {e}"); continue
        if "ate" not in el and em < ultima: problemas.append(f"{nome}: não tem `ate` e fica na tela até o fim do vídeo; dê um `ate` (só os elementos da última batida ficam)")
        texto = el["tipo"] in ("titulo", "nota", "resgate", "etiqueta")
        # um texto tem de ficar inteiro no quadro quando aparece e 1,5 s depois (o tempo de ler), mesmo com a câmera andando
        for f in sorted({min(em + 12, ate - 1, DUR - 1), min(em + 45, ate - 1, DUR - 1)} if texto else {min(em + 12, ate - 1, DUR - 1)}):
            cx = _caixa(el, palco.cam(f), palco)
            if not cx: break
            x0, y0, x1, y1 = cx; w, h = max(1, x1 - x0), max(1, y1 - y0)
            visto = max(0, min(x1, W) - max(x0, 0)) * max(0, min(y1, H) - max(y0, 0)) / (w * h)
            limite = 0.9 if texto else 0.5
            if visto < limite:
                problemas.append(f"{nome}: {'fora do quadro' if visto < 0.05 else f'só {round(visto * 100)}% dentro do quadro'} no quadro {f} (caixa x {round(x0)} a {round(x1)}, y {round(y0)} a {round(y1)}; o quadro é {W} × {H})"); break
    # 3. nenhum trecho parado: a cada 2,5 s algo novo aparece ou a câmera anda
    vivo = np.zeros(DUR + 1, bool)
    def marca(a, b): vivo[max(0, int(a)):max(0, min(DUR, int(b))) + 1] = True
    for el in palco.ELS:
        em, k = el["em"], el["tipo"]
        if k == "titulo": marca(em, em + len(el["texto"]) / el.get("cps", 1.0))
        elif k == "nota": marca(em, em + len(el["texto"]) / 1.3)
        elif k == "resgate": marca(em, em + len(el["texto"]) * el.get("cada", 3))
        elif k == "tinta": marca(em, em + el.get("dur", 12))
        elif k == "movel": marca(em, el["fim"])
        else: marca(em, em + 4)
    for p in palco.PINTURAS: marca(p["em"], p["em"] + p.get("dur", 16))
    for (f0, a), (f1, b) in zip(palco.CHAVES, palco.CHAVES[1:]):
        if a != b: marca(f0, f1)
    limite, ini = int(2.5 * FPS), None
    for f in range(DUR - int(palco.RESPIRO * FPS)):
        if not vivo[f]: ini = f if ini is None else ini
        else:
            if ini is not None and f - ini >= limite: problemas.append(f"nada novo acontece entre {seg(ini)} e {seg(f)}: ponha um elemento numa palavra desse trecho ou mova a câmera")
            ini = None
    # 4. quadros de amostra: desenham e não saem vazios
    for f in [int(DUR * k / 6) for k in range(1, 6)]:
        try: q = palco.quadro(f)
        except Exception as e: problemas.append(f"erro ao desenhar o quadro {f}: {type(e).__name__}: {e}"); break
        if q.std() < 9: problemas.append(f"o quadro {f} ({seg(f)}) saiu quase vazio")
    # a tabela das batidas: o que cai em qual palavra
    batidas = []
    for b, bt in enumerate(palco.BATIDAS):
        a, z_ = palco.INICIO[b], palco.INICIO[b + 1] if b + 1 < len(palco.INICIO) else DUR
        cx, cy, z = palco.cam((a + z_) // 2)
        itens = []
        for el in palco.ELS:
            if not (a <= el["em"] < z_): continue
            p = min(bt["palavras"], key=lambda p: abs(p["f"] + palco.VOZ_EM - el["em"]))
            itens.append({"tipo": el["tipo"], "o_que": str(el.get("texto") or el.get("nome") or el.get("titulo") or ("seta" if el.get("seta") else "círculo" if "circulo" in el else "xis" if "xis" in el else "traço")).replace("\n", " ")[:60], "palavra": p["p"]})
        for p in palco.PINTURAS:
            if a <= p["em"] < z_: itens.append({"tipo": "pintura", "o_que": p["regiao"], "palavra": min(bt["palavras"], key=lambda q: abs(q["f"] + palco.VOZ_EM - p["em"]))["p"]})
        if not itens: avisos.append(f"a batida {b} (\"{bt['texto'][:50]}\") não tem nenhum elemento")
        batidas.append({"n": b, "texto": bt["texto"], "inicio": round(a / FPS, 2), "camera": {"lon": round(cx / (atlas.COS * atlas.K) + atlas.L0, 1), "lat": round(atlas.A1 - cy / atlas.K, 1), "zoom": round(z, 2), "graus": round(W / z / (atlas.COS * atlas.K), 1)}, "itens": itens})
    print(json.dumps({"problemas": problemas, "avisos": avisos, "quadros": DUR, "duracao": round(DUR / FPS, 2), "largura": W, "altura": H, "elementos": len(palco.ELS), "sons": len(palco.SONS), "batidas": batidas}, ensure_ascii=False))


# ---------------------------------------------------------------- render
def _operario(i, a, b, pasta, contador, crf):
    import palco
    palco.montar()
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{palco.W}x{palco.H}", "-r", str(palco.FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "medium", "-crf", str(crf), "-pix_fmt", "yuv420p", os.path.join(pasta, f"seg{i}.mp4")], stdin=subprocess.PIPE)
    for f in range(a, b):
        p.stdin.write(palco.quadro(f).tobytes())
        with contador.get_lock(): contador.value += 1
    p.stdin.close()
    if p.wait() != 0: sys.exit(3)


def _pb(x, k):
    import numpy as np
    c = np.cumsum(np.concatenate([[0], x])); return (c[k:] - c[:-k]) / k


def _efeitos():
    """Os cinco efeitos, sintetizados (sem arquivo de som): tapa de papel, marcador, datilografia, rabisco e deslize."""
    import numpy as np
    env = lambda n, a, d: np.minimum(1, (np.arange(n) / SR) / max(a, 1e-4)) * np.exp(-(np.arange(n) / SR) / d)
    r = np.random.default_rng(1); S = {}
    n = int(0.12 * SR); ruido = r.normal(0, 1, n + 40)
    S["slap"] = 0.6 * _pb(ruido, 12)[:n] * env(n, 0.001, 0.025) * 3 + 0.5 * np.sin(2 * np.pi * 95 * np.arange(n) / SR) * env(n, 0.002, 0.03)
    n = int(0.42 * SR); nz = r.normal(0, 1, n + 200)
    am = 0.6 + 0.4 * np.sin(2 * np.pi * 9 * np.arange(n) / SR + r.uniform(0, 6))
    S["marker"] = (_pb(nz, 3)[:n] - _pb(nz, 30)[:n]) * am * np.minimum(1, np.arange(n) / (0.02 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.12 * SR)) * 0.9
    n = int(0.5 * SR); t = np.zeros(n)
    for k in range(7):
        s0 = int((k * 0.065 + r.uniform(0, 0.015)) * SR); m = int(0.012 * SR)
        t[s0:s0 + m] += r.normal(0, 1, m) * env(m, 0.0005, 0.003) * 1.2
    S["type"] = _pb(np.concatenate([t, np.zeros(4)]), 2)[:n]
    n = int(0.55 * SR); nz = r.normal(0, 1, n + 60)
    S["scribble"] = (_pb(nz, 6)[:n] - _pb(nz, 50)[:n]) * (0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 11 * np.arange(n) / SR))) * np.hanning(n) * 1.4
    n = int(0.4 * SR); nz = r.normal(0, 1, n + 80)
    S["slide"] = _pb(nz, 40)[:n] * np.hanning(n) * 4
    for k in S: S[k] = S[k] / (np.abs(S[k]).max() + 1e-9)
    return S


def mixar(voz, sons, quadros, fps, voz_em, saida):
    """A voz mais os efeitos (cerca de um terço do pico da voz) num WAV mono."""
    import numpy as np
    bruto = subprocess.run(["ffmpeg", "-v", "error", "-i", voz, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True)
    if bruto.returncode != 0 or not bruto.stdout: raise RuntimeError(f"não consegui ler a narração ({voz}): {bruto.stderr.decode()[-200:]}")
    vo = np.frombuffer(bruto.stdout, np.float32)
    N = int(quadros / fps * SR) + SR; bus = np.zeros(N, np.float32)
    ini = int(voz_em / fps * SR); cabe = min(len(vo), N - ini); bus[ini:ini + cabe] += vo[:cabe]
    pico = float(np.abs(vo).max()) or 0.5
    S = _efeitos(); ultimo = {}
    for nome, f, vol in sorted(sons, key=lambda e: e[1]):
        if f - ultimo.get(nome, -99) < 3: continue     # batidas quase juntas viram uma
        ultimo[nome] = f
        s0 = int(f / fps * SR)
        if s0 >= N: continue
        clip = (S[nome] * vol * pico * 0.32)[:N - s0]; bus[s0:s0 + len(clip)] += clip
    bus = bus[:int(quadros / fps * SR)]
    bus /= max(1.0, np.abs(bus).max() / 0.97)
    with wave.open(saida, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((bus * 32767).astype(np.int16).tobytes())


def render(saida, voz, processos=None, crf=24):
    import multiprocessing as mp, palco
    palco.montar()   # o mapa é desenhado (e guardado) aqui, uma vez, antes dos operários
    D = palco.DUR; pasta = os.path.join(os.path.dirname(os.path.abspath(saida)), "render-tmp"); os.makedirs(pasta, exist_ok=True)
    n = max(1, min(processos or max(1, (os.cpu_count() or 4) // 2), 6, D // 60 or 1))
    cortes = [((D * i // n) // 2) * 2 for i in range(n)] + [D]     # corte em quadro par: a animação anda de dois em dois
    contador = mp.Value("i", 0)
    ps = [mp.Process(target=_operario, args=(i, cortes[i], cortes[i + 1], pasta, contador, crf)) for i in range(n)]
    for p in ps: p.start()
    print(f"render: {D} quadros em {n} processos", flush=True)
    while any(p.is_alive() for p in ps):
        time.sleep(1.0); print(f"quadros {contador.value}/{D}", flush=True)
    for p in ps: p.join()
    if any(p.exitcode != 0 for p in ps): print("ERRO: um dos processos do render parou no meio"); sys.exit(3)
    print(f"quadros {D}/{D}", flush=True)
    lista = os.path.join(pasta, "lista.txt"); open(lista, "w").write("".join(f"file 'seg{i}.mp4'\n" for i in range(n)))
    mudo = os.path.join(pasta, "mudo.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lista, "-c", "copy", mudo], check=True)
    mix = os.path.join(pasta, "mix.wav"); mixar(voz, palco.SONS, D, palco.FPS, palco.VOZ_EM, mix)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mudo, "-i", mix, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", saida], check=True)
    import shutil; shutil.rmtree(pasta, ignore_errors=True)
    print(json.dumps({"video": saida, "quadros": D, "sons": len(palco.SONS)}))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("modo", choices=["palavras", "foto", "folha", "conferir", "render"])
    ap.add_argument("--quadros", default=""); ap.add_argument("--saida", default=""); ap.add_argument("--voz", default="")
    ap.add_argument("--largura", type=int, default=0); ap.add_argument("--colunas", type=int, default=0); ap.add_argument("--processos", type=int, default=0); ap.add_argument("--crf", type=int, default=24)
    a = ap.parse_args()
    try:
        if a.modo == "palavras": palavras()
        elif a.modo == "foto": fotos(_lista(a.quadros), a.saida, a.largura or None)
        elif a.modo == "folha": folha(_lista(a.quadros), a.saida, a.colunas or None, a.largura or None)
        elif a.modo == "conferir": conferir()
        else: render(a.saida, a.voz, a.processos or None, a.crf)
    except SystemExit: raise
    except BaseException as e: _erro(e)
