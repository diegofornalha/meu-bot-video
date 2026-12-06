// Vídeo de tela: a hora do desfoque. O revisor lê a gravação a 1 quadro por segundo e diz mais ou menos quando o dado
// pessoal aparece; errando por dois segundos, a caixa cobre o que estava ali antes (um botão, a busca) e vira uma tarja
// por cima da tela. Aqui a hora sai da própria gravação: a área da caixa é lida a 5 quadros por segundo e o desfoque
// fica só enquanto ela mostra o que o revisor viu.
import { spawnSync } from 'node:child_process';

/** Quadros lidos por segundo; a área vira uma miniatura cinza de LARG × ALT pontos. */
export const QPS = 5, LARG = 64, ALT = 24;
/** Diferença média (0 a 255) até a qual dois quadros da área mostram a mesma coisa (ponteiro passando, texto piscando). */
export const LIMITE = 6;
/** Quadros diferentes seguidos que não encerram o trecho: o ponteiro por cima, uma animação curta (0,6 s). */
export const BURACO = 3;
/** Folga antes e depois do trecho achado, em segundos: o dado entrando ou saindo com animação. */
export const FOLGA_S = 0.2;

const diferenca = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };

/**
 * `quadros` = a área da caixa ao longo da gravação inteira (um Uint8Array por quadro, a `qps` por segundo); `ini` e
 * `fim` = o que o revisor deu, em segundos. Devolve { ini, fim, acertado }.
 *
 * O quadro de referência é o mais comum dentro do trecho do revisor (o que mais se parece com os outros de lá): o
 * revisor erra a borda, não o meio. O desfoque fica do primeiro ao último quadro seguido que se parece com ele, e pode
 * passar do que o revisor deu (o dado ainda estava na tela). Na dúvida, vale o revisor: se o trecho achado cobre menos
 * de 40% do dele, a área muda demais para a conta valer (rolagem, digitação) e nada é mexido. Dado pessoal à vista é
 * pior que meio segundo de tarja.
 */
export function horaDoDesfoque(quadros, { ini, fim }, { qps = QPS, total = quadros.length / qps } = {}) {
  const igual = { ini, fim, acertado: false };
  const dentro = []; for (let i = 0; i < quadros.length; i++) { const t = i / qps; if (t >= ini && t < fim) dentro.push(i); }
  if (dentro.length < 2) return igual;
  let ref = dentro[0], melhor = -1;
  for (const i of dentro) { let n = 0; for (const j of dentro) if (diferenca(quadros[i], quadros[j]) <= LIMITE) n++; if (n > melhor) { melhor = n; ref = i; } }
  const parece = quadros.map(q => diferenca(q, quadros[ref]) <= LIMITE);
  const anda = passo => { let ultimo = ref, falhas = 0; for (let i = ref + passo; i >= 0 && i < quadros.length && falhas <= BURACO; i += passo) { if (parece[i]) { ultimo = i; falhas = 0; } else falhas++; } return ultimo; };
  const a = anda(-1), b = anda(1);
  const novo = { ini: Math.max(0, +(a / qps - FOLGA_S).toFixed(2)), fim: Math.min(total, +((b + 1) / qps + FOLGA_S).toFixed(2)) };
  const comum = Math.min(novo.fim, fim) - Math.max(novo.ini, ini);
  if (comum < 0.4 * (fim - ini)) return igual;
  return { ...novo, acertado: Math.abs(novo.ini - ini) > 0.05 || Math.abs(novo.fim - fim) > 0.05 };
}

/** A área da caixa (centro x, y e tamanho w, h em % do quadro) em cada quadro do vídeo, a QPS por segundo. */
export function quadrosDaArea(video, { x, y, w, h }) {
  const p = v => (v / 100).toFixed(4);
  const corte = `crop=iw*${p(w)}:ih*${p(h)}:iw*${p(Math.max(0, x - w / 2))}:ih*${p(Math.max(0, y - h / 2))}`;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', video, '-vf', `fps=${QPS},${corte},scale=${LARG}:${ALT},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`ffmpeg (hora do desfoque): ${String(r.stderr).slice(-200)}`);
  const n = LARG * ALT, quadros = [];
  for (let i = 0; i + n <= r.stdout.length; i += n) quadros.push(r.stdout.subarray(i, i + n));
  return quadros;
}

/** Acerta a hora de cada desfoque pela gravação. O que não der para ler fica como o revisor deu. */
export function acertarDesfoques(video, borroes, total, log = () => {}) {
  return borroes.map(b => {
    try {
      const h = horaDoDesfoque(quadrosDaArea(video, b), b, { total });
      if (h.acertado) log(`desfoque (${b.o_que || 'dado pessoal'}): a hora saiu da gravação, ${h.ini}–${h.fim} s (a revisão deu ${b.ini}–${b.fim} s)`);
      return { ...b, ini: h.ini, fim: h.fim };
    } catch (e) { log(`aviso: ${e.message}`); return b; }
  });
}
