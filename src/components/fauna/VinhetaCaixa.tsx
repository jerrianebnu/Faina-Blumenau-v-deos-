import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {estiloFauna} from '../../brand/theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const TEXTO_PADRAO = ['Fauna de', 'Blumenau'];

/** Sol amarelo com raios, encaixado na borda superior da caixa. */
const Sol: React.FC<{progresso: number}> = ({progresso}) => {
  const raios = Array.from({length: 8}, (_, i) => (i * Math.PI) / 4);
  return (
    <svg width={150} height={150} viewBox="-75 -75 150 150" style={{overflow: 'visible'}}>
      <circle r={34 * progresso} fill={estiloFauna.sol} />
      {raios.map((a, i) => (
        <line
          key={i}
          x1={Math.cos(a) * 46}
          y1={Math.sin(a) * 46}
          x2={Math.cos(a) * (46 + 20 * progresso)}
          y2={Math.sin(a) * (46 + 20 * progresso)}
          stroke={estiloFauna.sol}
          strokeWidth={8}
          strokeLinecap="round"
          opacity={progresso}
        />
      ))}
    </svg>
  );
};

/**
 * Vinheta Fauna de Blumenau (abertura e encerramento), sobre a própria filmagem:
 * caixa de cantos arredondados com contorno branco, sol amarelo e
 * "Fauna de Blumenau" sendo digitado.
 */
export const VinhetaCaixa: React.FC<{
  manterAteOFim?: boolean;
  deslocamento?: number;
  fundoClaro?: boolean;
  /** Linhas da caixa (marca): ex. ["Fauna de", "Bombinhas"]. */
  texto?: string[];
  /** Caixa no topo da tela (quando o animal está na metade de baixo). */
  noTopo?: boolean;
}> = ({
  noTopo = false,
  texto = TEXTO_PADRAO,
  manterAteOFim = false,
  deslocamento = 0,
  fundoClaro = false,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const TOTAL = texto.join('').length;
  const entrada = interpolate(frame, [0, 0.25 * fps], [0, 1], {...clamp, easing: Easing.out(Easing.quad)});
  // No encerramento a caixa fica até o último quadro (sem tela preta, sem sumir antes do fim).
  const saida = manterAteOFim ? 1 : interpolate(frame, [durationInFrames - 0.3 * fps, durationInFrames], [1, 0], clamp);
  // Digitação: todas as letras em ~1 s.
  const letras = Math.floor(interpolate(frame, [0.1 * fps, 1.1 * fps], [0, TOTAL], clamp));
  let restante = letras;
  const linhas = texto.map((l) => {
    const visivel = l.slice(0, Math.max(0, restante));
    restante -= l.length;
    return visivel;
  });

  return (
    <AbsoluteFill style={{opacity: entrada * saida}}>
      <div
        style={{
          position: 'absolute',
          left: 135,
          // deslocamento > 0 desce a caixa (ex.: para não cobrir o animal).
          top: (noTopo ? 330 : 1210) + deslocamento,
          width: 810,
          height: 410,
          border: '8px solid white',
          // Fundo claro (parede, concreto, céu branco): véu escuro leve dentro da caixa.
          backgroundColor: fundoClaro ? 'rgba(0,0,0,0.24)' : 'transparent',
          borderRadius: 44,
          boxShadow: '0 2px 10px rgba(0,0,0,0.35), inset 0 0 10px rgba(0,0,0,0.2)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          scale: interpolate(frame, [0, 0.3 * fps], [0.94, 1], {...clamp, easing: Easing.out(Easing.back(1.5))}),
        }}
      >
        {linhas.map((l, i) => (
          <span
            key={i}
            style={{
              fontFamily: estiloFauna.fonteVinheta,
              fontWeight: 500,
              // Nomes mais longos (ex.: "Bombinhas") reduzem a fonte para caber na caixa.
              fontSize: Math.round(150 * Math.min(1, 8 / Math.max(...texto.map((l) => l.length)))),
              lineHeight: 1.12,
              color: 'white',
              textShadow: '0 2px 8px rgba(0,0,0,0.45), 0 0 2px rgba(0,0,0,0.3)',
              // Reserva a largura da linha inteira para o texto não "andar" ao digitar.
              minHeight: 168,
              whiteSpace: 'pre',
            }}
          >
            {l || ' '}
          </span>
        ))}
        <div style={{position: 'absolute', top: -75, left: 405 - 75}}>
          <Sol progresso={interpolate(frame, [0.05 * fps, 0.5 * fps], [0, 1], {...clamp, easing: Easing.out(Easing.back(2))})} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
