# よげんの ふうとう

思いうかべた 1〜100 の数字を当てる、数当てマジック（家族みんな向け・iPad / スマホ / PC）。
公開ページ: https://moracchi.github.io/ken-calculator/yogen/

- `index.html` … 舞台の絵と見た目
- `show.js` … 演出。間（ま）の長さは `ma(ミリ秒)` で決めている
- `brain.js` … 数当てのしくみ（最大7問。答えまちがいがあれば追加の質問で立て直す）
- `sound.js` … 声の再生、効果音と音楽の合成
- `voice.mp3` / `voice.js` … 声と、その一覧
- `tools/` … 台本 `lines.py`、声を作る `make.py`（VOICEVOX core が必要）、まとめる `pack.py`、しくみの試験 `sim.js`
- `fonts.css` … 使う文字だけのフォント。画面に新しい漢字を足したら作り直す

## クレジット
声: VOICEVOX:ずんだもん
フォント: Kaisei Decol / Zen Maru Gothic / Abril Fatface（SIL Open Font License 1.1）
