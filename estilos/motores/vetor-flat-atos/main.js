// Motor do estilo (contrato em estilos/CONTRATO.md). Cena em SVG + morphs do flubber, feita pelo Grok Bot (box) e
// adaptada ao contrato: lê ./roteiro.json (funciona sem ele), carrega scene.js, espera as fontes e expõe
// window.DUR, window.render(t) (função pura de t) e window.READY.
const RT = await fetch('./roteiro.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}));
window.ROTEIRO = RT;
await new Promise((ok, falha) => {
  const s = document.createElement('script'); s.src = './scene.js'; s.onload = ok;
  s.onerror = () => falha(new Error('não carreguei scene.js')); document.body.appendChild(s);
});
await document.fonts.ready;
export const DUR = 120;
window.DUR = DUR;
window.render = t => window.renderAt(Math.max(0, Math.min(DUR - 1 / 30, Number(t) || 0)));
window.render(0);
window.READY = true;
