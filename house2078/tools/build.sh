#!/bin/sh
# src/ をまとめて app.js を作る。  使い方: sh tools/build.sh（three と esbuild を入れたフォルダを NM で指定。例 NM=/tmp/work/node_modules）
cd "$(dirname "$0")/.." && "${NM:-node_modules}/.bin/esbuild" src/boot.js --bundle --minify --format=iife --target=safari15 --alias:three="${NM:-node_modules}/three" --outfile=app.js --log-level=warning && ls -la app.js
