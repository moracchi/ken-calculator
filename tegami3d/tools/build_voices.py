#!/usr/bin/env python3
"""
てがみがかり 3D 用 VOICEVOX 音声スプライト生成ツール

ローカルの VOICEVOX エンジン (デフォルト: http://127.0.0.1:50021) を使って
ゲーム内の全セリフを事前合成し、音量正規化＋軽量 MP3 スプライト化して
tegami3d/voice/*.mp3 と tegami3d/voice/manifest.js を生成します。

使い方:
  1. VOICEVOX (または vv-engine/run.exe) を起動する
  2. python tools/build_voices.py
"""

import array
import collections
import concurrent.futures
import hashlib
import io
import json
import math
import os
import re
import shutil
import subprocess
import sys
import urllib.parse
import urllib.request
import wave

# VOICEVOX エンジンの接続先（カンマ区切りで複数ポート並列合成に対応）
VV_URLS = [u.strip().rstrip("/") for u in os.environ.get("VV_URLS", os.environ.get("VV_URL", "http://127.0.0.1:50021")).split(",") if u.strip()]
SAMPLE_RATE = 24000

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
GAME_DIR = os.path.dirname(TOOLS_DIR)
HTML_PATH = os.path.join(GAME_DIR, "index.html")
CACHE_DIR = os.path.join(TOOLS_DIR, ".cache")
OUT_DIR = os.path.join(GAME_DIR, "voice")

# 声の配役（メインはずんだもん！）
CAST = {
    "zunda": {"cv": "ずんだもん", "vv": 3, "sp": 1.10, "pi": 0.00, "in": 1.25},
    "zunda_ama": {"cv": "ずんだもん(あまあま)", "vv": 1, "sp": 1.08, "pi": 0.02, "in": 1.30},
    "senpai": {"cv": "白上虎太郎", "vv": 12, "sp": 1.08, "pi": 0.00, "in": 1.20},
    "teacher": {"cv": "四国めたん", "vv": 2, "sp": 1.05, "pi": 0.02, "in": 1.18},
    "teacher_angry": {"cv": "四国めたん(ツンツン)", "vv": 6, "sp": 1.10, "pi": 0.00, "in": 1.30},
    "kid": {"cv": "春日部つむぎ", "vv": 8, "sp": 1.10, "pi": 0.02, "in": 1.22},
    "kocho": {"cv": "ちび式じい", "vv": 42, "sp": 1.05, "pi": 0.00, "in": 1.15},
    "guest": {"cv": "玄野武宏", "vv": 11, "sp": 1.05, "pi": -0.02, "in": 1.15},
}

# VOICEVOX OpenJTalk 向けの読み補正（画面のひらがな → 自然な抑揚になる漢字・かな表記）
YOMI_KUKU = {2: "に", 3: "さん", 4: "よん", 5: "ご", 6: "ろく", 7: "なな", 8: "はち", 9: "きゅう"}
YOMI_TSU = {1: "ひとつ", 2: "ふたつ", 3: "みっつ", 4: "よっつ", 5: "いつつ", 6: "むっつ", 7: "ななつ", 8: "やっつ", 9: "ここのつ"}

