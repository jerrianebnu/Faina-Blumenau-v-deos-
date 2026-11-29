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
  /** Terra — detalhes quentes */
  terra: '#8A5A33',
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
  abertura: 3.2,
  creditos: 5.5,
  transicao: 0.6,
} as const;

export const sombraTexto =
  '0 2px 6px rgba(0,0,0,0.55), 0 8px 30px rgba(0,0,0,0.45)';
