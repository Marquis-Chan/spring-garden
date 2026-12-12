import fs from 'node:fs';
import path from 'node:path';

const base = 'https://marquis-chan.github.io/spring-garden/';
const repo = 'https://github.com/Marquis-Chan/spring-garden';
const download = repo + '/releases/latest/download/spring-garden.html';

// 坐标按全景图的百分比标记，路牌放在动物旁边的空地上。
const stops = [
  ['ranch', 16, 22, '小羊', 'Lamb'],
  ['bamboo', 34, 18, '大熊猫', 'Pandas'],
  ['grove', 25, 44, '松鼠', 'Squirrel'],
  ['pond', 12, 54, '小青蛙', 'Frog'],
  ['orchard', 24, 87, '小兔子', 'Bunny'],
  ['asia', 40, 36, '老虎', 'Tiger'],
  ['savanna', 38, 74, '大象', 'Elephant'],
  ['eucalyptus', 49, 33, '考拉', 'Koala'],
  ['river', 51, 74, '河马', 'Hippo'],
  ['rainforest', 61, 29, '巨嘴鸟', 'Toucan'],
  ['coast', 64, 55, '企鹅', 'Penguins'],
  ['ice', 75, 66, '北极熊', 'Polar bear'],
  ['ocean', 87, 45, '蓝鲸', 'Whale']
];

const stories = [
  ['pond', '荷叶旁的青蛙和水面上的彩色泡泡', 'A frog and a shimmering bubble by the lily pads',
    '“这颗泡泡，谁来顶？”', '“Who can pop that bubble?”',
    '点一下水面上的彩色泡泡。看，小青蛙跳起来了！', 'Tap the bubble on the pond. Watch the frog leap up and pop it!'],
  ['bamboo', '熊猫宝宝坐上竹林里的跷跷板', 'A panda cub on the seesaw in the bamboo grove',
    '“谁坐这头，谁坐那头？”', '“Who’s on the other end?”',
    '点点跷跷板，等熊猫宝宝爬上去。一起喊，一上一下！', 'Tap the seesaw and wait for the panda cub to climb on. Up, down, up, down!'],
  ['coast', '两只企鹅和潮池边的小螃蟹', 'Two penguins and a crab by a tide pool',
    '“企鹅旁边还藏着谁？”', '“Who’s hiding by the penguins?”',
    '点点石头围着的小水洼，找找小螃蟹。', 'Tap the little pool between the rocks and look for a pair of tiny claws.']
];

function metadata(en, url, title, description) {
  const image = base + 'map/atlas.jpg';
  const alt = en ? 'Animal Kingdom from the frog pond to the ocean' : '从青蛙池塘到蓝鲸出没的海底，动物王国全景图';
  return `<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${en ? 'en_US' : 'zh_CN'}">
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

const title = '春日小花园 · 动物王国｜陪 2 岁宝宝玩的免费动物小游戏';
const description = '点一下彩色泡泡，看青蛙跳起来把它顶破。再去竹林，陪熊猫宝宝玩跷跷板。和孩子一起逛 13 个动物家园，听动物叫，看雨雪和昼夜变化。免费在线玩，无广告，不用注册，也能下载离线玩。';

function guide(en) {
  const t = (zh, english) => en ? english : zh;
  const local = en ? '../' : './';
  const play = local + '../';
  const name = t('春日小花园', 'Spring Garden');
  const url = base + 'map/' + (en ? 'en/' : '');
  const pins = stops.map(([id, x, y, zh, english]) =>
    `<a class="pin" style="left:${x}%;top:${y}%" href="${play}#visit-${id}">${t(zh, english)}</a>`).join('\n');
  const photos = stories.map(([id, zhAlt, enAlt, zhQ, enQ, zhHint, enHint]) =>
    `<a class="story" href="${play}#visit-${id}">
      <img src="${local}${id}.jpg" width="900" height="720" loading="lazy" alt="${t(zhAlt, enAlt)}">
      <h3>${t(zhQ, enQ)}</h3><p>${t(zhHint, enHint)}</p>
    </a>`).join('\n');
  return `<!doctype html>
<html lang="${t('zh-CN', 'en')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${metadata(en, url, t('动物王国全景地图｜陪 2 岁宝宝玩的免费动物小游戏', 'Spring Garden · A free animal game for toddlers around age 2'),
  t(description, 'Pop bubbles with a frog or join a panda cub on the seesaw. Pick an animal on the map to play together. No ads, sign-up or installation.'))}
