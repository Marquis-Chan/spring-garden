# タッチであそぼ！どうぶつ王国

[English](README.md) · [中文](README.zh-CN.md) · **日本語**

**二歳の子のためのオープンワールドって、どんな世界だろう？**

マウスをまだうまく握れない娘も、スペースキーでお日さまを呼び戻せました。公園で追いかけた光はゲームのホタルに。画面におもちゃを差し出した日、動物たちの世界に女の子が仲間入りしました。

動物が大好きな **2歳ごろのお子さん** と一緒に遊べる、無料の動物ゲームです。広告はありません。登録もインストールも不要です。

**[▶ わたしの番！](https://marquis-chan.github.io/spring-garden/)**　地図の左下にいる女の子をタップするか、スペースキーを長押しして、星を追いかけよう。短く押すと昼と夜が切り替わります。シャボン玉を吹いたり、星の上で跳ねたり。左上の本で遊び方を選べます。

**[▶ 自由に探検](https://marquis-chan.github.io/spring-garden/explore/)**　地図から動物たちだけの世界へ。

[地図で動物を選ぶ](https://marquis-chan.github.io/spring-garden/map/ja/) · [ダウンロード · わたしの番！](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden.html) · [ダウンロード · 自由に探検](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden-explore.html)

[更新にまつわる父の小さな話](https://marquis-chan.github.io/spring-garden/map/ja/#memories)

[![池や牧場から氷の海まで広がる、どうぶつ王国の全体地図。タップして遊ぶ](docs/map/atlas.jpg)](https://marquis-chan.github.io/spring-garden/)

## 「ほら、夜にできたよ！」

2歳ごろの「じぶんでやる！」という気持ちを大切にしたくて、キーボードでいちばん長いキーを、小さな手のために選びました。

地図を開いたら、お子さんに**スペースキー**を押してもらってください。空が暗くなります。もう一度押すと、またお日さまが顔を出します。

池のシャボン玉をひとつタップしたら、あとはお子さんの番。**スペースキー**を押すと、カエルがもう一度ぴょん！ 子パンダがシーソーに乗ったら、同じキーでぎっこん、ばったん。まだマウスが使えなくても、自分の手で遊べます。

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
<summary><strong>おわりに · 娘のために、コードで動物たちの遊園地を作りました</strong></summary>

最初は、娘のためにちょっと草花を植えてあげたかっただけなんです。

まさか、あとからゾウまで引っ越してくるとは。

当時、娘は草花が大好きでした。そこで、小さな指でちょんちょんと触って遊べる庭を作りました。このゲームの最初の名前は『はるのにわ』でした。

やがて娘はゾウを覚え、いろんな動物を知っていきました。娘に新しい友だちができるたびに、僕は「この子も庭に呼べないかな？」と考えるようになりました。

そうやって庭の仲間が増えるうちに、森ができ、草原が広がり、とうとう海までできました。

遊びのきっかけになった、娘とのちょっとした思い出もあります。

ある日、娘と動物園に行くと、ちょうど飼育員さんがカバの歯を磨いていました。娘はすっかり夢中で、いつまでもじっと見ていました。

それから、家で娘が歯みがきを嫌がると、「カバさんのまね、してみようか？」と声をかけるようになりました。

すると、にっこり笑って、大きくあーん。

そんなわけで、ゲームのカバにも歯ブラシを一本。

シーソーも、すべり台も。娘が毎日の暮らしの中で見つけた小さな楽しみが、こうしてゲームの中の遊びになっています。

このどうぶつ王国がどこまで大きくなるのか、僕にもわかりません。きっと、娘が次に何を好きになるか次第です。

二歳の娘は、もしかしたら世界でも指折りの小さなバイブコーディング仲間かもしれません。娘が願いごとをして、僕が AI に伝えます。何も言わず、星の上で何度も跳ねているだけの日もあります。

大きくなって、あのクリスマスを忘れていても大丈夫。あの日の光を、いつでも帰ってこられる小道にしておいたよ。

[更新にまつわる父の小さな話](https://marquis-chan.github.io/spring-garden/map/ja/#memories)

**娘が少しずつ世界を知っていく。その世界を、僕も少しずつ、娘の遊び場にしています。**

新米パパより

</details>
