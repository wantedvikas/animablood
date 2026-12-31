<p align="center"><img src="docs/logo.svg" alt="AnimaBlood logo: a letter A made of an artery with blood flowing through it" width="120"></p>

<h1 align="center">AnimaBlood</h1>

<p align="center">
  <b>An open animation studio for the web.</b><br>
  Draw something, animate it, make it react to taps, and put it on your site with a 42 KB player. The studio runs in your browser.
</p>

<p align="center">
  <a href="https://wantedvikas.github.io/animablood/"><img alt="Open the studio" src="https://img.shields.io/badge/studio-open-c1121f?style=for-the-badge"></a>
  <img alt="Account: none" src="https://img.shields.io/badge/account-none-17181c?style=for-the-badge">
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-17181c?style=for-the-badge"></a>
</p>
<p align="center">
  <img alt="Engine in Blood" src="https://img.shields.io/badge/engine-Blood-a11d1d">
  <img alt="Player: 42 KB gzipped" src="https://img.shields.io/badge/player-42%20KB%20gzipped-654ff0?logo=webassembly&logoColor=white">
  <img alt="No JavaScript dependencies" src="https://img.shields.io/badge/JS%20dependencies-none-5e5c58">
  <a href="https://x.com/vikasfrontend"><img alt="Follow @vikasfrontend on X" src="https://img.shields.io/badge/follow-%40vikasfrontend-000000?logo=x&logoColor=white"></a>
</p>

<p align="center"><img src="docs/octopus.gif" alt="A red octopus floating under the sea, its arms curling and its eyes blinking" width="640"><br><sub>Drawn, animated and exported as a GIF in AnimaBlood.</sub></p>

## Try it

Open **[wantedvikas.github.io/animablood](https://wantedvikas.github.io/animablood/)**. It starts with a dashboard you can take apart, and the octopus is in the File menu. Your work is kept in your browser, and you can save it to disk as a file.

<p align="center"><a href="https://wantedvikas.github.io/animablood/"><img src="docs/app.png" alt="The studio in Interact mode: a revenue dashboard on the artboard, layers on the left, inputs on the right, and a map of which animation leads to which below" width="860"></a></p>

- **Design.** Shapes, a pen with curves, a pencil, text, numbers that can count, and limbs that curl, sway and ripple. Import SVG artwork.
- **Animate.** Change a layer and it becomes a keyframe. Drag keyframes, shape the easing, make several animations.
- **Interact.** Connect animations with switches, triggers and taps, and blend between them. Layers can follow the pointer.
- **Export.** Website files, one self-contained page, a React snippet, video or GIF.

## Put it on a page

Export for "Website" and you get two files. Place them next to your page:

```html
<script type="module" src="animablood.js"></script>
<animablood-player src="octopus-character.art" label="An octopus that waves"></animablood-player>
```

Drive it from your own code:

```js
const player = document.querySelector('animablood-player')
player.fire('Wave')              // a trigger
player.set('Swimming', true)     // a switch
player.addEventListener('state', e => console.log(e.detail))
```

It stops when it is off screen, and settles instead of moving for people who ask for reduced motion.

## How big is the player?

Everything needed to play a file, gzipped (31 December 2026):

| Player | Size |
|---|---|
| **AnimaBlood** | **42 KB** |
| lottie-web 5.13.0, light build | 46 KB |
| @rive-app/canvas-lite 2.61.0 | 511 KB |
| @lottiefiles/dotlottie-web 0.86.0 | 523 KB |
| @rive-app/canvas 2.61.0 | 1,176 KB |

The others do more: Rive has mesh deformation, more layout tools and players for phones, and Lottie plays files from After Effects. If you need those, use them.

**Speed.** With 100 copies playing on one page on an Apple M1, the dashboard ran at about 52 frames a second and the octopus at about 56. One large copy takes 2 to 3 milliseconds a frame. This was not compared with the players above.

## How it works

The engine is one file, [`main.blood`](main.blood), written in [Blood](https://blood-lang.org) and compiled to WebAssembly. It holds the keyframes, blending, state changes, shapes and hit testing, and hands the page a list of numbers to draw. [`player/animablood.js`](player/animablood.js) draws that list on a canvas, and the studio uses the same player, so what you see while editing is what your visitors get.

GIFs are made by the engine from [GifBlood](https://github.com/wantedvikas/gifblood).

## Limits

- No players for iPhone or Android apps, and no Lottie import or export.
- No pictures, sound or masks made of text. Limbs bend, but artwork you draw yourself doesn't yet.
- One layer selected at a time. Put layers in a group to move them together.
- Tested in Chromium on a Mac. Not yet tested in Safari, in Firefox or on a real phone. It opens on a small screen, but editing needs a bigger one.
- Text uses the Inter font. The studio loads it from Google Fonts; the player uses it only if your page has it.
- The file format is new and may still change.

## Build it yourself

Needs [Blood](https://blood-lang.org) 0.0.28, Python 3 and `brew install llvm lld`.

```sh
blood test                                    # tests the engine
./build.sh                                    # writes docs/
python3 -m http.server --directory docs       # opens at localhost:8000
```

`tests/studio.js` drives the real buttons, canvas and timeline of an open studio page. `tests/same.js`, `cost.js` and `speed.mjs` check the picture and the speed; each says at the top how to run it.

## Licence

[MIT](LICENSE)
