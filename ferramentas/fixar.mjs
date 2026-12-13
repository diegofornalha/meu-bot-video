#!/usr/bin/env node
// Fixa cada entrada `repo` do modulos.json no commit da marca mais nova (`<id>-v<versão>`) do repositório do módulo.
// É assim que uma versão nova de um módulo chega a quem usa o produto: a marca sai no repositório dele, e uma PR aqui
// troca o commit.
//   node ferramentas/fixar.mjs            troca no modulos.json o que mudou e diz o quê
//   node ferramentas/fixar.mjs --check    só mostra (sai com 1 se há o que trocar)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marcaMaisNova, marcasDoRepo, rotuloRepo } from './manifesto.mjs';

const ARQ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'modulos.json');
const raw = JSON.parse(fs.readFileSync(ARQ, 'utf8'));
let trocas = 0, falhas = 0;
for (const m of raw.modulos) {
  if (m.repo === undefined) continue;
  const nome = rotuloRepo(m.repo), r = marcasDoRepo(m.repo);
  const nova = r.falha === undefined && typeof m.id === 'string' ? marcaMaisNova(r.marcas, m.id) : null;
  if (nova === null) { falhas++; console.log(`ERRO ${nome}: ${r.falha ?? `sem marca ${m.id}-v<versão>`}`); continue; }
  if (m.commit === nova.commit) { console.log(`ok   ${nome}: já está na ${nova.marca}`); continue; }
  console.log(`troca ${nome}: ${m.commit ? m.commit.slice(0, 7) : 'sem commit'} → ${nova.commit.slice(0, 7)} (${nova.marca})`);
  m.commit = nova.commit; trocas++;
}
const soMostra = process.argv.includes('--check');
if (trocas > 0 && !soMostra) fs.writeFileSync(ARQ, `${JSON.stringify(raw, null, 2)}\n`);
process.exit(falhas > 0 || (soMostra && trocas > 0) ? 1 : 0);
