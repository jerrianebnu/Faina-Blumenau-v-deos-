#!/usr/bin/env node
/**
 * Exporta as vinhetas reutilizáveis como MP4 (1080×1920) em output/vinhetas/:
 * vinheta-inicial.mp4 e vinheta-final.mp4 — para usar também em outros editores (CapCut, iMovie…).
 * Uso: npm run vinhetas -- [--credito "Imagens: Ana Souza"] [--assinatura "@perfil"]
 */
import {existsSync} from 'node:fs';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {argumentos, ensureDir, log, PUBLIC, RAIZ} from './lib/util.mjs';

const NAVEGADOR = process.env.REMOTION_BROWSER ?? '/opt/pw-browsers/chromium_headless_shell';
const browserExecutable = existsSync(NAVEGADOR) ? NAVEGADOR : null;
const a = argumentos();
const dir = ensureDir(path.join(RAIZ, 'output', 'vinhetas'));
const serveUrl = await bundle({entryPoint: path.join(RAIZ, 'src', 'index.ts'), publicDir: PUBLIC});

for (const [id, arquivo, props] of [
  ['Vinheta-Inicial', 'vinheta-inicial.mp4', {}],
  ['Vinheta-Final', 'vinheta-final.mp4', {credito: a.credito ?? 'Imagens: Fauna de Blumenau', assinatura: a.assinatura ?? ''}],
]) {
  const composition = await selectComposition({serveUrl, id, inputProps: props, browserExecutable});
  await renderMedia({
    serveUrl, composition, inputProps: props, codec: 'h264', crf: 17, pixelFormat: 'yuv420p',
    outputLocation: path.join(dir, arquivo), browserExecutable,
  });
  log(`✔ output/vinhetas/${arquivo}`);
}
