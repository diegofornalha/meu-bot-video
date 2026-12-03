#!/usr/bin/env node
// Os olhos do agente que escreve o roteiro: lê e fotografa a janela do app meu-bot e, se pedir, faz uma ação antes
// (abrir página, clicar, tecla). Nunca clica em ação que apaga, sai, envia ou desliga (`acaoPerigosa`): o app é o de
// verdade, com as contas e as máquinas da pessoa.
//   node tela/olhar.mjs <app> [--pagina modulos] [--clicar "Texto do botão"] [--tecla esc] [--foto /abs/arquivo.png]
// Escreve o texto da janela e os elementos numerados (ui_ler); com --foto, grava a imagem para o agente olhar (Read).
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
import { controle } from './controle.mjs';

/** Rótulos que nunca são clicados pelo Estúdio (sair, remover, apagar, enviar, desligar, pagar…). */
export const PERIGO = /\b(sair|remover|apagar|excluir|deletar|desligar|desconectar|desinstalar|enviar|publicar|pagar|assinar|comprar|resetar|redefinir|limpar|encerrar|revogar|cancelar assinatura|esquecer|trocar conta|logout|delete|remove|sign out|send)\b/i;
export const acaoPerigosa = rotulo => PERIGO.test(String(rotulo || ''));
/** Rótulos que deixam o app diferente depois da gravação (criam conversa, renomeiam, pulam o tour): nem para olhar nem no roteiro. */
export const MUDA = /^\s*(novo|nova|criar|adicionar|duplicar|renomear|ignorar|pular|fixar|arquivar|marcar)\b|\b(ignorar|pular)\b/i;
export const mudaOApp = rotulo => MUDA.test(String(rotulo || ''));

/** O rótulo do elemento `n` na última leitura (ui_ler devolve "n. [tipo] rótulo"). */
export async function rotuloDe(c, maquina, alvo) {
  if (alvo.texto) return alvo.texto;
  const l = await c.chama('ui_ler', { maquina });
  if (alvo.n) { const e = (l.elements || []).find(x => x.startsWith(`${alvo.n}. `)); return e ? e.replace(/^\d+\. \[[^\]]*\] /, '') : ''; }
  return alvo.seletor || '';
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const a = process.argv.slice(2), app = a[0], op = k => { const i = a.indexOf(k); return i > 0 ? a[i + 1] : null; };
  if (!app) { console.error('uso: node tela/olhar.mjs <app> [--maquina local] [--pagina p] [--clicar texto] [--tecla esc] [--foto arquivo.png]'); process.exit(2); }
  const maquina = op('--maquina') || 'local';
  try {
    const c = controle(app);
    await c.chama('janela_abrir', { maquina });
    if (op('--pagina')) await c.chama('pagina_abrir', { maquina, pagina: op('--pagina') });
    if (op('--clicar')) {
      const alvo = /^\d+$/.test(op('--clicar')) ? { n: Number(op('--clicar')) } : { texto: op('--clicar') };
      const rot = await rotuloDe(c, maquina, alvo);
      if (acaoPerigosa(rot)) throw new Error(`não clico em "${rot}": é uma ação que muda a conta ou apaga algo; escolha outro caminho`);
      if (mudaOApp(rot)) throw new Error(`não clico em "${rot}" só para olhar: muda o estado do app (cria, renomeia, pula o tour) e a gravação herda`);
      await c.chama('ui_clicar', { maquina, ...alvo });
    }
    if (op('--tecla')) await c.chama('ui_tecla', { maquina, tecla: op('--tecla') });
    await new Promise(r => setTimeout(r, 600));
    const l = await c.chama('ui_ler', { maquina });
    console.log(`# ${l.title}\n\n${String(l.text || '').slice(0, 6000)}\n\n## elementos\n${(l.elements || []).slice(0, 150).join('\n')}`);
    if (op('--foto')) { fs.writeFileSync(op('--foto'), await c.imagem({ maquina })); console.log(`\nfoto: ${op('--foto')}`); }
  } catch (e) { console.error(e.message); process.exit(1); }
}
