"""voice/lines.json の台本から VOICEVOX で音声を作る。使い方: node voice/lines.js && python3 voice/make.py [分担 総数]"""
import json,hashlib,os,sys,wave,io,array,math
from voicevox_core.blocking import Onnxruntime,OpenJtalk,Synthesizer,VoiceModelFile
V=os.environ.get('VV','/home/claude/vv'); H=os.path.dirname(os.path.abspath(__file__)); a,n=(int(x) for x in (sys.argv[1:3] or ['0','1']))
J=json.load(open(H+'/lines.json')); C=J['cast']
o=Onnxruntime.load_once(filename=V+'/voicevox_onnxruntime-linux-x64-1.17.3/lib/libvoicevox_onnxruntime.so.1.17.3')
s=Synthesizer(o,OpenJtalk(V+'/open_jtalk_dic_utf_8-1.11'),cpu_num_threads=1)
for f in ('0','9','10','11','13'):
    with VoiceModelFile.open(f'{V}/{f}.vvm') as m: s.load_voice_model(m)
kana=open(f'{H}/raw/kana{a}.txt','a')
for i,l in enumerate(J['lines']):
    if i%n!=a: continue
    c=C[l['who']]; key=hashlib.md5(json.dumps([l['speech'],c['vv'],c['sp'],c['pi'],c['in']]).encode()).hexdigest()[:16]; p=f'{H}/raw/{key}.wav'
    if os.path.exists(p): continue
    q=s.create_audio_query(l['speech'],c['vv']); q.speed_scale=c['sp']; q.pitch_scale=c['pi']; q.intonation_scale=c['in']; q.pre_phoneme_length=.04; q.post_phoneme_length=.08; q.pause_length_scale=.75
    kana.write(f"{l['who']}\t{l['speech']}\t{q.kana}\n"); open(p+'.t','wb').write(s.synthesis(q,c['vv'])); os.rename(p+'.t',p)
