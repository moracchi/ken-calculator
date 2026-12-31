"""作った音声を、料理・お客さんごとのmp3にまとめる。voice/map.json に位置を書き出す"""
import json,hashlib,os,wave,array,math,subprocess,collections,shutil
H=os.path.dirname(os.path.abspath(__file__)); D=H+'/../dist/voice'; J=json.load(open(H+'/lines.json')); C=J['cast']; R=24000
shutil.rmtree(D,ignore_errors=True); os.makedirs(D); P=collections.defaultdict(list)
for l in J['lines']: P[l['pack']].append(l)
M={}
for pk,ls in P.items():
    buf=array.array('h',[0]*int(R*.05))
    for l in ls:
        c=C[l['who']]; k=hashlib.md5(json.dumps([l['speech'],c['vv'],c['sp'],c['pi'],c['in']]).encode()).hexdigest()[:16]
        w=wave.open(f'{H}/raw/{k}.wav'); assert w.getframerate()==R and w.getnchannels()==1; x=array.array('h',w.readframes(w.getnframes()))
        v=[s*s for s in x if abs(s)>400]; r=math.sqrt(sum(v)/max(1,len(v))) or 1; g=min(4200/r,6.0)
        y=array.array('h',(int(30000*math.tanh(s*g/30000)) for s in x)); M[l['who']+'|'+l['text']]=[pk,round(len(buf)/R,3),round(len(y)/R,3)]
        buf.extend(y); buf.extend([0]*int(R*.2))
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(R),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','40k',f'{D}/{pk}.mp3'],input=buf.tobytes(),check=True)
json.dump(M,open(H+'/map.json','w'),ensure_ascii=False,separators=(',',':')); print(len(M),'本',len(P),'ファイル',sum(os.path.getsize(D+'/'+f) for f in os.listdir(D))//1024,'KB')
