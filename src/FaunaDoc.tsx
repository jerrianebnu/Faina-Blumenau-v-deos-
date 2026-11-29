import React from 'react';
import {Audio} from '@remotion/media';
import {linearTiming, TransitionSeries} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {AbsoluteFill, interpolate, Sequence, staticFile, type CalculateMetadataFunction} from 'remotion';
import {carregarFontes} from './brand/fonts';
import {tempos} from './brand/theme';
import {Cena} from './components/Cena';
import {FichaEspecie} from './components/FichaEspecie';
import {Legendas} from './components/Legendas';
import {Manchete} from './components/Manchete';
import {MarcaDagua} from './components/MarcaDagua';
import {VinhetaAbertura} from './components/VinhetaAbertura';
import {VinhetaFinal} from './components/VinhetaFinal';
import type {FaunaDocProps} from './schema';

carregarFontes();

const FPS = 30;

/** Calcula o início (em frames) de cada bloco considerando as fusões sobrepostas. */
export const linhaDoTempo = (props: FaunaDocProps, fps: number) => {
  const T = Math.round(tempos.transicao * fps);
  const abertura = Math.round(tempos.abertura * fps);
  const creditos = Math.round(tempos.creditos * fps);
  const clipes = props.clipes.map((c) => Math.max(T + 1, Math.round((c.duracao / c.velocidade) * fps)));
  const blocos = [abertura, ...clipes, creditos];
  const inicios: number[] = [];
  let cursor = 0;
  blocos.forEach((d, i) => {
    inicios.push(cursor);
    cursor += d - (i < blocos.length - 1 ? T : 0);
  });
  return {
    T,
    abertura,
    creditos,
    clipes,
    inicios,
    total: cursor,
    inicioClipes: inicios[1],
    inicioCreditos: inicios[inicios.length - 1],
  };
};

export const calcularMetadados: CalculateMetadataFunction<FaunaDocProps> = ({props}) => ({
  durationInFrames: linhaDoTempo(props, FPS).total,
  fps: FPS,
});

/**
 * Padrão Fauna de Blumenau:
 * vinheta inicial → melhores cenas (com a manchete no 1º plano) → vinheta final.
 * Sem legendas, nome de espécie ou textos inferiores, a não ser que `extras` peça.
 */
export const FaunaDoc: React.FC<FaunaDocProps> = (props) => {
  const fps = FPS;
  const lt = linhaDoTempo(props, fps);
  const duracaoImagens = lt.inicioCreditos - lt.inicioClipes;
  const inicioNarracao = lt.inicioClipes + Math.round(props.narracaoInicio * fps);
  const fimNarracaoMs = props.legendas.length > 0 ? props.legendas[props.legendas.length - 1].endMs : 0;
  const fimNarracao = inicioNarracao + Math.round((fimNarracaoMs / 1000) * fps);

  // A manchete entra logo após a vinheta e sai após ~4,5 s.
  const inicioManchete = lt.inicioClipes + lt.T;
  const duracaoManchete = Math.max(1, Math.min(Math.round(tempos.manchete * fps), lt.inicioCreditos - inicioManchete));
  const inicioFicha = inicioManchete + duracaoManchete + Math.round(0.4 * fps);
  const duracaoFicha = Math.max(1, Math.min(Math.round(4.5 * fps), lt.inicioCreditos - inicioFicha - lt.T));
  const faixa = props.layout === 'faixa';

  // Trilha: entra suave, abaixa sob a narração (se houver) e sai no fim.
  const temNarracao = Boolean(props.narracao) && fimNarracao > inicioNarracao;
  const pontos: Array<[number, number]> = temNarracao
    ? [[0, 0], [fps, 1], [inicioNarracao - 10, 1], [inicioNarracao + 10, 0.35], [fimNarracao, 0.35], [fimNarracao + 20, 1], [lt.total - 1.5 * fps, 1], [lt.total, 0]]
    : [[0, 0], [fps, 1], [lt.total - 1.5 * fps, 1], [lt.total, 0]];
  const entrada: number[] = [];
  pontos.forEach(([x], i) => entrada.push(i === 0 ? x : Math.max(x, entrada[i - 1] + 1)));
  const envelope = (f: number) =>
    interpolate(f, entrada, pontos.map(([, y]) => y), {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <TransitionSeries name="Montagem">
        <TransitionSeries.Sequence name="Vinheta inicial" durationInFrames={lt.abertura}>
          <VinhetaAbertura />
        </TransitionSeries.Sequence>
        {props.clipes.flatMap((c, i) => [
          <TransitionSeries.Transition
            key={`t-${i}`}
            presentation={fade()}
            timing={linearTiming({durationInFrames: lt.T})}
          />,
          <TransitionSeries.Sequence key={`c-${i}`} name={`Cena ${i + 1}`} durationInFrames={lt.clipes[i]}>
            <Cena arquivo={c.arquivo} zoom={c.zoom} velocidade={c.velocidade} volume={props.volumeAmbiente} />
          </TransitionSeries.Sequence>,
        ])}
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: lt.T})} />
        <TransitionSeries.Sequence name="Vinheta final" durationInFrames={lt.creditos}>
          <VinhetaFinal credito={props.credito} assinatura={props.assinatura} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {props.manchete ? (
        <Sequence name="Manchete" from={inicioManchete} durationInFrames={duracaoManchete}>
          <Manchete texto={props.manchete} noTopo={faixa} />
        </Sequence>
      ) : null}

      {/* Extras opcionais — só quando pedidos explicitamente */}
      {props.extras.especie && props.especie.nomePopular ? (
        <Sequence name="Ficha da espécie" from={inicioFicha} durationInFrames={duracaoFicha}>
          <FichaEspecie {...props.especie} noTopo={faixa} />
        </Sequence>
      ) : null}
      {props.extras.local && props.local ? (
        <Sequence name="Local" from={lt.inicioClipes} durationInFrames={duracaoImagens}>
          <MarcaDagua local={props.local} />
        </Sequence>
      ) : null}
      {props.extras.legendas && props.legendas.length > 0 ? (
        <Sequence name="Legendas" from={inicioNarracao} durationInFrames={Math.max(1, lt.inicioCreditos - inicioNarracao)}>
          <Legendas legendas={props.legendas} />
        </Sequence>
      ) : null}

      {/* Áudio */}
      {props.narracao ? (
        <Sequence name="Narração" from={inicioNarracao} layout="none">
          <Audio src={staticFile(props.narracao)} volume={1} />
        </Sequence>
      ) : null}
      {props.trilha ? (
        <Audio name="Trilha" src={staticFile(props.trilha)} loop volume={(f) => props.volumeTrilha * envelope(f)} />
      ) : null}
    </AbsoluteFill>
  );
};
