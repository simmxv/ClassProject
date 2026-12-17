/* Scuolagiochi — game index.
   All games come from /games.json. This file only renders the shelf and
   mounts the chosen game's own HTML file in an iframe. */

const grid = document.getElementById("grid");
const chipsEl = document.getElementById("chips");
const countEl = document.getElementById("count");
const emptyEl = document.getElementById("empty");
const searchEl = document.getElementById("q");
const sortEl = document.getElementById("sort");
const resetEl = document.getElementById("reset");
const playerEl = document.getElementById("player");
const frame = document.getElementById("frame");
const stageNote = document.getElementById("stage-note");
const notePath = document.getElementById("note-path");

const state = {
  games: [],
  base: "games/",
  category: "All",
  query: "",
  sort: "az",
  active: null,
};

const CATEGORY_COVER = {
  Arcade: "var(--marigold)",
  Puzzle: "var(--sky)",
  Action: "var(--lilac)",
  Sports: "var(--mint)",
  Racing: "var(--sand)",
  Retro: "#f6d9d4",
};
const FALLBACK_COVERS = ["var(--marigold)", "var(--sky)", "var(--lilac)", "var(--mint)", "var(--sand)", "#f6d9d4"];

/* Helpers ------------------------------------------------------------- */

function coverFor(game, index) {
  return CATEGORY_COVER[game.category] || FALLBACK_COVERS[index % FALLBACK_COVERS.length];
}

function urlFor(game) {
  return (state.base + game.file).split("/").map(encodeURIComponent).join("/");
}

function matches(game) {
  if (state.category !== "All" && game.category !== state.category) return false;
  if (!state.query) return true;
  const haystack = [game.title, game.category, game.blurb, ...(game.tags || [])].join(" ").toLowerCase();
  return state.query.split(/\s+/).every((word) => haystack.includes(word));
}

function visibleGames() {
  const list = state.games.filter(matches);
  if (state.sort === "category") {
    list.sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title));
  } else {
    list.sort((a, b) => a.title.localeCompare(b.title));
  }
  return list;
}

/* Cards --------------------------------------------------------------- */

function makeCard(game) {
  const index = state.games.indexOf(game);
  const card = document.createElement("a");
  card.className = "card";
  card.href = "#" + encodeURIComponent(game.id);
  card.dataset.id = game.id;

  const cover = document.createElement("div");
  cover.className = "card-cover";
  cover.style.setProperty("--cover", coverFor(game, index));

  const art = document.createElement("span");
  art.className = "card-art";
  art.textContent = game.art || "🎮";
  art.setAttribute("aria-hidden", "true");

  const initial = document.createElement("span");
  initial.className = "card-initial";
  initial.textContent = game.title.slice(0, 1).toUpperCase();
  initial.setAttribute("aria-hidden", "true");

  cover.append(art, initial);

  if (game.cover) {
    const image = document.createElement("img");
    image.className = "card-cover-image";
    image.src = game.cover;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => {
      cover.classList.remove("has-cover");
      image.remove();
    }, { once: true });
    cover.classList.add("has-cover");
    cover.appendChild(image);
  }

  const body = document.createElement("div");
  body.className = "card-body";

  const cat = document.createElement("p");
  cat.className = "card-cat";
  cat.textContent = game.category;

  const title = document.createElement("h3");
  title.className = "card-title";
  title.textContent = game.title;

  if (game.blurb && game.blurb.trim()) {
    const blurb = document.createElement("p");
    blurb.className = "card-blurb";
    blurb.textContent = game.blurb;
    body.appendChild(blurb);
  }

  const play = document.createElement("span");
  play.className = "card-play";
  play.textContent = "→";

  body.append(cat, title, play);
  card.append(cover, body);
  return card;
}

function render() {
  const list = visibleGames();
  const frag = document.createDocumentFragment();
  list.forEach((game) => frag.appendChild(makeCard(game)));
  grid.replaceChildren(frag);
  emptyEl.hidden = list.length > 0;
  countEl.textContent = String(list.length);

  const featured = list[0] || state.games[0];
  if (featured) {
    document.getElementById("feat-title").textContent = featured.title;
    document.getElementById("feat-meta").textContent =
      featured.category + " · " + (featured.controls || "Keyboard");
  }
}

function renderChips() {
  const cats = ["All", ...new Set(state.games.map((g) => g.category))];
  const frag = document.createDocumentFragment();
  cats.forEach((name) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = name;
    chip.setAttribute("aria-pressed", String(name === state.category));
    chip.addEventListener("click", () => {
      state.category = name;
      chipsEl.querySelectorAll(".chip").forEach((c) => {
        c.setAttribute("aria-pressed", String(c.textContent === name));
      });
      render();
    });
    frag.appendChild(chip);
  });
  chipsEl.replaceChildren(frag);
}

