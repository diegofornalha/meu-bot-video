# Contrato de um motor de estilo (meu-bot-video)

Um **motor** é uma pasta `estilos/motores/<slug>/` que transforma um `roteiro.json` num vídeo vertical do meu-bot num estilo
visual. É montado **uma vez** pelo agente e reutilizado em todos os vídeos desse estilo. O exemplo que já funciona é
`estilos/motores/cartoon-3d/` (leia o `main.js` e o `mix.py` dele para ver como o roteiro é lido e como o som é feito).

## Arquivos obrigatórios
| arquivo | o que é |
|---|---|
| `index.html` | página 1080×1920 (sem `<script>` externo: tudo local), carrega `main.js` como módulo |
| `main.js` | expõe `window.DUR` (segundos), `window.render(t)` (desenha o instante `t`, função pura de `t`) e `window.READY = true` quando fontes e recursos carregaram. Lê `./roteiro.json` com `fetch` e **funciona sem ele** (usa padrões), porque a conferência roda sem roteiro |
| `mix.py` | lê `roteiro.json` (se existir) e grava `out/mix.wav` (48 kHz, estéreo, duração = `DUR`): música de `~/.cache/huashu-motion/music/tracks/<id>.mp3` (licença livre) + efeitos sintetizados em numpy, amarrados aos mesmos tempos do `main.js`. Só usa `numpy` e `soundfile` |
| `estilo.json` | `{ slug, nome, pronto: false, criado, capacidades, roteiroExemplo, duracaoTipica, qa? }` (o servidor marca `pronto: true` depois de conferir; `qa` opcional, ver abaixo) |
| `poster.jpg` | um quadro representativo 540×960 |
| `CREDITS` | o aviso MIT da LemoLab se você adaptou código de `lemo-opuscar/styles/<slug>/demo/`; fontes e licenças usadas |

`capacidades` é um parágrafo (até ~1200 caracteres) dizendo **o que este motor sabe mostrar**: cenário(s), personagens, cenas
prontas da dor e da virada, o que dá para ligar e desligar. Ele entra no prompt de quem escreve as histórias, então seja concreto.
`roteiroExemplo` é o formato exato do `roteiro.json` deste motor, com descrições no lugar dos valores (veja o do cartoon-3d).

## O roteiro (base comum a todos os motores)
```json
{ "cenas": { "<cena-opcional>": true },
  "textos": { "ordem": "uma das frases do site (lista abaixo)", "...": "textos que aparecem DENTRO da cena" },
  "musica": { "dor": "<id da biblioteca>", "virada": "<id da biblioteca>" },
  "resumo": ["o que o espectador vê, uma linha por cena"],
  "naoDaAinda": ["o que a história pede e o motor não faz"] }
```
Campos a mais, próprios do estilo, são bem-vindos (cores, elenco, placas), sempre com padrão no código.

## A história que todo motor conta (estrutura do meu-bot)
1. **Gancho + dor** (~45% do tempo): o dono do negócio sobrecarregado, em ações físicas que dá para entender sem palavras
   (mensagens chegando sem parar, e-mails transbordando, papéis, cliente esperando, noite trabalhando…). Cenas da dor
   podem ser opcionais (`cenas`). Algo acontece em todo quadro: a câmera ou os elementos nunca param.
2. **Virada**: ele escreve **uma frase** (`textos.ordem`) e os **agentes do meu-bot** fazem o trabalho: atendem no WhatsApp,
   lançam no financeiro, atualizam o CRM, usam o navegador e leem o Gmail (só estas funções; nada inventado).
   Os agentes têm a cara do estilo, mas são reconhecíveis: azuis `#1f6feb`, com "mb".
3. **"Nada importante sem o seu OK"**: um cartão "Aguardando você" com a proposta da Ana
   ("A Ana pediu a proposta. Montei com a sua tabela: R$ 2.400 em 3 vezes. Envio?") e os botões Confirmar e Recusar;
   ele confirma.
