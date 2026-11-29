import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Assinatura, fundoVinheta} from './Assinatura';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Vinheta inicial do Fauna de Blumenau (≈2,6 s). Reutilizável em todos os vídeos. */
export const VinhetaAbertura: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  return (
    <AbsoluteFill style={{background: fundoVinheta, alignItems: 'center', justifyContent: 'center'}}>
      {/* Luz que se abre lentamente, como o amanhecer na mata */}
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse 60% 35% at 50% 47%, rgba(95,168,111,0.16) 0%, rgba(95,168,111,0) 70%)',
          opacity: interpolate(frame, [0, 1.2 * fps], [0, 1], clamp),
        }}
      />
      <div
        style={{
          scale: interpolate(frame, [0, durationInFrames], [0.98, 1.02], clamp),
          opacity: interpolate(frame, [durationInFrames - 0.45 * fps, durationInFrames], [1, 0], clamp),
        }}
      >
        <Assinatura />
      </div>
    </AbsoluteFill>
  );
};
