// O que os palcos em canvas 2D dos motores linha e ilha têm em comum: o tamanho, a medida da conferência, os textos, o
// contorno de um país e a ligação com o Estúdio (window.__palco, como nos outros palcos).
import { limita } from './mapa.js';
export const cfg = await (await fetch('/palco.json')).json();
export const { largura: L, altura: A, duracao: D, fps } = cfg;
export const tela = document.getElementById('tela'); tela.width = L; tela.height = A;
export const novaTela = (l, a) => { const c = new OffscreenCanvas(Math.max(1, Math.round(l)), Math.max(1, Math.round(a))); return [c, c.getContext('2d')]; };
/** De 0 a 1 entre dois instantes. */
export const passo = (t, a, b) => limita((t - a) / (b - a));
export const salta = u => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
export const lePaises = () => fetch('/_base/mapa/paises.json').then(r => r.json());

/** Quebra um texto em linhas que cabem em `larg`, com a fonte que está no ctx. */
export function linhas(g, texto, larg) {
  const sai = []; let l = '';
  for (const p of String(texto).split(/\s+/)) { const x = l ? `${l} ${p}` : p; if (l && g.measureText(x).width > larg) { sai.push(l); l = p; } else l = x; }
  return l ? [...sai, l] : sai;
}
/** A parte principal de um país: o maior anel e os que estão perto dele (sem os territórios do outro lado do mundo). */
export function corpoDoPais(aneis, perto = 14) {
  const area = r => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  const caixa = rs => { const xs = rs.flatMap(r => r.map(p => p[0])), ys = rs.flatMap(r => r.map(p => p[1])); let a = [Infinity, Infinity, -Infinity, -Infinity]; for (const x of xs) { a[0] = Math.min(a[0], x); a[2] = Math.max(a[2], x); } for (const y of ys) { a[1] = Math.min(a[1], y); a[3] = Math.max(a[3], y); } return a; };
  const maior = aneis.reduce((m, r) => (area(r) > area(m) ? r : m)), [a, b, c, d] = caixa([maior]);
  const juntos = aneis.filter(r => r.some(([x, y]) => x > a - perto && x < c + perto && y > b - perto && y < d + perto));
  return { aneis: juntos, maior, caixa: caixa([maior]), caixaToda: caixa(juntos) };
}
function medida() {
  const [c, x] = novaTela(32, 32); x.drawImage(tela, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data, n = d.length / 4; let s = 0, s2 = 0;
  for (let i = 0; i < d.length; i += 4) { const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; s += l; s2 += l * l; }
  const luz = s / n; return { luz: +luz.toFixed(4), contraste: +Math.sqrt(Math.max(0, s2 / n - luz * luz)).toFixed(4) };
}
/** Liga o palco ao Estúdio. `extra` vai junto no ctx da cena. `montar(cena)` recebe o que criar(ctx) devolveu e entrega desenha(t) → { camadas, avisos }. */
export function abrir(montar, extra = {}) {
  const palco = { cfg, erro: null };
  palco.pronto = (async () => {
    const mod = await import('/cena.js');
    if (typeof mod.criar !== 'function') throw new Error('a cena.js precisa exportar a função criar(ctx)');
    await Promise.all([document.fonts.load('700 80px Caveat'), document.fonts.load('400 80px Caveat')]);
    const desenha = await montar(await mod.criar({ ...extra, largura: L, altura: A, duracao: D, fps }));
    palco.quadro = async (t, { medir = false } = {}) => { const r = desenha(t); return { splats: 0, triangulos: 0, camadas: r.camadas, ...(medir ? { ...medida(), avisos: r.avisos || [] } : {}) }; };
    return true;
  })().catch(e => { palco.erro = String(e?.stack || e); throw e; });
  window.__palco = palco;
  if (!new URLSearchParams(location.search).has('render')) palco.pronto.then(() => { const ini = performance.now(), v = () => { palco.quadro(((performance.now() - ini) / 1000) % D); requestAnimationFrame(v); }; v(); }, () => {});
}
export function exige(erros) { if (erros.length) throw new Error(`o filme tem ${erros.length} erro(s): ${erros.slice(0, 12).join(' · ')}`); }
