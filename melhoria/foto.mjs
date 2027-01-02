// As fotos que o agente tira enquanto faz um efeito. Roda na pasta da cena, pelo foto.mjs que o Estúdio põe lá:
//   node foto.mjs                 antes | depois, no instante da comparação (fotos/comparar.jpg)
//   node foto.mjs --t 2,5.5       idem, em até 4 instantes (uma linha por instante)
//   node foto.mjs --t 2 --grande  só o depois, em tamanho real (fotos/depois-2_00.png)
import fs from 'node:fs'; import path from 'node:path';
import { montarFolha } from '../generativo/quadro.mjs';
import { abrir, configDoPalco, fotoOriginal, julgar } from './palco.mjs';

export function lerArgs(args, p) {
  const i = args.indexOf('--t'), l = i < 0 ? [p.instante || 0] : String(args[i + 1] ?? '').split(',').map(Number);
  if (!l.length || l.length > 4 || l.some(x => !Number.isFinite(x) || x < 0 || x > p.duracao)) throw new Error(`--t leva de 1 a 4 instantes entre 0 e ${p.duracao} s, separados por vírgula`);
  return { instantes: l, grande: args.includes('--grande') };
}

async function main() {
  const pasta = process.cwd(), p = JSON.parse(fs.readFileSync(path.join(pasta, '..', 'projeto.json'), 'utf8')), n = p.atual;
  if (!n) throw new Error('nenhum efeito em construção neste projeto');
  const { instantes, grande } = lerArgs(process.argv.slice(2), p), destino = path.join(pasta, 'fotos'), nome = t => t.toFixed(2).replace('.', '_');
  const feitos = p.efeitos.filter(e => e.estado === 'feito'), antes = feitos.filter(e => e.ligado && e.n !== n).map(e => e.n);
  const a = await abrir({ pasta, cfg: configDoPalco(p, { efeitos: [...feitos.map(e => e.n), n] }) });
  try {
    const arquivos = [], ligado = [], desligado = [], fotos = [];
    for (const t of instantes) {
      const A = path.join(destino, `antes-${nome(t)}.png`), D = path.join(destino, `depois-${nome(t)}.png`);
      await a.foto(t, antes, A); await a.palco(`p.guardar('antes')`);
      const d = await a.foto(t, [...antes, n], D), m = await a.palco(`await p.comparar('antes')`); fotos.push(d); ligado.push({ t, ...m }); arquivos.push(A, D);
      if (fs.existsSync(path.join(pasta, fotoOriginal(t)))) { await a.foto(t, []); desligado.push({ t, ...await a.palco(`await p.comparar(${JSON.stringify(fotoOriginal(t))})`) }); }
      console.log(`${t.toFixed(2)} s  mudou ${(m.parte * 100).toFixed(1)} % da tela  luz ${d.luz.toFixed(3)}${grande ? `  → fotos/depois-${nome(t)}.png` : ''}`);
    }
    const mede = async l => { await a.palco(`p.escolher(${JSON.stringify(l)})`); return a.palco(`await p.medir(${instantes[0]}, 20)`, { prazo: 120000 }); };
    const ma = await mede(antes), md = await mede([...antes, n]); console.log(`tempo por quadro: antes ${ma.ms} ms, depois ${md.ms} ms`);
    if (!grande) { const f = montarFolha(arquivos, path.join(destino, 'comparar.jpg'), { larguraDoQuadro: p.largura >= p.altura ? 900 : 540, colunas: 2 }); console.log(f.ok ? '→ fotos/comparar.jpg (à esquerda antes, à direita depois)' : `ERRO ao montar a comparação: ${f.erro}`); for (const x of arquivos) fs.rmSync(x, { force: true }); }
    const problemas = julgar({ n, erros: a.erros, ligado, desligado, camera: await a.palco('p.cameraMexida()'), fotos });
    for (const x of problemas) console.log(`PROBLEMA: ${x}`);
    if (!problemas.length) console.log('sem erro na página; agora leia a imagem e olhe'); process.exitCode = problemas.length ? 3 : 0;
  } finally { a.fecha(); }
}
if (process.env.MBV_MELHORIA === '1') main().catch(e => { console.log(`ERRO: ${e.message}`); process.exitCode = 3; }).finally(() => setTimeout(() => process.exit(), 500));
