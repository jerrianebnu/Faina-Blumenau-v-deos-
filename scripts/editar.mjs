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
 *   Manchete: Guardiões da Mata Atlântica                (único texto sobre as imagens)
 *   Crédito final: Imagens: Ana Souza                    (aparece na vinheta final)
 *   Assinatura: @faunadeblumenau                          (opcional, vinheta final)
 *   Duração: 25 · Enquadramento: automático | inteiro | cortar · Estabilizar: sim | não · Trilha: sim | não
 *
 *   Só quando quiser (padrão = não aparecem):
 *   Narração: texto… | gravação     Legendas: sim
 *   Espécie: … / Nome científico: … / Mostrar espécie: sim
 *   Local: … / Mostrar local: sim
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

const ehSim = (v) => v !== undefined && /^(s|sim|yes|mostrar|ligad|true|1)/i.test(v.trim());

export const projetoDoPedido = (campos) => {
  const c = campos;
  const manchete = campo(c, 'manchete', 'titulo', 'chamada') ?? '';
  const narr = campo(c, 'narracao', 'texto', 'roteiro');
  let narracao = {modo: 'nenhuma'};
  if (narr && /^(grava[cç][aã]o|minha voz|arquivo|audio|áudio)/i.test(narr)) narracao = {modo: 'arquivo'};
  else if (narr && !ehNao(narr)) narracao = {modo: 'tts', voz: 'auto', texto: narr};

  const enq = semAcento(campo(c, 'enquadramento', 'formato') ?? 'auto');
  return {
    estilo: semAcento(campo(c, 'estilo') ?? 'fauna').startsWith('doc') ? 'documentario' : 'fauna',
    manchete,
    // Extras desligados por padrão — só aparecem se pedidos.
    extras: {
      especie: ehSim(campo(c, 'mostrar especie', 'exibir especie', 'ficha da especie')),
      legendas: ehSim(campo(c, 'legendas', 'legenda')),
      local: ehSim(campo(c, 'mostrar local', 'exibir local')),
    },
    especie: {
      nomePopular: campo(c, 'especie', 'nome popular', 'animal') ?? '',
      nomeCientifico: campo(c, 'nome cientifico', 'cientifico') ?? '',
      detalhe: campo(c, 'detalhe', 'familia') ?? '',
    },
    local: campo(c, 'local', 'lugar') ?? '',
    narracao,
    // Som original por padrão; trilha só se pedida.
    trilha: ehSim(campo(c, 'trilha', 'musica')) ? 'brand/trilha-ambiente.m4a' : '',
    enquadramento: enq.startsWith('inteir') ? 'inteiro' : enq.startsWith('cort') ? 'cortar' : enq.startsWith('desf') ? 'desfocado' : 'auto',
    estabilizar: !ehNao(campo(c, 'estabilizar', 'estabilizacao') ?? 'sim'),
    // Padrão: tom de documentário (quente-sutil). "Cor: natural" desliga; "Cor: quente" aplica o completo.
    cor: (() => {
      const v = semAcento(campo(c, 'cor') ?? 'quente-sutil');
      if (v.startsWith('nat') || v.startsWith('orig')) return 'natural';
      if (v.startsWith('doc')) return 'documentario';
      if (v.includes('sutil')) return 'quente-sutil';
      if (v.startsWith('quent')) return 'quente';
      return 'quente-sutil';
    })(),
    duracaoAlvo: Number((campo(c, 'duracao') ?? '0').replace(/\D/g, '')) || 0,
    credito: campo(c, 'credito final', 'credito', 'creditos') ?? 'Imagens: Fauna de Blumenau',
    assinatura: campo(c, 'assinatura', 'perfil') ?? '',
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
  const slug = a.projeto ?? slugDe(campo(campos, 'projeto') ?? (projeto.especie.nomePopular || projeto.manchete || 'video'));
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
