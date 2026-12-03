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
| 二丁目 呑ませバトル | games/nomase | three.js製。ソースは dev/nomase(build.mjs で1ファイルに書き出し) |
| 二丁目終電ダッシュ | games/shuuden | React(CDN)製の1ファイル |
| 二丁目ギリギリ瓶ビール | games/bin | 素のJavaScript+canvasの1ファイル(ライブラリなし) |
| 二丁目 店子ラッシュ | games/miseko | 素のJavaScript+canvas(ドット絵)の1ファイル(ライブラリなし) |
| 新宿ゲイライフ双六 | games/sugoroku | three.js製。ソースは dev/sugoroku(build.mjs で1ファイルに書き出し) |
