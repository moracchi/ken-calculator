import subprocess,json,wave
from lines import L
out=b'';M={}
for k,(st,sp,disp,read) in L.items():
    w=wave.open(f'wav/{k}.wav'); d=w.getnframes()/24000
    b=subprocess.run(['ffmpeg','-v','error','-i',f'wav/{k}.wav','-c:a','libmp3lame','-b:a','56k','-ar','24000','-write_xing','0','-id3v2_version','0','-f','mp3','-'],capture_output=True,check=True).stdout
    M[k]=[len(out),len(b),round(d,2),st,disp]; out+=b
open('../voice.mp3','wb').write(out)
open('../voice.js','w').write('/* 声の一覧（voice.mp3 の中の 位置・長さ・秒数・声色・画面の文字）。voice/pack.py が作る */\nconst VOICE = {\n'+',\n'.join(f'  {json.dumps(k)}: {json.dumps(v,ensure_ascii=False)}' for k,v in M.items())+'\n};\n')
print(len(out)/1e6,'MB',len(M),'clips', round(sum(v[2] for v in M.values())),'s')
