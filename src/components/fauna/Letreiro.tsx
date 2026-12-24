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
export const Letreiro: React.FC<{tipo: 'legenda' | 'nome' | 'repost'; texto: string; subtitulo?: string; estilo?: 'suave' | 'faixa'}> = ({
  tipo,
  texto,
  subtitulo,
  estilo = 'suave',
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const entrada = interpolate(frame, [0, 0.6 * fps], [0, 1], {...clamp, easing: suave});
  const saida = interpolate(frame, [durationInFrames - 0.5 * fps, durationInFrames], [1, 0], clamp);
  const opacidade = Math.min(entrada, saida);

  // "repost": figurinha de crédito (ícone de repost + @autor) no alto, centralizada.
  if (tipo === 'repost') {
    const escala = interpolate(frame, [0, 0.5 * fps], [0.6, 1], {...clamp, easing: Easing.out(Easing.back(2))});
    return (
      <AbsoluteFill style={{alignItems: 'center'}}>
        <div
          style={{
            marginTop: 330,
            display: 'flex',
            alignItems: 'center',
            gap: 22,
            backgroundColor: '#ffffff',
            borderRadius: 999,
            padding: '20px 44px 20px 30px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
            opacity: opacidade,
            scale: String(escala),
            rotate: '-3deg',
          }}
        >
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke={estiloFauna.verdeBloco} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 2l4 4-4 4" />
            <path d="M3 11V9a3 3 0 0 1 3-3h15" />
            <path d="M7 22l-4-4 4-4" />
            <path d="M21 13v2a3 3 0 0 1-3 3H3" />
          </svg>
          <div style={{fontFamily: estiloFauna.fonteManchete, lineHeight: 1.05}}>
            <div style={{fontSize: 34, fontWeight: 800, color: estiloFauna.verdeBloco, letterSpacing: 2}}>REPOST</div>
            <div style={{fontSize: 52, fontWeight: 800, color: '#111'}}>{texto}</div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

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

  // "faixa": legenda educativa grande — letras pretas em negrito sobre faixa branca, bloco verde à esquerda.
  if (estilo === 'faixa') {
    return (
      <AbsoluteFill style={{justifyContent: 'flex-end'}}>
        <div
          style={{
            position: 'relative',
            marginBottom: 330,
            marginLeft: 36,
            marginRight: 60,
            opacity: opacidade,
            translate: `0 ${interpolate(entrada, [0, 1], [30, 0])}px`,
          }}
        >
          <div style={{position: 'absolute', left: 0, top: -16, bottom: -14, width: 26, backgroundColor: estiloFauna.verdeBloco}} />
          <div
            style={{
              marginLeft: 26,
              fontFamily: estiloFauna.fonteManchete,
              fontWeight: 800,
              fontSize: 46,
              lineHeight: '82px',
              color: estiloFauna.textoManchete,
            }}
          >
            <span
              style={{
                backgroundColor: estiloFauna.faixa,
                padding: '12px 26px 14px',
                boxDecorationBreak: 'clone',
                WebkitBoxDecorationBreak: 'clone',
                whiteSpace: 'pre-line',
              }}
            >
              {texto}
            </span>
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
