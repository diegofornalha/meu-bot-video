// Quantos motores de estilo (e cenários) o Estúdio monta ao mesmo tempo, e quem sai da fila quando abre vaga.
// Parte pura, sem disco nem processo: o pagina/server.mjs usa, o pagina/vagas.test.mjs prova.

/** O limite de montagens simultâneas: de 1 a 3; sem valor (ou valor sem sentido), 2. */
export function limite(valor) {
  const n = Math.round(Number(valor));
  return valor === null || valor === undefined || valor === '' || !Number.isFinite(n) || n < 1 ? 2 : Math.min(3, n);
}
/** A fila em ordem de chegada: [{ slug, pedidoEm }], o pedido mais antigo primeiro. */
export const emOrdem = fila => [...fila].sort((a, b) => (a.pedidoEm || 0) - (b.pedidoEm || 0));
/** Quem sai da fila agora: os mais antigos, até encher as vagas (lim − ativos). Devolve os slugs, em ordem. */
export const quemEntra = (fila, ativos, lim) => emOrdem(fila).slice(0, Math.max(0, lim - ativos)).map(x => x.slug);
/** Quantos estão na frente de um slug: os que estão em produção mais os que chegaram antes dele na fila. */
export function naFrente(fila, slug, ativos) { const i = emOrdem(fila).findIndex(x => x.slug === slug); return i < 0 ? 0 : ativos + i; }
/** O texto da fase de quem espera. */
export const faseDaFila = n => n <= 0 ? 'na fila: começa em instantes' : `na fila (${n} ${n === 1 ? 'montagem' : 'montagens'} na frente)`;
/** Lê o arquivo da fila (fila.json); o que não for uma lista de { slug, pedidoEm } válida vira lista vazia. */
export function lerFila(texto) {
  let j; try { j = JSON.parse(texto); } catch { return []; }
  if (!Array.isArray(j)) return [];
  const vistos = new Set();
  return emOrdem(j.filter(x => x && typeof x.slug === 'string' && /^[a-z0-9-]{1,80}$/.test(x.slug) && !vistos.has(x.slug) && vistos.add(x.slug)).map(x => ({ slug: x.slug, pedidoEm: Number(x.pedidoEm) || 0 })));
}
