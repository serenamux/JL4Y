// Estrelinhas vermelhas piscando no fundo do banner, sem passar por cima da logo, do nome e do menu.
(function () {
  var banner = document.querySelector(".banner");
  if (!banner) return;

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvas = document.createElement("canvas");
  canvas.className = "stars";
  canvas.setAttribute("aria-hidden", "true");
  banner.insertBefore(canvas, banner.firstChild);
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var stars = [];
  var w = 0, h = 0, dpr = 1;
  var COLORS = ["255,69,69", "200,16,46", "255,120,120"];

  function blocked(x, y, rects) {
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      if (x > r.l && x < r.r && y > r.t && y < r.b) return true;
    }
    return false;
  }

  function exclusions() {
    var b = banner.getBoundingClientRect();
    var out = [];
    [[".brand", 14], [".nav ul", 10]].forEach(function (pair) {
      var el = banner.querySelector(pair[0]);
      if (!el) return;
      var r = el.getBoundingClientRect();
      var p = pair[1];
      out.push({ l: r.left - b.left - p, r: r.right - b.left + p, t: r.top - b.top - p, b: r.bottom - b.top + p });
    });
    return out;
  }

  function build() {
    var b = banner.getBoundingClientRect();
    w = Math.max(1, Math.round(b.width));
    h = Math.max(1, Math.round(b.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var rects = exclusions();
    var count = Math.round((w * h) / 2600);
    stars = [];
    var tries = 0;
    while (stars.length < count && tries < count * 20) {
      tries++;
      var x = Math.random() * w, y = Math.random() * h;
      if (blocked(x, y, rects)) continue;
      var big = Math.random() < 0.18;
      stars.push({
        x: x, y: y,
        r: big ? 1.4 + Math.random() * 0.9 : 0.5 + Math.random() * 0.8,
        big: big,
        c: COLORS[Math.floor(Math.random() * COLORS.length)],
        speed: 0.6 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2
      });
    }
    draw(performance.now());
  }

  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var a = reduce ? 0.7 : 0.15 + 0.85 * Math.pow(0.5 + 0.5 * Math.sin(t / 1000 * s.speed + s.phase), 2);
      ctx.fillStyle = "rgba(" + s.c + "," + a.toFixed(3) + ")";
      ctx.shadowColor = "rgba(" + s.c + ",0.9)";
      ctx.shadowBlur = s.big ? 8 : 4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.big) {
        // pontinhas de brilho em cruz
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(" + s.c + "," + (a * 0.8).toFixed(3) + ")";
        ctx.lineWidth = 0.8;
        var L = s.r * 3.2;
        ctx.beginPath();
        ctx.moveTo(s.x - L, s.y); ctx.lineTo(s.x + L, s.y);
        ctx.moveTo(s.x, s.y - L); ctx.lineTo(s.x, s.y + L);
        ctx.stroke();
      }
    }
  }

  function loop(t) {
    draw(t);
    requestAnimationFrame(loop);
  }

  var timer;
  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(build, 150);
  });

  build();
  // a fonte do nome muda o tamanho do banner quando carrega: refaz as posições
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
  if (!reduce) requestAnimationFrame(loop);
})();

// Botão "ouvir" ao lado de cada trecho em japonês, usando a Web Speech API do navegador.
(function () {
  if (!("speechSynthesis" in window)) return;

  var synth = window.speechSynthesis;
  var buttons = [];

  var ICON =
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">' +
    '<path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor"/>' +
    '<path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
    "</svg>";

  function japaneseVoice() {
    var voices = synth.getVoices();
    for (var i = 0; i < voices.length; i++) {
      if (/^ja/i.test(voices[i].lang)) return voices[i];
    }
    return null;
  }

  function speak(text, btn) {
    var wasPlaying = btn.classList.contains("playing");
    synth.cancel();
    buttons.forEach(function (b) { b.classList.remove("playing"); });
    if (wasPlaying) return;

    var u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP";
    u.rate = 0.85;
    var v = japaneseVoice();
    if (v) u.voice = v;
    u.onend = u.onerror = function () { btn.classList.remove("playing"); };
    btn.classList.add("playing");
    synth.speak(u);
  }

  document.querySelectorAll('[lang="ja"]').forEach(function (el) {
    var text = el.textContent.trim();
    if (!text) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ouvir";
    btn.setAttribute("aria-label", "Ouvir em japonês: " + text);
    btn.title = "Ouvir em japonês";
    btn.innerHTML = ICON;
    btn.addEventListener("click", function () { speak(text, btn); });

    // um botão não pode ficar dentro de um link: coloca depois dele
    var anchor = el.closest("a");
    (anchor || el).insertAdjacentElement("afterend", btn);
    buttons.push(btn);
  });

  function checkVoice() {
    if (synth.getVoices().length && !japaneseVoice()) {
      buttons.forEach(function (b) {
        b.title = "Seu navegador não tem voz em japonês instalada; o som pode sair estranho.";
      });
    }
  }
  checkVoice();
  if (synth.onvoiceschanged !== undefined) synth.onvoiceschanged = checkVoice;
})();
