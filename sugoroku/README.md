# てがみがかり すごろく 3D

2年1組 → ポスト → 2年1組 とまわる、1〜3人用の3Dすごろく（iPad向け）。
公開ページ: https://moracchi.github.io/ken-calculator/sugoroku/

- `index.html` … ゲーム本体
- `voice.js` / `voice/` … 声の一覧と、声ごとの mp3（VOICEVOX で録音。ブラウザの読み上げは使わない）
- `tools/` … 声を作る道具。`lines.py`（配役と台本）→ `make.py`（VOICEVOXで音声に）→ `pack.py`（まとめる）

## なまえを足す
`tools/lines.py` の `NAMES` に足して声を作り直し、`index.html` の `NKEY` に同じキーを足す。
録音がない名前は「青色さん・ピンクさん・緑色さん」と色で呼ぶ。

## 動作テスト
`?fast` で4倍速、`?debug` で `__S.VLOG`（しゃべった声）と `__S.VMISS`（声がない場面）が見える。

## 声のクレジット
VOICEVOX:ずんだもん / 満別花丸 / 春日部つむぎ / 春歌ナナ / 栗田まろん / 雨晴はう / 白上虎太郎 / 玄野武宏 / 冥鳴ひまり / 麒ヶ島宗麟 / 青山龍星 / 波音リツ / 四国めたん / 九州そら / 猫使ビィ
