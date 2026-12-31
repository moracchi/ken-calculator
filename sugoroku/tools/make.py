"""台本 lines.py から VOICEVOX で 声を作る。 使い方: VV=<voicevoxの置き場所> python3 make.py <出力先> [id...]"""
import re,json,io,wave,sys,os
import numpy as np
from voicevox_core.blocking import Onnxruntime,OpenJtalk,Synthesizer,VoiceModelFile
from lines import L
V=os.environ['VV'].rstrip('/')+'/'; OUT=sys.argv[1]; only=set(sys.argv[2:]); os.makedirs(OUT,exist_ok=True)
VVM={**{k:0 for k in (0,1,2,3,7,8,10)},14:1,16:2,9:3,11:4,22:5,12:9,32:9,34:9,39:10,41:10,53:12,54:13,58:13,60:13,67:14,73:14,75:15,76:15,13:15,83:15}
o=Onnxruntime.load_once(filename=V+'voicevox_onnxruntime-linux-x64-1.17.3/lib/libvoicevox_onnxruntime.so.1.17.3')
s=Synthesizer(o,OpenJtalk(V+'open_jtalk_dic_utf_8-1.11')); loaded=set()
KF=OUT+'/kana.json'; kana=json.load(open(KF)) if os.path.exists(KF) else {}
for k,(v,st,sp,disp,read) in sorted(L.items(),key=lambda x:VVM[x[1][1]]):
    if only and k not in only: continue
    if VVM[st] not in loaded:
        with VoiceModelFile.open(f'{V}{VVM[st]}.vvm') as m: s.load_voice_model(m)
        loaded.add(VVM[st])
    q=s.create_audio_query_from_kana(read[1:],st) if read[0]=='@' else s.create_audio_query(read,st)
    q.speed_scale=sp; q.pre_phoneme_length=.02; q.post_phoneme_length=.05; q.intonation_scale=1.15 if v=='z' else 1.1; q.pause_length_scale=.7
    kana[k]=[read,q.kana]
    w=wave.open(io.BytesIO(s.synthesis(q,st))); a=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
    act=a[np.abs(a)>.02]; rms=np.sqrt((act**2).mean()) if len(act) else .1
    a=np.tanh(a*(.13 if st==22 else .165)/rms/.95)*.95      # 声ごとの 音量を そろえる
    f=k.replace('#','_')
    w=wave.open(f'{OUT}/{f}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes((a*32767).astype(np.int16).tobytes()); w.close()
json.dump(kana,open(KF,'w'),ensure_ascii=False,indent=0)
