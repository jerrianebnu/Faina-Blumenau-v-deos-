import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';

/**
 * Acabamento cinematográfico: vinheta radial, gradientes de leitura (topo/base) e,
 * nas cartelas da marca, granulação e tom quente. Sobre as filmagens usamos apenas
 * escurecimento suave das bordas/topo/base para a leitura dos textos.
 */
export const VinhetaCinematica: React.FC<{
  intensidade?: number;
  granulacao?: number;
  /** Leve tom dourado — usar só em cartelas da marca, nunca sobre o animal. */
  tomQuente?: boolean;
}> = ({intensidade = 0.65, granulacao = 0.07, tomQuente = true}) => {
  const frame = useCurrentFrame();
  // A granulação muda a cada 2 frames (cadência de película a ~15 fps de grão).
  const semente = Math.floor(random(`grao-${Math.floor(frame / 2)}`) * 1000);

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {/* Vinheta radial */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 85% 70% at 50% 46%, rgba(0,0,0,0) 45%, rgba(4,8,6,${intensidade}) 100%)`,
        }}
      />
      {/* Gradientes para legibilidade de textos */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(5,10,8,0.55) 0%, rgba(5,10,8,0) 18%, rgba(5,10,8,0) 58%, rgba(5,10,8,0.72) 100%)',
        }}
      />
      {/* Leve tom quente (grade de "golden hour") */}
      {tomQuente ? (
        <AbsoluteFill style={{backgroundColor: 'rgba(217,164,65,0.05)', mixBlendMode: 'soft-light'}} />
      ) : null}
      {/* Granulação */}
      {granulacao > 0 ? (
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 540 960"
          preserveAspectRatio="none"
          style={{position: 'absolute', inset: 0, opacity: granulacao, mixBlendMode: 'overlay'}}
        >
          <filter id={`grao-${semente}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={semente} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#grao-${semente})`} />
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};
