# O palco do Estúdio de fantasia: roda dentro do Blender sem janela, monta a cena do projeto (cena.py → montar(ctx)),
# e em cada quadro escolhe a câmera do plano, posa os bonecos e chama os efeitos; aí tira a foto ou renderiza.
# Mesma conversa do palco do Estúdio de cinema (quem chama é o cinema/blender.mjs, com MBV_PALCO apontando para cá):
#   blender -b --factory-startup --python-exit-code 1 -P palco.py -- --cena <pasta> --modo foto|teste|render
#       [--instantes 0.5,2,4] [--amostras 32] [--escala 50] [--saida <pasta>] [--de 1 --ate 90]
# Imprime "MBV {json}" por quadro e "PROBLEMA: …" para o que a conferência acha. Grava planos.json na pasta da cena.
import sys, os, json, time, hashlib, importlib.util, traceback
import bpy
from bpy_extras.object_utils import world_to_camera_view

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', '..', 'cinema', 'base'))
sys.path.insert(0, AQUI)
import mbv  # noqa: E402
import pecas  # noqa: E402
import planos  # noqa: E402


def args():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    o = {}
    i = 0
    while i < len(a):
        if a[i].startswith('--'):
            o[a[i][2:]] = a[i + 1] if i + 1 < len(a) and not a[i + 1].startswith('--') else '1'
            i += 2
        else:
            i += 1
    return o