/* Player -------------------------------------------------------------- */

/* Hosts differ on what a missing file returns (GitHub Pages sends its own
   404 page), so ask for the file first and only mount the iframe if it exists.
   Only a real 404 counts as missing — auth walls or network hiccups still try. */
const fileChecks = new Map();

async function fileExists(url) {
  if (!fileChecks.has(url)) {
    fileChecks.set(
      url,
      fetch(url, { method: "HEAD", cache: "no-store" })
        .then((response) => response.status !== 404)
        .catch(() => true)
    );
  }
  return fileChecks.get(url);
}

async function mountGame(game) {
  const src = urlFor(game);
  const exists = await fileExists(src);

  // The player may have closed or switched games while we waited.
  if (state.active !== game) return;

  notePath.textContent = src;
  frame.hidden = !exists;
  stageNote.hidden = exists;
  if (exists) frame.src = src;
}

async function openGame(id) {
  const game = state.games.find((g) => g.id === id);
  if (!game) {
    closeGame();
    return;
  }
  state.active = game;
  document.getElementById("p-title").textContent = game.title;
  document.getElementById("p-cat").textContent = game.category;
  document.getElementById("p-controls").textContent = game.controls || "";
  document.getElementById("p-blurb").textContent = game.blurb || "";
  frame.title = game.title;

  playerEl.hidden = false;
  document.body.style.overflow = "hidden";
  document.getElementById("close").focus();
  document.title = "Google";

  await mountGame(game);
}

function closeGame() {
  playerEl.hidden = true;
  document.body.style.overflow = "";
  frame.src = "about:blank";
  frame.hidden = false;
  stageNote.hidden = true;
  state.active = null;
  document.title = "Google";
}

/* Routing ------------------------------------------------------------- */

function route() {
  const match = location.hash.match(/^#(?:play\/)?(.+)$/);
  if (match) {
    openGame(decodeURIComponent(match[1]));
  } else {
    closeGame();
  }
}

/* Events -------------------------------------------------------------- */

searchEl.addEventListener("input", (event) => {
  state.query = event.target.value.trim().toLowerCase();
  render();
});

searchEl.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    searchEl.value = "";
    state.query = "";
    render();
    searchEl.blur();
  }
});

sortEl.addEventListener("change", (event) => {
  state.sort = event.target.value;
  render();
});

resetEl.addEventListener("click", () => {
  state.query = "";
  state.category = "All";
  searchEl.value = "";
  chipsEl.querySelectorAll(".chip").forEach((c) => {
    c.setAttribute("aria-pressed", String(c.textContent === "All"));
  });
  render();
});

document.getElementById("close").addEventListener("click", () => {
  if (location.hash) location.hash = "";
  else closeGame();
  searchEl.focus();
});

document.getElementById("reload").addEventListener("click", () => {
  if (!state.active) return;
  fileChecks.delete(urlFor(state.active));
  mountGame(state.active);
});

document.getElementById("full").addEventListener("click", () => {
  const target = document.getElementById("stage");
  if (document.fullscreenElement) document.exitFullscreen();
  else target.requestFullscreen?.();
});

document.getElementById("surprise").addEventListener("click", () => {
  const pool = visibleGames();
  if (!pool.length) return;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  location.hash = encodeURIComponent(pick.id);
});

document.addEventListener("keydown", (event) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
  if (event.key === "/" && !typing && playerEl.hidden) {
    event.preventDefault();
    searchEl.focus();
  }
  if (event.key === "Escape" && !playerEl.hidden && !document.fullscreenElement) {
    if (location.hash) location.hash = "";
    else closeGame();
  }
});

window.addEventListener("hashchange", route);

/* Boot ---------------------------------------------------------------- */

fetch("games.json", { cache: "no-store" })
  .then((response) => {
    if (!response.ok) throw new Error("games.json " + response.status);
    return response.json();
  })
  .then((data) => {
    state.games = Array.isArray(data.games) ? data.games : [];
    state.base = data.base || "games/";
    renderChips();
    render();
    route();
  })
  .catch((error) => {
    console.error(error);
    countEl.textContent = "Couldn't load the catalog.";
    emptyEl.hidden = false;
    emptyEl.querySelector(".empty-title").textContent = "The list didn't load.";
    emptyEl.querySelector("p:not(.empty-title)").textContent =
      "The catalog could not be read. Check that it sits next to index.html.";
    resetEl.hidden = true;
  });
