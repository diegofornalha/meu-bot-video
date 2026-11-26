"""qa.py — verificação de movimento com metas por estilo.

Roda o qa_motion.py do kit ricksclips-style e reavalia cada linha com as metas do estilo (campo "qa" do estilo.json).
Por quê: o kit usa a mesma meta para tudo, e estilos escuros e lisos (pouca "área em movimento" medida) ou que usam
corte seco de propósito reprovam sem estarem errados (visto nas v13, v14 e v15).

  python -I pagina/qa.py <video.mp4> --kit <ricksclips-style> [--estilo estilos/motores/<slug>/estilo.json]

estilo.json → "qa": {"avg moving area %": 18, "hard cuts": 6}   (nome exato da métrica do kit → nova meta, mesmo sentido >= / <=)
Saída: as linhas no formato do kit (com "*" onde a meta veio do estilo) e "RESULT: PASS" ou "RESULT: N FAIL(S)".
"""
import argparse, json, os, re, subprocess, sys

LINHA = re.compile(r'^(PASS|FAIL|LOW|ok)\s+(.+?)\s{2,}(-?[\d.]+)\s+\((target|advisory)\s+(>=|<=)\s+(-?[\d.]+)\)')

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('--kit', required=True); ap.add_argument('--estilo')
    a = ap.parse_args()
    metas = {}
    if a.estilo and os.path.exists(a.estilo):
        try: metas = json.load(open(a.estilo, encoding='utf-8')).get('qa') or {}
        except Exception as e: print(f'aviso: não li as metas de {a.estilo}: {e}')
    r = subprocess.run([sys.executable, '-I', os.path.join(a.kit, 'tools', 'study', 'qa_motion.py'), a.video], capture_output=True, text=True)
    falhas = 0; viu = False
    for l in (r.stdout + r.stderr).splitlines():
        m = LINHA.match(l.strip())
        if not m:
            if l.startswith('RESULT'): continue
            print(l); continue
        viu = True
        _, nome, valor, tipo, op, alvo = m.groups(); valor = float(valor); alvo = float(alvo); marca = ' '
        if nome in metas: alvo = float(metas[nome]); marca = '*'
        bom = valor >= alvo if op == '>=' else valor <= alvo
        if tipo == 'target':
            st = 'PASS' if bom else 'FAIL'; falhas += 0 if bom else 1
        else: st = 'ok' if bom else 'LOW'
        print(f'{st:5s} {nome:30s} {valor:8.2f}  {marca}({tipo} {op} {alvo:g})')
    if not viu: print('RESULT: ERRO (o qa_motion não mediu nada)'); sys.exit(1)
    print('RESULT: PASS' if falhas == 0 else f'RESULT: {falhas} FAIL(S)')

if __name__ == '__main__':
    main()
