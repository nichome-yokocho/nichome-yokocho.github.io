# タイトル画像(images/keyart/*.png)

ドット絵の背景(320×180)を3倍に拡大し、ロゴを重ねて 960×540 のPNGを書き出す。

    cd dev/keyart
    npm install @fontsource/dela-gothic-one @fontsource/dotgothic16 esbuild   # 人の絵は dev/sugoroku の pix.js を使う(three も要る)
    npx esbuild scenes.js --bundle --format=iife --outfile=bundle.js
    python3 -m http.server 8766 &
    python3 shoot.py nomase shuuden bin miseko sugoroku   # out_<id>.png ができる → images/keyart/<id>.png へ

シーンの絵は scenes.js の SCENES、タイトル文字は LOGO を直す。
