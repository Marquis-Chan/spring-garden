# タッチであそぼ！どうぶつ王国

[English](README.md) · [中文](README.zh-CN.md) · **日本語**

**「ねえ、このシャボン玉にさわったら、どうなるかな？」**

カエルがぴょーんと飛び上がって、シャボン玉がぱちん！ 「もういっかい！」の声が聞こえたら、次のシャボン玉をタップしてみてください。

動物が大好きな **2歳ごろのお子さん** と一緒に遊べる、無料の動物ゲームです。広告はありません。登録もインストールも不要です。

**[▶ 今すぐ遊ぶ](https://marquis-chan.github.io/spring-garden/)** · [地図で動物を選ぶ](https://marquis-chan.github.io/spring-garden/map/ja/) · [オフライン版をダウンロード](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden.html)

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

出力先は `animal-kingdom/动物王国.html` です。クラシック版のソースはリポジトリ直下にあります。[サイトのビルドスクリプト](tools/build-site.mjs) で両方のゲームと [3言語の地図](tools/family-guide.mjs) を GitHub Pages 用にまとめます。

独自のコードとアートは [MIT ライセンス](LICENSE) です。録音素材にはそれぞれのライセンスが適用されます。再利用の際は [どうぶつ王国](animal-kingdom/THIRD_PARTY_NOTICES.md) または [クラシック版](THIRD_PARTY_NOTICES.md) のクレジットをご確認ください。

<details>
<summary><strong>パパのこぼれ話 · カバに歯ブラシがあるわけ</strong></summary>

『タッチであそぼ！どうぶつ王国』は、もともと僕が娘のために作った小さなおもちゃでした。

ある日、娘と動物園に行くと、ちょうど飼育員さんがカバの歯を磨いていました。大きな口をあーんと開けるカバに、娘はすっかり夢中。いつまでもじっと見ていました。

それから、家で娘が歯みがきを嫌がると、「カバさんのまね、してみようか？」と声をかけるようになりました。すると、にこっと笑って、大きくあーん。

そんなわけで、ゲームのカバにも歯ブラシを一本。

シーソーもすべり台も、娘の毎日の遊びから生まれました。娘が新しい動物を覚えるたびに、地図の中にその子の居場所を作ります。家に帰ってからも、新しいお友だちに会いに行けるように。

**娘が少しずつ世界を知っていく。その世界を、僕も少しずつ、娘の遊び場にしています。**

</details>