4. **Alívio**: ele vai embora / descansa enquanto os agentes seguem trabalhando.
5. **Cartão final** (obrigatório, textos exatos): ícone azul `#1f6feb` com "mb" branco, **meu-bot**, "O sistema operacional
   agêntico do empresário", **Testar grátis por 3 dias**, **Sem cartão de crédito**, **agentesgrok.com**,
   "Para Mac com chip Apple (M1 ou mais novo)". Fica de pé com movimento suave até o fim.

Frases permitidas para `textos.ordem`: "Responda quem perguntar preço e horário. Se pedirem desconto, me chame." ·
"Paguei R$ 320 de luz hoje." · "Anote que a Ana quer a proposta até sexta." · "Veja no site do fornecedor se o pedido 1042 já saiu." ·
"Resuma os e-mails de hoje e me diga o que é urgente." · "Faça do mesmo jeito da semana passada."

## Regras fixas
- **1080×1920**, 30 fps, 40–60 s. Zona segura do Reels: nada importante nos 250 px de cima, nos 380 px de baixo e nos 120 px
  da direita.
- **Sem narração e sem legenda**: texto só dentro da cena (telas, cartões, placas), em português do Brasil.
- Fatos do produto só de `docs/produto.md`. Sem logotipo de WhatsApp, Apple ou xAI desenhado (o nome em texto pode).
- Siga o `STYLE.md` do estilo à risca (é a identidade dele). Do `DEMO.md` e de `demo/` aprenda só **técnica** (pincel, shader,
  rig, papel); nunca copie a história, os personagens, os planos ou os tempos da demo.
- Tudo local: copie fontes e recursos para dentro da pasta do motor. Nada de rede no render.
- Movimento: câmera ou elementos se mexem em quase todo quadro, enquadramento novo a cada ≤ 2,2 s, no máximo 2 cortes secos
  (o servidor confere com o `qa_motion.py` do kit ricksclips-style).

## Aprendizados das v13–v15 (siga)
- **Câmera viva:** use `estilos/lib/camera-viva.js` (copie para a pasta do motor). Ela dá aproximação contínua, deriva,
  inclinação e um reenquadramento a cada ~1,5 s alternando aberto e close no herói, **sem nunca mostrar a borda** da imagem.
  Foi o que fez a v14 passar no `qa_motion`.
- **Metas de verificação do estilo (`qa` no `estilo.json`):** só quando o estilo, por identidade, mede diferente do kit.
  Ex.: estilos escuros e lisos medem pouca área em movimento → `{"avg moving area %": 18}`; estilos de corte seco →
  `{"hard cuts": 6}`. Use o nome exato da métrica do kit. Explique o porquê numa linha em `capacidades`. Não afrouxe metas
  para esconder cena parada: "dead frames %" e "longest dead stretch s" continuam valendo.
- **Vazamento de luz, brilho e véus por cima da cena:** no máximo ~30% de opacidade (a 100% cobrem tudo, visto na v14).
- **Tamanho:** os agentes do meu-bot ficam do tamanho de uma criança (~0,6 da altura do dono), nunca maiores que ele;
  personagem sempre com o rosto dentro do quadro.
- **Personagem 2D em cenário 3D (não pode parecer colado):** o personagem continua plano (desenho num plano, sem
  volume) e sempre virado para a câmera (gira só em torno do eixo vertical, fica de pé). O que o prende à cena é receber o
  que o cenário recebe: (1) **a luz** do lugar onde está (cor e força do céu, do sol/lua e das luminárias; de noite ele
  escurece e esquenta perto do abajur junto com a sala), com um degradê e um filete de luz do lado de onde ela vem;
  (2) **sombra projetada de verdade** no chão e nos móveis, nunca uma elipse pintada no próprio desenho; (3) **o mesmo
  desfoque de profundidade** do cenário, no pós-processamento. Modelo pronto: `litMat`, `iluminado`, `luzEm`, `integrar` e
  o passo `dof` no `main.js` do cartoon-3d. Quem tem luz própria (os agentes do meu-bot) guarda um piso de brilho.
