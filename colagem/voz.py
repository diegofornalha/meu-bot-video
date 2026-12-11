"""A narração da colagem e o tempo de cada palavra. Roda no Python da voz local (o do lemo: Kokoro e faster-whisper).
  voz.py narrar roteiro.json saida.mp3 --tts <core/tts/tts.py> [--voz pm_santa] [--vel 0.92]
      narra as batidas com respiros; grava também saida.mp3.trechos.json (onde cada trecho começa e acaba)
  voz.py ouvir audio.mp3 saida.json
      transcreve um áudio enviado: {"texto", "palavras": [{"p", "t", "fim"}], "duracao"}
  voz.py alinhar audio.mp3 roteiro.json timing.json [--tempos palavras.json] [--trechos trechos.json]
      o tempo de cada palavra do roteiro; o timing.json é o que a cena lê
roteiro.json = {"batidas": ["uma frase por batida", ...]}. --tempos aceita o resultado de `ouvir` ou o formato
{"timestamps": [{"word", "start", "end"}]}: com ele o áudio não é ouvido de novo."""
import sys, os, re, json, difflib, subprocess, tempfile, unicodedata, shutil

P_FRASE, P_VIRGULA, P_RETICENCIAS = 0.55, 0.26, 0.45   # respiros (s): fim de frase, vírgula/travessão, reticências


def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))


def duracao(arq):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", arq], capture_output=True, text=True).stdout or 0)


def trechos_de(frase):
    """Uma batida → os trechos narrados em separado (cada um ganha o seu respiro)."""
    ps = [f.strip() for f in re.split(r'(?<=[.!?…,;:—])["”]?\s+', frase.strip()) if f.strip()]
    out = []
    for f in ps:   # só o trecho de 1 palavra se junta ao seguinte: com 2 ou 3 ele perderia o respiro
        if out and len(out[-1].split()) <= 1 and not out[-1].endswith((".", "!", "?")): out[-1] += " " + f
        else: out.append(f)
    return out


