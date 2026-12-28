import {z} from 'zod';

/** Um trecho de legenda (tempo em ms relativo ao início da narração). */
export const legendaSchema = z.object({
  text: z.string(),
  startMs: z.number(),
  endMs: z.number(),
  timestampMs: z.number().nullable(),
  confidence: z.number().nullable(),
});

export const clipeSchema = z.object({
  /** Caminho relativo a public/ (ex.: "work/tucano/clipe-01.mp4") */
  arquivo: z.string(),
  /** Duração útil do clipe em segundos (já cortado e estabilizado). */
  duracao: z.number().positive(),
  /** Pequeno zoom lento (efeito Ken Burns) para dar vida ao plano. */
  zoom: z.enum(['entrar', 'sair', 'vai-e-volta', 'nenhum']),
  /** Ponto para onde o zoom aproxima (CSS transform-origin, ex.: "33% 35%" = onde está o animal). */
  zoomOrigem: z.string().optional(),
  /** Intensidade do zoom vai-e-volta (0.08 = 8%). */
  zoomIntensidade: z.number().min(0).max(0.4).optional(),
  /** Zoom por pontos no tempo do clipe: [segundo, escala, x%, y%] — aproxima e afasta sem cortar o vídeo. */
  zoomPontos: z.array(z.tuple([z.number(), z.number(), z.number(), z.number()])).optional(),
  /** Velocidade de reprodução (1 = normal; <1 = câmera lenta). */
  velocidade: z.number().min(0.25).max(4),
  /** Volume do som original deste plano (0 = mudo, ex.: quando a fala vira narração). */
  volume: z.number().min(0).max(1).optional(),
  /** Trechos [inicio, fim] (s, relativos ao início do clipe) com o som silenciado, sem cortar a imagem. */
  silencios: z.array(z.tuple([z.number(), z.number()])).optional(),
});

export const faunaDocSchema = z.object({
  /** "fauna" = estilo oficial (caixa com sol, faixas brancas, logo); "documentario" = alternativo. */
  estilo: z.enum(['fauna', 'documentario']),
  /** Manchete principal. "*texto*" = itálico (ex.: nome científico). */
  manchete: z.string(),
  /** Segundo em que a manchete (e o logo) entram; 0 = logo após a vinheta. Útil para não cobrir a ação. */
  mancheteInicio: z.number().min(0),
  /** Altura do logo (px). Menor quando o animal passa logo acima da manchete. Padrão 180. */
  logoAltura: z.number().min(60).max(300).optional(),
  /** Imagem clara (parede branca, concreto, céu): logo verde oficial e caixa com véu escuro. */
  fundoClaro: z.boolean().optional(),
  /** Texto da caixa da vinheta (marca), ex.: ["Fauna de", "Bombinhas"]. */
  vinhetaTexto: z.array(z.string()).optional(),
  /** Imagem de rodapé da marca, largura total na base da tela (ex.: banner da Fauna de Bombinhas). */
  rodape: z.string().optional(),
  /** Duração da fusão entre cenas (s); padrão 0,5. */
  transicao: z.number().min(0.1).max(3).optional(),
  /** Vinheta e manchete no topo da tela (animal na metade de baixo). */
  textosNoTopo: z.boolean().optional(),
  /** Tamanho da letra da manchete (px); padrão 46. */
  mancheteFonte: z.number().min(24).max(70).optional(),
  /** Distância da manchete até a base da tela (px); padrão 300. */
  mancheteBaixo: z.number().min(120).max(900).optional(),
  /** Segundo do vídeo final a partir do qual os textos voltam para baixo. */
  textosNoTopoAte: z.number().optional(),
  /** Som curto ("pop") nas entradas da vinheta, do logo/manchete e do encerramento. Vazio = sem som. */
  somVinheta: z.string().optional(),
  volumeSomVinheta: z.number().min(0).max(1).optional(),
  /** Desloca a caixa das vinhetas para baixo (px), sem cobrir o animal. */
  vinhetaDeslocamento: z.number().min(0).max(250).optional(),
  /** Janelas [inicio, fim] (s) em que a manchete + logo aparecem; vazio = padrão. */
  mancheteJanelas: z.array(z.tuple([z.number(), z.number()])).optional(),
  /** Letreiros com tempo: "legenda" (frase de contexto, aparece e some) ou "nome" (nome + função de quem fala). */
  letreiros: z
    .array(
      z.object({
        tipo: z.enum(['legenda', 'nome', 'repost']),
        texto: z.string(),
        subtitulo: z.string().optional(),
        /** "suave" (padrão): faixa escura translúcida; "faixa": grande, preta sobre branco (legendas educativas). */
        estilo: z.enum(['suave', 'faixa']).optional(),
        inicio: z.number().min(0),
        fim: z.number().min(0),
      }),
    )
    .optional(),
  /** Volume do som ambiente enquanto a narração/voz toca. */
  volumeSobVoz: z.number().min(0).max(1).optional(),
  /** Logo oficial em public/ (PNG transparente) ou vazio. */
  logo: z.string(),
  clipes: z.array(clipeSchema),
  /** "faixa": vídeo horizontal inteiro no centro → manchete na área livre acima. */
  layout: z.enum(['cheio', 'faixa']),
  /** Textos extras — desligados no padrão; ligue só quando pedido. */
  extras: z.object({
    especie: z.boolean(),
    legendas: z.boolean(),
    local: z.boolean(),
  }),
  especie: z.object({
    nomePopular: z.string(),
    nomeCientifico: z.string(),
    detalhe: z.string(),
  }),
  local: z.string(),
  /** Arquivo de narração em public/ (ou vazio para sem narração). */
  narracao: z.string(),
  /** Atraso da narração após o fim da abertura (s). */
  narracaoInicio: z.number(),
  /** Trilha de fundo em public/ (ou vazio). */
  trilha: z.string(),
  volumeTrilha: z.number().min(0).max(1),
  /** Volume do som ambiente original dos clipes (natureza). */
  volumeAmbiente: z.number().min(0).max(1),
  legendas: z.array(legendaSchema),
  /** Linha de crédito na vinheta final (ex.: "Imagens: Ana Souza"). */
  credito: z.string(),
  /** Assinatura opcional na vinheta final (ex.: "@faunadeblumenau"). */
  assinatura: z.string(),
});

export type FaunaDocProps = z.infer<typeof faunaDocSchema>;
export type Clipe = z.infer<typeof clipeSchema>;
