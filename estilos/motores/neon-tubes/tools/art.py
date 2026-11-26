"""Elenco do motor Neon Tubes (meu-bot): o dono (perfil, um tubo por pose), a cliente (mesmo rig, cabelo comprido)
e o agente do meu-bot (de frente, um robozinho com antena) -> ../art.json
Rodar:  ~/Desktop/meu-bot-video/.venv/bin/python tools/art.py [folha.png]
Cada pose é uma silhueta (união suave de formas de distância assinada), contornada e aberta num ponto para os eletrodos:
um tubo de vidro dobrado por pose, como num letreiro animado de verdade. Unidades: metros, chão em y = 0.
Técnica adaptada de lemo-opuscar/styles/neon-tubes/demo/tools (MIT, LemoLab); os personagens e as poses são deste motor.
"""
import json, math, os, sys
import numpy as np
import cv2
from sdf import sd_circle, sd_ellipse, sd_capsule, smin, smooth, resample, rdp, r2

HERE = os.path.dirname(os.path.abspath(__file__))
STEP = 0.0035

def sd_rbox(X, Y, c, hw, hh, r):
    qx = np.abs(X - c[0]) - hw + r; qy = np.abs(Y - c[1]) - hh + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r

def outline(prims, box, cut, k=0.018, gap=0.03, eps=0.0012):
    xs = np.arange(box[0], box[2], STEP); ys = np.arange(box[1], box[3], STEP)
    X, Y = np.meshgrid(xs, ys)
    F = None
    for p in prims:
        d = p(X, Y); F = d if F is None else smin(F, d, k)
    img = (F < 0).astype(np.uint8) * 255
    cs, _ = cv2.findContours(img, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=len)[:, 0, :].astype(float)
    L = np.c_[box[0] + c[:, 0] * STEP, box[1] + c[:, 1] * STEP]
    L = smooth(resample(np.vstack([L, L[:1]]), 0.006)[:-1], 6, closed=True)
    i = int(np.argmin(np.hypot(L[:, 0] - cut[0], L[:, 1] - cut[1])))
    R = np.vstack([L[i:], L[:i]])
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(R, axis=0).T))]
    R = R[(d > gap / 2) & (d < d[-1] - gap / 2)]
    return r2(rdp(R, eps))

def rot(p, a, o=(0, 0)):
    c, s = math.cos(a), math.sin(a); x, y = p[0] - o[0], p[1] - o[1]
    return (o[0] + x * c - y * s, o[1] + x * s + y * c)

