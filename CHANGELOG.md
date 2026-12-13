# O que mudou no meu-bot-video (o agregador)

Este arquivo é o do repositório que lista os módulos. O que mudou em cada módulo está no `CHANGELOG.md` do repositório
dele (tabela no `README.md`).

## Dezembro de 2026 · o repositório vira agregador
- O `modulos.json` passa a apontar para o repositório de cada módulo, com o commit fixado: Vídeo cartoon 0.9.2, Vídeo de
  tela 0.2.15, Vídeo generativo 0.5.2, Folha de quadros 0.2.2, Vídeo de cinema 0.2.1, Vídeo de fantasia 0.1.1, Vídeo de
  colagem 0.1.1 e, novo no produto, Vídeo bíblico 0.1.1.
- As pastas dos módulos saíram daqui: cada uma está, com o histórico, no repositório do módulo.
- Para quem já usava: o id, a porta e a pasta dos dados (`~/.local/share/meu-bot-video`) de cada módulo são os mesmos. O
  app baixa os módulos dos repositórios novos e reinstala sozinho os que estavam ligados; projetos, gostos, opções e
  credenciais ficam como estavam.
- Precisa de um meu-bot que entenda entradas `repo` (core 1.12.0 ou mais novo).

O changelog do Vídeo cartoon até a 0.9.0, que ficava neste arquivo, está em
[meu-bot-video-cartoon](https://github.com/diegofornalha/meu-bot-video-cartoon/blob/main/CHANGELOG.md).
