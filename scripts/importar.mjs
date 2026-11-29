#!/usr/bin/env node
/**
 * Importa vídeos originais por link para input/<projeto>/.
 * Aceita links de compartilhamento do Google Drive (arquivo com "Qualquer pessoa com o link")
 * e links diretos (https://…/arquivo.mov).
 *
 * Uso: node scripts/importar.mjs <projeto> <link> [link…]
 * Ex.: npm run importar -- tucano "https://drive.google.com/file/d/1AbC…/view?usp=sharing"
 */
import {readdirSync, rmSync, statSync} from 'node:fs';
import path from 'node:path';
import {argumentos, ensureDir, log, probe, RAIZ, run} from './lib/util.mjs';

/** Converte link de compartilhamento do Drive em link de download direto. */
export const linkDireto = (url) => {
  const id =
    url.match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1] ??
    url.match(/drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([\w-]+)/)?.[1];
  if (id) return `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
  if (/drive\.google\.com\/drive\/folders\//.test(url)) {
    throw new Error('Links de PASTA do Drive não são suportados: compartilhe cada arquivo (ou envie um .zip).');
  }
  return url;
};

export const importar = async (slug, links) => {
  const baixados = [];
  const destino = ensureDir(path.join(RAIZ, 'input', slug));
  for (const link of links) {
    const url = linkDireto(link);
    const antes = new Set(readdirSync(destino));
    log(`baixando ${link}`);
    // curl respeita o proxy do ambiente; -J usa o nome original do arquivo.
    const {stdout} = await run('curl', [
      '-fL', '--retry', '3', '-sS', '-J', '-O', '--no-clobber', '--remove-on-error',
      '--output-dir', destino, '-w', '%{content_type}\\n%{filename_effective}', url,
    ]).catch((e) => {
      const codigo = e.message.match(/error: (\d{3})/)?.[1];
      throw new Error(
        `Não foi possível baixar ${link}` +
          (codigo === '404' || codigo === '403'
            ? ` (HTTP ${codigo}). Confira o link e se o arquivo está como "Qualquer pessoa com o link".`
            : `\n${e.message.split('\n').slice(-2).join(' ')}`),
      );
    });
    const [tipo, salvo] = stdout.trim().split('\n');
    if (/text\/html/i.test(tipo ?? '')) {
      if (salvo) rmSync(salvo, {force: true});
      throw new Error(
        `O link devolveu uma página, não um arquivo: ${link}\n` +
          'No Drive: Compartilhar → Acesso geral → "Qualquer pessoa com o link" (Leitor).',
      );
    }
    const novos = readdirSync(destino).filter((f) => !antes.has(f));
    for (const f of novos) {
      const arq = path.join(destino, f);
      const mb = (statSync(arq).size / 1e6).toFixed(1);
      baixados.push(f);
      try {
        const i = await probe(arq);
        log(`  ✔ ${f} — ${mb} MB, ${i.largura}×${i.altura}, ${i.duracao.toFixed(1)}s${i.hdr ? ', HDR' : ''}`);
      } catch {
        log(`  ⚠ ${f} (${mb} MB) não parece ser um vídeo/áudio — o link é público ("Qualquer pessoa com o link")?`);
      }
    }
    if (!novos.length) log('  (arquivo já existia em input/ — mantido)');
  }
  return baixados;
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = argumentos();
  const [slug, ...links] = a._;
  if (!slug || !links.length) {
    console.error('Uso: node scripts/importar.mjs <projeto> <link> [link…]');
    process.exit(1);
  }
  importar(slug, links).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
