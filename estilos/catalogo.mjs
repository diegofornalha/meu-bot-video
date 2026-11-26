// Gera estilos/catalogo.json a partir dos estilos do lemo-opuscar (styles/*/style.json) + o cartoon-3d próprio.
// Rode de novo quando o lemo-opuscar ganhar estilos: node estilos/catalogo.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, '..');
const CFG = JSON.parse(fs.readFileSync(path.join(RAIZ, 'config.json'), 'utf8'));
const LEMO = CFG.lemo.replace(/^~/, process.env.HOME), DIR = path.join(LEMO, 'styles');
const FORA = new Set(['comic-history', 'manga-panels', 'text-flash-cuts']);   // pedem geração de imagem
const CAT = { '3D & Miniature': '3D e miniatura', 'Light & Lines': 'Luz e linhas', 'Painting & Illustration': 'Pintura e ilustração',
  'Line Diagrams': 'Diagramas de linha', 'Screens & Interfaces': 'Telas e interfaces', 'Data & Maps': 'Dados e mapas',
  'Instruments & Evidence': 'Instrumentos e provas', 'Traditional Crafts': 'Artesanato tradicional', 'Print & Printmaking': 'Impressão e gravura',
  'Edit & Documentary': 'Edição e documentário', 'Graphic & Type': 'Gráfico e tipografia', 'Sketch & Board': 'Esboço e quadro',
  'Cartoons': 'Desenho animado', 'Film & Tape': 'Película e fita', 'Games': 'Jogos' };
const lista = [{ slug: 'cartoon-3d', nome: 'Cartoon 3D', categoria: 'Desenho animado', linha: 'Personagens 2D cabeça-de-feijão num escritório 3D com contorno de tinta (o estilo dos vídeos v8–v12).', usos: ['Mostrar a dor do dono e a virada com os agentes'], fonte: 'meu-bot-video' }];
for (const slug of fs.readdirSync(DIR).sort()) {
  const f = path.join(DIR, slug, 'style.json'); if (slug.startsWith('_') || FORA.has(slug) || !fs.existsSync(f)) continue;
  const s = JSON.parse(fs.readFileSync(f, 'utf8')); if (s.needs?.length) continue;
  lista.push({ slug, nome: s.en, categoria: CAT[s.category_en] || s.category_en, linha: s.line, usos: s.uses || [], num: s.num, fonte: 'lemo-opuscar' });
}
fs.writeFileSync(path.join(AQUI, 'catalogo.json'), JSON.stringify(lista, null, 1));
console.log(`catalogo.json: ${lista.length} estilos (${lista.length - 1} do lemo-opuscar + cartoon-3d)`);
