(function () {
  'use strict';

  var LESSONS = window.LESSONS || [];
  var STORE = 'hamghadam8:v1';
  var RING_LEN = 2 * Math.PI * 50;

  var $ = function (sel) { return document.querySelector(sel); };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var FA = '۰۱۲۳۴۵۶۷۸۹';
  function toFa(n) {
    return String(n).replace(/[0-9]/g, function (d) { return FA[+d]; });
  }

  /* ---------- state ---------- */
  var state = { progress: {}, theme: 'light', last: null };
  try {
    var raw = localStorage.getItem(STORE);
    if (raw) {
      var p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        state.progress = p.progress || {};
        state.theme = p.theme || 'light';
        state.last = p.last || null;
      }
    }
  } catch (e) { /* ignore */ }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  var filter = { subject: '', query: '' };
  var quiz = null;
  var currentLesson = null;

  function lessonById(id) {
    for (var i = 0; i < LESSONS.length; i++) if (LESSONS[i].id === id) return LESSONS[i];
    return null;
  }

  function subjects() {
    var list = [];
    LESSONS.forEach(function (l) {
      if (list.indexOf(l.subject) === -1) list.push(l.subject);
    });
    return list;
  }

  function doneCount() {
    var n = 0;
    LESSONS.forEach(function (l) { if (state.progress[l.id] && state.progress[l.id].done) n++; });
    return n;
  }

  function bestScore() {
    var best = 0;
    LESSONS.forEach(function (l) {
      var pr = state.progress[l.id];
      if (pr && typeof pr.best === 'number' && pr.best > best) best = pr.best;
    });
    return best;
  }

  function overallPct() {
    var total = LESSONS.length || 1;
    return Math.round((doneCount() / total) * 100);
  }

  function updatePill() {
    $('#progressPill').textContent = toFa(overallPct()) + '٪ پیشرفت';
  }

  function updateRing() {
    var pct = overallPct();
    var fg = $('#ringFg');
    if (fg) fg.style.strokeDashoffset = String(RING_LEN * (1 - pct / 100));
    var pctEl = $('#ringPct');
    if (pctEl) pctEl.textContent = toFa(pct) + '٪';
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    var btn = $('#themeBtn');
    btn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
    btn.title = state.theme === 'dark' ? 'حالت روز' : 'حالت شب';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#0e1322' : '#2f6fed');
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  /* ---------- badges ---------- */
  function badgeList() {
    var subj = subjects();
    var done = doneCount();
    var perfect = 0;
    LESSONS.forEach(function (l) {
      var pr = state.progress[l.id];
      if (pr && pr.best === 10) perfect++;
    });
    var perSubject = {};
    subj.forEach(function (s) {
      var ls = LESSONS.filter(function (l) { return l.subject === s; });
      var d = ls.filter(function (l) { return state.progress[l.id] && state.progress[l.id].done; }).length;
      perSubject[s] = { total: ls.length, done: d };
    });

    return [
      { ico: '🌱', title: 'شروع سفر', desc: 'اولین درس را کامل کن', on: done >= 1 },
      { ico: '📗', title: 'پنج‌تایی', desc: '۵ درس را کامل کن', on: done >= 5 },
      { ico: '📚', title: 'ده‌تایی', desc: '۱۰ درس را کامل کن', on: done >= 10 },
      { ico: '🏅', title: 'بیست‌تایی', desc: '۲۰ درس را کامل کن', on: done >= 20 },
      { ico: '💯', title: 'نمرهٔ کامل', desc: 'در یک آزمون ۱۰ از ۱۰ بگیر', on: bestScore() === 10 || perfect > 0 },
      { ico: '🔍', title: 'کاوشگر', desc: 'در دو کتاب درس بخوان', on: Object.keys(perSubject).filter(function (s) { return perSubject[s].done > 0; }).length >= 2 },
      { ico: '🧭', title: 'چهار کتاب', desc: 'در هر چهار کتاب یک درس کامل کن', on: subj.length > 0 && subj.every(function (s) { return perSubject[s].done > 0; }) },
      { ico: '👑', title: 'هم‌قدم کامل', desc: 'همهٔ درس‌ها را کامل کن', on: LESSONS.length > 0 && done >= LESSONS.length }
    ];
  }

  function renderBadges() {
    var list = badgeList();
    $('#badgeGrid').innerHTML = list.map(function (b) {
      return '<div class="badge' + (b.on ? ' on' : '') + '" title="' + esc(b.desc) + '">' +
        '<div class="badge-ico">' + b.ico + '</div>' +
        '<div><b>' + esc(b.title) + '</b><span>' + esc(b.desc) + '</span></div>' +
        '</div>';
    }).join('');
  }

  /* ---------- home ---------- */
  function matches(l) {
    if (filter.subject && l.subject !== filter.subject) return false;
    var q = filter.query.trim().toLowerCase();
    if (!q) return true;
    var hay = [l.title, l.subject, l.summary || ''];
    (l.steps || []).forEach(function (s) { hay.push(s.title || '', s.text || ''); });
    (l.points || []).forEach(function (t) { hay.push(t); });
    (l.qa || []).forEach(function (x) { hay.push(x.q || ''); });
    return hay.join(' ').toLowerCase().indexOf(q) !== -1;
  }

  function renderHome() {
    var subj = subjects();
    var done = doneCount();

    var scores = [];
    Object.keys(state.progress).forEach(function (k) {
      if (state.progress[k] && typeof state.progress[k].best === 'number') scores.push(state.progress[k].best);
    });
    var avg = scores.length ? Math.round(scores.reduce(function (a, b) { return a + b; }, 0) / scores.length) : 0;
    $('#homeStats').innerHTML =
      stat(LESSONS.length, 'درس آموزشی') +
      stat(subj.length, 'کتاب درسی') +
      stat(done, 'درس تکمیل‌شده') +
      stat(scores.length ? toFa(avg) + ' از ۱۰' : '—', 'میانگین نمره آزمون');

    $('#subjectGrid').innerHTML = subj.map(function (s) {
      var ls = LESSONS.filter(function (l) { return l.subject === s; });
      var d = ls.filter(function (l) { return state.progress[l.id] && state.progress[l.id].done; }).length;
      return '<button class="subject-card' + (filter.subject === s ? ' active' : '') + '" data-subject="' + esc(s) + '">' +
        '<span class="subject-icon">' + esc(ls[0].icon || '📘') + '</span>' +
        '<b>' + esc(s) + '</b>' +
        '<span>' + toFa(ls.length) + ' درس • ' + toFa(d) + ' تکمیل‌شده</span>' +
        '</button>';
    }).join('');

    var fb = ['<button class="filter-btn' + (filter.subject === '' ? ' active' : '') + '" data-subject="">همه</button>'];
    subj.forEach(function (s) {
      fb.push('<button class="filter-btn' + (filter.subject === s ? ' active' : '') + '" data-subject="' + esc(s) + '">' + esc(s) + '</button>');
    });
    $('#subjectFilters').innerHTML = fb.join('');

    var list = LESSONS.filter(matches);
    $('#resultCount').textContent = list.length === LESSONS.length
      ? toFa(LESSONS.length) + ' درس'
      : toFa(list.length) + ' درس از ' + toFa(LESSONS.length) + ' درس';

    if (!list.length) {
      $('#lessonGrid').innerHTML = '<div class="empty">درسی با این جست‌وجو پیدا نشد. عبارت دیگری را امتحان کن.</div>';
    } else {
      $('#lessonGrid').innerHTML = list.map(function (l) {
        var pr = state.progress[l.id];
        var pct = pr && pr.done ? Math.max(10, Math.round((pr.best / 10) * 100)) : 0;
        return '<div class="lesson-card" data-lesson="' + esc(l.id) + '" tabindex="0" role="button">' +
          '<span class="chip">' + esc(l.icon || '') + ' ' + esc(l.subject) + '</span>' +
          '<h3>' + esc(l.title) + '</h3>' +
          '<p>' + esc(l.summary || '') + '</p>' +
          '<div class="lesson-meta">' +
          '<span>' + toFa((l.quiz || []).length) + ' سؤال • ' + esc(l.time || '') + '</span>' +
          (pr && pr.done ? '<span class="badge-done">✓ تکمیل‌شده • ' + toFa(pr.best) + ' از ۱۰</span>' : '<span>شروع نکرده</span>') +
          '</div>' +
          '<div class="progress-bar"><i style="width:' + pct + '%"></i></div>' +
          '</div>';
      }).join('');
    }

    var cont = state.last && lessonById(state.last) ? lessonById(state.last) : null;
    if (!cont) {
      for (var i = 0; i < LESSONS.length; i++) {
        if (!(state.progress[LESSONS[i].id] && state.progress[LESSONS[i].id].done)) { cont = LESSONS[i]; break; }
      }
    }
    if (!cont) cont = LESSONS[0] || null;
    var cb = $('#continueBtn');
    if (cont) {
      cb.disabled = false;
      cb.textContent = 'ادامه یادگیری: ' + cont.title;
      cb.title = cont.title;
    } else {
      cb.disabled = true;
    }

    renderBadges();
    updatePill();
    updateRing();
  }

  function stat(v, label) {
    return '<div class="stat"><b>' + (typeof v === 'number' ? toFa(v) : v) + '</b><span>' + esc(label) + '</span></div>';
  }

  function setNav(name) {
    var links = document.querySelectorAll('[data-nav]');
    for (var i = 0; i < links.length; i++) {
      links[i].classList.toggle('active', links[i].getAttribute('data-nav') === name);
    }
  }

  function showHome() {
    $('#view-lesson').classList.add('hidden');
    $('#view-home').classList.remove('hidden');
    quiz = null;
    currentLesson = null;
    setNav('home');
    renderHome();
  }

  /* ---------- lesson ---------- */
  function openLesson(id, push) {
    var l = lessonById(id);
    if (!l) { showHome(); return; }
    currentLesson = l;
    state.last = l.id;
    save();
    if (push !== false && location.hash !== '#/lesson/' + l.id) {
      location.hash = '#/lesson/' + l.id;
      return;
    }

    $('#view-home').classList.add('hidden');
    $('#view-lesson').classList.remove('hidden');
    setNav('lesson');

    var quizCount = (l.quiz || []).length;
    $('#lessonHeader').innerHTML =
      '<div class="lesson-head">' +
      '<span class="chip">' + esc(l.icon || '') + ' ' + esc(l.subject) + '</span>' +
      '<h1>' + esc(l.title) + '</h1>' +
      '<p>' + esc(l.summary || '') + '</p>' +
      '<p style="font-size:12.5px">⏱ زمان پیشنهادی: ' + esc(l.time || '—') + ' • ' + toFa(quizCount) + ' سؤال آزمون</p>' +
      '</div>';

    var toc = [
      ['videoCard', '🎬 ویدیو آموزشی'],
      ['lessonSteps', '📚 آموزش گام‌به‌گام'],
      ['keyPoints', '⭐ نکات کلیدی'],
      ['importantQuestions', '❓ پرسش‌های مهم'],
      ['quizCard', '📝 آزمون ' + toFa(quizCount) + ' سؤالی']
    ];
    $('#lessonToc').innerHTML = '<b>فهرست درس</b>' + toc.map(function (t) {
      return '<a href="#' + t[0] + '" data-goto="' + t[0] + '">' + t[1] + '</a>';
    }).join('');

    var v = l.video || {};
    var vurl = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(v.query || (l.subject + ' ' + l.title));
    $('#videoCard').innerHTML =
      '<div class="video-frame">' +
      '<div>' +
      '<button class="play" data-video="' + esc(vurl) + '" title="پخش ویدیو">▶</button>' +
      '<h4>' + esc(v.title || 'ویدیوی آموزشی') + '</h4>' +
      '<p>برای تماشا، این عنوان را در یوتیوب جست‌وجو کن</p>' +
      '</div>' +
      '</div>' +
      '<p class="video-note">🔎 عبارت پیشنهادی: «' + esc(v.query || '') + '» — <a href="' + esc(vurl) + '" target="_blank" rel="noopener">باز کردن در یوتیوب</a> (پخش ویدیو به اینترنت نیاز دارد.)</p>';

    $('#lessonSteps').innerHTML = '<h2>📚 آموزش گام‌به‌گام</h2>' +
      (l.steps || []).map(function (s, i) {
        return '<div class="step">' +
          '<div class="step-num">' + toFa(i + 1) + '</div>' +
          '<div><h4>' + esc(s.title || '') + '</h4>' +
          '<p>' + esc(s.text || '') + '</p>' +
          (s.formula ? '<span class="formula">' + esc(s.formula) + '</span>' : '') +
          '</div></div>';
      }).join('');

    $('#keyPoints').innerHTML = '<h2>⭐ نکات کلیدی</h2><ul class="key-points">' +
      (l.points || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';

    $('#importantQuestions').innerHTML = '<h2>❓ پرسش‌های مهم</h2>' +
      (l.qa || []).map(function (x) {
        return '<details class="qa"><summary>' + esc(x.q || '') + '</summary><div class="answer">' + esc(x.a || '') + '</div></details>';
      }).join('');

    startQuiz(l);
    window.scrollTo(0, 0);
    updatePill();
  }

  /* ---------- quiz ---------- */
  function startQuiz(l) {
    quiz = { lesson: l, i: 0, answers: new Array((l.quiz || []).length).fill(null), done: false, score: 0 };
    renderQuiz();
  }

  function renderQuiz() {
    if (!quiz) return;
    var l = quiz.lesson;
    var qs = l.quiz || [];
    var n = qs.length;
    var card = $('#quizCard');

    if (quiz.done) {
      var pct = n ? Math.round((quiz.score / n) * 100) : 0;
      var msg = pct === 100 ? 'عالی! همه را درست جواب دادی 🎉' :
        pct >= 80 ? 'آفرین! خیلی خوب بود 👏' :
        pct >= 50 ? 'خوب بود، اما جای بهتر شدن هست 💪' :
        'اشکالی ندارد؛ یک بار دیگر درس را بخوان و دوباره امتحان بده 📖';

      var review = qs.map(function (q, idx) {
        var ans = quiz.answers[idx];
        var your = ans === null ? 'بی‌پاسخ' : esc(q.o[ans]);
        var ok = ans === q.a;
        return '<details class="qa"><summary>' + toFa(idx + 1) + '. ' + esc(q.q) + '</summary>' +
          '<div class="answer">' +
          '<div>' + (ok ? '✅ پاسخ تو درست بود.' : '❌ پاسخ تو: ' + your) + '</div>' +
          (ok ? '' : '<div>✅ پاسخ درست: <b>' + esc(q.o[q.a]) + '</b></div>') +
          '<div>💡 ' + esc(q.why || '') + '</div>' +
          '</div></details>';
      }).join('');

      card.innerHTML =
        '<div class="result">' +
        '<div class="score">' + toFa(quiz.score) + ' <small>از ' + toFa(n) + '</small></div>' +
        '<h3>' + msg + '</h3>' +
        '<p>نتیجه در پیشرفت تو ذخیره شد' + (pct === 100 ? ' — کامل!' : '') + '</p>' +
        '<div class="hero-actions">' +
        '<button class="btn primary" id="retryQuiz">دوباره امتحان بده</button>' +
        '<button class="btn ghost" id="quizHome">بازگشت به خانه</button>' +
        '</div>' +
        '<div class="review"><h3>مرور پاسخ‌ها</h3>' + review + '</div>' +
        '</div>';
      return;
    }

    var q = qs[quiz.i];
    if (!q) return;
    var ans = quiz.answers[quiz.i];
    var answered = ans !== null;
    var keys = ['۱', '۲', '۳', '۴'];

    var opts = q.o.map(function (o, idx) {
      var cls = 'option';
      if (answered) {
        if (idx === q.a) cls += ' correct';
        else if (idx === ans) cls += ' wrong';
      }
      return '<button class="' + cls + '" data-opt="' + idx + '"' + (answered ? ' disabled' : '') + '>' +
        '<span class="key">' + keys[idx] + '</span><span>' + esc(o) + '</span></button>';
    }).join('');

    var feedback = '';
    if (answered) {
      var ok = ans === q.a;
      feedback = '<div class="feedback ' + (ok ? 'good' : 'bad') + '">' +
        (ok ? '✅ درست! ' : '❌ نادرست. پاسخ درست: <b>' + esc(q.o[q.a]) + '</b>. ') +
        esc(q.why || '') + '</div>';
    }

    card.innerHTML =
      '<div class="quiz-top"><h3>📝 آزمون ' + toFa(n) + ' سؤالی</h3>' +
      '<span class="quiz-progress">سؤال ' + toFa(quiz.i + 1) + ' از ' + toFa(n) + '</span></div>' +
      '<div class="quiz-bar"><i style="width:' + Math.round(((quiz.i + (answered ? 1 : 0)) / n) * 100) + '%"></i></div>' +
      '<div class="question">' + esc(q.q) + '</div>' +
      '<div class="options">' + opts + '</div>' +
      feedback +
      '<div class="quiz-nav">' +
      '<span></span>' +
      (answered
        ? '<button class="btn primary" id="nextQ">' + (quiz.i === n - 1 ? 'دیدن نتیجه' : 'سؤال بعدی →') + '</button>'
        : '<span style="font-size:12px;color:var(--muted)">یکی از گزینه‌ها را انتخاب کن</span>') +
      '</div>';
  }

  function answerQuiz(opt) {
    if (!quiz || quiz.done) return;
    if (quiz.answers[quiz.i] !== null) return;
    quiz.answers[quiz.i] = opt;
    renderQuiz();
  }

  function nextQuestion() {
    if (!quiz) return;
    var qs = quiz.lesson.quiz || [];
    if (quiz.i < qs.length - 1) {
      quiz.i++;
      renderQuiz();
      return;
    }
    var score = 0;
    qs.forEach(function (q, idx) { if (quiz.answers[idx] === q.a) score++; });
    quiz.score = score;
    quiz.done = true;

    var l = quiz.lesson;
    var prev = state.progress[l.id] || {};
    state.progress[l.id] = {
      done: true,
      best: Math.max(typeof prev.best === 'number' ? prev.best : 0, score),
      attempts: (prev.attempts || 0) + 1
    };
    save();
    renderQuiz();
    updatePill();
    updateRing();
    toast('نتیجه ذخیره شد: ' + toFa(score) + ' از ' + toFa(qs.length));
  }

  /* ---------- events ---------- */
  $('#themeBtn').addEventListener('click', function () {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    save();
    applyTheme();
    toast(state.theme === 'dark' ? 'حالت شب روشن شد 🌙' : 'حالت روز روشن شد ☀️');
  });

  $('#searchInput').addEventListener('input', function (e) {
    filter.query = e.target.value;
    renderHome();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/input|textarea|select/i.test(e.target.tagName)) {
      e.preventDefault();
      $('#searchInput').focus();
      $('#searchInput').scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  });

  $('#subjectGrid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-subject]');
    if (!b) return;
    var s = b.getAttribute('data-subject');
    filter.subject = filter.subject === s ? '' : s;
    renderHome();
  });

  $('#subjectFilters').addEventListener('click', function (e) {
    var b = e.target.closest('[data-subject]');
    if (!b) return;
    filter.subject = b.getAttribute('data-subject');
    renderHome();
  });

  $('#lessonGrid').addEventListener('click', function (e) {
    var c = e.target.closest('[data-lesson]');
    if (!c) return;
    openLesson(c.getAttribute('data-lesson'));
  });
  $('#lessonGrid').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var c = e.target.closest('[data-lesson]');
    if (!c) return;
    e.preventDefault();
    openLesson(c.getAttribute('data-lesson'));
  });

  $('#continueBtn').addEventListener('click', function () {
    var l = state.last && lessonById(state.last) ? lessonById(state.last) : null;
    if (!l) {
      for (var i = 0; i < LESSONS.length; i++) {
        if (!(state.progress[LESSONS[i].id] && state.progress[LESSONS[i].id].done)) { l = LESSONS[i]; break; }
      }
    }
    if (!l) l = LESSONS[0];
    if (l) openLesson(l.id);
  });

  function randomLesson() {
    if (!LESSONS.length) return;
    openLesson(LESSONS[Math.floor(Math.random() * LESSONS.length)].id);
  }
  $('#randomLessonBtn').addEventListener('click', randomLesson);
  $('#navRandom').addEventListener('click', randomLesson);

  $('#progressPill').addEventListener('click', function () {
    location.hash = '#/';
    filter.subject = '';
    filter.query = '';
    $('#searchInput').value = '';
    renderHome();
    toast('پیشرفت: ' + toFa(doneCount()) + ' درس از ' + toFa(LESSONS.length) + ' درس');
  });

  $('#backBtn').addEventListener('click', function () {
    location.hash = '#/';
  });

  $('#lessonToc').addEventListener('click', function (e) {
    var a = e.target.closest('[data-goto]');
    if (!a) return;
    e.preventDefault();
    var el = document.getElementById(a.getAttribute('data-goto'));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('#videoCard').addEventListener('click', function (e) {
    var b = e.target.closest('[data-video]');
    if (!b) return;
    window.open(b.getAttribute('data-video'), '_blank', 'noopener');
  });

  $('#quizCard').addEventListener('click', function (e) {
    var opt = e.target.closest('[data-opt]');
    if (opt) { answerQuiz(+opt.getAttribute('data-opt')); return; }
    if (e.target.closest('#nextQ')) { nextQuestion(); return; }
    if (e.target.closest('#retryQuiz')) { startQuiz(currentLesson); return; }
    if (e.target.closest('#quizHome')) { location.hash = '#/'; }
  });

  $('#toTop').addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  window.addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var pct = h > 0 ? Math.min(1, window.scrollY / h) : 0;
    var bar = document.querySelector('#readProgress i');
    if (bar) bar.style.width = (pct * 100) + '%';
    $('#toTop').classList.toggle('show', window.scrollY > 320);
  }, { passive: true });

  window.addEventListener('hashchange', route);

  function route() {
    var h = location.hash || '';
    if (h.indexOf('#/lesson/') === 0) {
      var id = decodeURIComponent(h.slice(9));
      openLesson(id, false);
    } else {
      showHome();
    }
    window.scrollTo(0, 0);
  }

  /* ---------- init ---------- */
  applyTheme();
  updatePill();
  updateRing();
  route();
})();
