#!/usr/bin/env node
/**
 * Narração + legendas.
 *
 * Modos (projeto.json → "narracao"):
 *  - "tts":     sintetiza o texto com espeak-ng (voz PT-BR; usa MBROLA se instalada).
 *               Cada frase é gerada separadamente → as legendas ficam sincronizadas.
 *  - "arquivo": usa uma gravação sua (ex.: Gravador do iPhone, .m4a) em input/<projeto>/.
 *               Legendas, em ordem de preferência: arquivo .srt (campo "legendas");
 *               transcrição automática com Whisper local (padrão, "transcrever": true);
 *               ou alinhamento do "texto" pelas pausas da fala (silencedetect).
 *  - "nenhuma": sem narração.
 *
 * Saída: public/work/<projeto>/narracao.m4a e projetos/<projeto>/narracao.json
 */
import {execFileSync} from 'node:child_process';
import {readFileSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {parseSrt, serializeSrt} from '@remotion/captions';
import {transcrever} from './lib/whisper.mjs';
import {argumentos, caminhoProjeto, ensureDir, ffmpeg, lerJSON, log, probe, PUBLIC, RAIZ, run} from './lib/util.mjs';

const PAUSA = 0.38; // s entre frases

export const dividirFrases = (texto) =>
  texto
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?…])\s+/)
    .map((f) => f.trim())
    .filter(Boolean);

/** Distribui o tempo de uma frase entre as palavras, proporcional ao tamanho. */
export const legendasDaFrase = (frase, inicioMs, fimMs, primeira = true) => {
  const palavras = frase.split(' ');
  const pesos = palavras.map((p) => p.replace(/[^\p{L}\p{N}]/gu, '').length + 2);
  const soma = pesos.reduce((s, x) => s + x, 0);
  let t = inicioMs;
  return palavras.map((p, i) => {
    const d = ((fimMs - inicioMs) * pesos[i]) / soma;
    const c = {
      text: (i === 0 && primeira ? '' : ' ') + p,
      startMs: Math.round(t),
      endMs: Math.round(t + d),
      timestampMs: Math.round(t + d / 2),
      confidence: null,
    };
    t += d;
    return c;
  });
};

const vozDisponivel = (voz) => {
  try {
    const lista = execFileSync('espeak-ng', ['--voices=pt'], {encoding: 'utf8'});
    if (voz !== 'auto') return voz;
    // MBROLA brasileira soa mais natural que a voz formante padrão.
    if (lista.includes('mb-br4')) {
      try {
        execFileSync('espeak-ng', ['-v', 'mb-br4', '-q', 'teste']);
        return 'mb-br4';
      } catch {}
    }
    return 'pt-br';
  } catch {
    throw new Error('espeak-ng não encontrado. Instale com: sudo apt-get install -y espeak-ng mbrola mbrola-br4');
  }
};

const tratarVoz = 'highpass=f=80,lowpass=f=9000,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,' +
  'aecho=0.8:0.6:35:0.12,loudnorm=I=-16:TP=-1.5:LRA=7';

