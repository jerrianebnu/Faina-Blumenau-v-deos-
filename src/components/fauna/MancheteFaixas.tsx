import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { estiloFauna } from "../../brand/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const suave = Easing.bezier(0.16, 1, 0.3, 1);

/** "*texto*" → itálico sem caixa alta (ex.: nome científico). */
const partes = (texto: string) =>
  texto
    .split(/(\*[^*]+\*)/g)
    .filter(Boolean)
    .map((t) =>
      t.startsWith("*") && t.endsWith("*")
        ? { t: t.slice(1, -1), italico: true }
        : { t, italico: false },
    );

/**
 * Manchete no estilo Fauna de Blumenau: CAIXA ALTA preta sobre faixas brancas
 * (uma por linha) e bloco verde à esquerda, no terço inferior.
 */
export const MancheteFaixas: React.FC<{texto: string; logo?: string; logoAltura?: number; noTopo?: boolean; fonte?: number; baixo?: number}> = ({
  fonte = 46,
  baixo = 300,
  noTopo = false,
  texto,
  logo = '',
  logoAltura = 180,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const saida = interpolate(
    frame,
    [durationInFrames - 0.3 * fps, durationInFrames],
    [1, 0],
    clamp,
  );
  const revelar = interpolate(frame, [0.15 * fps, 0.75 * fps], [100, 0], {
    ...clamp,
    easing: suave,
  });

  return (
    <AbsoluteFill style={{ opacity: saida }}>
      {/* Bloco ancorado embaixo (acima da zona dos botões do app): cresce para cima. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          // No topo: a manchete começa logo abaixo da zona da interface do app.
          ...(noTopo ? {top: 330} : {bottom: baixo}),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          // Logo menor → espaçamento proporcional (mantém o bloco compacto).
          gap: Math.round(logoAltura * 0.31),
        }}
      >
        {logo ? (
          <Img
            src={staticFile(logo)}
            style={{
              height: logoAltura,
              objectFit: "contain",
              // Sombra leve: mantém o logo creme legível sobre fundos claros (só no gráfico).
              filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.55))",
              opacity: 0.92 * interpolate(frame, [0, 0.4 * fps], [0, 1], clamp),
            }}
          />
        ) : null}
        <div
          style={{
            position: "relative",
            alignSelf: "stretch",
            marginLeft: 36,
            marginRight: 60,
          }}
        >
          {/* Bloco verde */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: -22,
              bottom: -18,
              width: 120,
              backgroundColor: estiloFauna.verdeBloco,
              scale: `1 ${interpolate(frame, [0, 0.4 * fps], [0, 1], { ...clamp, easing: suave })}`,
              transformOrigin: "top",
            }}
          />
          {/* Faixas brancas com o texto */}
          <div
            style={{
              position: "relative",
              marginLeft: 34,
              clipPath: `inset(0 ${revelar}% 0 0)`,
              fontFamily: estiloFauna.fonteManchete,
              fontWeight: 800,
              fontSize: fonte,
              lineHeight: `${Math.round(fonte * 1.87)}px`,
              letterSpacing: 0.5,
              color: estiloFauna.textoManchete,
            }}
          >
            <span
              style={{
                backgroundColor: estiloFauna.faixa,
                padding: "10px 26px 12px",
                boxDecorationBreak: "clone",
                WebkitBoxDecorationBreak: "clone",
              }}
            >
              {partes(texto).map((p, i) => (
                <span
                  key={i}
                  style={
                    p.italico
                      ? { fontStyle: "italic", fontWeight: 700 }
                      : { textTransform: "uppercase" }
                  }
                >
                  {/* Palavras compostas (gambá-de-orelha-branca) nunca quebram no hífen. */}
                  {p.t.split(/(\S+-\S+)/g).map((pedaco, j) =>
                    pedaco.includes("-") ? (
                      <span key={j} style={{ whiteSpace: "nowrap" }}>
                        {pedaco}
                      </span>
                    ) : (
                      pedaco
                    ),
                  )}
                </span>
              ))}
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