- **Personagem bem assentado:** pés no chão (a sola encosta onde a sombra começa) e objeto na mão alinhado com a mão em
  todo quadro. Em cima de algo que se move (carro, barco, esteira), o personagem é filho dessa plataforma e vira para a
  câmera no espaço dela, senão escorrega ou gira errado quando ela anda.
- **Cortes conferidos nas pontas:** ao conferir, abra o último quadro de um plano e o primeiro do seguinte (não só o meio):
  é ali que aparecem quadro preto, personagem fora do lugar e salto de luz ou de cor.
- **Números:** todo número que a história usa (R$ 320, 40 mensagens, 18:00) aparece na cena como contador ou cartão animado.
- **Cartão final:** nenhum personagem ou elemento em cima dos textos; tudo acima da faixa de 380 px de baixo.
- **Acabamento:** não faça brilho/grão no motor. O servidor aplica `pagina/acabamento.sh` (brilho em RGB, grão, −14 LUFS).

## Planta e módulos (montagem em paralelo)
Com `MONTAGEM_PARALELA=1` o motor é montado por vários agentes ao mesmo tempo. Para não se atropelarem, um **arquiteto**
grava antes a `planta.json`, e cada agente escreve só os arquivos dele:

```json
{ "dur": 52,
  "cenas": [ { "id": "caixa-cheia", "parte": "dor", "de": 0, "ate": 9.5, "descricao": "…" } ],
  "som":   [ { "t": 23.4, "evento": "virada", "descricao": "a música troca; acorde de alívio" } ],
  "paleta": { "fundo": "#…", "tinta": "#…", "agente": "#1f6feb" },
  "dividirVisual": true,
  "base": "o que o base.js exporta (paleta, easing, câmera viva, pincéis do estilo)",
  "modulos": [ { "arquivo": "dor.js", "dono": "visual-a", "exporta": "desenhar(g, t, ctx)", "janela": [0, 23.4], "descricao": "…" },
               { "arquivo": "virada.js", "dono": "visual-b", "exporta": "desenhar(g, t, ctx)", "janela": [23.4, 52], "descricao": "…" } ] }
```
- `parte` é uma de: `dor`, `virada`, `ok`, `alivio`, `final`. `dono` é `visual-a` ou `visual-b` (com `dividirVisual: false`, só `visual-a`).
- **Arquiteto** escreve: `planta.json`, `base.js`, o `main.js` fino (carrega o roteiro, chama cada módulo na janela dele, funciona
  mesmo com módulo faltando), `index.html`, `fonts.css`, as fontes e o `estilo.json` inicial.
- **Agentes visuais** escrevem só os módulos de que são donos; o **agente do som** escreve só o `mix.py`, nos tempos de `som`.
- Ninguém edita arquivo de outro. O que faltar na planta vai em `pendencias-<agente>.md`; o **integrador** resolve, atualiza o
  `estilo.json`, escreve o `CREDITS` e faz a conferência do conjunto.

## Conferência que você mesmo faz antes de terminar
```sh
L=~/Desktop/video-mkt-meu-bot/lemo-opuscar
node $L/core/render/still.mjs <esta pasta> 2 8 16 24 32 40 --size 1080x1920 --out <esta pasta>/conferencia
```
Abra os quadros (Read) e corrija: texto cortado, tela vazia, quadro preto, rosto fora do quadro, cartão final errado.
Depois faça a conferência completa, a mesma do servidor (quadros, som, render de teste e verificação de movimento):
```sh
sh <repositório>/ferramentas/conferir-motor.sh <slug> --video
```
Só termine quando sair `RESULT: PASS`. Reprovar aqui custa minutos; reprovar depois, no servidor, custa uma rodada inteira de correção.
Termine respondendo com um JSON curto: `{"ok": true, "resumo": "o que o motor faz"}`.
