import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {cores, fontes, sombraTexto, zonaSegura} from '../brand/theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const suave = Easing.bezier(0.16, 1, 0.3, 1);

/** Ficha da espécie (lower third): nome popular, nome científico e detalhe. */
export const FichaEspecie: React.FC<{
  nomePopular: string;
  nomeCientifico: string;
  detalhe: string;
  noTopo?: boolean;
}> = ({nomePopular, nomeCientifico, detalhe, noTopo = false}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const entrada = (atraso: number) => ({
    opacity: interpolate(frame, [atraso * fps, (atraso + 0.6) * fps], [0, 1], clamp),
    translate: interpolate(frame, [atraso * fps, (atraso + 0.8) * fps], ['-40px 0px', '0px 0px'], {
      ...clamp,
      easing: suave,
    }),
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'flex-start',
        paddingLeft: zonaSegura.esquerda,
        paddingTop: noTopo ? 300 : 1080,
        opacity: interpolate(frame, [durationInFrames - 0.6 * fps, durationInFrames], [1, 0], clamp),
      }}
    >
      <div style={{display: 'flex', alignItems: 'stretch', gap: 28}}>
        <div
          style={{
            width: 5,
            backgroundColor: cores.ambar,
            scale: `1 ${interpolate(frame, [0, 0.7 * fps], [0, 1], {...clamp, easing: suave})}`,
            transformOrigin: 'top',
          }}
        />
        <div style={{display: 'flex', flexDirection: 'column'}}>
          <div
            style={{
              fontFamily: fontes.rotulo,
              fontWeight: 600,
              fontSize: 24,
              letterSpacing: 7,
              color: cores.ambar,
              textShadow: sombraTexto,
              ...entrada(0.15),
            }}
          >
            ESPÉCIE
          </div>
          <div
            style={{
              fontFamily: fontes.titulo,
              fontWeight: 700,
              fontSize: 84,
              lineHeight: 1.05,
              color: cores.creme,
              textShadow: sombraTexto,
              marginTop: 8,
              ...entrada(0.25),
            }}
          >
            {nomePopular}
          </div>
          <div
            style={{
              fontFamily: fontes.titulo,
              fontStyle: 'italic',
              fontWeight: 500,
              fontSize: 48,
              color: cores.ambarClaro,
              textShadow: sombraTexto,
              ...entrada(0.4),
            }}
          >
            {nomeCientifico}
          </div>
          <div
            style={{
              fontFamily: fontes.rotulo,
              fontWeight: 500,
              fontSize: 26,
              letterSpacing: 2,
              color: cores.creme,
              marginTop: 14,
              textShadow: sombraTexto,
              ...entrada(0.55),
            }}
          >
            {detalhe}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
