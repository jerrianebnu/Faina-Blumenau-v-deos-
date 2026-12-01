/**
 * Identidade visual — Fauna de Blumenau
 * Inspirada em documentários de natureza: tons de mata atlântica ao entardecer,
 * tipografia serifada clássica para títulos e sans geométrica espaçada para rótulos.
 *
 * Altere aqui para mudar a identidade de TODOS os vídeos.
 */
export const cores = {
  /** Verde-mata profundo — fundos, cartelas */
  mata: '#0E2A1F',
  /** Verde-musgo — elementos secundários */
  musgo: '#3F6B4E',
  /** Âmbar dourado (luz do fim de tarde) — destaques, fios, ícones */
  ambar: '#D9A441',
  /** Âmbar claro — brilho/realce */
  ambarClaro: '#F2C979',
  /** Creme — texto principal sobre imagem */
  creme: '#F4EEE1',
  /** Carvão — sombras, barras cinematográficas */
  carvao: '#0A0D0B',
  /** Verde-folha — barra vertical da manchete e detalhes das vinhetas */
  verde: '#5FA86F',
  /** Branco suave — texto da manchete */
  branco: '#FFFFFF',
  /** Terra — detalhes quentes */
  terra: '#8A5A33',
} as const;

/** Estilo oficial Fauna de Blumenau (vídeo de referência do jacu). */
export const estiloFauna = {
  /** Sol amarelo da vinheta */
  sol: '#F5C518',
  /** Bloco verde atrás da manchete */
  verdeBloco: '#1E5A31',
  /** Faixas da manchete */
  faixa: '#FFFFFF',
  textoManchete: '#111111',
  fonteVinheta: 'Quicksand, "Helvetica Neue", Arial, sans-serif',
  fonteManchete: 'Rubik, "Arial Black", Arial, sans-serif',
  /** Duração da vinheta de abertura sobre o 1º plano (s) */
  abertura: 2.2,
  /** Duração da vinheta de encerramento sobre o último plano (s) */
  encerramento: 2.6,
  /** Tela preta ao final (s) — 0: o vídeo termina na última cena, com a vinheta. */
  pretoFinal: 0,
} as const;

export const fontes = {
  titulo: '"Cormorant Garamond", "Times New Roman", serif',
  rotulo: 'Montserrat, "Helvetica Neue", Arial, sans-serif',
} as const;

/** Formato vertical 9:16 (Reels, Shorts, TikTok, Stories). */
export const formato = {
  largura: 1080,
  altura: 1920,
  fps: 30,
} as const;

/**
 * Zonas seguras para redes verticais: a interface do app cobre o topo,
 * a base (legenda/botões) e a lateral direita (curtir/comentar).
 */
export const zonaSegura = {
  topo: 230,
  base: 360,
  esquerda: 72,
  direita: 150,
} as const;

/** Durações padrão (segundos). */
export const tempos = {
  /** Vinheta inicial */
  abertura: 2.6,
  /** Vinheta final */
  creditos: 2.6,
  /** Fusão entre planos */
  transicao: 0.5,
  /** Tempo em tela da manchete (sobre o 1º plano) */
  manchete: 4.5,
} as const;

/** Sombra discreta para texto branco sobre imagem. */
export const sombraSuave = '0 1px 3px rgba(0,0,0,0.45), 0 4px 18px rgba(0,0,0,0.35)';

export const sombraTexto =
  '0 2px 6px rgba(0,0,0,0.55), 0 8px 30px rgba(0,0,0,0.45)';
