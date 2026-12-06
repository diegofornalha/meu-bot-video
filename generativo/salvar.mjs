// Nomes de arquivo para quem baixa ou salva um vídeo do Estúdio generativo numa pasta.
import fs from 'node:fs'; import path from 'node:path';

export const slug = t => String(t || 'video').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'video';

/** O nome de arquivo de um vídeo ou da folha dele, para quem baixa: título legível, versão e extensão. */
export function nomeParaSalvar(p, oQue, versao = p.versao) {
  const base = slug(p.titulo || p.pedido);
  return oQue === 'folha' ? `${base}-quadros.jpg` : `${base}-v${versao || 1}.mp4`;
}
/** Um caminho que ainda não existe na pasta: nome.ext, nome-2.ext, nome-3.ext… */
export function caminhoLivre(pasta, nome) {
  const ext = path.extname(nome), base = nome.slice(0, nome.length - ext.length);
  for (let i = 1; ; i++) { const f = path.join(pasta, i === 1 ? nome : `${base}-${i}${ext}`); if (!fs.existsSync(f)) return f; }
}
