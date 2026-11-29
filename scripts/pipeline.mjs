#!/usr/bin/env node
/**
 * Fluxo completo: narração → análise de cenas → cortes/estabilização → plano → render.
 * Uso: node scripts/pipeline.mjs <projeto> [--rascunho] [--pular-preparo]
 */
import {analisar} from './analisar.mjs';
import {argumentos, log} from './lib/util.mjs';
import {montar} from './montar.mjs';
import {narrar} from './narrar.mjs';
import {preparar} from './preparar.mjs';
import {renderizar} from './renderizar.mjs';

const a = argumentos();
const slug = a._[0] ?? 'demo';
const t0 = Date.now();
try {
  log(`=== Fauna de Blumenau · projeto "${slug}" ===`);
  log('[1/5] narração e legendas');
  await narrar(slug);
  if (!a['pular-preparo']) {
    log('[2/5] seleção das melhores cenas');
    await analisar(slug);
    log('[3/5] cortes, estabilização, cor e 9:16');
    await preparar(slug);
  }
  log('[4/5] plano de edição');
  montar(slug);
  log('[5/5] renderização');
  await renderizar(slug, {rascunho: Boolean(a.rascunho)});
  log(`concluído em ${((Date.now() - t0) / 1000).toFixed(0)}s`);
} catch (e) {
  console.error(e);
  process.exit(1);
}
