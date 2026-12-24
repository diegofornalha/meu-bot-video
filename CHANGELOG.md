# O que mudou no meu-bot-video

Uma seção por versão, a mais nova em cima, em linguagem de quem usa. A versão é a do `modulos.json` (campo `versao`,
formato `x.y.z`, como no meu-bot): é por ela que o app mostra o botão **Atualizar** no módulo. Regra em `README.md` › Versões.

## 0.10.0 · 23 dez 2026
### Novo
- Estilo novo, **Colagem de papel**, já montado: retalhos rasgados, jornal, fotos antigas e letras de bilhete presos numa parede escura, em creme, preto e um vermelho. Na virada a folha do dia rasga, a câmera passa pelo buraco e os agentes azuis assumem do outro lado.
### Saiba antes de usar
- É só na vertical. As cinco cenas dos agentes (WhatsApp, Financeiro, CRM, Navegador e Gmail) são fixas; o que muda são as cenas da dor, os textos e os números.
- O estilo tem menos área em movimento que os outros, de propósito: as peças param entre uma pose e outra, como papel de verdade.

## 0.9.0 · 9 dez 2026
### Novo
- Ao gerar o vídeo, o balão ganhou uma **barra de andamento** e o **tempo decorrido** desde o pedido. A barra anda por etapa (voz, som, render, acabamento, verificação), não por quadro: o render é o trecho mais longo e ela fica parada nele até terminar.

## 0.8.0 · 9 dez 2026
### Novo
- O Estúdio monta **dois motores de estilo ao mesmo tempo**. Antes era um por vez: quem criava dois vídeos de estilos novos via o segundo parado "na fila" por cerca de meia hora. O número muda nas opções do módulo ("Motores montados ao mesmo tempo", de 1 a 3); com 1, fica como era.
- Quem espera na fila vê quantas montagens estão na frente.
### Mudou
- O cenário de um vídeo (etapa Cenário) entra no mesmo limite: dá para pedir o cenário de um vídeo enquanto outro está sendo criado, e ele começa quando abrir vaga. Antes o segundo pedido era recusado.
- Render pesado continua um por vez, agora de verdade: o render de um vídeo e o render de teste da conferência de um motor esperam a vez um do outro. Antes os dois podiam rodar juntos e um atrasava o outro.
### Corrigido
- A fila de montagem sobrevive ao reinício do Estúdio (por exemplo, quando o app atualiza o módulo). Antes, o motor que estava esperando a vez era esquecido e só voltava se alguém pedisse o roteiro de novo.
### Saiba antes de usar
- Duas montagens gastam o dobro do seu uso do Claude ao mesmo tempo (com "vários agentes ao mesmo tempo" ligado, são seis agentes). Se a conta chegar ao limite, as duas param juntas.

## 0.7.0 · 8 dez 2026
### Novo
- Etapa nova, **Cenário**, entre a história e o roteiro, para quando a história se passa fora do cenário que o estilo já tem (um consultório, uma loja, uma oficina). No cartão da história, o aviso "precisa de um cenário novo" virou o botão **Criar o cenário desta história**.
- O agente propõe o cenário a partir do contexto: lê o seu pedido e a história escolhida e diz o lugar, o que se vê e os objetos em que cada cena acontece. Você ajusta o texto, pede outra proposta ou confirma. Nada é construído antes do seu OK.
- O cenário é construído numa cópia do motor que só aquele vídeo usa: o estilo continua como era para os outros vídeos. O cenário novo passa pela mesma conferência de um motor novo antes de o roteiro sair, e o roteiro já é escrito para o lugar novo.
- Toda história ganhou também "Criar um cenário próprio para esta história", para trocar o cenário mesmo quando o do estilo serviria. Clonar um vídeo leva o cenário junto.
### Mudou
- Cada história proposta diz onde se passa.
### Saiba antes de usar
- Criar um cenário usa o Claude deste computador por um bom tempo (estimativa: de 15 a 30 minutos) e só um cenário é criado por vez. Dá para seguir sem ele: "Seguir com o cenário do estilo".

## 0.6.1 · 3 dez 2026
### Corrigido
- A página do Estúdio volta sozinha se cair: antes ficava fora ("o serviço do módulo parou") até alguém desligar e ligar o módulo.

## 0.6.0 · 2 dez 2026
### Novo
- Narração opcional, na etapa Áudio: uma voz local (roda neste Mac, sem conta e sem enviar nada para fora) lê uma fala curta por cena. O agente escreve as falas e você edita; três vozes em português e três ritmos.
- A fala manda no tempo: a cena dura pelo menos a fala dela (dentro do limite da cena), e a trilha e os efeitos abaixam enquanto a voz fala.
- Aviso quando a fala não cabe na cena ("encurte o texto") e quando a gravação soa diferente do texto ("confira a pronúncia").
- "Preparar a voz local" baixa a voz (cerca de 350 MB) uma vez só. Vale nos estilos com minutagem editável.

