#!/usr/bin/env node
/**
 * Monta o "plano de edição" (props da composição FaunaDoc) a partir de
 * projeto.json + clipes.json + narracao.json → projetos/<projeto>/plano.json
 * O plano pode ser revisado/ajustado à mão antes de renderizar.
 */
import {existsSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {argumentos, caminhoProjeto, lerJSON, log} from './lib/util.mjs';

const TRANSICAO = 0.6;

export const montar = (slug) => {
  const dir = caminhoProjeto(slug);
  const p = lerJSON(path.join(dir, 'projeto.json'));
  const {clipes} = lerJSON(path.join(dir, 'clipes.json'));
  const narr = existsSync(path.join(dir, 'narracao.json'))
    ? lerJSON(path.join(dir, 'narracao.json'))
    : {arquivo: '', duracao: 0, legendas: []};
  const narracaoInicio = p.narracaoInicio ?? 0.8;

  // Se as imagens não cobrem a narração, desacelera levemente os planos (mín. 0,6×).
  const imagens = clipes.reduce((s, c) => s + c.duracao, 0) - clipes.length * TRANSICAO;
  const necessario = narr.duracao + narracaoInicio + 1.5;
  const fator = imagens < necessario ? Math.max(0.6, imagens / necessario) : 1;
  if (fator < 1) log(`planos desacelerados para ${(fator * 100).toFixed(0)}% para cobrir a narração`);

  const plano = {
    episodio: p.episodio,
    titulo: p.titulo,
    subtitulo: p.subtitulo ?? '',
    especie: p.especie,
    local: p.local,
    clipes: clipes.map(({arquivo, duracao, zoom}) => ({arquivo, duracao, zoom, velocidade: +fator.toFixed(3)})),
    narracao: narr.arquivo,
    narracaoInicio,
    trilha: p.trilha ?? '',
    volumeTrilha: p.volumeTrilha ?? 0.45,
    volumeAmbiente: p.volumeAmbiente ?? (narr.arquivo ? 0.3 : 0.8),
    legendas: p.legendasAtivas === false ? [] : narr.legendas,
    creditos: p.creditos ?? [],
    assinatura: p.assinatura ?? '',
  };
  writeFileSync(path.join(dir, 'plano.json'), JSON.stringify(plano, null, 2));
  log(`plano de edição → projetos/${slug}/plano.json`);
  return plano;
};

if (import.meta.url === `file://${process.argv[1]}`) {
  montar(argumentos()._[0] ?? 'demo');
}
