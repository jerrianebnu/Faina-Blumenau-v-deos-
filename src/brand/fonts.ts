import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

// Fontes locais (licença OFL) em public/fonts — funcionam offline e no iPhone/Studio.
const arquivos: Array<{family: string; file: string; weight: string; style?: string}> = [
  {family: 'Cormorant Garamond', file: 'cormorant-garamond-latin-500-normal.woff2', weight: '500'},
  {family: 'Cormorant Garamond', file: 'cormorant-garamond-latin-600-normal.woff2', weight: '600'},
  {family: 'Cormorant Garamond', file: 'cormorant-garamond-latin-700-normal.woff2', weight: '700'},
  {family: 'Cormorant Garamond', file: 'cormorant-garamond-latin-500-italic.woff2', weight: '500', style: 'italic'},
  {family: 'Cormorant Garamond', file: 'cormorant-garamond-latin-600-italic.woff2', weight: '600', style: 'italic'},
  {family: 'Quicksand', file: 'quicksand-latin-500-normal.woff2', weight: '500'},
  {family: 'Quicksand', file: 'quicksand-latin-600-normal.woff2', weight: '600'},
  {family: 'Rubik', file: 'rubik-latin-700-normal.woff2', weight: '700'},
  {family: 'Rubik', file: 'rubik-latin-800-normal.woff2', weight: '800'},
  {family: 'Rubik', file: 'rubik-latin-700-italic.woff2', weight: '700', style: 'italic'},
  {family: 'Rubik', file: 'rubik-latin-800-italic.woff2', weight: '800', style: 'italic'},
  {family: 'Montserrat', file: 'montserrat-latin-400-normal.woff2', weight: '400'},
  {family: 'Montserrat', file: 'montserrat-latin-500-normal.woff2', weight: '500'},
  {family: 'Montserrat', file: 'montserrat-latin-600-normal.woff2', weight: '600'},
  {family: 'Montserrat', file: 'montserrat-latin-700-normal.woff2', weight: '700'},
];

let carregado = false;
export const carregarFontes = () => {
  if (carregado) return;
  carregado = true;
  for (const f of arquivos) {
    loadFont({
      family: f.family,
      url: staticFile(`fonts/${f.file}`),
      weight: f.weight,
      style: f.style ?? 'normal',
    });
  }
};
