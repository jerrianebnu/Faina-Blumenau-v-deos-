import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {cores, fontes, sombraSuave, zonaSegura} from '../brand/theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const suave = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Manchete principal: texto branco com barra vertical verde ao lado.
 * Aparece sobre o primeiro plano e sai, deixando as imagens do animal livres.
 * `noTopo`: vídeo horizontal (quadro inteiro) → manchete na faixa livre acima da imagem.
 */
export const Manchete: React.FC<{texto: string; noTopo?: boolean}> = ({texto, noTopo = false}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const saida = interpolate(frame, [durationInFrames - 0.6 * fps, durationInFrames], [1, 0], clamp);

  return (
    <AbsoluteFill style={{opacity: saida}}>
      {/* Sombreado suave só atrás do texto (legibilidade), sem alterar o restante da imagem */}
      {noTopo ? null : (
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse 75% 22% at 30% 62%, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0) 100%)',
            opacity: interpolate(frame, [0, 0.6 * fps], [0, 1], clamp),
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          left: zonaSegura.esquerda,
          right: zonaSegura.direita,
          top: noTopo ? 330 : 1060,
          display: 'flex',
          alignItems: 'stretch',
          gap: 28,
        }}
      >
        <div
          style={{
            width: 6,
            borderRadius: 3,
            flexShrink: 0,
            backgroundColor: cores.verde,
            scale: `1 ${interpolate(frame, [0, 0.6 * fps], [0, 1], {...clamp, easing: suave})}`,
            transformOrigin: 'top',
          }}
        />
        <div
          style={{
            fontFamily: fontes.titulo,
            fontWeight: 600,
            fontSize: 92,
            lineHeight: 1.04,
            color: cores.branco,
            textShadow: sombraSuave,
            paddingTop: 4,
            paddingBottom: 8,
            opacity: interpolate(frame, [0.2 * fps, 0.9 * fps], [0, 1], clamp),
            translate: interpolate(frame, [0.2 * fps, 1.1 * fps], ['-28px 0px', '0px 0px'], {
              ...clamp,
              easing: suave,
            }),
          }}
        >
          {texto}
        </div>
      </div>
    </AbsoluteFill>
  );
};
