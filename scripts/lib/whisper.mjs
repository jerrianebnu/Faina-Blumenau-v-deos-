/**
 * Transcrição local com Whisper (whisper.cpp, CPU) via @remotion/install-whisper-cpp.
 * Na primeira execução compila o whisper.cpp (GitHub) e baixa o modelo (Hugging Face)
 * para .whisper/ — depois funciona offline.
 */
import {existsSync, renameSync} from 'node:fs';
import path from 'node:path';
import {downloadWhisperModel, installWhisperCpp, toCaptions, transcribe} from '@remotion/install-whisper-cpp';
import {getModelPath} from '@remotion/install-whisper-cpp/dist/download-whisper-model.js';
import {ffmpeg, log, RAIZ, run} from './util.mjs';

export const WHISPER_VERSAO = process.env.WHISPER_VERSAO ?? '1.7.6';
export const WHISPER_DIR = path.join(RAIZ, '.whisper');

export const prepararWhisper = async (modelo = 'small') => {
  log(`whisper.cpp ${WHISPER_VERSAO} + modelo "${modelo}" em .whisper/ (instala na 1ª vez)`);
  await installWhisperCpp({version: WHISPER_VERSAO, to: WHISPER_DIR, printOutput: false});
  const destino = getModelPath(WHISPER_DIR, modelo);
  if (!existsSync(destino)) {
    // curl usa o proxy do ambiente (o fetch do Node, não necessariamente).
    try {
      await run('curl', ['-fL', '--retry', '3', '-sS', '-o', destino + '.part',
        `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-${modelo}.bin`]);
      renameSync(destino + '.part', destino);
    } catch {
      await downloadWhisperModel({model: modelo, folder: WHISPER_DIR, printOutput: false});
    }
  }
};

/**
 * Transcreve um arquivo de áudio/vídeo e devolve legendas no formato Caption
 * do Remotion (tempo por palavra).
 */
export const transcrever = async (arquivo, {modelo = 'small', idioma = 'pt', tmpDir} = {}) => {
  await prepararWhisper(modelo);
  const wav = path.resolve(tmpDir ?? path.dirname(arquivo), 'whisper-16k.wav');
  await ffmpeg(['-i', arquivo, '-vn', '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav]);
  if (!existsSync(wav)) throw new Error('falha ao converter áudio para 16 kHz');
  const saida = await transcribe({
    inputPath: wav,
    whisperPath: WHISPER_DIR,
    whisperCppVersion: WHISPER_VERSAO,
    model: modelo,
    modelFolder: WHISPER_DIR,
    tokenLevelTimestamps: true,
    language: idioma,
    printOutput: false,
  });
  const {captions} = toCaptions({whisperCppOutput: saida});
  // Junta pedaços de palavra (tokens sem espaço inicial) à palavra anterior.
  const palavras = [];
  for (const c of captions) {
    if (!c.text.trim()) continue;
    const anterior = palavras.at(-1);
    if (anterior && !/^\s/.test(c.text) && !/^[\s]*$/.test(c.text)) {
      anterior.text += c.text;
      anterior.endMs = c.endMs;
      anterior.confidence = Math.min(anterior.confidence ?? 1, c.confidence ?? 1);
    } else {
      palavras.push({...c, text: palavras.length ? ' ' + c.text.trimStart() : c.text.trimStart()});
    }
  }
  for (const w of palavras) w.timestampMs = Math.round((w.startMs + w.endMs) / 2);
  return palavras;
};
