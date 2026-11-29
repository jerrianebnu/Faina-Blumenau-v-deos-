import React from 'react';
import {AbsoluteFill, CanvasImage, staticFile} from 'remotion';
import {carregarFontes} from './brand/fonts';
import {cores, fontes, sombraSuave, zonaSegura} from './brand/theme';

carregarFontes();

export type CapaProps = {
  imagem: string;
  manchete: string;
};

/** Capa/miniatura vertical (1080×1920): quadro real do vídeo + manchete no padrão da marca. */
export const Capa: React.FC<CapaProps> = ({imagem, manchete}) => (
  <AbsoluteFill style={{backgroundColor: cores.mata}}>
    {imagem ? <CanvasImage src={staticFile(imagem)} fit="cover" style={{width: '100%', height: '100%'}} /> : null}
    <AbsoluteFill
      style={{background: 'linear-gradient(180deg, rgba(0,0,0,0) 50%, rgba(0,0,0,0.55) 100%)'}}
    />
    <div
      style={{
        position: 'absolute',
        left: zonaSegura.esquerda,
        right: zonaSegura.direita,
        bottom: zonaSegura.base + 60,
        display: 'flex',
        flexDirection: 'column',
        gap: 26,
      }}
    >
      <div style={{display: 'flex', alignItems: 'stretch', gap: 28}}>
        <div style={{width: 6, borderRadius: 3, flexShrink: 0, backgroundColor: cores.verde}} />
        <span
          style={{
            fontFamily: fontes.titulo,
            fontWeight: 600,
            fontSize: 104,
            lineHeight: 1.02,
            color: cores.branco,
            textShadow: sombraSuave,
          }}
        >
          {manchete}
        </span>
      </div>
      <span
        style={{
          marginLeft: 34,
          fontFamily: fontes.rotulo,
          fontWeight: 600,
          fontSize: 24,
          letterSpacing: 8,
          color: cores.branco,
          opacity: 0.85,
          textShadow: sombraSuave,
        }}
      >
        FAUNA DE BLUMENAU
      </span>
    </div>
  </AbsoluteFill>
);
