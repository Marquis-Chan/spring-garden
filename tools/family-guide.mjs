import {storyAlbum} from './album.mjs';
import {addEditions} from './editions.mjs';
import fs from 'node:fs';
import path from 'node:path';

const base = 'https://marquis-chan.github.io/spring-garden/';
const repo = 'https://github.com/Marquis-Chan/spring-garden';
const download = repo + '/releases/latest/download/spring-garden.html';

// 坐标按全景图的百分比标记，路牌放在动物旁边的空地上。
const stops = [
  ['ranch', 16, 22, '小羊', 'Lamb', 'こひつじ'],
  ['bamboo', 34, 18, '大熊猫', 'Pandas', 'パンダ'],
  ['grove', 25, 44, '松鼠', 'Squirrel', 'リス'],
  ['pond', 12, 54, '小青蛙', 'Frog', 'カエル'],
  ['orchard', 24, 87, '小兔子', 'Bunny', 'ウサギ'],
  ['asia', 40, 36, '老虎', 'Tiger', 'トラ'],
  ['savanna', 38, 74, '大象', 'Elephant', 'ゾウ'],
  ['eucalyptus', 49, 33, '考拉', 'Koala', 'コアラ'],
  ['river', 51, 74, '河马', 'Hippo', 'カバ'],
  ['rainforest', 61, 29, '巨嘴鸟', 'Toucan', 'オオハシ'],
  ['coast', 64, 55, '企鹅', 'Penguins', 'ペンギン'],
  ['ice', 75, 66, '北极熊', 'Polar bear', 'シロクマ'],
  ['ocean', 87, 45, '蓝鲸', 'Whale', 'クジラ']
];

const stories = [
  ['pond',
    ['荷叶旁的青蛙和水面上的彩色泡泡', 'A frog and a shimmering bubble by the lily pads', 'ハスの葉のそばにいるカエルと、池に浮かぶシャボン玉'],
    ['“这颗泡泡，谁来顶？”', '“Who can pop that bubble?”', '「シャボン玉、だれがわるかな？」'],
    ['点一下水面上的彩色泡泡。看，小青蛙跳起来了！', 'Tap the bubble on the pond. Watch the frog leap up and pop it!', '池のシャボン玉をタップ。ほら、カエルがぴょーん！']],
  ['bamboo',
    ['熊猫宝宝坐上竹林里的跷跷板', 'A panda cub on the seesaw in the bamboo grove', '竹やぶでシーソーに乗る子パンダ'],
    ['“谁坐这头，谁坐那头？”', '“Who’s on the other end?”', '「はんたいがわには、だれが乗る？」'],
    ['点点跷跷板，等熊猫宝宝爬上去。一起喊，一上一下！', 'Tap the seesaw and wait for the panda cub to climb on. Up, down, up, down!', 'シーソーをタップして、子パンダが乗るのを待ってみよう。ぎっこん、ばったん！']],
  ['coast',
    ['两只企鹅和潮池边的小螃蟹', 'Two penguins and a crab by a tide pool', 'ペンギンが2羽と、潮だまりの小さなカニ'],
    ['“企鹅旁边还藏着谁？”', '“Who’s hiding by the penguins?”', '「ペンギンのそばに、だれかいるよ？」'],
    ['点点石头围着的小水洼，找找小螃蟹。', 'Tap the little pool between the rocks and look for a pair of tiny claws.', '岩のあいだの水たまりをタップ。小さなカニ、見つかるかな？']]
];

const languages = [
  {lang:'en', label:'English', locale:'en_US', dir:'', readme:'', index:1,
    title:'Tap &amp; Play Animal Kingdom | Free animal game for toddlers around age 2',
    description:'Pop bubbles with a frog or join a panda cub on the seesaw. Pick an animal on the map to play together. No ads, sign-up or installation.',
    alt:'Animal Kingdom from the frog pond to the ocean'},
  {lang:'zh-CN', label:'中文', locale:'zh_CN', dir:'zh/', readme:'/blob/main/README.zh-CN.md', index:0,
    title:'点点动物王国｜陪 2 岁宝宝玩的免费动物小游戏',
    description:'点一下彩色泡泡，看青蛙跳起来把它顶破。再去竹林，陪熊猫宝宝玩跷跷板。和孩子一起逛 13 个动物家园，听动物叫，看雨雪和昼夜变化。免费在线玩，无广告，不用注册，也能下载离线玩。',
    alt:'从青蛙池塘到蓝鲸出没的海底，动物王国全景图'},
  {lang:'ja', label:'日本語', locale:'ja_JP', dir:'ja/', readme:'/blob/main/README.ja.md', index:2,
    title:'タッチであそぼ！どうぶつ王国｜2歳ごろから親子で遊べる無料の動物ゲーム',
    description:'カエルとシャボン玉をわったり、子パンダとシーソーに乗ったり。地図から好きな動物を選んで、親子で13の場所を探検しよう。広告なし、登録不要。オフラインでも遊べます。',
    alt:'カエルの池からクジラの海まで、どうぶつ王国の全体地図'}
];

