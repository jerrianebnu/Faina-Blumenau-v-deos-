import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {cores, fontes} from '../brand/theme';
import {Emblema} from './Emblema';
import {VinhetaCinematica} from './VinhetaCinematica';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const suave = Easing.bezier(0.16, 1, 0.3, 1);

/** Cartela final com créditos e assinatura da marca. */
export const Creditos: React.FC<{
  creditos: {funcao: string; nomes: string[]}[];
  assinatura: string;
}> = ({creditos, assinatura}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 80% 55% at 50% 40%, ${cores.mata} 0%, ${cores.carvao} 100%)`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 44,
          opacity: interpolate(frame, [durationInFrames - 0.6 * fps, durationInFrames], [1, 0], clamp),
        }}
      >
        <Emblema tamanho={150} progresso={interpolate(frame, [0, 1.2 * fps], [0, 1], {...clamp, easing: suave})} />
        {creditos.map((c, i) => (
          <div
            key={c.funcao}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              opacity: interpolate(frame, [(0.4 + i * 0.25) * fps, (0.9 + i * 0.25) * fps], [0, 1], clamp),
              translate: interpolate(
                frame,
                [(0.4 + i * 0.25) * fps, (1.1 + i * 0.25) * fps],
                ['0px 24px', '0px 0px'],
                {...clamp, easing: suave},
              ),
            }}
          >
            <span
              style={{
                fontFamily: fontes.rotulo,
                fontWeight: 600,
                fontSize: 24,
                letterSpacing: 7,
                color: cores.ambar,
              }}
            >
              {c.funcao.toUpperCase()}
            </span>
            {c.nomes.map((n) => (
              <span
                key={n}
                style={{fontFamily: fontes.titulo, fontWeight: 600, fontSize: 52, color: cores.creme, marginTop: 6}}
              >
                {n}
              </span>
            ))}
          </div>
        ))}
        <div
          style={{
            marginTop: 20,
            height: 2,
            width: interpolate(frame, [1.6 * fps, 2.4 * fps], [0, 300], {...clamp, easing: suave}),
            backgroundColor: cores.ambar,
          }}
        />
        <span
          style={{
            fontFamily: fontes.titulo,
            fontStyle: 'italic',
            fontWeight: 500,
            fontSize: 44,
            color: cores.ambarClaro,
            opacity: interpolate(frame, [1.8 * fps, 2.6 * fps], [0, 1], clamp),
          }}
        >
          {assinatura}
        </span>
      </div>
      <VinhetaCinematica intensidade={0.7} granulacao={0.05} />
    </AbsoluteFill>
  );
};
