#!/bin/sh
# src/ をつないで index.html を1つ作る
cd "$(dirname "$0")/.." && python3 - <<'E'
import glob
import os
js='\n'.join(open(f,encoding='utf8').read() for f in sorted(glob.glob('src/0*.js')))
if os.path.exists('tools/map.json'): js=js.replace('/*__VOICE__*/{}',open('tools/map.json',encoding='utf8').read())
h=open('src/shell.html',encoding='utf8').read().replace('/*__JS__*/',js)
open('index.html','w',encoding='utf8').write(h); print(len(h.encode()),'bytes')
E