YOMI_RULES = [
    # ずんだもん関連の読み・アクセント安定化
    ("ずんだもん", "ずんだもん"),
    ("ずんだもち", "ずんだ餅"),
    ("ずんだシェイク", "ずんだシェイク"),
    ("ずんだアロー", "ずんだアロー"),
    ("ずんだパワー", "ずんだパワー"),
    ("ずんだごう", "ずんだ号"),
    ("ずんだの まと", "ずんだの的"),
    ("ぷりぷり えだまめ", "ぷりぷり枝豆"),
    ("えだまめ", "枝豆"),
    ("100ばい", "ひゃくばい"),
    ("100%", "ひゃくパーセント"),
    ("3こ あつめて", "さんこ集めて"),
    ("3こ", "さんこ"),
    ("ごびに「なのだ」って つける", "語尾に「なのだ」ってつける"),
    ("みどりの さやに はいってる", "緑のさやに入ってる"),
    ("ざいりょうは なーんだ", "材料は、なーんだ"),
    ("みどりの ようせいは だーれだ", "緑の妖精は、だーれだ"),
    ("はっしゃなのだ", "発射なのだ"),
    ("おすそわけ なのだ", "おすそ分けなのだ"),
    ("できたて ずんだ餅", "出来立て、ずんだ餅"),
    ("あつまったのだ", "集まったのだ"),
    ("とどけるのだ", "届けるのだ"),
    ("ほしいのだ", "欲しいのだ"),
    ("たべたいのだ", "食べたいのだ"),
    ("がんばるのだ", "頑張るのだ"),
    ("あげるのだ", "あげるのだ"),
    ("きれいなのだ", "きれいなのだ"),
    ("はつどう", "発動"),
    ("げんき ひゃくばいなのだ", "元気ひゃくばいなのだ"),
    ("のりたいのだ", "乗りたいのだ"),
    ("たんけんするのだ", "探検するのだ"),
    ("はいってるかも なのだ", "入ってるかもなのだ"),
    ("おちてるのだ", "落ちてるのだ"),
    ("つくると", "作ると"),
    # 長いフレーズ・誤区切り防止
    ("2〜3ぽ てまえで", "に、さんぽ手前で、"),
    ("ジャンプか よこに よけよう", "ジャンプか、よこに、よけよう"),
    ("とびこえるか よけよう", "とびこえるか、よけよう"),
    ("おしてる あいだ はやく すすめるよ", "押してるあいだ、早く進めるよ"),
    ("ひくい かべや へやの なかを さがして", "低い壁や、部屋のなかを探して、"),
    ("ひだりがわで あるく", "左側で歩く"),
    ("みぎがわを なぞると まわりが みえるよ", "右側をなぞると、周りが見えるよ"),
    ("まっすぐ すすんで", "まっすぐ進んで"),
    ("つきあたりの ポストを みに いこう", "突き当たりのポストを、見にいこう"),
    ("また みに きてね", "また、見にきてね"),
    ("すずの したで ジャンプ", "鈴の下で、ジャンプ"),
    ("ぜんぶ ならそう", "全部、鳴らそう"),
    ("すずを ならすと", "鈴を鳴らすと、"),
    ("すずのまの おと", "すずのまの音"),
    ("どこに よりみちする", "どこに、寄り道する"),
    ("いっしょに よりみちしよう", "一緒に、寄り道しよう"),
    ("きいろの わで", "きいろの、わで、"),
    ("わの なかで", "わの、なかで、"),
    ("こたえの わへ", "こたえの、わへ"),
    ("はこの まえへ", "箱の前へ"),
    ("かみを ひろって とばそう", "紙を拾って、飛ばそう"),
    ("まえに たつと けせるよ", "前に立つと、消せるよ"),
    ("みちを あけてくれるよ", "道を、あけてくれるよ"),
    ("ころばず おこられず", "転ばず、怒られず、"),
    ("また いっぱいに なったよ", "また、いっぱいになったよ"),
    ("あるくの はやく なったね", "歩くの、早くなったね"),
    ("ほんものの ぼくと おなじだ", "本物のぼくと、同じだ"),
    ("いままでで いちばん", "今までで、一番"),
    ("こんかいの カップで いちい", "今回のカップで、1位"),
    ("つぎは どの きろくに ちょうせん する", "次は、どの記録に挑戦する"),
    ("いちねんで いちばん", "一年で一番、"),
    ("むかしは くろかったんだって", "昔は、黒かったんだって"),
    ("たべられない パン", "食べられないパン"),
    ("せんせいの あいず", "先生の合図"),
    ("ドアの まえまで", "ドアの前まで"),
    ("ドアの まえで「はいる」", "ドアの前で、「はいる」"),
    ("ろうかの まどから にじが", "廊下の窓から、虹が"),
    ("まどの そと", "窓の外"),
    ("ときどき みてみよう", "、ときどき見てみよう"),
    ("が きたよ", "が来たよ"),
    ("が はしってるよ", "が走ってるよ"),
    ("はしる のりものは", "走る乗り物は、"),
    ("おしえてくれるよ", "、教えてくれるよ"),
    ("あいさつ すると", "挨拶すると、"),
    ("みえた こと あるよ", "見えたこと、あるよ"),
    ("においで あててみて", "においで、当ててみて"),
    ("こどもの ころも", "子どものころも"),
    ("ぬれてる ゆかで", "濡れてる床で"),
    ("ぬれてる ゆかが", "濡れてる床が"),
    ("にじの へやを さがそう", "虹の部屋を探そう"),
    ("ひだりに まがれる みちが あるよ", "左に曲がれる道があるよ"),
    ("ドアの まえで", "ドアの前で、"),
    ("ドアの そばに きんの ほしが でたよ", "ドアのそばに、金の星が出たよ"),
    ("きんの ほし", "金の星"),
    ("きんの てがみ", "金の手紙"),
    ("きんいろの てがみ", "きんいろの、手紙"),
    ("にじいろの てがみ", "にじいろの、手紙"),
    ("きんの おうかん", "金の王冠"),
    ("きらきら ダイヤ", "きらきらダイヤ"),
    ("みに でんしゃ", "ミニ電車"),
    ("にじの ほし", "虹の星"),
    ("きれいな おはなが さいたよ", "きれいな、お花が咲いたよ"),
    ("じょうずに ひけたよ", "上手に弾けたよ"),
    ("すずが ぜんぶ なったよ", "鈴が全部、鳴ったよ"),
    ("こくばん ぴかぴか", "黒板ぴかぴか"),
    ("かくれスタンプ、ぜんぶ みつけたよ", "かくれスタンプ、全部見つけたよ"),
    ("きろくを こえたよ", "記録を超えたよ"),
    ("びよーんと とんだ", "びよーんと、飛んだ"),
    ("しゅっぱつ しんこう", "出発進行"),
    ("だいせいこう", "大成功"),
    ("こねこが いるよ", "子猫がいるよ"),
    ("かわいい ねこだね", "かわいい、猫だね"),
    ("かわいい ねこだ", "かわいい、猫だ"),
    ("にこにこ ガチャ", "にこにこガチャ"),
    ("てがみを もったよ", "手紙を持ったよ"),
    ("とどけに いくぞ", "届けに行くぞ"),
    ("いいちょうし", "いい調子"),
    ("おちちゃった", "落ちちゃった"),
    ("ひろえたよ", "拾えたよ"),
    ("からっぽかあ", "空っぽかあ"),
    ("がんばるぞ", "頑張るぞ"),
    ("みつけたよ", "見つけたよ"),
    ("1こめ", "いっこめ"),
    ("2こめ", "にこめ"),
    ("3こめ", "さんこめ"),
    ("えきの とけいの はり", "駅の時計の針"),
    ("はしっても はしっても", "走っても走っても"),
    ("えきを でない", "駅を出ない"),
    ("7が ふたり てを つないだよ", "ななが、ふたり、手をつないだよ"),
    ("7 たす 7 は", "なな、たす、ななは"),
    ("おとうさんが きらいな", "お父さんが嫌いな"),
    ("「くるま」の なかに いる", "「くるま」のなかにいる"),
    ("さかさまに すると", "逆さまにすると、"),
    ("かるく なる", "軽くなる"),
    ("てがみを いれると", "手紙を入れると"),
    ("とどけて くれる あかい ものは", "届けてくれる、赤いものは"),
    ("「いす」が すきな", "「いす」が好きな"),
    ("あめの あとに そらに でる", "雨のあとに、空に出る"),
    ("7いろの はしは", "なないろの橋は、"),
    ("せんろの うえを", "線路のうえを、"),
    ("いっしょに のむ しろい ものは", "一緒にのむ、白いものは"),
    ("うごかなく なってたよ", "動かなくなってたよ"),
    ("こんどは ぼくも うんてんしたいな", "今度は、ぼくも運転したいな"),
    ("もって かえろう", "持って帰ろう"),
    ("もっていこう", "持っていこう"),
    ("ひろいに いこう", "拾いにいこう"),
    ("あるいて ひろうと", "歩いて拾うと"),
    ("そっと ちかづいて", "そっと近づいて、"),
    ("たのんだ せんせいに", "頼んだ先生に、"),
    ("プリントを とって", "プリントを取って"),
    ("「あける」を おして", "「開ける」を押して、"),
    ("ポストを みよう", "ポストを見よう"),
    ("つぎの こにも", "次の子にも"),
    ("つぎの えきは", "次の駅は、"),
    ("えがおが つながった", "笑顔がつながった"),
    ("えがおの バトン", "笑顔のバトン"),
    ("おたから はっけん", "お宝、発見"),
    ("おはなが さいた", "お花が咲いた"),
    ("しわけ めいじん", "仕分け名人"),
    ("たんけん めいじん", "探検名人"),
    ("そらまで とどけ", "空まで届け"),
    ("もう はしった", "もう走った"),
    ("きゅうしょくは", "給食は、"),
    ("きてきを ならして", "汽笛を鳴らして"),
    ("てを ふって", "手を振って"),
    ("てを ふろう", "手を振ろう"),
    ("てを ふった", "手を振った"),
    ("けんけんぱの わっかが あるよ", "けんけんぱの、輪っかがあるよ"),
    ("ぜんぶ ふんで", "全部ふんで、"),
    ("ぱちんと わろう", "パチンと割ろう"),
    ("きれいな にじだ", "きれいな虹だ"),
    ("にじが でてるよ", "虹が出てるよ"),
    ("そらに ききゅうが とんでるよ", "空に気球が飛んでるよ"),
    ("ききゅうが とんでるよ", "気球が飛んでるよ"),
    ("ききゅうだー", "気球だー"),
    ("ききゅう", "気球"),
    ("ゆかに ピアノの けんばんが あるよ", "床に、ピアノの鍵盤があるよ"),
    ("ふんで おとを ならそう", "踏んで音を鳴らそう"),
    ("かべに はとどけいが あるよ", "壁に、鳩時計があるよ"),
    ("はとどけい", "鳩時計"),
    ("とりが でてくるよ", "鳥が出てくるよ"),
    ("とりが でたよ", "鳥が出たよ"),
    ("きらきら たからばこを みつけた", "きらきら宝箱を見つけた"),
    ("たからばこ", "宝箱"),
    ("ふうせんが とんでった", "風船が飛んでった"),
    ("いい におい", "いい匂い"),
    ("ぜんぶ わった", "全部、割った"),
    ("ぜんぶ できたよ", "全部できたよ"),
    ("ぜんぶの へやを", "全部の部屋を、"),
    ("ラッキーな へやは", "ラッキーな部屋は、"),
    ("はじめての シール", "初めてのシール"),
    ("きらきら ほし", "きらきら星"),
    ("きらきら にじ", "きらきら虹"),
    ("きらきら おうかん", "きらきら王冠"),
    ("かめ シール", "カメ、シール"),
    ("かくれ スタンプ", "かくれスタンプ"),
    ("たかい ほしは", "高い星は、"),
    ("まえでは ゆっくりね", "前では、ゆっくりね"),
    ("みてる ときは", "見てるときは、"),
    ("よそみ してる ときだけ", "よそ見してるときだけ、"),
    ("おしえて あげよう", "教えてあげよう"),
    ("なかにも はいれるよ", "なかにも、はいれるよ"),
    ("にも はいれるよ", "にも、はいれるよ"),
    ("ともだちが きた", "友達が来た"),
    ("しりょうが おちた", "資料が落ちた"),
    ("ごみが おちてる", "ゴミが落ちてる"),
    ("ゆっくり あるいて", "ゆっくり歩いて"),
    ("とんでいくよ", "飛んでいくよ"),
    ("あしたは あるかもね", "明日は、あるかもね"),
    ("でも えらいね", "でも、偉いね"),
    ("でも たのしかった", "でも、楽しかった"),
    ("あたまの うえに", "頭の上に"),
    ("みんなで 100%", "みんなで、ひゃくパーセント"),
    ("みんな 100%", "みんな、ひゃくパーセント"),
    ("まんたんに しよう", "満タンにしよう"),
    ("かげが ながーく なってるよ", "影が長くなってるよ"),
    ("カラスが ないてるよ", "カラスが鳴いてるよ"),
    ("いいひ だったね", "いい日だったね"),
    ("まっかだね", "真っ赤だね"),
    ("まっかな ゆうやけ", "真っ赤な夕焼け"),
    ("くすくす きこえるよ", "くすくす聞こえるよ"),
    ("だれか かくれてる", "誰か隠れてる"),
    ("どこかに かくれてるよ", "どこかに隠れてるよ"),
    ("みつけて あいさつ", "見つけて挨拶"),
    ("あと ひとりで", "あと1人で"),
    ("あと ひとり", "あと1人"),
    # 固有名詞・電車・部屋・学校用語
    ("こうちょうせんせい", "校長先生"),
    ("きくつぎせんぱい", "きくつぎ先輩"),
    ("しょくいんしつ", "職員室"),
    ("こうちょうしつ", "校長室"),
    ("しょうこうぐち", "昇降口"),
    ("7くみ じゅんびしつ", "ななくみ、準備室"),
    ("じゅんびしつ", "準備室"),
    ("じむしつ", "事務室"),
    ("2ねん1くみ", "にねん、いちくみ"),
    ("1くみ", "いちくみ"),
    ("2くみ", "にくみ"),
    ("3くみ", "さんくみ"),
    ("7くみ", "ななくみ"),
    ("Aそうこ", "エー倉庫"),
    ("すずのま", "すずのま"),
    ("てがみがかり", "てがみがかり"),
    ("そうぶせん", "総武線"),
    ("ポストごう", "ポスト号"),
    ("ソーダごう", "ソーダ号"),
    ("メロンごう", "メロン号"),
    ("ゆうやけごう", "夕焼け号"),
    ("にじいろごう", "虹色号"),
    ("うちゅうごう", "宇宙号"),
    ("エースごう", "エース号"),
    ("たんけんごう", "探検号"),
    ("きんぴか 150", "きんぴか、150"),
    ("よぞら 200", "夜空、200"),
    ("はやて 300", "はやて、300"),
    ("ラムネ 500", "ラムネ、500"),
    ("しんじゅ 1000", "真珠、1000"),
    ("ゆうやけ", "夕焼け"),
    ("ゆうがた", "夕方"),
    ("じゅうでん", "充電"),
    ("でんち", "電池"),
    ("ぜんいん", "全員"),
    ("きゅうしょくとうばん", "給食当番"),
    ("きゅうしょく", "給食"),
    ("ぎゅうにゅう", "牛乳"),
    ("かみひこうき", "紙飛行機"),
    ("おしょうがつ", "お正月"),
    ("ごくろうさま", "ご苦労様"),
    ("ころばないように", "転ばないように"),
    ("おきゃくさん", "お客さん"),
    ("いそがないで", "急がないで"),
    ("おとしちゃう", "落としちゃう"),
    ("きを つけて", "気をつけて"),
    ("きをつけて", "気をつけて"),
    ("やすみじかん", "休み時間"),
    ("ひかってる", "光ってる"),
    ("きょうしつ", "教室"),
    ("はしらない", "走らない"),
    ("おてつだい", "お手伝い"),
    ("おとしもの", "落とし物"),
    ("とどけよう", "届けよう"),
    ("ごみひろい", "ゴミ拾い"),
    ("とびこえる", "跳び越える"),
    ("びょういないに", "秒以内に"),
    ("すいそう", "水槽"),
    ("せんぱい", "先輩"),
    ("しんきろく", "新記録"),
    ("あんない", "案内"),
    ("ゆうびん", "郵便"),
    ("こづつみ", "小包"),
    ("さわろう", "触ろう"),
    ("あけよう", "開けよう"),
    ("ほうそう", "放送"),
    ("せんせい", "先生"),
    ("あいさつ", "挨拶"),
    ("いそげる", "急げる"),
    ("だいしゃ", "台車"),
    ("こくばん", "黒板"),
    ("らくがき", "落書き"),
    ("コピーき", "コピー機"),
    ("しりょう", "資料"),
    ("にじいろ", "にじいろ"),
    ("きんいろ", "きんいろ"),
    ("りっぱな", "立派な"),
    ("ぬれてる", "濡れてる"),
    ("ともだち", "友達"),
    ("まいにち", "毎日"),
    ("とどけて", "届けて"),
    ("とどけた", "届けた"),
    ("とどけられたね", "届けられたね"),
    ("とどけられて", "届けられて"),
    ("ひろって", "拾って"),
    ("ひろおう", "拾おう"),
    ("ひろった", "拾った"),
    ("ふでばこ", "筆箱"),
    ("すいとう", "水筒"),
    ("てぶくろ", "手袋"),
    ("はちうえ", "鉢植え"),
    ("ふうとう", "封筒"),
    ("えらいね", "偉いね"),
    ("おとした", "落とした"),
    ("おつかい", "お使い"),
    ("えさを", "餌を"),
    ("さかな", "魚"),
    ("おはか", "お墓"),
    ("てがみ", "手紙"),
    ("ろうか", "廊下"),
    ("いそぐ", "急ぐ"),
    ("すべる", "滑る"),
    ("ぼうし", "帽子"),
    ("でんしゃ", "電車"),
    ("たんけん", "探検"),
    ("よりみち", "寄り道"),
    ("しゅっぱつ", "出発"),
    ("まんぞく", "満足"),
    ("めいじん", "名人"),
    ("ひとやすみ", "ひと休み"),
    ("おやすみ", "お休み"),
    ("あるこうね", "歩こうね"),
    ("わすれずにね", "忘れずにね"),
    ("のってみたいな", "乗ってみたいな"),
    ("にげちゃう", "逃げちゃう"),
    ("もってるよ", "持ってるよ"),
    ("ころぶと", "転ぶと"),
    ("おおいのは", "多いのは"),
    ("おおいよ", "多いよ"),
    ("いっしょに", "一緒に"),
    ("いっしょ", "一緒"),
    ("のりたいな", "乗りたいな"),
    ("とろう", "取ろう"),
    ("くだものは", "果物は、"),
    ("どうぶつは", "動物は、"),
    ("とりは", "鳥は、"),
    ("とまろう", "止まろう"),
    ("つくえの", "机の"),
    ("ゆめ みたい", "夢みたい"),
    ("たのしかった", "楽しかった"),
    ("へや、", "部屋、"),
    ("ほしを", "星を"),
    ("ほしは", "星は"),
    ("ほしが", "星が"),
    ("ことり", "小鳥"),
    ("すずの", "鈴の"),
    ("じかん", "時間"),
    ("そうじ", "掃除"),
    ("まどに", "窓に"),
    ("ちかくで", "近くで"),
    ("わたそう", "渡そう"),
    ("とぶよ", "飛ぶよ"),
    ("はこんでね", "運んでね"),
    ("みつかった", "見つかった"),
    ("ざんねん", "残念"),
    ("せいかい", "正解"),
    ("こたえは", "答えは"),
    ("ころんだけど", "転んだけど"),
    ("よろこんでくれた", "喜んでくれた"),
    ("たすかったよ", "助かったよ"),
    ("おはなし できた", "お話できた"),
    ("あしおと", "足音"),
    ("すぐ わかったよ", "すぐ分かったよ"),
    ("たよりに してるよ", "頼りにしてるよ"),
    ("はじめて みた", "初めて見た"),
    ("また あした", "また明日"),
    ("あそぼうね", "遊ぼうね"),
    ("まってるよ", "待ってるよ"),
]


