# planos: os planos da cena. Cada plano é um trecho de tempo com a sua câmera; o corte é a troca de plano.
# A cena declara os planos em ordem, cobrindo do segundo 0 ao fim, sem buraco e sem sobra.
import math
from mathutils import Vector
import bpy
import mbv
from pecas import suave

PLANOS = []


def zerar():
    PLANOS.clear()


def plano(de, ate, pos, alvo, lente=40.0, ate_pos=None, ate_alvo=None, abertura=None, tremor=None, acima=0.0):
    """Um plano de `de` a `ate` segundos. A câmera fica em pos olhando para alvo; com ate_pos/ate_alvo ela viaja
    até lá durante o plano (sempre devagar: 5 a 15% da distância basta). alvo pode ser um ponto (x, y, z) ou um
    boneco (a câmera acompanha a cabeça dele; `acima` sobe ou desce a mira). abertura (ex.: 2.8) desfoca o fundo.
    tremor=(t0, t1, forca) sacode a câmera (pancada, susto): forca de 0.01 a 0.05."""
    if not ate > de:
        raise ValueError(f'plano com fim antes do começo: de {de} a {ate}')
    cam, mira = mbv.camera(pos, (0, 0, 1), lente, None, abertura)
    p = {'de': float(de), 'ate': float(ate), 'cam': cam, 'mira': mira, 'pos': Vector(pos), 'ate_pos': Vector(ate_pos) if ate_pos is not None else None,
         'alvo': alvo, 'ate_alvo': ate_alvo, 'tremor': tremor, 'acima': acima}
    PLANOS.append(p)
    return p


def _ponto(a, t, acima):
    if hasattr(a, 'cabeca_em'):
        return a.cabeca_em(t) + Vector((0, 0, acima))
    return Vector(a) + Vector((0, 0, acima))


def do_instante(t):
    """O plano que vale no instante t (o último, se t passou de todos)."""
    for p in PLANOS:
        if p['de'] <= t < p['ate']:
            return p
    return PLANOS[-1] if PLANOS and t >= PLANOS[-1]['ate'] else (PLANOS[0] if PLANOS else None)


def aplicar(cena, t):
    """Põe a câmera do plano do instante t no lugar. O palco chama em cada quadro."""
    p = do_instante(t)
    if p is None:
        return None
    k = suave((t - p['de']) / (p['ate'] - p['de']))
    pos = p['pos'].lerp(p['ate_pos'], k) if p['ate_pos'] is not None else p['pos'].copy()
    alvo = _ponto(p['alvo'], t, p['acima'])
    if p['ate_alvo'] is not None:
        alvo = alvo.lerp(_ponto(p['ate_alvo'], t, p['acima']), k)
    if p['tremor']:
        t0, t1, f = p['tremor']
        if t0 <= t <= t1:
            cai = 1 - (t - t0) / max(1e-6, t1 - t0)
            alvo += Vector((math.sin(t * 131.0), 0, math.sin(t * 173.0 + 1.0))) * f * cai
            pos += Vector((math.sin(t * 113.0 + 2.0), 0, math.sin(t * 157.0))) * f * 0.5 * cai
    p['cam'].location = pos
    p['mira'].location = alvo
    cena.camera = p['cam']
    return p


def problemas(duracao):
    """O que está errado na lista de planos (vazia = nada)."""
    if not PLANOS:
        return ['a cena não tem nenhum plano: declare os planos com planos.plano(...)']
    ps, erros = sorted(PLANOS, key=lambda p: p['de']), []
    if ps[0]['de'] > 0.05:
        erros.append(f'o primeiro plano começa em {ps[0]["de"]} s: tem de começar em 0')
    for a, b in zip(ps, ps[1:]):
        if abs(a['ate'] - b['de']) > 0.05:
            erros.append(f'entre os planos há {"buraco" if b["de"] > a["ate"] else "sobreposição"} de {a["ate"]} s a {b["de"]} s')
    if abs(ps[-1]['ate'] - duracao) > 0.05:
        erros.append(f'o último plano termina em {ps[-1]["ate"]} s e a cena dura {duracao} s')
    for i, p in enumerate(ps):
        if p['ate'] - p['de'] < 0.8:
            erros.append(f'o plano {i + 1} dura {p["ate"] - p["de"]:.1f} s: menos de 0,8 s não dá para ler')
    return erros
