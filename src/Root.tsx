import React from 'react';
import {Composition, Folder, Still} from 'remotion';
import {formato} from './brand/theme';
import {Capa} from './Capa';
import {Abertura} from './components/Abertura';
import {calcularMetadados, FaunaDoc} from './FaunaDoc';
import {faunaDocSchema} from './schema';

/**
 * Os scripts em scripts/ geram um "plano de edição" (JSON) e renderizam a
 * composição FaunaDoc com ele (inputProps). Os defaultProps abaixo apontam
 * para a demonstração gerada por `npm run demo:preparar`.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <Folder name="Fauna-de-Blumenau">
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
          episodio: 'Episódio 01',
          titulo: 'Guardiões da Mata',
          subtitulo: 'A vida secreta da Mata Atlântica',
          especie: {
            nomePopular: 'Tucano-de-bico-verde',
            nomeCientifico: 'Ramphastos dicolorus',
            detalhe: 'Ramphastidae · Mata Atlântica',
          },
          local: 'Parque Nacional da Serra do Itajaí · Blumenau/SC',
          clipes: [
            {arquivo: 'work/demo/clipe-01.mp4', duracao: 5, zoom: 'entrar', velocidade: 1},
            {arquivo: 'work/demo/clipe-02.mp4', duracao: 5, zoom: 'sair', velocidade: 1},
            {arquivo: 'work/demo/clipe-03.mp4', duracao: 5, zoom: 'entrar', velocidade: 1},
          ],
          layout: 'cheio',
          narracao: '',
          narracaoInicio: 0.8,
          trilha: '',
          volumeTrilha: 0.5,
          volumeAmbiente: 0.35,
          legendas: [],
          creditos: [
            {funcao: 'Imagens', nomes: ['Fauna de Blumenau']},
            {funcao: 'Edição', nomes: ['Fluxo automatizado · Remotion']},
          ],
          assinatura: 'Conhecer para preservar.',
        }}
      />
      <Composition
        id="Vinheta-Abertura"
        component={Abertura}
        durationInFrames={96}
        fps={formato.fps}
        width={formato.largura}
        height={formato.altura}
        defaultProps={{episodio: 'Episódio 01'}}
      />
      <Still
        id="Capa"
        component={Capa}
        width={formato.largura}
        height={formato.altura}
        defaultProps={{
          imagem: '',
          titulo: 'Guardiões da Mata',
          nomeCientifico: 'Ramphastos dicolorus',
          episodio: 'Episódio 01',
        }}
      />
    </Folder>
  );
};
