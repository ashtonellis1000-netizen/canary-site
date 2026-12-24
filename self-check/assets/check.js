/* Canary self-check.
   Answers live only in the `answers` object below, in memory.
   No storage, no cookies, no URL params, no network requests. */
(function () {
  'use strict';

  var CONTACT_URL = '../contact/index.html';

  // ---------- Questions ----------
  var Q = [
    {
      id: 'business', type: 'choice',
      title: 'What kind of business do you run?',
      hint: 'Helps tailor your first steps.',
      options: [
        { label: 'Contractor / trades', work: 'jobs' },
        { label: 'Accounting or bookkeeping', work: 'client files' },
        { label: 'Real estate or property management', work: 'listings and tenants' },
        { label: 'Marketing or creative', work: 'client projects' },
        { label: 'Logistics or distribution', work: 'orders and shipments' },
        { label: 'Hospitality', work: 'bookings and guests' },
        { label: 'Other', work: 'day-to-day work' }
      ]
    },
    {
      id: 'size', type: 'choice',
      title: 'How many people work in the business?',
      hint: '',
      options: [
        { label: '1–4' }, { label: '5–10' }, { label: '11–20' }, { label: '21–35' }, { label: 'More than 35' }
      ]
    },
    {
      id: 'sink', type: 'choice',
      title: 'Where does the most time go to repeat work?',
      hint: 'Pick the biggest one.',
      options: [
        { label: 'Following up with leads and customers', task: 'follow-ups with leads and customers' },
        { label: 'Writing estimates or quotes', task: 'estimates and quotes' },
        { label: 'Scheduling and dispatch', task: 'scheduling and dispatch' },
        { label: 'Invoices and paperwork', task: 'invoices and paperwork' },
        { label: 'Answering the same questions over and over', task: 'answering the same questions' },
        { label: 'Finding information that’s scattered', task: 'finding scattered information' }
      ]
    },
    {
      id: 'retype', type: 'choice', scored: true, short: 'Retyping information',
      title: 'How often does your team retype the same information from one place to another?',
      hint: '',
      options: [{ label: 'Rarely' }, { label: 'Sometimes' }, { label: 'Often' }, { label: 'Every day' }],
      points: [0, 1, 2, 3]
    },
    {
      id: 'ai', type: 'choice', scored: true, short: 'How the team uses AI',
      title: 'How does your team use AI tools today?',
      hint: '',
      options: [
        { label: 'We don’t yet' },
        { label: 'A few people try things on their own' },
        { label: 'Some people use them regularly' },
        { label: 'We have a shared way of using them' }
      ],
      points: [3, 2, 1, 0]
    },
    {
      id: 'hours', type: 'number',
      title: 'Roughly how many hours a week does your team spend on that repeat work, in total?'
    },
    {
      id: 'pickup', type: 'choice', scored: true, short: 'Picking up work when someone is out',
      title: 'When someone is out, can the rest of the team find what they need and pick up the work?',
      hint: '',
      options: [{ label: 'Yes, easily' }, { label: 'Usually' }, { label: 'Often not' }, { label: 'Rarely' }],
      points: [0, 1, 2, 3]
    },
    {
      id: 'known', type: 'choice', scored: true, short: 'Knowing which tasks cost the most',
      title: 'Do you know which repetitive tasks cost your team the most time?',
      hint: '',
      options: [{ label: 'Yes, we track it' }, { label: 'Roughly' }, { label: 'Not really' }],
      points: [0, 1, 2]
    }
  ];
  var BY_ID = {};
  Q.forEach(function (q) { BY_ID[q.id] = q; });
  var MAX_SCORE = Q.reduce(function (s, q) { return s + (q.scored ? Math.max.apply(null, q.points) : 0); }, 0); // 11

  var BANDS = [
    { min: 0, max: 3, name: 'Mostly under control',
      line: 'Not much repeat work is slipping through. Keep it that way as the tools change.' },
    { min: 4, max: 7, name: 'Time is leaking',
      line: 'Some repeat work is taking more time than it needs to. Worth finding where, and fixing one thing first.' },
    { min: 8, max: 11, name: 'A lot of time is going to repeat work',
      line: 'Repeat work is taking a real share of the week. That also makes it the clearest place to start.' }
  ];

  // ---------- State (memory only) ----------
  var answers;      // { business: idx, size: idx, ..., hoursRaw: '', peopleRaw: '', hours: number|null, people: number|null }
  var current = -1; // index into Q, -1 = intro
  function reset() {
    answers = { hoursRaw: '', peopleRaw: '', hours: null, people: null };
  }
  reset();

  // ---------- Helpers ----------
  var $ = function (id) { return document.getElementById(id); };
  var intro = $('intro'), qScreen = $('q-screen'), rScreen = $('r-screen');

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // Up to 2 decimals, so a typed 1.25 stays 1.25 and the weekly figure × 52 matches the yearly one.
  function fmt(n) {
    var r = Math.round(n * 100) / 100;
    return r.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  function opt(id) { var i = answers[id]; return i == null ? null : BY_ID[id].options[i]; }
  function pts(id) { return BY_ID[id].points[answers[id]]; }
  function ptsLabel(p) { return p + (p === 1 ? ' pt' : ' pts'); }

  function show(el) {
    [intro, qScreen, rScreen].forEach(function (s) { s.hidden = s !== el; s.classList.remove('enter'); });
    void el.offsetWidth; // restart entry animation
    el.classList.add('enter');
  }
  function focusHeading(el) {
    window.scrollTo(0, 0);
    if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  }

  // ---------- Validation for Q6 ----------
  var NUM_RE = /^(\d+(\.\d+)?|\.\d+)$/;
  function checkHours(raw) {
    var s = raw.trim();
    if (!s) return { ok: true, value: null };
    if (/^-/.test(s) && NUM_RE.test(s.slice(1))) return { ok: false, msg: 'Hours can’t be negative. Enter a number like 12 or 7.5, or leave it blank.' };
    if (!NUM_RE.test(s)) return { ok: false, msg: 'Use digits only, like 12 or 7.5. Or leave it blank to skip.' };
    var v = parseFloat(s);
    if (v === 0) return { ok: false, msg: 'Enter a number above 0, or leave it blank to skip.' };
    if (v > 1000) return { ok: false, msg: 'That’s over 1,000 hours a week. Check the number, or leave it blank to skip.' };
    return { ok: true, value: v };
  }
  function checkPeople(raw) {
    var s = raw.trim();
    if (!s) return { ok: true, value: null };
    if (/^-/.test(s)) return { ok: false, msg: 'People can’t be negative. Enter a whole number like 3, or leave it blank.' };
    if (NUM_RE.test(s) && !/^\d+$/.test(s)) return { ok: false, msg: 'Use a whole number of people, like 3.' };
    if (!/^\d+$/.test(s)) return { ok: false, msg: 'Use digits only, like 3. Or leave it blank.' };
    var v = parseInt(s, 10);
    if (v === 0) return { ok: false, msg: 'Enter at least 1, or leave it blank.' };
    if (v > 10000) return { ok: false, msg: 'That number looks too high. Check it, or leave it blank.' };
    return { ok: true, value: v };
  }

  // ---------- Question screen ----------
  function renderQuestion(i) {
    current = i;
    var q = Q[i], n = i + 1, total = Q.length, last = i === total - 1;
    var h = '';
    h += '<div class="progress">' +
      '<p class="mono" id="q-progress">Question ' + n + ' of ' + total + '</p>' +
      '<div class="pbar" role="progressbar" aria-labelledby="q-progress" aria-valuemin="1" aria-valuemax="' + total +
      '" aria-valuenow="' + n + '" aria-valuetext="Question ' + n + ' of ' + total + '"><span style="width:' + (n / total * 100) + '%"></span></div>' +
      '</div>';

    if (q.type === 'choice') {
      h += '<fieldset' + (q.hint ? ' aria-describedby="q-hint"' : '') + '>' +
        '<legend><h2 class="q-title" id="q-title" tabindex="-1">' + esc(q.title) + '</h2></legend>' +
        (q.hint ? '<p class="q-hint" id="q-hint">' + esc(q.hint) + '</p>' : '<div style="height:14px"></div>') +
        '<div class="opts' + (q.options.length > 4 ? ' many' : '') + '">';
      q.options.forEach(function (o, k) {
        var idAttr = 'o-' + q.id + '-' + k;
        h += '<label class="opt" for="' + idAttr + '"><input type="radio" id="' + idAttr + '" name="q-' + q.id + '" value="' + k + '"' +
          (answers[q.id] === k ? ' checked' : '') + '><span class="opt-box"><span class="dot" aria-hidden="true"></span><span>' +
          esc(o.label) + '</span></span></label>';
      });
      h += '</div></fieldset>';
    } else {
      var sink = opt('sink');
      h += '<div>' +
        '<h2 class="q-title" id="q-title" tabindex="-1">' + esc(q.title) + '</h2>' +
        '<p class="q-hint" id="q-hint">Optional. A rough guess is fine. Leave it blank to skip.' +
        (sink ? ' You picked: <b>' + esc(sink.label) + '</b>.' : '') + '</p>' +
        '<div class="fields">' +
          '<div class="field">' +
            '<label for="f-hours">Hours per week, whole team</label>' +
            '<div class="inwrap"><input id="f-hours" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" aria-describedby="f-hours-err f-hours-unit">' +
            '<span class="mono unit" id="f-hours-unit">hours / week</span></div>' +
            '<p class="err" id="f-hours-err" aria-live="polite"></p>' +
          '</div>' +
          '<div class="field small">' +
            '<label for="f-people">How many people do that work? (optional)</label>' +
            '<div class="inwrap"><input id="f-people" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="f-people-err f-people-unit">' +
            '<span class="mono unit" id="f-people-unit">people</span></div>' +
            '<p class="err" id="f-people-err" aria-live="polite"></p>' +
          '</div>' +
        '</div></div>';
    }

    var answered = q.type !== 'choice' || answers[q.id] != null;
    h += '<div class="qnav">' +
      '<button type="button" class="btn ghost" id="b-back"><span class="arr back" aria-hidden="true">&larr;</span> Back</button>' +
      '<span class="qnav-r">' +
        (q.type === 'number' ? '<button type="button" class="btn ghost" id="b-skip">Skip</button>' : '') +
        '<button type="button" class="btn" id="b-next"' + (answered ? '' : ' disabled aria-describedby="need"') + '>' +
        (last ? 'See my result' : 'Next') + ' <span class="arr" aria-hidden="true">&rarr;</span></button>' +
      '</span></div>' +
      (q.type === 'choice' ? '<p class="mono need" id="need"' + (answered ? ' hidden' : '') + '>Choose an answer to continue.</p>' : '');

    qScreen.innerHTML = h;
    if (q.type === 'number') {
      $('f-hours').value = answers.hoursRaw;
      $('f-people').value = answers.peopleRaw;
    }
    show(qScreen);
    focusHeading($('q-title'));
  }

  function goNext() {
    var q = Q[current];
    if (q.type === 'choice') {
      if (answers[q.id] == null) return;
    } else if (!commitNumbers()) {
      return;
    }
    if (current < Q.length - 1) renderQuestion(current + 1);
    else renderResult();
  }
  function goBack() {
    if (current > 0) renderQuestion(current - 1);
    else goIntro();
  }

  function setErr(inputId, msg) {
    var input = $(inputId), err = $(inputId + '-err');
    err.textContent = msg || '';
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }
  function commitNumbers() {
    answers.hoursRaw = $('f-hours').value;
    answers.peopleRaw = $('f-people').value;
    var hRes = checkHours(answers.hoursRaw), pRes = checkPeople(answers.peopleRaw);
    setErr('f-hours', hRes.ok ? '' : hRes.msg);
    setErr('f-people', pRes.ok ? '' : pRes.msg);
    if (!hRes.ok) { $('f-hours').focus(); return false; }
    if (!pRes.ok) { $('f-people').focus(); return false; }
    answers.hours = hRes.value;
    answers.people = pRes.value;
    return true;
  }

  qScreen.addEventListener('change', function (e) {
    var t = e.target;
    if (t.type !== 'radio') return;
    var q = Q[current];
    answers[q.id] = parseInt(t.value, 10);
    var next = $('b-next'), need = $('need');
    next.disabled = false;
    next.removeAttribute('aria-describedby');
    if (need) need.hidden = true;
  });
  qScreen.addEventListener('input', function (e) {
    if (e.target.id === 'f-hours') { answers.hoursRaw = e.target.value; setErr('f-hours', ''); }
    if (e.target.id === 'f-people') { answers.peopleRaw = e.target.value; setErr('f-people', ''); }
  });
  qScreen.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var t = e.target;
    if (t.type === 'radio' || t.tagName === 'INPUT') { e.preventDefault(); goNext(); }
  });
  qScreen.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'b-next') goNext();
    else if (b.id === 'b-back') {
      if (Q[current].type === 'number') { // keep what was typed, even if not valid yet
        answers.hoursRaw = $('f-hours').value; answers.peopleRaw = $('f-people').value;
        var hr = checkHours(answers.hoursRaw), pr = checkPeople(answers.peopleRaw);
        answers.hours = hr.ok ? hr.value : null; answers.people = pr.ok ? pr.value : null;
      }
      goBack();
    } else if (b.id === 'b-skip') {
      $('f-hours').value = ''; $('f-people').value = '';
      goNext(); // validates the now-blank fields: stores hours = null, people = null
    }
  });

  // ---------- Result ----------
  function steps() {
    var sink = opt('sink'), biz = opt('business');
    var task = sink ? sink.task : 'your biggest repeat task';
    var work = biz ? biz.work : 'day-to-day work';
    var ai = answers.ai, pickup = answers.pickup, known = answers.known, retype = answers.retype;
    var s = [];

    // 1. Teach
    if (ai <= 1) s.push({ k: 'Teach', t: 'Teach the whole team to use AI on ' + task + ', practicing on your own ' + work + ' with private details removed.' });
    else if (ai === 2) s.push({ k: 'Teach', t: 'Get everyone using AI the same way on ' + task + ', not just the people who already do.' });
    else s.push({ k: 'Teach', t: 'Tighten how the team gives AI clear instructions and checks the results on ' + task + '.' });

    // 2. Identify
    if (known === 2) s.push({ k: 'Identify', t: 'Time one repeat task for a week to see where the hours actually go.' });
    else if (known === 1) s.push({ k: 'Identify', t: 'Turn “roughly” into a short list: the three repeat tasks that cost the most each week.' });
    else s.push({ k: 'Identify', t: 'Use what you already track to pick the one repeat task that costs the most.' });

    // 3. Improve / create efficiency
    if (pickup >= 2) s.push({ k: 'Improve', t: 'Organize everyday information in one place so anyone can find it and pick up the work.' });
    else if (retype >= 2) s.push({ k: 'Improve', t: 'Cut the retyping: enter each piece of information once, in one place.' });
    else s.push({ k: 'Improve', t: 'Fix the one task you picked, and measure its time before and after.' });
    return s;
  }

  function renderResult() {
    current = Q.length; // past the last question
    var scored = Q.filter(function (q) { return q.scored; });
    var score = scored.reduce(function (s, q) { return s + pts(q.id); }, 0);
    var band = BANDS.filter(function (b) { return score >= b.min && score <= b.max; })[0];
    var sink = opt('sink');

    var h = '<p class="mono eyebrow">Your result</p>' +
      '<h2 class="band-title" id="r-title" tabindex="-1">' + esc(band.name) + '</h2>';

    // Score + meter
    var cells = '';
    for (var i = 0; i < MAX_SCORE; i++) cells += '<i' + (i < score ? ' class="on"' : '') + '></i>';
    h += '<div class="score">' +
      '<p class="score-num"><span>' + score + '</span><span class="of">/ ' + MAX_SCORE + '</span>' +
      '<span class="sr-only"> Time-loss score: ' + score + ' out of ' + MAX_SCORE + '.</span></p>' +
      '<div class="meter" aria-hidden="true">' + cells + '</div>' +
      '<div class="meter-scale mono" aria-hidden="true"><span>0 · Less time lost</span><span>' + MAX_SCORE + ' · More</span></div>' +
      '<p class="score-exp"><b>' + esc(band.line) + '</b></p>' +
      '</div>';

    // Top sink + hours
    var hoursHtml;
    if (answers.hours != null) {
      var yr = (Math.round(answers.hours * 100) / 100) * 52; // from the shown weekly number, so the sum matches
      hoursHtml = '<h3 class="mono">Your estimate</h3>' +
        '<p class="big">About ' + fmt(answers.hours) + ' hours a week</p>' +
        '<p class="sub">That’s about <b>' + fmt(yr) + ' hours a year</b> (' + fmt(answers.hours) + ' × 52 weeks). Based only on the number you entered' +
        (answers.people != null ? ', shared across ' + answers.people.toLocaleString('en-US') + (answers.people === 1 ? ' person' : ' people') : '') + '.</p>';
    } else {
      hoursHtml = '<h3 class="mono">Hours</h3><p class="sub" style="margin-top:0">You skipped the hours question.</p>';
    }
    h += '<div class="grid2">' +
      '<div class="card"><h3 class="mono">Biggest time sink</h3><p class="big">' + esc(sink ? sink.label : '—') + '</p></div>' +
      '<div class="card">' + hoursHtml + '</div>' +
      '</div>';

    // First steps
    h += '<div class="block"><h3 class="mono">First steps</h3><ol class="steps">';
    steps().forEach(function (st, k) {
      h += '<li><span class="n" aria-hidden="true">0' + (k + 1) + '</span><span class="mono k">' + esc(st.k) + '</span><span class="t">' + esc(st.t) + '</span></li>';
    });
    h += '</ol></div>';

    // Breakdown
    h += '<div class="block"><h3 class="mono">How your score was made</h3><ul class="bd">';
    scored.forEach(function (q) {
      h += '<li><span><span class="q">' + esc(q.short) + '</span><span class="a">' + esc(opt(q.id).label) + '</span></span>' +
        '<span class="p">' + ptsLabel(pts(q.id)) + '</span></li>';
    });
    h += '<li class="total"><span class="a">Total</span><span class="p">' + score + ' / ' + MAX_SCORE + '</span></li></ul>';

    h += '<details class="how"><summary>How this was calculated</summary><div class="how-body">' +
      '<p>Four answers are scored and added up, for a total from 0 to 11.</p>' +
      '<ul>' +
        '<li><b>Retyping:</b> Rarely 0, Sometimes 1, Often 2, Every day 3.</li>' +
        '<li><b>AI use:</b> We don’t yet 3, A few people try 2, Some use them regularly 1, Shared way 0.</li>' +
        '<li><b>Picking up work:</b> Yes, easily 0, Usually 1, Often not 2, Rarely 3.</li>' +
        '<li><b>Knowing where time goes:</b> Yes, we track it 0, Roughly 1, Not really 2.</li>' +
      '</ul>' +
      '<p><b>0–3</b> Mostly under control. <b>4–7</b> Time is leaking. <b>8–11</b> A lot of time is going to repeat work.</p>' +
      '<p>Business type and team size are not scored. The biggest time sink is the answer you picked. Hours are only shown if you entered them: your weekly number, and that number × 52 for a year. Nothing else is estimated.</p>' +
      '<p>The first steps follow Canary’s order: teach the team, identify the gaps, then improve. They change with your answers on AI use, knowing where time goes, picking up work, and retyping.</p>' +
      '</div></details></div>';

    h += '<div class="actions">' +
      '<button type="button" class="btn ghost" id="b-answers"><span class="arr back" aria-hidden="true">&larr;</span> Back to answers</button>' +
      '<button type="button" class="btn ghost" id="b-restart">Start over</button>' +
      '</div>';

    h += '<div class="cta"><div><h2>Bring one stuck task.</h2><p style="margin-top:14px">The first discovery call is free.</p></div>' +
      '<a class="btn big" href="' + CONTACT_URL + '">Book a free call <span class="arr" aria-hidden="true">&rarr;</span></a></div>';

    rScreen.innerHTML = h;
    show(rScreen);
    focusHeading($('r-title'));
  }

  rScreen.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'b-answers') renderQuestion(Q.length - 1);
    else if (b.id === 'b-restart') { reset(); goIntro(); }
  });

  // ---------- Intro ----------
  function goIntro() {
    current = -1;
    qScreen.innerHTML = ''; rScreen.innerHTML = '';
    show(intro);
    focusHeading($('intro-title'));
  }
  $('b-start').addEventListener('click', function () { renderQuestion(0); });

  // Large brand mark as the intro image (clone of the header mark).
  var mark = document.querySelector('.head .mark');
  if (mark) {
    var big = mark.cloneNode(true);
    big.removeAttribute('class');
    big.setAttribute('focusable', 'false');
    $('hero-art').appendChild(big);
  }
})();