def voice_norm(t: str) -> str:
    """JavaScript 側の voiceNorm() と同じ正規化。"""
    s = str(t or "").replace("\r\n", "\n")
    s = re.sub(r"\n+", " ", s)
    s = re.sub(r"[ 　]+", " ", s)
    return s.strip()


def to_speech(t: str) -> str:
    """画面表記テキストを VOICEVOX 用の自然な読みテキストへ変換。"""
    s = str(t)
    s = (
        s.replace("📨の", "手紙マークの")
        .replace("🌈の", "虹マークの")
        .replace("🎫の", "切符マークの")
        .replace("「！」は", "びっくりマークは、")
        .replace("×", " かける ")
        .replace("＝ ？", "は、いくつ？")
    )
    s = re.sub(r"\+(\d+)", r"、プラス\1点", s)
    # 絵文字除去
    s = re.sub(r"[\U00010000-\U0010ffff\u2600-\u27bf\ufe0f]", "", s)
    s = re.sub(r"([。、！？…])\s*\n+", r"\1", s)
    s = re.sub(r"\n+", "、", s)
    s = re.sub(r"([。、！？…])　+", r"\1", s)
    s = re.sub(r"　+", "、", s)
    for a, b in YOMI_RULES:
        if a in s:
            s = s.replace(a, b)
    s = re.sub(r"(\d+)〜(\d+)", r"\1から\2", s).replace("〜", "ー")
    s = re.sub(r"7\s*かける\s*([2-9])\s*は", lambda m: f"なな、かける、{YOMI_KUKU[int(m.group(1))]}は、", s)
    s = re.sub(r"7\s*かける\s*([2-9])", lambda m: f"なな、かける、{YOMI_KUKU[int(m.group(1))]}", s)
    s = re.sub(r"([1-9])\s*つ(?![うぎ])", lambda m: YOMI_TSU[int(m.group(1))], s)
    s = re.sub(r"(\d+)\s*ねんせい", r"\1年生", s)
    s = re.sub(r"(\d+)\s*にん", r"\1人", s)
    s = re.sub(r"(\d+)\s*びょう", r"\1秒", s)
    s = re.sub(r"(\d+)\s*ばん", r"\1番", s)
    s = re.sub(r"(\d+)\s*かい", r"\1回", s)
    s = re.sub(r"(\d+)\s*つう", r"\1通", s)
    s = re.sub(r"(\d+)\s*こ(?=\s|[、。！？]|$)", r"\1個", s)
    s = re.sub(r"(\d+)\s*い(?=[！!、。\s]|$)", r"\1位", s)
    s = re.sub(r"(\d+回)\s*(いった|挨拶)", r"\1、\2", s)
    s = re.sub(r"(^|[。！？、])きょうは\s+", r"\1きょうは、", s)
    s = re.sub(r"[ 　]+", "", s)
    s = re.sub(r"、{2,}", "、", s)
    s = re.sub(r"、([。！？…])", r"\1", s)
    s = re.sub(r"([。！？…])、+", r"\1", s)
    s = re.sub(r"^、+|、+$", "", s)
    return s.strip()


