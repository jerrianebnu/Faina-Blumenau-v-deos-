---
name: fauna-editar
description: Edita um vídeo do Fauna de Blumenau a partir de link(s) do Google Drive e instruções em português, entregando o MP4 vertical 1080x1920. Use quando o usuário enviar links de vídeo (Drive ou diretos) e pedir edição, montagem, corte, legenda ou narração de vídeo de animais.
---

# Editar vídeo do Fauna de Blumenau (link + instruções → MP4)

## Regras de integridade (obrigatórias)

As características reais dos animais devem ser preservadas integralmente:

- NUNCA usar IA generativa, *upscaling* por IA, interpolação de quadros, remoção/adição de objetos,
  troca de fundo, "beautify", ou qualquer efeito que crie pixels que não foram filmados.
- COR PADRÃO (pedido do usuário): tom de documentário SEMPRE. Animais → "documental" (padrão automático, tom dourado visível; "quente-sutil" se pedirem mais leve);
  cenas com PESSOAS (selfie, entrevista, equipe) → marque `"cor": "quente"` na cena. Só use "natural" se pedirem.
- Presets de cor: `"cor": "quente"` (tom dourado estilo Secom, para entrevistas/pessoas)
  e `"cor": "quente-sutil"` (leve, para animais, preserva a coloração das espécies).
- Não aplicar efeitos além dos presets de cor acima.
- Velocidade real por padrão. Câmera lenta (`"permitirCameraLenta": true`) só se o usuário pedir.
- Nada de granulação, tom de cor ou filtros sobre o animal — só nas cartelas da marca.
- Enquadramento `auto`: vídeo horizontal aparece inteiro (sem cortar o animal). Só use `cortar`
  se o usuário pedir ou se o animal estiver claramente centralizado.
- Não inventar dados científicos: se o nome científico não foi informado e você não tiver certeza,
  deixe vazio e avise o usuário.

## Padrão visual (estilo oficial "fauna" — não alterar sem pedido)

Referência: vídeo do jacu enviado pelo Fauna de Blumenau.
- Vinheta de abertura SOBRE o 1º plano: caixa de cantos arredondados (contorno branco),
  sol amarelo na borda superior e "Fauna de Blumenau" sendo digitado (~2 s).
- Manchete em CAIXA ALTA, texto preto em faixas brancas (uma por linha) com bloco verde
  à esquerda, no terço inferior, durante todo o miolo do vídeo. Logo oficial (creme #F8E7BC,
  `public/brand/logo.png`) logo acima dela. Originais em `public/brand/originais/`. Nunca recriar o logo.
- Vinheta de encerramento igual à abertura sobre o último plano, mantida até o último quadro. SEM tela preta no final.
- Som original do vídeo; trilha só se pedida. Sem legendas/ficha/local, salvo pedido.
- Vídeo curto (≤ ~20 s): usado inteiro, sem picotar.
- Estilo alternativo: `Estilo: documentário` (vinhetas em tela verde e manchete serifada).

## Regra da manchete

- Formato: **LOCAL: frase**. LOCAL = **bairro** se for em Blumenau; **cidade** se for fora.
  Os dois-pontos aparecem SÓ depois do local; no resto da frase, nada de travessão nem outros dois-pontos.
  Ex. aprovado: "Indaial: Gambá-de-orelha-branca, um aliado da natureza que merece respeito e proteção".
- Tom de **educação ambiental**, não sensacionalista: valorize o animal, convide ao respeito/proteção.
  Evite narrar o "incidente" (ex.: "entrou em uma casa", "invadiu", "assustou").
- **Sem nome científico** na manchete.
- Concisa (até ~15 palavras) e criativa. Não inventar fatos.
- Proponha 3–4 opções e deixe o usuário escolher quando não houver manchete definida.
- Foto/print enviado junto serve só para entender o caso e redigir a manchete.

## Passo a passo

1. Converta a mensagem do usuário num pedido no formato de `PEDIDO-MODELO.md`
   (campos `Link:`, `Manchete:`, `Crédito final:` e, só se pedidos, `Narração:`, `Legendas:`, `Mostrar espécie:`…).
   Salve em `projetos/<slug>/pedido.txt` ou passe com `--texto`.
2. Rode (em segundo plano, leva alguns minutos):
   ```bash
   npm run editar -- projetos/<slug>/pedido.txt --projeto <slug>
   ```
   Para prévia rápida: acrescente `--rascunho`.
3. Se o download falhar com HTTP 403/404 ou "devolveu uma página", peça ao usuário para
   compartilhar como "Qualquer pessoa com o link" (um link por arquivo, não pasta).
