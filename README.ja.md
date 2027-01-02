# タッチであそぼ！どうぶつ王国

[English](README.md) · [中文](README.zh-CN.md) · **日本語**

娘は動物が大好きで、僕のパソコンのマウスを動かしたり、あちこちクリックしたりするのも好きです。画面にちょっと変化があるだけで喜びます。それなら好きな動物を集めたゲームを作ってみようと思いました。

動物が大好きな **2歳ごろのお子さん** と一緒に遊べる、無料の動物ゲームです。広告はありません。登録もインストールも不要です。

**[▶ わたしの番！](https://marquis-chan.github.io/spring-garden/)**　地図の左下にいる女の子をタップするか、スペースキーを長押しして、星を追いかけよう。短く押すと昼と夜が切り替わります。シャボン玉を吹いたり、星の上で跳ねたり。左上の本で遊び方を選べます。

**[▶ 自由に探検](https://marquis-chan.github.io/spring-garden/explore/)**　地図から動物たちだけの世界へ。

[地図で動物を選ぶ](https://marquis-chan.github.io/spring-garden/map/ja/) · [ダウンロード · わたしの番！](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden.html) · [ダウンロード · 自由に探検](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden-explore.html)

[遊びを作ったきっかけを読む](https://marquis-chan.github.io/spring-garden/map/ja/#memories)

[![池や牧場から氷の海まで広がる、どうぶつ王国の全体地図。タップして遊ぶ](docs/map/atlas.jpg)](https://marquis-chan.github.io/spring-garden/)

## スペースキーを使うようになったわけ

初めは娘がマウスで遊べるように作りました。でも、まだ二歳でマウスには慣れていません。気に入ったのは、スペースキーで昼と夜を切り替えることでした。

そこで、いくつかの遊びも変えました。池で僕が一度泡を押すと、次からは娘がスペースキーを押すたびにカエルが跳びます。子パンダがシーソーに乗ったあとも、同じキーで一緒に遊べます。

## だれに会いに行く？

お子さんが指さした写真をタップすると、その動物のところへ行けます。

[<img src="docs/map/pond.jpg" width="32%" alt="池でカエルとシャボン玉遊び">](https://marquis-chan.github.io/spring-garden/#visit-pond)
[<img src="docs/map/bamboo.jpg" width="32%" alt="子パンダとシーソー遊び">](https://marquis-chan.github.io/spring-garden/#visit-bamboo)
[<img src="docs/map/coast.jpg" width="32%" alt="ペンギンのそばでカニ探し">](https://marquis-chan.github.io/spring-garden/#visit-coast)

- **[カエルの池](https://marquis-chan.github.io/spring-garden/#visit-pond)**　「カエルさん、なんて鳴くの？」カエルをタップして、一緒に鳴きまねしてみよう。
- **[パンダの竹やぶ](https://marquis-chan.github.io/spring-garden/#visit-bamboo)**　「こっちが下がると、あっちはどうなる？」シーソーをタップして、子パンダが乗るのを待ってみよう。
- **[ペンギンの浜辺](https://marquis-chan.github.io/spring-garden/#visit-coast)**　「岩のそばにかくれているのは、だあれ？」水たまりをタップして、小さなカニを探してみよう。

地図を指で動かしたり、画面下の絵をタップしたりして、**13の場所** を自由に探検できます。雨や雪を降らせることも。点数も制限時間もないので、お子さんのペースでどうぞ。帰るときは太陽をタップして、動物たちに「おやすみなさい」。

## お出かけ先でも遊べます

出発前に [`spring-garden.html` を保存](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden.html) してください。音もすべて入っているので、このファイルをブラウザで開けば、ネットにつながっていなくても遊べます。

3D 版には WebGL 2 対応のブラウザが必要です。起動しない場合は、ハードウェア アクセラレーションを有効にした Chrome または Edge でお試しください。[クラシック版（2D）](https://marquis-chan.github.io/spring-garden/classic/) もオンラインで遊べます。

[更新履歴](https://github.com/Marquis-Chan/spring-garden/releases) · [クラシック版 v0.2.1](https://github.com/Marquis-Chan/spring-garden/releases/tag/v0.2.1)

## 一緒に庭を育てませんか？

会ってみたい動物や遊びのアイデアを [Issues](https://github.com/Marquis-Chan/spring-garden/issues) で教えてください。プルリクエストも歓迎します。3D 版のソースコード、録音素材、テストは [animal-kingdom/](animal-kingdom/) にあります。オフライン版のビルドには Node.js 24 を使います。

```sh
cd animal-kingdom
npm ci --ignore-scripts
npm test
npm run build
```

出力先は `animal-kingdom/轮到我啦！.html` と `animal-kingdom/动物王国.html` です。クラシック版のソースはリポジトリ直下にあります。[サイトのビルドスクリプト](tools/build-site.mjs) で両方のゲーム、クラシック版と [3言語の地図](tools/family-guide.mjs) を GitHub Pages 用にまとめます。

独自のコードとアートは [MIT ライセンス](LICENSE) です。録音素材にはそれぞれのライセンスが適用されます。再利用の際は [どうぶつ王国](animal-kingdom/THIRD_PARTY_NOTICES.md) または [クラシック版](THIRD_PARTY_NOTICES.md) のクレジットをご確認ください。

<details>
<summary><strong>娘に作ったどうぶつ王国</strong></summary>

最初に娘に作ったのは小さな庭で、今もプロジェクト名は Spring Garden です。少しずつ動物が増えて、今のどうぶつ王国になりました。

今回、更新履歴を整理しながら、どうしてそれぞれの遊びを作ったのかも振り返ってみました。

例えば、娘が二歳のときのクリスマス。ショッピングモールの床にたくさんの星が映し出されていました。その上で娘がウサギのまねをして楽しそうに跳ねていたので、ゲームにも入れました。初めは後ろにウサギが三匹。並べてみると少し単調で、後ろの二匹は猫と犬に変えました。

ホタルもライトで映した光です。家の近くの公園にあって、娘はそこに走っていって跳ねるのが好きです。

面白いなと思ったのは、娘がときどき画面におもちゃを差し出して「一緒に遊ぼう」と言うことです。それで女の子も加えて、おサルさんとすべり台で遊んだり、子パンダとシーソーに乗ったりできるようにしました。

ひよこの餌やりは順番が逆でした。ゲームを作ったとき、娘はお絵描きの本や音の出る本で牧場を知っていました。そのあと、2027年の元日に鶏小屋で自分でお米をつかんでひよこにあげました。これも牧場の更新のところに書き足しました。

シーソーは娘とパンダが一緒に遊ぶつもりで作ったのですが、娘のほうはパンダ二匹で遊んでほしかったそうです。娘の希望を僕が AI に伝えると、ほどなくゲームに加わります。そう考えると、娘はもう二歳でバイブコーディングを始めていたのかもしれません。

[遊びを作ったきっかけを読む](https://marquis-chan.github.io/spring-garden/map/ja/#memories)

</details>
