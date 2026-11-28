# Estilos do Grok Bot (Vetor Flat)

Trazidos do computador do Grok Bot (o "box") em 25/11/2026. Nada aqui muda o que já existia no projeto.

| pasta | o que é |
|---|---|
| `../motores/vetor-flat/` | **motor no contrato** (`estilos/CONTRATO.md`): Vetor Flat sem ATO, história "Rafael Contra o Relógio". O roteiro troca as cores do elenco e a frase digitada |
| `../motores/vetor-flat-atos/` | **motor no contrato**: Vetor Flat com banner de ATO + barra das 9 etapas, história "O Cavaleiro e o Dragão". Por enquanto não lê nada do roteiro |
| `gosto-vetor-flat.json` | o "gosto" do estilo: formato, paleta, elenco (Rafael e vizinho com as cores), regras de texto e de som, modos com e sem ATO, cartão final |
| `roteiros/` | os prompts e roteiros dos vídeos já feitos e os 10 roteiros narrados de 60 s (`shorts-narrados-60s.md`) |
| `fontes/<vídeo>/` | o código original de cada vídeo (scene.html / scene.js / audio.py / render.js). Os caminhos dentro deles apontam para `/workspace/...` do box: é referência, não roda direto aqui |
| `videos/` | os MP4 entregues · `folhas/` as folhas de quadros · `cenas-reais/` as 10 cenas realistas geradas por imagem |

## Como os motores Vetor Flat funcionam
`index.html` (SVG 1080×1920, fontes e flubber locais) → `main.js` lê `roteiro.json`, carrega `scene.js`, espera as fontes e expõe
`window.DUR = 120`, `window.render(t)` e `window.READY`. O `mix.py` só copia a `trilha.flac` (trilha procedural pronta, 48 kHz) para `out/mix.wav`,
porque o som foi sintetizado com scipy (`audio_procedural.py`), que o `.venv` daqui não tem.

Limites (honestos): a história, os tempos e quase todos os textos são fixos; para outra história o caminho é pedir ao agente uma
versão nova do `scene.js` usando este como base. Duram 120 s (o CONTRATO fala em 40–60 s; a preferência para estes é 120 s).

Conferir: `sh ferramentas/conferir-motor.sh vetor-flat` (quadros + som) ou com `--video` (render de teste + qa_motion; demora).
