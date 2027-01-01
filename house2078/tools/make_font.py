"""アプリで使う文字だけのフォントを作る。使い方: python3 make_font.py <@fontsource/m-plus-rounded-1c/files のフォルダ>"""
import sys,glob,os,tempfile
H=os.path.dirname(os.path.abspath(__file__))+'/../'
s=set(''.join(open(f,encoding='utf8').read() for f in glob.glob(H+'src/*.js')+[H+'index.html'])); s|={chr(c) for c in [*range(32,127),*range(0x3041,0x30ff),*range(0xff01,0xff5f)]}|set('一二三四五六七八九十百千万億兆年月日火水木金土大小中上下左右家父母人子犬猫山川空海花草森林星雨雪石竹虫貝車学校先生名前本字文算数国語音楽絵工作力手足目耳口青赤白黒男女天気早夕町村田糸王玉円正立入出休見試着室風呂湯泡階段階外鈴展望非常温洗面台洗濯機歯磨乾燥脱完了剤香最高元気息集朝夜勝負')
s={c for c in s if ord(c)<0x1f000 and ord(c)>31}
from fontTools import merge,subset
from fontTools.ttLib import TTFont
T=[]
seen=set()
tmp=tempfile.gettempdir()
for n in ('japanese','latin','greek','extra'):
    f=TTFont(f'{sys.argv[1]}/m-plus-rounded-1c-{n}-800-normal.woff2'); c={ord(x) for x in s}&set(f.getBestCmap())-seen; seen|=c
    o=subset.Options(); o.layout_features=[]; o.drop_tables+=['GSUB','GPOS','GDEF','vhea','vmtx','BASE']; o.notdef_outline=True; o.hinting=False; q=subset.Subsetter(o); q.populate(unicodes=c); q.subset(f); f.flavor=None; p=os.path.join(tmp,f'_f_{n}.ttf'); f.save(p); T.append(p)
m=merge.Merger().merge(T); m.flavor='woff2'; m.save(H+'font.woff2'); print(len(s),'missing',''.join(sorted(x for x in s if ord(x) not in seen)),os.path.getsize(H+'font.woff2'))
