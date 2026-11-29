import {Config} from '@remotion/cli/config';
import {existsSync} from 'node:fs';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
// Exportação padrão: MP4 H.264 + AAC, vertical 1080x1920 (definido na composição).
Config.setCodec('h264');
Config.setCrf(18);
Config.setPixelFormat('yuv420p');
Config.setAudioCodec('aac');
Config.setEntryPoint('src/index.ts');

// Neste ambiente de nuvem o download do Chrome do Remotion é bloqueado;
// usamos o Chromium headless já instalado. Em outra máquina, o Remotion baixa o seu.
const navegador = process.env.REMOTION_BROWSER ?? '/opt/pw-browsers/chromium_headless_shell';
if (existsSync(navegador)) {
  Config.setBrowserExecutable(navegador);
}
