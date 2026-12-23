// A conta do motor Mapa animado, sem nada de tela: a câmera, a projeção, a conferência do filme que a cena devolve e o
// corte das legendas. O desenho está em palco-mapa.js; o contrato da cena, em generativo/CONTRATO-MAPA.md.
export const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mistura = (a, b, u) => a + (b - a) * u;
/** Parte e chega devagar (5º grau: sem tranco nas pontas). */
export const suave = u => { u = limita(u); return u * u * u * (u * (u * 6 - 15) + 10); };
export const chega = u => 1 - (1 - limita(u)) ** 3;

/** Número ao acaso que se repete: o mesmo n dá sempre o mesmo valor de 0 a 1. */
export function acaso(n) {
  let a = (Math.imul(Math.floor(n * 1000) ^ 0x5bd1e995, 0x9E3779B1)) >>> 0;
  a = Math.imul(a ^ (a >>> 15), a | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61); return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}

// ——— câmera ———
export const VAO_MIN = 18;
/** O maior vão que ainda cabe no mapa sem mostrar a borda de cima ou a de baixo. */
export const vaoMaximo = (largura, altura) => 160 * Math.min(largura, altura) / altura;

/**
 * A câmera no instante t. `chaves` em ordem de t. `vao` = graus de longitude no lado menor do quadro. Com `corre: s`, a
 * viagem até a chave leva s segundos e termina no t dela; sem ele, ocupa o intervalo todo. Viagem longa abre o plano no
 * meio do caminho. Nunca para de todo: há uma deriva lenta por cima.
 */
