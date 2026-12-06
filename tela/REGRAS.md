# Vídeo de tela: as regras

O passo a passo de cada novidade do meu-bot, gravado nas telas do próprio app. Estas regras vêm das skills do
OpenScreen (`openscreen-demo`, `-capture`, `-motion`, `-review`, `-sound`, `-deliver`, licença MIT,
`tela/LICENCA-OPENSCREEN.md`), conferidas na versão 2.4.0 e reescritas para o nosso caso. O que dá para medir está no
código (o arquivo vai entre parênteses); o resto é o que o agente segue ao escrever o roteiro e ao revisar.

## Roteiro

- **Uma mensagem.** Em uma frase: o que quem assiste precisa lembrar. Se não cabe numa frase, o roteiro ainda não existe.
- **Os primeiros 2,5 s mostram onde a novidade mora**, parados, com o título por cima (até 8 palavras). Sem tela de
  abertura, sem logo, sem cartão no fim.
- **Passo a passo: 2 a 6 passos, 15 a 90 s. Vídeo de PR: 1 a 3 passos, 10 a 30 s. Reels: 15 a 60 s** (`destinos.json`).
- **Cada passo é uma ação e um texto de até 6 palavras**, em português, no imperativo ("Abra as Configurações"). O vídeo
  roda sem som na maioria dos lugares: o texto conta a história.
- **O texto diz o que a tela mostra.** O nome de um botão é o que está escrito nele; nenhum número calculado, nenhum
  adjetivo que o app não usa.
- **O último passo segura o resultado 2 s** (`captura.mjs`, `RITMO.fim`).
- **Dado de verdade só o que não é pessoal.** Prefira telas sem e-mail, nome, token, conversa ou notificação. Quando a
  novidade mora numa tela assim (Configurações → Sua conta mostra o e-mail), a revisão avisa; o desfoque só entra com
  a opção "Desfocar dado pessoal" (`DESFOCAR`) ligada (ver Verificação).

## Captura (`captura.mjs`)

- O app é dirigido pelo controle remoto dele (`controle.mjs`): `pagina_abrir`, `ui_clicar`, `ui_digitar`, `ui_tecla`; a
  imagem vem do `print_janela` (por dentro do app: sem permissão de Gravação de Tela, ~30 a 45 imagens por segundo).
- A faixa de depuração do app sai durante a gravação e volta depois.
- `preparo`: ações feitas antes de gravar, para o vídeo já abrir no estado do primeiro passo.
- Ritmo: 2,6 s parado antes da primeira ação; o ponteiro leva 0,8 s até o alvo; cada resultado fica 1,3 s na tela;
  cliques a mais de 3 s um do outro (cada um ganha o seu zoom); 2 s parado no fim com o ponteiro estacionado no canto.
- Digitação entra de uma vez no campo (o `ui_digitar` põe o valor): texto curto.
- O ponto clicado vem do `ui_clicar` (`ponto: x, y, vw, vh`, meu-bot ≥ PR #588). App mais velho: o alvo sai da área
  que mudou na tela depois do clique; trocou a tela inteira, o clique fica sem zoom.
- A gravação vale mais que o conserto: passo que não aconteceu, tela errada ou dado pessoal na maior parte, grave de novo.

## Movimento (`edicao.mjs`, `planejarZooms`)

- Zoom de 1,5× (profundidade 2) mirando o clique; 1,25× quando ação e resultado ficam longe um do outro.
- Entra 0,5 s antes do clique e segura até 1,5 s depois do último clique do grupo, no mínimo 1,5 s.
- Cliques a menos de 3 s um do outro dividem um zoom. Nada de zoom nos 2,5 s iniciais nem no último 1 s.
- Pelo menos 1,5 s aberto entre dois zooms. Uns 2 a 3 zooms por 20 s; giro 3D no máximo uma vez por filme (não usamos).
- O movimento de entrada dura 0,6 s + 0,55 s × ln(escala) (0,82 s a 1,5×): o OpenScreen faz.

## Edição (`edicao.mjs`)

- Ordem: formato → zooms → cursor (`setPointerTrack`, que só acrescenta zoom onde não há) → título → textos → desfoques.
- Formato: o passo a passo fica no formato da janela do app (`auto`); Reels e PR em formato fixo, com
  `formatFollowCursor: false` (a janela inteira no quadro, não um recorte seguindo o cursor).
- Textos: no alto e ao centro (x 50, y 7), branco e negrito sobre a placa azul do meu-bot (`#2f6fed`), 56 no título e 40
  nos passos, animação `pop`; cada um fica pelo menos 1,6 s.

## Som (opcional)

- Um som de cada vez em primeiro plano. Música sob voz fica 6 a 12 dB abaixo. Final em cerca de −14 LUFS e pico até −1 dBTP.
- A narração, quando houver, vem da voz local do Estúdio (`pagina/voz.mjs`, Kokoro). Esta versão sai sem som: o texto na
  tela carrega o passo a passo.

## Verificação (`verificar.mjs` + o agente revisor)

1. **O filme inteiro numa folha** (24 quadros): cada passo acontece, uma vez, na ordem; algo muda pelo menos a cada 4 s;
   nenhum quadro preto ou tela de preparo sobrando.
2. **Título e textos**: legíveis, até 6 palavras (título até 8), fiéis ao que a tela mostra, sem cobrir a ação.
3. **Zooms**: no que muda, segurando ação e resultado, entrando antes da ação.
4. **Ponteiro e privacidade**: o ponteiro nunca em cima do texto que se lê. O vídeo sai **sem desfoque** (decisão do
   usuário em 6 dez 2026: a tarja atrapalhava mais do que protegia); o dado pessoal que a revisão vê (e-mail, nome, token,
   chave, caminho com nome de usuário, notificação) vira aviso do projeto (`desfoquesDoVideo`). Com a opção `DESFOCAR`
   ligada, cada um ganha um desfoque pelo tempo todo em que aparece, do tamanho do dado (as palavras, não a linha inteira), com a folga do `caixaDoDesfoque` (`edicao.mjs`). A revisão
   olha a captura a 1 quadro por segundo, não só a folha. A hora e o lugar de cada desfoque são acertados
   depois pela própria gravação (`desfoque-tempo.mjs`): a revisão diz qual é o dado, os quadros dizem quando ele está
   na tela e para onde vai quando ela rola. Na dúvida, a caixa da revisão fica.
5. **O arquivo exportado**: duração e tamanho dentro do destino (`destinos.json`), sem faixas de compressão.
- Passa quando uma volta inteira não acha defeito. O que não tem conserto vai para a tela com o segundo e o motivo.

## Entrega

- Cópia para a pasta de entregas do Estúdio (`config.json`, `entregas`). Nunca vai para o repositório.
- **Nada é publicado, comentado ou enviado sem o seu "sim" para aquela ação.** Para PR, o comando
  `gh pr comment <n> --body-file <texto> --attach <vídeo>` (gh ≥ 2.99) fica pronto na tela.
- Orçamentos: PR 10 MB (720p), README em GIF 5 MB, Reels/Shorts 9:16 1080p.
