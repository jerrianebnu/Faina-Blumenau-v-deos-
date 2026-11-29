#!/usr/bin/env node
/**
 * Gera vídeos "brutos" sintéticos em input/demo/ para testar o fluxo inteiro
 * sem filmagens reais: planos com cortes, um plano tremido (testa estabilização),
 * um plano escuro e desfocado (deve receber nota baixa) e som ambiente.
 * Também cria projetos/demo/projeto.json se não existir.
 */
import {existsSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {ensureDir, ffmpeg, log, RAIZ} from './lib/util.mjs';

const dir = ensureDir(path.join(RAIZ, 'input', 'demo'));
const S = '1920x1080';

// Ambiente sonoro: vento (ruído marrom filtrado) + "pássaros" (varreduras senoidais intermitentes).
const ambiente = (d) =>
  `anoisesrc=c=brown:a=0.25:d=${d}:r=48000,lowpass=f=900[vento];` +
  `aevalsrc='0.18*sin(2*PI*(2600+900*sin(2*PI*7*t))*t)*lt(mod(t\\,2.7)\\,0.22)':d=${d}:s=48000[ave];` +
  `[vento][ave]amix=inputs=2:normalize=0,aformat=channel_layouts=stereo[a]`;

const planos = {
  // Folhagem ao entardecer: gradientes orgânicos em movimento lento.
  mata: (d) =>
    `gradients=s=${S}:r=30:d=${d}:c0=0x0e2a1f:c1=0x3f6b4e:c2=0x8fbf6a:c3=0xd9a441:nb_colors=4:speed=0.015,` +
    `noise=alls=2,format=yuv420p`,
  // Detalhe nítido e colorido (fractal com tons de mata).
  detalhe: (d) =>
    `mandelbrot=s=${S}:r=30:start_scale=2.5:end_scale=0.4:end_pts=${d * 30}:inner=convergence,` +
    `trim=duration=${d},hue=h=95:s=1.4,eq=gamma=1.1,format=yuv420p`,
  // Plano tremido (câmera na mão) — deve ser estabilizado.
  tremido: (d) =>
    `testsrc2=s=2200x1300:r=30:d=${d},hue=h=60:s=0.6,` +
    `crop=1920:1080:'140+90*sin(t*9)+40*sin(t*23)':'110+70*cos(t*11)+30*sin(t*29)',format=yuv420p`,
  // Plano ruim: escuro e desfocado — deve receber nota baixa.
  ruim: (d) =>
    `gradients=s=${S}:r=30:d=${d}:c0=0x101010:c1=0x2a2a2a:speed=0.01,gblur=sigma=18,eq=brightness=-0.25,format=yuv420p`,
};

const gerarArquivo = async (nome, sequencia) => {
  const dTotal = sequencia.reduce((s, [, d]) => s + d, 0);
  const partes = sequencia.map(([tipo, d], i) => `${planos[tipo](d)},setsar=1[v${i}]`).join(';');
  const concat = sequencia.map((_, i) => `[v${i}]`).join('') + `concat=n=${sequencia.length}:v=1:a=0[v]`;
  await ffmpeg([
    '-f', 'lavfi', '-i', 'nullsrc=s=16x16:d=0.1',
    '-filter_complex', `${partes};${concat};${ambiente(dTotal)}`,
    '-map', '[v]', '-map', '[a]', '-t', String(dTotal),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart',
    path.join(dir, nome),
  ]);
  log(`gerado input/demo/${nome} (${dTotal}s)`);
};

await gerarArquivo('IMG_0001.mp4', [['mata', 6], ['detalhe', 6], ['ruim', 4]]);
await gerarArquivo('IMG_0002.mov', [['tremido', 6], ['mata', 5], ['detalhe', 5]]);

const projeto = path.join(ensureDir(path.join(RAIZ, 'projetos', 'demo')), 'projeto.json');
if (!existsSync(projeto)) {
  writeFileSync(
    projeto,
    JSON.stringify(
      {
        episodio: 'Episódio 01',
        titulo: 'Guardiões da Mata',
        subtitulo: 'A vida secreta da Mata Atlântica',
        especie: {
          nomePopular: 'Tucano-de-bico-verde',
          nomeCientifico: 'Ramphastos dicolorus',
          detalhe: 'Ramphastidae · Mata Atlântica',
        },
        local: 'Parque Nacional da Serra do Itajaí · Blumenau/SC',
        narracao: {
          modo: 'tts',
          voz: 'auto',
          texto:
            'Nas encostas da Serra do Itajaí, a Mata Atlântica guarda segredos. Entre as copas, o tucano-de-bico-verde anuncia o amanhecer. Ele espalha sementes e ajuda a floresta a se renovar. Conhecer é o primeiro passo para preservar.',
        },
        trilha: 'brand/trilha-ambiente.m4a',
        enquadramento: 'cortar',
        estabilizar: true,
        creditos: [
          {funcao: 'Imagens', nomes: ['Fauna de Blumenau']},
          {funcao: 'Narração', nomes: ['Voz sintética (espeak-ng)']},
          {funcao: 'Edição', nomes: ['Fluxo automatizado · Remotion + FFmpeg']},
        ],
        assinatura: 'Conhecer para preservar.',
      },
      null,
      2,
    ),
  );
  log('criado projetos/demo/projeto.json');
}
