// Vídeo de tela: a hora e o lugar do desfoque. O revisor lê a gravação a 1 quadro por segundo e diz mais ou menos
// quando o dado pessoal aparece e onde. Errando a hora por dois segundos, a caixa cobre o que estava ali antes (um
// botão, a busca) e vira uma tarja por cima da tela; e quando a tela rola no meio de um segundo, o dado muda de lugar e
// fica sem desfoque até o quadro seguinte do revisor. Aqui a hora e o lugar saem da própria gravação: a faixa da tela
// na largura da caixa é lida a 5 quadros por segundo, e o desfoque segue o que o revisor viu, para cima e para baixo.
import { spawnSync } from 'node:child_process';

/** Quadros lidos por segundo; a faixa (a largura da caixa, a altura toda do quadro) é espremida para LARG pontos de largura. */
export const QPS = 5, LARG = 64;
/** Diferença média (0 a 255) até a qual dois recortes mostram a mesma coisa (ponteiro passando, texto piscando). */
export const LIMITE = 6;
/** Quadros seguidos sem achar o dado que não tiram o desfoque: o ponteiro por cima, uma animação curta (0,6 s). */
export const BURACO = 3;
/** Folga antes e depois de cada trecho, em segundos: o dado entrando ou saindo com animação. */
export const FOLGA_S = 0.2;
/** Até quanto a borda do trecho do revisor pode ser aparada, em segundos: ele lê 1 quadro por segundo e erra a borda, não mais que isso. */
export const APARO_S = 3;
/** Diferença de altura (% do quadro) até a qual dois quadros seguidos ficam no mesmo desfoque: cabe na folga da caixa. */
export const PASSO_Y = 0.5;

/**
 * `tiras` = a faixa da tela na largura da caixa, um Uint8Array (LARG × `altura` pontos de cinza) por quadro, a `qps`
 * por segundo, da gravação inteira; `caixa` = { ini, fim, y, h } do revisor (segundos; centro e altura em % do quadro).
 * Devolve os trechos do desfoque, [{ ini, fim, y }], e `acertado` (false = ficou como o revisor deu).
 *
 * O recorte de referência é o mais comum dentro do trecho do revisor, na altura que ele deu: o revisor erra a borda,
 * não o meio. Em cada quadro da gravação o recorte é procurado na faixa, para cima e para baixo: achou, o desfoque vai
 * para lá (a tela rolou); dentro do trecho do revisor e não achou, a caixa dele fica (na dúvida, cobre); só a borda do
 * trecho é aparada, até APARO_S, quando o dado ainda não tinha aparecido ou já tinha saído. Se o recorte aparece em
 * menos de 40% do trecho do revisor (digitação, vídeo, área que muda sempre), nada é mexido. Dado pessoal à vista é
 * pior que uma tarja.
 */
export function trilhaDoDesfoque(tiras, altura, caixa, { qps = QPS, larg = LARG, total = tiras.length / qps } = {}) {
  const { ini, fim, y, h } = caixa, igual = { trechos: [{ ini, fim, y }], acertado: false };
  const n = Math.max(2, Math.round(h / 100 * altura)), y0 = Math.min(altura - n, Math.max(0, Math.round((y - h / 2) / 100 * altura)));
  const teto = LIMITE * n * larg;
  /** O recorte de `ref` (em y0) aparece no quadro `q` na linha `yy`? Para de somar assim que passa do limite. */
  const bate = (ref, q, yy) => { let s = 0; const a = y0 * larg, b = yy * larg; for (let i = 0, f = n * larg; i < f; i++) { s += Math.abs(ref[a + i] - q[b + i]); if (s > teto) return false; } return true; };
  const dentro = []; for (let i = 0; i < tiras.length; i++) { const t = i / qps; if (t >= ini && t < fim) dentro.push(i); }
  if (dentro.length < 2) return igual;
  let r = dentro[0], melhor = -1;
  for (const i of dentro) { let k = 0; for (const j of dentro) if (bate(tiras[i], tiras[j], y0)) k++; if (k > melhor) { melhor = k; r = i; } }
  const ref = tiras[r];
  // onde o recorte está em cada quadro (a linha de cima), ou null: procura primeiro perto de onde estava no quadro vizinho
  const onde = new Array(tiras.length).fill(null); onde[r] = y0;
  const procura = (q, perto) => { for (let d = 0; d <= altura; d++) { for (const yy of d ? [perto - d, perto + d] : [perto]) if (yy >= 0 && yy + n <= altura && bate(ref, q, yy)) return yy; } return null; };
  for (const passo of [1, -1]) { let perto = y0; for (let i = r + passo; i >= 0 && i < tiras.length; i += passo) { const a = procura(tiras[i], perto); onde[i] = a; if (a !== null) perto = a; } }
  if (dentro.filter(i => onde[i] !== null).length < 0.4 * dentro.length) return igual;
  // buracos curtos entre dois quadros achados: o desfoque fica onde estava
  for (let i = 0; i < onde.length; i++) {
    if (onde[i] !== null) continue;
    let j = i; while (j < onde.length && onde[j] === null) j++;
    if (i > 0 && j < onde.length && j - i <= BURACO) for (let k = i; k < j; k++) onde[k] = onde[i - 1];
    i = j;
  }
  // dentro do trecho do revisor e sem achar: a caixa dele fica, menos na borda (até APARO_S), que é o erro dele
  const cobre = onde.slice(), a0 = dentro[0], b0 = dentro[dentro.length - 1], aparo = Math.round(APARO_S * qps);
  let a = a0; while (a <= b0 && onde[a] === null) a++;
  let b = b0; while (b >= a0 && onde[b] === null) b--;
  for (let i = a0; i <= b0; i++) if (onde[i] === null && !((i < a && a - a0 <= aparo) || (i > b && b0 - b <= aparo))) cobre[i] = y0;
  // quadros seguidos na mesma altura viram um trecho; a folga de tempo só nas pontas, e um quadro de sobra na troca de altura
  const pct = yy => +((yy + n / 2) / altura * 100).toFixed(2), trechos = [];
  for (let i = 0; i < cobre.length; i++) {
    if (cobre[i] === null) continue;
    let j = i; while (j + 1 < cobre.length && cobre[j + 1] !== null && Math.abs(pct(cobre[j + 1]) - pct(cobre[i])) <= PASSO_Y) j++;
    const antes = i > 0 && cobre[i - 1] !== null, depois = j + 1 < cobre.length && cobre[j + 1] !== null;
    trechos.push({ ini: Math.max(0, +(i / qps - (antes ? 1 / qps : FOLGA_S)).toFixed(2)), fim: Math.min(total, +((j + 1) / qps + (depois ? 1 / qps : FOLGA_S)).toFixed(2)), y: pct(cobre[i]) });
    i = j;
  }
  if (!trechos.length) return igual;
  const mesmo = trechos.length === 1 && Math.abs(trechos[0].ini - ini) <= 0.05 && Math.abs(trechos[0].fim - fim) <= 0.05 && Math.abs(trechos[0].y - y) <= 0.05;
  return { trechos, acertado: !mesmo };
}

