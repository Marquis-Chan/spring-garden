# 点点动物王国

[English](README.md) · **中文** · [日本語](README.ja.md)

**如果两岁的小朋友也能拥有一个开放世界，它会是什么样子？**

女儿还握不稳鼠标，却会用空格把太阳叫回来。她在公园里追过的光，成了游戏里的萤火虫。她递给屏幕的玩具，让这座动物王国里多了一个小女孩。

这是一个给 **2 岁左右、喜欢动物的孩子** 和家长一起玩的免费小游戏。

**[▶ 轮到我啦！](https://marquis-chan.github.io/spring-garden/)**　点地图左下角的小女孩，或按住空格，跟着星星去找动物。轻按空格依旧切换昼夜。点左上角的小书可以换玩法。

**[▶ 自在探索](https://marquis-chan.github.io/spring-garden/explore/)**　不带人物，从大地图出发，只和动物们玩。

[在全景地图上选动物](https://marquis-chan.github.io/spring-garden/map/zh/)　·　[离线下载 · 轮到我啦！](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden.html) · [离线下载 · 自在探索](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden-explore.html)

无广告，不用注册或安装。没有分数，也不用闯关。

[读爸爸的版本故事](https://marquis-chan.github.io/spring-garden/map/zh/#memories)

[![动物王国全景图，点图开始玩。从左边的小池塘和牧场，一直逛到右边的冰岸和海底。](docs/map/atlas.jpg)](https://marquis-chan.github.io/spring-garden/)

## “是我把天变黑的！”

“我自己来！”两岁左右的孩子，有时就想亲手试一试。于是，我把键盘上最长的那颗键留给了小手。

在地图上，让孩子按一下**空格键**，天就黑了。再按一下，太阳又出来了。

到了池塘，你先点一下泡泡，接下来就交给孩子。按一下**空格键**，青蛙就再跳一次。等熊猫宝宝坐上跷跷板，再按同一颗键，跷跷板就动了。哪怕还握不稳鼠标，孩子也能感受到那份得意——“看，是我让它动的！”

## 今天，先去找谁玩？

可以让孩子指一指，**点下面的图片**就能直接去找它。

[<img src="docs/map/pond.jpg" width="32%" alt="去池塘，和小青蛙一起顶泡泡">](https://marquis-chan.github.io/spring-garden/#visit-pond)
[<img src="docs/map/bamboo.jpg" width="32%" alt="去竹林，陪熊猫宝宝玩跷跷板">](https://marquis-chan.github.io/spring-garden/#visit-bamboo)
[<img src="docs/map/coast.jpg" width="32%" alt="去企鹅湾，在石头边找螃蟹">](https://marquis-chan.github.io/spring-garden/#visit-coast)

- **[小青蛙](https://marquis-chan.github.io/spring-garden/#visit-pond)**　“听听看，它怎么叫？”点点青蛙，和孩子一起学一声。
- **[熊猫宝宝](https://marquis-chan.github.io/spring-garden/#visit-bamboo)**　“跷跷板这边低了，另一边呢？”点一下跷跷板，等熊猫宝宝坐上去。
- **[小企鹅](https://marquis-chan.github.io/spring-garden/#visit-coast)**　“石头旁边藏着谁？”点点小水洼，找找螃蟹。

游戏里有 **13 个场景**。拖动地图慢慢逛，也能点底部的小图标换地方。试着下一场雨、飘一会儿雪。玩够了，点一下太阳，和小动物们说晚安。

## 想带出门玩？

有网时[下载 `spring-garden.html`](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden.html)，用浏览器打开这个文件就能离线玩，声音也在里面。出门前可以先断网试一次。

3D 版需要支持 WebGL 2 的浏览器。如果打不开，试试启用硬件加速的 Chrome 或 Edge，或[在线玩经典 2D 版](https://marquis-chan.github.io/spring-garden/classic/)。

[查看更新记录](https://github.com/Marquis-Chan/spring-garden/releases) · [下载经典版 v0.2.1](https://github.com/Marquis-Chan/spring-garden/releases/tag/v0.2.1)

## 想一起改进小花园？

欢迎在 [Issues](https://github.com/Marquis-Chan/spring-garden/issues) 留下想见的动物、想玩的互动，也欢迎提交代码。新版源码、录音和测试在 [animal-kingdom/](animal-kingdom/)。使用 Node.js 24 构建离线版。

```sh
cd animal-kingdom
npm ci --ignore-scripts
npm test
npm run build
```

输出文件为 `animal-kingdom/轮到我啦！.html` 和 `animal-kingdom/动物王国.html`（自在探索）。仓库根目录保留经典版源码。[网站打包脚本](tools/build-site.mjs)会把两种玩法、经典版和[英中日三语互动地图](tools/family-guide.mjs)打包，交给 GitHub Pages 发布。

原创代码和美术采用 [MIT 许可](LICENSE)。录音各有许可，复用前请按版本核对[动物王国素材署名](animal-kingdom/THIRD_PARTY_NOTICES.md)或[经典版素材署名](THIRD_PARTY_NOTICES.md)。

<details>
<summary><strong>写在最后 · 我用代码，给女儿建了一座动物游乐园</strong></summary>

最开始，我只想给女儿种点花花草草。

谁能想到，后来连大象都住进来了。

那时候，女儿很喜欢花花草草。于是，我给她做了一个可以用小手点一点、玩一玩的小花园。那也是这个游戏最初的名字——《春日小花园》。

后来，她开始认识大象，认识越来越多的小动物。每当她认识一个新朋友，我就想着，能不能也把它请到小花园里来？

就这样，小花园慢慢住进了越来越多的动物，也渐渐有了森林、草原和海洋。

游戏里还有一些小小的互动，藏着我们生活里的故事。

有一次带女儿去动物园，恰好看到饲养员在给河马刷牙。她觉得特别有趣，站在那里看了好久好久。

后来，每当她不愿意刷牙时，我们就会问她：“咱们学学河马，好不好？”

她便开心地把嘴巴张得大大的。

于是，游戏里的河马也有了一把牙刷。

还有跷跷板、滑滑梯……许多这样的玩法，都来自她平日里的小小快乐。

说起来，我也不知道这座动物王国最后会有多大。大概还得看她接下来，又会喜欢上什么。

也许，两岁的她已经是最早用上 Vibe Coding 的小朋友之一。她负责许愿，我负责把愿望说给 AI 听。有时她一句也没说，只是在一片星光里跳了又跳。

等有一天你长大了，要是已经忘记那个圣诞节，没关系。爸爸把那天的星光，做成了一条随时可以回来的小路。

[读爸爸的版本故事](https://marquis-chan.github.io/spring-garden/map/zh/#memories)

**她在一点点认识这个世界，而我，在一点点把这个世界做给她玩。**

—— 一个初为人父的爸爸

</details>