function metadata({locale, alt, title, description}, url) {
  const image = base + 'map/atlas.jpg';
  return `<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${locale}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="2240">
<meta property="og:image:height" content="1176">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image:alt" content="${alt}">`;
}

// 地图首页固定使用英文。旧英文地址复用同一套内容，保留已分享的链接。
function guide(language, directory = language.dir) {
  const t = (...variants) => {
    const text = variants[language.index];
    if (!text) throw Error('Missing translation for ' + language.lang + ': ' + variants[0]);
    return text;
  };
  const local = directory ? '../' : './';
  const play = local + '../';
  const name = t('点点动物王国', 'Tap &amp; Play Animal Kingdom',
    '<span class="name-part">タッチであそぼ！</span><span class="name-part">どうぶつ王国</span>');
  const url = base + 'map/' + language.dir;
  const links = languages.map(({lang, dir, label}) =>
    lang === language.lang ? `<span aria-current="page">${label}</span>` :
    `<a href="${local}${dir}" hreflang="${lang}" lang="${lang}">${label}</a>`).join('\n');
  const alternates = languages.map(({lang, dir}) =>
    `<link rel="alternate" hreflang="${lang}" href="${base}map/${dir}">`).join('\n');
  const pins = stops.map(([id, x, y, ...labels]) =>
    `<a class="pin" style="left:${x}%;top:${y}%" href="${play}#visit-${id}">${t(...labels)}</a>`).join('\n');
  const photos = stories.map(([id, alt, question, hint]) =>
    `<a class="story" href="${play}#visit-${id}">
      <img src="${local}${id}.jpg" width="900" height="720" loading="lazy" alt="${t(...alt)}">
      <h3>${t(...question)}</h3><p>${t(...hint)}</p>
    </a>`).join('\n');
  return `<!doctype html>
<html lang="${language.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${metadata(language, url)}
${alternates}
<link rel="alternate" hreflang="x-default" href="${base}map/">
<link rel="stylesheet" href="${local}guide.css">
</head>
<body>
<header>
  <a class="brand" href="${play}">
    <svg viewBox="0 0 64 54" width="48" height="41" aria-hidden="true">
      <path d="M7 26C1 7 22-1 29 12h6C44-2 62 8 57 26c14 31-64 31-50 0Z" fill="#8dbe69" stroke="#2c5b45" stroke-width="3"/>
      <g fill="#203f32"><circle cx="18" cy="19" r="4"/><circle cx="46" cy="19" r="4"/></g>
      <path d="M24 29q8 9 16 0" fill="none" stroke="#203f32" stroke-width="3" stroke-linecap="round"/>
      <path d="M12 31h4m32 0h4" stroke="#ffc594" stroke-width="5" stroke-linecap="round"/>
    </svg><span>${name}</span>
  </a>
  <nav aria-label="${t('语言', 'Language', '言語')}">${links}</nav>
  <a class="download" href="${download}">${t('离线下载', 'Download', 'ダウンロード')}</a>
</header>
<main>
  <section class="intro">
    <h1>${t('今天，先去找<em>谁</em>玩？','Who shall we <em>visit</em> first?', '<em>だれ</em>に会いに行く？')}</h1>
    <p>${t('陪 2 岁左右的孩子，逛一逛动物王国。','A little animal world to explore with your two-year-old.', '2歳ごろのお子さんと一緒に、どうぶつ王国をおさんぽ。')}</p>
    <a class="play" href="${play}"><svg aria-hidden="true" width="18" height="20" viewBox="0 0 18 20"><path fill="currentColor" d="M2 3q0-3 3-2l12 8q2 1 0 2L5 19q-3 1-3-2Z"/></svg>${t('轮到我啦！','My Turn!','わたしの番！')}</a>
    <p class="second-play"><a href="${play}explore/">${t('自在探索 · 只和动物玩','Free Explore · Animals only','自由に探検 · 動物たちだけの世界')} →</a></p>
    <small>${t('免费玩 · 无广告 · 不用注册或安装','Free to play · No ads, sign-up or installation', '無料・広告なし・登録もインストールも不要')}</small>
  </section>
  <section class="atlas" aria-label="${t('选择动物','Choose an animal', '動物を選ぶ')}">
    <div class="instructions"><span>${t('点动物名字，直接去它家','Tap a name to visit an animal', '名前をタップして会いに行こう')}</span>
    <span class="swipe">${t('左右滑动看全图','Swipe to explore', '横にスワイプ')} ↔</span></div>
    <div class="scroll" tabindex="0" role="group" aria-label="${t('动物王国全景地图','Animal Kingdom map', 'どうぶつ王国の地図')}">
      <div class="world">
        <img src="${local}atlas.jpg" alt="${t('从牧场、竹林到冰岸和海底的 13 个场景','All 13 habitats, from the farm to the ocean', '牧場から竹やぶ、氷の海まで、13の場所が並ぶ地図')}" width="2240" height="1176">
        ${pins}
      </div>
    </div>
  </section>
  <section class="note little-hands">
    <h2>${t("关于空格键", "How we ended up using the space bar", "スペースキーを使うようになったわけ")}</h2>
    <p>${t("这个游戏最早是给她玩鼠标的。做着做着，发现她毕竟才两岁，鼠标还不太会用，倒是特别喜欢按空格键切换白天和黑夜。", "I originally made the game for her to use the mouse. But she’s two and still getting the hang of it. What she really enjoys is pressing Space to switch between day and night.", "初めは娘がマウスで遊べるように作りました。でも、まだ二歳でマウスには慣れていません。気に入ったのは、スペースキーで昼と夜を切り替えることでした。")}</p>
    <p>${t("于是又把一些小游戏改了下。比如在池塘，我帮她点一下泡泡，后面她自己按空格键，青蛙就可以接着跳。熊猫坐上跷跷板之后，她也可以直接按空格键跟熊猫玩。", "So I changed a few games. I can tap a bubble at the pond and she can press Space to make the frog jump again. Once a panda cub is on the seesaw, she can use the same key to play with it.", "そこで、いくつかの遊びも変えました。池で僕が一度泡を押すと、次からは娘がスペースキーを押すたびにカエルが跳びます。子パンダがシーソーに乗ったあとも、同じキーで一緒に遊べます。")}</p>
  </section>
  <section class="ideas">
    <h2>${t('第一站，不妨这样问','Three questions to start with', 'こんなふうに話しかけてみよう')}</h2>
    <div class="photos">${photos}</div>
  </section>
  <section class="note">
    <h2>${t('还想再玩一次？','One more time?', '「もういっかい！」')}</h2>
    <p>${t('这里没有分数，也不用过关。宝宝想让青蛙再跳一次，就在池塘多待一会儿。要回家了？点一下太阳，和小动物们道声晚安。','There are no scores or levels. If your little one wants to watch the frog jump again, stay by the pond. Ready to head home? Tap the sun and say goodnight to the animals.', '点数を競ったり、ステージをクリアしたりする必要はありません。「もういっかい！」の声が聞こえたら、池でもう少し遊んでいきましょう。そろそろ帰る時間になったら、太陽をタップ。動物たちに「おやすみなさい」。')}</p>
    <a href="${play}">${t('一起去逛逛','Start exploring', 'いっしょに遊ぶ')} →</a>
    <details><summary>${t('没网也能玩吗？','Can we play offline?', 'オフラインでも遊べますか？')}</summary>
    <p><a href="${download}">${t('下载《轮到我啦！》','Download My Turn!','「わたしの番！」をダウンロード')}</a> · <a href="${repo}/releases/latest/download/spring-garden-explore.html">${t('下载自在探索版','Download Free Explore','自由に探検をダウンロード')}</a></p>
    <p>${t('可以。提前','Yes. ', 'はい。インターネットにつながっているうちに')}${t('下载离线版','Download the game', 'ゲームをダウンロード')}${t('，用支持 WebGL 2 的浏览器打开下载的 HTML 文件。若设备无法启动 3D，可以联网试试',' while online. Open the saved HTML file in a browser with WebGL 2. If 3D won’t start, try the online ', 'しておき、保存した HTML ファイルを WebGL 2 対応のブラウザで開いてください。3D 版が起動しない場合は、オンラインの')}<a href="${play}classic/">${t('经典 2D 版','2D edition', 'クラシック版（2D）')}</a>${t('。','.', 'もお試しください。')}</p></details>
    <p><a href="#memories">${t("按版本看这些玩法的来历", "Why I added these features", "遊びを作ったきっかけを読む")} ↓</a></p>
    <details id="dad-note">
    <summary>${t("给女儿做了个动物王国", "Making an animal game for my daughter", "娘に作ったどうぶつ王国")}</summary>
    <p>${t("最开始给女儿做的是个小花园，所以项目一直叫 Spring Garden。后来加的动物越来越多，也就慢慢做成了现在这个动物王国。", "I started with a little garden for my daughter. That’s why the project is still called Spring Garden. I kept adding animals and it gradually became Animal Kingdom.", "最初に娘に作ったのは小さな庭で、今もプロジェクト名は Spring Garden です。少しずつ動物が増えて、今のどうぶつ王国になりました。")}</p>
    <p>${t("这次整理游戏的更新记录，顺带也把当时为什么会做这些功能，回忆了一下。", "While going through the updates, I tried to remember why I’d added each of these activities.", "今回、更新履歴を整理しながら、どうしてそれぞれの遊びを作ったのかも振り返ってみました。")}</p>
    <p>${t("比如女儿两岁那年的圣诞节，商场用投影灯在地上投了很多星星。她学着小兔子的样子，在上面跳跳跳，玩得很开心。于是就想把这个也做进去。最早是她在前面跳，后面跟了三只兔兔。做完一看，三只兔兔看着有点呆，又把后面两只换成了小猫和小狗。", "The Christmas she was two, a projector at a shopping mall cast stars all over the floor. She had a great time hopping on them like a rabbit. I made a game with three rabbits hopping behind her. When I saw them in a row, they looked a bit stiff, so I swapped the last two for a cat and a dog.", "例えば、娘が二歳のときのクリスマス。ショッピングモールの床にたくさんの星が映し出されていました。その上で娘がウサギのまねをして楽しそうに跳ねていたので、ゲームにも入れました。初めは後ろにウサギが三匹。並べてみると少し単調で、後ろの二匹は猫と犬に変えました。")}</p>
    <p>${t("萤火虫也是投影灯。家附近的公园里有个萤火虫投影灯，她经常会跑过去跳跳跳。", "The fireflies also came from a projector, this time in the park near home. She likes running over and jumping among those lights.", "ホタルもライトで映した光です。家の近くの公園にあって、娘はそこに走っていって跳ねるのが好きです。")}</p>
    <p>${t("还有个我觉得蛮有意思的事情。她有时候会把自己手里的玩具递到电脑屏幕前，说“一起玩”。后面就在游戏里面加个小女孩，让她可以跟猴子一起玩滑滑梯，跟熊猫一起玩跷跷板。", "One thing I found particularly interesting was that she’d sometimes hold a toy up to the computer screen and say, “Let’s play together.” That’s part of why I added a little girl who can take turns with the monkey on the slide and join the panda on the seesaw.", "面白いなと思ったのは、娘がときどき画面におもちゃを差し出して「一緒に遊ぼう」と言うことです。それで女の子も加えて、おサルさんとすべり台で遊んだり、子パンダとシーソーに乗ったりできるようにしました。")}</p>
    <p>${t("有些事情刚好又反过来。牧场有个给小鸡撒谷子的互动，做这个互动的时候，女儿已经从画画书、音乐书里认识了牧场。2027 年元旦，带她去了趟鸡舍，她自己抓了米去喂小鸡。这个事情也一并记在牧场那次更新里了。", "With the chicks, things happened in a different order. She already knew farms from her drawing book and musical books when I added feeding the chicks. On New Year’s Day 2027, she went into a chicken coop and fed the chicks rice herself. I’ve added that later memory to the farm update.", "ひよこの餌やりは順番が逆でした。ゲームを作ったとき、娘はお絵描きの本や音の出る本で牧場を知っていました。そのあと、2027年の元日に鶏小屋で自分でお米をつかんでひよこにあげました。これも牧場の更新のところに書き足しました。")}</p>
    <p>${t("比如跷跷板，我想的是让女儿跟熊猫玩，她想的却是让两只熊猫一起玩。她许个愿，我跟 AI 说一下，没一会儿也就做出来了。这么算起来，女儿两岁就用上了 Vibe Coding。", "I had pictured my daughter playing on the seesaw with a panda. She wanted the two pandas to play together. She tells me what she’d like, I pass it on to AI, and before long it’s in the game. I suppose she got her start with vibe coding at two.", "シーソーは娘とパンダが一緒に遊ぶつもりで作ったのですが、娘のほうはパンダ二匹で遊んでほしかったそうです。娘の希望を僕が AI に伝えると、ほどなくゲームに加わります。そう考えると、娘はもう二歳でバイブコーディングを始めていたのかもしれません。")}</p>
    </details>
  </section>
  ${storyAlbum(language.lang)}
</main>
<footer><span>${name}</span><a href="${repo}${language.readme}">${t('在 GitHub 查看源码','Source on GitHub', 'GitHub で見る')} ↗</a></footer>
</body>
</html>
`;
}

