import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {cores, fontes} from '../brand/theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const suave = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Assinatura da marca usada nas vinhetas: barra vertical verde + "FAUNA / DE BLUMENAU".
 * A barra é o mesmo elemento da manchete — é o que liga abertura, vídeo e encerramento.
 */
export const Assinatura: React.FC<{atraso?: number}> = ({atraso = 0}) => {
  const frame = useCurrentFrame() - atraso;
  const {fps} = useVideoConfig();

  return (
    <div style={{display: 'flex', alignItems: 'stretch', gap: 34}}>
      <div
        style={{
          width: 6,
          borderRadius: 3,
          backgroundColor: cores.verde,
          scale: `1 ${interpolate(frame, [0, 0.55 * fps], [0, 1], {...clamp, easing: suave})}`,
          transformOrigin: 'top',
        }}
      />
      <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
        <span
          style={{
            fontFamily: fontes.titulo,
            fontWeight: 600,
            fontSize: 132,
            lineHeight: 0.95,
            color: cores.branco,
            letterSpacing: interpolate(frame, [0.15 * fps, 1.3 * fps], [22, 8], {...clamp, easing: suave}),
            opacity: interpolate(frame, [0.15 * fps, 0.8 * fps], [0, 1], clamp),
            translate: interpolate(frame, [0.15 * fps, 1.0 * fps], ['-24px 0px', '0px 0px'], {
              ...clamp,
              easing: suave,
            }),
          }}
        >
          FAUNA
        </span>
        <span
          style={{
            marginTop: 16,
            fontFamily: fontes.rotulo,
            fontWeight: 600,
            fontSize: 30,
            letterSpacing: 15,
            color: cores.verde,
            opacity: interpolate(frame, [0.45 * fps, 1.0 * fps], [0, 1], clamp),
            translate: interpolate(frame, [0.45 * fps, 1.2 * fps], ['-24px 0px', '0px 0px'], {
              ...clamp,
              easing: suave,
            }),
          }}
        >
          DE BLUMENAU
        </span>
      </div>
    </div>
  );
};

/** Fundo das vinhetas: verde-mata profundo com luz suave, sem textura. */
export const fundoVinheta = `radial-gradient(ellipse 90% 60% at 50% 45%, #163a2b 0%, ${cores.mata} 50%, ${cores.carvao} 100%)`;
