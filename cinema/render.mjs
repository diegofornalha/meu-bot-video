// O quadro de teste, a estimativa e o teto de tempo, o render do clipe (retomável) e o MP4 do Estúdio de cinema.
import fs from 'node:fs'; import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { rodarPalco } from './blender.mjs';

export const AMOSTRAS = { padrao: 64, minimo: 12 };
/** O quadro de teste é um só, e os outros quadros e o resto da máquina variam: a estimativa leva esta folga. */
export const FOLGA = 1.2;
/** Minutos que o clipe deve levar, pelo tempo de um quadro. */
export const estimativaMin = (segundosPorQuadro, quadros) => +(segundosPorQuadro * quadros * FOLGA / 60).toFixed(1);

/** Formato do clipe: lados pares (o H.264 em yuv420p exige) e quadros inteiros. */
export function acertaCfg({ largura, altura, fps = 30, duracao }) {
  const par = v => Math.max(2, Math.round(Number(v) / 2) * 2);
  const c = { largura: par(largura), altura: par(altura), fps: Math.min(60, Math.max(1, Math.round(Number(fps) || 30))), duracao: Math.max(0.5, Number(duracao) || 0) };
  c.quadros = Math.max(1, Math.round(c.duracao * c.fps)); c.duracao = c.quadros / c.fps;
  return c;
}

/**
 * Quanto o clipe vai levar e com quantas amostras cabe no teto. O tempo de um quadro cresce quase em linha com as
 * amostras: se a estimativa passa do teto, as amostras caem na mesma proporção (até o mínimo).
 * Devolve { minutos, amostras, reduziu, cabe }.
 */
export function orcamento({ segundosPorQuadro, quadros, amostras, tetoMin }) {
  const min = s => estimativaMin(s, quadros), teto = Math.max(1, Number(tetoMin) || 30);
  if (min(segundosPorQuadro) <= teto) return { minutos: min(segundosPorQuadro), amostras, reduziu: false, cabe: true };
  const novas = Math.max(AMOSTRAS.minimo, Math.floor(amostras * teto / min(segundosPorQuadro)));
  const s = segundosPorQuadro * novas / amostras;
  return { minutos: min(s), amostras: novas, reduziu: novas < amostras, cabe: min(s) <= teto * 1.15 };
}

/** O quadro de teste, na qualidade do clipe. Dois quadros: o primeiro paga a abertura do Blender, o segundo mede. */
export async function quadroDeTeste({ cena, cfg, instante, destino, amostras, sinal = null }) {
  fs.mkdirSync(destino, { recursive: true });
  const outro = instante > cfg.duracao / 2 ? Math.max(0, instante - 1) : Math.min(cfg.duracao, instante + 1);
  const r = await rodarPalco({ cena, modo: 'teste', instantes: [outro, instante], saida: destino, prefixo: 'teste', amostras, escala: 100 }, { sinal });
  if (r.erro || r.quadros.length < 2) throw new Error(r.erro || 'o Blender não gravou o quadro de teste');
  const [aquece, q] = r.quadros; if (aquece.arquivo !== q.arquivo) fs.rmSync(aquece.arquivo, { force: true });
  return { arquivo: q.arquivo, segundosPorQuadro: q.segundos, luz: q.luz, contraste: q.contraste, problemas: r.problemas };
}

const nomeDoQuadro = n => `${String(n).padStart(5, '0')}.png`;
/** Os quadros (1…n) que ainda não estão no disco. */
export const quadrosQueFaltam = (pasta, quadros) => Array.from({ length: quadros }, (_, i) => i + 1).filter(n => { try { return fs.statSync(path.join(pasta, nomeDoQuadro(n))).size === 0; } catch { return true; } });

/**
 * Renderiza os quadros que faltam em `pasta` (o que já está lá fica: é assim que um render interrompido continua).
 * Devolve { feitos, segundos }. Lança se a cena deu erro ou sobrou quadro sem gravar.
 */
export async function renderizar({ cena, cfg, pasta, amostras, sinal = null, log = () => {}, aoAbrir = null }) {
  fs.mkdirSync(pasta, { recursive: true });
  // o último quadro gravado antes de uma interrupção pode ter ficado pela metade: ele é refeito
  const feitosAntes = fs.readdirSync(pasta).filter(n => /^\d{5}\.png$/.test(n)).sort();
  if (feitosAntes.length && feitosAntes.length < cfg.quadros) fs.rmSync(path.join(pasta, feitosAntes[feitosAntes.length - 1]), { force: true });
  const falta = quadrosQueFaltam(pasta, cfg.quadros), ja = cfg.quadros - falta.length;
  if (!falta.length) return { feitos: 0, segundos: 0 };
  if (ja) log(`retomando o render: ${ja} de ${cfg.quadros} quadros já estavam prontos`);
  const ini = Date.now(); let feitos = 0, ultimo = 0;
  const r = await rodarPalco({ cena, modo: 'render', saida: pasta, amostras, escala: 100, de: falta[0], ate: falta[falta.length - 1] }, {
    sinal, aoAbrir, aCada: () => { feitos++; if (Date.now() - ultimo > 4000) { ultimo = Date.now(); const resta = (falta.length - feitos) * ((Date.now() - ini) / 1000 / feitos); log(`render: ${ja + feitos} de ${cfg.quadros} quadros (faltam cerca de ${resta > 90 ? `${Math.round(resta / 60)} min` : `${Math.round(resta)} s`})`); } },
  });
  if (sinal?.aborted) throw new Error('interrompido');
  if (r.erro) throw new Error(`o render parou: ${r.erro}`);
  const sobrou = quadrosQueFaltam(pasta, cfg.quadros);
  if (sobrou.length) throw new Error(`o render terminou sem ${sobrou.length} quadro(s): ${sobrou.slice(0, 5).join(', ')}`);
  return { feitos, segundos: (Date.now() - ini) / 1000 };
}

/** Junta os quadros num MP4. */
export function montarVideo({ pasta, cfg, saida }) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(cfg.fps), '-start_number', '1', '-i', path.join(pasta, '%05d.png'), '-frames:v', String(cfg.quadros),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', saida], { encoding: 'utf8' });
  if (r.status !== 0 || !fs.existsSync(saida)) throw new Error(`o ffmpeg não montou o vídeo: ${(r.stderr || r.error?.message || '').slice(-300)}`);
}

/** Folha de contato do clipe pronto: 8 quadros em 4 × 2 (deitado) ou 8 × 1. */
export function folha(video, destino, { duracao, deitado = false }) {
  const [c, l] = deitado ? [4, 2] : [8, 1];
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', `fps=${(c * l / duracao).toFixed(4)},scale=${deitado ? 480 : 200}:-2,tile=${c}x${l}:padding=6:color=0x202020`, '-frames:v', '1', '-q:v', '3', destino], { encoding: 'utf8' });
  return r.status === 0 && fs.existsSync(destino);
}

/** O que o ffprobe diz do vídeo: { largura, altura, segundos, mb }. Lança se o arquivo não abre. */
export function medir(video) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration,size', '-of', 'json', video], { encoding: 'utf8' });
  let j = {}; try { j = JSON.parse(r.stdout || '{}'); } catch {}
  const s = j.streams?.[0] || {}, dur = Number(j.format?.duration);
  if (!(dur > 0)) throw new Error('o vídeo não abre (ffprobe)');
  return { largura: s.width, altura: s.height, segundos: +dur.toFixed(2), mb: +(Number(j.format?.size) / 1048576).toFixed(1) };
}