// 仅在线版识别地图链接。等游戏首帧就绪后复用原有的场景按钮，不影响离线包。
function visitHabitat() {
  const match = /^#visit-([a-z]+)$/.exec(location.hash);
  const button = match && document.getElementById('enter-' + match[1]);
  if (!button || !button.matches('#places .waymark')) return;
  const game = document.getElementById('pond');
  if (game.classList.contains('ready')) return button.click();
  const observer = new MutationObserver(() => {
    if (game.classList.contains('ready')) {
      observer.disconnect();
      button.click();
    }
  });
  observer.observe(game, {attributes:true, attributeFilter:['class']});
}

export function publishGuide(root, output, game, explore) {
  const dir = path.join(output, 'map');
  fs.mkdirSync(dir, {recursive:true});
  for (const file of ['atlas.jpg', 'guide.css', ...stories.map(([id]) => id + '.jpg')]) {
    fs.copyFileSync(path.join(root, 'docs/map', file), path.join(dir, file));
  }
  for (const [id] of stops) {
    if (!game.includes(`id="enter-${id}"`)) throw Error('Missing habitat button: ' + id);
  }
  for (const language of languages) {
    fs.mkdirSync(path.join(dir, language.dir), {recursive:true});
    fs.writeFileSync(path.join(dir, language.dir, 'index.html'), guide(language));
  }
  const english = languages.find(language => language.lang === 'en');
  fs.mkdirSync(path.join(dir, 'en'), {recursive:true});
  fs.writeFileSync(path.join(dir, 'en/index.html'), guide(english, 'en/'));
  const head = /<title>[^<]*<\/title>\s*<meta name="description"[^>]*>/;
  for (const [together,html,folder] of [[true,game,''],[false,explore,'explore/']]) {
    if (!head.test(html) || !html.includes('</body>')) throw Error('Check game template before publishing');
    const title = together ? 'My Turn!' : 'Free Explore';
    const description = together
      ? 'Pick a habitat on the world map to meet a little friend. Blow bubbles, exchange gifts and hop on stars together across 13 animal habitats.'
      : 'Explore 13 animal habitats at your own pace. Visit the frog pond, the pandas and the penguins.';
    const online = addEditions(html,together)
      .replace(head, () => metadata({...english,title:'Tap &amp; Play Animal Kingdom | '+title,description}, base+folder).replace('<title>', '<title lang="en">'))
      .replace('</body>', () => `<script>(${visitHabitat.toString()})();</script></body>`);
    if (!online.includes('id="editions-dialog"') || together !== online.includes('clay-friend')) throw Error('Unexpected edition '+folder);
    fs.mkdirSync(path.join(output,folder),{recursive:true});
    fs.writeFileSync(path.join(output,folder,'index.html'),online);
  }
  return languages.map(({dir}) => base + 'map/' + dir);
}