# ------------------------------------------------------------------ o dono / a cliente (de perfil, olhando para a direita)
def person(P, hair='short'):
    hip, chest, head = P['hip'], P['chest'], P['head']; ha = P.get('headA', 0.0)
    prims = [
        lambda X, Y: sd_ellipse(X, Y, hip, 0.115, 0.085, math.atan2(chest[1] - hip[1], chest[0] - hip[0]) - math.pi / 2),
        lambda X, Y: sd_capsule(X, Y, hip, chest, 0.1, 0.118),
        lambda X, Y: sd_capsule(X, Y, chest, (chest[0] + (head[0] - chest[0]) * 0.55, chest[1] + (head[1] - chest[1]) * 0.55), 0.06, 0.045),
        lambda X, Y: sd_circle(X, Y, head, 0.1),
    ]
    nose = rot((0.1, -0.012), ha); nose = (head[0] + nose[0], head[1] + nose[1])
    prims.append(lambda X, Y, n=nose: sd_circle(X, Y, n, 0.022))
    if hair == 'long':
        h0 = rot((-0.07, 0.02), ha); h1 = rot((-0.1, -0.16), ha)
        prims.append(lambda X, Y, a=(head[0] + h0[0], head[1] + h0[1]), b=(head[0] + h1[0], head[1] + h1[1]): sd_capsule(X, Y, a, b, 0.065, 0.045))
        top = rot((-0.01, 0.05), ha); prims.append(lambda X, Y, c=(head[0] + top[0], head[1] + top[1]): sd_circle(X, Y, c, 0.1))
    else:
        top = rot((-0.025, 0.03), ha); prims.append(lambda X, Y, c=(head[0] + top[0], head[1] + top[1]): sd_circle(X, Y, c, 0.098))
    for (a, b, c, *toe) in P.get('legs', []):
        prims.append(lambda X, Y, a=a, b=b: sd_capsule(X, Y, a, b, 0.06, 0.048))
        prims.append(lambda X, Y, b=b, c=c: sd_capsule(X, Y, b, c, 0.048, 0.038))
        tp = toe[0] if toe else (c[0] + 0.11, c[1] - 0.005)
        prims.append(lambda X, Y, c=c, tp=tp: sd_capsule(X, Y, c, tp, 0.034, 0.028))
    for (a, b, c) in P.get('arms', []):
        prims.append(lambda X, Y, a=a, b=b: sd_capsule(X, Y, a, b, 0.04, 0.033))
        prims.append(lambda X, Y, b=b, c=c: sd_capsule(X, Y, b, c, 0.033, 0.028))
        prims.append(lambda X, Y, c=c: sd_circle(X, Y, c, 0.038))
    out = outline(prims, (-0.9, -0.35, 1.2, 1.45), P.get('cut', (hip[0] - 0.08, hip[1] - 0.06)))
    # olho, sobrancelha
    e = rot((0.045, 0.012), ha); E = (head[0] + e[0], head[1] + e[1]); kind = P.get('eye', 'open')
    if kind == 'closed': eye = [rot((E[0] - 0.02 + 0.04 * i / 6, E[1] - 0.008 * math.sin(math.pi * i / 6)), ha, E) for i in range(7)]
    elif kind == 'happy': eye = [rot((E[0] - 0.02 + 0.04 * i / 6, E[1] - 0.006 + 0.012 * math.sin(math.pi * i / 6)), ha, E) for i in range(7)]
    else: eye = [rot((E[0], E[1] - 0.012), ha, E), rot((E[0], E[1] + 0.012), ha, E)]
    res = {'outline': {'p': out}, 'eye': {'p': r2(eye)}, 'head': r2([head])[0], 'hand': r2([P['arms'][0][2]])[0] if P.get('arms') else None, 'ha': ha}
    if P.get('brow'):
        b0 = rot((0.015, 0.05), ha); b1 = rot((0.075, 0.035 + (0.02 if P['brow'] == 'worry' else -0.012)), ha)
        res['brow'] = {'p': r2([(head[0] + b0[0], head[1] + b0[1]), (head[0] + b1[0], head[1] + b1[1])])}
    return res

LEG_SIT = [((0.0, 0.47), (0.3, 0.47), (0.32, 0.05))]
def sit(chest, head, ha, arm, **kw):
    return dict(hip=(0.0, 0.5), chest=chest, head=head, headA=ha, legs=LEG_SIT, arms=[arm], cut=(-0.12, 0.42), **kw)