export function cameraEm(chaves, t, { largura, altura }) {
  let i = 0; while (i < chaves.length - 1 && t >= chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[i + 1] || a, dura = b === a ? 1 : Math.min(b.corre || Infinity, b.t - a.t);
  const u = b === a ? 0 : suave((t - (b.t - dura)) / dura);
  const longe = Math.hypot(b.lon - a.lon, b.lat - a.lat) / Math.max(a.vao, b.vao);
  const abre = 1 + limita((longe - 0.5) * 0.35, 0, 0.6) * Math.sin(Math.PI * u);
  let vao = Math.exp(mistura(Math.log(a.vao), Math.log(b.vao), u)) * abre * (1 + 0.012 * Math.sin(t * 0.31 + 1));
  vao = limita(vao, VAO_MIN, vaoMaximo(largura, altura));
  const giro = (mistura(a.giro || 0, b.giro || 0, u) + 0.4 * Math.sin(t * 0.23)) * Math.PI / 180;
  const k = Math.min(largura, altura) / vao;   // pixels por grau
  // meia altura do quadro em graus, já com o canto que o giro levanta: a latitude fica onde a borda do mapa não aparece
  const meia = (altura / 2 * Math.cos(giro) + largura / 2 * Math.abs(Math.sin(giro))) / k, folga = Math.max(0, 90 - meia);
  return {
    lon: mistura(a.lon, b.lon, u) + vao * 0.005 * Math.sin(t * 0.41),
    lat: limita(mistura(a.lat, b.lat, u) + vao * 0.004 * Math.sin(t * 0.33 + 2), -folga, folga),
    vao, giro, k,
  };
}
/** De [lon, lat] para o pixel do quadro. `perto` = a longitude que decide de que lado do mapa o ponto cai (a dele, se faltar). */
export function projeta(cam, lon, lat, { largura, altura }, perto = lon) {
  const volta = Math.round((cam.lon - perto) / 360) * 360, x = (lon + volta - cam.lon) * cam.k, y = (cam.lat - lat) * cam.k;
  const c = Math.cos(cam.giro), s = Math.sin(cam.giro);
  return [largura / 2 + x * c - y * s, altura / 2 + x * s + y * c];
}

// ——— legendas ———
/** Cada frase vira pedaços de 2 a 4 palavras; o tempo de cada um segue o tamanho dele. */
export function cortarLegendas(legendas, porVez = 3) {
  const sai = [];
  for (const [de, ate, frase] of legendas) {
    const p = frase.trim().split(/\s+/), grupos = [];
    for (let i = 0; i < p.length; i += porVez) grupos.push(p.slice(i, i + porVez).join(' '));
    if (porVez > 1 && grupos.length > 1 && !grupos.at(-1).includes(' ')) { const fim = grupos.pop(); grupos[grupos.length - 1] += ` ${fim}`; }
    const peso = g => g.length + 3, total = grupos.reduce((s, g) => s + peso(g), 0); let t = de;
    for (const g of grupos) { const d = (ate - de) * peso(g) / total; sai.push({ de: t, ate: t + d, texto: g }); t += d; }
  }
  return sai;
}

// ——— conferência do que a cena devolve ———
const NUM = v => typeof v === 'number' && Number.isFinite(v);
const COR = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const PONTO = v => Array.isArray(v) && v.length === 2 && v.every(NUM) && Math.abs(v[0]) <= 360 && Math.abs(v[1]) <= 90;
/** O que cada camada exige além de `de`. "lugar" = lon e lat; "tela" = lon e lat, ou x e y de 0 a 1. */
export const CAMADAS = {
  mancha: { lugar: 1, nums: ['rx', 'ry'], cor: 1 }, pais: { nome: 1, cor: 1 }, vento: { sai: 1 }, seta: { sai: 1 }, rota: { pontos: 1 },
  anel: { lugar: 1 }, pulso: { lugar: 1 }, icone: { tela: 1, textos: ['emoji'] }, nome: { lugar: 1, textos: ['texto'] },
  titulo: { textos: ['texto'] }, contador: { nums: ['valor'] }, clima: { modo: 1 }, fonte: { textos: ['texto'] },
};
/** Confere e arruma o filme. Lança um erro só, com tudo o que achou, para o agente corrigir de uma vez. */
export function acertaFilme(f, { paises }) {
  const erros = [], e = m => erros.push(m);
  if (!f || typeof f !== 'object') throw new Error('criar(ctx) precisa devolver { camera, camadas, legendas }');
  const camera = (Array.isArray(f.camera) ? f.camera : []).slice().sort((a, b) => a.t - b.t);
  if (!camera.length) e('camera: falta pelo menos uma chave { t, lon, lat, vao }');
  camera.forEach((c, i) => {
    for (const k of ['t', 'lon', 'lat', 'vao']) if (!NUM(c[k])) e(`camera[${i}]: ${k} precisa ser número`);
    if (NUM(c.vao) && c.vao < VAO_MIN) e(`camera[${i}]: vao ${c.vao} é perto demais, o mapa borra (mínimo ${VAO_MIN})`);
    if (i && Math.abs(c.lon - camera[i - 1].lon) > 180) e(`camera[${i}]: de lon ${camera[i - 1].lon} para ${c.lon} a câmera dá a volta no mundo; some ou tire 360`);
  });
  const camadas = Array.isArray(f.camadas) ? f.camadas : []; if (!camadas.length) e('camadas: a lista está vazia');
  camadas.forEach((c, i) => {
    const r = CAMADAS[c?.tipo], onde = `camadas[${i}] (${c?.tipo})`;
    if (!r) return e(`${onde}: tipo desconhecido; existem ${Object.keys(CAMADAS).join(', ')}`);
    if (!NUM(c.de)) e(`${onde}: falta "de" (segundos)`);
    if (c.ate !== undefined && !(c.ate > c.de)) e(`${onde}: "ate" tem de vir depois de "de"`);
    const lugar = PONTO([c.lon, c.lat]);
    if (r.lugar && !lugar) e(`${onde}: faltam lon e lat`);
    if (r.tela && !lugar && !(NUM(c.x) && NUM(c.y))) e(`${onde}: diga lon e lat, ou x e y de 0 a 1`);
    for (const k of r.nums || []) if (!NUM(c[k])) e(`${onde}: ${k} precisa ser número`);
    for (const k of r.textos || []) if (!String(c[k] ?? '').trim()) e(`${onde}: falta ${k}`);
    if (r.cor && !COR(c.cor)) e(`${onde}: cor em #rrggbb`);
    for (const k of ['cor', 'brilho']) if (c[k] !== undefined && !COR(c[k])) e(`${onde}: ${k} em #rrggbb`);
    if (r.nome) { const ns = [].concat(c.nome ?? []); if (!ns.length) e(`${onde}: falta nome`); for (const n of ns) if (!paises[n]) e(`${onde}: não conheço o país "${n}"; os nomes estão em base/mapa/paises.txt`); }
    if (r.sai && !(PONTO(c.sai) && PONTO(c.chega))) e(`${onde}: sai e chega são [lon, lat]`);
    if (r.pontos && !(Array.isArray(c.pontos) && c.pontos.length > 1 && c.pontos.every(PONTO))) e(`${onde}: pontos é uma lista de dois ou mais [lon, lat]`);
    if (r.modo && !['escuro', 'quente', 'frio'].includes(c.modo)) e(`${onde}: modo é escuro, quente ou frio`);
    if (c.vai && !(NUM(c.vai.de) && c.vai.dura > 0)) e(`${onde}: vai precisa de { de, dura, … }`);
  });
  const legendas = Array.isArray(f.legendas) ? f.legendas : [];
  legendas.forEach((l, i) => { if (!(Array.isArray(l) && NUM(l[0]) && l[1] > l[0] && String(l[2] || '').trim())) e(`legendas[${i}]: o formato é [de, ate, 'frase']`); else if (i && l[0] < legendas[i - 1][1] - 1e-6) e(`legendas[${i}]: começa antes de a anterior terminar`); });
  if (erros.length) throw new Error(`o filme tem ${erros.length} erro(s): ${erros.slice(0, 12).join(' · ')}`);
  return { camera, camadas, legendas };
}
