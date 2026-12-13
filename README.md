# meu-bot-video

O produto de vídeo do [meu-bot](https://github.com/diegofornalha/meu-bot). **Este repositório só lista os módulos**: é um
agregador. O código, a página, o changelog e as versões de cada módulo moram no repositório dele; aqui fica o
`modulos.json`, que diz ao app quais módulos formam o produto e em que commit cada um está.

O app que o abre é o derivado **meu-bot-video** (repositório `meu-bot-video-app`, só ficha e ícone). Ele baixa este
repositório, lê o `modulos.json` e baixa cada módulo do repositório dele.

> Precisa de um meu-bot que entenda entradas `repo` no `modulos.json` (importar pelo link, core 1.12.0 ou mais novo).

## Os módulos

| Módulo | id | Repositório | Porta | O que faz |
|---|---|---|---|---|
| Vídeo cartoon | `video-cartoon` | [diegofornalha/meu-bot-video-cartoon](https://github.com/diegofornalha/meu-bot-video-cartoon) | 8865 | vídeos cartoon 3D de divulgação: ideia, história, cenas, som e render |
| Vídeo de tela | `video-tela` | [diegofornalha/meu-bot-video-tela](https://github.com/diegofornalha/meu-bot-video-tela) | 8867 | o passo a passo de cada novidade do meu-bot, gravado nas telas do próprio app |
| Vídeo generativo | `video-generativo` | [diegofornalha/meu-bot-video-generativo](https://github.com/diegofornalha/meu-bot-video-generativo) | 8869 | um vídeo a partir de uma frase, gerado por código (Three.js + 3DGS, ASCII, pixel art) |
| Folha de quadros | `folha-de-quadros` | [diegofornalha/meu-bot-video-folhas](https://github.com/diegofornalha/meu-bot-video-folhas) | 8871 | a história em poucos quadros lado a lado, numa imagem só |
| Vídeo de cinema | `video-cinema` | [diegofornalha/meu-bot-video-cinema](https://github.com/diegofornalha/meu-bot-video-cinema) | 8873 | um plano de cinema de poucos segundos, feito no Blender |
| Vídeo de fantasia | `video-fantasia` | [diegofornalha/meu-bot-video-fantasia](https://github.com/diegofornalha/meu-bot-video-fantasia) | 8875 | uma cena curta de animação 3D com bonecos, feita no Blender |
| Vídeo de colagem | `video-colagem` | [diegofornalha/meu-bot-video-colagem](https://github.com/diegofornalha/meu-bot-video-colagem) | 8881 | uma história real contada em cima de um mapa, com narração |
| Vídeo bíblico | `video-biblia` | [diegofornalha/meu-bot-video-biblia](https://github.com/diegofornalha/meu-bot-video-biblia) | 8883 | histórias bíblicas em vídeo vertical no estilo cartoon 3D, a partir do áudio da narração |

Cada módulo tem a página dele só em `127.0.0.1:<porta>` e guarda os dados em `~/.local/share/meu-bot-video/` (uma
pasta por módulo; o Vídeo cartoon usa a raiz). O id, a porta e a pasta dos dados são os mesmos de quando os módulos
moravam aqui: quem já usava não perde nada.

## Instalar um módulo só, colando o link

Não precisa do produto inteiro. No meu-bot:

1. Abra **Módulos › Meus módulos › Importar pelo link**.
2. Cole o link do repositório do módulo, por exemplo `https://github.com/diegofornalha/meu-bot-video-colagem`.
3. Confira a prévia (nome, descrição, requisitos, porta, versão e commit) e clique em **Instalar**.

Vale também para um fork seu: o módulo importado pelo link fica em "Meus módulos", fixado no commit que você viu, e toma
o lugar do módulo de mesmo id que vem por este produto. **Atualizar** mostra o commit novo antes de trocar; **Remover**
tira o módulo e mantém os dados. Os requisitos de cada um estão no README do repositório dele.

## Contribuir

A mudança num módulo é uma PR **no repositório do módulo** (tabela acima): cada um tem o `CONTRIBUTING.md`, os testes
(`sh ferramentas/checar.sh`) e o changelog dele, e aceita PR de fork. Aqui só entra o que é do agregador:

- **levar a versão nova de um módulo a quem usa o produto**: depois de a marca `<id>-v<versão>` sair no repositório do
  módulo, rode `node ferramentas/fixar.mjs` (troca o `commit` da entrada pelo da marca mais nova) e abra a PR;
- **módulo novo no produto**: uma entrada `{"repo": "<url>", "commit": "<40 hex>", "id": "<id>"}` no `modulos.json` e
  uma linha na tabela acima. O repositório do módulo traz um `modulos.json` com um módulo só e uma porta que nenhum
  outro usa;
- as ferramentas e os workflows daqui.

## Como um módulo chega a quem usa

Cada entrada do `modulos.json` **fixa o commit** de uma marca de versão do repositório do módulo. O app baixa este
repositório (`git pull`), baixa cada módulo naquele commit (uma cópia por commit, que nunca muda) e reinstala sozinho o
módulo ligado cuja `versao` subiu. Sem `commit` o app seguiria o último commit de cada repositório; aqui a regra é fixar:

- o que chega às máquinas é o que passou na prova daqui (`ferramentas/checar.sh`), não o que acabou de entrar na `main`
  de um módulo;
- com o commit fixado o app não precisa consultar os oito repositórios a cada abertura: só baixa quando o commit muda;
- voltar atrás é reverter uma PR aqui.

O preço é uma PR aqui a cada versão de módulo (`node ferramentas/fixar.mjs` faz a troca).

## O que tem aqui

```
modulos.json              o produto e as entradas repo (URL, commit, id) dos módulos
ferramentas/checar.sh     a prova: o manifesto, cada repositório no commit fixado e os testes
ferramentas/manifesto.mjs as regras do modulos.json (as do meu-bot) e a conferência pela rede
ferramentas/fixar.mjs     fixa cada entrada no commit da marca mais nova do módulo
ferramentas/entrar.mjs    PR entra sozinha na main (workflow Entrar)
tests/modulos.test.mjs    testes das regras (sem rede)
```

`sh ferramentas/checar.sh` confere que cada entrada tem URL, id e commit válidos e, pela rede, que cada repositório
naquele commit traz um módulo só, com o id declarado, que nenhuma porta se repete, que o
commit é o da marca `<id>-v<versão>` e que a tabela deste README diz a porta certa. `SEM_REDE=1` pula a parte da rede.
Uma entrada com `pasta` (módulo morando aqui) continua aceita: scripts na pasta e versão igual à do `CHANGELOG.md` dela.

## PR entra sozinha

Como no meu-bot, PR de quem é do repositório entra na `main` sem ninguém apertar botão.

- `Testes` (`.github/workflows/testes.yml`) roda o `ferramentas/checar.sh` em toda PR, inclusive de fork e em rascunho.
- `Revisão Claude` (`.github/workflows/revisao-pr.yml`) comenta a PR quando ela abre. Precisa do segredo `CLAUDE_CODE_OAUTH_TOKEN`; sem ele, avisa e a PR segue.
- `Entrar` (`.github/workflows/entrar.yml` + `ferramentas/entrar.mjs`) roda ao fim da revisão e a cada commit, rótulo ou título novo: junta a PR com a `main` de agora, roda o `ferramentas/checar.sh` no resultado e, passando, mescla, apaga o branch e aponta para a `main` as PRs empilhadas nele. Marca de versão só é criada para módulo que mora numa pasta daqui; a dos módulos da tabela é do repositório de cada um.
- Segura a PR: rascunho, rótulo `nao-mesclar`, "NÃO MESCLAR" no título, conversa da revisão sem resolver, conflito ou checagem falhando. Depois de resolver as conversas, chame de novo: `gh workflow run entrar.yml`.
- PR empilhada (base em outro branch) espera a de baixo entrar. PR que mexe em `.github/workflows` entra à mão (o token do Actions não pode).

## Histórico

Até dezembro de 2026 os sete primeiros módulos moravam aqui, em pastas (`modulo*/`, `pagina/`, `estilos/`, `tela/`,
`generativo/`, `folhas/`, `cinema/`, `fantasia/`, `colagem/`). Cada um foi para o repositório dele com o histórico; o
que havia aqui continua no histórico do git e nas marcas antigas (`v0.9.0`, `tela-v0.2.14`, `video-generativo-v0.5.0`…).
O changelog de cada módulo segue no `CHANGELOG.md` do repositório dele; o `CHANGELOG.md` daqui é o do agregador.
