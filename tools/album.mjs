import fs from 'node:fs';

// 地图和各语言的手记共用同一份版本故事。读者先看到最近的一篇，可按标题展开旧故事。
export const memories = JSON.parse(fs.readFileSync(new URL('../docs/map/memories.json', import.meta.url), 'utf8'));
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function storyAlbum(language) {
  const lang = language.split('-')[0];
  const title = {zh:'陪她长大的更新记录', en:'Growing up, one update at a time', ja:'娘と育つ、更新の記録'}[lang];
  const intro = {
    zh:'她在公园里追过的光、举给长颈鹿的那根树枝，都在这里。点开一个标题，看看游戏更新以前发生的小事。',
    en:'A patch of light in the park. A branch held up to a giraffe. Open a title to read the memory behind an update.',
    ja:'公園で追いかけた光。キリンに差し出した枝。見出しを開くと、ゲームになる前の小さな出来事が読めます。'
  }[lang];
  const entries = memories.slice().reverse().map(({id,version,...texts}, index) => {
    const [heading, body] = texts[lang];
    return `<details id="memory-${id}"${index === 0 ? ' open' : ''}>
      <summary><span>${version}</span> ${escape(heading)}</summary>
      <p>${escape(body)}</p>
    </details>`;
  });
  return `<section id="memories" class="note" aria-labelledby="album-title">
    <h2 id="album-title">${title}</h2>
    <p>${intro}</p>
    ${entries.join('\n    ')}
  </section>`;
}
