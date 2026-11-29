import React from 'react';
import {Audio} from '@remotion/media';
import {linearTiming, TransitionSeries} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {AbsoluteFill, interpolate, Sequence, staticFile, type CalculateMetadataFunction} from 'remotion';
import {carregarFontes} from './brand/fonts';
import {tempos} from './brand/theme';
import {Abertura} from './components/Abertura';
import {Cena} from './components/Cena';
import {Creditos} from './components/Creditos';
import {FichaEspecie} from './components/FichaEspecie';
import {Legendas} from './components/Legendas';
import {MarcaDagua} from './components/MarcaDagua';
import {TituloEpisodio} from './components/TituloEpisodio';
import {VinhetaCinematica} from './components/VinhetaCinematica';
import type {FaunaDocProps} from './schema';

carregarFontes();

/** Calcula o início (em frames) de cada bloco considerando as transições sobrepostas. */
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
  const total = cursor;
  const inicioClipes = inicios[1];
  const inicioCreditos = inicios[inicios.length - 1];
  return {T, abertura, creditos, clipes, inicios, total, inicioClipes, inicioCreditos};
};

export const calcularMetadados: CalculateMetadataFunction<FaunaDocProps> = ({props}) => {
  const fps = 30;
  return {durationInFrames: linhaDoTempo(props, fps).total, fps};
};

export const FaunaDoc: React.FC<FaunaDocProps> = (props) => {
  const fps = 30;
  const lt = linhaDoTempo(props, fps);
  const inicioNarracao = lt.inicioClipes + Math.round(props.narracaoInicio * fps);
  const duracaoImagens = lt.inicioCreditos - lt.inicioClipes;
  const fimNarracaoMs =
    props.legendas.length > 0 ? props.legendas[props.legendas.length - 1].endMs : duracaoImagens * (1000 / fps);
  const fimNarracao = inicioNarracao + Math.round((fimNarracaoMs / 1000) * fps);

  // Título sobre o 1º plano; ficha da espécie logo depois.
  const duracaoTitulo = Math.min(Math.round(4.2 * fps), duracaoImagens);
  const inicioFicha = lt.inicioClipes + duracaoTitulo + Math.round(0.4 * fps);
  const duracaoFicha = Math.max(1, Math.min(Math.round(5 * fps), lt.inicioCreditos - inicioFicha - lt.T));

  // Trilha: entra suave, abaixa (ducking) sob a narração e sai no fim.
  const pontos: Array<[number, number]> = [
    [0, 0],
    [fps, 1],
    [inicioNarracao - 10, 1],
    [inicioNarracao + 10, 0.35],
    [fimNarracao, 0.35],
    [fimNarracao + 20, 1],
    [lt.total - 2 * fps, 1],
    [lt.total, 0],
  ];
  const entrada: number[] = [];
  pontos.forEach(([x], i) => entrada.push(i === 0 ? x : Math.max(x, entrada[i - 1] + 1)));
  const envelope = (f: number) =>
    interpolate(f, entrada, pontos.map(([, y]) => y), {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <TransitionSeries name="Montagem">
        <TransitionSeries.Sequence name="Abertura" durationInFrames={lt.abertura}>
          <Abertura episodio={props.episodio} />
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
        <TransitionSeries.Sequence name="Créditos" durationInFrames={lt.creditos}>
          <Creditos creditos={props.creditos} assinatura={props.assinatura} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* Camadas sobre as imagens */}
      <Sequence name="Vinheta cinematográfica" from={lt.inicioClipes} durationInFrames={duracaoImagens}>
        {/* Sobre o animal: sem granulação nem alteração de cor. */}
        <VinhetaCinematica intensidade={0.4} granulacao={0} tomQuente={false} />
      </Sequence>
      <Sequence name="Marca d'água" from={lt.inicioClipes} durationInFrames={duracaoImagens}>
        <MarcaDagua local={props.local} />
      </Sequence>
      <Sequence name="Título" from={lt.inicioClipes} durationInFrames={duracaoTitulo}>
        <TituloEpisodio titulo={props.titulo} subtitulo={props.subtitulo} noTopo={props.layout === 'faixa'} />
      </Sequence>
      <Sequence name="Ficha da espécie" from={inicioFicha} durationInFrames={duracaoFicha}>
        <FichaEspecie {...props.especie} noTopo={props.layout === 'faixa'} />
      </Sequence>
      {props.legendas.length > 0 ? (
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
        <Audio
          name="Trilha"
          src={staticFile(props.trilha)}
          loop
          volume={(f) => props.volumeTrilha * envelope(f)}
        />
      ) : null}
    </AbsoluteFill>
  );
};
