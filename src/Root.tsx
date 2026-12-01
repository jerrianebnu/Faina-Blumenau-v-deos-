import React from 'react';
import {Composition, Folder, Still} from 'remotion';
import {formato, tempos} from './brand/theme';
import {Capa} from './Capa';
import {VinhetaAbertura} from './components/VinhetaAbertura';
import {VinhetaFinal} from './components/VinhetaFinal';
import {calcularMetadados, FaunaDoc} from './FaunaDoc';
import {calcularMetadadosReels, FaunaReels} from './FaunaReels';
import {faunaDocSchema} from './schema';

/**
 * Template do Fauna de Blumenau.
 * Os scripts (npm run editar / npm run video) geram o plano de cada vídeo e
 * renderizam FaunaDoc com ele. Os defaultProps abaixo usam a demonstração.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <Folder name="Fauna-de-Blumenau">
      {/* Estilo oficial (padrão) */}
      <Composition
        id="FaunaReels"
        component={FaunaReels}
        schema={faunaDocSchema}
        calculateMetadata={calcularMetadadosReels}
        durationInFrames={450}
        fps={formato.fps}
        width={formato.largura}
        height={formato.altura}
        defaultProps={{
          estilo: 'fauna',
          manchete: 'Indaial: gambá-de-orelha-branca (*Didelphis albiventris*) entra em uma casa no bairro Warnow',
          logo: '',
          mancheteInicio: 0,
          clipes: [{arquivo: 'work/demo/clipe-01.mp4', duracao: 10, zoom: 'nenhum', velocidade: 1}],
          layout: 'cheio',
          extras: {especie: false, legendas: false, local: false},
          especie: {nomePopular: '', nomeCientifico: '', detalhe: ''},
          local: '',
          narracao: '',
          narracaoInicio: 0,
          trilha: '',
          volumeTrilha: 0.3,
          volumeAmbiente: 1,
          legendas: [],
          credito: '',
          assinatura: '',
        }}
      />
      {/* Estilo alternativo "documentário" */}
      <Composition
        id="FaunaDoc"
        component={FaunaDoc}
        schema={faunaDocSchema}
        calculateMetadata={calcularMetadados}
        durationInFrames={900}
        fps={formato.fps}
        width={formato.largura}
        height={formato.altura}
        defaultProps={{
          estilo: 'documentario',
          manchete: 'Guardiões da Mata Atlântica',
          mancheteInicio: 0,
          logo: '',
          clipes: [
            {arquivo: 'work/demo/clipe-01.mp4', duracao: 5, zoom: 'nenhum', velocidade: 1},
            {arquivo: 'work/demo/clipe-02.mp4', duracao: 5, zoom: 'nenhum', velocidade: 1},
            {arquivo: 'work/demo/clipe-03.mp4', duracao: 5, zoom: 'nenhum', velocidade: 1},
          ],
          layout: 'cheio',
          extras: {especie: false, legendas: false, local: false},
          especie: {nomePopular: '', nomeCientifico: '', detalhe: ''},
          local: '',
          narracao: '',
          narracaoInicio: 0.8,
          trilha: 'brand/trilha-ambiente.m4a',
          volumeTrilha: 0.35,
          volumeAmbiente: 0.9,
          legendas: [],
          credito: 'Imagens: Fauna de Blumenau',
          assinatura: '',
        }}
      />
      {/* Vinhetas reutilizáveis — exporte com `npm run vinhetas` */}
      <Composition
        id="Vinheta-Inicial"
        component={VinhetaAbertura}
        durationInFrames={Math.round(tempos.abertura * formato.fps)}
        fps={formato.fps}
        width={formato.largura}
        height={formato.altura}
      />
      <Composition
        id="Vinheta-Final"
        component={VinhetaFinal}
        durationInFrames={Math.round(tempos.creditos * formato.fps)}
        fps={formato.fps}
        width={formato.largura}
        height={formato.altura}
        defaultProps={{credito: 'Imagens: Fauna de Blumenau', assinatura: ''}}
      />
      <Still
        id="Capa"
        component={Capa}
        width={formato.largura}
        height={formato.altura}
        defaultProps={{imagem: '', manchete: 'Guardiões da Mata Atlântica'}}
      />
    </Folder>
  );
};
