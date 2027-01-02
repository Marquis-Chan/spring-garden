# Tap & Play Animal Kingdom

**English** · [中文](README.zh-CN.md) · [日本語](README.ja.md)

I started this game because my daughter loves animals and likes moving my mouse around and clicking on things. Even a small change on the screen makes her happy. I thought I could put the animals she likes into a game she could play that way.

I made this free animal game for **children around age two** and their grown-ups. No ads, accounts or installation. No scores or levels to beat.

**[▶ My Turn!](https://marquis-chan.github.io/spring-garden/)**　Tap the girl at the bottom left of the map or hold Space to follow her star. Tap Space to switch between day and night. Blow bubbles, give animals presents or hop on stars. Use the book at the top left to switch games.

**[▶ Free Explore](https://marquis-chan.github.io/spring-garden/explore/)**　Just you and the animals, starting on the world map.

[Pick an animal on the map](https://marquis-chan.github.io/spring-garden/map/) · [Offline · My Turn!](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden.html) · [Offline · Free Explore](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden-explore.html)

[Why I added these features](https://marquis-chan.github.io/spring-garden/map/#memories)

[![Tap to play. A panoramic view of Animal Kingdom from the pond and farm to the ice and ocean.](docs/map/atlas.jpg)](https://marquis-chan.github.io/spring-garden/)

## How we ended up using the space bar

I originally made the game for her to use the mouse. But she’s two and still getting the hang of it. What she really enjoys is pressing Space to switch between day and night.

So I changed a few games. I can tap a bubble at the pond and she can press Space to make the frog jump again. Once a panda cub is on the seesaw, she can use the same key to play with it.

## Who shall we visit first?

Let your child point to a picture. **Tap it to go straight there.**

[<img src="docs/map/pond.jpg" width="32%" alt="Pop bubbles with the frog at the pond">](https://marquis-chan.github.io/spring-garden/#visit-pond)
[<img src="docs/map/bamboo.jpg" width="32%" alt="Join a panda cub on the seesaw">](https://marquis-chan.github.io/spring-garden/#visit-bamboo)
[<img src="docs/map/coast.jpg" width="32%" alt="Find a crab by the penguins">](https://marquis-chan.github.io/spring-garden/#visit-coast)

- **[Frog pond](https://marquis-chan.github.io/spring-garden/#visit-pond)** — “What does a frog sound like?” Tap the frog and try copying its call together.
- **[Panda grove](https://marquis-chan.github.io/spring-garden/#visit-bamboo)** — “One end goes down. What happens to the other?” Tap the seesaw and watch a panda cub climb aboard.
- **[Penguin bay](https://marquis-chan.github.io/spring-garden/#visit-coast)** — “Who’s hiding by those rocks?” Tap the tide pool to find a crab.

Drag the map or tap the pictures along the bottom to explore **13 habitats**. Make it rain or snow. When it’s time to go, tap the sun and say goodnight to the animals.

## Taking it on a trip?

[Save `spring-garden.html`](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden.html) while you’re online. Open that one file in a browser to play offline, sounds included. Try it in airplane mode before you leave.

The 3D game needs WebGL 2. If it won’t start, try Chrome or Edge with hardware acceleration enabled, or [play the classic 2D game online](https://marquis-chan.github.io/spring-garden/classic/).

[Release notes](https://github.com/Marquis-Chan/spring-garden/releases) · [Download classic v0.2.1](https://github.com/Marquis-Chan/spring-garden/releases/tag/v0.2.1)

## Make the garden your own

[Suggest an animal or an interaction](https://github.com/Marquis-Chan/spring-garden/issues) or send a pull request. The 3D game, recordings and tests live in [animal-kingdom/](animal-kingdom/). To build the offline game, use Node.js 24.

```sh
cd animal-kingdom
npm ci --ignore-scripts
npm test
npm run build
```

The outputs are `animal-kingdom/轮到我啦！.html` (My Turn!) and `animal-kingdom/动物王国.html` (Free Explore). The classic source lives at the repository root. The [site builder](tools/build-site.mjs) packages both editions, the classic game and the [interactive map in three languages](tools/family-guide.mjs) for GitHub Pages.

Original code and art are [MIT licensed](LICENSE). Recordings have separate licenses. Check the credits for the edition you’re using before reusing audio from [Animal Kingdom](animal-kingdom/THIRD_PARTY_NOTICES.md) or the [classic game](THIRD_PARTY_NOTICES.md).

<details>
<summary><strong>Making an animal game for my daughter</strong></summary>

I started with a little garden for my daughter. That’s why the project is still called Spring Garden. I kept adding animals and it gradually became Animal Kingdom.

While going through the updates, I tried to remember why I’d added each of these activities.

The Christmas she was two, a projector at a shopping mall cast stars all over the floor. She had a great time hopping on them like a rabbit. I made a game with three rabbits hopping behind her. When I saw them in a row, they looked a bit stiff, so I swapped the last two for a cat and a dog.

The fireflies also came from a projector, this time in the park near home. She likes running over and jumping among those lights.

One thing I found particularly interesting was that she’d sometimes hold a toy up to the computer screen and say, “Let’s play together.” That’s part of why I added a little girl who can take turns with the monkey on the slide and join the panda on the seesaw.

With the chicks, things happened in a different order. She already knew farms from her drawing book and musical books when I added feeding the chicks. On New Year’s Day 2027, she went into a chicken coop and fed the chicks rice herself. I’ve added that later memory to the farm update.

I had pictured my daughter playing on the seesaw with a panda. She wanted the two pandas to play together. She tells me what she’d like, I pass it on to AI, and before long it’s in the game. I suppose she got her start with vibe coding at two.

[Why I added these features](https://marquis-chan.github.io/spring-garden/map/#memories)

</details>