4. Confira o resultado:
   - `ffprobe output/<slug>.mp4` → 1080×1920, h264, aac.
   - Extraia 4–6 quadros (`ffmpeg -ss T -i output/<slug>.mp4 -frames:v 1 ...`) e olhe-os:
     o animal está visível e não cortado? a manchete está legível e não cobre o animal?
   - Revise `projetos/<slug>/legendas-geradas.srt` se a narração veio de gravação (Whisper).
5. Entregue com a ferramenta de envio de arquivos (SendUserFile): `output/<slug>.mp4` e
   `output/<slug>-capa.jpg`. Diga ao usuário: no iPhone, abrir → Compartilhar → Salvar Vídeo.
6. Relate em português: trechos escolhidos (`projetos/<slug>/clipes.json`, com nota e origem),
   avisos do log (material insuficiente, legendas aproximadas) e o que pode ser ajustado.

## Escolha das cenas (olhe os vídeos!)

A nota automática não reconhece animais. Sempre extraia quadros de cada vídeo e escolha à mão
os momentos com o animal, gravando em `projeto.json`:
`"cenas": [{"arquivo": "IMG_0961.mov", "inicio": 6.0, "fim": 12.75}, …]` (na ordem desejada).
- Descarte trechos sem animal (selfies, falas para a câmera, chão, mão) — use a fala só como contexto
  (transcreva com Whisper para descobrir local, espécie, motivo).
- Se a ação acontece no terço inferior (ex.: animal saindo da caixa), use `"mancheteInicio": <s>`
  para a manchete e o logo entrarem só numa cena calma, sem cobrir o animal.
- Se o animal passa na faixa logo acima da manchete (ex.: filmado de dentro do carro, animal no meio da tela),
  mapeie a posição dele quadro a quadro e use `"logoAltura": 120` (logo menor, bloco mais compacto) e
  `"vinhetaDeslocamento": 60–120` (desce a caixa com o sol) para nada cobrir o animal.
- Imagem clara atrás dos textos (parede branca, concreto, céu branco): `"fundoClaro": true` → logo verde
  oficial (`public/brand/originais/fauna-de-blumenau-verde.png`) e véu escuro leve dentro da caixa da vinheta.
- Áudio: o usuário prefere o ÁUDIO ORIGINAL dos vídeos (mesmo com falas). Só troque por trilha se ele pedir.
- Conversa de fundo sem relação com o animal: cena com `"volume": 0` e trilha ambiente suave
  (`"trilha": "brand/trilha-ambiente.m4a"`, `"volumeTrilha": 0.5`). Pergunte antes, ou avise o que foi feito.
- Fala fora de contexto no som original (ex.: menção a comida oferecida ao animal): na cena, use
  `"silencios": [[inicio, fim]]` (tempo do arquivo original) — silencia só o áudio, sem cortar a imagem.
  Ache os limites transcrevendo janelas curtas com o Whisper.
- Links do Drive: arquivo precisa estar como "Qualquer pessoa com o link"; se o download cair numa
  página de login, peça ao usuário para liberar (ou anexar o vídeo no chat).
- Estabilização amplia a imagem (parece zoom). Se o usuário reclamar de zoom no vídeo, use `"estabilizar": false`
  para manter o enquadramento original.
- Zoom em VÍDEO: o usuário NÃO gostou (gambá da Escola Agrícola). Padrão para vídeo = original, sem zoom.
  Zoom vai-e-volta só para FOTO. (`zoomPontos` existe, mas só use se pedirem explicitamente.)
- PLACAS DE VEÍCULOS (e outros dados pessoais): sempre borrar. Crie `projetos/<p>/placas-clipe-NN.json`
  e o `preparar` aplica `scripts/borrar-placas.py` (OpenCV) no clipe. Com câmera em movimento, use
  `{"pontos": [[t, x, y, w, h], …]}` medidos a cada ~0,3–0,5 s em quadros com grade (o rastreador
  automático CSRT confunde placa com lanterna). Confira quadro a quadro depois. Requer
  `pip install opencv-contrib-python-headless`.
- Manchetes em tom "machadiano" (Machado de Assis) foram aprovadas: inversões, antíteses, elegância.
- MARCA PADRÃO: sempre Fauna de Blumenau. Só use Fauna de Bombinhas quando o usuário avisar explicitamente.
- OUTRA MARCA — FAUNA DE BOMBINHAS: mesmo estilo, com `"logo": ""`, `"vinhetaTexto": ["Fauna de", "Bombinhas"]`
  e `"rodape": "brand/bombinhas/banner-guia-fauna.png"` (banner na base da tela, largura total).
  Manchete começa pelo bairro de Bombinhas (ex.: "Centro: …").
- Animal na metade de baixo da tela: `"textosNoTopo": true` (caixa da vinheta e manchete no topo).
  Se só parte do vídeo precisa disso: `"textosNoTopoAte": <segundo do vídeo final>` — depois os textos descem.