def extract_game_data(html: str) -> dict:
    """index.html からデータ配列・オブジェクトを安全に抽出する。"""

    def grab_block(start_pat: str, open_ch: str, close_ch: str) -> str:
        m = re.search(start_pat, html)
        assert m, f"パターンが見つかりません: {start_pat}"
        idx = html.index(open_ch, m.start())
        depth = 0
        in_str = None
        esc = False
        for i in range(idx, len(html)):
            ch = html[i]
            if in_str:
                if esc:
                    esc = False
                elif ch == "\\":
                    esc = True
                elif ch == in_str:
                    in_str = None
            else:
                if ch in ("'", '"', "`"):
                    in_str = ch
                elif ch == open_ch:
                    depth += 1
                elif ch == close_ch:
                    depth -= 1
                    if depth == 0:
                        return html[idx : i + 1]
        raise RuntimeError(f"閉じ括弧が見つかりません: {start_pat}")

    def parse_str_list(block: str) -> list:
        res = []
        for m in re.finditer(r"'((?:[^'\\]|\\.)*)'", block):
            res.append(bytes(m.group(1), "utf-8").decode("unicode_escape").encode("latin1").decode("utf-8"))
        return res

    def js_unescape(s: str) -> str:
        return s.replace("\\n", "\n").replace("\\'", "'").replace('\\"', '"').replace("\\\\", "\\")

    def extract_single_strings(block: str) -> list:
        return [js_unescape(m.group(1)) for m in re.finditer(r"'((?:[^'\\]|\\.)*)'", block)]

    hints_blk = grab_block(r"const HINTS\s*=", "{", "}")
    hints = {}
    for m in re.finditer(r"(\w+)\s*:\s*'((?:[^'\\]|\\.)*)'", hints_blk):
        hints[m.group(1)] = js_unescape(m.group(2))

    t_empty = extract_single_strings(grab_block(r"const T_EMPTY\s*=", "[", "]"))
    neta = extract_single_strings(grab_block(r"const NETA\s*=", "[", "]"))
    room_lines = extract_single_strings(grab_block(r"const ROOM_LINES\s*=", "[", "]"))
    sp_talk = extract_single_strings(grab_block(r"const SP_TALK\s*=", "[", "]"))
    sp_talk_eve = extract_single_strings(grab_block(r"const SP_TALK_EVE\s*=", "[", "]"))
    kyushoku_menus = extract_single_strings(grab_block(r"const KYUSHOKU_MENUS\s*=", "[", "]"))
    zunda_title = extract_single_strings(grab_block(r"const ZUNDA_TITLE_LINES\s*=", "[", "]"))

    # STK のシール名
    stk_blk = grab_block(r"const STK\s*=", "[", "]")
    stk_names = [js_unescape(m.group(1)) for m in re.finditer(r"n:\s*'((?:[^'\\]|\\.)*)'", stk_blk)]

    # LOST の落とし物名
    lost_blk = grab_block(r"const LOST\s*=", "[", "]")
    lost_names = [js_unescape(m.group(1)) for m in re.finditer(r"n:\s*'((?:[^'\\]|\\.)*)'", lost_blk)]

    # ROOMS の部屋名
    rooms_blk = grab_block(r"const ROOMS\s*=", "[", "]")
    room_names = [js_unescape(m.group(1)) for m in re.finditer(r"name:\s*'((?:[^'\\]|\\.)*)'", rooms_blk)]

    # CLUB_INFO のクリアメッセージ（3番目の要素）
    club_blk = grab_block(r"const CLUB_INFO\s*=", "{", "}")
    club_wins = [js_unescape(m.group(1)) for m in re.finditer(r",\s*'[^']+',\s*'((?:[^'\\]|\\.)*)'\s*\]", club_blk)]

    # CARS の電車名（各配列の1番目の要素）
    cars_blk = grab_block(r"const CARS\s*=", "[", "]")
    car_names = [js_unescape(m.group(1)) for m in re.finditer(r"\[\s*'((?:[^'\\]|\\.)*)'\s*,", cars_blk)]

    # RIDDLES の質問と答え
    rid_blk = grab_block(r"const RIDDLES\s*=", "[", "]")
    riddles = []
    for m in re.finditer(r"q:\s*'((?:[^'\\]|\\.)*)'\s*,\s*a:\s*'((?:[^'\\]|\\.)*)'", rid_blk):
        riddles.append((js_unescape(m.group(1)), js_unescape(m.group(2))))

    # MISSIONS の放送文
    mis_blk = grab_block(r"const MISSIONS\s*=", "[", "]")
    missions = [js_unescape(m.group(1)) for m in re.finditer(r"t:\s*'((?:[^'\\]|\\.)*)'", mis_blk)]

    return {
        "hints": hints,
        "t_empty": t_empty,
        "neta": neta,
        "room_lines": room_lines,
        "sp_talk": sp_talk,
        "sp_talk_eve": sp_talk_eve,
        "kyushoku_menus": kyushoku_menus,
        "zunda_title": zunda_title,
        "stk_names": stk_names,
        "lost_names": lost_names,
        "room_names": room_names,
        "club_wins": club_wins,
        "car_names": car_names,
        "riddles": riddles,
        "missions": missions,
    }