STAND_LEGS = [((0.0, 0.5), (0.03, 0.27), (0.0, 0.035))]
P_OWNER = {
    'type_a': sit((0.07, 0.8), (0.14, 0.98), -0.25, ((0.08, 0.8), (0.17, 0.6), (0.4, 0.68))),
    'type_b': sit((0.07, 0.8), (0.14, 0.98), -0.3, ((0.08, 0.8), (0.15, 0.62), (0.36, 0.72))),
    'look': sit((0.02, 0.81), (0.05, 1.0), 0.45, ((0.04, 0.8), (0.14, 0.6), (0.38, 0.68)), eye='open'),
    'phone': sit((0.05, 0.81), (0.1, 0.99), -0.05, ((0.06, 0.82), (0.2, 0.74), (0.12, 0.96)), brow='worry'),
    'head': sit((0.13, 0.75), (0.24, 0.86), -0.55, ((0.12, 0.77), (0.38, 0.68), (0.31, 0.86)), eye='closed', brow='worry'),
    'slump': sit((0.17, 0.7), (0.42, 0.78), -1.2, ((0.15, 0.73), (0.4, 0.69), (0.64, 0.7)), eye='closed'),
    'up': sit((0.0, 0.82), (0.0, 1.0), 0.25, ((0.02, 0.84), (0.1, 1.04), (0.12, 1.25)), eye='happy'),
    'tap_up': sit((0.06, 0.8), (0.12, 0.98), -0.3, ((0.07, 0.8), (0.2, 0.72), (0.42, 0.86))),
    'tap': sit((0.07, 0.8), (0.14, 0.97), -0.35, ((0.08, 0.8), (0.2, 0.66), (0.47, 0.69)), eye='happy'),
    'stand': dict(hip=(0.0, 0.52), chest=(0.0, 0.82), head=(0.03, 1.0), legs=STAND_LEGS, arms=[((0.02, 0.84), (0.03, 0.62), (0.05, 0.43))], cut=(-0.04, 0.03)),
    'stretch': dict(hip=(0.0, 0.52), chest=(-0.01, 0.82), head=(0.0, 1.0), headA=0.3, eye='happy', legs=STAND_LEGS, arms=[((0.02, 0.84), (0.08, 1.05), (0.07, 1.27))], cut=(-0.04, 0.03)),
    'wave': dict(hip=(0.0, 0.52), chest=(0.0, 0.82), head=(0.03, 1.0), eye='happy', legs=STAND_LEGS, arms=[((0.03, 0.84), (0.2, 0.95), (0.22, 1.15))], cut=(-0.04, 0.03)),
    'walk_1': dict(hip=(0.0, 0.5), chest=(0.03, 0.8), head=(0.07, 0.98), headA=0.05, legs=[((0.0, 0.48), (0.11, 0.27), (0.17, 0.035)), ((0.0, 0.48), (-0.06, 0.26), (-0.17, 0.07), (-0.08, 0.0))],
                   arms=[((0.04, 0.82), (-0.06, 0.64), (-0.12, 0.48))], cut=(0.0, 0.3)),
    'walk_2': dict(hip=(0.0, 0.53), chest=(0.03, 0.83), head=(0.07, 1.01), headA=0.05, legs=[((0.0, 0.51), (0.03, 0.28), (0.0, 0.035)), ((0.0, 0.51), (0.1, 0.3), (0.02, 0.15), (0.12, 0.12))],
                   arms=[((0.04, 0.85), (0.05, 0.64), (0.08, 0.46))], cut=(-0.03, 0.03)),
    'walk_3': dict(hip=(0.0, 0.5), chest=(0.03, 0.8), head=(0.07, 0.98), headA=0.05, legs=[((0.0, 0.48), (0.11, 0.27), (0.17, 0.035)), ((0.0, 0.48), (-0.06, 0.26), (-0.17, 0.07), (-0.08, 0.0))],
                   arms=[((0.04, 0.82), (0.13, 0.66), (0.24, 0.56))], cut=(0.0, 0.3)),
    'walk_4': dict(hip=(0.0, 0.53), chest=(0.03, 0.83), head=(0.07, 1.01), headA=0.05, legs=[((0.0, 0.51), (0.03, 0.28), (0.0, 0.035)), ((0.0, 0.51), (0.1, 0.3), (0.02, 0.15), (0.12, 0.12))],
                   arms=[((0.04, 0.85), (0.02, 0.64), (0.0, 0.46))], cut=(-0.03, 0.03)),
    'jump': dict(hip=(0.0, 0.5), chest=(0.04, 0.8), head=(0.08, 0.98), headA=-0.2, legs=[((0.0, 0.48), (0.16, 0.36), (0.1, 0.12)), ((0.0, 0.48), (-0.1, 0.3), (-0.2, 0.18), (-0.12, 0.1))],
                 arms=[((0.04, 0.82), (0.16, 0.96), (0.2, 1.14))], cut=(0.0, 0.3)),
    'land': dict(hip=(0.0, 0.36), chest=(0.08, 0.64), head=(0.14, 0.81), headA=-0.15, legs=[((0.0, 0.34), (0.2, 0.22), (0.06, 0.035)), ((0.0, 0.34), (-0.1, 0.2), (-0.12, 0.035), (0.0, 0.03))],
                 arms=[((0.08, 0.66), (0.2, 0.52), (0.3, 0.5))], cut=(-0.06, 0.03)),
}
def lie_pose():
    base = P_OWNER['stand']; a = -math.pi / 2; f = lambda p: (p[1] - 0.52, -p[0] + 0.15)
    return dict(hip=f(base['hip']), chest=f(base['chest']), head=f(base['head']), headA=a, eye='closed',
                legs=[tuple(f(q) for q in L) for L in base['legs']], arms=[tuple(f(q) for q in A_) for A_ in base['arms']], cut=f((-0.04, 0.03)))
