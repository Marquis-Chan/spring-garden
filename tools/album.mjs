import fs from 'node:fs';

// 地图和各语言的手记共用同一份版本故事。读者先看到最近的一篇，可按标题展开旧故事。
export const memories = JSON.parse(fs.readFileSync(new URL('../docs/map/memories.json', import.meta.url), 'utf8'));
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function storyAlbum(language) {
  const lang = language.split('-')[0];
  const title = {"zh":"游戏更新随记","en":"Notes on the updates","ja":"更新の覚え書き"}[lang];
  const intro = {"zh":"把当时为什么会做这些玩法，按版本记了一下。点标题可以展开。","en":"I’ve put my reasons for adding these features under the corresponding versions. Open a title to read more.","ja":"それぞれの遊びを作ったきっかけを、バージョンごとにまとめました。見出しを押すと読めます。"}[lang];
  const entries = memories.slice().reverse().map(({id,version,...texts}, index) => {
    const [heading, body] = texts[lang];
    return `<details id="memory-${id}"${index === 0 ? ' open' : ''}>
      <summary><span>${version}</span> ${escape(heading)}</summary>
      ${body.split('\n\n').map(text => `<p>${escape(text)}</p>`).join('')}
    </details>`;
  });
  return `<section id="memories" class="note" aria-labelledby="album-title">
    <h2 id="album-title">${title}</h2>
    <p>${intro}</p>
    ${entries.join('\n    ')}
  </section>`;
}
