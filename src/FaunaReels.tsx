import React from 'react';
import {Audio} from '@remotion/media';
import {linearTiming, TransitionSeries} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {AbsoluteFill, Img, interpolate, Sequence, staticFile, type CalculateMetadataFunction} from 'remotion';
import {carregarFontes} from './brand/fonts';
import {estiloFauna, tempos} from './brand/theme';
import {Cena} from './components/Cena';
import {Letreiro} from './components/fauna/Letreiro';
import {MancheteFaixas} from './components/fauna/MancheteFaixas';
import {VinhetaCaixa} from './components/fauna/VinhetaCaixa';
import type {FaunaDocProps} from './schema';

carregarFontes();

const FPS = 30;

export const tempoReels = (props: FaunaDocProps, fps: number) => {
  const T = Math.round((props.transicao ?? tempos.transicao) * fps);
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
  const inicioMeio = Math.min(Math.max(t.abertura, Math.round(props.mancheteInicio * fps)), t.imagens - t.encerramento - fps);
  const fimMeio = t.imagens - t.encerramento;
  // Janelas da manchete: as pedidas no projeto (s) ou o miolo inteiro do vídeo.
  const janelas: Array<[number, number]> = props.mancheteJanelas?.length
    ? props.mancheteJanelas.map(([a, b]) => [
        Math.max(t.abertura, Math.round(a * fps)),
        Math.min(fimMeio, Math.round(b * fps)),
      ])
    : [[inicioMeio, fimMeio]];

  // Posição dos textos: no topo (textosNoTopo) até "textosNoTopoAte" segundos; depois, embaixo.
  const corte = props.textosNoTopoAte !== undefined ? Math.round(props.textosNoTopoAte * fps) : Infinity;
  const noTopoEm = (f: number) => (props.textosNoTopo ?? false) && f < corte;
  const janelasPos: Array<[number, number, boolean]> = janelas.flatMap(([a, b]) =>
    a < corte && b > corte
      ? [[a, corte, noTopoEm(a)] as [number, number, boolean], [corte, b, noTopoEm(corte)] as [number, number, boolean]]
      : [[a, b, noTopoEm(a)] as [number, number, boolean]],
  );

  // Voz/narração sobre as cenas: o som ambiente abaixa enquanto ela toca.
  const inicioVoz = Math.round(props.narracaoInicio * fps);
  const fimVoz =
    props.narracao && props.legendas.length
      ? inicioVoz + Math.round((props.legendas[props.legendas.length - 1].endMs / 1000) * fps)
      : inicioVoz;
  const sobVoz = props.volumeSobVoz ?? 0.25;
  const duck = (abs: number) =>
    props.narracao && fimVoz > inicioVoz
      ? interpolate(abs, [inicioVoz, inicioVoz + 8, fimVoz, fimVoz + 20], [1, sobVoz, sobVoz, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;
  // Som ambiente some suavemente no último segundo (o vídeo termina na imagem, sem preto).
  const fadeFinal = (abs: number) =>
    interpolate(abs, [t.imagens - fps, t.imagens], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // Silencia trechos de um clipe (ex.: uma fala fora do contexto) com rampas curtas de 0,15 s.
  const silenciar = (trechos: Array<[number, number]> | undefined, t: number) =>
    (trechos ?? []).reduce(
      (v, [a, b]) =>
        v *
        interpolate(t, [a - 0.15, a, b, b + 0.15], [1, 0, 0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
      1,
    );
  const inicios: number[] = [];
  t.clipes.forEach((d, i) => inicios.push(i === 0 ? 0 : inicios[i - 1] + t.clipes[i - 1] - t.T));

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
              <Cena
                arquivo={c.arquivo}
                zoom={c.zoom}
                zoomOrigem={c.zoomOrigem}
                zoomIntensidade={c.zoomIntensidade}
                zoomPontos={c.zoomPontos}
                velocidade={c.velocidade}
                volume={(f) =>
                  (c.volume ?? 1) *
                  silenciar(c.silencios, (f / fps) * c.velocidade) *
                  props.volumeAmbiente *
                  duck(inicios[i] + f) *
                  fadeFinal(inicios[i] + f)
                }
              />
            </TransitionSeries.Sequence>,
          ])}
        </TransitionSeries>
      </Sequence>

      {/* Rodapé da marca (ex.: banner da Fauna de Bombinhas), na base da tela durante todo o vídeo */}
      {props.rodape ? (
        <Sequence name="Rodapé da marca" durationInFrames={t.imagens}>
          <AbsoluteFill style={{justifyContent: 'flex-end'}}>
            <Img
              src={staticFile(props.rodape)}
              style={{width: '100%', filter: 'drop-shadow(0 -2px 8px rgba(0,0,0,0.35))'}}
            />
          </AbsoluteFill>
        </Sequence>
      ) : null}
      <Sequence name="Vinheta de abertura" durationInFrames={t.abertura}>
        <VinhetaCaixa deslocamento={props.vinhetaDeslocamento ?? 0} fundoClaro={props.fundoClaro ?? false} texto={props.vinhetaTexto} noTopo={noTopoEm(0)} />
      </Sequence>
      {props.manchete || props.logo
        ? janelasPos.map(([a, b, topo], i) => (
            <Sequence key={i} name={`Logo + manchete ${i + 1}`} from={a} durationInFrames={Math.max(1, b - a)}>
              <MancheteFaixas texto={props.manchete} logo={props.logo} logoAltura={props.logoAltura} noTopo={topo} fonte={props.mancheteFonte} baixo={props.mancheteBaixo} />
            </Sequence>
          ))
        : null}
      {(props.letreiros ?? []).map((l, i) => (
        <Sequence
          key={`letreiro-${i}`}
          name={`${l.tipo === 'nome' ? 'Nome' : 'Legenda'}: ${l.texto}`}
          from={Math.round(l.inicio * fps)}
          durationInFrames={Math.max(1, Math.round((l.fim - l.inicio) * fps))}
        >
          <Letreiro tipo={l.tipo} texto={l.texto} subtitulo={l.subtitulo} estilo={l.estilo} />
        </Sequence>
      ))}
      <Sequence name="Vinheta de encerramento" from={fimMeio} durationInFrames={t.encerramento}>
        <VinhetaCaixa manterAteOFim deslocamento={props.vinhetaDeslocamento ?? 0} fundoClaro={props.fundoClaro ?? false} texto={props.vinhetaTexto} noTopo={noTopoEm(fimMeio)} />
      </Sequence>

      {/* "Pop" nas entradas: caixa de abertura, logo + manchete e caixa de encerramento */}
      {props.somVinheta
        ? [Math.round(0.08 * fps), ...janelas.map(([a]) => a), fimMeio].map((f, i) => (
            <Sequence key={`pop-${i}`} name={`Som ${i + 1}`} from={f} durationInFrames={Math.round(0.4 * fps)} layout="none">
              <Audio src={staticFile(props.somVinheta!)} volume={props.volumeSomVinheta ?? 0.6} />
            </Sequence>
          ))
        : null}
      {props.narracao ? (
        <Sequence name="Voz" from={inicioVoz} layout="none">
          <Audio src={staticFile(props.narracao)} volume={1} />
        </Sequence>
      ) : null}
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
