# -*- coding: utf-8 -*-
"""
wav を声ごとの mp3 にまとめて ../voice/<声>.mp3 と ../voice.js を作る。
使い方: python pack.py <wavフォルダ>
"""

import hashlib
import json
import os
import subprocess
import sys
import wave
from concurrent.futures import ThreadPoolExecutor

from lines import CAST, L


def main():
    if len(sys.argv) < 2:
        print('Usage: python pack.py <wav_dir>')
        sys.exit(1)
    wav_dir = sys.argv[1]
    base_dir = os.path.dirname(os.path.abspath(__file__)) + '/../'
    voice_dir = os.path.join(base_dir, 'voice')
    os.makedirs(voice_dir, exist_ok=True)

    # 使わなくなった古い mp3 を掃除
    for fn in os.listdir(voice_dir):
        if fn.endswith('.mp3') and fn[:-4] not in CAST:
            os.remove(os.path.join(voice_dir, fn))

    def enc(k):
        f = os.path.join(wav_dir, k.replace('#', '_') + '.wav')
        with wave.open(f, 'rb') as w:
            dur = w.getnframes() / float(w.getframerate())
        b = subprocess.run(
            [
                'ffmpeg', '-v', 'error', '-i', f,
                '-c:a', 'libmp3lame', '-b:a', '40k',
                '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0',
                '-f', 'mp3', '-',
            ],
            capture_output=True,
            check=True,
        ).stdout
        return k, b, round(dur, 2)

    out = {v: b'' for v in CAST}
    meta = {}
    with ThreadPoolExecutor(max_workers=4) as ex:
        for k, b, dur in ex.map(enc, L.keys()):
            v = L[k][0]
            disp = L[k][3]
            meta[k] = [len(out[v]), len(b), dur] + ([disp] if disp else [])
            out[v] += b

    for v, b in out.items():
        with open(os.path.join(voice_dir, f'{v}.mp3'), 'wb') as f:
            f.write(b)

    ver = hashlib.md5(b''.join(out.values())).hexdigest()[:8]
    credit = ' / '.join('VOICEVOX:' + n for n in CAST.values())
    js_lines = [
        '/* 声の一覧（voice/<声>.mp3 の中の 位置・長さ・秒数・画面の文字）。tools/pack.py が自動生成 */',
        f'window.VOICE_V={json.dumps(ver)};',
        f'window.VOICE_CREDIT={json.dumps(credit, ensure_ascii=False)};',
        'window.VOICE={',
        ',\n'.join(
            f'{json.dumps(k)}:{json.dumps(v, ensure_ascii=False, separators=(",", ":"))}'
            for k, v in meta.items()
        ),
        '};',
        '',
    ]
    with open(os.path.join(base_dir, 'voice.js'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(js_lines))

    sizes = {v: round(len(b) / 1e3) for v, b in out.items()}
    total_mb = round(sum(len(b) for b in out.values()) / 1e6, 2)
    total_sec = round(sum(m[2] for m in meta.values()))
    print(sizes, f'{total_mb} MB', f'{len(meta)} lines', f'{total_sec}s')


if __name__ == '__main__':
    main()