def collect_lines(data: dict) -> list:
    """全パック分のセリフ一覧 (pack, who, key, speech) を構築する。"""
    items = []
    seen = set()

    def add(pack: str, who: str, text: str, speech_override: str = None):
        key = voice_norm(text)
        uid = f"{who}|{key}"
        if uid in seen:
            return
        seen.add(uid)
        speech = speech_override if speech_override is not None else to_speech(text)
        items.append({"pack": pack, "who": who, "key": key, "speech": speech})

    # --- 1. zunda_core（メイン・ずんだもん：かけ声・ポスト・結果・ランキング・シール・タイトル） ---
    for line in data["zunda_title"]:
        add("zunda_core", "zunda", line)
    add("zunda_core", "zunda", "こえ、オンなのだ！")
    add("zunda_core", "zunda", "おんがく、オンなのだ！")
    add("zunda_core", "zunda", "いってきます！")
    add("zunda_core", "zunda", "きょうも てがみがかり、がんばるぞ！")
    add("zunda_core", "zunda", "ポストに てがみ あるかなあ？")
    add("zunda_core", "zunda", "こんにちは！")
    add("zunda_core", "zunda", "やっほー！")
    add("zunda_core", "zunda", "げんきー？")
    add("zunda_core", "zunda", "あるかな…？")
    add("zunda_core", "zunda", "どきどき…！")
    add("zunda_core", "zunda", "せーの！")
    add("zunda_core", "zunda_ama", "うそ！？ にじいろ！？")
    add("zunda_core", "zunda", "からっぽかあ！")
    add("zunda_core", "zunda", "てがみを もったよ！ 2ねん1くみへ とどけに いくぞ！")
    add("zunda_core", "zunda", "あっ！ てがみが おちちゃった！")
    add("zunda_core", "zunda", "よかったー！ ひろえたよ！")
    add("zunda_core", "zunda", "うわっ、すべったー！")
    add("zunda_core", "zunda", "わあ！ ゴールドスターだ！")
    add("zunda_core", "zunda", "やったー！ きろくを こえたよ！")
    add("zunda_core", "zunda", "5コンボ！ いいちょうし！")
    add("zunda_core", "zunda", "10コンボ！ すごすぎるー！")
    add("zunda_core", "zunda", "15コンボ！ けんちゃん さいこう！")
    add("zunda_core", "zunda", "20コンボ！ てがみがかり マスターだ！")
    add("zunda_core", "zunda", "30コンボ！ むてきだー！")
    add("zunda_core", "zunda", "すずが ぜんぶ なったよ！")
    add("zunda_core", "zunda", "こくばん ぴかぴか！ きれいになったね！")
    add("zunda_core", "zunda", "かくれスタンプ、ぜんぶ みつけたよ！")
    add("zunda_core", "zunda", "おさかなさん、えさを あげたよ！")
    add("zunda_core", "zunda", "ちゅんちゅん！ ことりさん こんにちは！")
    add("zunda_core", "zunda", "ポッポー！ はとどけいの とりが でたよ！")
    add("zunda_core", "zunda", "やったー！ けんけんぱ クリア！")
    add("zunda_core", "zunda", "しゃぼんだま、ぜんぶ わったよ！")
    add("zunda_core", "zunda", "やったー！ じょうずに ひけたよ！")
    add("zunda_core", "zunda", "1こめ キャッチ！")
    add("zunda_core", "zunda", "2こめ キャッチ！")
    add("zunda_core", "zunda", "あと 1つう！")
    add("zunda_core", "zunda", "びよーんと とんだー！")
    add("zunda_core", "zunda", "にゃーん！ かわいい ねこだね！")
    for bn in ["おめでとう！", "だいせいこう！", "きょうも げんき！", "ラッキー！", "すごいぞ！"]:
        add("zunda_core", "zunda", f"パッカーン！ {bn}")
    for pr in ["みに でんしゃ", "きんの てがみバッジ", "にじいろ クレヨン", "ほしの キーホルダー", "ちいさな トロフィー", "きゅうしょく アイス"]:
        add("zunda_core", "zunda", f"ガチャガチャ、ポン！ {pr} が でたよ！")
    for cp in ["きんの おうかん", "きらきら ダイヤ", "みに でんしゃ", "にじの ほし"]:
        add("zunda_core", "zunda", f"たからばこ オープン！ {cp} を みつけたよ！")
    for ln in data["lost_names"]:
        add("zunda_core", "zunda", f"{ln}を みつけたよ！")
    add("zunda_core", "zunda", "ポストを あけよう！")
    add("zunda_core", "zunda", "きた！")
    add("zunda_core", "zunda", "てがみが あった！")
    add("zunda_core", "zunda", "きんの てがみ！")
    add("zunda_core", "zunda_ama", "にじいろの てがみ！")
    add("zunda_core", "zunda", "みんな ひゃくパーセント！")
    add("zunda_core", "zunda", "わあ！ きれいな にじだ！")
    add("zunda_core", "zunda", "おーい！ ききゅうだー！")
    add("zunda_core", "zunda", "たからばこ オープン！")
    add("zunda_core", "zunda", "ドアの そばに きんの ほしが でたよ！")
    add("zunda_core", "zunda", "すいそうの さかなが\nうごかなく なってたよ")
    add("zunda_core", "zunda", "はじめての シールだ！")
    for s in data["stk_names"]:
        add("zunda_core", "zunda", f"{s} シールを もらった！")

    # 結果画面（けんちゃんの一言：'けんちゃん、' + kl）
    ken_lines = [
        "150かい！ きんぴかの でんしゃで しゅっぱつ！",
        "50かい いった！ ほんものの ぼくと おなじだ！",
        "8つの へや、ぜんぶ できたよ！",
        "にじいろの てがみ！ ゆめ みたい！",
        "きんの てがみ！ みんな びっくり してた！",
        "てがみ あった！ みんなが よろこんでくれた！",
        "とどけられて よかった〜！",
        "あたらしい シール！ やったー！",
        "シール もらえた！ うれしい！",
        "ちょっと ころんだけど、ポストまで いけた！",
        "きょうも からっぽ。でも たのしかった！",
        "からっぽでも、いくのが すき。",
        "あしたは あるかなあ。",
        "ポストまで いけたから まんぞく！",
        "せんせいと おはなし できた！",
    ]
    for kl in ken_lines:
        add("zunda_core", "zunda", "けんちゃん、" + kl)
    for n in (100, 200, 250, 300, 500):
        add("zunda_core", "zunda", f"けんちゃん、{n}かい！ スタンプカードが また いっぱいに なったよ！")
    add("zunda_core", "zunda", "#kai_card_other", "けんちゃん！スタンプカードが、またいっぱいになったよ！")

    # ランキング
    add("zunda_core", "zunda", "いままでで いちばん！ おめでとう！")
    add("zunda_core", "zunda", "こんかいの カップで いちい！")

    # --- 2. zunda_gimmick（ずんだもん本人ギミック全般） ---
    add("zunda_gimmick", "zunda", "ぼくは ずんだもんなのだ！\nえだまめを 3こ あつめて ほしいのだ！")
    add("zunda_gimmick", "zunda", "えだまめ、ひとつめなのだ！")
    add("zunda_gimmick", "zunda", "えだまめ、ふたつめなのだ！ あと ひとつなのだ！")
    add("zunda_gimmick", "zunda", "えだまめ ぜんぶ あつまったのだ！ ずんだもんに とどけるのだ！")
    add("zunda_gimmick", "zunda_ama", "わーい！ できたて ずんだもち なのだ！\nずんだパワーを あげるのだ！")
    add("zunda_gimmick", "zunda", "ずんだパワーで げんき 100ばいなのだ！")
    add("zunda_gimmick", "zunda", "ゆうやけも きれいなのだ！\nてがみ、きを つけて とどけるのだ！")
    add("zunda_gimmick", "zunda", "ずんだアロー、はっしゃなのだ！ やったのだ！")
    add("zunda_gimmick", "zunda", "えっ！ きょうの きゅうしょく ずんだ なのだ！？ ぼくも たべたいのだ！")

    # --- 3. zunda_hints（全ヒントをずんだもんが案内） ---
    for hk, hv in data["hints"].items():
        add("zunda_hints", "zunda", hv)

    # --- 4. zunda_rooms（部屋クリア・部屋ガイド・九九・電車かけ声・校内放送） ---
    for w in data["club_wins"]:
        add("zunda_rooms", "zunda", w)
    add("zunda_rooms", "zunda", "#car_shuppatsu", "出発進行！")
    add("zunda_rooms", "zunda", "#car_go", "出発！")
    add("zunda_rooms", "zunda", "#car_oi", "おーい！")
    add("zunda_rooms", "zunda", "#car_da", "だー！")
    for car in data["car_names"]:
        add("zunda_rooms", "zunda", f"#car_{car}", to_speech(car))
    for f in range(2, 10):
        add("zunda_rooms", "zunda", f"7 かける {f} は いくつ？ こたえの わへ")
    for tip in [
        "3にんに「あいさつ」",
        "ボールに タッチ！",
        "かみを ひろって とばそう",
        "わの なかで ジャンプ！",
        "きいろの わで 2びょう とまろう",
        "しーっ… 2びょう",
        "しーっ… 1びょう",
        "つくえの ふうとうを とろう",
        "1くみの ポストへ",
        "2くみの ポストへ",
        "3くみの ポストへ",
    ]:
        add("zunda_rooms", "zunda", tip)
    for m in data["missions"]:
        add("zunda_rooms", "zunda", "ほうそうです。" + m)

    # --- 5. zunda_nums（1〜99の番号・順位・コンボ用の軽量パーツ連結セット） ---
    tens_yomi = {
        10: "じゅう",
        20: "にじゅう",
        30: "さんじゅう",
        40: "よんじゅう",
        50: "ごじゅう",
        60: "ろくじゅう",
        70: "ななじゅう",
        80: "はちじゅう",
        90: "きゅうじゅう",
    }
    for n, y in tens_yomi.items():
        add("zunda_nums", "zunda", f"#t_{n}", y)
    add("zunda_nums", "zunda", "#suf_box", "箱の前へ")
    add("zunda_nums", "zunda", "#ban_0", "ばんの")
    for n, y in {1: "いちばんの", 2: "にばんの", 3: "さんばんの", 4: "よんばんの", 5: "ごばんの", 6: "ろくばんの", 7: "ななばんの", 8: "はちばんの", 9: "きゅうばんの"}.items():
        add("zunda_nums", "zunda", f"#ban_{n}", y)
    add("zunda_nums", "zunda", "#suf_rank", "次は、どの記録に挑戦する？")
    add("zunda_nums", "zunda", "#rank_other", "次は、どの記録に挑戦する？")
    add("zunda_nums", "zunda", "#rank_0", "い！")
    for n, y in {1: "いちい！", 2: "にい！", 3: "さんい！", 4: "よんい！", 5: "ごい！", 6: "ろくい！", 7: "なない！", 8: "はちい！", 9: "きゅうい！"}.items():
        add("zunda_nums", "zunda", f"#rank_{n}", y)
    add("zunda_nums", "zunda", "#pre_combo", "けんちゃん、コンボ")
    add("zunda_nums", "zunda", "#suf_combo", "ぼく、すごい！")
    add("zunda_nums", "zunda", "#combo_other", "けんちゃん、すごいコンボ！ぼく、すごい！")
    for n, y in {1: "いち！", 2: "に！", 3: "さん！", 4: "よん！", 5: "ご！", 6: "ろく！", 7: "なな！", 8: "はち！", 9: "きゅう！"}.items():
        add("zunda_nums", "zunda", f"#d_{n}", y)

    # --- 6. senpai（きくつぎせんぱい：白上虎太郎） ---
    for s in data["sp_talk"] + data["sp_talk_eve"]:
        add("senpai", "senpai", s)
    for s in [
        "いえーい！",
        "けんちゃん、きょうは\nいっしょに いこう！",
        "ポストまで たんけんだ！",
        "きょうは どこに よりみちする？",
        "あはは、ゆっくり いこうね",
        "だいじょうぶ？",
        "せんせいが みてるよ。\nゆっくりね",
        "ぜんぶの へやを クリアしたね！\nたんけん めいじんだ！",
        "やったね！ けんちゃん、\nころばないように もって かえろう！",
        "からっぽか〜。\nでも いっしょに きて たのしかったね！",
        "けんちゃん、なぞなぞ だすよ！",
        "せいかい！\nさすが けんちゃん！",
        "あと ひとり！\nどこかに かくれてるよ",
        "あと ひとりで\nみんな 100%だ！",
        "きてきを ならしてくれたね！",
        "ほんとだ！ いいこと ありそう！",
        "まどの そとに にじが でてるよ！",
        "わあ！ ふうせんが とんでった！",
        "あっ！ そらに ききゅうが とんでるよ！",
        "とどけられたね！",
        "うわあ、おいしそう！\nずんだパワー すごいね！",
        "わあ！ くすだま きれい！",
    ]:
        add("senpai", "senpai", s)
    for c in range(1, 8):
        add("senpai", "senpai", f"{c}つも クリア！ けんちゃん、\nまた いっしょに よりみちしよう！")
    add("senpai", "senpai", "#car_win_pre", "あっ！窓の外に")
    add("senpai", "senpai", "#car_win_suf", "が走ってるよ！")
    add("senpai", "senpai", "#car_cool_suf", "かっこよかったね！今度はぼくも運転したいな。")
    for car in data["car_names"]:
        add("senpai", "senpai", f"#car_{car}", to_speech(car))
    for q, a in data["riddles"]:
        add("senpai", "senpai", q)
        add("senpai", "senpai", f"ざんねん！\nこたえは「{a}」でした")
    for n in (150, 160, 170, 180, 190, 200):
        add("senpai", "senpai", f"けんちゃん、もう {n}かい！\nぼくも いっしょに のりたいな！")
    add("senpai", "senpai", "#senpai_kai_other", "けんちゃん、もうたくさん行ったね！ぼくも一緒に乗りたいな！")

    # --- 7. teacher（職員室の先生・廊下の先生・事務の先生・2-1担任：四国めたん） ---
    for s in data["t_empty"] + data["neta"]:
        add("teacher", "teacher", s)
    for s in [
        "こんにちは。てがみがかり、\nごくろうさま",
        "おつかれさま、けんちゃん",
        "こんにちは。えらいね",
        "いつも ありがとう！",
        "あら、てがみがかりさん",
        "けんちゃん、コピーきの プリントを とってきて くれる？",
        "ありがとう！ たすかったよ",
        "おかえりなさい。\nきを つけて はこんでね",
        "ゆうがたまで ごくろうさま",
        "こんにちは。\nだいしゃに きを つけてね",
        "だいしゃ とおりまーす！",
        "あっ！ しりょうが…！",
        "ぜんぶ ひろってくれて\nありがとう！",
        "ひろってくれて ありがとうね",
        "きょうは しりょう、\nもう おとさないわ",
        "こんにちは、けんちゃん",
        "おかえり！\nおつかれさま",
        "こんにちは。よろしくね",
        "おかえり、けんちゃん",
        "こんにちは！",
        "わあ、ありがとう！\nたすかったよ",
        "きを つけて かえってね！",
        "おつかれさま！\nポストを みて みてね",
        "おしえてくれて ありがとう。\nあとで みんなで おはかを つくろうね",
        "わあ！ てがみが あったね！",
        "きんいろの てがみだ！ すごい！",
        "にじいろの てがみ！？\nせんせいも はじめて みた！",
        "そとは もう ゆうやけだね。\n2ねん1くみまで とどけてね！",
        "がんばってる けんちゃんに、\nこれ あげる！",
        "ゆうやけが きれいだね。\nまた あしたも よろしくね！",
        "もう ゆうがただね。\nきを つけて かえってね！",
        "まっかな ゆうやけ！\nあしたも まってるよ！",
    ]:
        add("teacher", "teacher", s)
    add("teacher", "teacher_angry", "ろうかは はしらない！")
    for rn in data["room_names"]:
        add("teacher", "teacher", f"けんちゃん、この おてがみを\n{rn}に とどけて くれる？")
    for it in data["lost_names"]:
        add("teacher", "teacher", f"あっ、その {it}、\nおとしもの？ とどけてくれて ありがとう！")

    # --- 8. school（ともだち：春日部つむぎ / こうちょう：ちび式じい / ゲスト：玄野武宏） ---
    for s in data["room_lines"]:
        add("school", "kid", s)
    for s in [
        "ポストまで たんけんだね！",
        "きょうは どんな てがみかな？",
        "7くみに でんしゃが いるよ！",
        "タッチ！ つぎの こにも！",
        "えがおの バトン、どうぞ！",
        "けんちゃんも にっこり！",
        "おかえり！ てがみ すごい！\nハイタッチ！",
        "いえーい！ ハイタッチ！",
        "おかえり〜！",
        "こんにちは！ ボール いくよ〜",
        "ぼくの ひこうき、\nキャッチしてね！",
        "また みつかった〜！",
        "えへへ、みつかった〜",
        "ゆうやけ きれいだね！",
        "てがみ あったんだ！ いいなあ",
        "また あした あそぼうね！",
        "こんにちは！ どうぞ〜",
        "てがみがかり がんばって！",
        "あ、けんちゃん！ どうぞ",
        "でんしゃ、もう はしった？",
        "ラッキーな ドア、みつけた？",
        "すずを ならすと いいこと あるよ！",
        "ありがとうー！",
    ]:
        add("school", "kid", s)
    for menu in data["kyushoku_menus"]:
        add("school", "kid", f"いい におい！\nきょうの きゅうしょくは\n{menu} だよ！")
        add("school", "kid", f"{menu}、\nおいしかったね！")

    # こうちょうせんせい（ちび式じい）
    add("school", "kocho", "こんにちは。りっぱな\nてがみがかりさんだね")
    add("school", "kocho", "おお、てがみだね。\nだいじに とどけて おくれ")
    add("school", "kocho", "こらこら、\nろうかは あるこうね")

    # おきゃくさん・ゆうびんやさん（玄野武宏）
    add("school", "guest", "こんにちは、ゆうびんです。\nこづつみを しょくいんしつに\nとどけたいんだけど…")
    add("school", "guest", "こんにちは。\nしょくいんしつは どこですか？")
    add("school", "guest", "ありがとう！\nたすかったよ")
    add("school", "guest", "ありがとう。\nしっかり してるね！")

    return items


