// INNERG PULSE homepage "Tune In" card.
// Wired today: JOBS -> labor, STOCKS + TRADING-DAY UPDATES -> pulse (see the
// checkbox names in index.html; pulse.js handles submit).
//
// NASIRR'S NOTES and NEWSLETTERS stay hidden until the backend has those lists.
// To turn them back on:
//   1. Set SHOW_UPCOMING_LISTS to true (this reveals the existing .tn-upcoming boxes).
//   2. Change their input names from want_notes / want_newsletters to the real
//      list_* keys the edge function accepts, so the picks are actually saved.
const SHOW_UPCOMING_LISTS = false;

(function () {
  if (SHOW_UPCOMING_LISTS) {
    var card = document.getElementById("tune-in");
    if (card) card.setAttribute("data-show-upcoming-lists", "");
  }

  // Keep the shared Explore button (#ig-menu) from covering the Tune In card.
  // Default is the hub-nav position (bottom left). If that box hits the card,
  // park the button at the top left instead (html[data-ig-menu-dock]). If both
  // corners hit, hide it.
  var GAP = 12;
  var SHADOW = 3;

  function box(left, top, w, h) {
    return { left: left, top: top, right: left + w, bottom: top + h };
  }
  function hits(a, b, pad) {
    return !(a.right + pad <= b.left || a.left >= b.right + pad || a.bottom + pad <= b.top || a.top >= b.bottom + pad);
  }
  function sync() {
    var menu = document.getElementById("ig-menu");
    var card = document.getElementById("tune-in");
    var root = document.documentElement;
    if (!menu || !card) return;
    if (window.getComputedStyle(menu).display === "none") {
      root.removeAttribute("data-ig-menu-dock");
      return;
    }
    var cr = card.getBoundingClientRect();
    var w = menu.offsetWidth;
    var h = menu.offsetHeight + SHADOW;
    var left = parseFloat(window.getComputedStyle(menu).left) || GAP;
    var vh = window.innerHeight;
    var bottomBox = box(left, vh - GAP - h, w, h);
    var topBox = box(left, GAP, w, h);
    var next;
    if (!hits(bottomBox, cr, 8)) next = "bottom";
    else if (!hits(topBox, cr, 8)) next = "top";
    else next = "hide";
    root.setAttribute("data-ig-menu-dock", next);
  }

  function start() {
    var raf = 0;
    function onMove() {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; sync(); });
    }
    sync();
    window.addEventListener("scroll", onMove, { passive: true });
    document.addEventListener("scroll", onMove, { passive: true, capture: true });
    window.addEventListener("resize", onMove);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", onMove);
  }

  if (document.getElementById("ig-menu")) start();
  else {
    var mo = new MutationObserver(function () {
      if (document.getElementById("ig-menu")) {
        mo.disconnect();
        start();
      }
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  }
})();