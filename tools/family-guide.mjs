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
    <h2>${t(
      '“是我把天变黑的！”',
      '“I made it nighttime!”',
      '「ほら、夜にできたよ！」')}</h2>
    <p>${t(
      '“我自己来！”两岁左右的孩子，有时就想亲手试一试。于是，我把键盘上最长的那颗键留给了小手。',
      'At two, “By myself!” can be half the fun. That’s why I saved the longest key on the keyboard for little hands.',
      '2歳ごろの「じぶんでやる！」という気持ちを大切にしたくて、キーボードでいちばん長いキーを、小さな手のために選びました。')}</p>
    <p>${t(
      '在地图上，让孩子按一下<kbd>空格键</kbd>，天就黑了。再按一下，太阳又出来了。',
      'On the map, let your child press <kbd>Space</kbd>. The sun sets. One more press brings it back.',
      '地図を開いたら、お子さんに<kbd>スペースキー</kbd>を押してもらってください。空が暗くなります。もう一度押すと、またお日さまが顔を出します。')}</p>
    <p>${t(
      '到了池塘，你先点一下泡泡，接下来就交给孩子。按一下<kbd>空格键</kbd>，青蛙就再跳一次。等熊猫宝宝坐上跷跷板，再按同一颗键，跷跷板就动了。哪怕还握不稳鼠标，孩子也能感受到那份得意——“看，是我让它动的！”',
      'Now tap a bubble at the pond, then let your child press <kbd>Space</kbd> to make the frog jump again. Start the panda seesaw and the same key tips the board. You can put the mouse down and let them take the lead.',
      '池のシャボン玉をひとつタップしたら、あとはお子さんの番。<kbd>スペースキー</kbd>を押すと、カエルがもう一度ぴょん！ 子パンダがシーソーに乗ったら、同じキーでぎっこん、ばったん。まだマウスが使えなくても、自分の手で遊べます。')}</p>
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
    <p><a href="#memories">${t("读爸爸的版本故事", "Read the stories behind the updates", "更新にまつわる父の小さな話")} ↓</a></p>
    <details id="dad-note">
      <summary>${t(
        '写在最后 · 我用代码，给女儿建了一座动物游乐园',
        'A dad’s note · I built my daughter an animal playground with code',
        'おわりに · 娘のために、コードで動物たちの遊園地を作りました')}</summary>
      <p>${t(
        '最开始，我只想给女儿种点花花草草。',
        'All I wanted to do at first was plant a few flowers for my daughter.',
        '最初は、娘のためにちょっと草花を植えてあげたかっただけなんです。')}</p>
      <p>${t(
        '谁能想到，后来连大象都住进来了。',
        'Who knew an elephant would move in?',
        'まさか、あとからゾウまで引っ越してくるとは。')}</p>
      <p>${t(
        '那时候，女儿很喜欢花花草草。于是，我给她做了一个可以用小手点一点、玩一玩的小花园。那也是这个游戏最初的名字——《春日小花园》。',
        'Back then, she loved flowers and plants. So I made her a little garden she could explore with a tap of her finger. That’s where the game got its first name, Spring Garden.',
        '当時、娘は草花が大好きでした。そこで、小さな指でちょんちょんと触って遊べる庭を作りました。このゲームの最初の名前は『はるのにわ』でした。')}</p>
      <p>${t(
        '后来，她开始认识大象，认识越来越多的小动物。每当她认识一个新朋友，我就想着，能不能也把它请到小花园里来？',
        'Then she learned about elephants, and soon she was getting to know all sorts of animals. With each new friend, I found myself wondering, “Could we invite this one into the garden, too?”',
        'やがて娘はゾウを覚え、いろんな動物を知っていきました。娘に新しい友だちができるたびに、僕は「この子も庭に呼べないかな？」と考えるようになりました。')}</p>
      <p>${t(
        '就这样，小花园慢慢住进了越来越多的动物，也渐渐有了森林、草原和海洋。',
        'As more animals moved in, the garden grew. Soon there were forests, grasslands and even an ocean.',
        'そうやって庭の仲間が増えるうちに、森ができ、草原が広がり、とうとう海までできました。')}</p>
      <p>${t(
        '游戏里还有一些小小的互动，藏着我们生活里的故事。',
        'Some of the things you can do here have little stories of their own.',
        '遊びのきっかけになった、娘とのちょっとした思い出もあります。')}</p>
      <p>${t(
        '有一次带女儿去动物园，恰好看到饲养员在给河马刷牙。她觉得特别有趣，站在那里看了好久好久。',
        'One day at the zoo, we happened to catch a keeper brushing a hippo’s teeth. My daughter was fascinated. She stood there watching for the longest time.',
        'ある日、娘と動物園に行くと、ちょうど飼育員さんがカバの歯を磨いていました。娘はすっかり夢中で、いつまでもじっと見ていました。')}</p>
      <p>${t(
        '后来，每当她不愿意刷牙时，我们就会问她：“咱们学学河马，好不好？”',
        'Back home, whenever she didn’t want to brush her teeth, we’d ask, “Shall we do it like the hippo?”',
        'それから、家で娘が歯みがきを嫌がると、「カバさんのまね、してみようか？」と声をかけるようになりました。')}</p>
      <p>${t(
        '她便开心地把嘴巴张得大大的。',
        'She’d grin and open wide.',
        'すると、にっこり笑って、大きくあーん。')}</p>
      <p>${t(
        '于是，游戏里的河马也有了一把牙刷。',
        'And that’s how the hippo in this game got a toothbrush.',
        'そんなわけで、ゲームのカバにも歯ブラシを一本。')}</p>
      <p>${t(
        '还有跷跷板、滑滑梯……许多这样的玩法，都来自她平日里的小小快乐。',
        'The seesaw, the slide… so much of what you can play with here comes from the little things that make her happy every day.',
        'シーソーも、すべり台も。娘が毎日の暮らしの中で見つけた小さな楽しみが、こうしてゲームの中の遊びになっています。')}</p>
      <p>${t(
        '说起来，我也不知道这座动物王国最后会有多大。大概还得看她接下来，又会喜欢上什么。',
        'I have no idea how big this little kingdom will get. I suppose that depends on what she falls in love with next.',
        'このどうぶつ王国がどこまで大きくなるのか、僕にもわかりません。きっと、娘が次に何を好きになるか次第です。')}</p>
      <p>${t("也许，两岁的她已经是最早用上 Vibe Coding 的小朋友之一。她负责许愿，我负责把愿望说给 AI 听。有时她一句也没说，只是在一片星光里跳了又跳。", "At two, she might be one of the youngest people to try vibe coding. She makes a wish and I tell AI about it. Sometimes she says nothing at all. She just keeps hopping from star to star.", "二歳の娘は、もしかしたら世界でも指折りの小さなバイブコーディング仲間かもしれません。娘が願いごとをして、僕が AI に伝えます。何も言わず、星の上で何度も跳ねているだけの日もあります。")}</p>
      <p>${t("等有一天你长大了，要是已经忘记那个圣诞节，没关系。爸爸把那天的星光，做成了一条随时可以回来的小路。", "When you grow up, you might not remember that Christmas. That’s all right. I made those lights into a path you can always come back to.", "大きくなって、あのクリスマスを忘れていても大丈夫。あの日の光を、いつでも帰ってこられる小道にしておいたよ。")}</p>
      <p class="closing">${t(
        '她在一点点认识这个世界，而我，在一点点把这个世界做给她玩。',
        'Little by little, she discovers the world. And little by little, I turn it into a place she can play.',
        '娘が少しずつ世界を知っていく。その世界を、僕も少しずつ、娘の遊び場にしています。')}</p>
      <p>${t(
        '—— 一个初为人父的爸爸',
        '— A first-time dad',
        '新米パパより')}</p>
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
