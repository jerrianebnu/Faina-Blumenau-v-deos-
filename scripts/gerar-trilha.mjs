#!/usr/bin/env node
/**
 * Gera uma trilha ambiente original (livre de direitos) em public/brand/trilha-ambiente.m4a:
 * acorde suspenso em Ré com respiração lenta + "vento" filtrado. Substitua por sua
 * música licenciada quando quiser (campo "trilha" no projeto.json).
 */
import path from 'node:path';
import {ensureDir, ffmpeg, log, PUBLIC} from './lib/util.mjs';

const D = 75;
// Ré2, Lá2, Mi3, Fá#3, Lá3 — com vibrato e "respiração" (tremolo lento) diferentes em cada voz.
const notas = [73.42, 110.0, 164.81, 185.0, 220.0];
const voz = (f, i) =>
  `(0.16/${i + 1})*sin(2*PI*${f}*t + 0.6*sin(2*PI*0.11*t))*(0.6+0.4*sin(2*PI*${(0.03 + i * 0.017).toFixed(3)}*t+${i}))`;
const pad = notas.map(voz).join(' + ');

const destino = path.join(ensureDir(path.join(PUBLIC, 'brand')), 'trilha-ambiente.m4a');
await ffmpeg([
  '-f', 'lavfi', '-i', `aevalsrc='${pad}|${pad}':s=48000:d=${D}`,
  '-f', 'lavfi', '-i', `anoisesrc=c=pink:a=0.05:d=${D}:r=48000`,
  '-filter_complex',
  '[0:a]lowpass=f=2200,aecho=0.8:0.7:420|700:0.35|0.25,volume=0.9[p];' +
    '[1:a]bandpass=f=500:width_type=o:w=2,aformat=channel_layouts=stereo,volume=0.6[v];' +
    `[p][v]amix=inputs=2:normalize=0,afade=t=in:d=4,afade=t=out:st=${D - 5}:d=5,loudnorm=I=-20:TP=-2[a]`,
  '-map', '[a]', '-c:a', 'aac', '-b:a', '128k', destino,
]);
log('trilha gerada → public/brand/trilha-ambiente.m4a');
