#!/usr/bin/env python3
"""
Borra placas de veículos (ou outro detalhe a anonimizar) num clipe já preparado.

Para cada placa informamos um quadro de referência (segundo + caixa x,y,w,h em pixels do clipe
1080x1920) e a janela de tempo em que ela aparece. O rastreador CSRT do OpenCV segue a placa
para frente e para trás dentro da janela; o borrão é aplicado só nessa área (com margem).
Nada além da placa é alterado.

Uso: python3 scripts/borrar-placas.py clipe.mp4 placas.json [saida.mp4]
placas.json: [{"t": 0.0, "caixa": [860,1280,220,70], "de": 0.0, "ate": 1.7}, ...]
  ou, quando a câmera se move rápido demais para o rastreador, pontos medidos à mão:
  {"pontos": [[t, x, y, w, h], ...]} — interpolação linear entre os pontos.
"""
import json
import subprocess
import sys

import cv2


def rastrear(frames, i0, caixa):
    """Rastreia a caixa a partir do índice i0, para frente e para trás. Retorna {indice: caixa}."""
    caixas = {i0: tuple(caixa)}
    for passo in (1, -1):
        trk = cv2.TrackerCSRT_create()
        trk.init(frames[i0], tuple(int(v) for v in caixa))
        ultima = tuple(caixa)
        i = i0 + passo
        while 0 <= i < len(frames):
            ok, c = trk.update(frames[i])
            if ok:
                ultima = tuple(int(v) for v in c)
            caixas[i] = ultima
            i += passo
    return caixas


def main():
    entrada, cfg = sys.argv[1], sys.argv[2]
    saida = sys.argv[3] if len(sys.argv) > 3 else entrada.replace('.mp4', '-borrado.mp4')
    placas = json.load(open(cfg))
    cap = cv2.VideoCapture(entrada)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    # 1ª passada: rastreio de cada placa dentro da sua janela (carrega só os quadros da janela).
    borroes = {}  # indice -> lista de caixas
    for p in placas:
        if 'pontos' in p:
            pts = sorted(p['pontos'])
            for k in range(len(pts) - 1):
                (ta, *ca), (tb, *cb) = pts[k], pts[k + 1]
                for i in range(int(ta * fps), int(tb * fps) + 1):
                    u = 0 if tb == ta else min(1, max(0, (i / fps - ta) / (tb - ta)))
                    borroes.setdefault(i, []).append(tuple(int(ca[j] + (cb[j] - ca[j]) * u) for j in range(4)))
            print(f"placa por pontos {pts[0][0]}–{pts[-1][0]}s", flush=True)
            continue
        a = max(0, int(p['de'] * fps))
        b = min(total - 1, int(p['ate'] * fps))
        cap.set(cv2.CAP_PROP_POS_FRAMES, a)
        janela = []
        for _ in range(a, b + 1):
            ok, f = cap.read()
            if not ok:
                break
            janela.append(f)
        i0 = min(len(janela) - 1, max(0, int(p['t'] * fps) - a))
        for i, c in rastrear(janela, i0, p['caixa']).items():
            borroes.setdefault(a + i, []).append(c)
        print(f"placa t={p['t']}s rastreada em {len(janela)} quadros", flush=True)

    # 2ª passada: aplica o borrão e grava (vídeo) + copia o áudio original.
    cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
    tmp = saida + '.video.mp4'
    ff = subprocess.Popen(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(fps),
         '-i', '-', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', tmp],
        stdin=subprocess.PIPE,
    )
    idx = 0
    while True:
        ok, f = cap.read()
        if not ok:
            break
        for (x, y, cw, ch) in borroes.get(idx, []):
            mx, my = int(cw * 0.35) + 6, int(ch * 0.45) + 6  # margem de segurança
            x, y = int(x), int(y)
            x0, y0 = max(0, x - mx), max(0, y - my)
            x1, y1 = min(w, x + cw + mx), min(h, y + ch + my)
            if x1 > x0 and y1 > y0:
                roi = f[y0:y1, x0:x1]
                k = max(31, (min(x1 - x0, y1 - y0) // 2) | 1)
                f[y0:y1, x0:x1] = cv2.GaussianBlur(roi, (k, k), 0)
        ff.stdin.write(f.tobytes())
        idx += 1
    ff.stdin.close()
    ff.wait()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-i', entrada, '-map', '0:v', '-map', '1:a?',
                    '-c', 'copy', '-movflags', '+faststart', saida], check=True)
    subprocess.run(['rm', '-f', tmp])
    print(f'ok → {saida} ({idx} quadros)')


if __name__ == '__main__':
    main()
