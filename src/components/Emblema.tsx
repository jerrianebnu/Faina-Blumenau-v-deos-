import React from 'react';
import {cores} from '../brand/theme';

/**
 * Emblema da Fauna de Blumenau: anel dourado com uma folha da mata atlântica
 * e a silhueta de um beija-flor. `progresso` (0→1) desenha o traço.
 */
export const Emblema: React.FC<{
  tamanho: number;
  progresso?: number;
  cor?: string;
  corDestaque?: string;
}> = ({tamanho, progresso = 1, cor = cores.creme, corDestaque = cores.ambar}) => {
  const p = Math.min(1, Math.max(0, progresso));
  const anel = 2 * Math.PI * 92;
  const folha = 520;
  const preenchimento = Math.max(0, (p - 0.6) / 0.4);

  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 200 200" style={{overflow: 'visible'}}>
      {/* Anel externo */}
      <circle
        cx={100}
        cy={100}
        r={92}
        fill="none"
        stroke={corDestaque}
        strokeWidth={3}
        strokeDasharray={anel}
        strokeDashoffset={anel * (1 - Math.min(1, p * 1.4))}
        transform="rotate(-90 100 100)"
        strokeLinecap="round"
      />
      <circle cx={100} cy={100} r={84} fill="none" stroke={corDestaque} strokeOpacity={0.35 * p} strokeWidth={1} />
      {/* Folha */}
      <path
        d="M100 168 C 52 140, 46 78, 100 34 C 154 78, 148 140, 100 168 Z"
        fill={cores.musgo}
        fillOpacity={0.55 * preenchimento}
        stroke={cor}
        strokeWidth={3}
        strokeDasharray={folha}
        strokeDashoffset={folha * (1 - p)}
        strokeLinejoin="round"
      />
      {/* Nervuras */}
      <path
        d="M100 168 L100 48 M100 120 L76 98 M100 120 L124 98 M100 92 L82 76 M100 92 L118 76"
        fill="none"
        stroke={cor}
        strokeOpacity={0.8}
        strokeWidth={2}
        strokeDasharray={200}
        strokeDashoffset={200 * (1 - Math.max(0, (p - 0.3) / 0.7))}
        strokeLinecap="round"
      />
      {/* Beija-flor */}
      <g opacity={preenchimento} transform="translate(128 46) scale(0.9)">
        <path
          d="M0 14 C 8 6, 18 4, 26 8 L 44 2 L 28 12 C 30 20, 22 28, 12 26 L 2 34 L 6 22 C 2 20, 0 17, 0 14 Z M 26 8 C 32 -6, 40 -10, 48 -12 C 40 -4, 36 4, 30 10 Z"
          fill={corDestaque}
        />
      </g>
    </svg>
  );
};