P_OWNER['lie'] = lie_pose()
P_CLIENT = {
    'wait': dict(hip=(0.0, 0.52), chest=(0.0, 0.82), head=(0.02, 1.0), headA=0.05, legs=STAND_LEGS, arms=[((0.02, 0.84), (0.1, 0.66), (0.17, 0.79))], cut=(-0.04, 0.03)),
    'tap_a': dict(hip=(0.0, 0.52), chest=(0.0, 0.82), head=(0.02, 1.0), headA=0.05, legs=[((0.0, 0.5), (0.03, 0.27), (0.03, 0.09), (0.15, 0.06))], arms=[((0.02, 0.84), (0.1, 0.66), (0.17, 0.79))], cut=(-0.04, 0.12), brow='angry'),
    'watch': dict(hip=(0.0, 0.52), chest=(0.0, 0.82), head=(0.04, 0.99), headA=-0.45, legs=STAND_LEGS, arms=[((0.02, 0.84), (0.15, 0.7), (0.24, 0.82))], cut=(-0.04, 0.03), brow='angry'),
    'walk_1': P_OWNER['walk_1'], 'walk_2': P_OWNER['walk_2'], 'walk_3': P_OWNER['walk_3'], 'walk_4': P_OWNER['walk_4'],
}

# ------------------------------------------------------------------ o agente do meu-bot (de frente)
def bot(P):
    dy = P.get('drop', 0.0); sq = P.get('squash', 1.0)
    body = (0.0, 0.21 - dy); head = (0.0, 0.43 - dy * 1.2)
    prims = [
        lambda X, Y: sd_rbox(X, Y, body, 0.105, 0.095 * sq, 0.045),
        lambda X, Y: sd_rbox(X, Y, head, 0.15, 0.105 * sq, 0.065),
        lambda X, Y: sd_capsule(X, Y, (0, body[1] + 0.08), (0, head[1] - 0.08), 0.035, 0.035),
        lambda X, Y: sd_capsule(X, Y, (0, head[1] + 0.1), (P.get('ant', 0.0), head[1] + 0.19), 0.011, 0.011),
        lambda X, Y: sd_circle(X, Y, (P.get('ant', 0.0) * 1.15, head[1] + 0.215), 0.026),
    ]
    for s, (el, ha) in zip((1, -1), P['arms']):
        sh = (s * 0.1, body[1] + 0.06)
        e = (s * el[0], el[1] - dy); h = (s * ha[0], ha[1] - dy)
        prims += [lambda X, Y, a=sh, b=e: sd_capsule(X, Y, a, b, 0.024, 0.022), lambda X, Y, a=e, b=h: sd_capsule(X, Y, a, b, 0.022, 0.02),
                  lambda X, Y, c=h: sd_circle(X, Y, c, 0.03)]
    for s in (1, -1):
        hp = (s * 0.05, body[1] - 0.08); kn = (s * P.get('knee', 0.06), P.get('kneeY', 0.06)); ft = (s * P.get('foot', 0.06), P.get('footY', 0.0))
        prims += [lambda X, Y, a=hp, b=kn: sd_capsule(X, Y, a, b, 0.026, 0.024), lambda X, Y, a=kn, b=ft: sd_capsule(X, Y, a, b, 0.024, 0.022),
                  lambda X, Y, c=ft: sd_capsule(X, Y, c, (c[0] + s * 0.035, c[1]), 0.022, 0.022)]
    out = outline(prims, (-0.5, -0.2, 0.5, 0.85), (0.0, -0.1), k=0.012, gap=0.026)
    eyes = []
    for s in (1, -1):
        ex, ey = s * 0.055, head[1] + 0.005
        if P.get('eye') == 'happy': eyes.append({'p': r2([(ex - 0.025 + 0.05 * i / 6, ey - 0.01 + 0.022 * math.sin(math.pi * i / 6)) for i in range(7)])})
        else: eyes.append({'p': r2([(ex, ey - 0.024 * sq), (ex, ey + 0.024 * sq)])})
    return {'outline': {'p': out}, 'eyes': eyes, 'chest': r2([body])[0], 'head': r2([head])[0]}

