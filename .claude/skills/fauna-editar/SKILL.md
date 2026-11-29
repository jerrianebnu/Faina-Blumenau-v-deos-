---
name: fauna-editar
description: Edita um vídeo do Fauna de Blumenau a partir de link(s) do Google Drive e instruções em português, entregando o MP4 vertical 1080x1920. Use quando o usuário enviar links de vídeo (Drive ou diretos) e pedir edição, montagem, corte, legenda ou narração de vídeo de animais.
---

# Editar vídeo do Fauna de Blumenau (link + instruções → MP4)

## Regras de integridade (obrigatórias)

As características reais dos animais devem ser preservadas integralmente:

- NUNCA usar IA generativa, *upscaling* por IA, interpolação de quadros, remoção/adição de objetos,
  troca de fundo, "beautify", ou qualquer efeito que crie pixels que não foram filmados.
- Cores originais por padrão (`"cor": "natural"`). Não aplicar `documentario` sem pedido explícito.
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
  à esquerda, no terço inferior, durante todo o miolo do vídeo. Logo oficial acima dela,
  só se existir `public/brand/logo.png` (nunca recriar o logo).
- Vinheta de encerramento igual à abertura sobre o último plano + 0,5 s de preto.
- Som original do vídeo; trilha só se pedida. Sem legendas/ficha/local, salvo pedido.
- Vídeo curto (≤ ~20 s): usado inteiro, sem picotar.
- Estilo alternativo: `Estilo: documentário` (vinhetas em tela verde e manchete serifada).

## Regra da manchete

- Começa SEMPRE pelo local: **nome do bairro** se for em Blumenau; **nome da cidade** se for fora.
  Ex.: "Indaial: gambá-de-orelha-branca (*Didelphis albiventris*) entra em uma casa no bairro Warnow";
  "Itoupava Central: …".
- Frase direta no presente, fiel à informação recebida (texto/foto do usuário). Não inventar fatos.
- Nome científico entre parênteses e entre asteriscos (`*Didelphis albiventris*`) → itálico, sem caixa alta.
- Se o usuário mandar uma foto/print com a descrição, use-a só para redigir a manchete.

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

## Ajustes finos

Edite `projetos/<slug>/projeto.json` e rode só as etapas necessárias:
`npm run preparar -- <slug>` (cortes), `npm run montar -- <slug>` e `npm run renderizar -- <slug>`.
Textos/tempos finais ficam em `projetos/<slug>/plano.json` (pode editar e rodar só `renderizar`).
Identidade visual: `src/brand/theme.ts`.
