# タイトル画像(images/keyart/*.png、960×540、文字なしのゲーム中のイメージ)

## ドット絵の3本(終電ダッシュ・瓶ビール・店子ラッシュ)
ドット絵の背景(320×180)を3倍に拡大して書き出す。

    cd dev/keyart
    npm install @fontsource/dela-gothic-one @fontsource/dotgothic16 esbuild   # 人の絵は dev/sugoroku の pix.js を使う(three も要る)
    npx esbuild scenes.js --bundle --format=iife --outfile=bundle.js
    python3 -m http.server 8766 &
    python3 shoot.py shuuden bin miseko   # out_<id>.png → images/keyart/<id>.png

絵は scenes.js の SCENES を直す(render(id, true) でロゴ付きにもできる)。

## 3Dの2本(呑ませろ・すごろく)
本物のゲームを「撮影用ビルド」で動かして撮る(公開用のファイルは変えない)。
- 呑ませろ:`cd dev/nomase && cp ../keyart/nomase_photo.mjs _pb.mjs && node _pb.mjs && rm _pb.mjs` → /tmp/nphoto に撮影用ページ。
  /tmp/nphoto を 8767 番で配信し、`nomase_shoot.py '<撮影JSON>'`(nomase_stage.js で人の位置・投げる物・カメラを決める)。
  使った撮影JSON:{"name":"x","ps":1.8,"rs":1.6,"fov":55,"clock":22,"pos":[[-3.6,-4.4,0.5],[3.6,-3.4,-2.3],[-2.2,3.0,3.0],[3.4,14,3.14]],"cam":[0.1,2.7,-10.5],"look":[0.1,1.0,6],"throws":[[3,0,"rocket"],[0,1,"beer"],[1,0,"highball"],[2,1,"tequila"]],"adv":[0.22,0.1,0.08,0.16],"snap":[600]}
- すごろく:`cd dev/sugoroku && cp ../keyart/sugoroku_photo.mjs _pb.mjs && node _pb.mjs && rm _pb.mjs` → /tmp/sphoto。8769 番で配信し、
  `sugoroku_shoot.py '[{"name":"f","nodes":[142,10,70,143],"aunt":0,"off":[[0,0],[0,0],[-0.3,0],[0,0]],"from":[46.1,4.7,39.6],"look":[45.5,1.7,19]}]'`
撮った画像は16:9に切り抜いて960×540に縮める。
