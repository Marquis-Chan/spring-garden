# Tap & Play Animal Kingdom

**English** · [中文](README.zh-CN.md) · [日本語](README.ja.md)

**What would an open world for a two-year-old look like?**

My daughter was still learning to hold a mouse, but she could bring the sun back with the space bar. Lights in the park became fireflies in the game. Then she held a toy up to the screen, and a little girl joined the animal kingdom.

I made this free animal game for **children around age two** and their grown-ups. No ads, accounts or installation. No scores or levels to beat.

**[▶ My Turn!](https://marquis-chan.github.io/spring-garden/)**　Tap the girl at the bottom left of the map or hold Space to follow her star. Tap Space to switch between day and night. Blow bubbles, give animals presents or hop on stars. Use the book at the top left to switch games.

**[▶ Free Explore](https://marquis-chan.github.io/spring-garden/explore/)**　Just you and the animals, starting on the world map.

[Pick an animal on the map](https://marquis-chan.github.io/spring-garden/map/) · [Offline · My Turn!](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden.html) · [Offline · Free Explore](https://github.com/Marquis-Chan/spring-garden/releases/latest/download/spring-garden-explore.html)

[Read the stories behind the updates](https://marquis-chan.github.io/spring-garden/map/#memories)

[![Tap to play. A panoramic view of Animal Kingdom from the pond and farm to the ice and ocean.](docs/map/atlas.jpg)](https://marquis-chan.github.io/spring-garden/)

## “I made it nighttime!”

At two, “By myself!” can be half the fun. That’s why I saved the longest key on the keyboard for little hands.

On the map, let your child press **Space**. The sun sets. One more press brings it back.

Now tap a bubble at the pond, then let your child press **Space** to make the frog jump again. Start the panda seesaw and the same key tips the board. You can put the mouse down and let them take the lead.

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
<summary><strong>A dad’s note · I built my daughter an animal playground with code</strong></summary>

All I wanted to do at first was plant a few flowers for my daughter.

Who knew an elephant would move in?

Back then, she loved flowers and plants. So I made her a little garden she could explore with a tap of her finger. That’s where the game got its first name, Spring Garden.

Then she learned about elephants, and soon she was getting to know all sorts of animals. With each new friend, I found myself wondering, “Could we invite this one into the garden, too?”

As more animals moved in, the garden grew. Soon there were forests, grasslands and even an ocean.

Some of the things you can do here have little stories of their own.

One day at the zoo, we happened to catch a keeper brushing a hippo’s teeth. My daughter was fascinated. She stood there watching for the longest time.

Back home, whenever she didn’t want to brush her teeth, we’d ask, “Shall we do it like the hippo?”

She’d grin and open wide.

And that’s how the hippo in this game got a toothbrush.

The seesaw, the slide… so much of what you can play with here comes from the little things that make her happy every day.

I have no idea how big this little kingdom will get. I suppose that depends on what she falls in love with next.

At two, she might be one of the youngest people to try vibe coding. She makes a wish and I tell AI about it. Sometimes she says nothing at all. She just keeps hopping from star to star.

When you grow up, you might not remember that Christmas. That’s all right. I made those lights into a path you can always come back to.

[Read the stories behind the updates](https://marquis-chan.github.io/spring-garden/map/#memories)

**Little by little, she discovers the world. And little by little, I turn it into a place she can play.**

— A first-time dad

</details>
