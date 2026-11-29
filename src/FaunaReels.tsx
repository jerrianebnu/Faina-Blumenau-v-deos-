import React from 'react';
import {Audio} from '@remotion/media';
import {linearTiming, TransitionSeries} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {AbsoluteFill, interpolate, Sequence, staticFile, type CalculateMetadataFunction} from 'remotion';
import {carregarFontes} from './brand/fonts';
import {estiloFauna, tempos} from './brand/theme';
import {Cena} from './components/Cena';
import {Logo} from './components/fauna/Logo';
import {MancheteFaixas} from './components/fauna/MancheteFaixas';
import {VinhetaCaixa} from './components/fauna/VinhetaCaixa';
import type {FaunaDocProps} from './schema';

carregarFontes();

const FPS = 30;

export const tempoReels = (props: FaunaDocProps, fps: number) => {
  const T = Math.round(tempos.transicao * fps);
  const clipes = props.clipes.map((c) => Math.max(T + 1, Math.round((c.duracao / c.velocidade) * fps)));
  const imagens = clipes.reduce((s, d) => s + d, 0) - Math.max(0, clipes.length - 1) * T;
  const preto = Math.round(estiloFauna.pretoFinal * fps);
  const abertura = Math.min(Math.round(estiloFauna.abertura * fps), Math.floor(imagens / 3));
  const encerramento = Math.min(Math.round(estiloFauna.encerramento * fps), Math.floor(imagens / 3));
  return {T, clipes, imagens, preto, abertura, encerramento, total: imagens + preto};
};

export const calcularMetadadosReels: CalculateMetadataFunction<FaunaDocProps> = ({props}) => ({
  durationInFrames: tempoReels(props, FPS).total,
  fps: FPS,
});

/**
 * Estilo oficial Fauna de Blumenau (referência: vídeo do jacu):
 * vinheta com sol sobre o 1º plano → manchete em faixas + logo → vinheta sobre o último plano → preto.
 */
export const FaunaReels: React.FC<FaunaDocProps> = (props) => {
  const fps = FPS;
  const t = tempoReels(props, fps);
  const inicioMeio = t.abertura;
  const fimMeio = t.imagens - t.encerramento;

  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <Sequence name="Imagens" durationInFrames={t.imagens}>
        <TransitionSeries name="Montagem">
          {props.clipes.flatMap((c, i) => [
            ...(i > 0
              ? [
                  <TransitionSeries.Transition
                    key={`t-${i}`}
                    presentation={fade()}
                    timing={linearTiming({durationInFrames: t.T})}
                  />,
                ]
              : []),
            <TransitionSeries.Sequence key={`c-${i}`} name={`Cena ${i + 1}`} durationInFrames={t.clipes[i]}>
              <Cena arquivo={c.arquivo} zoom={c.zoom} velocidade={c.velocidade} volume={props.volumeAmbiente} />
            </TransitionSeries.Sequence>,
          ])}
        </TransitionSeries>
      </Sequence>

      <Sequence name="Vinheta de abertura" durationInFrames={t.abertura}>
        <VinhetaCaixa />
      </Sequence>
      {props.logo ? (
        <Sequence name="Logo" from={inicioMeio} durationInFrames={Math.max(1, fimMeio - inicioMeio)}>
          <Logo arquivo={props.logo} />
        </Sequence>
      ) : null}
      {props.manchete ? (
        <Sequence name="Manchete" from={inicioMeio} durationInFrames={Math.max(1, fimMeio - inicioMeio)}>
          <MancheteFaixas texto={props.manchete} />
        </Sequence>
      ) : null}
      <Sequence name="Vinheta de encerramento" from={fimMeio} durationInFrames={t.encerramento}>
        <VinhetaCaixa />
      </Sequence>

      {props.trilha ? (
        <Audio
          name="Trilha"
          src={staticFile(props.trilha)}
          loop
          volume={(f) =>
            props.volumeTrilha *
            interpolate(f, [0, fps, t.imagens - fps, t.imagens], [0, 1, 1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          }
        />
      ) : null}
    </AbsoluteFill>
  );
};
