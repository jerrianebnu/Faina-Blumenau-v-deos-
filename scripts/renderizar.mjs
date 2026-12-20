#!/usr/bin/env node
/**
 * Renderiza projetos/<projeto>/plano.json com a composição FaunaDoc →
 * output/<projeto>.mp4 (H.264 High, yuv420p, AAC, 1080×1920, 30 fps, faststart)
 * e uma capa output/<projeto>-capa.jpg.
 *
 * Uso: node scripts/renderizar.mjs <projeto> [--rascunho] [--frames 0-90]
 */
import {existsSync, renameSync, rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {argumentos, caminhoProjeto, ensureDir, ffmpeg, lerJSON, log, probe, PUBLIC, RAIZ} from './lib/util.mjs';

const NAVEGADOR = process.env.REMOTION_BROWSER ?? '/opt/pw-browsers/chromium_headless_shell';

export const renderizar = async (slug, {rascunho = false, frames} = {}) => {
  const dir = caminhoProjeto(slug);
  const plano = lerJSON(path.join(dir, 'plano.json'));
  const saidaDir = ensureDir(path.join(RAIZ, 'output'));
  const destino = path.join(saidaDir, `${slug}${rascunho ? '-rascunho' : ''}.mp4`);
  const browserExecutable = existsSync(NAVEGADOR) ? NAVEGADOR : null;

  const fazerCapa = !rascunho && !frames && plano.clipes[0];
  if (fazerCapa) {
    // Precisa existir em public/ antes do bundle (o bundle copia public/).
    const quadro = path.join(PUBLIC, 'work', slug, 'capa-fundo.jpg');
    await ffmpeg(['-ss', '1.5', '-i', path.join(PUBLIC, plano.clipes[0].arquivo), '-frames:v', '1', '-q:v', '2', quadro]);
  }

  log('empacotando projeto Remotion…');
  const serveUrl = await bundle({entryPoint: path.join(RAIZ, 'src', 'index.ts'), publicDir: PUBLIC});
  const composicao = await selectComposition({
    serveUrl,
    id: plano.estilo === 'documentario' ? 'FaunaDoc' : 'FaunaReels',
    inputProps: plano,
    browserExecutable,
  });
  log(`renderizando ${composicao.width}×${composicao.height} · ${composicao.fps} fps · ${(composicao.durationInFrames / composicao.fps).toFixed(1)}s`);

  const tmp = destino.replace(/\.mp4$/, '.tmp.mp4');
  let ultimo = -1;
  const inicio = Date.now();
  await renderMedia({
    serveUrl,
    composition: composicao,
    inputProps: plano,
    codec: 'h264',
    crf: rascunho ? 26 : 15, // master de alta qualidade; a entrega é recodificada abaixo
    pixelFormat: 'yuv420p',
    audioCodec: 'aac',
    audioBitrate: '192k',
    imageFormat: 'jpeg',
    jpegQuality: rascunho ? 70 : 92,
    scale: rascunho ? 0.5 : 1,
    concurrency: Math.max(1, Math.min(8, os.cpus().length)),
    frameRange: frames ? frames.split('-').map(Number) : undefined,
    outputLocation: tmp,
    browserExecutable,
    chromiumOptions: {gl: 'swangle'},
    onProgress: ({progress}) => {
      const p = Math.floor(progress * 10);
      if (p !== ultimo) {
        ultimo = p;
        log(`  ${p * 10}%`);
      }
    },
  });
  // Entrega: H.264 High 4.1, BT.709 faixa limitada, bitrate limitado (Reels/Shorts/TikTok/iPhone),
  // moov no início (faststart) para reprodução imediata.
  log('codificando arquivo de entrega…');
  await ffmpeg([
    '-i', tmp,
    '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-c:v', 'libx264', '-preset', rascunho ? 'veryfast' : 'slow', '-crf', rascunho ? '26' : '19',
    '-maxrate', '16M', '-bufsize', '32M', '-profile:v', 'high', '-level:v', '4.1',
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-r', '30', '-g', '60', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-movflags', '+faststart', '-metadata', `title=${plano.manchete}`, destino,
  ]);
  rmSync(tmp, {force: true});
  const info = await probe(destino);
  log(`✔ ${path.relative(RAIZ, destino)} — ${info.largura}×${info.altura}, ${info.duracao.toFixed(1)}s, ${((Date.now() - inicio) / 1000).toFixed(0)}s de render`);

  if (fazerCapa) {
    const capa = path.join(saidaDir, `${slug}-capa.jpg`);
    const still = await selectComposition({
      serveUrl,
      id: 'Capa',
      inputProps: {
        imagem: `work/${slug}/capa-fundo.jpg`,
        manchete: plano.manchete.replace(/\*/g, ''),
      },
      browserExecutable,
    });
    await renderStill({
      serveUrl,
      composition: still,
      inputProps: still.props,
      output: capa + '.tmp.jpeg',
      imageFormat: 'jpeg',
      jpegQuality: 92,
      browserExecutable,
    });
    renameSync(capa + '.tmp.jpeg', capa);
    log(`✔ ${path.relative(RAIZ, capa)}`);
  }
  // Apaga a cópia temporária do bundle (copia todo o public/ e enche o disco se acumular).
  rmSync(serveUrl, {recursive: true, force: true});
  return destino;
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = argumentos();
  renderizar(a._[0] ?? 'demo', {rascunho: Boolean(a.rascunho), frames: a.frames}).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
