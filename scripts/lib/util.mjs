import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PUBLIC = path.join(RAIZ, 'public');

export const FFMPEG = process.env.FFMPEG ?? 'ffmpeg';
export const FFPROBE = process.env.FFPROBE ?? 'ffprobe';

export const log = (...a) => console.log('›', ...a);

/** Executa um comando; resolve com {stdout, stderr}. Lança erro se o código ≠ 0. */
export const run = (cmd, args, {quiet = true} = {}) =>
  new Promise((resolve, reject) => {
    const p = spawn(cmd, args, {stdio: ['ignore', 'pipe', 'pipe']});
    let stdout = '';
    let stderr = '';
    p.stdout.on('data', (d) => (stdout += d));
    p.stderr.on('data', (d) => {
      stderr += d;
      if (!quiet) process.stderr.write(d);
    });
    p.on('error', reject);
    p.on('close', (code) => {
      if (code === 0) resolve({stdout, stderr});
      else reject(new Error(`${cmd} ${args.join(' ')}\n→ código ${code}\n${stderr.slice(-3000)}`));
    });
  });

export const ffmpeg = (args, opts) => run(FFMPEG, ['-hide_banner', '-y', ...args], opts);

export const ensureDir = (d) => {
  mkdirSync(d, {recursive: true});
  return d;
};

export const lerJSON = (f) => JSON.parse(readFileSync(f, 'utf8'));

/** Metadados de um arquivo de mídia via ffprobe. */
export const probe = async (arquivo) => {
  const {stdout} = await run(FFPROBE, ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', arquivo]);
  const j = JSON.parse(stdout);
  const v = j.streams.find((s) => s.codec_type === 'video');
  const a = j.streams.find((s) => s.codec_type === 'audio');
  const duracao = Number(j.format.duration ?? v?.duration ?? 0);
  let largura = v?.width ?? 0;
  let altura = v?.height ?? 0;
  // iPhone grava muitas vezes "deitado" com metadado de rotação.
  const rot = Math.abs(
    Number(v?.tags?.rotate ?? v?.side_data_list?.find((s) => s.rotation !== undefined)?.rotation ?? 0),
  );
  if (rot === 90 || rot === 270) [largura, altura] = [altura, largura];
  const [n, d] = String(v?.avg_frame_rate ?? '30/1').split('/').map(Number);
  return {
    duracao,
    largura,
    altura,
    fps: d ? n / d : n,
    temAudio: Boolean(a),
    codec: v?.codec_name,
    transferencia: v?.color_transfer ?? '',
    hdr: ['arib-std-b67', 'smpte2084'].includes(v?.color_transfer ?? ''),
    bits: v?.pix_fmt?.includes('10') ? 10 : 8,
  };
};

export const EXT_VIDEO = /\.(mov|mp4|m4v|mkv|webm|avi|mts|hevc)$/i;

export const caminhoProjeto = (slug) => {
  const dir = path.join(RAIZ, 'projetos', slug);
  if (!existsSync(path.join(dir, 'projeto.json'))) {
    throw new Error(`Projeto não encontrado: projetos/${slug}/projeto.json`);
  }
  return dir;
};

export const argumentos = () => {
  const a = process.argv.slice(2);
  const out = {_: []};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith('--')) {
      const k = a[i].slice(2);
      const v = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true;
      out[k] = v;
    } else out._.push(a[i]);
  }
  return out;
};
