/* Canary self-check.
   Answers live only in the `answers` object below, in memory.
   No storage, no cookies, no URL params.
   One network request, and only if the visitor submits the optional email form
   on the result screen (see "Optional email" below). */
(function () {
  'use strict';

  var CONTACT_URL = '../contact/index.html';

  // ---------- Questions ----------
  // Scored questions (retype, slip, out, extra) list their points in option order.
  var Q = [
    {
      id: 'sink', label: 'Your week',
      title: 'What ate the most of your team’s time last week?',
      hint: 'Pick the biggest one.',
      options: ['Following up with people', 'Quotes and estimates', 'Scheduling and rescheduling', 'Paperwork and data entry',
        'Answering the same questions', 'Hunting for information', 'Nothing stands out'],
      jobs: ['following up with people', 'quotes and estimates', 'scheduling', 'paperwork and data entry',
        'answering the same questions', 'hunting for information', 'repeat work']
    },
    {
      id: 'retype', label: 'Across the team',
      title: 'How often does someone retype something that’s already written down somewhere else?',
      options: ['Almost never', 'A few times a month', 'A few times a week', 'Most days'],
      points: [0, 1, 2, 3]
    },
    {
      id: 'slip', label: 'Across the team',
      title: 'When something slips, who usually notices first?',
      hint: 'A late reply, a missed follow-up, a wrong detail.',
      options: ['Things rarely slip', 'One of us, in time', 'The customer', 'Nobody, until it’s a problem'],
      points: [0, 1, 2, 3]
    },
    {
      id: 'out', label: 'Across the team',
      title: 'When a key person is out, what happens to their work?',
      options: ['Someone picks it up, no problem', 'It gets done after a few calls and texts', 'It waits until they’re back',
        'It lands on me, on top of my own work'],
      points: [0, 1, 2, 3]
    },
    {
      id: 'extra', label: 'About {job}',
      title: 'In a normal week, how many extra hours go to retyping, chasing and fixing?',
      hint: 'Whole team, added up. Leave out the time the work should take. A rough guess is fine. Round to the nearest whole hour.',
      options: ['Under 2 hours', '2 to 5 hours', '6 to 15 hours', 'More than 15 hours', 'I couldn’t tell you'],
      points: [0, 1, 2, 3, 0]
    },
    {
      id: 'ai', label: 'Your team',
      title: 'How does your team use AI today?',
      options: ['We don’t yet', 'A few people try it on their own', 'Most of us use it, each our own way',
        'We share one way of using it, and someone checks the work', 'It’s off limits here']
    },
    {
      id: 'same', label: 'About {job}',
      title: 'Does everyone handle it the same way?',
      options: ['Yes, and it’s written down', 'Mostly, but it’s in people’s heads', 'No, everyone has their own way', 'It changes every time']
    },
    {
      id: 'goal', label: 'Last one',
      title: 'If some of that time came back, where would it go first?',
      options: ['Taking on more customers', 'Replying and delivering faster', 'Better work for the customers we have',
        'Getting everyone home on time', 'Not sure yet']
    }
  ];
  var BY_ID = {};
  Q.forEach(function (q) { BY_ID[q.id] = q; });

  // Option positions the rules refer to by name.
  var NOTHING = 6, UNKNOWN = 4, SHARED = 3, OFF_LIMITS = 4;

  // ---------- State (memory only) ----------
  var answers;      // question id -> chosen option index
  var current = -1; // index into Q, -1 = intro, Q.length = result
  function reset() { answers = {}; }
  reset();

  // ---------- Rules: first match wins ----------
  function pts(a, id) { return BY_ID[id].points[a[id]]; }
  function classify(a) {
    var retype = pts(a, 'retype'), slip = pts(a, 'slip'), out = pts(a, 'out'), extra = pts(a, 'extra');
    if (retype + slip + out + extra <= 3 && Math.max(retype, slip, out, extra) < 3) return 'control';
    if (a.sink !== NOTHING && retype + slip + out >= 1 && extra >= 1 && a.ai === SHARED && a.same <= 1) return 'build';
    return 'training';
  }

  // ---------- Result copy ----------
  var EXTRA_LINES = [
    'Retyping, chasing and fixing add less than 2 hours in a normal week.',
    'Retyping, chasing and fixing add 2 to 5 hours in a normal week.',
    'Retyping, chasing and fixing add 6 to 15 hours in a normal week.',
    'Retyping, chasing and fixing add more than 15 hours in a normal week.',
    'You couldn’t say how much extra time goes to retyping, chasing and fixing.'
  ];
  // Order matters: ties go to the first one listed. Index = points.
  var LEAK_LINES = [
    ['out', ['', 'When a key person is out, it takes calls and texts to keep things moving.',
      'When a key person is out, their work waits.', 'When a key person is out, their work lands on you.']],
    ['slip', ['', 'When something slips, one of you has to catch it.',
      'When something slips, the customer usually notices first.', 'When something slips, nobody notices until it’s a problem.']],
    ['retype', ['', 'Someone retypes the same information a few times a month.',
      'Someone retypes the same information a few times a week.', 'Someone retypes the same information most days.']]
  ];
  var GOAL_LINES = [
    'If some time came back, you’d take on more customers.',
    'If some time came back, you’d reply and deliver faster.',
    'If some time came back, you’d do better work for the customers you have.',
    'If some time came back, you’d get everyone home on time.',
    ''
  ];
  var FORM_NOTE = 'The form starts the conversation. It doesn’t lock in a time or charge you. ';

  function job(a) { return BY_ID.sink.jobs[a.sink]; }

  function leakLine(a) {
    var best = '', top = 0;
    LEAK_LINES.forEach(function (l) {
      var p = pts(a, l[0]);
      if (p > top) { top = p; best = l[1][p]; }
    });
    return best;
  }

  function stepOne(a) {
    if (a.sink === NOTHING) return 'have everyone note any task they do more than twice.';
    if (a.extra === UNKNOWN) {
      return a.ai === OFF_LIMITS
        ? 'list each step of ' + job(a) + ' as it really happens, and count the times someone retypes, chases or fixes something.'
        : 'count the times someone retypes, chases or fixes something for ' + job(a) + '.';
    }
    return 'have one person write down each step of ' + job(a) + ', as it really happens.';
  }

  function controlCopy(a) {
    var take = 'Nothing you told us needs a big fix.';
    if (pts(a, 'retype') === 2) take = 'Watch for repeat entries.';
    else if (pts(a, 'slip') === 2) take = 'Watch for customers catching mistakes first.';
    else if (pts(a, 'out') === 2) take = 'Watch for work waiting until someone returns.';
    else if (pts(a, 'extra') === 2) take = 'Those extra hours are the thing to watch.';
    if (a.ai <= 1) take += ' There’s no need to rush into AI. When you want to try it, start with one real job.';
    return {
      title: 'You’re in good shape.',
      verdict: 'Things are mostly under control.',
      line: 'Your answers don’t point to a big leak. You don’t need us right now.',
      take: take,
      stepsTitle: 'Keep it that way',
      steps: [
        ['', 'Write down one job that only one person knows how to do.'],
        ['', 'Pick one repeat task and time it for a week.'],
        ['', 'Check again when you hire, get busier or change tools.']
      ],
      quietCall: a.ai !== OFF_LIMITS
    };
  }

  function buildCopy(a) {
    return {
      title: 'You know the job. Now fix that one.',
      verdict: 'You’re ready for a focused system build.',
      line: 'You can name the job, you know roughly what it costs in extra hours, and your team already shares a way of using AI.',
      take: a.same === 0
        ? 'The steps are already written down. That gives you a solid place to start.'
        : 'The job mostly runs the same way, but it lives in people’s heads. Get it on paper before anyone builds anything.',
      stepsTitle: 'First steps',
      steps: [
        ['This week:', 'gather three real examples of ' + job(a) + ': an easy one, a normal one and a messy one.'],
        ['Next:', 'mark where information gets retyped, where someone waits, and where a person has to decide.'],
        ['Then:', 'fix that one job. Compare the extra hours before and after.']
      ],
      call: {
        title: 'Want a second set of eyes?',
        text: 'We start with your team and the real work, find the actual gap, then build only what helps. A person on your team still checks the result. On a free call, we’ll walk through this one job with you.',
        note: FORM_NOTE + 'If you don’t need a build, we’ll say so.'
      }
    };
  }

  function offLimitsCopy(a) {
    return {
      title: 'Fix the handoff first. No AI needed.',
      verdict: 'Your team would gain from training, but not on AI while it’s off limits.',
      line: 'Agree on one shared way to do the work.',
      take: '',
      stepsTitle: 'First steps',
      steps: [
        ['This week:', stepOne(a)],
        ['Next:', 'have a second person follow those steps, or handle one task from the list. Fix whatever trips them up.'],
        ['Then:', 'compare the extra time before and after.']
      ],
      closing: 'Canary’s training is built around AI, so we’re not the right fit while that rule stands.'
    };
  }

  function trainingTakeaway(a) {
    if (a.extra === UNKNOWN) return 'You don’t know what this costs yet. Measure first, then decide what to change.';
    if (a.ai === 0) return 'Your team hasn’t started with AI. That’s fine. They can learn it on a real job and build good habits from day one.';
    if (a.ai === 1) return 'A few people are already trying AI. Right now, what they learn stays with them.';
    if (a.ai === 2) return 'Your team already uses AI, but everyone does it differently. Agree on one way, and on who checks the work.';
    if (a.same >= 2) return 'Your team shares a way of using AI. What’s missing is a shared way to do the job itself.';
    if (a.sink === NOTHING) return 'Your team shares a way of using AI. What’s missing is one clear job to point it at.';
    return 'Your team is well set up. Before you build anything, find out where the extra hours come from.';
  }

  function trainingCopy(a) {
    if (a.ai === OFF_LIMITS) return offLimitsCopy(a);
    return {
      title: 'Start with your team, not another tool.',
      verdict: 'You’re ready for team training.',
      line: 'Time is leaking, and the first fix is a better shared way to do the work you already have.',
      take: trainingTakeaway(a),
      stepsTitle: 'First steps',
      steps: [
        ['This week:', stepOne(a)],
        ['Next:', 'practice AI on that one job as a team, with private details removed and a person checking the result.'],
        ['Then:', 'compare the extra time before and after. Keep what helps. Drop what doesn’t.']
      ],
      call: {
        title: 'Want help with that?',
        text: 'Canary teaches your team to use AI on its own work first. Then we find the real gaps, improve how the team works and measure what changed. The first call is free. Bring this result and we’ll talk through where to start.',
        note: FORM_NOTE + 'If training isn’t the right move, we’ll say so.'
      }
    };
  }
  var COPY = { control: controlCopy, build: buildCopy, training: trainingCopy };

  // ---------- Helpers ----------
  var $ = function (id) { return document.getElementById(id); };
  var intro = $('intro'), qScreen = $('q-screen'), rScreen = $('r-screen');

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function show(el) {
    [intro, qScreen, rScreen].forEach(function (s) { s.hidden = s !== el; s.classList.remove('enter'); });
    void el.offsetWidth; // restart entry animation
    el.classList.add('enter');
  }
  function focusHeading(el) {
    window.scrollTo(0, 0);
    if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  }

  // ---------- Question screen ----------
  function renderQuestion(i) {
    current = i;
    var q = Q[i], n = i + 1, total = Q.length, last = n === total;
    var answered = answers[q.id] != null;
    var h = '<div class="progress">' +
      '<p class="mono" id="q-progress">Question ' + n + ' of ' + total + '</p>' +
      '<div class="pbar" role="progressbar" aria-labelledby="q-progress" aria-valuemin="1" aria-valuemax="' + total +
      '" aria-valuenow="' + n + '" aria-valuetext="Question ' + n + ' of ' + total + '"><span style="width:' + (n / total * 100) + '%"></span></div>' +
      '</div>' +
      '<p class="mono eyebrow q-label" id="q-label">' + esc(q.label.replace('{job}', job(answers))) + '</p>' +
      '<fieldset aria-describedby="q-label' + (q.hint ? ' q-hint' : '') + '">' +
      '<legend><h2 class="q-title" id="q-title" tabindex="-1">' + esc(q.title) + '</h2></legend>' +
      (q.hint ? '<p class="q-hint" id="q-hint">' + esc(q.hint) + '</p>' : '') +
      '<div class="opts' + (q.options.length > 5 ? ' many' : '') + '">';
    q.options.forEach(function (label, k) {
      var id = 'o-' + q.id + '-' + k;
      h += '<label class="opt" for="' + id + '"><input type="radio" id="' + id + '" name="q-' + q.id + '" value="' + k + '"' +
        (answers[q.id] === k ? ' checked' : '') + '><span class="opt-box"><span class="dot" aria-hidden="true"></span><span>' +
        esc(label) + '</span></span></label>';
    });
    h += '</div></fieldset>' +
      '<div class="qnav">' +
      '<button type="button" class="btn ghost" id="b-back"><span class="arr back" aria-hidden="true">&larr;</span> Back</button>' +
      '<button type="button" class="btn" id="b-next"' + (answered ? '' : ' disabled aria-describedby="need"') + '>' +
      (last ? 'See my result' : 'Next') + ' <span class="arr" aria-hidden="true">&rarr;</span></button></div>' +
      '<p class="mono need" id="need"' + (answered ? ' hidden' : '') + '>Choose an answer to continue.</p>';

    qScreen.innerHTML = h;
    show(qScreen);
    focusHeading($('q-title'));
  }

  function goNext() {
    if (answers[Q[current].id] == null) return;
    if (current < Q.length - 1) renderQuestion(current + 1);
    else renderResult();
  }
  function goBack() {
    if (current > 0) renderQuestion(current - 1);
    else goIntro();
  }

  qScreen.addEventListener('change', function (e) {
    if (e.target.type !== 'radio') return;
    answers[Q[current].id] = parseInt(e.target.value, 10);
    $('b-next').disabled = false;
    $('b-next').removeAttribute('aria-describedby');
    $('need').hidden = true;
  });
  qScreen.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.type === 'radio') { e.preventDefault(); goNext(); }
  });
  qScreen.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'b-next') goNext();
    else if (b.id === 'b-back') goBack();
  });

  // ---------- Result ----------
  var HOW = '<details class="how"><summary>How we got this</summary><div class="how-body">' +
    '<p>Four answers show how much time is leaking: retyping, what happens when something slips, what happens when someone is out, and extra hours. Each counts from 0 (best) to 3 (worst). “I couldn’t tell you” counts as 0.</p>' +
    '<p>Then we check three results in this order. The first one that fits is yours.</p>' +
    '<ol>' +
    '<li><b>Mostly under control:</b> those four add up to 3 or less, and none of them is a 3.</li>' +
    '<li><b>Ready for a focused system build:</b> you named one job, it costs at least 2 extra hours a week, and you see at least some trouble with retyping, slips or absences. Your team also shares one checked way of using AI and handles the job mostly the same way.</li>' +
    '<li><b>Ready for team training:</b> everything else.</li>' +
    '</ol>' +
    '<p>Not using AI never counts as lost time. Your last answer only changes the wording. The cutoffs are our judgment, not a tested standard.</p>' +
    '</div></details>';

  var CAPTURE = '<section class="capture" aria-labelledby="capture-title">' +
    '<h3 id="capture-title">Want to talk about this result?</h3>' +
    '<p class="capture-text" id="capture-text">Optional. Your email, your result and your 8 answers go to Ashton at Canary, who will reply by email. Nothing is sent unless you press the button.</p>' +
    '<form class="capture-form" id="capture-form">' +
    '<input type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true" class="honey">' +
    '<div class="field"><label for="capture-email">Email</label>' +
    '<input id="capture-email" name="email" type="email" autocomplete="email" maxlength="254" required ' +
    'pattern="[^@\\s]+@[^@\\s]+\\.[^@\\s]+" title="Enter a full email address, like name@example.com" aria-describedby="capture-text"></div>' +
    '<button type="submit" class="btn">Send my result <span class="arr" aria-hidden="true">&rarr;</span></button>' +
    '</form>' +
    '<p class="notice" role="status" aria-live="polite" tabindex="-1"></p></section>';

  function renderResult() {
    current = Q.length;
    var a = answers, c = COPY[classify(a)](a);
    var top = (a.sink === NOTHING ? 'No single job stood out last week.' : 'You put ' + job(a) + ' at the top of the list.') +
      ' ' + EXTRA_LINES[a.extra];
    var rest = [leakLine(a), GOAL_LINES[a.goal]].filter(Boolean).join(' ');

    var h = '<div class="told">' +
      '<h2 class="mono eyebrow" id="r-title" tabindex="-1">What you told us</h2>' +
      '<p class="told-main">' + esc(top) + '</p>' +
      (rest ? '<p class="told-rest">' + esc(rest) + '</p>' : '') +
      '</div>';

    h += '<div class="verdict"><h3 class="band-title">' + esc(c.title) + '</h3>' +
      '<p class="verdict-line"><b>' + esc(c.verdict) + '</b> ' + esc(c.line) + '</p>' +
      (c.take ? '<p class="take">' + esc(c.take) + '</p>' : '') + '</div>';

    h += '<div class="block"><h3 class="mono">' + esc(c.stepsTitle) + '</h3><ol class="steps">';
    c.steps.forEach(function (s, k) {
      h += '<li><span class="n" aria-hidden="true">0' + (k + 1) + '</span><span class="t">' +
        (s[0] ? '<b>' + esc(s[0]) + '</b> ' : '') + esc(s[1]) + '</span></li>';
    });
    h += '</ol></div>';

    if (c.call) {
      h += '<div class="cta"><h3>' + esc(c.call.title) + '</h3><p>' + esc(c.call.text) + '</p>' +
        '<a class="btn big" href="' + CONTACT_URL + '">Book a free call <span class="arr" aria-hidden="true">&rarr;</span></a>' +
        '<p class="cta-note">' + esc(c.call.note) + '</p></div>';
    } else if (c.quietCall) {
      h += '<p class="closing">Got one stubborn job anyway? <a href="' + CONTACT_URL + '">The first call is free.</a></p>';
    } else if (c.closing) {
      h += '<p class="closing">' + esc(c.closing) + '</p>';
    }

    h += CAPTURE;

    h += '<div class="actions">' +
      '<button type="button" class="btn ghost" id="b-answers">Change my answers</button>' +
      '<button type="button" class="btn ghost" id="b-restart">Start over</button></div>' +
      HOW +
      '<p class="gone">This result disappears when you close the page. Take a screenshot if you want to keep it.</p>';

    rScreen.innerHTML = h;
    show(rScreen);
    focusHeading($('r-title'));
  }

  rScreen.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'b-answers') renderQuestion(0); // answers stay selected
    else if (b.id === 'b-restart') { reset(); goIntro(); }
  });

  // ---------- Optional email ----------
  // Same FormSubmit inbox, fields and messages as the contact form (contact/index.html).
  // The page's Content-Security-Policy allows this one address. If it changes, change connect-src too.
  // The form is part of the result markup, so changing answers or starting over clears it.
  var SEND_URL = 'https://formsubmit.co/ajax/ashton@canaryfirm.com';
  var SEND_TIMEOUT = 20000; // ms

  function payload(a, email) {
    var c = COPY[classify(a)](a);
    var o = {
      _subject: 'New self-check lead from canaryfirm.com',
      _template: 'table',
      _captcha: 'false',
      _honey: '',
      email: email,
      result: c.verdict,
      result_headline: c.title
    };
    Q.forEach(function (q, k) { o['answer_' + (k + 1)] = q.title + ' ' + q.options[a[q.id]]; });
    return o;
  }

  rScreen.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.id !== 'capture-form') return;
    e.preventDefault();
    if (f.getAttribute('aria-busy') === 'true') return; // one request at a time
    if (!f.checkValidity()) { f.reportValidity(); return; }

    var notice = f.parentNode.querySelector('.notice'), send = f.querySelector('button[type=submit]');
    function say(t) { notice.textContent = t; notice.classList.add('on'); }
    function fail(what) {
      say('Sorry, ' + what + '. Please email ashton@canaryfirm.com directly and we will pick it up from there.');
    }
    // FormSubmit drops anything with the honeypot filled, so never tell the visitor it was sent.
    if (f.elements._honey.value) { fail('that did not send'); return; }

    f.setAttribute('aria-busy', 'true');
    send.setAttribute('aria-disabled', 'true');
    f.elements.email.readOnly = true; // the address on screen stays the one being sent
    say('Sending…');
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, SEND_TIMEOUT);
    fetch(SEND_URL, {
      method: 'POST',
      signal: stop.signal,
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      // This page sends no referrer by default, and FormSubmit rejects requests without one.
      // This sends the site address only (https://canaryfirm.com/), as the contact form does.
      referrerPolicy: 'strict-origin-when-cross-origin',
      body: JSON.stringify(payload(answers, f.elements.email.value.trim()))
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok || String(x.j.success) !== 'true') { fail('that did not send'); return; }
        f.hidden = f.previousElementSibling.hidden = true; // form and its intro text
        say('Thanks. Your result was sent, and Ashton will reply by email.');
        notice.focus({ preventScroll: true });
      })
      // No usable reply (offline, blocked, timed out): it may or may not have arrived.
      .catch(function () { fail('we could not confirm that was sent'); })
      .then(function () {
        clearTimeout(timer);
        f.removeAttribute('aria-busy');
        send.removeAttribute('aria-disabled');
        f.elements.email.readOnly = false;
      });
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
