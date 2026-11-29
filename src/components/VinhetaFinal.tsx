import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {cores, fontes} from '../brand/theme';
import {Assinatura, fundoVinheta} from './Assinatura';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const suave = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Vinheta final (≈2,6 s): mesma assinatura da abertura + espaço para o crédito
 * (ex.: "Imagens: Ana Souza") e uma assinatura opcional (ex.: "@faunadeblumenau").
 */
export const VinhetaFinal: React.FC<{credito: string; assinatura: string}> = ({credito, assinatura}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const textoSecundario = (atraso: number) => ({
    opacity: interpolate(frame, [atraso * fps, (atraso + 0.5) * fps], [0, 1], clamp),
    translate: interpolate(frame, [atraso * fps, (atraso + 0.7) * fps], ['0px 14px', '0px 0px'], {
      ...clamp,
      easing: suave,
    }),
  });

  return (
    <AbsoluteFill style={{background: fundoVinheta, alignItems: 'center', justifyContent: 'center'}}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity: interpolate(frame, [durationInFrames - 0.4 * fps, durationInFrames], [1, 0], clamp),
        }}
      >
        <Assinatura />
        {credito ? (
          <span
            style={{
              marginTop: 90,
              fontFamily: fontes.rotulo,
              fontWeight: 500,
              fontSize: 28,
              letterSpacing: 3,
              color: 'rgba(255,255,255,0.85)',
              ...textoSecundario(0.7),
            }}
          >
            {credito}
          </span>
        ) : null}
        {assinatura ? (
          <span
            style={{
              marginTop: credito ? 18 : 90,
              fontFamily: fontes.rotulo,
              fontWeight: 600,
              fontSize: 24,
              letterSpacing: 4,
              color: cores.verde,
              ...textoSecundario(0.9),
            }}
          >
            {assinatura}
          </span>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
