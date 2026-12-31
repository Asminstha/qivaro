(function () {
  var t;
  try { t = localStorage.getItem("qivaro-theme"); } catch (e) {}
  if (t !== "light" && t !== "dark") t = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  document.documentElement.dataset.theme = t;
})();

// The intro plays once per browser tab, and any key or tap skips it.
(function () {
  var root = document.documentElement;
  try {
    if (sessionStorage.getItem("qivaro-intro")) root.dataset.seen = "";
    else sessionStorage.setItem("qivaro-intro", "1");
  } catch (e) {}
  var skip = function () { root.dataset.seen = ""; };
  addEventListener("pointerdown", skip, { once: true });
  addEventListener("keydown", skip, { once: true });
})();
