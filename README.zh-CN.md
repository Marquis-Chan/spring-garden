# 点点动物王国

[English](README.md) · **中文** · [日本語](README.ja.md)

最早做这个游戏，主要是因为女儿很喜欢小动物，另外也很喜欢坐在我的电脑前面，拿着鼠标乱晃乱点。只要画面上有点反馈，她就很开心。于是就想着，能不能给她做个小游戏，把她喜欢的这些小动物都放进去。

这是一个给 **2 岁左右、喜欢动物的孩子** 和家长一起玩的免费小游戏。

**[▶ 轮到我啦！](https://marquis-chan.github.io/spring-garden/)**　点地图左下角的小女孩，或按住空格，跟着星星去找动物。轻按空格依旧切换昼夜。点左上角的小书可以换玩法。

**[▶ 自在探索](https://marquis-chan.github.io/spring-garden/explore/)**　不带人物，从大地图出发，只和动物们玩。

[在全景地图上选动物](https://marquis-chan.github.io/spring-garden/map/zh/)　·　[离线下载 · 轮到我啦！](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden.html) · [离线下载 · 自在探索](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden-explore.html)

无广告，不用注册或安装。没有分数，也不用闯关。

[按版本看这些玩法的来历](https://marquis-chan.github.io/spring-garden/map/zh/#memories)

[![动物王国全景图，点图开始玩。从左边的小池塘和牧场，一直逛到右边的冰岸和海底。](docs/map/atlas.jpg)](https://marquis-chan.github.io/spring-garden/)

## 关于空格键

这个游戏最早是给她玩鼠标的。做着做着，发现她毕竟才两岁，鼠标还不太会用，倒是特别喜欢按空格键切换白天和黑夜。

于是又把一些小游戏改了下。比如在池塘，我帮她点一下泡泡，后面她自己按空格键，青蛙就可以接着跳。熊猫坐上跷跷板之后，她也可以直接按空格键跟熊猫玩。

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
<summary><strong>给女儿做了个动物王国</strong></summary>

最开始给女儿做的是个小花园，所以项目一直叫 Spring Garden。后来加的动物越来越多，也就慢慢做成了现在这个动物王国。

这次整理游戏的更新记录，顺带也把当时为什么会做这些功能，回忆了一下。

比如女儿两岁那年的圣诞节，商场用投影灯在地上投了很多星星。她学着小兔子的样子，在上面跳跳跳，玩得很开心。于是就想把这个也做进去。最早是她在前面跳，后面跟了三只兔兔。做完一看，三只兔兔看着有点呆，又把后面两只换成了小猫和小狗。

萤火虫也是投影灯。家附近的公园里有个萤火虫投影灯，她经常会跑过去跳跳跳。

还有个我觉得蛮有意思的事情。她有时候会把自己手里的玩具递到电脑屏幕前，说“一起玩”。后面就在游戏里面加个小女孩，让她可以跟猴子一起玩滑滑梯，跟熊猫一起玩跷跷板。

有些事情刚好又反过来。牧场有个给小鸡撒谷子的互动，做这个互动的时候，女儿已经从画画书、音乐书里认识了牧场。2027 年元旦，带她去了趟鸡舍，她自己抓了米去喂小鸡。这个事情也一并记在牧场那次更新里了。

这么看，或许我两岁的女儿也是最早用上 Vibe Coding 的那一批人之一。她只要许个愿，说希望这个游戏怎么改会更好玩，我跟 AI 说一下，不一会儿，AI 就把它做出来了。

[按版本看这些玩法的来历](https://marquis-chan.github.io/spring-garden/map/zh/#memories)

</details>