<link rel="alternate" hreflang="zh-CN" href="${base}map/">
<link rel="alternate" hreflang="en" href="${base}map/en/">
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
    </svg>${name}
  </a>
  <nav><a href="${en ? '../' : 'en/'}" lang="${t('en','zh-CN')}">${t('English','中文')}</a>
    <a href="${download}">${t('离线下载','Download')}</a>
  </nav>
</header>
<main>
  <section class="intro">
    <h1>${t('今天，先去找<em>谁</em>玩？','Who shall we <em>visit</em> first?')}</h1>
    <p>${t('陪 2 岁左右的孩子，逛一逛动物王国。','A little animal world to explore with your two-year-old.')}</p>
    <a class="play" href="${play}"><svg aria-hidden="true" width="18" height="20" viewBox="0 0 18 20"><path fill="currentColor" d="M2 3q0-3 3-2l12 8q2 1 0 2L5 19q-3 1-3-2Z"/></svg>${t('进入动物王国','Play Animal Kingdom')}</a>
    <small>${t('免费玩 · 无广告 · 不用注册或安装','Free to play · No ads, sign-up or installation')}</small>
  </section>
  <section class="atlas" aria-label="${t('选择动物','Choose an animal')}">
    <div class="instructions"><span>${t('点动物名字，直接去它家','Tap a name to visit an animal')}</span>
    <span class="swipe">${t('左右滑动看全图','Swipe to explore')} ↔</span></div>
    <div class="scroll" tabindex="0" role="group" aria-label="${t('动物王国全景地图','Animal Kingdom map')}">
      <div class="world">
        <img src="${local}atlas.jpg" alt="${t('从牧场、竹林到冰岸和海底的 13 个场景','All 13 habitats, from the farm to the ocean')}" width="2240" height="1176">
        ${pins}
      </div>
    </div>
  </section>
  <section class="ideas">
    <h2>${t('第一站，不妨这样问','Three questions to start with')}</h2>
    <div class="photos">${photos}</div>
  </section>
  <section class="note">
    <h2>${t('还想再玩一次？','One more time?')}</h2>
    <p>${t('这里没有分数，也不用过关。宝宝想让青蛙再跳一次，就在池塘多待一会儿。要回家了？点一下太阳，和小动物们道声晚安。','There are no scores or levels. If your little one wants to watch the frog jump again, stay by the pond. Ready to head home? Tap the sun and say goodnight to the animals.')}</p>
    <a href="${play}">${t('一起去逛逛','Start exploring')} →</a>
    <details><summary>${t('没网也能玩吗？','Can we play offline?')}</summary>
    <p>${t('可以。提前','Yes. ')}<a href="${download}">${t('下载离线版','Download the game')}</a>${t('，用支持 WebGL 2 的浏览器打开下载的 HTML 文件。若设备无法启动 3D，可以联网试试',' while online. Open the saved HTML file in a browser with WebGL 2. If 3D won’t start, try the online ')}<a href="${play}classic/">${t('经典 2D 版','2D edition')}</a>${t('。','.')}</p></details>
  </section>
</main>
<footer><span>${name} · ${t('动物王国','Animal Kingdom')}</span><a href="${repo}${en ? '/blob/main/README.en.md' : ''}">${t('在 GitHub 查看源码','Source on GitHub')} ↗</a></footer>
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

export function publishGuide(root, output, game) {
  const dir = path.join(output, 'map');
  fs.mkdirSync(path.join(dir, 'en'), {recursive:true});
  for (const file of ['atlas.jpg', 'guide.css', ...stories.map(([id]) => id + '.jpg')]) {
    fs.copyFileSync(path.join(root, 'docs/map', file), path.join(dir, file));
  }
  for (const [id] of stops) {
    if (!game.includes(`id="enter-${id}"`)) throw Error('Missing habitat button: ' + id);
  }
  fs.writeFileSync(path.join(dir, 'index.html'), guide(false));
  fs.writeFileSync(path.join(dir, 'en/index.html'), guide(true));
  const head = /<title>[^<]*<\/title>\s*<meta name="description"[^>]*>/;
  if (!head.test(game) || !game.includes('</body>')) throw Error('Check game template before publishing');
  const online = game.replace(head, () => metadata(false, base, title, description))
    .replace('</body>', () => `<script>(${visitHabitat.toString()})();</script></body>`);
  fs.writeFileSync(path.join(output, 'index.html'), online);
}
