import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {cores, estiloFauna} from '../../brand/theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const suave = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Letreiros do estilo Fauna:
 * - "legenda": frase de contexto (trechos sem fala), centralizada no terço inferior,
 *   letras brancas sobre faixa escura translúcida; entra subindo e some com fade.
 * - "nome": identificação de quem fala (nome + função), no alto à esquerda,
 *   com o mesmo bloco verde da manchete.
 */
export const Letreiro: React.FC<{tipo: 'legenda' | 'nome'; texto: string; subtitulo?: string}> = ({
  tipo,
  texto,
  subtitulo,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const entrada = interpolate(frame, [0, 0.6 * fps], [0, 1], {...clamp, easing: suave});
  const saida = interpolate(frame, [durationInFrames - 0.5 * fps, durationInFrames], [1, 0], clamp);
  const opacidade = Math.min(entrada, saida);

  if (tipo === 'nome') {
    return (
      <AbsoluteFill>
        <div
          style={{
            position: 'absolute',
            top: 300,
            left: 0,
            display: 'flex',
            alignItems: 'stretch',
            opacity: opacidade,
            translate: `${interpolate(entrada, [0, 1], [-60, 0])}px 0`,
          }}
        >
          <div style={{width: 22, backgroundColor: estiloFauna.verdeBloco}} />
          <div
            style={{
              backgroundColor: 'rgba(255,255,255,0.95)',
              padding: '18px 34px 20px 26px',
              fontFamily: estiloFauna.fonteManchete,
              color: estiloFauna.textoManchete,
            }}
          >
            <div style={{fontSize: 50, fontWeight: 800, lineHeight: 1.1}}>{texto}</div>
            {subtitulo ? (
              <div style={{fontSize: 34, fontWeight: 500, lineHeight: 1.3, color: estiloFauna.verdeBloco}}>
                {subtitulo}
              </div>
            ) : null}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center'}}>
      <div
        style={{
          marginBottom: 420,
          marginLeft: 70,
          marginRight: 70,
          opacity: opacidade,
          translate: `0 ${interpolate(entrada, [0, 1], [30, 0])}px`,
          textAlign: 'center',
          fontFamily: estiloFauna.fonteVinheta,
          fontWeight: 700,
          fontSize: 56,
          lineHeight: 1.45,
          color: cores.creme,
          textShadow: '0 2px 10px rgba(0,0,0,0.6)',
        }}
      >
        <span
          style={{
            backgroundColor: 'rgba(10,25,15,0.62)',
            padding: '8px 22px',
            boxDecorationBreak: 'clone',
            WebkitBoxDecorationBreak: 'clone',
            borderRadius: 6,
            // "\n" no texto quebra a linha (ex.: agradecimentos em lista).
            whiteSpace: 'pre-line',
          }}
        >
          {texto}
        </span>
      </div>
    </AbsoluteFill>
  );
};
