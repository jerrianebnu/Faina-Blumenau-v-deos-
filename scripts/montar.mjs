#!/usr/bin/env node
/**
 * Monta o "plano de edição" (props da composição FaunaDoc) a partir de
 * projeto.json + clipes.json + narracao.json → projetos/<projeto>/plano.json
 * O plano pode ser revisado/ajustado à mão antes de renderizar.
 */
import {existsSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {argumentos, caminhoProjeto, lerJSON, log, PUBLIC} from './lib/util.mjs';

const TRANSICAO = 0.5;

export const montar = (slug) => {
  const dir = caminhoProjeto(slug);
  const p = lerJSON(path.join(dir, 'projeto.json'));
  const {clipes} = lerJSON(path.join(dir, 'clipes.json'));
  const narr = existsSync(path.join(dir, 'narracao.json'))
    ? lerJSON(path.join(dir, 'narracao.json'))
    : {arquivo: '', duracao: 0, legendas: []};
  const narracaoInicio = p.narracaoInicio ?? 0.8;

  // Velocidade real preservada por padrão. Câmera lenta só se "permitirCameraLenta": true.
  const imagens = clipes.reduce((s, c) => s + c.duracao, 0) - clipes.length * TRANSICAO;
  const necessario = narr.duracao + narracaoInicio + 1.5;
  let fator = 1;
  if (imagens < necessario) {
    if (p.permitirCameraLenta) {
      fator = Math.max(0.6, imagens / necessario);
      log(`planos desacelerados para ${(fator * 100).toFixed(0)}% para cobrir a narração`);
    } else {
      log(`atenção: imagens (${imagens.toFixed(1)}s) mais curtas que a narração (${necessario.toFixed(1)}s). ` +
        'Envie mais vídeos ou encurte o texto — a velocidade real dos animais foi mantida.');
    }
  }

  const extras = p.extras ?? {};
  // Crédito final: campo "credito" ou o 1º item de "creditos" (compatibilidade).
  const credito =
    p.credito ?? (p.creditos?.[0] ? `${p.creditos[0].funcao}: ${p.creditos[0].nomes.join(', ')}` : '');

  const plano = {
    estilo: p.estilo ?? 'fauna',
    manchete: p.manchete ?? p.titulo ?? '',
    mancheteInicio: p.mancheteInicio ?? 0,
    ...(p.logoAltura ? {logoAltura: p.logoAltura} : {}),
    ...(p.fundoClaro ? {fundoClaro: true} : {}),
    ...(p.vinhetaTexto ? {vinhetaTexto: p.vinhetaTexto} : {}),
    ...(p.rodape ? {rodape: p.rodape} : {}),
    ...(p.transicao ? {transicao: p.transicao} : {}),
    ...(p.textosNoTopo ? {textosNoTopo: true} : {}),
    ...(p.mancheteFonte ? {mancheteFonte: p.mancheteFonte} : {}),
    ...(p.mancheteBaixo ? {mancheteBaixo: p.mancheteBaixo} : {}),
    ...(p.textosNoTopoAte !== undefined ? {textosNoTopoAte: p.textosNoTopoAte} : {}),
    // Som das vinhetas: DESLIGADO por padrão (o "pop" sintético não agradou). Só entra se o projeto
    // indicar "somVinheta": "<arquivo em public/>" — de preferência o som original da Fauna de Blumenau.
    ...(p.somVinheta ? {somVinheta: p.somVinheta, volumeSomVinheta: p.volumeSomVinheta ?? 0.6} : {}),
    ...(p.vinhetaDeslocamento ? {vinhetaDeslocamento: p.vinhetaDeslocamento} : {}),
    ...(p.mancheteJanelas ? {mancheteJanelas: p.mancheteJanelas} : {}),
    ...(p.letreiros ? {letreiros: p.letreiros} : {}),
    ...(p.volumeSobVoz !== undefined ? {volumeSobVoz: p.volumeSobVoz} : {}),
    // Logo oficial: só se o arquivo existir (nunca é recriado/gerado).
    // Fundo claro → versão verde oficial do logo (mais contraste); senão a creme.
    logo:
      p.logo ??
      (p.fundoClaro && existsSync(path.join(PUBLIC, 'brand', 'originais', 'fauna-de-blumenau-verde.png'))
        ? 'brand/originais/fauna-de-blumenau-verde.png'
        : existsSync(path.join(PUBLIC, 'brand', 'logo.png'))
          ? 'brand/logo.png'
          : ''),
    clipes: clipes.map(({arquivo, duracao, zoom}, i) => ({
      ...(p.cenas?.[i]?.volume !== undefined ? {volume: p.cenas[i].volume} : {}),
      // "silencios" no projeto usam o tempo do arquivo original → convertidos para o tempo do clipe.
      ...(p.cenas?.[i]?.silencios
        ? {silencios: p.cenas[i].silencios.map(([a, b]) => [a - (p.cenas[i].inicio ?? 0), b - (p.cenas[i].inicio ?? 0)])}
        : {}),
      arquivo,
      duracao,
      // "movimento": "suave" ativa um zoom lento de 4% (digital); padrão: plano parado como filmado.
      // Zoom por cena (ex.: foto parada com aproximação lenta) ou global com "movimento": "suave".
      zoom: p.cenas?.[i]?.zoom ?? (p.movimento === 'suave' ? zoom : 'nenhum'),
      ...(p.cenas?.[i]?.zoomOrigem ? {zoomOrigem: p.cenas[i].zoomOrigem} : {}),
      ...(p.cenas?.[i]?.zoomIntensidade ? {zoomIntensidade: p.cenas[i].zoomIntensidade} : {}),
      // zoomPontos usam o tempo do arquivo original → convertidos para o tempo do clipe.
      ...(p.cenas?.[i]?.zoomPontos
        ? {zoomPontos: p.cenas[i].zoomPontos.map(([t, e, x, y]) => [t - (p.cenas[i].inicio ?? 0), e, x, y])}
        : {}),
      // Velocidade por cena (ex.: repetição em câmera lenta, quando pedida) ou fator global.
      velocidade: +(p.cenas?.[i]?.velocidade ?? fator).toFixed(3),
    })),
    // Maioria dos planos com quadro inteiro (horizontal) → manchete na faixa livre.
    layout: clipes.filter((c) => c.enquadramento === 'inteiro').length * 2 > clipes.length ? 'faixa' : 'cheio',
    // Padrão limpo: nenhum texto extra, a não ser que o projeto peça.
    extras: {especie: extras.especie === true, legendas: extras.legendas === true, local: extras.local === true},
    especie: {nomePopular: '', nomeCientifico: '', detalhe: '', ...(p.especie ?? {})},
    local: p.local ?? '',
    narracao: narr.arquivo,
    narracaoInicio,
    trilha: p.trilha ?? '',
    volumeTrilha: p.volumeTrilha ?? 0.35,
    volumeAmbiente: p.volumeAmbiente ?? (narr.arquivo ? 0.3 : 1),
    legendas: narr.legendas,
    credito,
    assinatura: p.assinatura ?? '',
  };
  writeFileSync(path.join(dir, 'plano.json'), JSON.stringify(plano, null, 2));
  log(`plano de edição → projetos/${slug}/plano.json`);
  return plano;
};

if (import.meta.url === `file://${process.argv[1]}`) {
  montar(argumentos()._[0] ?? 'demo');
}
