#!/usr/bin/env node
/**
 * ENTRADA SIMPLIFICADA: um pedido em português com link(s) → MP4 final.
 *
 *   npm run editar -- pedido.txt
 *   npm run editar -- --texto "Título: … Link: https://drive.google.com/file/d/…"
 *
 * Formato do pedido (uma informação por linha; só "Link" é obrigatório — veja PEDIDO-MODELO.md):
 *
 *   Link: https://drive.google.com/file/d/AAA/view       (pode repetir / vários links)
 *   Título: Guardiões da Mata
 *   Subtítulo: A vida secreta da Mata Atlântica
 *   Episódio: 02
 *   Espécie: Tucano-de-bico-verde
 *   Nome científico: Ramphastos dicolorus
 *   Detalhe: Ramphastidae · Mata Atlântica
 *   Local: Parque Nacional da Serra do Itajaí · Blumenau/SC
 *   Narração: texto a ser lido…  |  gravação  |  sem narração
 *   Enquadramento: automático | inteiro | cortar | desfocado
 *   Duração: 30
 *   Estabilizar: sim | não
 *   Trilha: sim | não
 *   Créditos: Imagens: Fulano; Narração: Beltrana
 *   Assinatura: Conhecer para preservar.
 */
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {importar} from './importar.mjs';
import {argumentos, ensureDir, log, RAIZ} from './lib/util.mjs';
import {analisar} from './analisar.mjs';
import {montar} from './montar.mjs';
import {narrar} from './narrar.mjs';
import {preparar} from './preparar.mjs';
import {renderizar} from './renderizar.mjs';

const EXT_AUDIO = /\.(m4a|mp3|wav|aac|caf|ogg|flac)$/i;

const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const slugDe = (s) =>
  semAcento(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'video';
const ehNao = (v) => /^(n[aã]o|nao|sem|desligad|false|0)/i.test(v.trim());

/** Lê o pedido em português e devolve {links, campos}. */
export const lerPedido = (texto) => {
  const links = [...new Set(texto.match(/https?:\/\/[^\s<>"')]+/g) ?? [])];
  const campos = {};
  let chave = null;
  for (const linha of texto.split(/\r?\n/)) {
    const m = linha.match(/^\s*[-*•]?\s*([A-Za-zÀ-ÿ ]{3,22}):\s*(.*)$/);
    if (m && !/^https?$/i.test(m[1].trim())) {
      chave = semAcento(m[1].trim());
      campos[chave] = m[2].trim();
    } else if (chave && linha.trim()) {
      // Linhas seguintes continuam o campo anterior (ex.: narração longa).
      campos[chave] += (campos[chave] ? ' ' : '') + linha.trim();
    }
  }
  return {links, campos};
};

const campo = (c, ...nomes) => {
  for (const n of nomes) if (c[n] !== undefined && c[n] !== '') return c[n];
  return undefined;
};

export const projetoDoPedido = (campos, base = {}) => {
  const c = campos;
  const titulo = campo(c, 'titulo') ?? base.titulo ?? 'Fauna de Blumenau';
  const especie = campo(c, 'especie', 'nome popular', 'animal') ?? base.especie?.nomePopular ?? '';
  const ep = campo(c, 'episodio');
  const narr = campo(c, 'narracao', 'texto', 'roteiro');
  let narracao = {modo: 'nenhuma'};
  if (narr && /^(grava[cç][aã]o|minha voz|arquivo|audio|áudio)/i.test(narr)) narracao = {modo: 'arquivo'};
  else if (narr && !ehNao(narr)) narracao = {modo: 'tts', voz: 'auto', texto: narr};

  const creditos = [];
  for (const parte of (campo(c, 'creditos') ?? '').split(';')) {
    const [funcao, nomes] = parte.split(':').map((x) => x?.trim());
    if (funcao && nomes) creditos.push({funcao, nomes: nomes.split(/,| e /).map((n) => n.trim()).filter(Boolean)});
  }
  const enq = semAcento(campo(c, 'enquadramento', 'formato') ?? 'auto');
  return {
    episodio: ep ? (/^\d+$/.test(ep) ? `Episódio ${ep.padStart(2, '0')}` : ep) : (base.episodio ?? 'Fauna de Blumenau'),
    titulo,
    subtitulo: campo(c, 'subtitulo') ?? '',
    especie: {
      nomePopular: especie,
      nomeCientifico: campo(c, 'nome cientifico', 'cientifico') ?? '',
      detalhe: campo(c, 'detalhe', 'familia', 'familia ambiente') ?? '',
    },
    local: campo(c, 'local', 'lugar') ?? 'Blumenau/SC',
    narracao,
    trilha: ehNao(campo(c, 'trilha', 'musica') ?? 'sim') ? '' : 'brand/trilha-ambiente.m4a',
    enquadramento: enq.startsWith('inteir') ? 'inteiro' : enq.startsWith('cort') ? 'cortar' : enq.startsWith('desf') ? 'desfocado' : 'auto',
    estabilizar: !ehNao(campo(c, 'estabilizar', 'estabilizacao') ?? 'sim'),
    cor: semAcento(campo(c, 'cor') ?? 'natural').startsWith('doc') ? 'documentario' : 'natural',
    duracaoAlvo: Number((campo(c, 'duracao') ?? '0').replace(/\D/g, '')) || 0,
    creditos: creditos.length ? creditos : [{funcao: 'Imagens', nomes: ['Fauna de Blumenau']}],
    assinatura: campo(c, 'assinatura') ?? 'Conhecer para preservar.',
  };
};

const a = argumentos();
const texto = a.texto ? String(a.texto) : a._[0] && existsSync(a._[0]) ? readFileSync(a._[0], 'utf8') : '';
if (!texto) {
  console.error('Uso: npm run editar -- pedido.txt   (ou --texto "…")   — modelo em PEDIDO-MODELO.md');
  process.exit(1);
}

try {
  const {links, campos} = lerPedido(texto);
  if (!links.length) throw new Error('Nenhum link encontrado no pedido.');
  const projeto = projetoDoPedido(campos);
  const slug = a.projeto ?? slugDe(campo(campos, 'projeto') ?? `${projeto.especie.nomePopular || projeto.titulo}`);
  const dir = ensureDir(path.join(RAIZ, 'projetos', slug));
  writeFileSync(path.join(dir, 'pedido.txt'), texto);
  log(`projeto "${slug}" — ${links.length} link(s)`);

  log('[1/6] importando originais');
  await importar(slug, links);
  const entrada = readdirSync(path.join(RAIZ, 'input', slug));
  if (projeto.narracao.modo === 'arquivo') {
    const audio = entrada.find((f) => EXT_AUDIO.test(f));
    if (!audio) throw new Error('Pedido diz "Narração: gravação", mas nenhum arquivo de áudio veio nos links.');
    projeto.narracao.arquivo = audio;
    log(`  narração gravada: ${audio}`);
  }
  writeFileSync(path.join(dir, 'projeto.json'), JSON.stringify(projeto, null, 2));

  log('[2/6] narração e legendas');
  await narrar(slug);
  log('[3/6] seleção das melhores cenas');
  await analisar(slug);
  log('[4/6] cortes, estabilização e enquadramento 9:16');
  await preparar(slug);
  log('[5/6] plano de edição');
  montar(slug);
  log('[6/6] renderização');
  const mp4 = await renderizar(slug, {rascunho: Boolean(a.rascunho)});
  log(`PRONTO → ${path.relative(RAIZ, mp4)}`);
} catch (e) {
  console.error(`✘ ${e.message}`);
  process.exit(1);
}
