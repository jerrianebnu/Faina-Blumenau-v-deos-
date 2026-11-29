import React from 'react';
import {AbsoluteFill, CanvasImage, staticFile} from 'remotion';
import {carregarFontes} from './brand/fonts';
import {cores, fontes, sombraTexto, zonaSegura} from './brand/theme';
import {Emblema} from './components/Emblema';
import {VinhetaCinematica} from './components/VinhetaCinematica';

carregarFontes();

export type CapaProps = {
  imagem: string;
  titulo: string;
  nomeCientifico: string;
  episodio: string;
};

/** Capa/miniatura vertical (1080×1920) para Reels/Shorts. */
export const Capa: React.FC<CapaProps> = ({imagem, titulo, nomeCientifico, episodio}) => (
  <AbsoluteFill style={{backgroundColor: cores.mata}}>
    {imagem ? (
      <CanvasImage src={staticFile(imagem)} fit="cover" style={{width: '100%', height: '100%'}} />
    ) : null}
    <VinhetaCinematica granulacao={0.05} />
    <AbsoluteFill
      style={{
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: zonaSegura.base + 80,
        paddingLeft: zonaSegura.esquerda,
        paddingRight: zonaSegura.esquerda,
        gap: 24,
      }}
    >
      <Emblema tamanho={120} />
      <span style={{fontFamily: fontes.rotulo, fontWeight: 600, fontSize: 28, letterSpacing: 9, color: cores.ambar, textShadow: sombraTexto}}>
        {episodio.toUpperCase()}
      </span>
      <span
        style={{
          fontFamily: fontes.titulo,
          fontWeight: 700,
          fontSize: 140,
          lineHeight: 1,
          textAlign: 'center',
          color: cores.creme,
          textShadow: sombraTexto,
        }}
      >
        {titulo}
      </span>
      <span style={{fontFamily: fontes.titulo, fontStyle: 'italic', fontSize: 56, color: cores.ambarClaro, textShadow: sombraTexto}}>
        {nomeCientifico}
      </span>
    </AbsoluteFill>
  </AbsoluteFill>
);
