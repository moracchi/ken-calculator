# けんちゃんハウス2078

けんちゃんが描いた家の絵の中に入って、歩いて、さわって遊べる3Dアプリ（iPad Safari / PC Chrome・Edge）。
公開ページ: https://moracchi.github.io/ken-calculator/house2078/

サーバー不要。記録・置き場所・設定は端末の localStorage（`ken-house2078-v1`）に保存。

## そうさ
- iPad: 左の丸で歩く／なぞって見まわす／物をタップ
- PC: WASD・マウス、E=つかう、F=もつ、G=なげる、Space=ジャンプ、C=しゃがむ

## ファイル
- `app.js` … `src/` をまとめたもの（直接は編集しない）
- 描画の軽さ: 影・反射・three.js の照明は使わず、`core.js` の `LU`（10の明かり）を頂点ごとに計算する。まどの外は `outside.js` の `drawWindow` が小さな絵に ときどき描いて貼る（外階段では直接描画）
- `src/room.js` 部屋・照明・試着室・お風呂・274階廊下＆外階段、`items.js` つくえの小物、`furniture.js` 家具・トイレ・キッチン・試着室/お風呂/外階段の設備、`outside.js` 夜景・天気・花火
- `src/act.js` 歩く・持つ・置く、`game.js` しかけ全部、`ui.js` カード画面、`data.js` 図鑑の中身、`calc.js` 電卓、`audio.js` 音（すべて計算で合成＋浴室残響・山びこエコー）
- `src/core.js` … 「お絵かき ⇄ 本物」を切りかえる材質（`uPaint`）
- `tools/` … `build.sh`（app.js を作る）、`make_textures.py`（木目と絵の補正）、`make_font.py`、`make_voice.py`＋`voice_lines.py`（ずんだもんの声）

作り直し: `npm i three@0.188 esbuild` → `NM=./node_modules sh tools/build.sh`。画面に新しい漢字を足したら `make_font.py` も。

## クレジット
声: VOICEVOX:ずんだもん ／ フォント: M PLUS Rounded 1c（SIL Open Font License 1.1）／ 3D: three.js（MIT）／ 絵: けんちゃん