/** A faixa da tela na largura da caixa (centro x e largura w em % do quadro), em cada quadro, a QPS por segundo. Devolve { tiras, altura }. */
export function tirasDaArea(video, { x, w }) {
  const p = v => (v / 100).toFixed(4), x0 = Math.max(0, x - w / 2);
  const s = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=height', '-of', 'csv=p=0', video], { encoding: 'utf8' });
  const altura = Number(String(s.stdout).trim().split(/[\s,]/)[0]);
  if (!altura) throw new Error(`ffprobe (hora do desfoque): ${String(s.stderr).slice(-200) || 'sem a altura do vídeo'}`);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', video, '-vf', `fps=${QPS},crop=iw*${p(Math.min(w, 100 - x0))}:ih:iw*${p(x0)}:0,scale=${LARG}:${altura},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`ffmpeg (hora do desfoque): ${String(r.stderr).slice(-200)}`);
  const n = LARG * altura, tiras = [];
  for (let i = 0; i + n <= r.stdout.length; i += n) tiras.push(r.stdout.subarray(i, i + n));
  return { tiras, altura };
}

/**
 * Tira os desfoques repetidos: o revisor dá uma caixa para cada lugar em que viu o mesmo dado ("depois da rolagem"), e
 * cada uma, seguida pela gravação, vira a mesma trilha. Sai o que cabe inteiro (tempo e caixa, com um ponto de folga)
 * dentro de outro que já ficou.
 */
export function semRepetidos(borroes) {
  const cabe = (a, b) => a.ini >= b.ini - 0.3 && a.fim <= b.fim + 0.3 && Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1 && a.w <= b.w + 1 && a.h <= b.h + 1;
  const fica = [];
  for (const b of [...borroes].sort((p, q) => q.w * q.h - p.w * p.h)) if (!fica.some(f => cabe(b, f))) fica.push(b);
  return fica.sort((p, q) => p.ini - q.ini);
}

/** Acerta a hora e o lugar de cada desfoque pela gravação. O que não der para ler fica como o revisor deu. */
export function acertarDesfoques(video, borroes, total, log = () => {}) {
  const todos = borroes.flatMap(b => {
    try {
      const { tiras, altura } = tirasDaArea(video, b);
      const t = trilhaDoDesfoque(tiras, altura, b, { total });
      if (t.acertado) log(`desfoque (${b.o_que || 'dado pessoal'}): a hora e o lugar saíram da gravação, ${t.trechos.map(x => `${x.ini}–${x.fim} s em y ${x.y}`).join(', ')} (a revisão deu ${b.ini}–${b.fim} s em y ${b.y})`);
      return t.trechos.map(x => ({ ...b, ini: x.ini, fim: x.fim, y: x.y }));
    } catch (e) { log(`aviso: ${e.message}`); return [b]; }
  });
  return semRepetidos(todos);
}

// Desfoque é escolha de quem usa (opção DESFOCAR do módulo, desligada de fábrica). Desligada, nenhum desfoque entra no
// vídeo e cada dado que a revisão viu vira um aviso do projeto, para a pessoa decidir antes de divulgar.
export function desfoquesDoVideo(borroes, ligado) {
  const lista = Array.isArray(borroes) ? borroes : [];
  if (ligado) return { borroes: lista, avisos: [] };
  return { borroes: [], avisos: lista.map(b => `aparece sem desfoque: ${b.o_que || 'dado pessoal'} (${b.ini}–${b.fim} s)`) };
}
