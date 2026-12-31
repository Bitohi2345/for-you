# Letters in text

Seventeen animated pictures drawn out of letters and punctuation, each with room for a letter underneath.

- `index.html` is the gallery. Every card is a live preview.
- `letter.html?art=<id>` is the page you send. Add `&say=Your+headline` to change the headline.
  Write the letter itself in `letter.html`, under the `YOUR LETTER` comment.

| Flowers | Night skies | Quiet places |
| --- | --- | --- |
| `sakura` | `starry-night` | `summer-hill` |
| `sunflowers` | `meteors` | `forest` |
| `lavender` | `aurora` | `rain-terraces` |
| `rose` | | `seaside` |
| `tulips` | | `windmill` |
| `lotus` | | |
| `wisteria` | | |
| `dandelion` | | |
| `meadow` | | |

## How it is built

`engine.js` owns the character grid, the neon glow and the animation clock, and gives scenes a small
drawing kit (petals, flower heads, hills, clouds, stars, drifting things). Each scene in `scenes-*.js`
is a `build` step that lays things out for the current screen and a `draw` step that paints one frame.
To add a scene, call `ASCII.add({ id, title, blurb, alt, theme, build, draw })` in one of those files.

The hydrangea page at the top of the repository does not use any of this and is unchanged.
