import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {cores, fontes, sombraTexto, zonaSegura} from '../brand/theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const suave = Easing.bezier(0.16, 1, 0.3, 1);

/** Título animado do episódio, sobre o primeiro plano. */
export const TituloEpisodio: React.FC<{titulo: string; subtitulo: string; noTopo?: boolean}> = ({
  titulo,
  subtitulo,
  noTopo = false,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const saida = interpolate(frame, [durationInFrames - 0.7 * fps, durationInFrames], [1, 0], clamp);
  const palavras = titulo.split(' ');

  return (
    <AbsoluteFill
      style={{
        // Com vídeo horizontal (faixa), o título fica na área livre acima da imagem.
        justifyContent: noTopo ? 'flex-start' : 'center',
        paddingTop: noTopo ? 270 : 0,
        alignItems: 'center',
        paddingLeft: zonaSegura.esquerda,
        paddingRight: zonaSegura.esquerda,
        opacity: saida,
      }}
    >
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', translate: noTopo ? '0px 0px' : '0px -120px'}}>
        <div
          style={{
            height: 2,
            width: interpolate(frame, [0, 0.8 * fps], [0, 160], {...clamp, easing: suave}),
            backgroundColor: cores.ambar,
            marginBottom: 40,
          }}
        />
        <div
          style={{
            fontFamily: fontes.titulo,
            fontWeight: 600,
            fontSize: noTopo ? 104 : 128,
            lineHeight: 1.02,
            color: cores.creme,
            textAlign: 'center',
            textShadow: sombraTexto,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            columnGap: 30,
          }}
        >
          {palavras.map((p, i) => (
            <span
              key={i}
              style={{
                display: 'inline-block',
                opacity: interpolate(frame, [0.25 * fps + i * 4, 0.25 * fps + i * 4 + 0.7 * fps], [0, 1], clamp),
                translate: interpolate(
                  frame,
                  [0.25 * fps + i * 4, 0.25 * fps + i * 4 + 0.9 * fps],
                  ['0px 50px', '0px 0px'],
                  {...clamp, easing: suave},
                ),
                filter: `blur(${interpolate(frame, [0.25 * fps + i * 4, 0.25 * fps + i * 4 + 0.6 * fps], [12, 0], clamp)}px)`,
              }}
            >
              {p}
            </span>
          ))}
        </div>
        <div
          style={{
            marginTop: 36,
            fontFamily: fontes.titulo,
            fontStyle: 'italic',
            fontWeight: 500,
            fontSize: 54,
            color: cores.ambarClaro,
            textAlign: 'center',
            textShadow: sombraTexto,
            opacity: interpolate(frame, [1.0 * fps, 1.7 * fps], [0, 1], clamp),
          }}
        >
          {subtitulo}
        </div>
      </div>
    </AbsoluteFill>
  );
};
