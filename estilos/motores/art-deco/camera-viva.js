// camera-viva.js — câmera que nunca para, para qualquer motor (canvas 2D, WebGL por cima de um canvas, ou DOM).
// Portada do <Cam> da v14 (filmes/v14-jornada-advogado/src/Film.tsx), que passou no qa_motion: aproximação contínua,
// deriva lateral, leve inclinação e um reenquadramento rápido (0,45 s) a cada ~1,5 s, alternando plano aberto e close
// no foco (o herói). A janela visível nunca sai da imagem, então não aparece borda preta.
//
//   import { camViva, aplicaCanvas, cssCamViva } from '../../lib/camera-viva.js';   // copie este arquivo para o motor
//   const c = camViva(t, { inicio: cenaInicio, dur: cenaDur, foco: [x, y] });       // foco opcional, em px do quadro
//   g.save(); aplicaCanvas(g, c); desenhaCena(g, t); g.restore();                  // ou: el.style.transform = cssCamViva(c)
//
// Tudo é função pura de t (o render é quadro a quadro). Valores em px de um quadro 1080×1920.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const lerp = (a, b, k) => a + (b - a) * k;

export function camViva(t, o = {}) {
  const W = o.W ?? 1080, H = o.H ?? 1920, inicio = o.inicio ?? 0, D = Math.max(0.5, o.dur ?? 4), L = clamp(t - inicio, 0, D);
  const push = (o.push ?? 1.12) + (o.pushGanho ?? 0.12) * (L / D) + Math.sin(t * 1.3) * 0.015;
  const close = o.close ?? 1.5, passo = o.passo ?? 1.5;           // zoom do close e intervalo entre reenquadramentos
  const n = Math.max(1, Math.floor(D / passo)), seg = D / n, i = Math.min(n - 1, Math.floor(L / seg)), u = L - i * seg;
  const zc = j => (o.foco && j % 2 === 1 ? close : 1);
  const z = i === 0 ? zc(0) : lerp(zc(i - 1), zc(i), sm(u / 0.45));
  const S = push * z, mix = o.foco ? clamp((z - 1) / (close - 1 || 1)) : 0;
  let tx = lerp(W / 2, o.foco ? o.foco[0] : W / 2, mix) + Math.sin(t * 0.8) * (o.deriva ?? 30);
  let ty = lerp(H / 2, o.foco ? o.foco[1] : H / 2, mix) + Math.cos(t * 0.7) * (o.deriva ?? 30) * 0.6;
  const folga = o.folga ?? 40, mx = W / 2 / S + folga, my = H / 2 / S + folga;   // folga cobre a inclinação
  tx = clamp(tx, mx, W - mx); ty = clamp(ty, my, H - my);
  const roll = Math.sin(t * 1.1 + D) * (o.roll ?? 2.2);            // graus
  return { S, tx, ty, roll, W, H };
}
export function aplicaCanvas(g, c) {
  g.translate(c.W / 2, c.H / 2); g.rotate(c.roll * Math.PI / 180); g.scale(c.S, c.S); g.translate(-c.tx, -c.ty);
}
export const cssCamViva = c => `translate(${c.W / 2}px, ${c.H / 2}px) rotate(${c.roll}deg) scale(${c.S}) translate(${-c.tx}px, ${-c.ty}px)`;   // use transform-origin: 0 0
