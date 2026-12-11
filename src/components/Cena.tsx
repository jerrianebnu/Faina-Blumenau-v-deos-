import React from 'react';
import {Video} from '@remotion/media';
import {AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

/** Um plano de vídeo em tela cheia com zoom lento (Ken Burns). */
export const Cena: React.FC<{
  arquivo: string;
  zoom: 'entrar' | 'sair' | 'vai-e-volta' | 'nenhum';
  zoomOrigem?: string;
  zoomIntensidade?: number;
  zoomPontos?: Array<[number, number, number, number]>;
  velocidade: number;
  volume: number | ((frame: number) => number);
}> = ({arquivo, zoom, zoomOrigem, zoomIntensidade, zoomPontos, velocidade, volume}) => {
  const frame = useCurrentFrame();
  const {durationInFrames, fps} = useVideoConfig();
  // Intensidade padrão: 4% (entrar/sair) e 8% (vai-e-volta); ajustável por cena.
  const k = zoomIntensidade ?? (zoom === 'vai-e-volta' ? 0.08 : 0.04);
  const [de, para] = zoom === 'entrar' ? [1, 1 + k] : zoom === 'sair' ? [1 + k, 1] : [1, 1];
  // "vai-e-volta" (fotos): aproxima suavemente até o meio e volta, em ondas lentas.
  const ciclo = 6 * 30; // 6 s por ida-e-volta
  const escala =
    zoom === 'vai-e-volta'
      ? 1 + k * (0.5 - 0.5 * Math.cos((2 * Math.PI * frame) / ciclo))
      : interpolate(frame, [0, durationInFrames], [de, para], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  // Zoom por pontos: suave (ease in-out) entre cada ponto, com o ponto de mira acompanhando o animal.
  let escalaFinal = escala;
  let origemFinal = zoomOrigem ?? '50% 50%';
  if (zoomPontos && zoomPontos.length >= 2) {
    const t = frame / fps;
    const ts = zoomPontos.map((p) => p[0]);
    const op = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)} as const;
    escalaFinal = interpolate(t, ts, zoomPontos.map((p) => p[1]), op);
    origemFinal = `${interpolate(t, ts, zoomPontos.map((p) => p[2]), op)}% ${interpolate(t, ts, zoomPontos.map((p) => p[3]), op)}%`;
  }

  return (
    <AbsoluteFill style={{backgroundColor: 'black', overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          scale: escalaFinal,
          transformOrigin: origemFinal,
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
