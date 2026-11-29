import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/**
 * Logo oficial (arquivo PNG transparente fornecido pelo Fauna de Blumenau),
 * centralizado acima da manchete. Sem arquivo → nada é exibido (nunca é recriado).
 */
export const Logo: React.FC<{arquivo: string}> = ({arquivo}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  if (!arquivo) return null;
  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        opacity:
          0.92 *
          interpolate(frame, [0, 0.4 * fps, durationInFrames - 0.3 * fps, durationInFrames], [0, 1, 1, 0], clamp),
      }}
    >
      <Img src={staticFile(arquivo)} style={{position: 'absolute', top: 1150, height: 180, objectFit: 'contain'}} />
    </AbsoluteFill>
  );
};
