# 更新记录 · Changelog

## [v0.7.2](https://github.com/Marquis-Chan/spring-garden/releases/tag/v0.7.2) · 星星带路 / Follow the star

**[轮到我啦！ · My Turn!](https://marquis-chan.github.io/spring-garden/)**

小女孩穿着果园里的条纹毛衣，在大地图左下角向你招手。点她，或按住空格，跟着她送出的小星星去找动物。回到地图再试试，看看这回星星会飞到哪里。

从小女孩身上拖动也能逛地图。轻按空格照常切换昼夜。想自己选地方，直接点路牌或底栏就好。

Look for the girl in the striped sweater at the bottom left of the map. Tap her or hold Space to follow her star to an animal home. Drag to explore, or tap Space to switch between day and night.

**[自在探索 · Free Explore](https://marquis-chan.github.io/spring-garden/explore/)**

喜欢只和动物玩的孩子，仍然可以从左上角的小书切换到「自在探索」。

For an animals-only adventure, choose Free Explore from the book at the top left.

离线游玩 / Offline play
- `spring-garden.html` · 轮到我啦！ / My Turn!
- `spring-garden-explore.html` · 自在探索 / Free Explore

## [v0.7.1](https://github.com/Marquis-Chan/spring-garden/releases/tag/v0.7.1) · 轮到我啦！ / My Turn!

**[轮到我啦！ · My Turn!](https://marquis-chan.github.io/spring-garden/)**

打开就能看到整张动物王国地图。点一个想去的地方，小女孩就会在那里等你。点她，或者按住空格再松开，就可以一起玩。

**[自在探索 · Free Explore](https://marquis-chan.github.io/spring-garden/explore/)**

喜欢自己找动物，也可以从同一张地图出发。点左上角的小书随时换玩法。带地点的分享链接仍会直接打开对应场景。

Both games now start on the world map. Choose a habitat to meet the little girl in My Turn!, or visit the animals on your own in Free Explore. Links to individual habitats still take you straight there.

- `spring-garden.html` — 轮到我啦！ / My Turn!
- `spring-garden-explore.html` — 自在探索 / Free Explore

## [v0.7.0](https://github.com/Marquis-Chan/spring-garden/releases/tag/v0.7.0) · 两种玩法 / Two ways to play

**[小伙伴同行 · Play Together](https://marquis-chan.github.io/spring-garden/)**

和小女孩从果园出发。点她，或按住空格再松开，邀请她一起玩。试试吹泡泡、滑滑梯、给小螃蟹送贝壳。点左上方的小兔星星，和动物排着队跳星星。

**[自在探索 · Free Explore](https://marquis-chan.github.io/spring-garden/explore/)**

从大地图出发，直接找动物玩，画面中没有小女孩。两种玩法都能看到热气球、戴红帽的雪人和下雪时排队回红谷仓的动物。改善了螃蟹走路和企鹅转身时的碰撞。

点左上角的小书切换玩法。离线玩请下载下方对应的 HTML，分别保存即可。

Start in the orchard with a little friend, or open the world map to play with just the animals. Use the book at the top left to switch. Both editions include hot air balloons, a snowy barn homecoming and more room for crabs and penguins on the beach.

- `spring-garden.html` — 小伙伴同行 / Play Together
- `spring-garden-explore.html` — 自在探索 / Free Explore

## [v0.6.6](https://github.com/Marquis-Chan/spring-garden/releases/tag/v0.6.6) · 河马送你一圈爱心 / A ring of hearts from the hippo

想让还不识字的孩子也能看懂动物的回应。这一版给 17 处互动加了爱心、音符或星星。去[河岸](https://marquis-chan.github.io/spring-garden/#visit-river)帮河马刷牙，每刷满 5 趟就会冒出一圈 8 颗爱心。到[果园](https://marquis-chan.github.io/spring-garden/#visit-orchard)拿起逗猫棒，小猫每扑中 3 次，头顶就飘出 3 个音符。青蛙还会像以前一样，每顶破 3 个泡泡就呱呱叫。

调整了多种动物的脸型、眼神、眨眼和睡姿。留意小猫追着草穗转动的眼睛，也可以看看北极熊睡着后弯弯的眼皮。

Children can now spot a heart, a star or a musical note after 17 different interactions. Brush the hippo’s teeth for five strokes to see eight hearts. Three successful pounces bring three notes above the cat. Watch how the cat follows the toy with its eyes and how the polar bear closes its eyes to sleep.

- 本地 372 项自动测试通过。离线版在浏览器中逐次核对了刷牙、逗猫的触发时机和图案数量。经典版保持不变。
- [本版代码差异](https://github.com/Marquis-Chan/spring-garden/compare/v0.6.5...v0.6.6) · [部署记录](https://github.com/Marquis-Chan/spring-garden/actions/workflows/pages.yml) · [发布日期、线上验收与离线下载](https://github.com/Marquis-Chan/spring-garden/releases/tag/v0.6.6)

## [v0.6.5](https://github.com/Marquis-Chan/spring-garden/releases/tag/v0.6.5) · 小兔的眼神 / More expressive rabbits

在[林缘](https://marquis-chan.github.io/spring-garden/#visit-grove)看看小兔抬头听动静，再去[果园](https://marquis-chan.github.io/spring-garden/#visit-orchard)按空格切换昼夜。为了让孩子更容易看出小兔在听还是在睡，这一版重新雕了脸颊、鼻子和耳朵，添了细胡须。小兔会眨眼，睡着时合上眼睛，醒来时眼里又有了亮光。

Watch the rabbit lift its head to listen in the grove. In the orchard, press Space to see the two rabbits close their eyes at night and wake up in the morning. All three have new faces, fine whiskers and a more natural blink.

- 本地验证通过 356 项自动测试，并在浏览器中检查了三只兔子的点击反应和果园的昼夜变化。经典版保持不变。
- [本版代码差异](https://github.com/Marquis-Chan/spring-garden/compare/v0.6.4...v0.6.5) · [部署记录](https://github.com/Marquis-Chan/spring-garden/actions/workflows/pages.yml) · [发布日期、线上验收与离线下载](https://github.com/Marquis-Chan/spring-garden/releases/tag/v0.6.5)

## [v0.6.4](https://github.com/Marquis-Chan/spring-garden/releases/tag/v0.6.4) · 更长的散步路线 / More room to roam

13 个场景里的动物有了更大的活动空间。长颈鹿和鲨鱼沿更长的路线转弯，雨林里的猴子会剥香蕉，下雪时还能遇见挥手的小雪人。354 项自动测试通过，[线上部署](https://github.com/Marquis-Chan/spring-garden/actions/runs/51941388433)与离线下载均已核验。

Animals roam farther across all 13 habitats. Follow the giraffe and the shark, watch a monkey peel a banana, or look for a snowman when it snows.

[更早版本与发布日期 · Earlier releases](https://github.com/Marquis-Chan/spring-garden/releases)