def synth_one(item: dict, vv_url: str) -> tuple:
    """1セリフを VOICEVOX HTTP API で合成し WAV キャッシュに保存する。"""
    c = CAST[item["who"]]
    sig = json.dumps([item["speech"], c["vv"], c["sp"], c["pi"], c["in"]], ensure_ascii=False)
    h = hashlib.md5(sig.encode("utf-8")).hexdigest()[:16]
    wav_path = os.path.join(CACHE_DIR, f"{h}.wav")
    if os.path.exists(wav_path) and os.path.getsize(wav_path) > 44:
        return (h, wav_path, True)

    q_url = f"{vv_url}/audio_query?" + urllib.parse.urlencode({"text": item["speech"], "speaker": c["vv"]})
    req = urllib.request.Request(q_url, data=b"", method="POST")
    with urllib.request.urlopen(req, timeout=30) as resp:
        query = json.loads(resp.read().decode("utf-8"))

    query["speedScale"] = c["sp"]
    query["pitchScale"] = c["pi"]
    query["intonationScale"] = c["in"]
    query["prePhonemeLength"] = 0.04
    query["postPhonemeLength"] = 0.08
    query["pauseLengthScale"] = 0.78

    s_url = f"{vv_url}/synthesis?" + urllib.parse.urlencode({"speaker": c["vv"]})
    req2 = urllib.request.Request(
        s_url,
        data=json.dumps(query, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req2, timeout=60) as resp2:
        wav_bytes = resp2.read()

    tmp_path = f"{wav_path}.{os.getpid()}.{hash(vv_url) & 0xffff}.tmp"
    with open(tmp_path, "wb") as f:
        f.write(wav_bytes)
    os.replace(tmp_path, wav_path)
    return (h, wav_path, False)


def normalize_pcm(wav_path: str) -> array.array:
    """WAV を読み込み、RMS 音量正規化＋ソフトクリップした 16-bit モノラル PCM を返す。"""
    with wave.open(wav_path, "rb") as w:
        assert w.getframerate() == SAMPLE_RATE, f"サンプリングレート不一致: {w.getframerate()}"
        assert w.getnchannels() == 1, f"モノラルではありません: {w.getnchannels()}"
        raw = array.array("h", w.readframes(w.getnframes()))
    loud = [s * s for s in raw if abs(s) > 400]
    rms = math.sqrt(sum(loud) / max(1, len(loud))) or 1.0
    gain = min(4400.0 / rms, 6.0)
    return array.array("h", (int(30000.0 * math.tanh(s * gain / 30000.0)) for s in raw))


def main():
    # VOICEVOX エンジン疎通確認（複数エンドポイント対応）
    active_urls = []
    for u in VV_URLS:
        try:
            with urllib.request.urlopen(f"{u}/version", timeout=5) as r:
                ver = r.read().decode("utf-8").strip()
            print(f"VOICEVOX Engine 接続OK: {u} (version {ver})", flush=True)
            active_urls.append(u)
        except Exception as e:
            print(f"警告: {u} に接続できません ({e})", file=sys.stderr)
    if not active_urls:
        print("エラー: 利用可能な VOICEVOX Engine がありません。", file=sys.stderr)
        sys.exit(1)

    os.makedirs(CACHE_DIR, exist_ok=True)
    html = open(HTML_PATH, encoding="utf-8").read()
    data = extract_game_data(html)
    items = collect_lines(data)
    print(f"抽出セリフ数: {len(items)} 本（並列ワーカー: {len(active_urls)}）", flush=True)

    # 音声合成（キャッシュがあるものはスキップ・複数エンジンへラウンドロビン並列実行）
    hashes = {}
    cached_cnt = 0
    gen_cnt = 0
    done_cnt = 0
    import queue

    url_q = queue.Queue()
    for u in active_urls:
        url_q.put(u)

    def worker(idx_it):
        idx, it = idx_it
        u = url_q.get()
        try:
            return idx, synth_one(it, u)
        finally:
            url_q.put(u)

    with concurrent.futures.ThreadPoolExecutor(max_workers=len(active_urls)) as ex:
        futs = [ex.submit(worker, (idx, it)) for idx, it in enumerate(items)]
        for fut in concurrent.futures.as_completed(futs):
            idx, (h, path, was_cached) = fut.result()
            hashes[idx] = path
            done_cnt += 1
            if was_cached:
                cached_cnt += 1
            else:
                gen_cnt += 1
            if done_cnt % 40 == 0 or done_cnt == len(items):
                print(f"  進捗: {done_cnt}/{len(items)} (新規 {gen_cnt} / キャッシュ {cached_cnt})", flush=True)

    # パックごとに MP3 スプライトを書き出し
    shutil.rmtree(OUT_DIR, ignore_errors=True)
    os.makedirs(OUT_DIR, exist_ok=True)
    packs = collections.defaultdict(list)
    for idx, it in enumerate(items):
        packs[it["pack"]].append((it, hashes[idx]))

    manifest = {}
    total_bytes = 0
    for pk, entries in packs.items():
        buf = array.array("h", [0] * int(SAMPLE_RATE * 0.05))
        for it, wav_path in entries:
            pcm = normalize_pcm(wav_path)
            start_s = round(len(buf) / SAMPLE_RATE, 3)
            dur_s = round(len(pcm) / SAMPLE_RATE, 3)
            manifest[f"{it['who']}|{it['key']}"] = [pk, start_s, dur_s]
            buf.extend(pcm)
            buf.extend([0] * int(SAMPLE_RATE * 0.18))
        mp3_path = os.path.join(OUT_DIR, f"{pk}.mp3")
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-y",
                "-f",
                "s16le",
                "-ar",
                str(SAMPLE_RATE),
                "-ac",
                "1",
                "-i",
                "-",
                "-c:a",
                "libmp3lame",
                "-b:a",
                "40k",
                mp3_path,
            ],
            input=buf.tobytes(),
            check=True,
        )
        sz = os.path.getsize(mp3_path)
        total_bytes += sz
        print(f"  パック {pk}.mp3: {len(entries)}本 / {sz // 1024} KB")

    manifest_js = os.path.join(OUT_DIR, "manifest.js")
    with open(manifest_js, "w", encoding="utf-8") as f:
        f.write("// VOICEVOX 音声スプライト定義（自動生成: tools/build_voices.py）\n")
        f.write("window.VOICE_MAP = ")
        json.dump(manifest, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")

    print(f"完了！ 合計 {len(manifest)}本 / {len(packs)}パック / {total_bytes // 1024} KB")
    print(f"マニフェスト: {manifest_js} ({os.path.getsize(manifest_js) // 1024} KB)")


if __name__ == "__main__":
    main()