## 0.5.0 · 2 dez 2026
### Novo
- Minutagem editável em mais quatro estilos: Art Deco (por grupo de planos), Blueprint, Crayon Book e Archive Lighttable. Cada estilo tem a sua faixa, medida: o Crayon Book e o Blueprint só encolhem, porque esticados reprovam na verificação de ritmo.
- Os estilos Art Deco, Blueprint e Crayon Book passam a vir com o módulo.
### Fica como está
- No Rhythm Game Show os tempos aparecem mas não dá para mexer: ele é todo na batida da música, e esticar uma cena tiraria os efeitos do compasso.

## 0.4.0 · 2 dez 2026
### Novo
- O roteiro mostra a minutagem: cada cena com o segundo em que começa e quanto dura, e você muda os segundos de cada uma. "Ajustar ao alvo" leva o total para a duração alvo do módulo (a opção "Duração alvo" passa a valer). Por enquanto nos estilos Cartoon 3D e Assembly-Line Diagram; nos outros os tempos aparecem sem deixar mexer.
- Etapa nova, **Áudio**, depois do roteiro e antes do vídeo: escolha a trilha da dor e a da virada e ouça o som do vídeo (trilha e efeitos) em poucos segundos, com as cenas marcadas numa régua. É opcional: dá para gerar o vídeo direto.
- O som acompanha a imagem em qualquer minutagem: esticar ou encolher uma cena leva junto os efeitos dela.
- O estilo Assembly-Line Diagram passa a vir com o módulo.
### Mudou
- Melhoria num estilo já montado chega a quem já o tem: ao subir, o Estúdio troca o motor antigo pelo novo e guarda o antigo em `copias/` na pasta de dados.
### Corrigido
- As ferramentas de render eram procuradas na Mesa (`~/Desktop/video-mkt-meu-bot`); agora ficam em `~/.local/share/meu-bot-video/fontes`.

## 0.3.0 · 1 dez 2026
### Novo
- Dá para trabalhar em vários vídeos ao mesmo tempo: o agente atende até 3 pedidos juntos (as ideias de um vídeo enquanto escreve o roteiro de outro) e o que passar disso espera a vez. Saiu o aviso "o agente já está trabalhando em outro pedido".
- Pedir um vídeo enquanto outro está sendo gerado não dá mais erro: ele entra na fila e começa sozinho quando o anterior termina. A geração continua sendo um vídeo por vez, porque cada uma usa a máquina inteira.
### Mudou
- O cartão final dos vídeos passa a divulgar o **meu-bot-video**: ícone, "meu-bot-video" e agentesgrok.com/meu-bot-video. Saem "Testar grátis por 3 dias" e "Sem cartão de crédito". Vale para os estilos montados daqui em diante; os estilos já prontos trocam o cartão numa próxima versão.
- O personagem principal não tem mais nome nem profissão fixos (era o "Dr. Rafael", advogado): a profissão e o nome do negócio vêm do seu pedido.
### Corrigido
- Quem instala o módulo pela primeira vez não recebe mais as avaliações, os projetos de exemplo e o histórico de outra pessoa.
- O registro do Estúdio (`server.log`) fica na pasta de dados, não na pasta do módulo.

## 0.2.0 · 30 nov 2026
### Novo
- Opção "Montar o motor com vários agentes ao mesmo tempo" na página do módulo: na 1ª vez de cada estilo, a montagem é dividida entre agentes simultâneos. Em teste; vem desligada.
- A tela de montagem mostra a etapa, os minutos e, com vários agentes, uma linha para cada um.
- Funciona em "Este Mac" pelo app meu-bot-video: o Estúdio abre dentro do app.
### Corrigido
- Seus projetos, seus gostos e os motores de estilo já montados ficam numa pasta de dados fora do módulo (`~/.local/share/meu-bot-video`): atualizar ou baixar o módulo de novo não apaga mais nada.
- O render falhava quando o módulo era baixado pelo app (faltava o Python do render). Agora ele é preparado ao ligar o módulo.
- "Testar conexão" dava erro mesmo com o Estúdio no ar.
- A montagem de um estilo confere o movimento antes de terminar, o que evita rodadas de correção.

## 0.1.0 · 25 nov 2026
- Primeira versão: Estúdio de vídeo com as etapas Estilo, Estrutura, Ideia e história, Roteiro, Render, Verificação e Entrega; memória de gostos; motores cartoon-3d, archive-lighttable, brick-toy, game-show, neon-tubes e os dois Vetor Flat.
