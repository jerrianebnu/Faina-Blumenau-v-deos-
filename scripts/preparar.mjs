#!/usr/bin/env node
/**
 * Cortes automáticos + estabilização + reenquadramento 9:16 (cores originais preservadas).
 *
 * Lê projetos/<projeto>/analise.json, escolhe as melhores janelas (sem sobreposição)
 * até cobrir a duração necessária, e gera public/work/<projeto>/clipe-NN.mp4
 * (1080×1920, 30 fps, H.264), prontos para a montagem no Remotion.
 *
 * Uso: node scripts/preparar.mjs <projeto> [--duracao 30]
 */
import {existsSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {argumentos, caminhoProjeto, ensureDir, ffmpeg, lerJSON, log, PUBLIC, RAIZ, run} from './lib/util.mjs';

const W = 1080;
const H = 1920;
const FPS = 30;
const TONEMAP = 'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,';

/**
 * INTEGRIDADE DAS IMAGENS
 * PADRÃO ATUAL: tom de documentário "quente-sutil" (leve, preserva as cores das espécies);
 * cenas com pessoas usam "quente". Com "cor": "natural" nenhuma cor é alterada:
 * sem ajuste de saturação/matiz, sem nitidez artificial, sem IA generativa,
 * sem interpolação de quadros e sem preenchimento inventado.
 * Únicas transformações: corte de tempo, enquadramento (corte/redimensionamento),
 * estabilização (deslocamento/zoom geométrico do próprio quadro) e conversão
 * técnica HDR→SDR (necessária para exibir corretamente em telas comuns).
 *
 * "cor": "documentario" é opcional e aplica um tratamento leve no quadro inteiro.
 */
/**
 * Preset "quente" (estilo das publicações da Secom/Prefeitura), equivalente ao ajuste do CapCut:
 * temperatura +12, saturação -8, contraste +8, realces -20, sombras +12, nitidez +10, desvanecer +5, vinheta +5.
 * Indicado para ENTREVISTAS e cenas com pessoas.
 */
const GRADE_QUENTE =
  'colorbalance=rs=0.06:gs=0.01:bs=-0.08:rm=0.07:gm=0.02:bm=-0.08:rh=0.04:bh=-0.06,' +
  'eq=contrast=1.06:saturation=0.94,' +
  "curves=master='0/0.03 0.25/0.28 0.5/0.52 0.8/0.77 1/0.94'," +
  'unsharp=5:5:0.35:5:5:0,' +
  'vignette=angle=PI/6';

/**
 * Preset "quente-sutil" para ANIMAIS: só um leve aquecimento e realces suaves, sem reduzir a saturação,
 * para preservar a coloração natural e as marcas de identificação das espécies.
 */
const GRADE_QUENTE_SUTIL =
  'colorbalance=rs=0.015:bs=-0.02:rm=0.015:bm=-0.02:rh=0.01:bh=-0.015,' +
  'eq=contrast=1.03,' +
  "curves=master='0/0.015 0.5/0.51 0.85/0.83 1/0.97'";

/**
 * Preset "documental" (PADRÃO para animais): tom dourado visível de documentário, contraste suave,
 * sombras abertas e cantos levemente escurecidos — sem reduzir a saturação, preservando as cores da espécie.
 */
const GRADE_DOCUMENTAL =
  'colorbalance=rs=0.04:bs=-0.05:rm=0.045:gm=0.01:bm=-0.05:rh=0.025:bh=-0.04,' +
  'eq=contrast=1.05,' +
  "curves=master='0/0.025 0.25/0.265 0.5/0.515 0.8/0.785 1/0.95'," +
  'vignette=angle=PI/7';

/**
 * Preset "cinema" (referência: vídeos da Prefeitura de Blumenau/Secom): sombras frias (azul-esverdeado),
 * realces quentes, saturação contida, preto levemente aberto e vinheta — visual de documentário de TV.
 */
const GRADE_CINEMA =
  'colorbalance=rs=-0.06:bs=0.07:rm=0.03:bm=-0.03:rh=0.07:gh=0.02:bh=-0.07,' +
  'eq=contrast=1.08:saturation=0.85,' +
  "curves=master='0/0.06 0.25/0.24 0.5/0.5 0.75/0.77 1/0.94'," +
  'vignette=angle=PI/6';

/**
 * Preset "cinema-forte": o mesmo visual Prefeitura/Secom, mais marcado — sombras frias, pele/realces
 * quentes, contraste alto, preto denso e vinheta mais presente. Pedido como "cinema bem forte".
 */
const GRADE_CINEMA_FORTE =
  'colorbalance=rs=-0.1:gs=0.02:bs=0.12:rm=0.05:bm=-0.05:rh=0.1:gh=0.03:bh=-0.1,' +
  'eq=contrast=1.18:saturation=0.9:gamma=0.97,' +
  "curves=master='0/0.04 0.2/0.16 0.5/0.5 0.8/0.84 1/0.95'," +
  'unsharp=5:5:0.4:5:5:0,' +
  'vignette=angle=PI/5';

/** Preset "realce": cores mais vivas e nítidas (ex.: anéis da coral), sem mudar o tom real. Só quando pedido. */
const GRADE_REALCE =
  'eq=contrast=1.2:saturation=1.8:gamma=0.95,' +
  'colorbalance=rm=0.05,' +
  'unsharp=5:5:0.8:5:5:0,' +
  "curves=master='0/0.0 0.25/0.20 0.75/0.81 1/1'";

const GRADE_DOCUMENTARIO =
  'eq=contrast=1.04:saturation=1.05,' +
  "curves=master='0/0.01 0.25/0.235 0.75/0.765 1/0.99'";

const FUNDO = '0x0A0D0B';

/** Escolhe o enquadramento: vertical preenche a tela; horizontal mantém o quadro inteiro. */
export const resolverEnquadramento = (modo, info) => {
  if (modo && modo !== 'auto') return modo;
  return info && info.largura > info.altura ? 'inteiro' : 'cortar';
};

const reenquadrar = (modo) => {
  if (modo === 'desfocado') {
    // Plano inteiro ao centro sobre o próprio vídeo ampliado e desfocado (fundo estilizado).
    return (
      `split[a][b];[a]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},gblur=sigma=40,eq=brightness=-0.08[fundo];` +
      `[b]scale=${W}:-2[frente];[fundo][frente]overlay=(W-w)/2:(H-h)/2`
    );
  }
  if (modo === 'inteiro') {
    // Quadro original completo, sem cortar o animal, sobre fundo sólido da marca.
    return `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=${FUNDO}`;
  }
  // "cortar": recorte central em 9:16 (preenche a tela; pode cortar as laterais).
  return `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}`;
};

/** Escolhe trechos com maior nota, sem sobreposição, até atingir a duração-alvo. */
export const escolherTrechos = (analise, duracaoAlvo, {max = 12, ordem = 'cronologica', maxPorTrecho = 6} = {}) => {
  const escolhidos = [];
  let total = 0;
  for (const c of analise.candidatos) {
    if (total >= duracaoAlvo || escolhidos.length >= max) break;
    const sobrepoe = escolhidos.some((e) => e.arquivo === c.arquivo && c.inicio < e.fim && c.fim > e.inicio);
    if (sobrepoe) continue;
    const dur = Math.min(c.duracao, maxPorTrecho);
    // Centraliza o trecho dentro da janela candidata.
    const inicio = c.inicio + (c.duracao - dur) / 2;
    escolhidos.push({...c, inicio: +inicio.toFixed(2), fim: +(inicio + dur).toFixed(2), duracao: +dur.toFixed(2)});
    total += dur;
  }
  if (ordem === 'cronologica') {
    escolhidos.sort((a, b) => a.arquivo.localeCompare(b.arquivo) || a.inicio - b.inicio);
  }
  return escolhidos;
};

const prepararTrecho = async ({origem, trecho, destino, modo, estabilizar, cor, hdr, tmp}) => {
  // Passo 1 — corte preciso, conversão HDR→SDR e 30 fps, no quadro ORIGINAL
  // (lado maior limitado a 2160 px para acelerar; vídeos menores não são ampliados).
  const inter = path.join(tmp, path.basename(destino, '.mp4') + '-inter.mp4');
  await ffmpeg([
    '-ss', String(trecho.inicio), '-t', String(trecho.duracao), '-i', origem,
    '-vf', `${hdr ? TONEMAP : ''}fps=${FPS},scale='if(gt(iw,ih),min(2160,iw),-2)':'if(gt(iw,ih),-2,min(2160,ih))',setsar=1,format=yuv420p`,
    '-map', '0:v:0', '-map', '0:a:0?',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', inter,
  ]);

  // Passo 2 — estabilização em duas passadas (vid.stab), antes do enquadramento:
  // apenas desloca/gira/amplia o próprio quadro; nada é inventado.
  let estab = '';
  if (estabilizar) {
    const trf = path.join(tmp, path.basename(destino, '.mp4') + '.trf');
    await ffmpeg(['-i', inter, '-vf', `vidstabdetect=shakiness=6:accuracy=12:result=${trf}`, '-f', 'null', '-']);
    estab = `vidstabtransform=input=${trf}:smoothing=18:optzoom=1:zoomspeed=0.2:interpol=bicubic,`;
  }

  // Passo 3 — enquadramento 9:16, (opcional) tratamento leve, fades de áudio e codificação final.
  const grade =
    cor === 'documentario'
      ? GRADE_DOCUMENTARIO + ','
      : cor === 'quente'
        ? GRADE_QUENTE + ','
        : cor === 'realce'
          ? GRADE_REALCE + ','
          : cor === 'cinema'
          ? GRADE_CINEMA + ','
          : cor === 'cinema-forte'
          ? GRADE_CINEMA_FORTE + ','
          : cor === 'documental'
          ? GRADE_DOCUMENTAL + ','
          : cor === 'quente-sutil'
          ? GRADE_QUENTE_SUTIL + ','
          : '';
  await ffmpeg([
    '-i', inter,
    '-filter_complex', `[0:v]${estab}${grade}${reenquadrar(modo)},setsar=1,format=yuv420p[v]`,
    '-map', '[v]', '-map', '0:a:0?',
    '-af', `afade=t=in:d=0.25,afade=t=out:st=${Math.max(0, trecho.duracao - 0.35)}:d=0.35,loudnorm=I=-23:TP=-2`,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-maxrate', '24M', '-bufsize', '48M', '-g', '30',
    '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-movflags', '+faststart', destino,
  ]);
  rmSync(inter, {force: true});
};

export const preparar = async (slug, {duracao} = {}) => {
  const dirProjeto = caminhoProjeto(slug);
  const projeto = lerJSON(path.join(dirProjeto, 'projeto.json'));
  const analise = lerJSON(path.join(dirProjeto, 'analise.json'));
  const narr = existsSync(path.join(dirProjeto, 'narracao.json'))
    ? lerJSON(path.join(dirProjeto, 'narracao.json'))
    : null;

  // Duração-alvo: cobre a narração (+ respiro) somando a sobreposição das transições.
  const transicao = 0.5;
  const necessario =
    Number(duracao ?? projeto.duracaoAlvo ?? 0) ||
    (narr?.duracao > 0 ? narr.duracao + (projeto.narracaoInicio ?? 0.8) + 1.8 : 20);
  const trechos = escolherTrechos(analise, necessario + 3 * transicao, projeto.selecao ?? {});
  // Recalcula com o nº real de transições.
  const alvoFinal = necessario + trechos.length * transicao;
  let trechosFinais = escolherTrechos(analise, alvoFinal, projeto.selecao ?? {});
  // Material curto (soma ≤ alvo, ou "selecao.inteiro": true): usa cada vídeo inteiro,
  // sem picotar — preserva a ação contínua do animal.
  const totalFontes = analise.fontes.reduce((s, f) => s + f.duracao, 0);
  if (projeto.selecao?.inteiro === true || (projeto.selecao?.inteiro !== false && totalFontes <= alvoFinal + 2)) {
    trechosFinais = analise.fontes.map((f) => {
      const notas = analise.candidatos.filter((c) => c.arquivo === f.arquivo).map((c) => c.nota);
      return {
        arquivo: f.arquivo,
        inicio: 0,
        fim: +(f.duracao - 0.05).toFixed(2),
        duracao: +(f.duracao - 0.05).toFixed(2),
        nota: notas.length ? Math.max(...notas) : null,
      };
    });
    log(`material curto (${totalFontes.toFixed(1)}s): usando ${trechosFinais.length} vídeo(s) inteiro(s)`);
  }

  // Seleção manual (projeto.json → "cenas": [{arquivo, inicio, fim}]) tem prioridade, na ordem dada.
  if (Array.isArray(projeto.cenas) && projeto.cenas.length) {
    trechosFinais = projeto.cenas.map((c) => ({
      arquivo: c.arquivo,
      inicio: c.inicio,
      fim: c.fim,
      duracao: +(c.fim - c.inicio).toFixed(2),
      nota: null,
      cor: c.cor,
    }));
    log(`seleção manual: ${trechosFinais.length} cena(s)`);
  }

  const dirSaida = ensureDir(path.join(PUBLIC, 'work', slug));
  const tmp = ensureDir(path.join(RAIZ, '.cache', slug));
  const info = Object.fromEntries(analise.fontes.map((f) => [f.arquivo, f]));
  const clipes = [];
  for (const [i, t] of trechosFinais.entries()) {
    const nome = `clipe-${String(i + 1).padStart(2, '0')}.mp4`;
    log(`cortando ${t.arquivo} ${t.inicio}s→${t.fim}s (nota ${t.nota}) → ${nome}`);
    await prepararTrecho({
      origem: path.join(RAIZ, 'input', slug, t.arquivo),
      trecho: t,
      destino: path.join(dirSaida, nome),
      modo: resolverEnquadramento(projeto.enquadramento, info[t.arquivo]),
      estabilizar: projeto.estabilizar !== false,
      // Padrão Fauna de Blumenau: tom de documentário. Animais → "quente-sutil"; cenas com pessoas
      // marcadas com "cor": "quente" na cena. "cor": "natural" no projeto/cena desliga.
      cor: t.cor ?? projeto.cor ?? 'documental',
      hdr: info[t.arquivo]?.hdr,
      tmp,
    });
    // Anonimização: se existir projetos/<projeto>/placas-clipe-NN.json, borra as placas desse clipe.
    const cfgPlacas = path.join(dirProjeto, `placas-${nome.replace('.mp4', '')}.json`);
    if (existsSync(cfgPlacas)) {
      const destino = path.join(dirSaida, nome);
      const original = destino.replace('.mp4', '-original.mp4');
      renameSync(destino, original);
      await run('python3', [path.join(RAIZ, 'scripts', 'borrar-placas.py'), original, cfgPlacas, destino]);
      log(`  placas borradas em ${nome}`);
    }
    clipes.push({
      arquivo: `work/${slug}/${nome}`,
      duracao: t.duracao,
      zoom: i % 2 === 0 ? 'entrar' : 'sair',
      enquadramento: resolverEnquadramento(projeto.enquadramento, info[t.arquivo]),
      origem: {arquivo: t.arquivo, inicio: t.inicio, fim: t.fim, nota: t.nota},
    });
  }
  const total = clipes.reduce((s, c) => s + c.duracao, 0);
  if (total < alvoFinal - 0.5) {
    log(`atenção: material insuficiente (${total.toFixed(1)}s de ${alvoFinal.toFixed(1)}s). Velocidade real mantida; o vídeo fica mais curto.`);
  }
  writeFileSync(path.join(dirProjeto, 'clipes.json'), JSON.stringify({alvo: alvoFinal, total, clipes}, null, 2));
  log(`${clipes.length} clipes (${total.toFixed(1)}s) → public/work/${slug}/`);
  return clipes;
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = argumentos();
  preparar(a._[0] ?? 'demo', {duracao: a.duracao}).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
