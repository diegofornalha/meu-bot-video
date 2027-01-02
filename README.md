# meu-bot-video

Produto de módulos do [meu-bot](https://github.com/diegofornalha/meu-bot) com oito módulos: **Vídeo cartoon**
(vídeos cartoon 3D de divulgação), **Vídeo de tela** (o passo a passo de cada novidade do meu-bot, gravado nas telas
do próprio app; seção [Vídeo de tela](#vídeo-de-tela)), **Vídeo generativo** (um vídeo a partir de uma frase, gerado
por código em Three.js + 3DGS, ASCII, pixel art ou os três combinados; seção [Vídeo generativo](#vídeo-generativo)),
**Folha de quadros** (a história em poucos quadros lado a lado, numa imagem só, sem renderizar vídeo; seção
[Folha de quadros](#folha-de-quadros)), **Vídeo de cinema** (um plano de cinema de poucos segundos, feito no Blender;
seção [Vídeo de cinema](#vídeo-de-cinema)), **Vídeo de fantasia** (uma cena curta de animação 3D com bonecos, feita
no Blender; seção [Vídeo de fantasia](#vídeo-de-fantasia)), **Vídeo de colagem** (uma história real contada em cima
de um mapa, com narração; seção [Vídeo de colagem](#vídeo-de-colagem)) e **Melhorar cenas**
(soma efeitos a uma cena de Three.js que já existe, um por vez; seção [Melhorar cenas](#melhorar-cenas)).
O app que o abre é o derivado **meu-bot-video-staging** (repositório `meu-bot-video-app`, só ficha e ícone).

O jeito é o do meu-bot: **você escreve uma frase, o agente faz o trabalho**, e nada segue sem o seu OK. Cada avaliação
sua vai para a memória de gostos, que o agente lê antes de propor qualquer coisa: o vídeo melhora com o tempo.

## Abrir agora (neste Mac)
Duplo clique em `abrir-estudio.command` (sobe a página em 127.0.0.1:8865 e abre como app).

## O que tem aqui
```
modulos.json          ficha dos oito módulos (contrato do meu-bot: cada um com a sua pagina em 127.0.0.1)
modulo/               instalar.sh / desinstalar.sh / testar.sh do Vídeo cartoon (página em 8865)
modulo-tela/ + tela/               Vídeo de tela (8867)
modulo-generativo/ + generativo/   Vídeo generativo (8869)
modulo-folhas/ + folhas/           Folha de quadros (8871); usa a cena e as fotos de generativo/
modulo-cinema/ + cinema/           Vídeo de cinema (8873); usa o Blender sem janela
modulo-fantasia/ + fantasia/       Vídeo de fantasia (8875); usa o Blender sem janela e o que há em cinema/
modulo-colagem/ + colagem/         Vídeo de colagem (8881); história no mapa com narração, em Python (sem Blender)
modulo-melhoria/ + melhoria/       Melhorar cenas (8883); usa o navegador e as bibliotecas de generativo/
pagina/server.mjs     o Estúdio (Node sem dependências); chama o Claude Code deste Mac em modo não interativo
pagina/ui/            a interface (tokens de cor do app meu-bot, claro e escuro)
gostos/GOSTOS.md      o que você considera bom (editável no app); avaliacoes.jsonl = cada 👍/👎 com comentário
estilos/              catálogo, contrato e motores (estilos/motores/cartoon-3d = o motor nascido da v12)
projetos/<data-titulo>/   um projeto por vídeo (projeto.json, depois roteiro, render…)
docs/produto.md       fatos do produto (de agentesgrok.com): o agente não inventa nada além disto
docs/repos.md         qual repositório usar em cada etapa, avaliado ao longo do tempo
```

## Versões
Mesmo formato do meu-bot: `x.y.z`, uma por módulo. O Vídeo de tela tem a dele em `tela/CHANGELOG.md` e na marca
`tela-vX.Y.Z`; o resto deste parágrafo é o Vídeo cartoon. A versão vale em três lugares, sempre iguais (o `ferramentas/checar.sh` confere):
`versao` no `modulos.json` (é por ela que o app mostra **Atualizar** no módulo), a seção de cima do `CHANGELOG.md` e a marca
`vX.Y.Z` no git. Toda mudança que precisa chegar a quem usa sobe a versão no mesmo commit e ganha uma linha no `CHANGELOG.md`,
em linguagem de quem usa: `z` para correção, `y` para coisa nova, `x` para o que quebra projeto ou motor antigo. Depois do push:
as marcas saem sozinhas quando o workflow Entrar mescla a PR. Canal de teste separado (staging) ainda não existe: o que está no `main` é o que o app baixa.

## PR entra sozinha
Como no meu-bot, nenhuma pessoa é gargalo: PR de quem é do repositório entra na `main` sem ninguém apertar botão.
- `Revisão Claude` (`.github/workflows/revisao-pr.yml`) comenta a PR quando ela abre. Precisa do segredo `CLAUDE_CODE_OAUTH_TOKEN`; sem ele, avisa e a PR segue.
- `Entrar` (`.github/workflows/entrar.yml` + `ferramentas/entrar.mjs`) roda ao fim da revisão e a cada commit, rótulo ou título novo: junta a PR com a `main` de agora, roda o `ferramentas/checar.sh` no resultado e, passando, mescla, apaga o branch, aponta para a `main` as PRs empilhadas nele e cria a marca `v<versão>`.
- Segura a PR: rascunho, rótulo `nao-mesclar`, "NÃO MESCLAR" no título, conversa da revisão sem resolver, conflito ou checagem falhando. Depois de resolver as conversas, chame de novo: `gh workflow run entrar.yml`.
- PR empilhada (base em outro branch) espera a de baixo entrar. PR que mexe em `.github/workflows` entra à mão (o token do Actions não pode).
- Quem usa o app recebe sozinho: o meu-bot-video-staging faz `git pull` da `main` deste repositório e reinstala o módulo quando a versão do `modulos.json` sobe.

## Vídeo de tela
O segundo módulo (`video-tela`, página "Estúdio de tela" em 127.0.0.1:8867, pasta `modulo-tela/` + `tela/`, versão e
changelog próprios em `tela/CHANGELOG.md`, marca `tela-v<x>` no git).

- **Sozinho a cada lançamento:** o vigia olha os stagings do meu-bot (`gh release list`, a cada 30 min, opção
  `VIGIAR_MIN`). Quando o app deste Mac já está na versão nova, cada item novo das notas vira um projeto: o agente olha o
  app (`tela/olhar.mjs`) e escreve o roteiro, ou diz por que a novidade não aparece nas telas. Com "Gravar sozinho"
  (padrão), a gravação sai em seguida.
- **Gravação sem permissão de tela:** o app é dirigido pelo controle remoto dele (`tela/controle.mjs`: `pagina_abrir`,
  `ui_clicar`, `ui_digitar`, `print_janela`), ~30 a 45 imagens por segundo da própria janela. Precisa do app aberto e do
  Controle remoto ligado. O Estúdio nunca clica em Sair, Remover, Apagar, Enviar, Desligar e afins.
- **Revisão e montagem:** um agente olha a gravação a 1 quadro por segundo e avisa de dado pessoal; com a opção "Desfocar dado pessoal" ligada, desfoca (e-mail, nome, token,
  caminho com usuário); o [OpenScreen](https://github.com/getopenscreen/openscreen) 2.4.0 (MIT, instalado da release
  oficial pelo `modulo-tela/instalar.sh`) põe cursor, zoom nos cliques, título e um texto por passo, e exporta.
- **Entrega:** `<entregas>/passo-a-passo/<projeto>.mp4`. Nada é publicado sem o seu "sim".
- **Regras** (ritmo, zooms, textos, revisão, destinos): `tela/REGRAS.md`. **O que usamos do OpenScreen:**
  `tela/OPENSCREEN.md`. Tudo o que importava do repositório dele está nesses arquivos e em `tela/captura.mjs`.
- Testar à parte: `MEU_BOT_VIDEO_DADOS=/tmp/x MODULO_OPCOES=opcoes.json PORTA=8868 node tela/server.mjs`, com
  `opcoes.json` = `{"APP":"meu-bot-video-staging","VIGIAR_MIN":0}`.
  Testes: `node --test tela/*.test.mjs` (o `ferramentas/checar.sh` roda).
- **App de máquina fixa** (o meu-bot-compartilhado-staging só tem a janela da máquina dele): o Estúdio lê as `janelas`
  da ferramenta `app` e trabalha na que existe, sem pedir a janela "local" (`abrirJanela`, em `tela/controle.mjs`).

## Vídeo generativo
O terceiro módulo (`video-generativo`, página "Estúdio generativo" em 127.0.0.1:8869, pasta `modulo-generativo/` +
`generativo/`, versão e changelog próprios em `generativo/CHANGELOG.md`, marca `video-generativo-v<x>` no git).

- **Uma frase vira um vídeo**, em um de dezessete motores:
  - `3dgs`: cena 3D feita de gaussian splats criados por código, com o [Spark](https://sparkjs.dev) 2.4 sobre o three.js 0.187;
  - `ascii`: a cena 3D (malhas ou splats) redesenhada em caracteres, quadro a quadro (`generativo/base/ascii.js`);
  - `pixel`: filme em pixel art pela skill [pixelcore](https://github.com/xikhar/pixelcore) 0.2;
  - `misto` (Combinado): a mesma cena 3D passando por splats, ASCII e pixels, com cortina, tela dividida e fusão
    (`visual(t)` no contrato; o filtro de pixels é `generativo/base/pixel.js`, não a pixelcore);
  - `pilha` (Sprite stacking): objetos em pixel art que giram em falso 3D, feitos de fatias empilhadas. O agente
    desenha as quatro vistas em Python (`node py.mjs`), fatia com o `views_to_slices.py` da skill
    [sprite-stacking](https://github.com/danielwh2/sprite-stacking) (`node fatiar.mjs`) e a cena empilha as fatias
    (`generativo/base/pilha.js`, sem three; palco próprio em `palco-pilha.js`; contrato em `generativo/CONTRATO-PILHA.md`).
  - `mapa` (Mapa animado): uma história contada num mapa de satélite. A câmera voa entre lugares de verdade, com rotas,
    países, números e legendas; o agente pesquisa antes e põe a fonte na tela. A cena só descreve o
    filme (`generativo/CONTRATO-MAPA.md`); o palco é `palco-mapa.js`. Os dados (`generativo/base/mapa/`) são da NASA e do
    Natural Earth, em domínio público.
  - `linha` (Linha do tempo): a bandeira se abre dentro de um país, recortes saltam do mapa, a cena vira foto num papel e
    desce até os anos (`CONTRATO-LINHA.md`);
  - `ilha` (Mapa em quadrinhos): um lugar desenhado, números, bonecos que conversam e um final engraçado
    (`CONTRATO-ILHA.md`). Os três de mapa têm palco próprio em `generativo/base/`.
  - `corte` (Corte 3D): uma coisa comum aberta ao meio, camada por camada, em three.js com sombra e oclusão. O kit de peças
    (solo com vazios, canos, casa, gente, câmera, etiquetas) é `generativo/base/corte.js`; o contrato é `CONTRATO-CORTE.md`,
    com o guia adaptado do Astra Animation Playbook, de Marina (MIT, licença em `generativo/base/corte-LICENCA.txt`).
  - `abre` (Fachada que se abre): algo grande visto do alto abre a fachada em duas metades, a câmera passeia pelos andares e
    tudo se fecha (`CONTRATO-ABRE.md`). Usa o palco e o kit do `corte`, mais torre, móveis, céu, mar e cidade; guia adaptado do
    kit de zeshflow (MIT, mesma licença em arquivo).
  - `mecanismo` (Mecanismo desmontado): uma máquina se desmonta no ar e se encaixa de volta (`CONTRATO-MECANISMO.md`). Mesmo
    palco, com as peças de `generativo/base/mecanismo.js`: engrenagens com dente e relação certos, molas, parafusos,
    rolamentos e a vista explodida; guia adaptado do playbook Mechanical Watch, de Marina (MIT).
  - `blocos` (Cidade de blocos): um desenho 3D com bonecos e bichos de blocos, planos com corte seco e a legenda de uma
    palavra por vez (`CONTRATO-BLOCOS.md`). Mesmo palco, com as peças de `generativo/base/blocos.js`: 14 bichos, bonecos com
    poses e caras, bairro, comida, moedas.
  - `frase` (Frase que vira cena): desenho 2D numa tomada só; as palavras de uma frase viram os recados de uma cena, que troca
    entre chapado, neon, planta técnica e giz sem parar de se mexer (`CONTRATO-FRASE.md`). O pincel e as peças prontas estão em
    `generativo/base/frase.js`; não precisa baixar nada.
  - `traco` (Traço único): uma linha que nunca sai do papel desenha todas as cenas; a câmera segue a caneta, a luz corre pelo
    cabo e o fim mostra o papel inteiro (`CONTRATO-TRACO.md`). A caneta e as peças estão em `generativo/base/traco.js`. Não é o
    `linha`, que é um mapa com datas.
  - `papel` (Teatro de papel): bonecos e cenários de papel recortado numa caixa de luz; a câmera sai pela janela, mostra a rua e
    volta, numa tomada só (`CONTRATO-PAPEL.md`). O recorte, a luz e as peças estão em `generativo/base/papel.js`.
  - `palavras` (Palavras e cartões): as palavras da fala entram uma a uma e um cartão ilustra cada frase
    (`CONTRATO-PALAVRAS.md`). Os onze cartões e os ícones estão em `generativo/base/palavras.js`. Estes três também não baixam nada.
  - `luz` (Luz no escuro): um desenho animado em 2D, com um herói que brilha num mundo violeta e escuro (`CONTRATO-LUZ.md`).
    Canvas 2D, sem three: `generativo/base/palco-luz.js`, com as peças de `generativo/base/luz.js` (8 formas de herói, 11 caras,
    pessoas, 5 bichos, 5 lugares, o escuro em que só se veem os olhos). Tipo de letra Montserrat (OFL).
- **O agente olha o que faz:** ele escreve a `cena.js` na pasta do projeto e tira fotos dela (`node foto.mjs --folha 6`)
  até a folha inteira ficar boa. O contrato da cena, com o que do Spark se usa, está em `generativo/CONTRATO.md`.
- **Conferência e render:** o Estúdio fotografa 5 instantes (erro de página, quadro preto e cena parada reprovam, e o
  agente corrige, até 3 tentativas), renderiza quadro a quadro num Chrome sem janela (`generativo/navegador.mjs`, sem
  dependências) e o ffmpeg fecha o MP4. A mesma cena dá sempre o mesmo vídeo: o tempo é o do quadro. O motor `pixel`
  é gravado pelo `record.mjs` da própria skill.
- **Ajustes:** "Pedir ajuste" continua a conversa do agente daquele vídeo; cada render é uma versão (`v1.mp4`, `v2.mp4`…).
- **Baixar e salvar:** cada vídeo pronto tem "Baixar vídeo" e "Salvar vídeo em uma pasta…" (a janela de escolher pasta
  do sistema; o Estúdio copia com um nome legível e lembra a pasta). Idem para a imagem dos quadros.
- **Entrega:** `<entregas>/generativo/<projeto>.mp4`. Sem som nesta versão. Nada é publicado sem o seu "sim".
- **Bibliotecas em versão fixa**, fora do repositório (`<dados>/generativo/fontes`): three e Spark vêm do npm, conferidos
  por sha256; a pixelcore e a sprite-stacking, do commit que foi lido. Todas MIT. O motor `pilha` cria, no primeiro
  vídeo, um ambiente Python só dele (`python-pilha`: Pillow e NumPy; precisa do Python 3.9 ou mais novo). Trocar de versão é mexer em `generativo/fontes.mjs`.
  A página da cena só enxerga 127.0.0.1: nada de CDN, fonte ou imagem de fora.
- Testar à parte: `MEU_BOT_VIDEO_DADOS=/tmp/x PORTA=8870 node generativo/server.mjs`.
  Testes: `node --test generativo/*.test.mjs` (o `ferramentas/checar.sh` roda).

## Folha de quadros
O quarto módulo (`folha-de-quadros`, página "Estúdio de folhas" em 127.0.0.1:8871, pasta `modulo-folhas/` +
`folhas/`, versão e changelog próprios em `folhas/CHANGELOG.md`, marca `folha-de-quadros-v<x>` no git).

- **Uma frase vira uma folha:** de 2 a 12 quadros lado a lado numa imagem só, como um storyboard. Não há render de
  vídeo: a folha sai em minutos.
- **É a cena do Vídeo generativo, fotografada:** o módulo importa de `generativo/` o palco, o Chrome sem janela, as
  bibliotecas e a conferência por fotos (é o único módulo que importa de outro). Motores `3dgs`, `ascii`, `misto` e
  `pilha`; o `pixel` fica de fora, porque a pixelcore grava o filme inteiro e não tem fotos da cena. O que é só da
  folha (pedido, grade, o que o agente recebe e responde) está em `folhas/folhas.mjs`.
- **Um quadro é um instante:** a cena dura 2 s por quadro e cada quadro é a foto do meio da janela dele. O agente vê
  os mesmos quadros da entrega com `node foto.mjs --folha <n>`.
- **Conferência e montagem:** o Estúdio fotografa os quadros em tamanho cheio (erro de página, quadro preto e quadro
  repetido reprovam, e o agente corrige, até 3 tentativas) e o ffmpeg monta a imagem (`montarFolha`, em
  `generativo/quadro.mjs`): quadros em pé a 540 px, até 6 por linha; deitados e quadrados a 960 px, até 3.
- **Ajustes:** "Pedir ajuste" continua a conversa do agente daquela folha; cada montagem é uma versão
  (`folha-v1.jpg`, `folha-v2.jpg`…), com os quadros soltos em `quadros-v<n>/`.
- **Entrega:** `<entregas>/folhas/<projeto>.jpg`. Os projetos ficam em `<dados>/folhas/projetos`; as bibliotecas são
  as de `<dados>/generativo/fontes`. Nada é publicado sem o seu "sim".
- Testar à parte: `MEU_BOT_VIDEO_DADOS=/tmp/x PORTA=8872 node folhas/server.mjs`.
  Testes: `node --test folhas/*.test.mjs` (o `ferramentas/checar.sh` roda).

## Vídeo de cinema
O quinto módulo (`video-cinema`, página "Estúdio de cinema" em 127.0.0.1:8873, pasta `modulo-cinema/` + `cinema/`,
versão e changelog próprios em `cinema/CHANGELOG.md`, marca `video-cinema-v<x>` no git).
- **O que faz:** um plano de cinema de 3 a 8 segundos, em 1080p, feito no Blender a partir de uma frase. O caminho é
  pedido → **ficha do plano** → construção → **quadro de teste** → render → entrega, e para duas vezes para você decidir:
  na ficha (antes de construir) e no quadro de teste (antes do render, que é a parte cara).
- **Receitas** (`cinema/receitas.mjs` + `cinema/receitas/<id>.md`): `barras` (gráfico de barras), `domino`, `laco`
  (fundo em laço perfeito), `cartao` (cartão de oferta) e `equipe` (bonecos montam um mural que revela a frase). Cada uma tem uma cena de exemplo que funciona (`cinema/exemplos/<id>.py`), de onde o agente
  parte. O ofício está em `cinema/MANUAL.md`. Receitas, manual e exemplos são texto e código deste repositório.
- **Blender sem janela, não o MCP.** O agente escreve `cena.py` (uma função `montar(ctx)` que usa a biblioteca
  `cinema/base/mbv.py`; contrato em `cinema/CONTRATO.md`) e o Estúdio roda `blender -b --factory-startup` com o palco
  (`cinema/base/palco.py`). Assim o plano é reproduzível, o "Interromper" mata o processo e o render continua dos quadros
  que já estão no disco. O único ponto que chama o Blender é `cinema/blender.mjs`; o agente só tem
  `Bash(node foto.mjs:*)`, nunca `blender` nem `python` soltos.
- **Como o agente trabalha:** tira fotos da cena (`node foto.mjs --folha 6` monta uma folha de quadros; `--t 1.5,3` tira
  quadros maiores), olha e corrige. O Estúdio confere por conta própria (erro no Blender, quadro preto ou de uma cor só,
  cena parada, texto fora do quadro) e pede correção até 3 vezes.
- **Quadro de teste e teto:** o quadro é renderizado na qualidade do clipe; o tempo dele × o número de quadros dá a
  estimativa mostrada na aprovação. Se passar do teto (opção `TETO_RENDER`, 30 min), as amostras caem até caber e o
  quadro é refeito, para você aprovar o que vai sair de verdade (`cinema/render.mjs`, `orcamento`).
- **Gostos:** lê `<dados>/gostos/GOSTOS.md` (a mesma memória dos outros Estúdios) e `docs/produto.md`.
- **Entrega:** `<entregas>/cinema/<projeto>.mp4`, sem som. Dados em `<dados>/cinema/projetos/<id>/`.
- **Blender:** 4.2 ou mais novo. O caminho vem de `MEU_BOT_VIDEO_BLENDER`, do `blender` do `config.json`, dos lugares
  de costume ou do PATH.
- Testar à parte: `MEU_BOT_VIDEO_DADOS=/tmp/x PORTA=8874 node cinema/server.mjs`.
  Testes: `node --test cinema/*.test.mjs` (sem Blender nem agente; o `ferramentas/checar.sh` roda).

## Vídeo de fantasia
O sexto módulo (`video-fantasia`, página "Estúdio de fantasia" em 127.0.0.1:8875, pasta `modulo-fantasia/` +
`fantasia/`, versão e changelog próprios em `fantasia/CHANGELOG.md`, marca `video-fantasia-v<x>` no git).
- **O que faz:** uma cena curta de animação 3D, de 8 a 20 segundos, em 1080p, feita no Blender a partir de uma frase:
  bonecos de cabeça grande, com rosto desenhado, túnica e mãos soltas, atuando num cenário low-poly, em 3 a 6 planos
  com corte. Sem voz, sem som e sem texto. O caminho é **pedido → roteiro → construção → folha de teste → render →
  entrega**, com duas paradas suas: o roteiro (antes da construção) e a folha de teste, com um quadro de cada plano
  (antes do render).
- **A biblioteca** (`fantasia/base/`): `boneco.py` (bonecos montados por peças e os gestos deles; não há esqueleto,
  as peças se movem e as mangas acompanham as mãos), `rosto.py` (rostos desenhados por código, com numpy),
  `cenario.py`, `efeitos.py`, `planos.py` (um plano = um trecho de tempo com a sua câmera) e `pecas.py` (as formas
  de base). O ofício está em `fantasia/MANUAL.md`, o contrato em `fantasia/CONTRATO.md` e há duas cenas de exemplo
  que funcionam em `fantasia/exemplos/`. Tudo é texto e código deste repositório.
- **Em cima do Estúdio de cinema:** quem chama o Blender é o `cinema/blender.mjs`, e o render retomável, o orçamento
  de tempo e o MP4 são os de `cinema/render.mjs`. Só o palco é outro (`fantasia/base/palco.py`, escolhido por
  `MBV_PALCO`): ele usa o EEVEE (cerca de 1,5 s por quadro em 1080p) e, em cada quadro, escolhe a câmera do plano,
  posa os bonecos e chama os efeitos. Nada é quadro-chave nos bonecos: a pose é função do instante.
- **Conferência:** erro no Blender, planos com buraco ou sobra, quadro preto ou de uma cor só, cena parada e nenhum
  boneco enquadrado reprovam a cena; o agente tem até duas correções.
- **Entrega:** `<entregas>/fantasia/<projeto>.mp4`, sem som. Dados em `<dados>/fantasia/projetos/<id>/`.
- Testar à parte: `MEU_BOT_VIDEO_DADOS=/tmp/x PORTA=8874 node fantasia/server.mjs`.
  Testes: `node --test fantasia/*.test.mjs` (sem Blender nem agente; o `ferramentas/checar.sh` roda).

## Vídeo de colagem
O sétimo módulo (`video-colagem`, página "Estúdio de colagem" em 127.0.0.1:8881, pasta `modulo-colagem/` +
`colagem/`, versão e changelog próprios em `colagem/CHANGELOG.md`, marca `video-colagem-v<x>` no git).
- **O que faz:** uma história real contada em cima de um mapa, de 25 a 60 segundos, em 16:9 ou 9:16, com narração: o
  mapa gravado em papel, a câmera que voa entre lugares de verdade e recortes em retícula, tinta amarela e letras de
  recorte que caem na palavra em que são ditos. É o único módulo que nasce **da narração**. O caminho é **pedido →
  roteiro → narração → construção → folha de teste → render → entrega**, com três paradas suas: o roteiro (com as
  fontes), a narração (você ouve antes de qualquer desenho) e a folha de teste (doze quadros e a tabela das batidas).
- **Narração:** a voz local (`colagem/voz.py narrar`, o Kokoro do Vídeo cartoon, um trecho por vez com respiros) ou um
  áudio enviado (`ouvir` transcreve; o agente só divide em batidas, sem reescrever). Nos dois casos o
  `voz.py alinhar` acha o tempo de cada palavra do roteiro (faster-whisper) e grava o `timing.json`, que é o que a
  cena lê: `deixa(3, "petróleo")` é o quadro em que a palavra é dita na batida 3.
- **A base** (`colagem/base/`): `lib.py` (papel, recorte, retícula, tinta, letras de recorte), `atlas.py` (o mapa de
  qualquer lugar, montado pela configuração `MAPA` da cena com os dados do Natural Earth), `figuras.py` (figuras
  desenhadas por código), `palco.py` (tempos, câmera, elementos e o desenho de cada quadro) e `rodar.py` (fotos,
  folha, conferência e render em vários processos, com os efeitos sonoros feitos por código). O agente escreve só a
  `cena.py` do projeto, a partir de um exemplo que funciona (`colagem/exemplos/alasca`, 16:9, e
  `colagem/exemplos/acre`, 9:16). O ofício está em `colagem/MANUAL.md` e o contrato em `colagem/CONTRATO.md`.
- **Quem chama o Python** é só o `colagem/python.mjs`. O agente da cena tem `Read,Write,Edit,Glob,Grep` e
  `Bash(node foto.mjs:*)`; o do roteiro pesquisa (`WebSearch,WebFetch`) e não roda comando nem escreve arquivo.
- **Conferência:** erro na cena, `deixa` com palavra que não está na batida, mapa acabando dentro do quadro, texto
  cortado na borda, quadro vazio e trecho de 2,5 s parado reprovam; o agente tem até duas correções.
- **O que é baixado** (`colagem/fontes.mjs`, só quando um vídeo precisa): quatro famílias de tipos do Google Fonts
  (OFL e Apache 2.0) e quatro arquivos do Natural Earth (domínio público), de commit fixo e conferidos por sha256, e
  um ambiente Python só do módulo (NumPy, OpenCV e Pillow). Tudo em `<dados>/colagem/fontes/`, nada no repositório.
- **Entrega:** `<entregas>/colagem/<projeto>.mp4`, com som. Dados em `<dados>/colagem/projetos/<id>/`.
- Testar à parte: `MEU_BOT_VIDEO_DADOS=/tmp/x PORTA=8882 node colagem/server.mjs`.
  Testes: `node --test colagem/*.test.mjs` (sem Python, voz nem agente; o `ferramentas/checar.sh` roda).

## Onde ficam os dados
Tudo o que é seu ou é gerado mora **fora do repositório**, em `~/.local/share/meu-bot-video` (ou `MEU_BOT_VIDEO_DADOS`):
`projetos/`, `gostos/`, `motores/` (os motores de estilo montados) e `.venv` (o Python do render). O app meu-bot baixa
este repositório para uma pasta dele e pode baixar de novo; com os dados fora, isso nunca apaga trabalho. Na primeira
subida a pasta nasce com o `projetos/`, o `gostos/` e os `estilos/motores/` que vêm no repositório; motor novo do
repositório entra a cada subida, sem sobrescrever o que já está lá. O `modulo/instalar.sh` cria o `.venv` se faltar.

## Pipeline
0. **Estilo** — modo *Escolha* (o agente sugere 3 a partir dos gostos, sem repetir os 3 últimos; grade com os 97 estilos) ou modo
   *Aleatório* (sorteio, com opção "só prontos"). Estilo ainda não montado: o agente monta o motor vertical dele **uma vez**
   (`estilos/motores/<slug>/`, contrato em `estilos/CONTRATO.md`, ~30 min, em segundo plano) e o servidor confere (quadros, som,
   render de teste no `qa_motion.py`) antes de marcar pronto. Daí em diante esse estilo gera vídeo em ~2 min.
1. **Ideia e história** — 3 histórias a partir da frase, do estilo e dos gostos; você avalia e escolhe.
2. **Roteiro** — a história vira o `roteiro.json` do motor do estilo; você revisa, muda os segundos de cada cena (minutagem; "Ajustar ao alvo"
   leva o total para a duração alvo do módulo) e aprova. Motor sem `minutagem` no `estilo.json` mostra os tempos sem deixar mexer.
3. **Áudio** (opcional) — escolha a trilha da dor e a da virada e ouça o som do vídeo (trilha + efeitos, em segundos, sem render), com as cenas
   marcadas na régua. Dá para gerar o vídeo sem passar por aqui. **Narração** (opcional, só nos estilos com minutagem): voz local
   (Kokoro, neste Mac, sem conta; "Preparar a voz local" baixa ~350 MB uma vez), uma fala por cena, escrita pelo agente e
   editável. A fala é gravada antes do som: a cena dura pelo menos a fala dela, e a trilha abaixa 9 dB sob a voz. O reconhecimento
   de fala confere cada gravação e avisa quando entende outra coisa. Outro provedor de voz entra em `pagina/voz.mjs` (`PROVEDORES`).
4. **Render** · 5. **Verificação** (`qa_motion.py` do kit ricksclips-style) · 6. **Entrega** (vídeo no app + cópia em `entregas/`).

Catálogo: `node estilos/catalogo.mjs` (refaz `estilos/catalogo.json` a partir do lemo-opuscar).

## Montagem do motor: um agente ou vários ao mesmo tempo
Por padrão um agente monta o motor inteiro. Com `MONTAGEM_PARALELA=1` (variável de ambiente do `pagina/server.mjs`) a montagem
vira: **planta** (um arquiteto combina os tempos, o som e os módulos em `planta.json`) → **agentes ao mesmo tempo** (um ou dois
visuais e um do som, cada um só nos arquivos dele) → **integrador** (junta, confere o conjunto). Nos dois modos o agente roda a
conferência completa antes de terminar (`ferramentas/conferir-motor.sh <slug> --video`), e o `montagem.log` e a linha "MOTOR pronto"
do `server.log` mostram os minutos de cada etapa, para comparar um modo com o outro. Formato da planta: `estilos/CONTRATO.md`.

**Quantas montagens ao mesmo tempo:** até `MONTAGENS_SIMULTANEAS` (opção do módulo, padrão 2, de 1 a 3; a variável de ambiente de
mesmo nome vence). O cenário de um vídeo conta como uma montagem. Quem não cabe espera na fila, em ordem de chegada; a fila fica em
`<dados>/motores/fila.json` e volta sozinha depois de um reinício da página. O render pesado é sempre um por vez, venha do vídeo ou
do render de teste da conferência (`naVezDoRender` em `pagina/server.mjs`). A parte pura da fila está em `pagina/vagas.mjs`
(testes: `node --test pagina/*.test.mjs`).

## Blender
Quem usa o Blender é o **Estúdio de cinema**, sempre sem janela (`blender -b`, seção [Vídeo de cinema](#vídeo-de-cinema)).
O Estúdio de vídeo (cartoon) não usa o Blender.

O **MCP for Blender** (add-on `blender_mcp.py`, servidor em `127.0.0.1:9876` com o Blender aberto) é só uma ferramenta
de desenvolvimento, para quem quer mexer numa cena à mão pelo Claude Code desta pasta. Nenhum módulo depende dele:
`claude mcp add -s local blender -- ~/.local/bin/uv run --directory <mcp-for-blender> mcp-for-blender`.

## Estilos do Grok Bot (Vetor Flat) — adicionados em 25/11/2026
- `estilos/motores/vetor-flat/` (sem ATO, "Rafael Contra o Relógio") e `estilos/motores/vetor-flat-atos/` (com ATO e barra das 9 etapas,
  "O Cavaleiro e o Dragão"): motores no formato do `CONTRATO.md`, já no catálogo (99 estilos). Ainda `pronto: false`: quadros e som passam,
  mas o `qa_motion` reprova (câmera parada); detalhes no `conferencia` de cada `estilo.json`.
- `estilos/grok/`: gosto do estilo (`gosto-vetor-flat.json`: paleta, elenco, texto, som, modos com/sem ATO), roteiros dos vídeos feitos,
  10 roteiros narrados de 60 s, código original, MP4 entregues, folhas de quadros e as 10 cenas realistas. Comece por `estilos/grok/LEIA-ME.md`.
- `estilos/catalogo.mjs` agora mantém no catálogo os motores próprios que têm um bloco `"catalogo"` no `estilo.json`.

## Ferramentas (só leitura, não mudam nada)
- `node ferramentas/conferir-minutagem.mjs <slug>` — para motor com minutagem: em 4 roteiros (padrão, mínimo, máximo, opcionais desligadas), a duração do servidor, do desenho e do som tem de ser a mesma, e cada marca tem de cair no mesmo quadro no desenho e no som. `--quadros <pasta>` tira quadros de cada cena.
- `sh ferramentas/checar.sh` — sintaxe do JS, JSONs (config, catálogo, motores, projetos, gostos), motores completos, Estúdio no ar e `.venv`.
- `sh ferramentas/conferir-motor.sh <slug> [--video | --qa arquivo.mp4]` — a mesma conferência do servidor, sem marcar `pronto`.

## Melhorar cenas
O oitavo módulo (`melhorar-cenas`, página "Estúdio de melhoria" em 127.0.0.1:8883, pasta `modulo-melhoria/` + `melhoria/`,
versão e changelog próprios em `melhoria/CHANGELOG.md`, marca `melhorar-cenas-v<x>` no git).
- **O que faz:** pega uma `cena.js` do motor `3dgs` (Vídeo generativo ou um arquivo no mesmo contrato) e soma efeitos, um por
  vez. O texto da pessoa é separado em efeitos (①, `1.`, `-`) e regras gerais (`melhoria/pedido.mjs`), e ela confere a lista.
- **A original não é tocada:** fica em `cena/original/`; cada efeito é `cena/efeitos/<nn>.js`, que devolve `ligar(sim)` e
  `atualizar(t)` (contrato em `melhoria/CONTRATO.md`). O que o agente mudar fora do efeito da vez é desfeito (`guarda.mjs`).
- **Câmera travada:** o palco (`melhoria/base/palco.js`) devolve a câmera ao que a original mandou depois de cada efeito.
- **Conferência** (`palco.mjs`): erro na página, desligado diferente da captura inicial, efeito que não aparece, mesmo
  instante com imagens diferentes e câmera mexida reprovam; o agente tem até duas correções.
- **FPS:** mediana de 40 quadros no mesmo instante, esperando a placa de vídeo terminar cada um, sem o teto da tela.
- **Ao vivo:** `/vivo/<id>/` toca a cena com os interruptores, a original ao segurar um botão e a tabela de FPS.
- **Ruído para shader:** `melhoria/base/ruido.js`, da [webgl-noise](https://github.com/ashima/webgl-noise) (MIT).
- **Entrega:** `<entregas>/melhoria/<projeto>.mp4`. Dados em `<dados>/melhoria/projetos/<id>/`.
- Testar à parte: `MEU_BOT_VIDEO_DADOS=/tmp/x PORTA=8884 node melhoria/server.mjs`. Testes: `node --test melhoria/*.test.mjs`.
