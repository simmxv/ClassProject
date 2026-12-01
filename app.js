(function () {
  var $ = function (id) { return document.getElementById(id); };
  var games = [], cats = [], cat = "All", query = "";
  var COLORS = ["#1fb5a8", "#ff5d5d", "#7a5cff", "#f59e0b", "#2f80ed", "#e84393"];

  function color(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return COLORS[Math.abs(h) % COLORS.length]; }

  function card(g) {
    var a = document.createElement("a");
    a.className = "card";
    a.href = "#play/" + encodeURIComponent(g.id);
    var t = document.createElement("div");
    t.className = "thumb";
    t.style.setProperty("--c", color(g.id));
    var letter = function () { t.textContent = g.title.charAt(0).toUpperCase(); };
    if (g.thumb) {
      var im = new Image();
      im.loading = "lazy"; im.alt = ""; im.src = g.thumb;
      im.onerror = letter;
      t.appendChild(im);
    } else letter();
    var m = document.createElement("div");
    m.className = "meta";
    var s = document.createElement("strong"); s.textContent = g.title;
    var c = document.createElement("span"); c.textContent = g.category;
    m.appendChild(s); m.appendChild(c);
    a.appendChild(t); a.appendChild(m);
    return a;
  }

  function fill(el, list) {
    el.textContent = "";
    var f = document.createDocumentFragment();
    list.forEach(function (g) { f.appendChild(card(g)); });
    el.appendChild(f);
  }

  function match(g) {
    if (cat !== "All" && g.category !== cat) return false;
    if (!query) return true;
    var hay = (g.title + " " + g.category + " " + (g.tags || []).join(" ")).toLowerCase();
    return query.split(/\s+/).every(function (w) { return hay.indexOf(w) > -1; });
  }

  function render() {
    var list = games.filter(match);
    fill($("grid"), list);
    $("empty").hidden = list.length > 0;
    $("count").textContent = list.length + (list.length === 1 ? " game" : " games");
  }

  function chips() {
    var nav = $("cats");
    ["All"].concat(cats).forEach(function (name) {
      var b = document.createElement("button");
      b.className = "chip"; b.type = "button"; b.textContent = name;
      b.setAttribute("aria-pressed", name === cat);
      b.onclick = function () {
        cat = name;
        Array.prototype.forEach.call(nav.children, function (x) { x.setAttribute("aria-pressed", x === b); });
        render();
      };
      nav.appendChild(b);
    });
  }

  function route() {
    var m = location.hash.match(/^#play\/(.+)$/);
    var g = m && games.filter(function (x) { return x.id === decodeURIComponent(m[1]); })[0];
    var frame = $("frame");
    if (g) {
      $("home").hidden = true; $("play").hidden = false;
      $("ptitle").textContent = g.title;
      document.title = g.title + " · Scuola Giochi";
      frame.src = g.path;
      fill($("related"), games.filter(function (x) { return x.category === g.category && x.id !== g.id; }).slice(0, 6));
      window.scrollTo(0, 0);
    } else {
      frame.src = "about:blank";
      $("play").hidden = true; $("home").hidden = false;
      document.title = "Scuola Giochi";
    }
  }

  $("q").addEventListener("input", function (e) {
    query = e.target.value.trim().toLowerCase();
    if (location.hash) location.hash = "";
    render();
  });
  $("back").onclick = function () { location.hash = ""; };
  $("fs").onclick = function () {
    var f = $("frame");
    (f.requestFullscreen || f.webkitRequestFullscreen || function () {}).call(f);
  };
  window.addEventListener("hashchange", route);

  fetch("games.json").then(function (r) { return r.json(); }).then(function (d) {
    games = d.games || [];
    cats = d.categories || games.map(function (g) { return g.category; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    chips(); render(); route();
  }).catch(function () {
    $("count").textContent = "Could not load games.json. Serve the site over HTTP (not file://).";
  });
})();