def preparar(cfg, amostras, escala):
    """Arquivo vazio, EEVEE (rápido, na placa de vídeo), tamanho, quadros e cor."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    c = bpy.context.scene
    for motor in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
        try:
            c.render.engine = motor
            break
        except Exception:
            continue
    c.eevee.taa_render_samples = amostras
    for nome, valor in (('shadow_pool_size', '1024'), ('use_raytracing', False)):
        try:
            setattr(c.eevee, nome, valor)
        except Exception:
            pass
    c.render.resolution_x = cfg['largura']
    c.render.resolution_y = cfg['altura']
    c.render.resolution_percentage = escala
    c.render.fps = cfg['fps']
    c.frame_start = 1
    c.frame_end = cfg['quadros']
    c.render.image_settings.file_format = 'PNG'
    try:
        c.render.compositor_device = 'GPU'      # o halo (efeitos.acabamento) sai na placa de vídeo: um quarto do tempo do quadro
    except Exception:
        pass
    c.render.image_settings.color_mode = 'RGB'
    c.render.film_transparent = False
    try:
        c.view_settings.view_transform = 'AgX'
        c.view_settings.look = 'AgX - Punchy'
    except Exception:
        pass
    return c


def medidas(arquivo):
    import numpy as np
    img = bpy.data.images.load(arquivo)
    try:
        px = np.empty(len(img.pixels), dtype=np.float32)
        img.pixels.foreach_get(px)
        px = px.reshape(-1, img.channels)[:, :3]
        lum = px @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
        luz, contraste = float(lum.mean()), float(lum.std())
    finally:
        bpy.data.images.remove(img)
    with open(arquivo, 'rb') as f:
        marca = hashlib.sha1(f.read()).hexdigest()
    return luz, contraste, marca


def no_quadro(cena, b, t):
    """A cabeça do boneco está dentro do quadro (com folga) no instante t?"""
    if not b.visivel:
        return False
    p = world_to_camera_view(cena, cena.camera, b.cabeca_em(t))
    return p.z > 0 and 0.03 <= p.x <= 0.97 and 0.03 <= p.y <= 0.97


def posar(cena, qd, fps):
    """Deixa a cena como ela é no quadro qd: câmera do plano, bonecos, efeitos."""
    t = (qd - 1) / fps
    cena.frame_set(qd)
    planos.aplicar(cena, t)
    for b in pecas.BONECOS:
        b.posar(t)
    bpy.context.view_layer.update()
    for f in pecas.A_CADA_QUADRO:
        f(t)
    bpy.context.view_layer.update()
    return t


def main():
    a = args()
    pasta = os.path.abspath(a['cena'])
    modo = a.get('modo', 'foto')
    with open(os.path.join(pasta, '..', 'projeto.json'), encoding='utf-8') as f:
        p = json.load(f)
    fps = int(p.get('fps') or 30)
    quadros = max(1, round(float(p['duracao']) * fps))
    cfg = {'largura': int(p['largura']), 'altura': int(p['altura']), 'fps': fps, 'quadros': quadros,
           'duracao': quadros / fps, 'semente': int(p.get('semente') or 7), 'pasta': pasta}
    amostras = int(a.get('amostras') or (12 if modo == 'foto' else 32))
    escala = int(a.get('escala') or (50 if modo == 'foto' else 100))
    cena = preparar(cfg, amostras, escala)
    pecas.zerar()
    planos.zerar()

    sys.path.insert(0, pasta)
    spec = importlib.util.spec_from_file_location('cena', os.path.join(pasta, 'cena.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    if not hasattr(mod, 'montar'):
        raise RuntimeError('o cena.py não tem a função montar(ctx)')
    mod.montar(dict(cfg))
    if cena.frame_end != quadros:
        raise RuntimeError(f'a cena mudou a duração ({cena.frame_end} quadros no lugar de {quadros}): não mexa em frame_end')
    erros = planos.problemas(cfg['duracao'])
    if not planos.PLANOS:
        raise RuntimeError(erros[0])
    ordem = sorted(planos.PLANOS, key=lambda x: x['de'])
    with open(os.path.join(pasta, 'planos.json'), 'w', encoding='utf-8') as f:
        json.dump([{'de': x['de'], 'ate': x['ate']} for x in ordem], f)
    if modo != 'render':
        for e in erros:
            print(f'PROBLEMA: {e}', flush=True)

    saida = os.path.abspath(a.get('saida') or os.path.join(pasta, 'fotos'))
    os.makedirs(saida, exist_ok=True)
    if modo == 'render':
        lista = list(range(int(a.get('de') or 1), int(a.get('ate') or quadros) + 1))
    else:
        ts = [float(x) for x in (a.get('instantes') or '0').split(',')]
        lista = [min(quadros, max(1, int(round(t * fps)) + 1)) for t in ts]

    antes, viu_boneco = None, False
    for qd in lista:
        nome = f'{qd:05d}.png' if modo == 'render' else f"{a.get('prefixo', 'quadro')}-{qd:05d}.png"
        arquivo = os.path.join(saida, nome)
        if modo == 'render' and os.path.exists(arquivo) and os.path.getsize(arquivo) > 0:
            continue        # retomada: o que já está no disco não é refeito
        t = posar(cena, qd, fps)
        cena.render.filepath = arquivo
        t0 = time.time()
        bpy.ops.render.render(write_still=True)
        seg = time.time() - t0
        info = {'quadro': qd, 't': round(t, 3), 'arquivo': arquivo, 'segundos': round(seg, 2), 'amostras': amostras, 'escala': escala,
                'plano': ordem.index(planos.do_instante(t)) + 1}
        if modo != 'render':
            luz, contraste, marca = medidas(arquivo)
            info.update({'luz': round(luz, 4), 'contraste': round(contraste, 4), 'igualAoAnterior': marca == antes})
            antes = marca
            viu_boneco = viu_boneco or any(no_quadro(cena, b, t) for b in pecas.BONECOS)
        print('MBV ' + json.dumps(info, ensure_ascii=False), flush=True)
    if modo != 'render' and pecas.BONECOS and len(lista) >= 3 and not viu_boneco:
        print('PROBLEMA: em nenhum dos quadros conferidos a cabeça de um boneco aparece inteira: as câmeras não estão enquadrando os personagens', flush=True)


try:
    main()
except Exception:
    print('ERRO: ' + traceback.format_exc().strip().split('\n')[-1], flush=True)
    traceback.print_exc()
    sys.exit(1)
