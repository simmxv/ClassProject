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
| `assets/covers/` | Locally stored game cover images |
| `credits.html` | Cover image sources and license credits |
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

An optional `"cover"` path adds a local image to the game card. Add
`coverTitle`, `coverLicense`, and `coverModified` to the same entry so
`credits.html` can show its attribution. Use `coverCredit` and `coverSource`
for known creators and source URLs; `coverCreditLabel` and
`coverSourceLabel` provide text-only credits when those details are unknown.
Cards fall back to the game's `art` when a cover is missing or fails to load.

## Finding cover candidates with RAWG

The local candidate-search script requires a RAWG API key in the process
environment. Create a key through [RAWG's API page](https://rawg.io/apidocs).
In PowerShell, enter it at the hidden prompt, then run a small test before
searching the full catalog:

```powershell
$secure = Read-Host "RAWG API key" -AsSecureString
$credential = New-Object System.Net.NetworkCredential("", $secure)
$env:RAWG_API_KEY = $credential.Password
try {
  python scripts/find_rawg_covers.py --limit 5
} finally {
  Remove-Item Env:RAWG_API_KEY -ErrorAction SilentlyContinue
}
```

After confirming the test, repeat the secure-prompt block with
`python scripts/find_rawg_covers.py` (without `--limit`) to search all catalog
entries. It saves results to the ignored local file `rawg-candidates.json`;
it does not download images or verify their reuse rights. Do not publish
candidate images until their use is authorized.

## Deploying on GitHub Pages

1. Push these files to the repository (root, not a subfolder).
2. In the repo: **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/ (root)**, then **Save**.
5. Wait for the first build, then open `https://<user>.github.io/<repo>/`.

Because the site lives at a subpath, every path here is relative — keep it that
way if you rename the repository.
