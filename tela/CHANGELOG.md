# Changelog do Vídeo de tela

Mesmo formato do CHANGELOG.md da raiz (o do Vídeo cartoon). A versão vale aqui, no `modulos.json` (módulo
`video-tela`) e na marca `tela-v<versão>` do git.

## 0.1.3 — 2026-12-03

### Corrigido
- A página do Estúdio de tela volta sozinha se cair, em vez de ficar fora até alguém desligar e ligar o módulo.

## 0.1.2 — 2026-12-03

### Corrigido
- Um "null" solto aparecia ao lado de "Olhar lançamentos agora" quando o vigia não tinha erro.

## 0.1.1 — 2026-12-03

### Corrigido
- O Estúdio de tela não subia quando o módulo ficava numa pasta com espaço no caminho (o app guarda os módulos em
  "Application Support"). A checagem agora sobe o Estúdio numa pasta assim antes de cada PR entrar.

## 0.1.0 — 2026-12-03

### Novo
- Módulo "Vídeo de tela": o passo a passo de cada novidade do meu-bot, gravado nas telas do próprio app.
- Vigia de lançamentos: a cada staging novo do meu-bot (com o app deste Mac já atualizado), cada novidade vira um
  projeto; o agente olha o app e escreve o roteiro (ou diz por que a novidade não aparece nas telas), e a gravação sai
  sozinha (opção "Gravar sozinho").
- Gravação pelo controle remoto do app (`print_janela`, sem permissão de Gravação de Tela), com ritmo, zooms e textos
  pelas regras do OpenScreen; revisão de privacidade que desfoca e-mail, nome e token; montagem e exportação pelo
  OpenScreen 2.4.0 instalado da release oficial.
- O Estúdio nunca clica em Sair, Remover, Apagar, Enviar, Desligar e afins.
- Formatos: passo a passo (formato da janela, 1080p), Reels (9:16) e PR (16:9, 720p, até 10 MB).
- O que vinha do repositório do OpenScreen ficou aqui: `tela/REGRAS.md`, `tela/OPENSCREEN.md`, `tela/captura.mjs`
  (adaptado do capture.mjs), licença em `tela/LICENCA-OPENSCREEN.md`.
