import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {cores, fontes} from '../brand/theme';
import {Emblema} from './Emblema';
import {VinhetaCinematica} from './VinhetaCinematica';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const suave = Easing.bezier(0.16, 1, 0.3, 1);

/** Vinheta de abertura da marca (≈3 s). */
export const Abertura: React.FC<{episodio: string}> = ({episodio}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 70% 50% at 50% 44%, ${cores.musgo} 0%, ${cores.mata} 55%, ${cores.carvao} 100%)`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Feixe de luz atravessando (light sweep) */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(105deg, rgba(242,201,121,0) 35%, rgba(242,201,121,0.22) 50%, rgba(242,201,121,0) 65%)',
          translate: interpolate(frame, [0.2 * fps, 2.4 * fps], ['-120% 0%', '120% 0%'], {
            ...clamp,
            easing: Easing.inOut(Easing.quad),
          }),
        }}
      />
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          scale: interpolate(frame, [0, durationInFrames], [0.96, 1.04], clamp),
          opacity: interpolate(frame, [durationInFrames - 0.5 * fps, durationInFrames], [1, 0], clamp),
        }}
      >
        <Emblema tamanho={300} progresso={interpolate(frame, [0, 1.6 * fps], [0, 1], {...clamp, easing: suave})} />
        <div
          style={{
            marginTop: 70,
            fontFamily: fontes.titulo,
            fontWeight: 600,
            fontSize: 112,
            lineHeight: 1,
            color: cores.creme,
            letterSpacing: interpolate(frame, [0.6 * fps, 2.2 * fps], [40, 6], {...clamp, easing: suave}),
            opacity: interpolate(frame, [0.6 * fps, 1.4 * fps], [0, 1], clamp),
            textAlign: 'center',
          }}
        >
          FAUNA
        </div>
        <div
          style={{
            marginTop: 18,
            fontFamily: fontes.rotulo,
            fontWeight: 600,
            fontSize: 34,
            letterSpacing: 18,
            color: cores.ambar,
            opacity: interpolate(frame, [1.0 * fps, 1.8 * fps], [0, 1], clamp),
            translate: interpolate(frame, [1.0 * fps, 1.8 * fps], ['0px 20px', '0px 0px'], {...clamp, easing: suave}),
          }}
        >
          DE BLUMENAU
        </div>
        <div
          style={{
            marginTop: 46,
            height: 2,
            width: interpolate(frame, [1.2 * fps, 2.2 * fps], [0, 420], {...clamp, easing: suave}),
            backgroundColor: cores.ambar,
          }}
        />
        <div
          style={{
            marginTop: 30,
            fontFamily: fontes.rotulo,
            fontWeight: 500,
            fontSize: 26,
            letterSpacing: 8,
            color: cores.creme,
            opacity: interpolate(frame, [1.5 * fps, 2.2 * fps], [0, 0.85], clamp),
          }}
        >
          {episodio.toUpperCase()}
        </div>
      </div>
      <VinhetaCinematica intensidade={0.8} granulacao={0.06} />
    </AbsoluteFill>
  );
};