- Câmera lenta só quando pedida: repita a cena com `"velocidade": 0.3` e `"volume": 0` (sem quadros inventados).
- Várias fotos: o usuário prefere `"zoom": "vai-e-volta"` em cada uma (~6,5 s) e `"transicao": 1.2` (fusão suave).
  Vídeo curto + câmera lenta: cena normal e depois a mesma com `"velocidade": 0.4`, `"volume": 0`.
- FOTO como vídeo: converta em clipe (`ffmpeg -loop 1 -framerate 30 -i foto.jpg -f lavfi -i anullsrc … -t 12`),
  `"estabilizar": false`, cena com `"zoom": "vai-e-volta"`, `"zoomOrigem": "<x% y%>"` (onde está o animal)
  e `"zoomIntensidade": 0.18`; trilha suave. Som das vinhetas: DESLIGADO por padrão — o "pop" sintético foi reprovado. Só use `"somVinheta"` com o som original aprovado pelo usuário.
- Manchete: o usuário prefere CONCISA e com a IMPORTÂNCIA do animal (ex.: "a coral-verdadeira ajuda a
  manter o equilíbrio da mata"). Mande 5 opções curtas.
- Crédito de quem filmou/flagrou pode ir na manchete (ex.: "Fortaleza: Evandro flagrou um esquilo, …").
- Metadados do iPhone trazem GPS (`com.apple.quicktime.location.ISO6709`) — ajudam a achar o local,
  mas confirme o bairro com o usuário.

## Selfie + voz sobre as cenas (padrão para vídeos de soltura)

Quando o usuário pedir para começar pela selfie e manter a voz:
- 1ª cena = selfie (`"volume": 0` na cena, pois a fala vira narração), cortada no fim de uma frase.
- `"narracao": {"modo": "arquivo", "arquivo": "<selfie>.mov", "fim": <s>}` com `"narracaoInicio": 0`:
  a voz continua sobre as cenas seguintes; corte antes de "vamos acompanhar?" e afins.
  O "fim" deve cair DENTRO da pausa (ache-a com silencedetect + Whisper em trechos curtos);
  fade de saída curto (0,15 s) para não engolir a última sílaba nem deixar o início da próxima palavra.
- Manchete + logo ficam até a vinheta final (padrão, preferência do usuário). Só use `mancheteJanelas`
  se ele pedir explicitamente para limitar.
- O som ambiente das cenas abaixa sob a voz (`"volumeSobVoz": 0.25`) e volta depois.
- Use o Whisper para achar os tempos das frases e confira o áudio final transcrevendo o MP4.

## Ajustes finos

Edite `projetos/<slug>/projeto.json` e rode só as etapas necessárias:
`npm run preparar -- <slug>` (cortes), `npm run montar -- <slug>` e `npm run renderizar -- <slug>`.
Textos/tempos finais ficam em `projetos/<slug>/plano.json` (pode editar e rodar só `renderizar`).
Identidade visual: `src/brand/theme.ts`.

## Descrição do post (legenda)

- Sempre dentro de bloco de código (caixinha de copiar). Cada parágrafo numa ÚNICA linha (sem quebras no meio
  da frase); parágrafos separados por uma linha em branco.
- NÃO descreva o que o vídeo mostra (o vídeo já mostra). 1ª linha: só o nome da espécie com o científico
  (ex.: "🦔 Porco-espinho (Coendou spinosus)"), salvo resgates/casos em que o usuário pedir o relato.
- Concisa: SÓ 2 informações — o que aconteceu + uma curiosidade ("❓ Você sabia?", sempre com ❓, nunca ✨).
  "❓ Você sabia?" fica SOZINHO na linha, seguido de uma linha em branco, e o texto vem no parágrafo seguinte.
  Cada FRASE (terminada em ponto) é um parágrafo próprio, com uma linha em branco entre elas.
  Use "serpente", nunca "cobra".
  Depois do "❓ Você sabia?", SÓ 2 informações (2 frases/parágrafos), nunca 3.
  Sem dicas extras ("ao avistar fauna…"). Não repita o bairro no texto (já vai no 📍).
  Se for jovem, fale dos jovens. Nada de inventar diagnóstico.
- Figurinhas no início dos parágrafos (🐦 🩺 💚 ❓ 🌙 🙏). Final: `📍 Bairro` (SÓ o bairro, sem a cidade; fora de Blumenau, a cidade) e `📸 @autor`.
- Agradecimentos (quando houver): `🙏 Agradecimentos:` — primeiro o Programa de Resgate de Fauna Silvestre
  da SEMMAS (@prefeiturabnu), depois a equipe do @saasblu do @hev.furb com os @ da equipe.
