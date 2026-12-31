import re,json,io,wave,subprocess,sys,os
import numpy as np
from voicevox_core.blocking import Onnxruntime,OpenJtalk,Synthesizer,VoiceModelFile
from lines import L
V='/home/claude/vv/'
o=Onnxruntime.load_once(filename=V+'voicevox_onnxruntime-linux-x64-1.17.3/lib/libvoicevox_onnxruntime.so.1.17.3')
s=Synthesizer(o,OpenJtalk(V+'open_jtalk_dic_utf_8-1.11'))
for f in ('0','5','15'):
    with VoiceModelFile.open(V+f+'.vvm') as m: s.load_voice_model(m)
ST=dict(N=3,W=22,H=38,A=1,C=76)
VOL=dict(N=1,W=1.5,H=1.6,A=1,C=1)
only=set(sys.argv[1:]); os.makedirs('wav',exist_ok=True); kana={}
for k,(st,sp,disp,read) in L.items():
    if only and k not in only: continue
    parts=re.split(r'\{(\d+)\}',read); out=[]; kn=[]
    for i,p in enumerate(parts):
        if i%2: out.append(np.zeros(int(24000*int(p)/1000),dtype=np.float32)); continue
        q=s.create_audio_query_from_kana(p[1:],ST[st]) if p[0]=='@' else s.create_audio_query(p,ST[st]); q.speed_scale=sp; q.volume_scale=1.0
        q.pre_phoneme_length=.03; q.post_phoneme_length=.06
        q.intonation_scale=1.15 if st=='N' else 1.0
        kn.append(q.kana)
        w=wave.open(io.BytesIO(s.synthesis(q,ST[st])))
        a=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
        out.append(a)
    a=np.concatenate(out)
    act=a[np.abs(a)>.02]; rms=np.sqrt((act**2).mean()) if len(act) else .1
    g={'N':.17,'A':.15,'C':.16,'W':.13,'H':.125}[st]/rms      # 声ごとの音量をそろえる(ささやきは少し小さく)
    a=np.tanh(a*g*1.0/.95)*.95
    w=wave.open(f'wav/{k}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000)
    w.writeframes((a*32767).astype(np.int16).tobytes()); w.close(); kana[k]=' | '.join(kn)
json.dump(kana,open('kana.json','w'),ensure_ascii=False,indent=0)
