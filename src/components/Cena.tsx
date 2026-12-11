import React from 'react';
import {Video} from '@remotion/media';
import {AbsoluteFill, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

/** Um plano de vídeo em tela cheia com zoom lento (Ken Burns). */
export const Cena: React.FC<{
  arquivo: string;
  zoom: 'entrar' | 'sair' | 'vai-e-volta' | 'nenhum';
  velocidade: number;
  volume: number | ((frame: number) => number);
}> = ({arquivo, zoom, velocidade, volume}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const [de, para] = zoom === 'entrar' ? [1, 1.04] : zoom === 'sair' ? [1.04, 1] : [1, 1];
  // "vai-e-volta" (fotos): aproxima suavemente até o meio e volta, em ondas lentas.
  const ciclo = 6 * 30; // 6 s por ida-e-volta
  const escala =
    zoom === 'vai-e-volta'
      ? 1 + 0.08 * (0.5 - 0.5 * Math.cos((2 * Math.PI * frame) / ciclo))
      : interpolate(frame, [0, durationInFrames], [de, para], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{backgroundColor: 'black', overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          scale: escala,
        }}
      >
        <Video
          src={staticFile(arquivo)}
          volume={volume}
          playbackRate={velocidade}
          objectFit="cover"
          style={{width: '100%', height: '100%'}}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
