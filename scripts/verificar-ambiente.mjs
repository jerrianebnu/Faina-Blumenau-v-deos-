#!/usr/bin/env node
/** Diagnóstico rápido: o que está disponível nesta máquina para o fluxo de edição. */
import {execFileSync} from 'node:child_process';
import {existsSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {RAIZ} from './lib/util.mjs';

const ok = (m) => console.log(`  ✔ ${m}`);
const falta = (m) => console.log(`  ✘ ${m}`);
const tenta = (cmd, args) => {
  try {
    return execFileSync(cmd, args, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  } catch {
    return null;
  }
};

console.log('Fauna de Blumenau — verificação do ambiente\n');
console.log(`Node ${process.version}`);

const ff = tenta('ffmpeg', ['-hide_banner', '-version']);
ff ? ok(ff.split('\n')[0]) : falta('FFmpeg não encontrado (apt-get install ffmpeg / brew install ffmpeg)');
const filtros = tenta('ffmpeg', ['-hide_banner', '-filters']) ?? '';
for (const f of ['vidstabdetect', 'vidstabtransform', 'zscale', 'tonemap', 'blurdetect', 'signalstats', 'loudnorm', 'silencedetect']) {
  filtros.includes(` ${f} `) ? ok(`filtro ${f}`) : falta(`filtro ${f} ausente nesta build do FFmpeg`);
}
const voz = tenta('espeak-ng', ['--voices=pt']);
voz ? ok(`espeak-ng (TTS) — MBROLA br4: ${voz.includes('mb-br4') ? 'sim' : 'não'}`) : falta('espeak-ng ausente (narração sintética indisponível; use gravação própria)');

const nav = process.env.REMOTION_BROWSER ?? '/opt/pw-browsers/chromium_headless_shell';
existsSync(nav) ? ok(`navegador para render: ${nav}`) : ok('navegador: Remotion baixará o Chrome Headless Shell automaticamente');

const skills = path.join(RAIZ, '.claude', 'skills');
existsSync(skills)
  ? ok(`Agent Skills do Remotion: ${readdirSync(skills).filter((d) => d.startsWith('remotion')).length} instaladas em .claude/skills`)
  : falta('Agent Skills não instaladas (npx skills add remotion-dev/skills)');
