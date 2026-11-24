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
