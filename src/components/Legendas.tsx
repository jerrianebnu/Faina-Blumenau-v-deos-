import React, {useMemo} from 'react';
import {createTikTokStyleCaptions, type Caption} from '@remotion/captions';
import {AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {cores, fontes, zonaSegura} from '../brand/theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Pagina: React.FC<{tokens: {text: string; fromMs: number; toMs: number}[]; inicioMs: number}> = ({
  tokens,
  inicioMs,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const agoraMs = inicioMs + (frame / fps) * 1000;

  return (
    <div
      style={{
        opacity: interpolate(frame, [0, 4], [0, 1], clamp),
        translate: interpolate(frame, [0, 6], ['0px 14px', '0px 0px'], {
          ...clamp,
          easing: Easing.out(Easing.quad),
        }),
        backgroundColor: 'rgba(8,14,11,0.62)',
        borderRadius: 18,
        padding: '18px 30px 22px',
        maxWidth: 1080 - zonaSegura.esquerda - zonaSegura.direita,
        textAlign: 'center',
        fontFamily: fontes.rotulo,
        fontWeight: 600,
        fontSize: 50,
        lineHeight: 1.28,
        whiteSpace: 'pre-wrap',
      }}
    >
      {tokens.map((t, i) => {
        const ativo = agoraMs >= t.fromMs && agoraMs < t.toMs;
        const dito = agoraMs >= t.toMs;
        return (
          <span key={i} style={{color: ativo ? cores.ambarClaro : dito ? cores.creme : 'rgba(244,238,225,0.6)'}}>
            {t.text}
          </span>
        );
      })}
    </div>
  );
};

/** Legendas palavra-a-palavra (estilo redes sociais) com a paleta da marca. */
export const Legendas: React.FC<{legendas: Caption[]}> = ({legendas}) => {
  const {fps} = useVideoConfig();
  const {pages} = useMemo(
    () => createTikTokStyleCaptions({captions: legendas, combineTokensWithinMilliseconds: 1400}),
    [legendas],
  );

  return (
    <AbsoluteFill>
      {pages.map((pagina, i) => {
        const proxima = pages[i + 1];
        const fimMs = Math.min(pagina.startMs + pagina.durationMs + 400, proxima ? proxima.startMs : Infinity);
        const de = Math.round((pagina.startMs / 1000) * fps);
        const dur = Math.max(1, Math.round(((fimMs - pagina.startMs) / 1000) * fps));
        return (
          <Sequence key={i} from={de} durationInFrames={dur} name={`Legenda ${i + 1}`} layout="none">
            <AbsoluteFill
              style={{
                justifyContent: 'flex-end',
                alignItems: 'center',
                paddingBottom: zonaSegura.base + 40,
                paddingLeft: zonaSegura.esquerda,
                paddingRight: zonaSegura.direita,
              }}
            >
              <Pagina tokens={pagina.tokens} inicioMs={pagina.startMs} />
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
