/* Софья · Новый год 2027 · интерактив без внешних библиотек */
(function () {
  'use strict';

  var doc = document;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = function () { return !!(mq && mq.matches); };
  var body = doc.body;
  var opened = false;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var PALETTE = ['#e6c17c', '#f6e3b4', '#f4eee3', '#a9cbe8', '#8fb7e0', '#e88f8f', '#7fd1c0'];

  function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /* =====================================================================
     ЗВУК: крошечная музыкальная шкатулка и эффекты на Web Audio
     ===================================================================== */
  var SOUND_KEY = 'sofia2027-sound';
  var musicOn = true;
  try { musicOn = window.localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) {}
  var audio = null;
  var soundBtn = $('#soundToggle');
  var BEAT = 0.5;
  var LOOP = 12;
  var BARS = [
    { root: 48, chord: [64, 67], notes: [[0, 76], [1, 79], [2, 84]] },
    { root: 45, chord: [64, 69], notes: [[0, 83], [1, 81], [2, 76]] },
    { root: 41, chord: [65, 69], notes: [[0, 77], [1, 81], [2, 84]] },
    { root: 43, chord: [62, 67], notes: [[0, 86], [1, 83], [2, 79]] },
    { root: 48, chord: [64, 67], notes: [[0, 84], [1, 79], [2, 76]] },
    { root: 40, chord: [64, 67], notes: [[0, 79], [1, 83], [2, 86]] },
    { root: 41, chord: [65, 69], notes: [[0, 84], [1, 81], [2, 77]] },
    { root: 43, chord: [62, 67], notes: [[0, 79], [1, 83], [2, 86]] }
  ];

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function ensureAudio() {
    if (audio) return audio;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    var ctx;
    try { ctx = new AC(); } catch (e) { return null; }
    var master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);
    var musicBus = ctx.createGain();
    musicBus.gain.value = 0.5;
    musicBus.connect(master);
    var sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.85;
    sfxBus.connect(master);
    audio = { ctx: ctx, master: master, musicBus: musicBus, sfxBus: sfxBus, timer: 0, nextAt: 0, noise: null };
    return audio;
  }

  function pluck(dest, freq, t, dur, type, gain, attack, slideTo) {
    if (!audio) return;
    var c = audio.ctx;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur * 0.85);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + (attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.06);
  }

  function box(dest, freq, t, dur, gain) {
    pluck(dest, freq, t, dur, 'triangle', gain, 0.004);
    pluck(dest, freq * 2, t, dur * 0.45, 'sine', gain * 0.28, 0.003);
    pluck(dest, freq * 4.01, t, dur * 0.18, 'sine', gain * 0.1, 0.002);
  }

  function noise(dur, freq, gain, type, q) {
    if (!audio) return;
    var c = audio.ctx;
    var t = c.currentTime;
    if (!audio.noise) {
      var len = Math.floor(c.sampleRate * 0.6);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      audio.noise = buf;
    }
    var src = c.createBufferSource();
    src.buffer = audio.noise;
    var f = c.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.value = freq || 1500;
    f.Q.value = q || 0.8;
    var g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(audio.sfxBus);
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  function sfx(name) {
    if (!audio || !musicOn) return;
    var c = audio.ctx, t = c.currentTime, d = audio.sfxBus, m = audio.musicBus, i;
    if (name === 'open') {
      var ch = [76, 79, 84, 88];
      for (i = 0; i < ch.length; i++) box(m, midi(ch[i]), t + i * 0.075, 1.4, 0.26);
      noise(0.28, 2400, 0.10, 'highpass', 0.5);
    } else if (name === 'star') {
      pluck(d, 1100, t, 0.6, 'sine', 0.10, 0.02, 2600);
      pluck(d, 1320, t + 0.16, 0.55, 'sine', 0.06, 0.02, 3100);
    } else if (name === 'wish') {
      box(d, midi(88), t, 0.9, 0.22);
      box(d, midi(93), t + 0.11, 1.0, 0.2);
      box(d, midi(100), t + 0.22, 1.2, 0.16);
    } else if (name === 'pop') {
      noise(0.09, 1800, 0.3, 'bandpass', 1.2);
      pluck(d, 520, t, 0.12, 'sine', 0.12, 0.004, 180);
    } else if (name === 'boom') {
      noise(0.55, 700, 0.5, 'lowpass', 0.7);
      pluck(d, 110, t, 0.5, 'sine', 0.45, 0.01, 42);
      pluck(d, 70, t + 0.02, 0.6, 'triangle', 0.3, 0.01, 38);
    } else if (name === 'crackle') {
      noise(0.22, 3200, 0.13, 'highpass', 0.6);
      window.setTimeout(function () { noise(0.18, 2600, 0.09, 'highpass', 0.6); }, 110);
    } else if (name === 'orn') {
      var of = arguments[1] || 660;
      box(d, of, t, 0.8, 0.26);
      pluck(d, of * 1.5, t + 0.06, 0.55, 'sine', 0.08, 0.01);
    } else if (name === 'yay') {
      var ya = [84, 88, 91, 96, 91, 96, 100];
      for (i = 0; i < ya.length; i++) box(m, midi(ya[i]), t + i * 0.085, 1.5, 0.24);
    } else if (name === 'shake') {
      noise(0.5, 900, 0.22, 'bandpass', 0.6);
      noise(0.4, 5200, 0.06, 'highpass', 0.7);
      var yb = [88, 93, 100];
      for (i = 0; i < yb.length; i++) box(d, midi(yb[i]), t + 0.1 + i * 0.09, 0.9, 0.12);
    } else if (name === 'whistle') {
      pluck(d, 900, t, 1.25, 'sine', 0.07, 0.3, 2400);
    }
  }

  function musicTick() {
    if (!audio) return;
    audio.timer = 0;
    if (!musicOn || audio.ctx.state === 'closed') return;
    var c = audio.ctx;
    var start = Math.max(c.currentTime + 0.08, audio.nextAt || 0);
    audio.nextAt = start + LOOP;
    for (var bi = 0; bi < BARS.length; bi++) {
      var bar = BARS[bi];
      var bt = start + bi * BEAT * 3;
      pluck(audio.musicBus, midi(bar.root), bt, 1.7, 'sine', 0.17, 0.03);
      pluck(audio.musicBus, midi(bar.chord[0]), bt + BEAT, 1.2, 'sine', 0.05, 0.04);
      pluck(audio.musicBus, midi(bar.chord[1]), bt + BEAT * 2, 1.2, 'sine', 0.05, 0.04);
      for (var k = 0; k < bar.notes.length; k++) {
        box(audio.musicBus, midi(bar.notes[k][1]), bt + bar.notes[k][0] * BEAT, 1.35, 0.24);
      }
    }
    audio.timer = window.setTimeout(musicTick, (LOOP - 0.35) * 1000);
  }

  function updateSoundUI() {
    if (!soundBtn) return;
    soundBtn.setAttribute('aria-pressed', musicOn ? 'true' : 'false');
    var label = musicOn ? 'Выключить звук' : 'Включить звук';
    soundBtn.setAttribute('aria-label', label);
    soundBtn.title = label + ' (клавиша M)';
  }

  function startMusic() {
    updateSoundUI();
    if (!musicOn) return;
    audio = ensureAudio();
    if (!audio) return;
    var c = audio.ctx;
    try { c.resume(); } catch (e) {}
    var t = c.currentTime;
    audio.master.gain.cancelScheduledValues(t);
    audio.master.gain.setValueAtTime(0.0001, t);
    audio.master.gain.exponentialRampToValueAtTime(0.85, t + 1.8);
    if (!audio.timer) musicTick();
  }

  function setMusic(on) {
    musicOn = !!on;
    try { window.localStorage.setItem(SOUND_KEY, musicOn ? 'on' : 'off'); } catch (e) {}
    updateSoundUI();
    if (!opened) return;
    if (musicOn) {
      audio = ensureAudio();
      if (!audio) return;
      var c = audio.ctx;
      try { c.resume(); } catch (e) {}
      var t = c.currentTime;
      audio.master.gain.cancelScheduledValues(t);
      audio.master.gain.setValueAtTime(0.0001, t);
      audio.master.gain.exponentialRampToValueAtTime(0.85, t + 0.4);
      if (!audio.timer) musicTick();
    } else if (audio) {
      var c2 = audio.ctx;
      var t2 = c2.currentTime;
      audio.master.gain.cancelScheduledValues(t2);
      audio.master.gain.setValueAtTime(Math.max(0.0001, audio.master.gain.value), t2);
      audio.master.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.2);
      if (audio.timer) { window.clearTimeout(audio.timer); audio.timer = 0; }
      window.setTimeout(function () {
        if (!musicOn && audio) { try { audio.ctx.suspend(); } catch (e) {} }
      }, 260);
    }
  }
  /* =====================================================================
     ЧАСТИЦЫ: салют, конфетти, искры. Один canvas, крутится только когда нужен
     ===================================================================== */
  var fxCanvas = $('#fx');
  var fxCtx = null, parts = [], fxRaf = 0, fxW = 0, fxH = 0, fxDpr = 1, fxLastT = 0;

  function fxInit() {
    if (fxCtx) return true;
    if (!fxCanvas || !fxCanvas.getContext) return false;
    fxCtx = fxCanvas.getContext('2d');
    if (!fxCtx) return false;
    fxResize();
    window.addEventListener('resize', fxResize, { passive: true });
    return true;
  }

  function fxResize() {
    if (!fxCtx) return;
    fxDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    fxW = window.innerWidth;
    fxH = window.innerHeight;
    fxCanvas.width = Math.round(fxW * fxDpr);
    fxCanvas.height = Math.round(fxH * fxDpr);
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
  }

  function fxKick() {
    if (fxRaf || !fxCtx) return;
    fxLastT = 0;
    fxRaf = window.requestAnimationFrame(fxFrame);
  }

  function fxFrame(t) {
    if (!fxLastT) fxLastT = t;
    var dt = Math.min(0.045, (t - fxLastT) / 1000) || 0.016;
    fxLastT = t;
    var c = fxCtx;
    c.clearRect(0, 0, fxW, fxH);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.age += dt;
      if (p.age >= p.life || p.y > fxH + 70) {
        parts[i] = parts[parts.length - 1];
        parts.pop();
        continue;
      }
      p.vy += p.g * dt;
      var dr = 1 - p.drag * dt;
      if (dr > 0) { p.vx *= dr; p.vy *= dr; }
      if (p.type === 1) p.vx += Math.sin(p.age * 6 + p.seed) * p.flutter * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.type === 1) p.rot += p.vr * dt;
      var k = p.age / p.life;
      c.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
      c.fillStyle = p.color;
      if (p.type === 1) {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(p.age * 5 + p.seed)));
        c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        c.restore();
      } else {
        c.beginPath();
        c.arc(p.x, p.y, p.size * (0.35 + 0.65 * (1 - k)), 0, 6.2832);
        c.fill();
      }
    }
    c.globalAlpha = 1;
    if (parts.length) {
      fxRaf = window.requestAnimationFrame(fxFrame);
    } else {
      fxRaf = 0;
      c.clearRect(0, 0, fxW, fxH);
    }
  }

  function fxFirework(x, y, count, power, colors) {
    if (reduced()) return;
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + rnd(-0.14, 0.14);
      var sp = rnd(130, 430) * power;
      parts.push({
        type: 0, x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        g: 190, drag: 1.25, age: 0, life: rnd(1.0, 1.75), size: rnd(1.9, 3.7) * (power > 1 ? 1.1 : 1),
        color: colors[(Math.random() * colors.length) | 0]
      });
    }
    fxKick();
  }

  function fxConfetti(x, y, count, spread) {
    if (reduced()) return;
    spread = spread || 1;
    for (var i = 0; i < count; i++) {
      var ang = rnd(-Math.PI * 0.88, -Math.PI * 0.12);
      var sp = rnd(220, 640) * spread;
      parts.push({
        type: 1, x: x + rnd(-10, 10), y: y + rnd(-6, 6),
        vx: Math.cos(ang) * sp + rnd(-70, 70), vy: Math.sin(ang) * sp,
        g: 620, drag: 1.9, age: 0, life: rnd(1.7, 2.9),
        w: rnd(5, 9), h: rnd(8, 15), rot: rnd(0, 6.28), vr: rnd(-9, 9),
        flutter: rnd(50, 160), seed: rnd(0, 6.28),
        color: PALETTE[(Math.random() * PALETTE.length) | 0]
      });
    }
    fxKick();
  }

  function fxSparkle(x, y, count, power) {
    if (reduced()) return;
    var cols = ['#f6e3b4', '#ffffff', '#a9cbe8', '#e6c17c'];
    for (var i = 0; i < count; i++) {
      var ang = rnd(0, 6.283);
      var sp = rnd(25, 160) * (power || 1);
      parts.push({
        type: 0, x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 24,
        g: 45, drag: 2.1, age: 0, life: rnd(0.5, 1), size: rnd(1.1, 2.9),
        color: cols[(Math.random() * cols.length) | 0]
      });
    }
    fxKick();
  }

  function fxTrail(x, y) {
    if (reduced()) return;
    parts.push({
      type: 0, x: x + rnd(-4, 4), y: y + rnd(-4, 4), vx: rnd(-16, 16), vy: rnd(-24, 6),
      g: -18, drag: 1.4, age: 0, life: rnd(0.45, 0.9), size: rnd(0.9, 2.3),
      color: Math.random() < 0.5 ? '#f6e3b4' : (Math.random() < 0.5 ? '#ffffff' : '#a9cbe8')
    });
    fxKick();
  }

  function fxShow(mode) {
    if (reduced() || !fxInit()) return;
    var spots = mode === 'big'
      ? [[0.5, 0.34, 1.15, 62], [0.26, 0.42, 0.9, 48], [0.74, 0.46, 0.9, 48], [0.4, 0.24, 0.8, 42], [0.62, 0.22, 0.85, 44]]
      : [[0.5, 0.36, 1, 50]];
    spots.forEach(function (s, i) {
      window.setTimeout(function () {
        if (!fxCtx) return;
        var cols = i % 2 ? ['#e6c17c', '#f6e3b4', '#ffffff', '#e88f8f'] : ['#a9cbe8', '#f4eee3', '#e6c17c', '#ffffff'];
        fxFirework(fxW * s[0] + rnd(-18, 18), fxH * s[1] + rnd(-14, 14), s[3], s[2], cols);
        sfx(i === 0 ? 'boom' : 'crackle');
      }, i * 240);
    });
  }
  /* =====================================================================
     КОНВЕРТ
     ===================================================================== */
  var intro = $('#intro');
  var seal = $('#sealBtn');

  function openCard() {
    if (opened || !intro) return;
    opened = true;
    var fast = reduced();
    startMusic();
    sfx('open');
    if (seal && fxInit()) {
      var r = seal.getBoundingClientRect();
      fxSparkle(r.left + r.width / 2, r.top + r.height / 2, 26, 1.6);
    }
    intro.classList.add('is-opening');
    window.setTimeout(function () { intro.classList.add('is-leaving'); }, fast ? 0 : 640);
    window.setTimeout(function () {
      intro.hidden = true;
      body.classList.remove('is-locked');
      body.classList.add('is-open');
      var h = $('#heroTitle');
      if (h && h.focus) {
        try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); }
      }
      startSnow();
      if (!fast && fxInit()) window.setTimeout(function () { fxSparkle(fxW / 2, fxH * 0.34, 20, 1.3); }, 500);
    }, fast ? 40 : 1250);
  }

  body.classList.add('is-locked');
  var env = $('#envelope');
  if (env) env.addEventListener('click', openCard);
  var openBtn = $('#openBtn');
  if (openBtn) openBtn.addEventListener('click', openCard);

  /* =====================================================================
     ОБРАТНЫЙ ОТСЧЁТ
     ===================================================================== */
  var NEW_YEAR = new Date(2027, 0, 1, 0, 0, 0, 0);

  function plural(n, forms) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return forms[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return forms[1];
    return forms[2];
  }
  function pad(n) { return n < 10 ? '0' + n : String(n); }

  var cd = {
    d: [$('#cdDays'), $('#cdDaysL'), ['день', 'дня', 'дней']],
    h: [$('#cdHours'), $('#cdHoursL'), ['час', 'часа', 'часов']],
    m: [$('#cdMins'), $('#cdMinsL'), ['минута', 'минуты', 'минут']],
    s: [$('#cdSecs'), $('#cdSecsL'), ['секунда', 'секунды', 'секунд']]
  };
  var cdNote = $('#cdNote');
  var cdTimer = 0;

  function setUnit(key, value) {
    var u = cd[key];
    if (!u[0]) return;
    var txt = pad(value);
    if (u[0].textContent !== txt) {
      u[0].textContent = txt;
      u[0].classList.remove('is-tick');
      void u[0].offsetWidth;
      u[0].classList.add('is-tick');
    }
    if (u[1]) u[1].textContent = plural(value, u[2]);
  }
  function tickCountdown() {
    var left = NEW_YEAR.getTime() - Date.now();
    if (left <= 0) {
      setUnit('d', 0); setUnit('h', 0); setUnit('m', 0); setUnit('s', 0);
      if (cdNote) cdNote.hidden = false;
      window.clearInterval(cdTimer);
      return;
    }
    var total = Math.floor(left / 1000);
    setUnit('d', Math.floor(total / 86400));
    setUnit('h', Math.floor((total % 86400) / 3600));
    setUnit('m', Math.floor((total % 3600) / 60));
    setUnit('s', total % 60);
  }
  tickCountdown();
  if (NEW_YEAR.getTime() - Date.now() > 0) cdTimer = window.setInterval(tickCountdown, 1000);

  /* =====================================================================
     ПОЯВЛЕНИЕ БЛОКОВ ПРИ СКРОЛЛЕ + САЛЮТ В ФИНАЛЕ
     ===================================================================== */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduced()) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  var finale = $('#finale');
  var finaleDone = false;
  if (finale && 'IntersectionObserver' in window) {
    var fio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && !finaleDone) {
          finaleDone = true;
          fio.disconnect();
          if (reduced()) return;
          window.setTimeout(function () {
            if (!fxInit()) return;
            fxConfetti(fxW * 0.06, fxH * 0.96, 30, 0.95);
            fxConfetti(fxW * 0.94, fxH * 0.96, 30, 0.95);
            sfx('pop');
          }, 420);
        }
      });
    }, { threshold: 0.35 });
    fio.observe(finale);
  }

  /* =====================================================================
     ПАДАЮЩАЯ ЗВЕЗДА
     ===================================================================== */
  var WISHES = [
    'Чтобы 2027-й был добрее к тебе, чем уходящий.',
    'Чтобы рядом всегда были те, с кем тепло и не надо притворяться.',
    'Чтобы задуманное получалось. Ну, хотя бы с третьего раза.',
    'Чтобы поводов для смеха было больше, чем для грусти.',
    'Чтобы все дороги вели туда, куда тебе правда хочется.',
    'Чтобы ты чаще слышала, как тебя любят и ценят.',
    'Чтобы маленькие радости случались почти каждый день.',
    'Чтобы было больше поводов сказать: «Как же хорошо, что всё так вышло».'
  ];
  var wishBtn = $('#wishBtn');
  var wishText = $('#wishText');
  var shoot = $('#shoot');
  var lastWish = -1;
  var wishBusy = false;
  var wishTimer = 0;

  function wishDone() {
    sfx('wish');
    if (!reduced() && fxInit()) {
      var r = wishText.getBoundingClientRect();
      fxSparkle(r.left + r.width / 2, r.top + r.height / 2, 18, 1.15);
    }
    window.setTimeout(function () { wishBusy = false; }, reduced() ? 150 : 650);
  }

  function typeWish(text) {
    window.clearInterval(wishTimer);
    wishText.classList.remove('is-empty', 'is-new');
    var chars = Array.from ? Array.from(text) : text.split('');
    if (reduced()) { wishText.textContent = text; wishDone(); return; }
    var i = 0;
    wishText.textContent = '';
    wishTimer = window.setInterval(function () {
      i++;
      wishText.textContent = chars.slice(0, i).join('');
      if (i >= chars.length) {
        window.clearInterval(wishTimer);
        wishDone();
      }
    }, 24);
  }

  if (wishBtn && wishText) {
    wishBtn.addEventListener('click', function () {
      if (wishBusy) return;
      wishBusy = true;
      var i = Math.floor(Math.random() * WISHES.length);
      if (WISHES.length > 1 && i === lastWish) i = (i + 1) % WISHES.length;
      lastWish = i;
      sfx('star');
      if (shoot && !reduced()) replay(shoot, 'is-on');
      window.setTimeout(function () { typeWish(WISHES[i]); }, reduced() ? 0 : 500);
    });
  }

  /* =====================================================================
     КНОПКА, КОТОРУЮ ЛУЧШЕ НЕ НАЖИМАТЬ
     ===================================================================== */
  var prankBox = $('#prankBox');
  var prankBtn = $('#prankBtn');
  var prankLabel = $('#prankBtnLabel');
  var prankLead = $('#prankLead');
  var prankDone = false;
  var prankBusy = false;
  var PRANK_TEXT = 'Так, ладно. Ты нажала. Я же говорил :) Зато теперь у тебя есть салют. Пусть 2027-й будет ярким, громким и очень добрым. Как этот салют.';

  function prankLaunch() {
    if (!fxInit()) return;
    var r = prankBtn.getBoundingClientRect();
    fxShow('big');
    fxConfetti(r.left + r.width / 2, r.top + r.height / 2, 96, 1.1);
    fxConfetti(fxW * 0.05, fxH * 0.94, 46, 1);
    fxConfetti(fxW * 0.95, fxH * 0.94, 46, 1);
    sfx('pop');
  }

  if (prankBtn && prankBox && prankLead && prankLabel) {
    prankBtn.addEventListener('click', function () {
      if (prankBusy) return;
      prankBusy = true;
      window.setTimeout(function () { prankBusy = false; }, 900);
      if (!prankDone) {
        prankDone = true;
        replay(prankBtn, 'is-wiggle');
        window.setTimeout(function () {
          prankBox.classList.add('is-done');
          prankLead.textContent = PRANK_TEXT;
          replay(prankLead, 'is-swap');
          prankLabel.textContent = 'Ещё салют!';
          prankLaunch();
        }, reduced() ? 0 : 300);
      } else {
        prankLabel.textContent = 'Ещё!';
        prankLaunch();
      }
    });
  }

  var wishAgain = $('#wishAgain');
  if (wishAgain && wishBtn) {
    wishAgain.addEventListener('click', function () {
      window.setTimeout(function () { wishBtn.click(); }, reduced() ? 60 : 750);
    });
  }
  var prankAgain = $('#prankAgain');
  if (prankAgain && prankBtn) {
    prankAgain.addEventListener('click', function () {
      window.setTimeout(function () { prankBtn.click(); }, reduced() ? 60 : 800);
    });
  }
  /* =====================================================================
     СНЕГ на canvas (самый лёгкий режим: кружки, DPR не выше 1.5)
     ===================================================================== */
  var canvas = $('#snow');
  var ctx = null, flakes = [], W = 0, H = 0, DPR = 1, snowOn = false, raf = 0, lastT = 0;

  function makeFlake(spread) {
    return {
      x: Math.random() * W,
      y: spread ? Math.random() * H : -8,
      r: 0.9 + Math.random() * 1.9,
      s: 0.25 + Math.random() * 0.55,
      drift: (Math.random() - 0.5) * 0.22,
      phase: Math.random() * 6.283,
      a: 0.22 + Math.random() * 0.5
    };
  }
  function resizeSnow() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var n = Math.max(12, Math.min(52, Math.round((W * H) / 26000)));
    flakes = [];
    for (var i = 0; i < n; i++) flakes.push(makeFlake(true));
  }
  function snowFrame(t) {
    raf = window.requestAnimationFrame(snowFrame);
    var dt = Math.min(48, t - lastT || 16) / 16.67;
    lastT = t;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#eaf2ff';
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.s * dt;
      f.phase += 0.012 * dt;
      f.x += (f.drift + Math.sin(f.phase) * 0.16) * dt;
      if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
      if (f.x < -8) f.x = W + 6;
      else if (f.x > W + 8) f.x = -6;
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function startSnow() {
    if (snowOn || !canvas || reduced() || !canvas.getContext) return;
    ctx = canvas.getContext('2d');
    if (!ctx) return;
    snowOn = true;
    resizeSnow();
    window.addEventListener('resize', resizeSnow, { passive: true });
    raf = window.requestAnimationFrame(snowFrame);
  }

  /* =====================================================================
     ЗВУК: кнопка и клавиша M
     ===================================================================== */
  updateSoundUI();
  if (soundBtn) {
    soundBtn.addEventListener('click', function () {
      setMusic(!musicOn);
      if (musicOn) sfx('pop');
    });
  }
  doc.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === 'm' || k === 'M' || k === 'ь' || k === 'Ь') {
      setMusic(!musicOn);
      if (musicOn) sfx('pop');
    }
  });

  /* =====================================================================
     ИСКРЫ ЗА КУРСОРОМ (только мышь/стилус и без reduced-motion)
     ===================================================================== */
  var finePointer = false;
  try { finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  if (finePointer) {
    var lastTrail = 0;
    doc.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (reduced()) return;
      var now = window.performance && performance.now ? performance.now() : Date.now();
      if (now - lastTrail < 60) return;
      lastTrail = now;
      if (!fxInit()) return;
      fxTrail(e.clientX, e.clientY);
    }, { passive: true });
  }

  /* =====================================================================
     V4: заморочился по-полной
     ===================================================================== */
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function fxRing(x, y, count, power, colors) {
    if (reduced() || !fxInit()) return;
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + rnd(-0.05, 0.05);
      var sp = rnd(250, 300) * power;
      parts.push({
        type: 0, x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        g: 85, drag: 1.15, age: 0, life: rnd(1.2, 1.6), size: rnd(2.1, 3.2),
        color: colors[(Math.random() * colors.length) | 0]
      });
    }
    fxKick();
  }

  function fxWillow(x, y, count, colors) {
    if (reduced() || !fxInit()) return;
    for (var i = 0; i < count; i++) {
      var ang = rnd(0, Math.PI * 2);
      var sp = rnd(90, 300);
      parts.push({
        type: 0, x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 30,
        g: 250, drag: 0.75, age: 0, life: rnd(1.9, 2.7), size: rnd(1.5, 2.5),
        color: colors[(Math.random() * colors.length) | 0]
      });
    }
    fxKick();
  }

  /* Гирлянда в шапке */
  (function buildGarland() {
    var box = $('#garland');
    if (!box) return;
    var cols = ['#f6e3b4', '#e6c17c', '#a9cbe8', '#e88f8f', '#7fd1c0'];
    var svg = doc.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'garland__string');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    var path = doc.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', 'M0 8 Q 25 98 50 8 Q 75 98 100 8');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'rgba(230,193,124,.4)');
    path.setAttribute('stroke-width', '1');
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.appendChild(path);
    box.appendChild(svg);
    for (var k = 0; k < 16; k++) {
      var half = k < 8 ? 0 : 1;
      var tt = 0.07 + ((k % 8) / 7) * 0.86;
      var b = doc.createElement('span');
      b.className = 'garland__bulb';
      b.style.left = (((half + tt) / 2) * 100).toFixed(2) + '%';
      b.style.top = (8 + 90 * 2 * tt * (1 - tt)).toFixed(2) + '%';
      b.style.setProperty('--bc', cols[k % cols.length]);
      b.style.setProperty('--bd', ((k % 5) * 0.35).toFixed(2) + 's');
      box.appendChild(b);
    }
  })();

  /* Лёгкий параллакс неба героя за курсором */
  (function heroParallax() {
    var hero = $('#hero');
    if (!hero || !window.matchMedia) return;
    var mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
    var raf = 0, tx = 0, ty = 0;
    function apply() {
      raf = 0;
      hero.style.setProperty('--px-moon', (tx * 16).toFixed(1) + 'px');
      hero.style.setProperty('--py-moon', (ty * 10).toFixed(1) + 'px');
      hero.style.setProperty('--px-year', (tx * -22).toFixed(1) + 'px');
      hero.style.setProperty('--py-year', (ty * -12).toFixed(1) + 'px');
      hero.style.setProperty('--px-hill', (tx * 9).toFixed(1) + 'px');
    }
    window.addEventListener('pointermove', function (e) {
      if (reduced() || !mqFine.matches) return;
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
      if (!raf) raf = window.requestAnimationFrame(apply);
    }, { passive: true });
  })();

  /* Полоса прогресса чтения */
  (function progressBar() {
    var bar = $('#progress');
    if (!bar) return;
    var raf = 0;
    function apply() {
      raf = 0;
      var h = doc.documentElement.scrollHeight - window.innerHeight;
      var k = h > 0 ? Math.min(1, Math.max(0, window.pageYOffset / h)) : 0;
      bar.style.transform = 'scaleX(' + k.toFixed(4) + ')';
    }
    window.addEventListener('scroll', function () { if (!raf) raf = window.requestAnimationFrame(apply); }, { passive: true });
    window.addEventListener('resize', apply, { passive: true });
    apply();
  })();

  /* Искры при клике по «пустым» местам страницы */
  doc.addEventListener('pointerdown', function (e) {
    if (reduced()) return;
    if (e.button !== undefined && e.button !== 0) return;
    var t = e.target;
    if (t && t.closest && t.closest('a, button, input, select, textarea, label')) return;
    if (!fxInit()) return;
    fxSparkle(e.clientX, e.clientY, 7, 0.9);
  }, { passive: true });
  /* Ёлка: семь шариков, гирлянда и звезда */
  (function tree() {
    var btn = $('#treeBtn'), star = $('#treeStar'), ornsG = $('#treeOrns'), lightsG = $('#treeLights'), garlandP = $('#treeGarland');
    var stage = doc.querySelector('.tree__stage');
    if (!btn || !ornsG || !stage) return;
    var countEl = $('#treeCount'), hintEl = $('#treeHint'), msgEl = $('#treeMsg'), resetBtn = $('#treeReset');
    var ORNS = [
      { x: 129, y: 152, g: 'oR', f: 76 },
      { x: 212, y: 148, g: 'oG', f: 79 },
      { x: 104, y: 246, g: 'oB', f: 81 },
      { x: 236, y: 240, g: 'oW', f: 84 },
      { x: 84, y: 330, g: 'oG', f: 86 },
      { x: 258, y: 328, g: 'oR', f: 88 },
      { x: 170, y: 286, g: 'oB', f: 91 }
    ];
    var MSG = [
      'Пока пусто. Один клик, и появится первый шарик.',
      'Отлично, первый пошёл!',
      'Уже теплее.',
      'Три есть. Ёлка начинает нравиться.',
      'Четыре. Середина положена.',
      'Пять! Ещё чуть-чуть.',
      'Шесть. Остался последний рывок.',
      'Семь! Ёлка нарядная, звезда горит. С Новым годом!'
    ];
    var placed = 0, bulbs = [];
    if (lightsG && garlandP && garlandP.getTotalLength) {
      var len = 0;
      try { len = garlandP.getTotalLength(); } catch (e) { len = 0; }
      if (len) {
        for (var i = 0; i < 16; i++) {
          var pt = garlandP.getPointAtLength(len * (0.05 + (i / 15) * 0.9));
          var c = doc.createElementNS(SVG_NS, 'circle');
          c.setAttribute('cx', pt.x.toFixed(1));
          c.setAttribute('cy', pt.y.toFixed(1));
          c.setAttribute('r', '4.4');
          c.setAttribute('fill', ['#f6e3b4', '#e6c17c', '#a9cbe8', '#e88f8f'][i % 4]);
          c.setAttribute('class', 'tree__bulb');
          c.style.setProperty('--bd', ((i % 5) * 0.3).toFixed(2) + 's');
          lightsG.appendChild(c);
          bulbs.push(c);
        }
      }
    }
    function setMsg(t) {
      if (!msgEl) return;
      msgEl.textContent = t;
      replay(msgEl, 'is-swap');
    }
    function light(k) {
      for (var i = 0; i < bulbs.length; i++) bulbs[i].classList.toggle('is-on', i < k);
    }
    function addOrn(idx) {
      var o = ORNS[idx];
      var g = doc.createElementNS(SVG_NS, 'g');
      g.setAttribute('transform', 'translate(' + o.x + ' ' + o.y + ')');
      var inner = doc.createElementNS(SVG_NS, 'g');
      inner.setAttribute('class', 'tree__orn-in');
      var str = doc.createElementNS(SVG_NS, 'line');
      str.setAttribute('x1', '0'); str.setAttribute('y1', '-15'); str.setAttribute('x2', '0'); str.setAttribute('y2', '-8');
      str.setAttribute('stroke', '#e6c17c'); str.setAttribute('stroke-width', '1.6');
      var cap = doc.createElementNS(SVG_NS, 'rect');
      cap.setAttribute('x', '-4'); cap.setAttribute('y', '-11'); cap.setAttribute('width', '8'); cap.setAttribute('height', '6');
      cap.setAttribute('rx', '1.5'); cap.setAttribute('fill', '#b9863a');
      var ball = doc.createElementNS(SVG_NS, 'circle');
      ball.setAttribute('r', '13'); ball.setAttribute('fill', 'url(#' + o.g + ')');
      var hl = doc.createElementNS(SVG_NS, 'ellipse');
      hl.setAttribute('cx', '-4.5'); hl.setAttribute('cy', '-4.5'); hl.setAttribute('rx', '3.6'); hl.setAttribute('ry', '2.6');
      hl.setAttribute('fill', '#ffffff'); hl.setAttribute('opacity', '.55'); hl.setAttribute('transform', 'rotate(-28 -4.5 -4.5)');
      inner.appendChild(str); inner.appendChild(cap); inner.appendChild(ball); inner.appendChild(hl);
      g.appendChild(inner);
      ornsG.appendChild(g);
    }
    function update() {
      if (countEl) countEl.textContent = String(placed);
      light(Math.round(placed / 7 * bulbs.length));
      setMsg(MSG[placed]);
      if (placed >= 7) {
        stage.classList.add('is-done');
        if (hintEl) hintEl.textContent = 'готово!';
      } else if (hintEl) {
        hintEl.textContent = placed === 0 ? 'жми на ёлку' : 'ещё ' + (7 - placed) + ' шт.';
      }
    }
    btn.addEventListener('click', function () {
      if (placed >= 7) return;
      var idx = placed;
      addOrn(idx);
      placed++;
      sfx('orn', 440 * Math.pow(2, (ORNS[idx].f - 69) / 12));
      var r = btn.getBoundingClientRect();
      if (!reduced() && fxInit()) fxSparkle(r.left + r.width * 0.5 + rnd(-30, 30), r.top + r.height * 0.4 + rnd(-40, 40), 9, 1);
      update();
      if (placed >= 7 && !reduced() && fxInit()) {
        window.setTimeout(function () {
          sfx('yay');
          var sr = star ? star.getBoundingClientRect() : r;
          fxSparkle(sr.left + sr.width / 2, sr.top + sr.height * 0.2, 26, 1.5);
          fxConfetti(r.left + r.width * 0.5, r.top + r.height * 0.18, 34, 0.9);
        }, 260);
      }
    });
    if (resetBtn) resetBtn.addEventListener('click', function () {
      placed = 0;
      while (ornsG.firstChild) ornsG.removeChild(ornsG.firstChild);
      stage.classList.remove('is-done');
      if (hintEl) hintEl.textContent = 'жми на ёлку';
      if (countEl) countEl.textContent = '0';
      light(0);
      setMsg(MSG[0]);
      sfx('pop');
    });
  })();
  /* Снежный шар: метель по клику */
  (function globe() {
    var btn = $('#globeBtn'), calm = $('#globeCalm'), storm = $('#globeStorm'), msg = $('#globeMsg');
    if (!btn || !calm || !storm) return;
    var i, f;
    for (i = 0; i < 22; i++) {
      f = doc.createElement('i');
      f.style.setProperty('--x', rnd(8, 92).toFixed(1) + '%');
      f.style.setProperty('--s', rnd(2.2, 4.6).toFixed(1) + 'px');
      f.style.setProperty('--o', rnd(0.55, 0.95).toFixed(2));
      f.style.setProperty('--gx', rnd(-14, 14).toFixed(1) + 'px');
      f.style.setProperty('--gd', rnd(3.6, 6.8).toFixed(2) + 's');
      f.style.setProperty('--gdl', (-rnd(0, 6)).toFixed(2) + 's');
      calm.appendChild(f);
    }
    for (i = 0; i < 34; i++) {
      f = doc.createElement('i');
      f.style.setProperty('--x', rnd(6, 94).toFixed(1) + '%');
      f.style.setProperty('--s', rnd(1.8, 4.2).toFixed(1) + 'px');
      f.style.setProperty('--o', rnd(0.6, 1).toFixed(2));
      f.style.setProperty('--gx', rnd(26, 66).toFixed(1) + 'px');
      f.style.setProperty('--gd', rnd(0.9, 1.6).toFixed(2) + 's');
      f.style.setProperty('--gdl', (-rnd(0, 1.5)).toFixed(2) + 's');
      storm.appendChild(f);
    }
    var MSG = [
      'Пока тихо. Снег ждёт команды.',
      'Метель поднялась! Кажется, коту внутри это нравится.',
      'Ещё снега! Снеговик уже доволен.',
      'Ничего себе метель. Домик точно не замёрзнет.',
      'Вот это вьюга! Кажется, шар это одобряет.',
      'Всё, хватит. Шар устал, но ему приятно.'
    ];
    var n = 0, timer = 0;
    btn.addEventListener('click', function () {
      n++;
      if (!reduced()) {
        replay(btn, 'is-shake');
        window.clearTimeout(timer);
        timer = window.setTimeout(function () { btn.classList.remove('is-shake'); }, 2700);
      }
      if (msg) {
        msg.textContent = MSG[Math.min(n, MSG.length - 1)];
        replay(msg, 'is-swap');
      }
      sfx('shake');
      if (!reduced() && fxInit()) {
        var r = btn.getBoundingClientRect();
        fxSparkle(r.left + r.width / 2, r.top + r.height * 0.43, 16, 1.1);
      }
    });
  })();

  /* Котики: мурчание, сердечки и искры */
  function purr(offset) {
    if (!audio || !musicOn) return;
    var c = audio.ctx, t = c.currentTime;
    if (!audio.noise) noise(0.02, 400, 0.0005, 'lowpass', 0.5);
    var dur = 1.35;
    var src = c.createBufferSource();
    src.buffer = audio.noise;
    src.loop = true;
    var f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 340;
    var gMod = c.createGain();
    gMod.gain.value = 0.55;
    var lfo = c.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 24 + (offset || 0);
    var lg = c.createGain();
    lg.gain.value = 0.42;
    lfo.connect(lg);
    lg.connect(gMod.gain);
    var env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.55, t + 0.14);
    env.gain.setValueAtTime(0.55, t + dur - 0.32);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(gMod);
    gMod.connect(env);
    env.connect(audio.sfxBus);
    src.start(t);
    src.stop(t + dur + 0.05);
    lfo.start(t);
    lfo.stop(t + dur + 0.05);
    box(audio.sfxBus, midi(88 + (offset || 0)), t + 0.06, 0.6, 0.1);
  }

  (function cats() {
    var cards = $$('.polar');
    if (!cards.length) return;
    var note = $('#catsNote');
    var SAYS = ['муррр…', 'мр-р-р…', 'мур-мур-мур…', 'мммррр…'];
    var NOTES = [
      'Пока тихо. Нажми на фото.',
      'Один замурчал.',
      'Уже двое.',
      'Кажется, им нравится.',
      'Всё, теперь их не остановить.'
    ];
    var total = 0;
    cards.forEach(function (card) {
      var b = $('.polar__btn', card);
      var say = $('.polar__say', card);
      var photo = $('.polar__photo', card);
      var t = 0;
      if (say) say.dataset.base = say.textContent;
      if (!b) return;
      b.addEventListener('click', function () {
        total++;
        if (say) say.textContent = total % 2 ? SAYS[(Math.random() * SAYS.length) | 0] : say.dataset.base;
        window.clearTimeout(t);
        replay(card, 'is-hug');
        t = window.setTimeout(function () { card.classList.remove('is-hug'); }, 1300);
        purr(Math.random() * 6);
        if (note) {
          note.textContent = NOTES[Math.min(total, NOTES.length - 1)];
          replay(note, 'is-swap');
        }
        if (!reduced() && fxInit()) {
          var ph = (photo || b).getBoundingClientRect();
          fxSparkle(ph.left + ph.width / 2, ph.top + ph.height / 2, 14, 1.05);
        }
      });
    });
  })();
  /* Финальный салют: 18 залпов, кольца, «ивы» и конфетти */
  (function salute() {
    var btn = $('#saluteBtn'), label = $('#saluteLabel'), msg = $('#finaleMsg'), fin = $('#finale');
    if (!btn) return;
    var PALS = [
      ['#e6c17c', '#f6e3b4', '#ffffff', '#e88f8f'],
      ['#a9cbe8', '#f4eee3', '#e6c17c', '#ffffff'],
      ['#7fd1c0', '#a9cbe8', '#f6e3b4', '#ffffff'],
      ['#e88f8f', '#f6e3b4', '#ffffff', '#e6c17c']
    ];
    var GOLD = ['#f6e3b4', '#e6c17c', '#fff3d0', '#f0cf8f'];
    var DONE = 'С Новым годом, Софья! Пусть 2027-й будет добрым, ярким и очень твоим.';
    var QUIET = 'Салют для тебя уже гремит в воображении. Представь: очень красиво.';
    var busy = false;
    function run() {
      if (busy) return;
      if (fin) fin.classList.add('is-show');
      if (reduced() || !fxInit()) {
        if (msg) msg.textContent = QUIET;
        sfx('yay');
        return;
      }
      busy = true;
      if (msg) msg.textContent = 'Салют пошёл! Смотри вверх.';
      var total = 18;
      for (var i = 0; i < total; i++) {
        (function (i) {
          window.setTimeout(function () {
            if (reduced() || !fxCtx) return;
            var x = fxW * rnd(0.12, 0.88);
            var y = fxH * rnd(0.14, 0.48);
            var pal = PALS[i % PALS.length];
            var kind = i % 4;
            if (kind === 0) {
              sfx('whistle');
              window.setTimeout(function () { if (reduced() || !fxCtx) return; fxRing(x, y, 38, 1.0 + rnd(0, 0.2), pal); sfx('crackle'); }, 360);
            } else if (kind === 1) {
              fxWillow(x, y, 40, GOLD);
              sfx('boom');
            } else if (kind === 2) {
              fxFirework(x, y, 56, 1.05, pal);
              sfx('boom');
            } else {
              fxRing(x, y, 30, 1.15, pal);
              fxFirework(x, y, 42, 1.0, pal);
              sfx('crackle');
            }
          }, i * 320);
        })(i);
      }
      window.setTimeout(function () {
        if (!reduced() && fxCtx) {
          var cx = fxW / 2, cy = fxH * 0.3;
          fxFirework(cx, cy, 64, 1.3, PALS[0]);
          fxRing(cx, cy, 42, 1.35, PALS[1]);
          fxWillow(fxW * 0.28, fxH * 0.3, 28, GOLD);
          fxWillow(fxW * 0.72, fxH * 0.3, 28, GOLD);
          fxConfetti(fxW * 0.08, fxH * 0.95, 36, 1);
          fxConfetti(fxW * 0.92, fxH * 0.95, 36, 1);
          sfx('boom');
          sfx('yay');
        }
        busy = false;
        if (label) label.textContent = 'Ещё один салют!';
        if (msg) msg.textContent = DONE;
      }, total * 320 + 460);
    }
    btn.addEventListener('click', run);
  })();
})();