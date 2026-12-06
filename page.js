// Stranice projekta: prebacivanje jezika (HR/EN) i teme, isti ključevi kao na početnoj (kt-lang, kt-theme).
(function () {
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  var root = document.documentElement;
  var langBtn = document.getElementById("langBtn");
  var themeBtn = document.getElementById("themeBtn");
  var TITLES = { hr: root.dataset.titleHr, en: root.dataset.titleEn };

  function applyLang(l) {
    root.lang = l;
    if (TITLES[l]) document.title = TITLES[l];
    langBtn.textContent = l === "hr" ? "EN" : "HR";
    langBtn.setAttribute("aria-label", l === "hr" ? "Switch to English" : "Prebaci na hrvatski");
  }
  langBtn.addEventListener("click", function () {
    var l = root.lang === "hr" ? "en" : "hr";
    store.set("kt-lang", l);
    applyLang(l);
  });
  applyLang(root.lang === "en" ? "en" : "hr");

  var SVG = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; };
  var THEMES = [
    ["auto", SVG('<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>')],
    ["light", SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>')],
    ["dark", SVG('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>')],
  ];
  var theme = store.get("kt-theme") || "auto";
  function applyTheme(th) {
    if (th === "auto") delete root.dataset.theme; else root.dataset.theme = th;
    var t = THEMES.filter(function (x) { return x[0] === th; })[0] || THEMES[0];
    themeBtn.innerHTML = t[1];
    themeBtn.setAttribute("aria-label", root.lang === "en" ? "Theme" : "Tema");
  }
  themeBtn.addEventListener("click", function () {
    var i = THEMES.map(function (x) { return x[0]; }).indexOf(theme);
    theme = THEMES[(i + 1) % THEMES.length][0];
    store.set("kt-theme", theme);
    applyTheme(theme);
  });
  applyTheme(theme);
})();

// Gumb "Kopiraj" (IBAN): kopira vrijednost iz data-copy.
document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-copy]");
  if (!b) return;
  var v = b.getAttribute("data-copy"), old = b.textContent;
  function done() { b.textContent = b.getAttribute("data-done") || "OK"; setTimeout(function () { b.textContent = old; }, 1800); }
  if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, function () {}); 
});
