"""VOICEVOX で ずんだもんの声(voice.mp3 / src/voice-data.js)を作る。使い方: python3 make_voice.py <エンジン・辞書・vvm を置いたフォルダ>"""
import sys,glob,io,json,wave,subprocess,os
import numpy as np
from voicevox_core.blocking import Onnxruntime,OpenJtalk,Synthesizer,VoiceModelFile
from voice_lines import L
V=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__))+'/../'
s=Synthesizer(Onnxruntime.load_once(filename=glob.glob(V+'/**/libvoicevox_onnxruntime.so*',recursive=True)[0]),OpenJtalk(glob.glob(V+'/open_jtalk_dic*1.11')[0]))
for f in ('0','5','15'):
    with VoiceModelFile.open(f'{V}/{f}.vvm') as m: s.load_voice_model(m)
out=b'';M={}
for k,(t,st,sp) in L.items():
    q=s.create_audio_query(t,st); q.speed_scale=sp; q.intonation_scale=1.2 if st in(3,1) else 1.05; q.pre_phoneme_length=.04; q.post_phoneme_length=.08
    w=wave.open(io.BytesIO(s.synthesis(q,st))); a=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768
    act=a[np.abs(a)>.02]; g=(.12 if st in(22,38) else .17)/np.sqrt((act**2).mean()); a=np.tanh(a*g/.95)*.95
    b=subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','56k','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=(a*32767).astype(np.int16).tobytes(),capture_output=True,check=True).stdout
    M[k]=[len(out),len(b),round(len(a)/24000,2)]; out+=b; print(k,round(len(a)/24000,2),q.kana)
open(H+'voice.mp3','wb').write(out); open(H+'src/voice-data.js','w').write('// make_voice.py が作る。[位置, 長さ, 秒]\nexport default '+json.dumps(M)+';\n'); print(len(out),sum(m[2] for m in M.values()))
