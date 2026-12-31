# けんちゃんの しょくどう

お客さんの注文を受けて、料理を1品まるごと作る iPad 向けゲーム。
公開ページ: https://moracchi.github.io/ken-calculator/shokudo/

- `index.html` … 完成品(`src/` をつないだもの)
- `voice/` … 声。料理・お客さんごとの mp3
- `src/` … 元のコード。料理は `src/05-recipes.js`、台本は `src/00-voice.js`
- `tools/` … `build.sh`(つなぐ)と、VOICEVOX で声を作る `lines.js` `make.py` `pack.py`

## 料理を足す
`src/05-recipes.js` の `RECIPES` に1品書き足す(工程の部品は `src/04-steps.js` と `src/04z-steps2.js`)。
声を作っていないセリフは、端末の読み上げで話す。

## 声のクレジット
VOICEVOX:ずんだもん / VOICEVOX:玄野武宏 / VOICEVOX:四国めたん / VOICEVOX:猫使アル / VOICEVOX:雨晴はう / VOICEVOX:ナースロボ＿タイプＴ / VOICEVOX:白上虎太郎 / VOICEVOX:春日部つむぎ / VOICEVOX:ちび式じい