def narrar(roteiro, saida, tts, voz, vel):
    batidas = json.load(open(roteiro, encoding="utf-8"))["batidas"]
    tmp = tempfile.mkdtemp(prefix="colagem_voz_")
    try:
        linhas, dono = [], []
        for b, frase in enumerate(batidas):
            for t in trechos_de(frase): linhas.append({"id": f"{len(linhas):03d}", "text": t, "voice": voz, "speed": vel, "lang": "pt-br"}); dono.append(b)
        json.dump(linhas, open(os.path.join(tmp, "linhas.json"), "w", encoding="utf-8"), ensure_ascii=False)
        r = subprocess.run([sys.executable, tts, os.path.join(tmp, "linhas.json"), tmp], cwd=os.path.dirname(os.path.dirname(os.path.dirname(tts))), capture_output=True, text=True)
        if r.returncode != 0: sys.exit(f"ERRO: a voz local falhou: {(r.stderr or r.stdout)[-400:]}")
        durs = json.load(open(os.path.join(tmp, "dur.json")))
        pausas = {}
        for nome, d in (("f", P_FRASE), ("v", P_VIRGULA), ("r", P_RETICENCIAS)):
            pausas[nome] = (os.path.join(tmp, f"pausa_{nome}.wav"), d)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", str(d), pausas[nome][0]], check=True)
        t, trechos = 0.0, []
        with open(os.path.join(tmp, "lista.txt"), "w") as fh:
            for i, L in enumerate(linhas):
                fh.write(f"file '{os.path.join(tmp, L['id'] + '.wav')}'\n")
                trechos.append({"batida": dono[i], "texto": L["text"], "ini": round(t, 3), "fim": round(t + durs[L["id"]], 3)}); t += durs[L["id"]]
                if i == len(linhas) - 1: break
                fim = L["text"].rstrip('"”')
                arq, d = pausas["r" if fim.endswith("…") else "v" if fim.endswith((",", ";", ":", "—")) else "f"]
                fh.write(f"file '{arq}'\n"); t += d
        # volume igualado em dois passos lineares não muda a duração: os tempos dos trechos continuam valendo
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", os.path.join(tmp, "lista.txt"),
                        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "44100", "-ac", "1", "-b:a", "160k", saida], check=True)
        json.dump({"voz": voz, "velocidade": vel, "trechos": trechos, "duracao": round(duracao(saida), 3)}, open(saida + ".trechos.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(json.dumps({"audio": saida, "trechos": len(trechos), "duracao": round(duracao(saida), 2)}))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def ouvir_palavras(audio, dica=""):
    from faster_whisper import WhisperModel
    modelo = WhisperModel("small", device="cpu", compute_type="int8")
    segs, _ = modelo.transcribe(audio, language="pt", word_timestamps=True, vad_filter=False, beam_size=5, initial_prompt=dica[:200] or None)
    return [(w.word.strip(), float(w.start), float(w.end)) for s in segs for w in s.words if w.word.strip()]


def ler_tempos(arq):
    d = json.load(open(arq, encoding="utf-8"))
    if isinstance(d, dict) and "timestamps" in d: return [(str(w["word"]), float(w["start"]), float(w["end"])) for w in d["timestamps"]]
    if isinstance(d, dict) and "palavras" in d: return [(str(w["p"]), float(w["t"]), float(w["fim"])) for w in d["palavras"]]
    sys.exit('ERRO: o arquivo de tempos não está num formato conhecido ({"timestamps": [{"word", "start", "end"}]})')


def ouvir(audio, saida):
    ps = ouvir_palavras(audio)
    json.dump({"texto": " ".join(p for p, _, _ in ps), "palavras": [{"p": p, "t": round(a, 3), "fim": round(b, 3)} for p, a, b in ps], "duracao": round(duracao(audio), 3)},
              open(saida, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps({"palavras": len(ps)}))


def reparte(tempos, palavras, i, j, ini, fim):
    """Dá às palavras i..j-1 o intervalo ini..fim, repartido pelo tamanho de cada uma."""
    tot = sum(len(palavras[k]) + 1 for k in range(i, j)); acc = 0
    for k in range(i, j):
        a = ini + (fim - ini) * acc / tot; acc += len(palavras[k]) + 1
        tempos[k] = (a, ini + (fim - ini) * acc / tot)


def alinhar(audio, roteiro, saida, tempos_de=None, trechos_de_arq=None):
    batidas = [b.strip() for b in json.load(open(roteiro, encoding="utf-8"))["batidas"] if b.strip()]
    palavras, dono = [], []
    for b, frase in enumerate(batidas):
        for p in frase.split():
            if norm(p): palavras.append(p); dono.append(b)
    for b in range(len(batidas)):
        if b not in dono: sys.exit(f"ERRO: a batida {b} não tem nenhuma palavra")
    ouvidas = ler_tempos(tempos_de) if tempos_de else ouvir_palavras(audio, " ".join(batidas))
    ouvidas = [o for o in ouvidas if norm(o[0])]
    total = duracao(audio) or (ouvidas[-1][2] if ouvidas else 0)
    a, b = [norm(p) for p in palavras], [norm(o[0]) for o in ouvidas]
    tempos, casadas = [None] * len(palavras), 0
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1): tempos[i1 + k] = ouvidas[j1 + k][1:]; casadas += 1
        elif tag == "replace":   # o mesmo trecho dito (ou entendido) de outro jeito: reparte o intervalo ouvido
            reparte(tempos, palavras, i1, i2, ouvidas[j1][1], ouvidas[j2 - 1][2])
    i = 0
    while i < len(tempos):       # palavra que ninguém ouviu: fica entre as vizinhas
        if tempos[i] is None:
            j = i
            while j < len(tempos) and tempos[j] is None: j += 1
            ini = tempos[i - 1][1] if i > 0 else 0.0
            reparte(tempos, palavras, i, j, ini, tempos[j][0] if j < len(tempos) else max(total, ini + 0.3 * (j - i)))
            i = j
        else: i += 1
    # narração feita aqui: cada trecho tem começo e fim exatos, e as palavras dele não saem desse intervalo
    if trechos_de_arq and os.path.exists(trechos_de_arq):
        k = 0
        for t in json.load(open(trechos_de_arq, encoding="utf-8"))["trechos"]:
            n = len([p for p in t["texto"].split() if norm(p)])
            if k + n > len(palavras): break
            fora = any(tempos[q][0] < t["ini"] - 0.12 or tempos[q][1] > t["fim"] + 0.2 or tempos[q][1] <= tempos[q][0] for q in range(k, k + n))
            if fora: reparte(tempos, palavras, k, k + n, t["ini"], t["fim"])
            k += n
    ant = 0.0
    for k in range(len(tempos)):   # nunca volta no tempo
        ini = max(ant, tempos[k][0]); tempos[k] = (ini, max(ini + 0.02, tempos[k][1])); ant = ini
    out = [{"texto": frase, "palavras": []} for frase in batidas]
    for p, d, (ini, fim) in zip(palavras, dono, tempos): out[d]["palavras"].append({"p": p, "t": round(ini, 3), "fim": round(fim, 3)})
    pct = round(100 * casadas / max(1, len(palavras)))
    json.dump({"duracao": round(max(total, tempos[-1][1]), 3), "casadas": pct, "batidas": out}, open(saida, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps({"palavras": len(palavras), "casadas": pct, "duracao": round(total, 2)}))


if __name__ == "__main__":
    a = sys.argv[1:]
    def opcao(nome, padrao=None):
        if nome in a: i = a.index(nome); v = a[i + 1]; del a[i:i + 2]; return v
        return padrao
    tts, voz, vel, tempos, trechos = opcao("--tts"), opcao("--voz", "pm_santa"), float(opcao("--vel", "0.92")), opcao("--tempos"), opcao("--trechos")
    if len(a) == 3 and a[0] == "narrar" and tts: narrar(a[1], a[2], tts, voz, vel)
    elif len(a) == 3 and a[0] == "ouvir": ouvir(a[1], a[2])
    elif len(a) == 4 and a[0] == "alinhar": alinhar(a[1], a[2], a[3], tempos, trechos)
    else: print(__doc__); sys.exit(2)
