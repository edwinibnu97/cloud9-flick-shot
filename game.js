/* Cloud9 Flick Shot — Aim Trainer & Reaction Mode.
 * Vanilla JS + Canvas. No third-party assets, no build step.
 * Flow: menu (mode select) -> countdown -> round play -> score screen -> local top-10 -> Play Again.
 */
(function () {
  'use strict';

  var GAME_DURATION = 60; // seconds for Aim Trainer
  var REACTION_TOTAL = 5; // 5 targets for Reaction Drill
  var LB_KEY = 'c9fs_leaderboard_v1';
  var LB_MAX = 10;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var hud = document.getElementById('hud');
  var hudLabel1 = document.getElementById('hudLabel1');
  var hudVal1 = document.getElementById('hudVal1');
  var hudLabel2 = document.getElementById('hudLabel2');
  var hudVal2 = document.getElementById('hudVal2');
  var hudLabel3 = document.getElementById('hudLabel3');
  var hudVal3 = document.getElementById('hudVal3');
  var hudLabel4 = document.getElementById('hudLabel4');
  var hudVal4 = document.getElementById('hudVal4');

  var menuEl = document.getElementById('menu');
  var modeAimBtn = document.getElementById('modeAimBtn');
  var modeReactBtn = document.getElementById('modeReactBtn');
  var menuTagline = document.getElementById('menuTagline');
  var menuHowto = document.getElementById('menuHowto');
  var startBtn = document.getElementById('startBtn');
  var attractHint = document.getElementById('attractHint');
  var menuBoard = document.getElementById('menuBoard');

  var countdownEl = document.getElementById('countdown');
  var countNum = document.getElementById('countNum');

  var scoreEl = document.getElementById('scoreScreen');
  var scoreTitle = document.getElementById('scoreTitle');
  var finalScore = document.getElementById('finalScore');
  var finalLabel = document.getElementById('finalLabel');
  var stat1 = document.getElementById('stat1');
  var statLabel1 = document.getElementById('statLabel1');
  var stat2 = document.getElementById('stat2');
  var statLabel2 = document.getElementById('statLabel2');
  var stat3 = document.getElementById('stat3');
  var statLabel3 = document.getElementById('statLabel3');
  var stat4 = document.getElementById('stat4');
  var statLabel4 = document.getElementById('statLabel4');
  var saveRow = document.getElementById('saveRow');
  var nameInput = document.getElementById('nameInput');
  var saveBtn = document.getElementById('saveBtn');
  var saveMsg = document.getElementById('saveMsg');
  var scoreBoard = document.getElementById('scoreBoard');
  var againBtn = document.getElementById('againBtn');
  var menuBtn = document.getElementById('menuBtn');
  var soundBtn = document.getElementById('soundBtn');

  var W = 0, H = 0, DPR = 1;
  var currentMode = 'aim'; // 'aim' | 'reaction'
  var state = 'menu'; // menu | countdown | playing | score

  // Aim Trainer state
  var targets = [];
  var particles = [];
  var floaters = [];
  var score = 0, hits = 0, misses = 0, combo = 0, bestStreak = 0;
  var timeLeft = GAME_DURATION;
  var lastTs = 0, elapsed = 0, spawnAcc = 0;
  var rafId = 0;
  var attractAcc = 0, attractShots = 0;

  // Reaction Mode state
  var reactionTimes = [];
  var reactionIndex = 0;
  var reactionWaiting = false;
  var reactionDelayTimer = null;

  var scoreIdleTimer = null;
  var countdownTimer = null;
  var soundOn = true;
  var audioCtx = null;
  var savedThisRound = false;
  var lastSavedEntry = null;
  var dots = [];

  // ---------- audio (WebAudio blips, no files) ----------
  function initAudio() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) { /* audio is optional */ }
  }

  function beep(freq, dur, type, vol) {
    if (!soundOn) return;
    try {
      initAudio();
      if (!audioCtx) return;
      var now = audioCtx.currentTime;
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, now);
      var v = vol || 0.12;
      g.gain.setValueAtTime(v, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    } catch (e) { /* audio is optional */ }
  }

  function sfxHit() {
    beep(880, 0.08, 'sine', 0.14);
    beep(1320, 0.06, 'sine', 0.07);
  }
  function sfxMiss() {
    beep(160, 0.12, 'triangle', 0.10);
  }
  function sfxCount() {
    beep(520, 0.09, 'sine', 0.12);
  }
  function sfxGo() {
    beep(1040, 0.18, 'sine', 0.15);
    setTimeout(function () { beep(1320, 0.22, 'sine', 0.12); }, 50);
  }
  function sfxEnd() {
    beep(660, 0.12, 'sine', 0.12);
    setTimeout(function () { beep(880, 0.25, 'sine', 0.14); }, 130);
  }

  soundBtn.addEventListener('click', function () {
    soundOn = !soundOn;
    soundBtn.textContent = soundOn ? 'SOUND: ON' : 'SOUND: OFF';
    initAudio();
  });

  // ---------- sizing ----------
  function resize() {
    var wrap = document.getElementById('arena-wrap');
    if (!wrap) return;
    var rect = wrap.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width;
    H = rect.height;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildDots();
  }

  function buildDots() {
    dots = [];
    var step = 46;
    for (var x = step / 2; x < W; x += step) {
      for (var y = step / 2; y < H; y += step) {
        dots.push({ x: x, y: y, r: 1 + Math.random() * 1.2, a: 0.05 + Math.random() * 0.09 });
      }
    }
  }
  window.addEventListener('resize', resize);

  // ---------- leaderboard (localStorage, top 10 for Aim Trainer only) ----------
  function loadBoard() {
    try {
      var raw = localStorage.getItem(LB_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveBoard(arr) {
    try { localStorage.setItem(LB_KEY, JSON.stringify(arr)); } catch (e) { /* private mode */ }
  }

  function renderBoard(listEl) {
    var board = loadBoard();
    listEl.innerHTML = '';
    if (!board.length) {
      var li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'No scores yet — be the first.';
      listEl.appendChild(li);
      return;
    }
    board.forEach(function (entry, i) {
      var li = document.createElement('li');
      if (i === 0) li.className = 'top1';
      else if (i === 1) li.className = 'top2';
      else if (i === 2) li.className = 'top3';

      if (lastSavedEntry && lastSavedEntry.name === entry.name && lastSavedEntry.score === entry.score && lastSavedEntry.date === entry.date) {
        li.classList.add('saved-entry');
      }

      var rank = document.createElement('span');
      rank.className = 'rank';
      rank.textContent = (i + 1) + '.';

      var who = document.createElement('span');
      who.className = 'who';
      who.textContent = entry.name + '  ·  ' + (typeof entry.acc === 'number' ? entry.acc : 0) + '% acc';

      var pts = document.createElement('span');
      pts.className = 'pts';
      pts.textContent = entry.score;

      li.appendChild(rank);
      li.appendChild(who);
      li.appendChild(pts);
      listEl.appendChild(li);
    });
  }

  function renderBoards() {
    renderBoard(menuBoard);
    renderBoard(scoreBoard);
  }

  // ---------- mode selection ----------
  function setGameMode(mode) {
    currentMode = mode;
    if (mode === 'aim') {
      modeAimBtn.classList.add('active');
      modeReactBtn.classList.remove('active');
      menuTagline.textContent = '60 seconds. One arena. How fast are your flicks?';
      menuHowto.textContent = 'Click the glowing targets as fast as you can. Chain hits to build your combo — a miss resets it. No tutorial, no waiting: one click and you play.';
      startBtn.textContent = '▶   START — 60 SECONDS';
    } else {
      modeReactBtn.classList.add('active');
      modeAimBtn.classList.remove('active');
      menuTagline.textContent = 'One target at a time. Pure reaction speed.';
      menuHowto.textContent = 'Click each target the exact millisecond it appears. 5 rounds to measure your average, best, and worst reaction time.';
      startBtn.textContent = '▶   START REACTION TEST';
    }
  }

  modeAimBtn.addEventListener('click', function () { setGameMode('aim'); });
  modeReactBtn.addEventListener('click', function () { setGameMode('reaction'); });

  // ---------- targets & spawning ----------
  function difficulty() {
    return 1 - timeLeft / GAME_DURATION;
  }

  function spawnTarget(isReaction) {
    var d = isReaction ? 0 : difficulty();
    var baseR = isReaction ? 34 : (26 + Math.random() * 22);
    var marginX = 40 + baseR;
    var minY = 100 + baseR;
    var maxY = Math.max(minY + 40, H - 40 - baseR);
    var minX = marginX;
    var maxX = Math.max(minX + 40, W - marginX);

    var bestX = minX + Math.random() * (maxX - minX);
    var bestY = minY + Math.random() * (maxY - minY);

    if (!isReaction) {
      var bestDist = -1;
      for (var attempt = 0; attempt < 15; attempt++) {
        var candX = minX + Math.random() * (maxX - minX);
        var candY = minY + Math.random() * (maxY - minY);
        var minDist = 9999;
        for (var k = 0; k < targets.length; k++) {
          var other = targets[k];
          var dist = Math.hypot(candX - other.x, candY - other.y) - (baseR + other.r);
          if (dist < minDist) minDist = dist;
        }
        if (targets.length === 0 || minDist >= 16) {
          bestX = candX;
          bestY = candY;
          break;
        }
        if (minDist > bestDist) {
          bestDist = minDist;
          bestX = candX;
          bestY = candY;
        }
      }
    }

    var life = isReaction ? 10000 : (1150 - d * 380);
    var targetObj = { x: bestX, y: bestY, r: baseR, born: performance.now(), life: life, isReaction: !!isReaction };
    targets.push(targetObj);
    return targetObj;
  }

  function spawnTick(dt) {
    var d = difficulty();
    var interval = 720 - d * 300;
    spawnAcc += dt * 1000;
    if (spawnAcc >= interval) {
      if (targets.length < 3) {
        spawnTarget(false);
        spawnAcc = 0;
      } else {
        spawnAcc = interval;
      }
    }
  }

  function burst(x, y, color) {
    for (var i = 0; i < 14; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 90 + Math.random() * 200;
      particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.25,
        t: 0,
        color: color,
        r: 2 + Math.random() * 3
      });
    }
  }

  function ringMiss(x, y) {
    particles.push({ x: x, y: y, vx: 0, vy: 0, life: 0.35, t: 0, color: '#ff5d73', r: 14, ring: true });
  }

  function ringExpire(x, y, r) {
    particles.push({ x: x, y: y, vx: 0, vy: 0, life: 0.28, t: 0, color: 'rgba(110, 168, 255, 0.4)', r: r * 0.6, ring: true });
  }

  // ---------- attract mode (idle demo on the menu) ----------
  function attractTick(dt) {
    attractAcc += dt * 1000;
    if (attractAcc >= 750 && targets.length < 2) {
      attractAcc = 0;
      spawnTarget(false);
      var t = targets[targets.length - 1];
      if (t) {
        t.attract = true;
        t.shootAt = performance.now() + 450 + Math.random() * 350;
        t.life = 1400;
      }
    }
    var now = performance.now();
    for (var i = targets.length - 1; i >= 0; i--) {
      var at = targets[i];
      if (!at.attract) { targets.splice(i, 1); continue; }
      if (now >= at.shootAt) {
        burst(at.x, at.y, '#6ea8ff');
        floaters.push({ x: at.x, y: at.y - at.r, text: '+100', t: 0, life: 0.8 });
        attractShots++;
        targets.splice(i, 1);
      } else if (now - at.born > at.life) {
        targets.splice(i, 1);
      }
    }
  }

  // ---------- timers & idle cleanup ----------
  function clearCountdown() {
    if (countdownTimer) {
      clearTimeout(countdownTimer);
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function clearReactionTimers() {
    if (reactionDelayTimer) {
      clearTimeout(reactionDelayTimer);
      reactionDelayTimer = null;
    }
    reactionWaiting = false;
  }

  function clearScoreIdle() {
    if (scoreIdleTimer) {
      clearTimeout(scoreIdleTimer);
      scoreIdleTimer = null;
    }
  }

  function armScoreIdle() {
    clearScoreIdle();
    scoreIdleTimer = setTimeout(goMenu, 20000);
  }

  function goMenu() {
    clearCountdown();
    clearReactionTimers();
    clearScoreIdle();
    state = 'menu';
    targets = [];
    particles = [];
    floaters = [];
    attractAcc = 0;
    renderBoards();
    showOnly(menuEl);
  }

  // ---------- game flow ----------
  function showOnly(el) {
    [menuEl, countdownEl, scoreEl].forEach(function (o) { o.classList.add('hidden'); });
    if (el) el.classList.remove('hidden');
    hud.classList.toggle('hidden', state !== 'playing');
  }

  function resetRound() {
    clearCountdown();
    clearReactionTimers();
    clearScoreIdle();
    targets = [];
    particles = [];
    floaters = [];
    score = 0;
    hits = 0;
    misses = 0;
    combo = 0;
    bestStreak = 0;
    timeLeft = GAME_DURATION;
    elapsed = 0;
    spawnAcc = 0;
    attractAcc = 0;
    reactionTimes = [];
    reactionIndex = 0;
    reactionWaiting = false;
    savedThisRound = false;
    lastSavedEntry = null;
    saveBtn.disabled = false;
    saveMsg.classList.add('hidden');
    updateHud();
  }

  function triggerCountAnimation(isGo) {
    countNum.classList.remove('count-pop', 'count-go');
    void countNum.offsetWidth; // force reflow
    if (isGo) {
      countNum.classList.add('count-go');
    } else {
      countNum.classList.add('count-pop');
    }
  }

  function startCountdown() {
    initAudio();
    clearCountdown();
    clearReactionTimers();
    clearScoreIdle();
    resetRound();
    state = 'countdown';
    showOnly(countdownEl);

    var steps = ['3', '2', '1', 'GO!'];
    var stepIndex = 0;

    function runStep() {
      if (state !== 'countdown') return;
      var text = steps[stepIndex];
      countNum.textContent = text;

      if (text === 'GO!') {
        triggerCountAnimation(true);
        sfxGo();
        countdownTimer = setTimeout(function () {
          if (state === 'countdown') {
            startPlay();
          }
        }, 380);
      } else {
        triggerCountAnimation(false);
        sfxCount();
        stepIndex++;
        countdownTimer = setTimeout(runStep, 600);
      }
    }

    runStep();
  }

  function scheduleNextReactionTarget() {
    clearReactionTimers();
    reactionWaiting = true;
    targets = [];
    updateHud();
    var delay = 1000 + Math.random() * 1500;
    reactionDelayTimer = setTimeout(function () {
      if (state !== 'playing' || currentMode !== 'reaction') return;
      reactionWaiting = false;
      targets = [];
      spawnTarget(true);
      updateHud();
    }, delay);
  }

  function startPlay() {
    clearCountdown();
    clearReactionTimers();
    state = 'playing';
    showOnly(null);
    lastTs = performance.now();

    if (currentMode === 'aim') {
      spawnTarget(false);
    } else {
      scheduleNextReactionTarget();
    }
    updateHud();
  }

  function getRating(avg) {
    if (avg < 200) return 'PRO (ELITE)';
    if (avg < 230) return 'EXCELLENT';
    if (avg < 260) return 'FAST';
    if (avg < 300) return 'GOOD';
    return 'STEADY';
  }

  function endRound() {
    clearReactionTimers();
    state = 'score';
    targets = [];
    sfxEnd();

    if (currentMode === 'aim') {
      scoreTitle.textContent = "TIME'S UP!";
      finalScore.textContent = score;
      finalLabel.textContent = 'POINTS';

      var total = hits + misses;
      var acc = total ? Math.round((hits / total) * 100) : 0;
      statLabel1.textContent = 'ACCURACY';
      stat1.textContent = acc + '%';
      statLabel2.textContent = 'HITS';
      stat2.textContent = hits;
      statLabel3.textContent = 'MISSES';
      stat3.textContent = misses;
      statLabel4.textContent = 'BEST STREAK';
      stat4.textContent = bestStreak;

      saveRow.classList.remove('hidden');
    } else {
      scoreTitle.textContent = 'REACTION COMPLETE!';
      var avg = reactionTimes.length
        ? Math.round(reactionTimes.reduce(function (a, b) { return a + b; }, 0) / reactionTimes.length)
        : 0;
      var best = reactionTimes.length ? Math.min.apply(null, reactionTimes) : 0;
      var worst = reactionTimes.length ? Math.max.apply(null, reactionTimes) : 0;

      finalScore.textContent = avg;
      finalLabel.textContent = 'AVERAGE (MS)';

      statLabel1.textContent = 'BEST';
      stat1.textContent = best ? best + ' ms' : '-';
      statLabel2.textContent = 'WORST';
      stat2.textContent = worst ? worst + ' ms' : '-';
      statLabel3.textContent = 'TARGETS';
      stat3.textContent = reactionTimes.length + ' / ' + REACTION_TOTAL;
      statLabel4.textContent = 'RATING';
      stat4.textContent = avg ? getRating(avg) : '-';

      // Leaderboard is preserved for Aim Trainer only
      saveRow.classList.add('hidden');
    }

    renderBoards();
    showOnly(scoreEl);
    armScoreIdle(); // idle 20s on the score screen -> back to attract mode
  }

  function updateHud() {
    if (currentMode === 'aim') {
      hudLabel1.textContent = 'SCORE';
      hudVal1.textContent = score;

      hudLabel2.textContent = 'TIME';
      hudVal2.textContent = Math.ceil(timeLeft);
      hudVal2.classList.toggle('danger', timeLeft <= 10);

      hudLabel3.textContent = 'COMBO';
      hudVal3.textContent = 'x' + (1 + Math.min(combo, 20) * 0.1).toFixed(1);

      hudLabel4.textContent = 'HITS';
      hudVal4.textContent = hits;
    } else {
      hudVal2.classList.remove('danger');
      hudLabel1.textContent = 'TARGET';
      var currentDisplay = Math.min(reactionIndex + (targets.length ? 1 : (reactionWaiting ? 1 : 0)), REACTION_TOTAL);
      hudVal1.textContent = currentDisplay + ' / ' + REACTION_TOTAL;

      hudLabel2.textContent = 'STATUS';
      hudVal2.textContent = targets.length ? 'CLICK!' : 'WAIT…';

      hudLabel3.textContent = 'BEST';
      var best = reactionTimes.length ? Math.min.apply(null, reactionTimes) : '-';
      hudVal3.textContent = best === '-' ? '-' : best + ' ms';

      hudLabel4.textContent = 'AVG';
      var avg = reactionTimes.length
        ? Math.round(reactionTimes.reduce(function (a, b) { return a + b; }, 0) / reactionTimes.length)
        : '-';
      hudVal4.textContent = avg === '-' ? '-' : avg + ' ms';
    }
  }

  // ---------- input ----------
  function canvasPos(e) {
    var rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (state !== 'playing') return;
    e.preventDefault();
    initAudio();
    var p = canvasPos(e);
    var now = performance.now();

    if (currentMode === 'aim') {
      // Aim Trainer Mode click handling
      for (var i = targets.length - 1; i >= 0; i--) {
        var t = targets[i];
        var age = now - t.born;
        var scale = age < 120 ? age / 120 : (age > t.life - 220 ? Math.max(0.35, (t.life - age) / 220) : 1);
        var hitRadius = Math.max(t.r * scale, t.r * 0.85, 24);
        var dx = p.x - t.x, dy = p.y - t.y;
        if (dx * dx + dy * dy <= hitRadius * hitRadius) {
          targets.splice(i, 1);
          hits++;
          combo++;
          if (combo > bestStreak) bestStreak = combo;
          var gained = 100 + Math.min(combo, 20) * 10;
          score += gained;
          burst(t.x, t.y, '#6ea8ff');
          floaters.push({ x: t.x, y: t.y - t.r, text: '+' + gained, t: 0, life: 0.8 });
          sfxHit();
          updateHud();

          if (targets.length === 0) {
            spawnTarget(false);
            spawnAcc = 0;
          }
          return;
        }
      }

      // miss: clicked empty arena
      misses++;
      combo = 0;
      ringMiss(p.x, p.y);
      sfxMiss();
      updateHud();
    } else {
      // Reaction Mode click handling
      if (targets.length > 0) {
        var rt = targets[0];
        var rdx = p.x - rt.x, rdy = p.y - rt.y;
        var rHitRadius = Math.max(rt.r, 36);
        if (rdx * rdx + rdy * rdy <= rHitRadius * rHitRadius) {
          var reactionMs = Math.round(now - rt.born);
          reactionTimes.push(reactionMs);
          reactionIndex++;
          targets = [];

          burst(rt.x, rt.y, '#54e0ff');
          floaters.push({ x: rt.x, y: rt.y - rt.r, text: reactionMs + ' ms', t: 0, life: 1.0 });
          sfxHit();
          updateHud();

          if (reactionIndex >= REACTION_TOTAL) {
            setTimeout(endRound, 600);
          } else {
            scheduleNextReactionTarget();
          }
          return;
        }
        // Clicked outside active reaction target
        ringMiss(p.x, p.y);
        sfxMiss();
      } else if (reactionWaiting) {
        // Clicked too early before target appeared
        ringMiss(p.x, p.y);
        sfxMiss();
        floaters.push({ x: p.x, y: p.y, text: 'TOO EARLY!', t: 0, life: 0.8 });
        // Reset delay to prevent spamming
        scheduleNextReactionTarget();
      }
    }
  });

  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  startBtn.addEventListener('click', startCountdown);
  if (attractHint) attractHint.addEventListener('click', startCountdown);
  againBtn.addEventListener('click', startCountdown);
  menuBtn.addEventListener('click', goMenu);

  function handleSaveScore() {
    if (savedThisRound || state !== 'score' || currentMode !== 'aim') return;
    initAudio();
    var name = (nameInput.value || 'ACE').trim().toUpperCase().replace(/[^A-Z0-9_\-\s]/g, '').slice(0, 10) || 'ACE';
    nameInput.value = name;
    var total = hits + misses;
    var acc = total ? Math.round((hits / total) * 100) : 0;
    var entry = { name: name, score: score, acc: acc, date: new Date().toISOString().slice(0, 10) };
    var board = loadBoard();
    board.push(entry);
    board.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return (b.acc || 0) - (a.acc || 0);
    });
    var rankIdx = -1;
    for (var r = 0; r < Math.min(board.length, LB_MAX); r++) {
      if (board[r] === entry) { rankIdx = r; break; }
    }
    board = board.slice(0, LB_MAX);
    saveBoard(board);
    savedThisRound = true;
    lastSavedEntry = entry;
    saveBtn.disabled = true;

    if (rankIdx >= 0) {
      saveMsg.textContent = 'Saved! #' + (rankIdx + 1) + ' on the leaderboard.';
    } else {
      saveMsg.textContent = 'Saved to the local leaderboard.';
    }
    saveMsg.classList.remove('hidden');
    renderBoards();
    armScoreIdle(); // saving counts as activity: restart the 20s idle clock
  }

  saveBtn.addEventListener('click', handleSaveScore);
  nameInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSaveScore();
    }
  });

  // ---------- render loop ----------
  function drawBackground(now) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a1a3f');
    g.addColorStop(1, '#04081a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // faint dot grid, gently twinkling
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      ctx.globalAlpha = d.a * (0.7 + 0.3 * Math.sin(now / 900 + i));
      ctx.fillStyle = '#6ea8ff';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawTarget(t, now) {
    var age = now - t.born;
    var scale = t.isReaction ? 1 : (age < 120 ? age / 120 : (age > t.life - 220 ? Math.max(0.1, (t.life - age) / 220) : 1));
    var r = t.r * scale;
    if (r <= 1) return;
    // glow
    var glow = ctx.createRadialGradient(t.x, t.y, r * 0.2, t.x, t.y, r * 2.1);
    glow.addColorStop(0, t.isReaction ? 'rgba(84,224,255,0.7)' : 'rgba(110,168,255,0.55)');
    glow.addColorStop(1, 'rgba(110,168,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(t.x, t.y, r * 2.1, 0, Math.PI * 2); ctx.fill();
    // body
    var body = ctx.createRadialGradient(t.x - r * 0.3, t.y - r * 0.3, r * 0.1, t.x, t.y, r);
    body.addColorStop(0, '#bcd8ff');
    body.addColorStop(0.55, t.isReaction ? '#1ba3ff' : '#2f7bff');
    body.addColorStop(1, '#1748b5');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, Math.PI * 2); ctx.fill();
    // ring + core
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(t.x, t.y, r * 0.62, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(t.x, t.y, Math.max(3, r * 0.2), 0, Math.PI * 2); ctx.fill();
  }

  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    var dt = lastTs ? (ts - lastTs) / 1000 : 0.016;
    lastTs = ts;
    if (dt > 0.05) dt = 0.05;

    drawBackground(ts);

    if (state === 'playing') {
      if (currentMode === 'aim') {
        elapsed += dt;
        timeLeft = Math.max(0, GAME_DURATION - elapsed);
        spawnTick(dt);
        var now = performance.now();
        // expire old targets
        for (var i = targets.length - 1; i >= 0; i--) {
          if (now - targets[i].born > targets[i].life) {
            var exp = targets.splice(i, 1)[0];
            ringExpire(exp.x, exp.y, exp.r);
          }
        }
        updateHud();
        if (timeLeft <= 0) { endRound(); }
      }
    }

    if (state === 'menu') {
      attractTick(dt); // idle demo behind the menu overlay
    }

    for (var j = 0; j < targets.length; j++) drawTarget(targets[j], performance.now());

    // particles
    for (var k = particles.length - 1; k >= 0; k--) {
      var p = particles[k];
      p.t += dt;
      if (p.t >= p.life) { particles.splice(k, 1); continue; }
      var a = 1 - p.t / p.life;
      if (p.ring) {
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + p.t * 80, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * a + 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // floating score / reaction text
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (var f = floaters.length - 1; f >= 0; f--) {
      var fl = floaters[f];
      fl.t += dt;
      if (fl.t >= fl.life) { floaters.splice(f, 1); continue; }
      ctx.globalAlpha = 1 - fl.t / fl.life;
      ctx.fillStyle = '#ffd75e';
      ctx.fillText(fl.text, fl.x, fl.y - fl.t * 46);
      ctx.globalAlpha = 1;
    }
  }

  // ---------- init ----------
  // Read-only debug handle for automated smoke tests.
  window.__c9fs = {
    state: function () { return state; },
    mode: function () { return currentMode; },
    targets: function () { return targets.length; },
    attractShots: function () { return attractShots; },
    score: function () { return score; },
    hits: function () { return hits; },
    misses: function () { return misses; },
    timeLeft: function () { return timeLeft; },
    reactionTimes: function () { return reactionTimes.slice(); }
  };

  resize();
  renderBoards();
  showOnly(menuEl);
  requestAnimationFrame(loop);
})();
