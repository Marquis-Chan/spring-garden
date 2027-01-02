import fs from 'node:fs';

// 地图和各语言的手记共用同一份版本故事。读者先看到最近的一篇，可按标题展开旧故事。
export const memories = JSON.parse(fs.readFileSync(new URL('../docs/map/memories.json', import.meta.url), 'utf8'));
// GitHub Release 的 published_at 以 UTC 保存。故事的补记日、提交日和本地电脑时区不参与换算。
export const releases = JSON.parse(fs.readFileSync(new URL('../docs/map/release-dates.json', import.meta.url), 'utf8'));
export function releaseDate(version) {
  const stamp = releases[version];
  if (!stamp || !stamp.endsWith('Z')) throw new Error(`Missing release timestamp for ${version}`);
  return new Date(Date.parse(stamp) + 8 * 3600000).toISOString().slice(0, 10);
}

const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function storyAlbum(language) {
  const lang = language.split('-')[0];
  const title = {"zh":"游戏更新随记","en":"Notes on the updates","ja":"更新の覚え書き"}[lang];
  const intro = {"zh":"把当时为什么会做这些玩法，按版本记了一下。日期是各版的发布日期，按北京时间计算。","en":"I’ve put my reasons for adding these features under the corresponding versions. Dates show when each version was released, in Beijing time.","ja":"それぞれの遊びを作ったきっかけを、バージョンごとにまとめました。日付は各バージョンの公開日（北京時間）です。"}[lang];
  const dateFormat = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : lang, {
    year: 'numeric', month: lang === 'en' ? 'short' : 'long', day: 'numeric', timeZone: 'Asia/Shanghai'
  });
  const time = version => `<time datetime="${releaseDate(version)}">${dateFormat.format(new Date(releases[version]))}</time>`;
  const indexTitle = {zh:'全部版本的发布日期（北京时间）',en:'All release dates (Beijing time)',ja:'全バージョンの公開日（北京時間）'}[lang];
  const index = Object.keys(releases).sort((a,b) => releases[b].localeCompare(releases[a])).map(version =>
    `<li><a href="https://github.com/Marquis-Chan/spring-garden/releases/tag/${version}">${version}</a>${time(version)}</li>`
  );
  const entries = memories.slice().reverse().map(({id,version,...texts}, index) => {
    const [heading, body] = texts[lang];
    return `<details id="memory-${id}"${index === 0 ? ' open' : ''}>
      <summary><span>${version}</span> <b>${escape(heading)}</b> ${time(version)}</summary>
      ${body.split('\n\n').map(text => `<p>${escape(text)}</p>`).join('')}
    </details>`;
  });
  return `<section id="memories" class="note" aria-labelledby="album-title">
    <h2 id="album-title">${title}</h2>
    <p>${intro}</p>
    ${entries.join('\n    ')}
  </section>
  <details id="release-dates" class="note">
    <summary>${indexTitle}</summary>
    <ul>${index.join('')}</ul>
  </details>`;
}
