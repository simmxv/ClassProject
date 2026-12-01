# scuolagiochi

A lightweight games shelf built with plain HTML, CSS and vanilla JS. It reads
`games.json`, renders the cards, and loads the chosen game's own HTML file into
an iframe. No build step, no dependencies, no backend.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page markup |
| `styles.css` | All styling |
| `app.js` | Search, categories, sort, routing, iframe |
| `games.json` | The game list: paths, titles, categories |
| `assets/fonts/` | Self-hosted font files |
| `.nojekyll` | Tells GitHub Pages to serve files as-is |

## Adding or fixing a game

Open `games.json` and edit the entry:

```json
{
  "id": "snake",
  "title": "Snake",
  "category": "Arcade",
  "file": "snake/index.html",
  "art": "🐍",
  "blurb": "Eat, grow, and try not to bite your own tail.",
  "controls": "Arrow keys or WASD",
  "tags": ["classic", "one player"]
}
```

`base` plus `file` makes the iframe address. With `"base": "games/"` and
`"file": "snake/index.html"`, the game loads from `games/snake/index.html`.
Game files are never edited in place — only referenced.

## Deploying on GitHub Pages

1. Push these files to the repository (root, not a subfolder).
2. In the repo: **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/ (root)**, then **Save**.
5. Wait for the first build, then open `https://<user>.github.io/<repo>/`.

Because the site lives at a subpath, every path here is relative — keep it that
way if you rename the repository.
