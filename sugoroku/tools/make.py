# -*- coding: utf-8 -*-
"""
台本 lines.py から VOICEVOX で音声 WAV を生成するツール。

使い方:
  1) ローカルの VOICEVOX エンジン (HTTP API) を使う場合（Windows/Mac/Linux 共通）:
     python make.py <出力先フォルダ> [id...]
     ※ 環境変数 VV_URL で接続先を指定可能（既定: http://127.0.0.1:50021）
  2) voicevox_core を使う場合:
     VV=<voicevox_core置き場所> python make.py <出力先フォルダ> [id...]
"""

import hashlib
import io
import json
import os
import sys
import urllib.parse
import urllib.request
import wave
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from lines import L


def normalize_wav(raw_bytes, style_id):
    """声ごとの音量をそろえて 24kHz モノラル PCM に正規化する。"""
    with wave.open(io.BytesIO(raw_bytes), 'rb') as w:
        sr = w.getframerate()
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    act = a[np.abs(a) > 0.02]
    rms = float(np.sqrt((act ** 2).mean())) if len(act) else 0.1
    target = 0.13 if style_id == 22 else 0.165
    a = np.tanh(a * (target / rms) / 0.95) * 0.95
    return (a * 32767.0).astype(np.int16).tobytes(), sr


def save_wav(path, pcm_bytes, sr=24000):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm_bytes)


def synth_http(base_url, v, st, sp, read):
    """VOICEVOX HTTP API で 1 セリフ合成する。"""
    q_url = f'{base_url}/audio_query?text={urllib.parse.quote(read)}&speaker={st}'
    req = urllib.request.Request(q_url, method='POST')
    with urllib.request.urlopen(req, timeout=60) as res:
        query = json.loads(res.read().decode('utf-8'))
    query['speedScale'] = sp
    query['prePhonemeLength'] = 0.02
    query['postPhonemeLength'] = 0.05
    query['intonationScale'] = 1.15 if v == 'z' else 1.1
    query['pauseLengthScale'] = 0.7
    s_url = f'{base_url}/synthesis?speaker={st}'
    s_req = urllib.request.Request(
        s_url,
        data=json.dumps(query).encode('utf-8'),
        headers={'Content-Type': 'application/json'},
        method='POST',
    )
    with urllib.request.urlopen(s_req, timeout=60) as res:
        wav_bytes = res.read()
    return wav_bytes, query.get('kana', '')


def main():
    if len(sys.argv) < 2:
        print('Usage: python make.py <out_dir> [id...]')
        sys.exit(1)
    out_dir = sys.argv[1]
    only = set(sys.argv[2:])
    os.makedirs(out_dir, exist_ok=True)

    meta_path = os.path.join(out_dir, 'meta.json')
    meta = json.load(open(meta_path, encoding='utf-8')) if os.path.exists(meta_path) else {}

    base_url = os.environ.get('VV_URL', 'http://127.0.0.1:50021').rstrip('/')
    items = [(k, L[k]) for k in sorted(L.keys()) if not only or k in only]

    # キャッシュヒットを除外して必要な分だけ合成
    todo = []
    for k, (v, st, sp, disp, read) in items:
        sig = hashlib.md5(f'{v}|{st}|{sp}|{read}'.encode('utf-8')).hexdigest()
        wav_path = os.path.join(out_dir, k.replace('#', '_') + '.wav')
        if meta.get(k, {}).get('sig') == sig and os.path.exists(wav_path):
            continue
        todo.append((k, v, st, sp, read, sig, wav_path))

    print(f'total={len(items)}, synth={len(todo)}, cached={len(items) - len(todo)}')
    if not todo:
        return

    done = 0

    def job(item):
        k, v, st, sp, read, sig, wav_path = item
        raw, kana = synth_http(base_url, v, st, sp, read)
        pcm, sr = normalize_wav(raw, st)
        save_wav(wav_path, pcm, sr)
        return k, sig, read, kana

    # HTTP API 並列呼び出し（エンジン負荷を抑えつつ高速化）
    workers = int(os.environ.get('VV_WORKERS', '2'))
    with ThreadPoolExecutor(max_workers=workers) as ex:
        for k, sig, read, kana in ex.map(job, todo):
            meta[k] = {'sig': sig, 'read': read, 'kana': kana}
            done += 1
            if done % 25 == 0 or done == len(todo):
                print(f'  [{done}/{len(todo)}] {k}')

    with open(meta_path, 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=0)
    print('done!')


if __name__ == '__main__':
    main()
