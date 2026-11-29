# Fauna de Blumenau — edição automatizada de vídeos

Fluxo de edição para vídeos **verticais 1080 × 1920 (9:16) em MP4**, com visual de documentário
de natureza. Usa **Remotion** (montagem, títulos animados, legendas, créditos) e **FFmpeg**
(seleção de cenas, cortes, estabilização, cor, áudio).

```
input/<projeto>/        vídeos originais (.MOV/.MP4 do iPhone) e gravação da narração
projetos/<projeto>/     projeto.json (textos) + arquivos gerados (analise, clipes, narracao, plano)
public/work/<projeto>/  clipes tratados (gerados, fora do git)
output/                 MP4 final + capa JPG (fora do git)
src/                    composições Remotion + identidade visual
scripts/                etapas automatizadas (Node + FFmpeg)
.claude/skills/         Agent Skills oficiais do Remotion (remotion-dev/skills)
```

## Instalação

```bash
npm install
sudo apt-get install -y ffmpeg espeak-ng mbrola mbrola-br4   # macOS: brew install ffmpeg espeak-ng
npm run verificar        # confere FFmpeg, filtros, TTS, navegador e skills
npm run whisper:instalar # compila whisper.cpp e baixa o modelo "small" (≈490 MB) para .whisper/
```

## Jeito mais simples: link + instruções → MP4

1. No iPhone, envie o(s) vídeo(s) ao **Google Drive** e compartilhe como *“Qualquer pessoa com o link”*.
2. Preencha o pedido (modelo em [`PEDIDO-MODELO.md`](PEDIDO-MODELO.md)) e mande numa sessão do Claude —
   a skill `fauna-editar` cuida do resto e devolve o MP4 na conversa.
3. Ou rode você mesmo: `npm run editar -- pedido.txt`.

## Integridade das imagens

As características reais dos animais são preservadas: **cores originais** (sem saturação/matiz/nitidez
artificial), **velocidade real** (câmera lenta só se pedida), **nenhuma IA generativa**, interpolação de
quadros ou preenchimento inventado, e **sem filtros sobre o animal** (granulação e tom dourado só nas
cartelas da marca). Vídeos horizontais aparecem **inteiros** por padrão, para não cortar o animal.
Transformações aplicadas: corte de tempo, enquadramento, estabilização geométrica e conversão técnica HDR→SDR.

## Uso rápido

```bash
npm run demo             # gera vídeos de teste sintéticos e roda o fluxo inteiro → output/demo.mp4
npm run studio           # abre o Remotion Studio para pré-visualizar/ajustar
```

### Projeto novo

1. Crie `input/<projeto>/` e coloque os vídeos originais.
2. Crie `projetos/<projeto>/projeto.json` (copie de `projetos/demo/projeto.json`).
3. Rode `npm run video -- <projeto>` (ou `-- <projeto> --rascunho` para uma prévia rápida em meia resolução).

O resultado fica em `output/<projeto>.mp4` e `output/<projeto>-capa.jpg`.

## Etapas do fluxo

| Etapa | Script | O que faz |
|---|---|---|
| 0. Importar (opcional) | `npm run importar -- <p> <link>` | Baixa originais de links do Google Drive (“Qualquer pessoa com o link”) ou links diretos para `input/<p>/` |
| 1. Narração e legendas | `npm run narrar -- <p>` | TTS em PT-BR (espeak-ng/MBROLA) ou sua gravação transcrita pelo **Whisper local**; legendas palavra a palavra + `legendas-geradas.srt` para revisão |
| 2. Melhores cenas | `npm run analisar -- <p>` | Detecta cortes de cena e dá nota (nitidez, exposição, cor, estabilidade) a cada trecho |
| 3. Cortes e enquadramento | `npm run preparar -- <p>` | Corta os melhores trechos, estabiliza (vid.stab, 2 passadas), converte HDR→SDR, enquadra em 9:16 — cores originais |
| 4. Plano de edição | `npm run montar -- <p>` | Gera `plano.json` (editável à mão) com clipes, textos, legendas e créditos |
| 5. Renderização | `npm run renderizar -- <p>` | Remotion → MP4 H.264 High/AAC, 30 fps, `faststart` (compatível com iPhone, Reels, Shorts, TikTok) |

## projeto.json

