/* CA Inter Prep: offline practice app. All progress lives in localStorage. */
(function () {
  "use strict";
  var KEY = "cainter.v1";
  var INTERVALS = [0, 1, 3, 7, 16, 35]; // days until next review for Leitner boxes 0..5
  var $view = document.getElementById("view");
  var $sub = document.getElementById("sub");

  // ---------- helpers ----------
  function h(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
  function dayToDate(n) { return new Date(n * 86400000); }
  function fmtDate(d) { return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }); }
  function parseDay(s) { var p = s.split("-"); return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pct(x) { return Math.round(x * 100); }

  // ---------- state ----------
  var S;
  function load() {
    try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
    S.q = S.q || {};        // question id -> {b, d, n, r, w, l}  box, due day, seen, right, wrong, last result
    S.f = S.f || {};        // flashcard id -> {b, d}
    S.tasks = S.tasks || {}; // "week.task" -> 1
    S.days = S.days || {};  // day -> answers count
    S.mocks = S.mocks || [];
    S.star = S.star || {};
    S.cfg = S.cfg || { newPerDay: 15, g1: "2027-09-03", g2: "2028-01-06" };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  // ---------- data ----------
  var PAPERS = SYL.papers, P = {}, CH = {};
  PAPERS.forEach(function (p) { P[p.id] = p; p.chapters.forEach(function (c) { CH[p.id + "." + c[0]] = c[1]; }); });
  var byChap = {};
  QB.forEach(function (q) { var k = q.p + "." + q.c; (byChap[k] = byChap[k] || []).push(q); });
  var fcByChap = {};
  FC.forEach(function (f) { var k = f.p + "." + f.c; (fcByChap[k] = fcByChap[k] || []).push(f); });

  function qstate(id) { return S.q[id]; }
  function isDue(id) { var s = S.q[id]; return s && s.d <= today(); }
  function mastery(list) {
    if (!list || !list.length) return 0;
    var t = 0; list.forEach(function (q) { var s = S.q[q.id]; if (s) t += Math.min(s.b, 5) / 5; });
    return t / list.length;
  }
  function seenCount(list) { var n = 0; (list || []).forEach(function (q) { if (S.q[q.id]) n++; }); return n; }
  function dueList(filter) { return QB.filter(function (q) { return isDue(q.id) && (!filter || filter(q)); }); }
  function paperQs(pid) { return QB.filter(function (q) { return q.p === pid; }); }

  function grade(q, ok) {
    var s = S.q[q.id] || { b: 0, d: today(), n: 0, r: 0, w: 0 };
    s.n++; if (ok) { s.r++; s.b = Math.min(5, s.b + 1); } else { s.w++; s.b = 0; }
    s.d = today() + (ok ? INTERVALS[s.b] : 1);
    s.l = ok ? 1 : 0; s.t = today();
    S.q[q.id] = s;
    S.days[today()] = (S.days[today()] || 0) + 1;
    save();
  }
  function streak() {
    var d = today(), n = 0;
    if (!S.days[d]) d--;
    while (S.days[d]) { n++; d--; }
    return n;
  }
  function doneToday() { return S.days[today()] || 0; }
  function newToday() {
    var n = 0, t = today();
    for (var id in S.q) if (S.q[id].f === t) n++;
    return n;
  }

  // ---------- roadmap ----------
  var RSTART = parseDay(ROADMAP.start);
  function curWeek() { return Math.floor((today() - RSTART) / 7) + 1; }
  function weekRange(w) { var a = RSTART + (w - 1) * 7; return fmtDate(dayToDate(a)) + " to " + fmtDate(dayToDate(a + 6)); }
  function weekRow(w) { for (var i = 0; i < ROADMAP.weeks.length; i++) if (ROADMAP.weeks[i][0] === w) return ROADMAP.weeks[i]; return null; }
  function phaseOf(w) { for (var i = 0; i < ROADMAP.phases.length; i++) { var p = ROADMAP.phases[i]; if (w >= p.weeks[0] && w <= p.weeks[1]) return p; } return null; }

  // ---------- navigation ----------
  var tab = "today", stack = [];
  function setTab(t) {
    tab = t; stack = [];
    Array.prototype.forEach.call(document.querySelectorAll("#nav button"), function (b) { b.classList.toggle("on", b.getAttribute("data-tab") === t); });
    render();
  }
  function push(fn) { stack.push(fn); fn(); window.scrollTo(0, 0); }
  function render() {
    window.scrollTo(0, 0);
    if (stack.length) { stack[stack.length - 1](); return; }
    ({ today: vToday, papers: vPapers, mock: vMock, plan: vPlan, more: vMore })[tab]();
  }
  window.appBack = function () {
    if (quizTimer) { clearInterval(quizTimer); quizTimer = null; }
    if (stack.length) { stack.pop(); render(); return true; }
    if (tab !== "today") { setTab("today"); return true; }
    return false;
  };
  document.getElementById("nav").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (quizTimer) { clearInterval(quizTimer); quizTimer = null; }
    setTab(b.getAttribute("data-tab"));
  });
  $view.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]"); if (!el) return;
    var fn = ACT[el.getAttribute("data-act")];
    if (fn) fn(el.getAttribute("data-arg"), el);
  });
  var ACT = {};

  // ---------- Today ----------
  function daysTo(s) { return parseDay(s) - today(); }
  function vToday() {
    $sub.textContent = fmtDate(dayToDate(today()));
    var due = dueList().length, w = curWeek(), row = weekRow(w), ph = phaseOf(w);
    var newLeft = Math.max(0, S.cfg.newPerDay - newToday());
    var html = '<div class="card"><div class="stats">' +
      '<div class="stat"><b>' + streak() + '</b><span>day streak</span></div>' +
      '<div class="stat"><b>' + doneToday() + '</b><span>answered today</span></div>' +
      '<div class="stat"><b>' + due + '</b><span>due for review</span></div></div>' +
      '<button class="btn gold block" data-act="daily">Start today\'s session (' + Math.min(due, 40) + ' review + ' + newLeft + ' new)</button></div>';
    var g1 = daysTo(S.cfg.g1), g2 = daysTo(S.cfg.g2);
    html += '<div class="card"><h2>Countdown</h2><div class="stats" style="grid-template-columns:1fr 1fr">' +
      '<div class="stat"><b>' + (g1 >= 0 ? g1 : "done") + '</b><span>days to Group I (' + fmtDate(dayToDate(parseDay(S.cfg.g1))) + ')</span></div>' +
      '<div class="stat"><b>' + (g2 >= 0 ? g2 : "done") + '</b><span>days to Group II (' + fmtDate(dayToDate(parseDay(S.cfg.g2))) + ')</span></div></div>' +
      '<p class="muted" style="margin:8px 0 0">Exam dates are placeholders until ICAI publishes the schedule. Change them in More &rsaquo; Settings.</p></div>';
    html += '<div class="card"><h2>This week</h2>';
    if (w < 1) {
      html += '<p>The roadmap starts on <b>' + fmtDate(dayToDate(RSTART)) + '</b>, a week after your APFC exam. Until then, focus on APFC. You can browse the papers here any time.</p>';
      html += '<div class="warn">Registration deadline: register for Intermediate before <b>1 Jan 2027</b> to be eligible for the September 2027 exam (8-month study period).</div>';
    } else if (row) {
      html += '<div class="muted">Week ' + w + ' &middot; ' + weekRange(w) + (ph ? ' &middot; ' + h(ph.name) : '') + '</div><h3 style="margin-top:6px">' + h(row[1]) + '</h3>';
      row[2].forEach(function (t, i) { html += taskHtml(w, i, t); });
      if (row[3].length) {
        html += '<div style="margin-top:8px">';
        row[3].forEach(function (k) { html += '<button class="btn small ghost" style="margin:3px 4px 0 0" data-act="chap" data-arg="' + k + '">' + h(P[k.split(".")[0]].short) + ': ' + h(CH[k]) + '</button>'; });
        html += '</div>';
      }
    } else html += '<p>Roadmap complete. Set new targets in the Roadmap tab.</p>';
    html += '</div>';
    html += '<div class="card"><h2>Readiness by paper</h2>';
    PAPERS.forEach(function (p) {
      var qs = paperQs(p.id), m = mastery(qs);
      html += '<div style="margin:8px 0"><div class="row"><div class="grow"><b>' + p.no + '.</b> ' + h(p.name) + '</div><div class="muted">' + pct(m) + '%</div></div><div class="bar"><i style="width:' + pct(m) + '%;background:' + p.color + '"></i></div></div>';
    });
    html += '<p class="muted">Readiness rises as questions move up the review boxes: a question you get right on 5 spaced reviews counts as mastered.</p></div>';
    $view.innerHTML = html;
  }
  function taskHtml(w, i, t) {
    var k = w + "." + i, d = !!S.tasks[k];
    return '<label class="task' + (d ? " done" : "") + '"><input type="checkbox" data-act="task" data-arg="' + k + '"' + (d ? " checked" : "") + '><span>' + h(t) + '</span></label>';
  }
  ACT.task = function (k, el) { if (el.checked) S.tasks[k] = 1; else delete S.tasks[k]; save(); el.parentNode.classList.toggle("done", el.checked); };
  ACT.daily = function () {
    var due = shuffle(dueList()).slice(0, 40);
    var newLeft = Math.max(0, S.cfg.newPerDay - newToday());
    var fresh = pickNew(newLeft);
    var set = due.concat(fresh);
    if (!set.length) { alert2("Nothing due and no new questions left. Great work."); return; }
    startQuiz(set, { title: "Today's session" });
  };
  function pickNew(n) {
    // new questions follow the roadmap: this week's chapters first, then earlier weeks, then everything
    var w = curWeek(), keys = [];
    for (var i = Math.max(1, w); i >= 1; i--) { var r = weekRow(i); if (r) r[3].forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); }); }
    var out = [];
    keys.forEach(function (k) { (byChap[k] || []).forEach(function (q) { if (!S.q[q.id] && out.length < n) out.push(q); }); });
    if (out.length < n) shuffle(QB).forEach(function (q) { if (!S.q[q.id] && out.indexOf(q) < 0 && out.length < n) out.push(q); });
    return out;
  }
  function alert2(msg) { $view.insertAdjacentHTML("afterbegin", '<div class="warn" style="margin-bottom:10px">' + h(msg) + '</div>'); }

  // ---------- Papers ----------
  function vPapers() {
    $sub.textContent = QB.length + " questions · " + FC.length + " flashcards";
    var html = "";
    [1, 2].forEach(function (g) {
      html += '<h3 style="margin:6px 4px 8px">Group ' + (g === 1 ? "I" : "II") + '</h3>';
      PAPERS.filter(function (p) { return p.group === g; }).forEach(function (p) {
        var qs = paperQs(p.id), m = mastery(qs), d = qs.filter(function (q) { return isDue(q.id); }).length;
        html += '<div class="paper" data-act="paper" data-arg="' + p.id + '"><div class="badge" style="background:' + p.color + '">P' + p.no + '</div><div class="grow"><b>' + h(p.name) + '</b><div class="muted">' + qs.length + ' questions &middot; ' + seenCount(qs) + ' seen' + (d ? ' &middot; <span class="pill due">' + d + ' due</span>' : '') + '</div><div class="bar" style="margin-top:6px"><i style="width:' + pct(m) + '%;background:' + p.color + '"></i></div></div></div>';
      });
    });
    $view.innerHTML = html;
  }
  ACT.paper = function (pid) { push(function () { vPaper(pid); }); };
  function vPaper(pid) {
    var p = P[pid]; $sub.textContent = "Paper " + p.no + ": " + p.name;
    var qs = paperQs(pid);
    var html = '<div class="card"><p class="muted" style="margin:0 0 10px">' + h(p.note) + '</p><div class="row"><button class="btn small" data-act="pquiz" data-arg="' + pid + '">Practise 20 mixed</button><button class="btn small ghost" data-act="pdue" data-arg="' + pid + '">Due reviews</button><button class="btn small ghost" data-act="pwrong" data-arg="' + pid + '">Mistakes</button></div></div><div class="card">';
    p.chapters.forEach(function (c) {
      var k = pid + "." + c[0], list = byChap[k] || [], m = mastery(list), fc = (fcByChap[k] || []).length, d = list.filter(function (q) { return isDue(q.id); }).length;
      html += '<div class="chap"><div class="row"><div class="grow"><b>' + h(c[1]) + '</b><div class="muted">' + list.length + ' Qs &middot; ' + seenCount(list) + ' seen &middot; ' + pct(m) + '% mastered' + (d ? ' &middot; <span class="pill due">' + d + ' due</span>' : '') + '</div></div></div><div class="bar" style="margin-top:6px"><i style="width:' + pct(m) + '%;background:' + p.color + '"></i></div><div class="acts">' +
        (list.length ? '<button class="btn small" data-act="cquiz" data-arg="' + k + '">Practise</button>' : '') +
        (fc ? '<button class="btn small ghost" data-act="flash" data-arg="' + k + '">Flashcards (' + fc + ')</button>' : '') + '</div></div>';
    });
    $view.innerHTML = html + '</div>';
  }
  ACT.chap = function (k) { var pid = k.split(".")[0]; setTab("papers"); push(function () { vPaper(pid); }); };
  ACT.pquiz = function (pid) { startQuiz(shuffle(paperQs(pid)).slice(0, 20), { title: P[pid].short + ": mixed practice" }); };
  ACT.pdue = function (pid) { var l = shuffle(dueList(function (q) { return q.p === pid; })); if (!l.length) { alert2("No reviews due in this paper."); return; } startQuiz(l.slice(0, 40), { title: P[pid].short + ": due reviews" }); };
  ACT.pwrong = function (pid) { var l = paperQs(pid).filter(function (q) { var s = S.q[q.id]; return s && s.l === 0; }); if (!l.length) { alert2("No open mistakes in this paper."); return; } startQuiz(shuffle(l), { title: P[pid].short + ": mistakes" }); };
  ACT.cquiz = function (k) {
    var list = byChap[k] || [];
    var unseen = list.filter(function (q) { return !S.q[q.id]; }), rest = list.filter(function (q) { return S.q[q.id]; });
    rest.sort(function (a, b) { return S.q[a.id].b - S.q[b.id].b; });
    startQuiz(shuffle(unseen).concat(rest).slice(0, 15), { title: CH[k] });
  };

  // ---------- Quiz engine ----------
  var quizTimer = null;
  function startQuiz(list, opt) {
    var st = { list: list, i: 0, right: 0, ans: [], opt: opt, picked: null, start: Date.now() };
    stack.push(function () { vQuiz(st); });
    if (opt.timed) {
      st.end = Date.now() + opt.timed * 1000;
      quizTimer = setInterval(function () {
        var el = document.getElementById("tmr"); var left = Math.max(0, Math.round((st.end - Date.now()) / 1000));
        if (el) el.textContent = Math.floor(left / 60) + ":" + ("0" + (left % 60)).slice(-2);
        if (left <= 0) { clearInterval(quizTimer); quizTimer = null; st.i = st.list.length; finishMock(st); render(); }
      }, 1000);
    }
    render();
  }
  function vQuiz(st) {
    $sub.textContent = st.opt.title;
    if (st.i >= st.list.length) { vResult(st); return; }
    var q = st.list[st.i], mock = !!st.opt.mock;
    var html = '<div class="card"><div class="top-line"><span>' + (st.i + 1) + ' / ' + st.list.length + ' &middot; ' + h(P[q.p].short) + ' &middot; ' + h(CH[q.p + "." + q.c] || "") + '</span>' + (st.opt.timed ? '<span class="timer" id="tmr"></span>' : '<span>' + st.right + ' right</span>') + '</div>';
    html += '<div class="q">' + h(q.q) + '</div>';
    q.o.forEach(function (o, i) {
      var cls = "opt";
      if (st.picked !== null && !mock) { if (i === q.a) cls += " right"; else if (i === st.picked) cls += " wrong"; }
      if (st.picked === i && mock) cls += " sel";
      html += '<button class="' + cls + '" data-act="pick" data-arg="' + i + '"' + (st.picked !== null && !mock ? " disabled" : "") + '><b>' + "ABCD"[i] + '</b>' + h(o) + '</button>';
    });
    if (st.picked !== null && !mock) {
      html += '<div class="exp"><b>' + (st.picked === q.a ? "Correct. " : "Answer: " + "ABCD"[q.a] + ". ") + '</b>' + h(q.e) + '</div>';
      html += '<div class="row" style="margin-top:10px"><button class="btn small ghost" data-act="star">' + (S.star[q.id] ? "&#9733; Starred" : "&#9734; Star") + '</button><div class="grow"></div><button class="btn" data-act="next">' + (st.i + 1 < st.list.length ? "Next" : "Finish") + '</button></div>';
    }
    if (mock) html += '<div class="row" style="margin-top:10px"><button class="btn small ghost" data-act="prev"' + (st.i ? "" : " disabled") + '>Back</button><div class="grow"></div><button class="btn" data-act="next">' + (st.i + 1 < st.list.length ? "Next" : "Submit") + '</button></div>';
    html += '</div><button class="btn ghost block" data-act="quit">End session</button>';
    $view.innerHTML = html;
    ACT.pick = function (i) {
      i = +i;
      if (mock) { st.ans[st.i] = i; st.picked = i; vQuiz(st); return; }
      if (st.picked !== null) return;
      st.picked = i; var ok = i === q.a; if (ok) st.right++; st.ans[st.i] = i;
      if (!S.q[q.id]) { grade(q, ok); S.q[q.id].f = today(); save(); } else grade(q, ok);
      vQuiz(st);
    };
    ACT.next = function () {
      st.i++; st.picked = mock && st.ans[st.i] !== undefined ? st.ans[st.i] : null;
      if (mock && st.i >= st.list.length) { if (quizTimer) { clearInterval(quizTimer); quizTimer = null; } finishMock(st); }
      vQuiz(st); window.scrollTo(0, 0);
    };
    ACT.prev = function () { if (st.i > 0) { st.i--; st.picked = st.ans[st.i] !== undefined ? st.ans[st.i] : null; vQuiz(st); } };
    ACT.star = function () { if (S.star[q.id]) delete S.star[q.id]; else S.star[q.id] = 1; save(); vQuiz(st); };
    ACT.quit = function () {
      if (mock && !st.done) { finishMock(st); st.i = st.list.length; if (quizTimer) { clearInterval(quizTimer); quizTimer = null; } vQuiz(st); return; }
      window.appBack();
    };
  }
  function finishMock(st) {
    if (st.done || !st.opt.mock) return; st.done = true;
    st.right = 0;
    st.list.forEach(function (q, i) { var a = st.ans[i]; if (a === undefined) return; var ok = a === q.a; if (ok) st.right++; if (!S.q[q.id]) { grade(q, ok); S.q[q.id].f = today(); } else grade(q, ok); });
    S.mocks.unshift({ d: today(), t: st.opt.title, n: st.list.length, r: st.right, m: Math.round((Date.now() - st.start) / 60000) });
    S.mocks = S.mocks.slice(0, 50); save();
  }
  function vResult(st) {
    var n = st.list.length, r = st.right, p = n ? r / n : 0;
    var html = '<div class="card center"><div class="muted">' + h(st.opt.title) + '</div><div class="big">' + r + ' / ' + n + '</div><div class="muted">' + pct(p) + '% &middot; ' + (p >= 0.6 ? "Above the 60% exemption mark" : p >= 0.4 ? "Above the 40% pass mark per paper" : "Below the 40% pass mark") + '</div></div>';
    if (st.opt.mock) {
      html += '<div class="card"><h2>Review</h2>';
      st.list.forEach(function (q, i) {
        var a = st.ans[i], ok = a === q.a;
        html += '<div class="chap"><div class="muted">' + (i + 1) + '. ' + (a === undefined ? "Not answered" : ok ? "Correct" : "Wrong") + '</div><div style="font-weight:600;margin:4px 0">' + h(q.q) + '</div><div>Answer: <b>' + "ABCD"[q.a] + '. ' + h(q.o[q.a]) + '</b>' + (a !== undefined && !ok ? '<br><span class="muted">You chose ' + "ABCD"[a] + '. ' + h(q.o[a]) + '</span>' : '') + '</div><div class="exp">' + h(q.e) + '</div></div>';
      });
      html += '</div>';
    }
    html += '<button class="btn block" data-act="done">Done</button>';
    $view.innerHTML = html;
    ACT.done = function () { window.appBack(); };
  }

  // ---------- Flashcards ----------
  ACT.flash = function (k) {
    var cards = (fcByChap[k] || []).slice();
    cards.sort(function (a, b) { var sa = S.f[a.id], sb = S.f[b.id]; return (sa ? sa.d : -1) - (sb ? sb.d : -1); });
    var st = { cards: cards, i: 0, back: false, k: k };
    push(function () { vFlash(st); });
  };
  function vFlash(st) {
    $sub.textContent = "Flashcards: " + CH[st.k];
    if (st.i >= st.cards.length) { $view.innerHTML = '<div class="card center"><div class="big">Done</div><p class="muted">' + st.cards.length + ' cards reviewed.</p></div><button class="btn block" data-act="fdone">Back</button>'; ACT.fdone = function () { window.appBack(); }; return; }
    var c = st.cards[st.i];
    var html = '<div class="top-line"><span>' + (st.i + 1) + ' / ' + st.cards.length + '</span><span>Tap card to flip</span></div><div class="card flash' + (st.back ? " back" : "") + '" data-act="flip">' + h(st.back ? c.b : c.f) + '</div>';
    if (st.back) html += '<div class="row"><button class="btn ghost grow" data-act="fno">Didn\'t know</button><button class="btn grow" data-act="fyes">Knew it</button></div>';
    else html += '<button class="btn block" data-act="flip">Show answer</button>';
    $view.innerHTML = html;
    ACT.flip = function () { st.back = !st.back; vFlash(st); };
    function rate(ok) { var s = S.f[c.id] || { b: 0, d: 0 }; s.b = ok ? Math.min(5, s.b + 1) : 0; s.d = today() + (ok ? INTERVALS[s.b] : 0); S.f[c.id] = s; S.days[today()] = (S.days[today()] || 0) + 1; save(); st.i++; st.back = false; vFlash(st); }
    ACT.fyes = function () { rate(true); }; ACT.fno = function () { rate(false); };
  }

  // ---------- Mock ----------
  function vMock() {
    $sub.textContent = "Timed mixed tests";
    var html = '<div class="card"><h2>Mock test</h2><p class="muted">In the ICAI paper, 30 of 100 marks are case-based MCQs (no negative marking). A mock here gives you 30 questions in 54 minutes, then a full review. Answers count toward your review schedule.</p>';
    html += '<button class="btn block" data-act="mock" data-arg="G1">Group I mixed (Papers 1-3)</button>';
    html += '<button class="btn block" data-act="mock" data-arg="G2">Group II mixed (Papers 4-6)</button>';
    PAPERS.forEach(function (p) { html += '<button class="btn ghost block" data-act="mock" data-arg="' + p.id + '">Paper ' + p.no + ': ' + h(p.name) + '</button>'; });
    html += '</div><div class="card"><h2>Starred questions</h2><button class="btn ghost block" data-act="starred">Practise starred (' + Object.keys(S.star).length + ')</button></div>';
    html += '<div class="card"><h2>History</h2>';
    if (!S.mocks.length) html += '<p class="muted">No mocks yet.</p>';
    S.mocks.slice(0, 15).forEach(function (m) { html += '<div class="kv"><span>' + fmtDate(dayToDate(m.d)) + ' &middot; ' + h(m.t) + '</span><span><b>' + m.r + '/' + m.n + '</b> (' + pct(m.r / m.n) + '%)</span></div>'; });
    $view.innerHTML = html + '</div>';
  }
  ACT.mock = function (k) {
    var pool = k === "G1" ? QB.filter(function (q) { return P[q.p].group === 1; }) : k === "G2" ? QB.filter(function (q) { return P[q.p].group === 2; }) : paperQs(k);
    var list = shuffle(pool).slice(0, 30);
    startQuiz(list, { title: "Mock: " + (k === "G1" ? "Group I" : k === "G2" ? "Group II" : P[k].short), mock: true, timed: list.length * 108 });
  };
  ACT.starred = function () { var l = QB.filter(function (q) { return S.star[q.id]; }); if (!l.length) { alert2("Star questions during practice to collect them here."); return; } startQuiz(shuffle(l), { title: "Starred" }); };

  // ---------- Roadmap ----------
  function vPlan() {
    var w = curWeek();
    $sub.textContent = w < 1 ? "Starts " + fmtDate(dayToDate(RSTART)) : "Week " + w + " of " + ROADMAP.weeks.length;
    var html = '<div class="card"><h2>How the weeks are built</h2><p class="muted" style="margin:0">' + h(ROADMAP.hoursNote) + '</p></div>';
    ROADMAP.phases.forEach(function (ph) {
      var done = 0, tot = 0;
      html += '<div class="card"><h2>' + h(ph.name) + '</h2><div class="muted">Weeks ' + ph.weeks[0] + '-' + ph.weeks[1] + ' &middot; ' + fmtDate(dayToDate(RSTART + (ph.weeks[0] - 1) * 7)) + ' to ' + fmtDate(dayToDate(RSTART + ph.weeks[1] * 7 - 1)) + '</div>';
      ROADMAP.weeks.forEach(function (r) {
        if (r[0] < ph.weeks[0] || r[0] > ph.weeks[1]) return;
        html += '<div class="wk' + (r[0] === w ? " cur" : "") + '" id="wk' + r[0] + '"><div class="dt">Week ' + r[0] + ' &middot; ' + weekRange(r[0]) + '</div><b>' + h(r[1]) + '</b>';
        r[2].forEach(function (t, i) { tot++; if (S.tasks[r[0] + "." + i]) done++; html += taskHtml(r[0], i, t); });
        html += '</div>';
      });
      html += '</div>';
    });
    $view.innerHTML = html;
    var el = document.getElementById("wk" + w); if (el) setTimeout(function () { el.scrollIntoView({ block: "center" }); }, 50);
  }

  // ---------- More ----------
  function vMore() {
    $sub.textContent = "Rules, resources, settings";
    var seg = vMore.seg || "rules";
    var html = '<div class="seg">' + [["rules", "ICAI rules"], ["res", "Resources"], ["set", "Settings"]].map(function (s) { return '<button class="' + (seg === s[0] ? "on" : "") + '" data-act="seg" data-arg="' + s[0] + '">' + s[1] + '</button>'; }).join("") + '</div>';
    if (seg === "rules") html += RULES;
    if (seg === "res") html += RES;
    if (seg === "set") html += settingsHtml();
    $view.innerHTML = html;
  }
  ACT.seg = function (s) { vMore.seg = s; vMore(); };
  var RULES = '<div class="card"><h2>Your route: direct entry to Intermediate</h2><ul class="tight">' +
    '<li>Graduates can skip Foundation. A non-commerce graduate (your BTech) needs at least <b>60%</b> aggregate; commerce graduates need 55%.</li>' +
    '<li>No articleship is needed before the Intermediate exam. You must complete an <b>8-month study period</b> from registration, counted to the 1st of the exam month.</li>' +
    '<li>Register by <b>1 Jan 2027</b> for September 2027, by <b>1 May 2027</b> for January 2028, by 1 Sep 2027 for May 2028.</li>' +
    '<li>Registration fee: Rs 18,000 for both groups. Registration is valid for 5 years.</li></ul></div>' +
    '<div class="card"><h2>Exam pattern</h2><ul class="tight">' +
    '<li>Exams three times a year: January, May, September.</li>' +
    '<li>Six papers of 100 marks in two groups. Group I: Advanced Accounting; Corporate and Other Laws; Taxation. Group II: Cost and Management Accounting; Auditing and Ethics; FM and SM.</li>' +
    '<li>Each paper: 30% case-based MCQs, 70% descriptive. No negative marking.</li>' +
    '<li>Pass: 40% in each paper and 50% aggregate in the group. You may take the groups in different sittings.</li>' +
    '<li>Exemption: 60% or more in a paper of a failed group exempts that paper for the next three exams.</li>' +
    '<li>Taxation: from May 2027 the Income-tax part follows the Income-tax Act, 2025 (tax year 2026-27, Finance Act 2026). January 2027 is the last attempt on the 1961 Act.</li></ul></div>' +
    '<div class="card"><h2>After Intermediate</h2><ul class="tight">' +
    '<li>After passing both groups: 4-week ICITSS, then 2 years of practical training (articleship), then AICITSS, then Final.</li>' +
    '<li>Articleship is full-time training under a practising CA, so it will need a decision about your job. That decision is only due after you pass Intermediate.</li>' +
    '<li>As a Central Government employee, inform or take permission from your office for the course as your service rules require.</li></ul>' +
    '<p class="muted">Source: ICAI FAQs on the current scheme (updated 29 Jul 2026). Check icai.org before registering.</p></div>';
  var RES = '<div class="card"><h2>Official ICAI material (free)</h2><ul class="tight">' +
    '<li><a href="https://www.icai.org/post/bos-knowledge-portal">BoS Knowledge Portal</a>: study material, RTPs, MTPs, past papers with suggested answers</li>' +
    '<li><a href="https://boslive.icai.org/">BoS Live</a>: free ICAI lectures and announcements</li>' +
    '<li><a href="https://eservices.icai.org/">ICAI SSP portal</a>: registration</li>' +
    '<li><a href="https://www.icai.org/category/bos-important-announcements">BoS announcements</a>: exam applicability, statutory updates</li></ul></div>' +
    '<div class="card"><h2>How to use RTPs, MTPs and past papers</h2><ul class="tight">' +
    '<li><b>RTP</b> (Revision Test Paper) comes out about 2 months before each exam and covers amendments. Do it in Phase 3.</li>' +
    '<li><b>MTP</b> (Mock Test Paper) comes in two series. Write each paper in 3 hours on paper, then check against ICAI answers.</li>' +
    '<li><b>Past papers</b>: do the last 4 attempts under the new scheme in the final 6 weeks.</li>' +
    '<li>This app covers concept and MCQ practice. Descriptive answers and long numericals still need pen and paper from the study material.</li></ul></div>' +
    '<div class="card"><h2>About the question bank</h2><p class="muted">Questions are written around the ICAI syllabus and the style of its case-based MCQs. They are not copied from ICAI papers. Tax rates and limits follow the law in force when the app was built (Dec 2026); always check them against the latest ICAI study material and statutory updates.</p></div>';
  function settingsHtml() {
    return '<div class="card"><h2>Settings</h2>' +
      '<div class="kv"><span>New questions per day</span><span><input type="number" id="npd" min="0" max="100" value="' + S.cfg.newPerDay + '" style="width:70px"></span></div>' +
      '<div class="kv"><span>Group I exam date</span><span><input type="date" id="g1" value="' + S.cfg.g1 + '"></span></div>' +
      '<div class="kv"><span>Group II exam date</span><span><input type="date" id="g2" value="' + S.cfg.g2 + '"></span></div>' +
      '<button class="btn block" data-act="saveset">Save settings</button></div>' +
      '<div class="card"><h2>Backup</h2><p class="muted">Your progress is stored only on this phone. Copy this code somewhere safe (for example, email it to yourself). Paste it back here to restore.</p><textarea id="bk"></textarea><div class="row" style="margin-top:8px"><button class="btn small" data-act="export">Show my backup code</button><button class="btn small ghost" data-act="import">Restore from code</button></div></div>' +
      '<div class="card"><h2>Progress</h2><div class="kv"><span>Questions seen</span><span>' + Object.keys(S.q).length + ' of ' + QB.length + '</span></div><div class="kv"><span>Flashcards reviewed</span><span>' + Object.keys(S.f).length + ' of ' + FC.length + '</span></div><div class="kv"><span>App version</span><span>1.0</span></div><button class="btn ghost block" data-act="reset">Reset all progress</button></div>';
  }
  ACT.saveset = function () {
    S.cfg.newPerDay = Math.max(0, Math.min(100, +document.getElementById("npd").value || 0));
    S.cfg.g1 = document.getElementById("g1").value || S.cfg.g1;
    S.cfg.g2 = document.getElementById("g2").value || S.cfg.g2;
    save(); alert2("Saved.");
  };
  ACT.export = function () { var t = document.getElementById("bk"); t.value = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); t.select(); };
  ACT.import = function () {
    try { var o = JSON.parse(decodeURIComponent(escape(atob(document.getElementById("bk").value.trim())))); if (!o.q) throw 0; S = o; save(); load(); alert2("Progress restored."); }
    catch (e) { alert2("That code could not be read. Copy the whole code and try again."); }
  };
  var resetArmed = false;
  ACT.reset = function (a, el) {
    if (!resetArmed) { resetArmed = true; el.textContent = "Tap again to erase everything"; el.style.color = "#C0392B"; return; }
    localStorage.removeItem(KEY); load(); resetArmed = false; vMore();
  };

  load();
  render();
})();
