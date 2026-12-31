"""wav を 声ごとの mp3 に まとめて ../voice/<声>.mp3 と ../voice.js を 作る。 使い方: python3 pack.py <wavの場所>"""
import hashlib,subprocess,json,wave,sys,os
from concurrent.futures import ThreadPoolExecutor
from lines import L,CAST
W=sys.argv[1]; D=os.path.dirname(os.path.abspath(__file__))+'/../'; os.makedirs(D+'voice',exist_ok=True)
def enc(k):
    f=f'{W}/{k.replace("#","_")}.wav'; w=wave.open(f); d=w.getnframes()/24000
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-c:a','libmp3lame','-b:a','40k','-reservoir','0','-write_xing','0','-id3v2_version','0','-f','mp3','-'],capture_output=True,check=True).stdout
    return k,b,round(d,2)
out={v:b'' for v in CAST}; M={}
for k,b,d in ThreadPoolExecutor(4).map(enc,L):
    v=L[k][0]; M[k]=[len(out[v]),len(b),d]+([L[k][3]] if L[k][3] else []); out[v]+=b
for v,b in out.items(): open(f'{D}voice/{v}.mp3','wb').write(b)
cr=' / '.join('VOICEVOX:'+n for n in CAST.values())
open(D+'voice.js','w').write('/* 声の一覧（voice/<声>.mp3 の中の 位置・長さ・秒数・画面の文字）。tools/pack.py が作る */\nwindow.VOICE_V='+json.dumps(hashlib.md5(b''.join(out.values())).hexdigest()[:8])+';\nwindow.VOICE_CREDIT='+json.dumps(cr,ensure_ascii=False)+';\nwindow.VOICE={\n'+',\n'.join(f'{json.dumps(k)}:{json.dumps(v,ensure_ascii=False,separators=(",",":"))}' for k,v in M.items())+'\n};\n')
print({v:round(len(b)/1e3) for v,b in out.items()}, round(sum(map(len,out.values()))/1e6,2),'MB',len(M),round(sum(m[2] for m in M.values())),'s')