ARM_DOWN = ((0.16, 0.2), (0.17, 0.1))
P_BOT = {
    'stand': dict(arms=[ARM_DOWN, ARM_DOWN]),
    'blink': dict(arms=[ARM_DOWN, ARM_DOWN], eye='happy'),
    'wave': dict(arms=[((0.23, 0.36), (0.25, 0.5)), ARM_DOWN], eye='happy', ant=0.03),
    'up': dict(arms=[((0.21, 0.4), (0.24, 0.56)), ((0.21, 0.4), (0.24, 0.56))], eye='happy', ant=-0.03),
    'crouch': dict(arms=[((0.19, 0.15), (0.24, 0.07)), ((0.19, 0.15), (0.24, 0.07))], drop=0.06, knee=0.1, kneeY=0.05, squash=0.92),
    'fly': dict(arms=[((0.22, 0.36), (0.3, 0.46)), ((0.22, 0.36), (0.3, 0.46))], knee=0.04, kneeY=0.04, foot=0.03, footY=-0.04, ant=-0.05),
    'type': dict(arms=[((0.2, 0.16), (0.12, 0.08)), ((0.2, 0.16), (0.12, 0.08))], ant=0.02),
    'type_b': dict(arms=[((0.2, 0.19), (0.14, 0.12)), ((0.2, 0.15), (0.1, 0.07))], ant=-0.02),
    'point': dict(arms=[((0.23, 0.28), (0.36, 0.3)), ARM_DOWN], ant=0.03),
    'carry': dict(arms=[((0.2, 0.42), (0.11, 0.6)), ((0.2, 0.42), (0.11, 0.6))], ant=0.0),
}

def main():
    art = {'owner': {k: person(v) for k, v in P_OWNER.items()},
           'client': {k: person(v, 'long') for k, v in P_CLIENT.items()},
           'bot': {k: bot(v) for k, v in P_BOT.items()}}
    json.dump(art, open(os.path.join(HERE, '..', 'art.json'), 'w'), separators=(',', ':'))
    print('art.json:', {k: len(v) for k, v in art.items()})
    if len(sys.argv) > 1: preview(art, sys.argv[1])

def preview(art, out):
    items = [(g, k, v) for g in art for k, v in art[g].items()]
    cols = 8; cw, ch = 300, 330; img = np.zeros((ch * ((len(items) + cols - 1) // cols), cw * cols, 3), np.uint8)
    for n, (g, k, v) in enumerate(items):
        ox, oy = (n % cols) * cw + 110, (n // cols) * ch + 300; sc = 220 if g != 'bot' else 380
        col = {'owner': (40, 90, 255), 'client': (40, 200, 255), 'bot': (235, 111, 31)}[g]
        tubes = [v['outline']] + ([v['eye']] if 'eye' in v else []) + v.get('eyes', []) + ([v['brow']] if 'brow' in v else [])
        for t in tubes:
            P = np.array([[ox + x * sc, oy - y * sc] for x, y in t['p']], np.int32)
            cv2.polylines(img, [P], False, col, 2, cv2.LINE_AA)
            for q in (P[0], P[-1]): cv2.circle(img, tuple(int(c) for c in q), 3, (255, 255, 255), -1)
        cv2.putText(img, f'{g}.{k}', (ox - 100, oy + 22), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1)
    cv2.imwrite(out, img)

if __name__ == '__main__':
    main()
