// INNERG PULSE homepage "Tune In" card. Glue only: the send-code flow lives in pulse.js and talks to the
// existing innerg-pulse edge function, which accepts five lists (pulse, tech, wisdom, ownyourweb, labor).
// Wired: MARKET PULSE -> pulse, LABOR BRIEF + JOBS -> labor (input names list_pulse / list_labor, read by pulse.js).
//
// NOT wired yet: THE MAGAZINE (approved by Mr G, Dec 16, 2026). The backend has no magazine list, so the box
// is named want_magazine and pulse.js never sends it. This file says so on the page instead of pretending.
// To wire it: add the list to the edge function and the pulse_subscribers table, then rename the input to the
// new list_* key and read it in listsFromForm (pulse.js). Then set MAGAZINE_OPEN to true.
//
// NASIRR'S NOTES and NEWSLETTERS stay hidden (.tn-upcoming) until the backend has those lists.
var MAGAZINE_OPEN = false;

(function () {
  var form = document.getElementById("email-form");
  var note = document.getElementById("tn-note");
  var status = document.getElementById("panel-status");
  var mag = document.getElementById("pick-magazine");
  var wired = ["pick-stocks", "pick-jobs"].map(function (id) { return document.getElementById(id); });

  function anyWired() { return wired.some(function (b) { return b && b.checked; }); }
  function magOnly() { return !MAGAZINE_OPEN && mag && mag.checked && !anyWired(); }
  function paintNote() {
    if (!note) return;
    var show = !MAGAZINE_OPEN && mag && mag.checked;
    note.hidden = !show;
    note.textContent = show
      ? "THE MAGAZINE list opens soon, so that pick is not saved yet." + (anyWired() ? " Your other picks will be." : " Pick MARKET PULSE or LABOR BRIEF + JOBS to join today.")
      : "";
  }
  if (form) {
    [mag].concat(wired).forEach(function (b) { if (b) b.addEventListener("change", paintNote); });
    paintNote();
    // Capture phase: runs before pulse.js. A Magazine-only pick has nothing the backend can save.
    form.addEventListener("submit", function (e) {
      if (!magOnly()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (status) {
        status.textContent = "THE MAGAZINE list is not open yet. Pick MARKET PULSE or LABOR BRIEF + JOBS to join.";
        status.dataset.tone = "error";
      }
    }, true);
  }

  // Keep the shared Explore button (#ig-menu) from covering the Tune In card.
  // Default is the hub-nav position (bottom left). If that box hits the card,
  // park the button at the top left instead (html[data-ig-menu-dock]). If both
  // corners hit, hide it.
  var GAP = 12;
  var SHADOW = 3;
  function box(left, top, w, h) { return { left: left, top: top, right: left + w, bottom: top + h }; }
  function hits(a, b, pad) {
    return !(a.right + pad <= b.left || a.left >= b.right + pad || a.bottom + pad <= b.top || a.top >= b.bottom + pad);
  }
  function sync() {
    var menu = document.getElementById("ig-menu");
    var card = document.getElementById("tune-in");
    var root = document.documentElement;
    if (!menu || !card) return;
    if (window.getComputedStyle(menu).display === "none") { root.removeAttribute("data-ig-menu-dock"); return; }
    var cr = card.getBoundingClientRect();
    var w = menu.offsetWidth;
    var h = menu.offsetHeight + SHADOW;
    var left = parseFloat(window.getComputedStyle(menu).left) || GAP;
    var vh = window.innerHeight;
    var next;
    if (!hits(box(left, vh - GAP - h, w, h), cr, 8)) next = "bottom";
    else if (!hits(box(left, GAP, w, h), cr, 8)) next = "top";
    else next = "hide";
    root.setAttribute("data-ig-menu-dock", next);
  }
  function start() {
    var raf = 0;
    function onMove() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; sync(); }); }
    sync();
    window.addEventListener("scroll", onMove, { passive: true });
    document.addEventListener("scroll", onMove, { passive: true, capture: true });
    window.addEventListener("resize", onMove);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", onMove);
  }
  if (document.getElementById("ig-menu")) start();
  else {
    var mo = new MutationObserver(function () {
      if (document.getElementById("ig-menu")) { mo.disconnect(); start(); }
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
