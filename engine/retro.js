/* =====================================================================
   RETRO.JS — mini-motore per giochi stile anni '70 / '80 / '90
   Nessuna dipendenza. Si carica con <script src="../../engine/retro.js">
   Tutto vive nell'oggetto globale R.
   ===================================================================== */
(function () {
  'use strict';
  const R = {};
  window.R = R;

  // --------------------------------------------------------------------
  // PALETTE (16 colori ciascuna, indici 0-15 / '0'-'9' 'a'-'f')
  // --------------------------------------------------------------------
  R.PALETTES = {
    // Anni '80: neon da sala giochi
    neon80: [
      '#0b0420', // 0 notte
      '#ffffff', // 1 bianco
      '#ff2a6d', // 2 fragola
      '#ff9e00', // 3 arancio
      '#ffe74c', // 4 limone
      '#3ddc97', // 5 menta
      '#05d9e8', // 6 ciano
      '#3a6cff', // 7 blu
      '#9b5de5', // 8 viola
      '#f15bb5', // 9 rosa
      '#8a5a3a', // a marrone
      '#2b1b5a', // b indaco scuro
      '#5a5a8a', // c lavanda scuro
      '#a8a8d0', // d lavanda chiaro
      '#1b998b', // e verde acqua
      '#000000', // f nero
    ],
    // Anni '70: fosfori verdi e ambra dei vecchi monitor
    phosphor70: [
      '#000000', // 0 nero
      '#33ff66', // 1 verde acceso
      '#22aa44', // 2 verde medio
      '#115522', // 3 verde scuro
      '#ccffdd', // 4 verde quasi bianco
      '#ffffff', // 5 bianco
      '#ffb000', // 6 ambra
      '#aa7400', // 7 ambra scura
      '#ff3355', // 8 rosso (gelatina colorata sul vetro)
      '#33ccff', // 9 azzurro (gelatina colorata sul vetro)
      '#ffee55', // a giallo
      '#0a1a0f', // b verde notte
      '#557755', // c grigio-verde
      '#99bb99', // d grigio-verde chiaro
      '#ff66ff', // e magenta
      '#000000', // f nero
    ],
    // Anni '90: palette a 16 bit, più ricca e morbida
    super90: [
      '#181425', // 0 notte
      '#ffffff', // 1 bianco
      '#e43b44', // 2 rosso
      '#f77622', // 3 arancio
      '#feae34', // 4 giallo oro
      '#63c74d', // 5 verde prato
      '#2ce8f5', // 6 azzurro
      '#0099db', // 7 blu mare
      '#b55088', // 8 prugna
      '#ff77a8', // 9 rosa
      '#733e39', // a marrone
      '#3e2731', // b cacao
      '#5a6988', // c ardesia
      '#c0cbdc', // d grigio chiaro
      '#265c42', // e verde bosco
      '#000000', // f nero
    ],
  };

  // --------------------------------------------------------------------
  // STATO INTERNO
  // --------------------------------------------------------------------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('retro:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('retro:' + k, JSON.stringify(v)); } catch (e) { /* niente */ } },
  };
  R.save = store.set;
  R.load = store.get;

  let canvas, ctx, crtLayer;
  let paletteName = 'neon80';
  let pal = R.PALETTES.neon80;
  let scene = null;
  let paused = false;
  let shakeAmount = 0;
  let particles = [];
  R.t = 0;
  R.frame = 0;
  R.id = 'senza-nome';
  R.hubUrl = '../../index.html';
  R.muted = store.get('muted', false);
  R.crt = store.get('crt', true);

  // --------------------------------------------------------------------
  // AVVIO
  // --------------------------------------------------------------------
  R.init = function (opts) {
    opts = opts || {};
    R.W = opts.width || 320;
    R.H = opts.height || 180;
    R.id = opts.id || R.id;
    if (opts.hubUrl) R.hubUrl = opts.hubUrl;
    R.setPalette(opts.palette || 'neon80');

    document.title = opts.title || document.title || 'Retro Game';
    const st = document.createElement('style');
    st.textContent =
      'html,body{margin:0;height:100%;background:#05010f;overflow:hidden}' +
      'body{display:flex;align-items:center;justify-content:center}' +
      '#retro-wrap{position:relative;line-height:0;box-shadow:0 0 60px rgba(255,42,109,.25),0 0 120px rgba(5,217,232,.15)}' +
      '#retro-canvas{image-rendering:pixelated;image-rendering:crisp-edges;display:block}' +
      '#retro-crt{position:absolute;inset:0;pointer-events:none;' +
      'background:repeating-linear-gradient(to bottom,rgba(0,0,0,0) 0,rgba(0,0,0,0) 2px,rgba(0,0,0,.28) 3px,rgba(0,0,0,0) 4px),' +
      'radial-gradient(ellipse at center,rgba(0,0,0,0) 60%,rgba(0,0,0,.55) 100%)}';
    document.head.appendChild(st);

    const wrap = document.createElement('div');
    wrap.id = 'retro-wrap';
    canvas = document.createElement('canvas');
    canvas.id = 'retro-canvas';
    canvas.width = R.W;
    canvas.height = R.H;
    crtLayer = document.createElement('div');
    crtLayer.id = 'retro-crt';
    wrap.appendChild(canvas);
    wrap.appendChild(crtLayer);
    (opts.parent || document.body).appendChild(wrap);
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    R.ctx = ctx;
    R.canvas = canvas;

    function fit() {
      const s = Math.max(1, Math.floor(Math.min(innerWidth / R.W, innerHeight / R.H)));
      canvas.style.width = R.W * s + 'px';
      canvas.style.height = R.H * s + 'px';
    }
    addEventListener('resize', fit);
    fit();
    applyCrt();
    requestAnimationFrame(loop);
  };

  R.setPalette = function (name) {
    if (!R.PALETTES[name]) throw new Error('Palette sconosciuta: ' + name);
    paletteName = name;
    pal = R.PALETTES[name];
    R.pal = pal;
  };

  function applyCrt() { if (crtLayer) crtLayer.style.display = R.crt ? 'block' : 'none'; }

  // --------------------------------------------------------------------
  // INPUT
  // --------------------------------------------------------------------
  const BUTTONS = {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    a: ['KeyZ', 'Space', 'KeyJ'],
    b: ['KeyX', 'KeyK'],
    start: ['Enter', 'NumpadEnter'],
    pause: ['KeyP', 'Escape'],
  };
  const held = new Set();
  const fresh = new Set();
  const BLOCK = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);

  addEventListener('keydown', function (e) {
    if (BLOCK.has(e.code)) e.preventDefault();
    unlockAudio();
    if (e.repeat) return;
    held.add(e.code);
    fresh.add(e.code);
    if (e.code === 'KeyM') { R.muted = !R.muted; store.set('muted', R.muted); }
    if (e.code === 'KeyC') { R.crt = !R.crt; store.set('crt', R.crt); applyCrt(); }
  });
  addEventListener('keyup', function (e) { held.delete(e.code); });
  addEventListener('blur', function () { held.clear(); });
  addEventListener('pointerdown', unlockAudio);

  R.down = function (b) { const k = BUTTONS[b]; return k ? k.some(c => held.has(c)) : held.has(b); };
  R.pressed = function (b) { const k = BUTTONS[b]; return k ? k.some(c => fresh.has(c)) : fresh.has(b); };

  // --------------------------------------------------------------------
  // CICLO DI GIOCO (60 aggiornamenti al secondo, fissi)
  // --------------------------------------------------------------------
  const STEP = 1 / 60;
  let last = 0, acc = 0;

  function loop(ms) {
    requestAnimationFrame(loop);
    const now = ms / 1000;
    acc += Math.min(now - (last || now), 0.25);
    last = now;
    while (acc >= STEP) { step(STEP); acc -= STEP; }
    render();
  }

  function step(dt) {
    const canPause = scene && scene.pausable !== false;
    if (canPause && R.pressed('pause')) { paused = !paused; R.sfx('select'); }
    else if (paused) {
      if (R.pressed('start')) paused = false;
      if (R.pressed('KeyQ')) { location.href = R.hubUrl; }
    } else {
      R.t += dt;
      R.frame++;
      if (scene && scene.update) scene.update(dt);
      for (const p of particles) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 90 * dt; p.life -= dt;
      }
      particles = particles.filter(p => p.life > 0);
      shakeAmount *= 0.88;
      if (shakeAmount < 0.3) shakeAmount = 0;
    }
    fresh.clear();
  }

  function render() {
    if (!ctx) return;
    ctx.save();
    if (shakeAmount) ctx.translate(Math.round(R.rnd(-shakeAmount, shakeAmount)), Math.round(R.rnd(-shakeAmount, shakeAmount)));
    if (scene && scene.draw) scene.draw();
    for (const p of particles) R.rect(p.x, p.y, p.size, p.size, p.c);
    ctx.restore();
    if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      ctx.fillRect(0, 0, R.W, R.H);
      R.text('PAUSA', R.W / 2, R.H / 2 - 22, R.rainbow(0), { scale: 4, align: 'center', shadow: 15 });
      R.text('INVIO: CONTINUA', R.W / 2, R.H / 2 + 6, 1, { align: 'center' });
      R.text('Q: TORNA ALLA SALA GIOCHI', R.W / 2, R.H / 2 + 16, 1, { align: 'center' });
      R.text('M: AUDIO ' + (R.muted ? 'NO' : 'SI') + '   C: CRT ' + (R.crt ? 'SI' : 'NO'), R.W / 2, R.H / 2 + 30, 13, { align: 'center' });
    }
  }

  R.go = function (s) {
    scene = s;
    paused = false;
    fresh.clear();
    if (s && s.enter) s.enter();
  };
  R.isPaused = function () { return paused; };

  // --------------------------------------------------------------------
  // DISEGNO
  // --------------------------------------------------------------------
  R.col = function (c) { return typeof c === 'number' ? pal[c & 15] : c; };
  R.cls = function (c) { ctx.fillStyle = R.col(c === undefined ? 0 : c); ctx.fillRect(-20, -20, R.W + 40, R.H + 40); };
  R.rect = function (x, y, w, h, c) { ctx.fillStyle = R.col(c); ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  R.rectb = function (x, y, w, h, c) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    ctx.fillStyle = R.col(c);
    ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
  };
  R.pix = function (x, y, c) { ctx.fillStyle = R.col(c); ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
  R.circ = function (cx, cy, r, c) {
    // cerchio "a pixel" (niente bordi sfumati)
    ctx.fillStyle = R.col(c);
    cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
    for (let y = -r; y <= r; y++) {
      const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.8));
      ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
    }
  };
  R.line = function (x1, y1, x2, y2, c) {
    // linea di Bresenham: pixel netti
    ctx.fillStyle = R.col(c);
    x1 = Math.round(x1); y1 = Math.round(y1); x2 = Math.round(x2); y2 = Math.round(y2);
    const dx = Math.abs(x2 - x1), dy = -Math.abs(y2 - y1);
    const sx = x1 < x2 ? 1 : -1, sy = y1 < y2 ? 1 : -1;
    let err = dx + dy;
    for (let i = 0; i < 2000; i++) {
      ctx.fillRect(x1, y1, 1, 1);
      if (x1 === x2 && y1 === y2) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x1 += sx; }
      if (e2 <= dx) { err += dx; y1 += sy; }
    }
  };
  // colore arcobaleno che scorre nel tempo (usa i colori vivaci della palette)
  const RAINBOW = [2, 3, 4, 5, 6, 7, 8, 9];
  R.rainbow = function (i) { return RAINBOW[(Math.floor(R.t * 12) + (i || 0)) % RAINBOW.length]; };
  R.blink = function (speed) { return Math.floor(R.t * (speed || 3)) % 2 === 0; };

  // --------------------------------------------------------------------
  // TESTO — font pixel 3x5 incorporato (ogni cifra = una riga di 3 bit)
  // --------------------------------------------------------------------
  const FONT = {
    A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553',
    H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555',
    O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557',
    V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247',
    0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34757',
    7: '71222', 8: '75757', 9: '75716',
    ' ': '00000', '.': '00002', ',': '00024', ':': '02020', ';': '02024', '!': '22202', '?': '61202',
    '-': '00700', '+': '02720', '/': '11244', "'": '22000', '"': '55000', '(': '12221', ')': '42224',
    '<': '12421', '>': '42124', '=': '07070', '*': '52500', '%': '51245', '#': '57575', '_': '00007',
    '@': '57720', '♥': '57720', '[': '64446', ']': '31113', '^': '25000',
  };
  R.textWidth = function (s, scale) { return Math.max(0, String(s).length * 4 - 1) * (scale || 1); };
  R.text = function (str, x, y, c, opts) {
    opts = opts || {};
    const s = opts.scale || 1;
    str = String(str).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (opts.align === 'center') x -= R.textWidth(str, s) / 2;
    else if (opts.align === 'right') x -= R.textWidth(str, s);
    x = Math.round(x); y = Math.round(y);
    if (opts.shadow !== undefined) drawText(str, x + s, y + s, opts.shadow, s);
    drawText(str, x, y, c, s);
  };
  function drawText(str, x, y, c, s) {
    ctx.fillStyle = R.col(c);
    for (let i = 0; i < str.length; i++) {
      const g = FONT[str[i]] || FONT['?'];
      for (let row = 0; row < 5; row++) {
        const bits = +g[row];
        if (bits & 4) ctx.fillRect(x, y + row * s, s, s);
        if (bits & 2) ctx.fillRect(x + s, y + row * s, s, s);
        if (bits & 1) ctx.fillRect(x + 2 * s, y + row * s, s, s);
      }
      x += 4 * s;
    }
  }

  // --------------------------------------------------------------------
  // SPRITE — array di stringhe: ogni carattere è un indice palette, '.' = vuoto
  // --------------------------------------------------------------------
  const spriteCache = new Map();
  function bakeSprite(data) {
    let entry = spriteCache.get(data);
    if (!entry) { entry = {}; spriteCache.set(data, entry); }
    if (entry[paletteName]) return entry[paletteName];
    const h = data.length, w = Math.max.apply(null, data.map(r => r.length));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < data[y].length; x++) {
        const ch = data[y][x];
        if (ch === '.' || ch === ' ') continue;
        const idx = parseInt(ch, 16);
        if (isNaN(idx)) continue;
        g.fillStyle = pal[idx];
        g.fillRect(x, y, 1, 1);
      }
    }
    entry[paletteName] = cv;
    return cv;
  }
  R.sprite = function (data, x, y, opts) {
    opts = opts || {};
    const s = opts.scale || 1;
    const img = bakeSprite(data);
    x = Math.round(x); y = Math.round(y);
    if (opts.flip) {
      ctx.save();
      ctx.translate(x + img.width * s, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, img.width * s, img.height * s);
      ctx.restore();
    } else {
      ctx.drawImage(img, x, y, img.width * s, img.height * s);
    }
  };
  R.spriteSize = function (data, scale) {
    const s = scale || 1;
    return { w: Math.max.apply(null, data.map(r => r.length)) * s, h: data.length * s };
  };

  // --------------------------------------------------------------------
  // EFFETTI
  // --------------------------------------------------------------------
  R.shake = function (amount) { shakeAmount = Math.max(shakeAmount, amount || 4); };
  R.burst = function (x, y, colors, n, speed) {
    colors = Array.isArray(colors) ? colors : [colors === undefined ? 1 : colors];
    n = n || 14; speed = speed || 70;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random());
      particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3,
        life: 0.3 + Math.random() * 0.5, c: R.pick(colors), size: Math.random() < 0.3 ? 2 : 1,
      });
    }
  };

  // --------------------------------------------------------------------
  // SUONO — sintetizzatore chiptune con WebAudio (niente file audio)
  // --------------------------------------------------------------------
  let ac = null, master = null, noiseBuf = null;
  function unlockAudio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.25;
    master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  R.tone = function (freq, dur, type, slideTo, vol, delay) {
    if (!ac || R.muted) return;
    const t0 = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.5, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  };
  R.noise = function (dur, vol, filterFrom, filterTo) {
    if (!ac || R.muted) return;
    const t0 = ac.currentTime;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(filterFrom || 4000, t0);
    f.frequency.exponentialRampToValueAtTime(filterTo || 200, t0 + dur);
    g.gain.setValueAtTime(vol || 0.6, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  };
  const SFX = {
    coin() { R.tone(988, 0.07, 'square', 0, 0.35); R.tone(1319, 0.25, 'square', 0, 0.35, 0.07); },
    jump() { R.tone(260, 0.18, 'square', 620, 0.35); },
    shoot() { R.tone(1200, 0.12, 'square', 180, 0.25); },
    hit() { R.noise(0.18, 0.6, 3000, 300); R.tone(160, 0.15, 'square', 60, 0.3); },
    explode() { R.noise(0.6, 0.8, 2500, 60); },
    powerup() { [523, 659, 784, 1047, 1319].forEach((f, i) => R.tone(f, 0.09, 'square', 0, 0.3, i * 0.06)); },
    select() { R.tone(660, 0.06, 'square', 0, 0.3); },
    lose() { [392, 330, 262, 196].forEach((f, i) => R.tone(f, 0.22, 'triangle', 0, 0.5, i * 0.18)); },
    blip() { R.tone(1760, 0.03, 'square', 0, 0.2); },
  };
  R.sfx = function (name) { if (SFX[name]) SFX[name](); };
  R.SFX_NAMES = Object.keys(SFX);

  // Jingle: 'C5 E5 G5 - C6' (- = pausa). speed = note al secondo.
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  R.noteFreq = function (n) {
    const m = /^([A-G])([#b]?)(\d)$/.exec(n);
    if (!m) return 0;
    const midi = 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return 440 * Math.pow(2, (midi - 69) / 12);
  };
  R.tune = function (notes, speed, type) {
    const d = 1 / (speed || 8);
    String(notes).trim().split(/\s+/).forEach((n, i) => {
      const f = R.noteFreq(n);
      if (f) R.tone(f, d * 0.95, type || 'square', 0, 0.3, i * d);
    });
  };

  // --------------------------------------------------------------------
  // UTILITÀ
  // --------------------------------------------------------------------
  R.rnd = (a, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  R.rndi = (a, b) => Math.floor(R.rnd(a, b + 1));
  R.pick = arr => arr[Math.floor(Math.random() * arr.length)];
  R.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  R.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // collisione tra rettangoli {x, y, w, h}
  R.overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // Record
  R.hiscore = function (id) { return store.get('hi:' + (id || R.id), 0); };
  R.submitScore = function (score, id) {
    const k = 'hi:' + (id || R.id);
    if (score > store.get(k, 0)) { store.set(k, score); return true; }
    return false;
  };

  // --------------------------------------------------------------------
  // SCHERMATA TITOLO PRONTA ALL'USO
  // --------------------------------------------------------------------
  R.makeTitle = function (o) {
    const stars = [];
    return {
      pausable: false,
      enter() {
        stars.length = 0;
        for (let i = 0; i < 50; i++) stars.push({ x: R.rnd(R.W), y: R.rnd(R.H), s: R.rnd(5, 30) });
        if (o.enter) o.enter();
      },
      update(dt) {
        for (const s of stars) { s.y += s.s * dt; if (s.y > R.H) { s.y = 0; s.x = R.rnd(R.W); } }
        if (R.pressed('start') || R.pressed('a')) { R.sfx('powerup'); o.onStart(); }
      },
      draw() {
        R.cls(o.bg === undefined ? 0 : o.bg);
        for (const s of stars) R.pix(s.x, s.y, s.s > 20 ? 1 : 12);
        const title = o.title.toUpperCase();
        const scale = R.textWidth(title, 5) < R.W - 16 ? 5 : R.textWidth(title, 4) < R.W - 16 ? 4 : 3;
        // titolo con lettere arcobaleno che ondeggiano
        let x = R.W / 2 - R.textWidth(title, scale) / 2;
        for (let i = 0; i < title.length; i++) {
          const y = R.H * 0.22 + Math.sin(R.t * 4 + i * 0.6) * 3;
          R.text(title[i], x, y, R.rainbow(i), { scale, shadow: 15 });
          x += 4 * scale;
        }
        if (o.subtitle) R.text(o.subtitle, R.W / 2, R.H * 0.22 + 6 * scale + 6, 13, { align: 'center' });
        if (o.drawExtra) o.drawExtra();
        const controls = o.controls || [];
        controls.forEach((c, i) => R.text(c, R.W / 2, R.H * 0.58 + i * 8, 1, { align: 'center' }));
        if (R.blink(2.5)) R.text('PREMI INVIO', R.W / 2, R.H - 34, 4, { scale: 2, align: 'center', shadow: 2 });
        R.text('RECORD ' + R.hiscore(), R.W / 2, R.H - 12, 6, { align: 'center' });
      },
    };
  };
})();
