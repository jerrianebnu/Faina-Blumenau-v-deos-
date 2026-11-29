#!/usr/bin/env node
/**
 * Seleção automática das melhores cenas.
 *
 * Para cada vídeo original em input/<projeto>/:
 *  1. Detecta cortes de cena (FFmpeg `select=gt(scene,…)`).
 *  2. Mede, a 3 quadros/s: nitidez (blurdetect), exposição e saturação (signalstats)
 *     e variação entre quadros (YDIF → tremido/movimento brusco).
 *  3. Divide em janelas candidatas e dá uma nota 0–100 a cada uma.
 *
 * Saída: projetos/<projeto>/analise.json
 * Uso:   node scripts/analisar.mjs <projeto>
 */
import {readdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {argumentos, caminhoProjeto, EXT_VIDEO, ffmpeg, lerJSON, log, probe, RAIZ} from './lib/util.mjs';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const media = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

const detectarCortes = async (arquivo, limiar) => {
  const {stderr} = await ffmpeg(
    ['-i', arquivo, '-an', '-vf', `scale=320:-2,select='gt(scene,${limiar})',showinfo`, '-f', 'null', '-'],
    {quiet: true},
  );
  return [...stderr.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
};

const medirQuadros = async (arquivo, info) => {
  const filtroHdr = info.hdr ? 'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable,zscale=t=bt709:m=bt709:r=tv,' : '';
  const {stderr} = await ffmpeg(
    [
      '-i', arquivo, '-an', '-vf',
      `${filtroHdr}fps=3,scale=480:-2,format=yuv420p,signalstats,blurdetect=block_width=32:block_height=32,metadata=print`,
      '-f', 'null', '-',
    ],
    {quiet: true},
  );
  const quadros = [];
  let atual = null;
  for (const linha of stderr.split('\n')) {
    const t = linha.match(/pts_time:([\d.]+)/);
    if (t) {
      atual = {t: Number(t[1])};
      quadros.push(atual);
      continue;
    }
    const kv = linha.match(/lavfi\.(signalstats\.YAVG|signalstats\.SATAVG|signalstats\.YDIF|blur)=([\d.]+)/);
    if (kv && atual) atual[kv[1].split('.').pop()] = Number(kv[2]);
  }
  return quadros;
};

export const pontuar = (qs) => {
  const blur = media(qs.map((q) => q.blur ?? 8));
  const yavg = media(qs.map((q) => q.YAVG ?? 110));
  const sat = media(qs.map((q) => q.SATAVG ?? 30));
  const ydif = media(qs.slice(1).map((q) => q.YDIF ?? 0));
  const nitidez = clamp((9 - blur) / 7);
  const exposicao = clamp(1 - Math.abs(yavg - 118) / 100);
  const cor = clamp(sat / 55);
  const estabilidade = clamp(1 - ydif / 22);
  const nota = 100 * (0.35 * nitidez + 0.2 * exposicao + 0.2 * cor + 0.25 * estabilidade);
  return {
    nota: Math.round(nota * 10) / 10,
    metricas: {
      nitidez: +nitidez.toFixed(2),
      exposicao: +exposicao.toFixed(2),
      cor: +cor.toFixed(2),
      estabilidade: +estabilidade.toFixed(2),
      blur: +blur.toFixed(2),
      luma: +yavg.toFixed(1),
      saturacao: +sat.toFixed(1),
      variacao: +ydif.toFixed(2),
    },
  };
};

export const analisar = async (slug) => {
  const dirProjeto = caminhoProjeto(slug);
  const projeto = lerJSON(path.join(dirProjeto, 'projeto.json'));
  const cfg = {limiarCena: 0.3, janela: 4, minimo: 1.6, ...(projeto.selecao ?? {})};
  const dirEntrada = path.join(RAIZ, 'input', slug);
  const arquivos = readdirSync(dirEntrada).filter((f) => EXT_VIDEO.test(f)).sort();
  if (!arquivos.length) throw new Error(`Nenhum vídeo em input/${slug}/`);

  const candidatos = [];
  const fontes = [];
  for (const nome of arquivos) {
    const arquivo = path.join(dirEntrada, nome);
    const info = await probe(arquivo);
    log(`analisando ${nome} (${info.largura}×${info.altura}, ${info.duracao.toFixed(1)}s${info.hdr ? ', HDR' : ''})`);
    const [cortes, quadros] = await Promise.all([detectarCortes(arquivo, cfg.limiarCena), medirQuadros(arquivo, info)]);
    fontes.push({arquivo: nome, ...info, cortes});

    const limites = [0, ...cortes.filter((c) => c > 0.3 && c < info.duracao - 0.3), info.duracao];
    for (let i = 0; i < limites.length - 1; i++) {
      // Margem de 0,25 s após o corte (evita quadros de transição).
      const ini = limites[i] + (i > 0 ? 0.25 : 0);
      const fim = limites[i + 1] - 0.1;
      if (fim - ini < cfg.minimo) continue;
      // Planos longos viram várias janelas candidatas.
      const n = Math.max(1, Math.floor((fim - ini) / cfg.janela));
      const passo = (fim - ini) / n;
      for (let j = 0; j < n; j++) {
        const a = ini + j * passo;
        const b = n === 1 ? fim : a + passo;
        const qs = quadros.filter((q) => q.t >= a && q.t <= b);
        if (qs.length < 2) continue;
        candidatos.push({
          arquivo: nome,
          cena: i + 1,
          inicio: +a.toFixed(2),
          fim: +b.toFixed(2),
          duracao: +(b - a).toFixed(2),
          ...pontuar(qs),
        });
      }
    }
  }
  candidatos.sort((x, y) => y.nota - x.nota);
  const saida = {projeto: slug, geradoEm: new Date().toISOString(), criterios: cfg, fontes, candidatos};
  writeFileSync(path.join(dirProjeto, 'analise.json'), JSON.stringify(saida, null, 2));
  log(`${candidatos.length} trechos candidatos → projetos/${slug}/analise.json`);
  for (const c of candidatos.slice(0, 8)) {
    log(`  ${c.nota.toFixed(1).padStart(5)}  ${c.arquivo} ${c.inicio}s–${c.fim}s`, JSON.stringify(c.metricas));
  }
  return saida;
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = argumentos();
  analisar(a._[0] ?? 'demo').catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