```jsonc
{
  "episodio": "Episódio 01",
  "titulo": "Guardiões da Mata",
  "subtitulo": "A vida secreta da Mata Atlântica",
  "especie": {"nomePopular": "Tucano-de-bico-verde", "nomeCientifico": "Ramphastos dicolorus", "detalhe": "Ramphastidae · Mata Atlântica"},
  "local": "Parque Nacional da Serra do Itajaí · Blumenau/SC",
  "narracao": {
    "modo": "tts",               // "tts" | "arquivo" | "nenhuma"
    "texto": "Frases da narração. Uma legenda por frase.",
    "voz": "auto",               // auto = mb-br4 (MBROLA) se instalada, senão pt-br
    "velocidade": 150
    // modo "arquivo": "arquivo": "narracao.m4a" (em input/<projeto>/); legendas pelo Whisper
    // ("modeloWhisper": "small" | "base" | "medium"…) ou "legendas": "legendas.srt" (revisadas)
  },
  "trilha": "brand/trilha-ambiente.m4a", // ou sua música licenciada em public/
  "enquadramento": "auto",       // auto | "inteiro" (quadro completo) | "cortar" (preenche 9:16) | "desfocado"
  "estabilizar": true,
  "cor": "natural",              // "natural" (cores originais) | "documentario" (contraste leve)
  "movimento": "nenhum",         // "suave" = zoom digital lento de 4%
  "permitirCameraLenta": false,  // true = desacelera planos se faltar imagem para a narração
  "selecao": {"limiarCena": 0.3, "janela": 4, "maxPorTrecho": 6, "ordem": "cronologica"},
  "duracaoAlvo": 0,              // 0 = automático (cobre a narração)
  "creditos": [{"funcao": "Imagens", "nomes": ["…"]}],
  "assinatura": "Conhecer para preservar."
}
```

## Identidade visual

Definida em `src/brand/theme.ts` (cores, fontes, zonas seguras, tempos) — mude ali e todos os vídeos acompanham.

- **Paleta**: verde-mata `#0E2A1F`, musgo `#3F6B4E`, âmbar `#D9A441`, creme `#F4EEE1`, carvão `#0A0D0B`.
- **Tipografia**: Cormorant Garamond (títulos, serifada clássica) + Montserrat espaçada (rótulos). Fontes locais OFL em `public/fonts`.
- **Elementos**: emblema (folha + beija-flor, desenhado em traço), vinheta de abertura com feixe de luz,
  título com revelação palavra a palavra, ficha da espécie (lower third), assinatura + marcador de local,
  legendas com destaque âmbar, vinheta/granulação de película, cartela de créditos, capa vertical.
- **Zonas seguras** para Reels/TikTok/Shorts respeitadas (topo 230 px, base 360 px, direita 150 px).

Composições no Studio: `FaunaDoc` (vídeo completo), `Vinheta-Abertura`, `Capa` (still).

## Material do iPhone

- Vídeos HEVC/HDR (Dolby Vision/HLG) são convertidos para SDR BT.709 automaticamente; a rotação é respeitada.
- Prefira gravar em 1080p ou 4K a 30 fps. Gravações horizontais são reenquadradas para 9:16.
- Narração: grave no app Gravador e coloque o `.m4a` em `input/<projeto>/`.
- O MP4 final (H.264 + AAC, `faststart`) abre direto no app Fotos/Arquivos do iPhone.

## iPhone: enviar originais e baixar o vídeo editado

O processamento roda em um computador/servidor (Node + FFmpeg + Chromium), não no iPhone.
Caminhos testados/possíveis para levar e trazer arquivos:

| Caminho | Enviar originais | Baixar o MP4 | Observações |
|---|---|---|---|
| **App Claude (sessão na nuvem)** | ⚠️ anexos do chat são pensados para imagens/texto | ✔ o vídeo é enviado como arquivo na conversa → abrir → Compartilhar → **Salvar Vídeo** | o ambiente de nuvem é temporário: baixe logo após o render |
| **GitHub pelo Safari** (`Add file → Upload files`) | ✔ até **25 MB por arquivo** (≈ 20–30 s em 1080p HEVC) | ✔ arquivos até 100 MB via “View raw/Download” | vídeos não são versionados por padrão (`.gitignore`); suba numa branch de trabalho |
| **App Working Copy (git no iOS) + Git LFS** | ✔ arquivos grandes (até 2 GB com LFS) | ✔ | exige configurar LFS no repositório |
| **Google Drive** (app Drive no iPhone → enviar → compartilhar “Qualquer pessoa com o link”) | ✔ `npm run importar -- <p> <link>` — sem limite prático de tamanho | ✔ envie o MP4 de volta ao Drive manualmente | domínios do Drive liberados no ambiente de nuvem; links de pasta não (compartilhe arquivo a arquivo) |
| **iCloud/Dropbox** | ⚠️ domínios não liberados no ambiente de nuvem | — | prefira o Drive |
| **Mac/PC com AirDrop** | ✔ AirDrop/cabo para `input/<projeto>/` | ✔ AirDrop do `output/*.mp4` | melhor opção para 4K e sessões longas |

Dicas: no iPhone, *Ajustes › Câmera › Formatos › Mais Compatível* grava em H.264 (arquivos maiores, porém
sem HDR); o fluxo também aceita HEVC/HDR e converte para SDR. Para enviar menos dados, grave em 1080p/30.