const narrarTTS = async (cfg, dirSaida, tmp) => {
  const voz = vozDisponivel(cfg.voz ?? 'auto');
  const frases = dividirFrases(cfg.texto);
  const velocidade = String(cfg.velocidade ?? 150);
  log(`TTS espeak-ng (voz ${voz}, ${frases.length} frases)`);
  const partes = [];
  const legendas = [];
  let cursor = 0;
  for (const [i, frase] of frases.entries()) {
    const wav = path.join(tmp, `frase-${i}.wav`);
    await run('espeak-ng', ['-v', voz, '-s', velocidade, '-p', String(cfg.tom ?? 42), '-w', wav, frase]);
    // Remove silêncio das pontas para medir a fala real.
    const limpo = path.join(tmp, `frase-${i}-limpa.wav`);
    await ffmpeg(['-i', wav, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', '-ar', '48000', '-ac', '1', limpo]);
    const {duracao} = await probe(limpo);
    legendas.push(...legendasDaFrase(frase, cursor * 1000, (cursor + duracao) * 1000, i === 0));
    partes.push(limpo);
    cursor += duracao + PAUSA;
  }
  const lista = path.join(tmp, 'lista.txt');
  const silencio = path.join(tmp, 'pausa.wav');
  await ffmpeg(['-f', 'lavfi', '-i', `anullsrc=r=48000:cl=mono`, '-t', String(PAUSA), silencio]);
  writeFileSync(lista, partes.flatMap((p) => [`file '${p}'`, `file '${silencio}'`]).join('\n'));
  const destino = path.join(dirSaida, 'narracao.m4a');
  await ffmpeg(['-f', 'concat', '-safe', '0', '-i', lista, '-af', tratarVoz, '-ar', '48000', '-ac', '2', '-c:a', 'aac', '-b:a', '160k', destino]);
  return {destino, legendas, duracao: cursor - PAUSA, voz};
};

/** Alinha frases a trechos de fala detectados entre pausas. */
const alinharPorPausas = async (arquivo, texto, duracao) => {
  const {stderr} = await ffmpeg(['-i', arquivo, '-af', 'silencedetect=noise=-35dB:d=0.35', '-f', 'null', '-']);
  const inicios = [...stderr.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const fins = [...stderr.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  // Trechos de fala = complemento dos silêncios.
  const fala = [];
  let t = 0;
  inicios.forEach((s, i) => {
    if (s - t > 0.15) fala.push([t, s]);
    t = fins[i] ?? duracao;
  });
  if (duracao - t > 0.15) fala.push([t, duracao]);
  const frases = dividirFrases(texto);
  const legendas = [];
  if (fala.length === frases.length) {
    frases.forEach((f, i) => legendas.push(...legendasDaFrase(f, fala[i][0] * 1000, fala[i][1] * 1000, i === 0)));
  } else {
    // Fallback: distribui as frases pelo tempo total de fala, proporcional ao tamanho.
    const ini = fala[0]?.[0] ?? 0;
    const fim = fala.at(-1)?.[1] ?? duracao;
    const soma = frases.reduce((s, f) => s + f.length, 0);
    let c = ini;
    for (const f of frases) {
      const d = ((fim - ini) * f.length) / soma;
      legendas.push(...legendasDaFrase(f, c * 1000, (c + d) * 1000, legendas.length === 0));
      c += d;
    }
    log(`aviso: ${fala.length} trechos de fala para ${frases.length} frases — legendas distribuídas proporcionalmente (revise).`);
  }
  return legendas;
};

const narrarArquivo = async (cfg, slug, dirSaida, dirProjeto) => {
  const origem = path.join(RAIZ, 'input', slug, cfg.arquivo);
  const destino = path.join(dirSaida, 'narracao.m4a');
  // "inicio"/"fim" (s) recortam a gravação — ex.: usar só parte da fala de uma selfie.
  const recorte = [];
  let fadeOut = '';
  if (cfg.inicio) recorte.push('-ss', String(cfg.inicio));
  if (cfg.fim) {
    const dur = cfg.fim - (cfg.inicio ?? 0);
    recorte.push('-t', String(dur));
    // Fade curto: corte o "fim" numa pausa da fala (confira com silencedetect/Whisper).
    const fade = cfg.fadeSaida ?? 0.15;
    fadeOut = `,afade=t=out:st=${Math.max(0, dur - fade)}:d=${fade}`;
  }
  await ffmpeg([...recorte, '-i', origem, '-vn', '-af', tratarVoz.replace(/aecho=[^,]+,/, '') + fadeOut, '-ar', '48000', '-ac', '2', '-c:a', 'aac', '-b:a', '160k', destino]);
  const {duracao} = await probe(destino);
  let legendas = [];
  if (cfg.legendas) {
    const srt = readFileSync(path.join(dirProjeto, cfg.legendas), 'utf8');
    legendas = parseSrt({input: srt}).captions;
  } else if (cfg.transcrever !== false) {
    // Whisper local: legendas com tempo real de cada palavra.
    try {
      legendas = await transcrever(destino, {modelo: cfg.modeloWhisper ?? 'small', idioma: 'pt', tmpDir: path.join(RAIZ, '.cache')});
      log(`Whisper transcreveu ${legendas.length} palavras`);
    } catch (e) {
      log(`aviso: Whisper indisponível (${e.message.split('\n')[0]})`);
      if (cfg.texto) legendas = await alinharPorPausas(destino, cfg.texto, duracao);
    }
  } else if (cfg.texto) {
    legendas = await alinharPorPausas(destino, cfg.texto, duracao);
  }
  return {destino, legendas, duracao, voz: 'gravação'};
};

export const narrar = async (slug) => {
  const dirProjeto = caminhoProjeto(slug);
  const projeto = lerJSON(path.join(dirProjeto, 'projeto.json'));
  const cfg = projeto.narracao ?? {modo: 'nenhuma'};
  const dirSaida = ensureDir(path.join(PUBLIC, 'work', slug));
  const tmp = ensureDir(path.join(RAIZ, '.cache', slug, 'narracao'));
  let r;
  if (cfg.modo === 'tts') r = await narrarTTS(cfg, dirSaida, tmp);
  else if (cfg.modo === 'arquivo') r = await narrarArquivo(cfg, slug, dirSaida, dirProjeto);
  else r = {destino: '', legendas: [], duracao: 0, voz: null};
  rmSync(tmp, {recursive: true, force: true});
  const saida = {
    arquivo: r.destino ? `work/${slug}/narracao.m4a` : '',
    duracao: +r.duracao.toFixed(2),
    voz: r.voz,
    legendas: r.legendas,
  };
  writeFileSync(path.join(dirProjeto, 'narracao.json'), JSON.stringify(saida, null, 2));
  if (saida.legendas.length && !(cfg.modo === 'arquivo' && cfg.legendas)) {
    // SRT para revisão: corrija e aponte "legendas": "legendas-geradas.srt" no projeto.json.
    const linhas = [];
    let atual = [];
    for (const c of saida.legendas) {
      atual.push(c);
      if (/[.!?…,]$/.test(c.text) || atual.length >= 7) {
        linhas.push(atual);
        atual = [];
      }
    }
    if (atual.length) linhas.push(atual);
    writeFileSync(path.join(dirProjeto, 'legendas-geradas.srt'), serializeSrt({lines: linhas.map((l) => l.map((c, i) => (i === 0 ? {...c, text: c.text.trimStart()} : c)))}));
  }
  log(`narração ${saida.duracao}s, ${saida.legendas.length} palavras legendadas → projetos/${slug}/narracao.json`);
  return saida;
};

if (import.meta.url === `file://${process.argv[1]}`) {
  narrar(argumentos()._[0] ?? 'demo').catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
