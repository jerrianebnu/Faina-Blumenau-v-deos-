import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {cores, fontes, sombraTexto, zonaSegura} from '../brand/theme';
import {Emblema} from './Emblema';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Assinatura discreta (emblema + nome) e marcador de local, no topo. */
export const MarcaDagua: React.FC<{local: string}> = ({local}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const opacidade = interpolate(
    frame,
    [0, 0.8 * fps, durationInFrames - 0.6 * fps, durationInFrames],
    [0, 1, 1, 0],
    clamp,
  );

  return (
    <AbsoluteFill style={{opacity: opacidade}}>
      <div
        style={{
          position: 'absolute',
          top: zonaSegura.topo - 90,
          left: zonaSegura.esquerda,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <Emblema tamanho={58} />
        <div style={{display: 'flex', flexDirection: 'column'}}>
          <span
            style={{
              fontFamily: fontes.rotulo,
              fontWeight: 700,
              fontSize: 22,
              letterSpacing: 6,
              color: cores.creme,
              textShadow: sombraTexto,
            }}
          >
            FAUNA DE BLUMENAU
          </span>
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 4,
              fontFamily: fontes.rotulo,
              fontWeight: 500,
              fontSize: 19,
              letterSpacing: 1.5,
              color: cores.ambarClaro,
              textShadow: sombraTexto,
            }}
          >
            <svg width={14} height={18} viewBox="0 0 14 18">
              <path d="M7 0C3.1 0 0 3.1 0 7c0 5.2 7 11 7 11s7-5.8 7-11c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 7 4.5a2.5 2.5 0 0 1 0 5z" fill={cores.ambar} />
            </svg>
            {local}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
