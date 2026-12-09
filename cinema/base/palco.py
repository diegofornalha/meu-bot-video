# O palco do Estúdio de cinema: roda dentro do Blender sem janela, monta a cena do projeto (cena.py → montar(ctx)) e
# tira fotos ou renderiza o plano. Quem chama é o cinema/blender.mjs:
#   blender -b --factory-startup --python-exit-code 1 -P palco.py -- --cena <pasta> --modo foto|teste|render
#       [--instantes 0.5,2,4] [--amostras 32] [--escala 50] [--saida <pasta>] [--de 1 --ate 90]
# Imprime uma linha "MBV {json}" por quadro (medidas e tempo) e linhas "PROBLEMA: …" para o que a conferência acha.
import sys, os, json, time, hashlib, importlib.util, traceback
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import mbv  # noqa: E402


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
    """Arquivo vazio, Cycles (na placa de vídeo, se houver), tamanho, quadros e cor."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    c = bpy.context.scene
    c.render.engine = 'CYCLES'
    try:
        pref = bpy.context.preferences.addons['cycles'].preferences
        for tipo in ('METAL', 'OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
            try:
                pref.compute_device_type = tipo
                pref.get_devices()
                if any(d.type == tipo for d in pref.devices):
                    for d in pref.devices:
                        d.use = True
                    c.cycles.device = 'GPU'
                    break
            except Exception:
                continue
    except Exception:
        pass
    c.cycles.samples = amostras
    c.cycles.use_denoising = True
    c.cycles.use_adaptive_sampling = True
    c.render.use_persistent_data = True
    c.render.resolution_x = cfg['largura']
    c.render.resolution_y = cfg['altura']
    c.render.resolution_percentage = escala
    c.render.fps = cfg['fps']
    c.frame_start = 1
    c.frame_end = cfg['quadros']
    c.render.image_settings.file_format = 'PNG'
    c.render.image_settings.color_mode = 'RGB'
    c.render.film_transparent = False
    try:
        c.view_settings.view_transform = 'AgX'
    except Exception:
        pass
    return c


def medidas(arquivo):
    """Luz média e contraste (0 a 1) do quadro gravado, e a marca do arquivo (para achar cena parada)."""
    import numpy as np
    img = bpy.data.images.load(arquivo)
    try:
        n = len(img.pixels)
        px = np.empty(n, dtype=np.float32)
        img.pixels.foreach_get(px)
        px = px.reshape(-1, img.channels)[:, :3]
        lum = px @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
        luz, contraste = float(lum.mean()), float(lum.std())
    finally:
        bpy.data.images.remove(img)
    with open(arquivo, 'rb') as f:
        marca = hashlib.sha1(f.read()).hexdigest()
    return luz, contraste, marca


def rotulos_fora(cena):
    """Os textos registrados (mbv.ROTULOS) que saem do quadro no quadro atual."""
    fora = []
    cam = cena.camera
    bpy.context.view_layer.update()
    for o in mbv.ROTULOS:
        if o.hide_render:
            continue
        for canto in o.bound_box:
            p = world_to_camera_view(cena, cam, o.matrix_world @ Vector(canto))
            if p.z <= 0 or not (0.02 <= p.x <= 0.98 and 0.02 <= p.y <= 0.98):
                fora.append(o.data.body.split('\n')[0][:40])
                break
    return fora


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
    amostras = int(a.get('amostras') or (16 if modo == 'foto' else 64))
    escala = int(a.get('escala') or (50 if modo == 'foto' else 100))
    cena = preparar(cfg, amostras, escala)

    sys.path.insert(0, pasta)
    spec = importlib.util.spec_from_file_location('cena', os.path.join(pasta, 'cena.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    if not hasattr(mod, 'montar'):
        raise RuntimeError('o cena.py não tem a função montar(ctx)')
    mod.montar(dict(cfg))
    if cena.camera is None:
        raise RuntimeError('a cena não tem câmera: use mbv.camera(...)')
    if cena.frame_end != quadros:
        raise RuntimeError(f'a cena mudou a duração do plano ({cena.frame_end} quadros no lugar de {quadros}): não mexa em frame_end')

    saida = os.path.abspath(a.get('saida') or os.path.join(pasta, 'fotos'))
    os.makedirs(saida, exist_ok=True)
    if modo == 'render':
        lista = list(range(int(a.get('de') or 1), int(a.get('ate') or quadros) + 1))
    else:
        ts = [float(x) for x in (a.get('instantes') or '0').split(',')]
        lista = [min(quadros, max(1, int(round(t * fps)) + 1)) for t in ts]

    antes = None
    for qd in lista:
        nome = f'{qd:05d}.png' if modo == 'render' else f"{a.get('prefixo', 'quadro')}-{qd:05d}.png"
        arquivo = os.path.join(saida, nome)
        if modo == 'render' and os.path.exists(arquivo) and os.path.getsize(arquivo) > 0:
            continue        # retomada: o que já está no disco não é refeito
        cena.frame_set(qd)
        cena.render.filepath = arquivo
        t0 = time.time()
        bpy.ops.render.render(write_still=True)
        seg = time.time() - t0
        info = {'quadro': qd, 't': round((qd - 1) / fps, 3), 'arquivo': arquivo, 'segundos': round(seg, 2), 'amostras': amostras, 'escala': escala}
        if modo != 'render':
            luz, contraste, marca = medidas(arquivo)
            info.update({'luz': round(luz, 4), 'contraste': round(contraste, 4), 'igualAoAnterior': marca == antes})
            antes = marca
            for r in rotulos_fora(cena):
                print(f'PROBLEMA: o texto "{r}" sai do quadro em {info["t"]} s', flush=True)
        print('MBV ' + json.dumps(info, ensure_ascii=False), flush=True)


try:
    main()
except Exception:
    print('ERRO: ' + traceback.format_exc().strip().split('\n')[-1], flush=True)
    traceback.print_exc()
    sys.exit(1)
