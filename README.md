# 二丁目ファイト横丁

新宿二丁目が舞台のブラウザゲームをまとめたサイトです(GitHub Pagesで公開)。

## フォルダ
- `index.html` … 横丁のトップ(ゲーム一覧・お知らせ)
- `games/<ゲーム名>/index.html` … 各ゲーム本体(1ファイルで動く)
- `rules/<ゲーム名>.html` … 各ゲームのルール

## 更新のしかた
- **ゲームを直したとき**:`games/<ゲーム名>/index.html` を新しいファイルに差し替え、`index.html` の `NEWS` にお知らせを1行足す
- **新しいゲームを足すとき**:`games/<新しい名前>/index.html` と `rules/<新しい名前>.html` を置き、`index.html` の `GAMES` に1行足す(「準備中」の行は差し替えてもよい)
- 変更をGitHubに上げると、数分でサイトに反映されます

## 収録ゲーム
| ゲーム | フォルダ | 元データ |
|---|---|---|
| 呑ませろ！二丁目アルコール大乱闘 | games/nomase | three.js製。ソースは dev/nomase(build.mjs で1ファイルに書き出し) |
| 間に合え！終電ダッシュ | games/shuuden | React(CDN)製の1ファイル |
| あふれたら負け！ギリギリ瓶ビール | games/bin | 素のJavaScript+canvasの1ファイル(ライブラリなし) |
| てんてこ舞い！店子ラッシュ | games/miseko | 素のJavaScript+canvas(ドット絵)の1ファイル(ライブラリなし) |
| 大迷宮！新宿レインボーすごろく | games/sugoroku | three.js製。ソースは dev/sugoroku(build.mjs で1ファイルに書き出し) |
