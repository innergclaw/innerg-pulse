// INNERG PULSE homepage "Tune In" card. Glue only: the send-code flow lives in pulse.js and talks to the
// existing innerg-pulse edge function. That backend accepts five lists (pulse, tech, wisdom, ownyourweb, labor).
// Wired here: JOBS -> labor, STOCKS + TRADING-DAY UPDATES -> pulse.
// NOT wired: NASIRR'S NOTES and NEWSLETTERS (the backend has no such lists). They are never saved, and this
// file says so on the page instead of pretending.
(function () {
  var form = document.getElementById("email-form");
  if (!form) return;
  var note = document.getElementById("tn-note");
  var status = document.getElementById("panel-status");
  var notes = document.getElementById("pick-notes");
  var news = document.getElementById("pick-newsletters");
  var wired = ["pick-jobs", "pick-stocks", "pick-trading"].map(function (id) { return document.getElementById(id); });

  function unwired() {
    var names = [];
    if (notes && notes.checked) names.push("NASIRR\u2019S NOTES");
    if (news && news.checked) names.push("NEWSLETTERS");
    return names;
  }
  function anyWired() { return wired.some(function (b) { return b && b.checked; }); }
  function paintNote() {
    var names = unwired();
    if (!note) return;
    note.hidden = names.length === 0;
    note.textContent = names.length
      ? names.join(" and ") + (names.length > 1 ? " are" : " is") + " not open yet, so that pick will not be saved." + (anyWired() ? " Your other picks will be." : "")
      : "";
  }
  [notes, news].concat(wired).forEach(function (b) { if (b) b.addEventListener("change", paintNote); });
  paintNote();

  // Capture phase: runs before pulse.js. Only picks that cannot be saved means nothing to subscribe to.
  form.addEventListener("submit", function (e) {
    if (anyWired() || unwired().length === 0) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (status) {
      status.textContent = "NASIRR\u2019S NOTES and NEWSLETTERS are not open yet. Pick JOBS, STOCKS or TRADING-DAY UPDATES to join.";
      status.dataset.tone = "error";
    }
  }, true);
})();
