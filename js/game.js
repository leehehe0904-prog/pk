(() => {
  'use strict';
  const W = 960, H = 540, FLOOR_TOP = 330, FEET_Y = 462, WORLD_W = 3200;
  const SPEED = 270, TALK_RANGE = 75;
  // 老師巡邏：走路速度、追人速度（比學生慢一點，跑得掉）、視線距離、冷卻時間（秒）
  const T_WALK = 75, T_RUN = 225, T_SIGHT = 260, T_CATCH = 55, T_COOL = 20, AMBUSH_BREAK = 5;
  const COIN_RIGHT = 50, COIN_WRONG = 15, QUESTIONS_PER_TEACHER = 5, PASS_SCORE = 3;

  const $ = (id) => document.getElementById(id);
  const COIN = '<span class="cn"></span>'; // CSS 畫的金幣（Windows 10 沒有 🪙 表情符號）
  const stage = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');
  const isTouch = ('ontouchstart' in window) || matchMedia('(pointer: coarse)').matches;

  // ---------- 存檔 ----------
  const SAVE_KEY = 'studentVsTeacher.v1';
  function loadSave() {
    const def = { coins: 0, beaten: {}, look: 'boy', muted: false };
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s && typeof s.coins === 'number') return Object.assign(def, s);
    } catch (e) { /* 忽略 */ }
    return def;
  }
  let save = loadSave();
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* 忽略 */ } }
  const isBeaten = (g, sub) => (save.beaten[g] || []).includes(sub);
  const beatenCount = (g) => SUBJECT_ORDER.filter((s) => isBeaten(g, s)).length;
  // 升級制：一年級一開始就能玩，之後要打敗前一個年級的三位老師才會解鎖
  const isUnlocked = (g) => g === 1 || beatenCount(g - 1) === 3;
  const allCleared = () => beatenCount(6) === 3;
  function currentGrade() { for (let g = 1; g <= 6; g++) if (beatenCount(g) < 3) return g; return 6; }
  function markBeaten(g, sub) {
    if (!save.beaten[g]) save.beaten[g] = [];
    if (!save.beaten[g].includes(sub)) save.beaten[g].push(sub);
    persist();
  }

  // ---------- 音效（Web Audio 合成） ----------
  let actx = null;
  function sfx(name) {
    if (save.muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const seqs = {
        right: [[660, 0, 0.09], [880, 0.09, 0.09], [1320, 0.18, 0.22]],
        wrong: [[330, 0, 0.16, 'square'], [247, 0.16, 0.3, 'square']],
        coin:  [[1400, 0, 0.06], [1900, 0.06, 0.12]],
        talk:  [[520, 0, 0.05, 'triangle']],
        start: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1047, 0.3, 0.25]],
        win:   [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.12], [1319, 0.48, 0.35]],
        lose:  [[440, 0, 0.18, 'triangle'], [392, 0.18, 0.18, 'triangle'], [330, 0.36, 0.35, 'triangle']],
        click: [[800, 0, 0.04, 'triangle']],
        alert: [[880, 0, 0.08, 'square'], [1175, 0.08, 0.14, 'square']],
      };
      const now = actx.currentTime;
      for (const [f, at, dur, type] of seqs[name] || []) {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type || 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, now + at);
        g.gain.exponentialRampToValueAtTime(type === 'square' ? 0.08 : 0.18, now + at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + at + dur);
        o.connect(g).connect(actx.destination);
        o.start(now + at); o.stop(now + at + dur + 0.02);
      }
    } catch (e) { /* 不支援音效就算了 */ }
  }

  // ---------- 工具 ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const show = (el) => el.classList.remove('hidden');
  const hide = (el) => el.classList.add('hidden');
  function normalizeAnswer(s) {
    return String(s).trim()
      .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
      .replace(/[．。]/g, '.').replace(/／/g, '/').replace(/[－−]/g, '-').replace(/\s+/g, '');
  }
  function answerMatches(input, answer) {
    const a = normalizeAnswer(input), b = normalizeAnswer(answer);
    if (a === '') return false;
    const na = Number(a), nb = Number(b);
    if (!isNaN(na) && !isNaN(nb)) return Math.abs(na - nb) < 1e-9;
    return a === b;
  }
  // 把元素位置換算成 stage 內的座標
  let stageScale = 1;
  function stagePos(el) {
    const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    return { x: (r.left + r.width / 2 - s.left) / stageScale, y: (r.top + r.height / 2 - s.top) / stageScale };
  }

  // ---------- 畫面縮放 ----------
  function fit() {
    stageScale = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = `translate(-50%, -50%) scale(${stageScale})`;
  }
  window.addEventListener('resize', fit);
  fit();

  // ---------- 遊戲狀態 ----------
  let state = 'title'; // title | grades | hallway | dialog | vs | quiz | result | clear
  let grade = 1;
  let entities = [];
  const player = { x: 140, facing: 1, moving: false, targetX: null, pending: null };
  let camX = 0, time = 0, target = null;
  const keys = { left: false, right: false };

  // 走廊背景裝飾的位置
  const DECOR = [
    { type: 'stairs', x: 0 }, { type: 'banner', x: 150 }, { type: 'board', x: 340 }, { type: 'window', x: 560 },
    { type: 'lockers', x: 1010 }, { type: 'window', x: 1300 }, { type: 'board', x: 1740 },
    { type: 'window', x: 2010 }, { type: 'lockers', x: 2450 }, { type: 'window', x: 2720 },
  ];
  const TEACHER_X = { chinese: 800, math: 1520, english: 2240 };
  const STUDENT_X = [470, 1160, 1880, 2600];
  const PRINCIPAL_X = 3010;

  function buildHallway(g) {
    entities = [];
    STUDENTS[g].forEach((data, i) => {
      entities.push({ kind: 'student', data, x: STUDENT_X[i], home: STUDENT_X[i], facing: i % 2 ? -1 : 1, moving: false, seed: i * 1.7 });
    });
    for (const sub of SUBJECT_ORDER) {
      entities.push({ kind: 'teacher', sub, data: TEACHERS[g][sub], x: TEACHER_X[sub], facing: -1, seed: SUBJECT_ORDER.indexOf(sub),
        mode: 'patrol', goal: TEACHER_X[sub], wait: 1 + Math.random() * 2, cool: 0, alertT: 0, moving: false });
    }
    entities.push({ kind: 'door', x: PRINCIPAL_X });
  }

  // ---------- 更新 ----------
  function update(dt) {
    time += dt;
    if (state === 'hallway') {
      let dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (dir !== 0) { player.targetX = null; player.pending = null; }
      if (player.pending && player.pending.kind !== 'door') player.targetX = player.pending.x + (player.x < player.pending.x ? -45 : 45);
      ambushBreak = Math.max(0, ambushBreak - dt);
      if (dir === 0 && player.targetX !== null) {
        const d = player.targetX - player.x;
        if (Math.abs(d) < 6) { player.targetX = null; } else dir = Math.sign(d);
      }
      player.moving = dir !== 0;
      if (dir) {
        player.facing = dir;
        player.x = clamp(player.x + dir * SPEED * dt, 50, WORLD_W - 50);
        if (player.x === 50 || player.x === WORLD_W - 50) player.targetX = null;
      }
      target = findTarget();
      if (player.pending && target === player.pending) {
        const e = player.pending; player.pending = null; player.targetX = null; player.moving = false;
        interact(e);
      }
    } else if (state === 'title' || state === 'grades') {
      // 標題畫面：角色自動在走廊上散步
      player.moving = true; player.facing = 1;
      player.x += 90 * dt;
      if (player.x > WORLD_W - 300) player.x = 140;
      target = null;
    } else {
      player.moving = false;
    }
    // 學生 NPC 走來走去
    for (const e of entities) {
      if (e.kind !== 'student') continue;
      const near = Math.abs(player.x - e.x) < 140 && state !== 'title' && state !== 'grades';
      if (near || state === 'dialog') {
        e.moving = false; e.facing = player.x > e.x ? 1 : -1;
      } else {
        const nx = e.home + Math.sin(time * 0.45 + e.seed) * 45;
        e.moving = Math.abs(nx - e.x) > 0.3;
        if (e.moving) e.facing = nx > e.x ? 1 : -1;
        e.x = nx;
      }
    }
    for (const e of entities) if (e.kind === 'teacher') updateTeacher(e, dt);
    camX = clamp(player.x - W / 2, 0, WORLD_W - W);
  }

  // 老師：平常在走廊巡邏；還沒被打敗的老師看到學生就會衝過來挑戰
  let ambushBreak = 0;
  function updateTeacher(e, dt) {
    const roaming = state === 'hallway' || state === 'title' || state === 'grades';
    e.moving = false;
    if (!roaming) return; // 對話、答題時大家都停下來
    const dx = player.x - e.x, dist = Math.abs(dx);
    if (state === 'hallway') {
      e.cool = Math.max(0, e.cool - dt);
      const canAmbush = !isBeaten(grade, e.sub) && e.cool <= 0 && ambushBreak <= 0;
      if (e.mode === 'patrol' && canAmbush && dist < T_SIGHT) {
        e.mode = 'alert'; e.alertT = 0.7; sfx('alert');
      }
    } else if (e.mode !== 'patrol') e.mode = 'patrol';

    if (e.mode === 'alert') {
      e.facing = dx > 0 ? 1 : -1;
      e.alertT -= dt;
      if (e.alertT <= 0) e.mode = 'chase';
      return;
    }
    if (e.mode === 'chase') {
      if (dist > T_SIGHT * 1.8) { e.mode = 'patrol'; e.cool = 6; e.wait = 1.5; return; } // 跟丟了
      e.facing = dx > 0 ? 1 : -1;
      if (dist < T_CATCH) { teacherAmbush(e); return; }
      e.x += e.facing * T_RUN * dt; e.moving = true;
      return;
    }
    // 巡邏
    if (e.wait > 0) {
      e.wait -= dt;
      if (dist < 220 && state === 'hallway') e.facing = dx > 0 ? 1 : -1;
      return;
    }
    const d = e.goal - e.x;
    if (Math.abs(d) < 4) {
      e.wait = 1 + Math.random() * 2.5;
      e.goal = 260 + Math.random() * (WORLD_W - 560);
      return;
    }
    e.facing = d > 0 ? 1 : -1;
    e.x += e.facing * Math.min(Math.abs(d), T_WALK * dt); e.moving = true;
  }

  function teacherAmbush(e) {
    e.mode = 'patrol'; e.cool = T_COOL; e.wait = 2;
    player.targetX = null; player.pending = null;
    openVs(e.sub, true);
  }

  function findTarget() {
    let best = null, bd = Infinity;
    for (const e of entities) {
      const d = Math.abs(e.x - player.x);
      const range = e.kind === 'door' ? 95 : TALK_RANGE;
      if (d < range && d < bd) { best = e; bd = d; }
    }
    return best;
  }

  // ---------- 繪圖 ----------
  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawBackground();
    ctx.save();
    ctx.translate(-Math.round(camX), 0);
    const list = entities.slice().sort((a, b) => a.x - b.x);
    for (const e of list) {
      if (e.x < camX - 120 || e.x > camX + W + 120) continue;
      if (e.kind === 'student') {
        drawPerson(ctx, e.data, e.x, FEET_Y - 4, { t: time, moving: e.moving, facing: e.facing, blinkSeed: e.seed });
        drawNameTag(e.x, FEET_Y - 124, e.data.name, '#fff', '#555');
      } else if (e.kind === 'teacher') {
        const beaten = isBeaten(grade, e.sub);
        drawPerson(ctx, e.data, e.x, FEET_Y - 6, { t: time * (e.mode === 'chase' ? 1.6 : 1), moving: e.moving, facing: e.facing, subject: e.sub, blinkSeed: e.seed, mood: beaten ? 'happy' : null });
        const s = SUBJECTS[e.sub];
        drawNameTag(e.x, FEET_Y - 158, `${s.icon} ${s.name} ${e.data.name}${beaten ? ' ✔' : ''}`, s.color, '#fff');
        if (state === 'hallway' && (e.mode === 'alert' || e.mode === 'chase')) drawAlert(e);
      }
    }
    // 玩家
    drawPerson(ctx, PLAYER_LOOKS[save.look], player.x, FEET_Y + 8, { t: time, moving: player.moving, facing: player.facing, blinkSeed: 0.7 });
    if (state === 'hallway' && target) drawPrompt(target);
    ctx.restore();
  }

  function drawAlert(e) {
    const y = FEET_Y - 200 + (e.mode === 'alert' ? -Math.abs(Math.sin(time * 14)) * 8 : 0);
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath(); ctx.arc(e.x, y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', e.x, y + 1);
    if (e.mode === 'chase') { // 速度線
      ctx.strokeStyle = 'rgba(80,80,80,.45)'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const lx = e.x - e.facing * (34 + i * 6), ly = FEET_Y - 90 + i * 22;
        ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx - e.facing * 22, ly); ctx.stroke();
      }
    }
  }

  function drawNameTag(x, y, text, bg, fg) {
    ctx.font = 'bold 15px "Microsoft JhengHei", "PingFang TC", sans-serif';
    const w = ctx.measureText(text).width + 18;
    ctx.fillStyle = bg; rrect(ctx, x - w / 2, y - 13, w, 24, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  function drawPrompt(e) {
    let label = '💬 對話';
    let y = FEET_Y - 162;
    if (e.kind === 'teacher') { label = isBeaten(grade, e.sub) ? '⚔ 再挑戰' : '⚔ 挑戰'; y = e.mode === 'patrol' ? FEET_Y - 190 : FEET_Y - 236; }
    if (e.kind === 'door') { label = '🚪 進入'; y = 58; }
    label = (isTouch ? '點 💬 ' : '按 E ') + label.replace(/^\S+ /, '');
    const bounce = Math.sin(time * 6) * 4;
    ctx.font = 'bold 17px "Microsoft JhengHei", "PingFang TC", sans-serif';
    const w = ctx.measureText(label).width + 24;
    ctx.fillStyle = '#ffcc33';
    rrect(ctx, e.x - w / 2, y - 16 + bounce, w, 30, 15); ctx.fill();
    ctx.beginPath(); ctx.moveTo(e.x - 7, y + 13 + bounce); ctx.lineTo(e.x + 7, y + 13 + bounce); ctx.lineTo(e.x, y + 22 + bounce); ctx.fill();
    ctx.fillStyle = '#5a3d00'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, e.x, y + bounce);
  }

  function drawBackground() {
    // 牆
    const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_TOP);
    wall.addColorStop(0, '#fff6e2'); wall.addColorStop(1, '#f6e6c4');
    ctx.fillStyle = wall; ctx.fillRect(0, 0, W, FLOOR_TOP);
    // 牆裙
    ctx.fillStyle = '#86c49a'; ctx.fillRect(0, 252, W, FLOOR_TOP - 252);
    ctx.fillStyle = '#5ea676'; ctx.fillRect(0, 248, W, 6);
    // 天花板
    ctx.fillStyle = '#fdfdfd'; ctx.fillRect(0, 0, W, 34);
    ctx.fillStyle = '#d9d2c0'; ctx.fillRect(0, 34, W, 4);
    // 地板
    const fl = ctx.createLinearGradient(0, FLOOR_TOP, 0, H);
    fl.addColorStop(0, '#d8c39b'); fl.addColorStop(1, '#ecdcb8');
    ctx.fillStyle = fl; ctx.fillRect(0, FLOOR_TOP, W, H - FLOOR_TOP);
    ctx.fillStyle = '#6e5a3e'; ctx.fillRect(0, FLOOR_TOP, W, 5);
    ctx.strokeStyle = 'rgba(120,95,60,.22)'; ctx.lineWidth = 2;
    for (const y of [372, 425, 490]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const off = camX % 90;
    for (let sx = -off - 90; sx < W + 180; sx += 90) {
      ctx.beginPath(); ctx.moveTo(sx, FLOOR_TOP + 5); ctx.lineTo(W / 2 + (sx - W / 2) * 1.45, H); ctx.stroke();
    }

    ctx.save();
    ctx.translate(-Math.round(camX), 0);
    // 天花板燈
    for (let x = 150; x < WORLD_W; x += 320) {
      if (x < camX - 100 || x > camX + W + 100) continue;
      ctx.fillStyle = '#fffbe0'; rrect(ctx, x - 50, 34, 100, 12, 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,200,.25)';
      ctx.beginPath(); ctx.moveTo(x - 50, 46); ctx.lineTo(x + 50, 46); ctx.lineTo(x + 110, 200); ctx.lineTo(x - 110, 200); ctx.closePath(); ctx.fill();
    }
    for (const d of DECOR) {
      if (d.x < camX - 300 || d.x > camX + W + 50) continue;
      if (d.type === 'window') drawWindow(d.x);
      else if (d.type === 'lockers') drawLockers(d.x);
      else if (d.type === 'board') drawBoard(d.x);
      else if (d.type === 'banner') drawBanner(d.x);
      else if (d.type === 'stairs') drawStairs(d.x);
    }
    for (const sub of SUBJECT_ORDER) drawClassDoor(TEACHER_X[sub] + 40, sub);
    drawPrincipalDoor(PRINCIPAL_X);
    ctx.restore();
  }

  function drawWindow(x) {
    ctx.fillStyle = '#fff'; rrect(ctx, x, 70, 200, 150, 6); ctx.fill();
    const sky = ctx.createLinearGradient(0, 78, 0, 212);
    sky.addColorStop(0, '#7cc6ff'); sky.addColorStop(1, '#cdeeff');
    ctx.fillStyle = sky; ctx.fillRect(x + 8, 78, 184, 134);
    // 雲、樹
    ctx.fillStyle = '#fff';
    const cx = x + 60 + Math.sin(time * 0.2 + x) * 20;
    ctx.beginPath(); ctx.arc(cx, 112, 14, 0, 7); ctx.arc(cx + 16, 106, 17, 0, 7); ctx.arc(cx + 34, 114, 12, 0, 7); ctx.fill();
    ctx.fillStyle = '#5cb85c';
    ctx.beginPath(); ctx.arc(x + 150, 205, 34, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 40, 212, 26, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 97, 78, 6, 134); ctx.fillRect(x + 8, 142, 184, 5);
    ctx.fillStyle = '#e6d8b8'; ctx.fillRect(x - 6, 218, 212, 8);
  }

  function drawLockers(x) {
    const cols = ['#5b9bd5', '#f4b942'];
    for (let i = 0; i < 6; i++) {
      const lx = x + i * 42;
      ctx.fillStyle = cols[i % 2]; ctx.fillRect(lx, 150, 40, 180);
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; ctx.strokeRect(lx, 150, 40, 180);
      ctx.fillStyle = 'rgba(0,0,0,.22)';
      for (let v = 0; v < 4; v++) ctx.fillRect(lx + 10, 162 + v * 7, 20, 3);
      ctx.fillStyle = '#ddd'; ctx.fillRect(lx + 30, 230, 4, 18);
      ctx.fillStyle = '#fff'; ctx.fillRect(lx + 12, 196, 16, 10);
      ctx.fillStyle = '#777'; ctx.font = '8px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1).padStart(2, '0'), lx + 20, 201);
    }
  }

  function drawBoard(x) {
    ctx.fillStyle = '#a0703f'; rrect(ctx, x, 80, 230, 140, 6); ctx.fill();
    ctx.fillStyle = '#d9a86c'; ctx.fillRect(x + 8, 88, 214, 124);
    const notes = [['#fff', -0.05], ['#ffe066', 0.06], ['#a5d8ff', -0.04], ['#ffc9c9', 0.05]];
    notes.forEach(([c, rot], i) => {
      ctx.save();
      ctx.translate(x + 40 + i * 50, 140 + (i % 2) * 18); ctx.rotate(rot);
      ctx.fillStyle = c; ctx.fillRect(-20, -26, 40, 48);
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      for (let l = 0; l < 4; l++) ctx.fillRect(-14, -14 + l * 9, 28 - (l % 2) * 8, 2);
      ctx.fillStyle = '#e03131'; ctx.beginPath(); ctx.arc(0, -24, 3, 0, 7); ctx.fill();
      ctx.restore();
    });
    ctx.fillStyle = '#5a3d1e'; ctx.font = 'bold 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('★ 公佈欄 ★', x + 115, 100);
  }

  function drawBanner(x) {
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 20, 38); ctx.lineTo(x + 30, 80); ctx.moveTo(x + 160, 38); ctx.lineTo(x + 150, 80); ctx.stroke();
    ctx.fillStyle = '#ff8a65'; rrect(ctx, x, 78, 180, 56, 10); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); rrect(ctx, x + 5, 83, 170, 46, 8); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 24px "Microsoft JhengHei", "PingFang TC", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${GRADE_NAMES[grade]}年級走廊`, x + 90, 107);
  }

  function drawStairs(x) {
    ctx.fillStyle = '#cfc4a8';
    for (let i = 0; i < 6; i++) ctx.fillRect(x, 150 + i * 30, 100 - i * 14, 30);
    ctx.fillStyle = '#2f9e44'; rrect(ctx, x + 10, 60, 80, 34, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('↖ 樓梯', x + 50, 77);
  }

  function drawClassDoor(x, sub) {
    const s = SUBJECTS[sub];
    // 門框
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x - 6, 130, 132, 200);
    ctx.fillStyle = '#c48a4e'; ctx.fillRect(x, 136, 120, 194);
    ctx.fillStyle = '#b07a42'; ctx.fillRect(x + 59, 136, 2, 194);
    ctx.fillStyle = '#d6f0ff'; ctx.fillRect(x + 14, 150, 32, 50); ctx.fillRect(x + 74, 150, 32, 50);
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3; ctx.strokeRect(x + 14, 150, 32, 50); ctx.strokeRect(x + 74, 150, 32, 50);
    ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(x + 50, 240, 5, 0, 7); ctx.arc(x + 70, 240, 5, 0, 7); ctx.fill();
    // 門牌
    const label = `${GRADE_NAMES[grade]}年級 ${s.room}`;
    ctx.font = 'bold 15px "Microsoft JhengHei", "PingFang TC", sans-serif';
    const w = Math.max(130, ctx.measureText(label).width + 22);
    ctx.fillStyle = '#fff'; rrect(ctx, x + 60 - w / 2, 92, w, 30, 6); ctx.fill();
    ctx.strokeStyle = s.color; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = s.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 60, 107);
    if (isBeaten(grade, sub)) {
      ctx.font = '24px sans-serif'; ctx.fillText('⭐', x + 60 + w / 2, 94);
    }
  }

  function drawPrincipalDoor(x) {
    const open = beatenCount(grade) === 3;
    if (open) {
      ctx.save();
      ctx.shadowColor = '#ffd43b'; ctx.shadowBlur = 25 + Math.sin(time * 4) * 12;
      ctx.fillStyle = '#ffe066'; ctx.fillRect(x - 78, 118, 156, 214);
      ctx.restore();
    }
    ctx.fillStyle = '#5d3a1a'; ctx.fillRect(x - 74, 122, 148, 208);
    ctx.fillStyle = '#7b4a22'; ctx.fillRect(x - 68, 128, 66, 202); ctx.fillRect(x + 2, 128, 66, 202);
    ctx.strokeStyle = '#5d3a1a'; ctx.lineWidth = 3;
    ctx.strokeRect(x - 60, 140, 50, 70); ctx.strokeRect(x + 10, 140, 50, 70);
    ctx.strokeRect(x - 60, 225, 50, 90); ctx.strokeRect(x + 10, 225, 50, 90);
    ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(x - 10, 240, 5, 0, 7); ctx.arc(x + 10, 240, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#d4a017'; rrect(ctx, x - 60, 80, 120, 34, 6); ctx.fill();
    ctx.fillStyle = '#fff8dc'; ctx.font = 'bold 20px "Microsoft JhengHei", "PingFang TC", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('校長室', x, 97);
    ctx.font = '26px sans-serif';
    ctx.fillText(open ? '✨' : '🔒', x, 180);
  }

  // ---------- 主迴圈 ----------
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    requestAnimationFrame(loop);
  }

  // ---------- HUD ----------
  function updateHud() {
    $('hudGrade').textContent = `🏫 ${GRADE_NAMES[grade]}年級走廊`;
    $('hudProgress').innerHTML = SUBJECT_ORDER.map((s) =>
      `<span class="sub ${isBeaten(grade, s) ? 'done' : ''}" title="${SUBJECTS[s].name}">${SUBJECTS[s].icon}${isBeaten(grade, s) ? '✔' : ''}</span>`).join('');
    setCoinsText();
    $('btnMute').textContent = save.muted ? '🔇' : '🔊';
  }
  function setCoinsText() {
    for (const id of ['hudCoins', 'quizCoins', 'gradesCoins']) $(id).innerHTML = `${COIN} ${save.coins}`;
    $('titleCoins').textContent = save.coins;
    $('clearCoins').textContent = save.coins;
  }
  let toastTimer = null;
  function toast(msg, ms = 3000) {
    const t = $('toast'); t.textContent = msg; show(t);
    clearTimeout(toastTimer); toastTimer = setTimeout(() => hide(t), ms);
  }

  // ---------- 畫面切換 ----------
  const SCREENS = ['title', 'grades', 'vs', 'quiz', 'result', 'clear'];
  function showScreen(name) {
    for (const s of SCREENS) (s === name ? show : hide)($(s));
    const inHall = name === null;
    (inHall ? show : hide)($('hud'));
    (inHall && isTouch ? show : hide)($('touch'));
    if (!inHall) hide($('toast'));
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function goTitle() {
    state = 'title';
    buildHallway(grade);
    player.x = 140;
    showScreen('title'); hide($('dialog'));
    refreshLooks(); setCoinsText();
    $('btnStart').textContent = allCleared() ? '開始遊戲（已畢業）▶' : `開始遊戲（${GRADE_NAMES[currentGrade()]}年級）▶`;
  }

  function refreshLooks() {
    document.querySelectorAll('.look').forEach((b) => {
      b.classList.toggle('sel', b.dataset.look === save.look);
      drawPortrait(b.querySelector('canvas'), PLAYER_LOOKS[b.dataset.look], { mood: 'happy' });
    });
  }

  function goGrades() {
    state = 'grades';
    showScreen('grades'); hide($('dialog'));
    const grid = $('gradeGrid'); grid.innerHTML = '';
    for (let g = 1; g <= 6; g++) {
      const n = beatenCount(g);
      const card = document.createElement('button');
      const open = isUnlocked(g);
      card.className = 'grade-card' + (n === 3 ? ' cleared' : '') + (open ? '' : ' locked') + (open && n < 3 ? ' current' : '');
      card.disabled = !open;
      card.innerHTML = `<div class="g-title">${GRADE_NAMES[g]}年級</div>
        <div class="g-subs">${SUBJECT_ORDER.map((s) => `<span class="${isBeaten(g, s) ? 'done' : ''}">${SUBJECTS[s].icon}${SUBJECTS[s].name}${isBeaten(g, s) ? '✔' : ''}</span>`).join('')}</div>
        <div class="g-stars">${!open ? `🔒 先通過${GRADE_NAMES[g - 1]}年級` : n === 3 ? '🏆 已通關！' : `⭐ ${n} / 3　目前年級`}</div>`;
      card.addEventListener('click', () => { if (!isUnlocked(g)) return; sfx('click'); enterHallway(g); });
      grid.appendChild(card);
    }
    setCoinsText();
  }

  function enterHallway(g) {
    grade = g;
    buildHallway(g);
    player.x = 140; player.facing = 1; player.targetX = null; player.pending = null;
    backToHall();
    ambushBreak = 3;
    toast('⚠ 老師會在走廊巡邏，被發現就會衝過來挑戰你！' + (isTouch ? '　◀ ▶ 移動、💬 互動' : '　← → 移動、E 互動'), 5000);
  }

  function backToHall() {
    state = 'hallway';
    keys.left = keys.right = false;
    showScreen(null); hide($('dialog'));
    updateHud();
    ambushBreak = Math.max(ambushBreak, AMBUSH_BREAK);
  }

  // ---------- 互動 ----------
  function interact(e) {
    if (!e) return;
    if (e.kind === 'student') {
      sfx('talk');
      startDialog(e.data, e.data.name, e.data.lines);
    } else if (e.kind === 'teacher') {
      openVs(e.sub);
    } else if (e.kind === 'door') {
      if (beatenCount(grade) === 3) { openClear(); return; }
      const left = SUBJECT_ORDER.filter((s) => !isBeaten(grade, s)).map((s) => `${SUBJECTS[s].name}老師`);
      startDialog(null, '校長室', ['門鎖住了……🔒', `還要打敗：${left.join('、')}，才能升上${grade < 6 ? GRADE_NAMES[grade + 1] + '年級' : '畢業'}喔！`]);
    }
  }

  // 對話
  let dlg = null;
  function startDialog(person, name, lines, onDone) {
    state = 'dialog';
    dlg = { lines: lines.slice(), onDone, full: '', shown: 0, timer: null };
    $('dlgName').textContent = name;
    const pc = $('dlgPortrait');
    if (person) drawPortrait(pc, person, { mood: 'happy', bust: true });
    else {
      const c = pc.getContext('2d'); c.clearRect(0, 0, pc.width, pc.height);
      c.font = '64px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🚪', pc.width / 2, pc.height / 2);
    }
    show($('dialog'));
    hide($('touch'));
    nextLine();
  }
  function nextLine() {
    if (!dlg) return;
    if (dlg.shown < dlg.full.length) { // 打字中 → 直接顯示全部
      dlg.shown = dlg.full.length; $('dlgText').textContent = dlg.full; return;
    }
    if (!dlg.lines.length) {
      const done = dlg.onDone; clearInterval(dlg.timer); dlg = null;
      hide($('dialog'));
      if (done) done(); else backToHall();
      return;
    }
    dlg.full = dlg.lines.shift(); dlg.shown = 0;
    clearInterval(dlg.timer);
    dlg.timer = setInterval(() => {
      if (!dlg) return;
      dlg.shown = Math.min(dlg.full.length, dlg.shown + 1);
      $('dlgText').textContent = dlg.full.slice(0, dlg.shown);
      if (dlg.shown >= dlg.full.length) clearInterval(dlg.timer);
    }, 35);
  }
  $('dialog').addEventListener('click', () => { sfx('click'); nextLine(); });

  // VS 畫面
  let vsSub = null;
  function openVs(sub, ambush = false) {
    state = 'vs'; vsSub = sub;
    const t = TEACHERS[grade][sub], s = SUBJECTS[sub];
    showScreen('vs');
    drawPortrait($('vsPlayer'), PLAYER_LOOKS[save.look], { facing: 1 });
    drawPortrait($('vsTeacher'), t, { facing: -1, subject: sub });
    $('vsTeacherName').textContent = `${s.name} ${t.name}`;
    const badge = $('vsSubject');
    badge.textContent = `${s.icon} ${GRADE_NAMES[grade]}年級 ${s.name}`; badge.style.background = s.color;
    const again = isBeaten(grade, sub) ? '（再挑戰一次也能拿金幣喔！）' : '';
    $('vsIntro').textContent = (ambush ? `⚡ ${t.name}衝過來攔住你了！` : '') + `${t.name}：「${t.intro}」${again}`;
    $('btnVsLater').textContent = ambush ? '🏃 先溜走' : '等一下再來';
    // 重新觸發動畫
    document.querySelectorAll('#vs .vs-side, #vs .vs-text').forEach((el) => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
    sfx('start');
  }

  // ---------- 答題 ----------
  let quiz = null;
  function startQuiz(sub) {
    const pool = shuffle(QUESTIONS[grade][sub]).slice(0, QUESTIONS_PER_TEACHER);
    const qs = pool.map((q) => {
      if (q.type === 'choice') {
        const opts = shuffle(q.options.map((text, i) => ({ text, ok: i === q.answer })));
        return { type: 'choice', q: q.q, opts };
      }
      return { type: 'fill', q: q.q, answer: q.answer };
    });
    quiz = { sub, teacher: TEACHERS[grade][sub], qs, idx: 0, correct: 0, earned: 0, answered: false, results: [] };
    state = 'quiz';
    showScreen('quiz');
    const s = SUBJECTS[sub];
    $('quizName').textContent = `${GRADE_NAMES[grade]}年級 ${s.icon} ${s.name} ${quiz.teacher.name}`;
    drawPortrait($('quizTeacher'), quiz.teacher, { facing: -1, bust: true });
    renderQuestion();
  }

  function renderDots() {
    $('quizDots').innerHTML = quiz.qs.map((_, i) => {
      const r = quiz.results[i];
      return `<span class="${r === true ? 'ok' : r === false ? 'ng' : i === quiz.idx ? 'now' : ''}"></span>`;
    }).join('');
  }

  function renderQuestion() {
    const q = quiz.qs[quiz.idx];
    quiz.answered = false;
    renderDots();
    $('quizEarn').textContent = quiz.earned;
    setCoinsText();
    $('quizNum').textContent = `第 ${quiz.idx + 1} 題 / 共 ${quiz.qs.length} 題${q.type === 'fill' ? '　（填空題：請輸入數字）' : ''}`;
    $('quizQ').textContent = q.q;
    hide($('quizFb'));
    const opts = $('quizOpts');
    opts.innerHTML = '';
    if (q.type === 'choice') {
      show(opts); hide($('quizFill'));
      q.opts.forEach((o, i) => {
        const b = document.createElement('button');
        b.className = 'opt';
        b.innerHTML = `<span class="k">${i + 1}</span><span></span>`;
        b.lastChild.textContent = o.text;
        b.addEventListener('click', () => answerChoice(i));
        opts.appendChild(b);
      });
    } else {
      hide(opts); show($('quizFill'));
      const inp = $('fillInput');
      inp.value = ''; inp.disabled = false; inp.className = '';
      $('fillOk').disabled = false;
      setTimeout(() => inp.focus(), 50);
    }
  }

  function answerChoice(i) {
    if (!quiz || quiz.answered) return;
    const q = quiz.qs[quiz.idx];
    const btns = [...$('quizOpts').children];
    btns.forEach((b, j) => {
      b.disabled = true;
      if (q.opts[j].ok) b.classList.add('right');
      else if (j === i) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    const ok = q.opts[i].ok;
    onAnswered(ok, btns[i], q.opts.find((o) => o.ok).text);
  }

  function answerFill() {
    if (!quiz || quiz.answered) return;
    const q = quiz.qs[quiz.idx];
    const inp = $('fillInput');
    if (normalizeAnswer(inp.value) === '') { inp.classList.remove('wrong'); void inp.offsetWidth; inp.classList.add('wrong'); inp.focus(); return; }
    const ok = answerMatches(inp.value, q.answer);
    inp.disabled = true; $('fillOk').disabled = true;
    inp.className = ok ? 'right' : 'wrong';
    onAnswered(ok, inp, q.answer);
  }

  function onAnswered(ok, el, rightText) {
    quiz.answered = true;
    const gain = ok ? COIN_RIGHT : COIN_WRONG;
    quiz.results[quiz.idx] = ok;
    if (ok) quiz.correct++;
    quiz.earned += gain;
    save.coins += gain; persist();
    sfx(ok ? 'right' : 'wrong');
    flyCoin(el, $('quizCoins'), `${COIN}+${gain}`, () => { setCoinsText(); bump($('quizCoins')); sfx('coin'); });
    $('quizEarn').textContent = quiz.earned;
    renderDots();
    const fb = $('fbText');
    if (ok) fb.innerHTML = `<span class="good">⭕ 答對了！</span>　${COIN} +${COIN_RIGHT}`;
    else {
      fb.innerHTML = `<span class="bad">❌ 答錯了</span>　正確答案：<span class="good"></span>　${COIN} +${COIN_WRONG}（安慰獎）`;
      fb.querySelector('.good').textContent = rightText;
    }
    $('btnNext').textContent = quiz.idx === quiz.qs.length - 1 ? '看結果 ▶' : '下一題 ▶';
    show($('quizFb'));
    setTimeout(() => { if (quiz && quiz.answered) $('btnNext').focus(); }, 30);
  }

  function nextQuestion() {
    if (!quiz || !quiz.answered) return;
    sfx('click');
    quiz.idx++;
    if (quiz.idx >= quiz.qs.length) finishQuiz(); else renderQuestion();
  }

  let promoteNext = false;
  function afterResult() { if (promoteNext) { promoteNext = false; openClear(); } else backToHall(); }

  function finishQuiz() {
    const passed = quiz.correct >= PASS_SCORE;
    const firstWin = passed && !isBeaten(grade, quiz.sub);
    if (passed) markBeaten(grade, quiz.sub);
    state = 'result';
    showScreen('result');
    $('resTitle').textContent = passed ? (firstWin ? '🎉 挑戰成功！' : '🎉 再次獲勝！') : '💪 再接再厲！';
    $('resTitle').style.color = passed ? '#e8590c' : '#5c7cfa';
    $('resStars').innerHTML = quiz.results.map((r) => `<span class="${r ? 'on' : 'off'}">★</span>`).join('');
    $('resScore').textContent = `答對 ${quiz.correct} / ${quiz.qs.length} 題`;
    $('resCoins').innerHTML = `本回合獲得 ${COIN} ${quiz.earned} 金幣（總共 ${save.coins}）`;
    const lines = passed ? TEACHER_LINES.win : TEACHER_LINES.lose;
    $('resLine').textContent = `${quiz.teacher.name}：「${lines[Math.floor(Math.random() * lines.length)]}」`;
    drawPortrait($('resPortrait'), quiz.teacher, { facing: -1, mood: passed ? 'sad' : 'happy', bust: true });
    sfx(passed ? 'win' : 'lose');
    promoteNext = firstWin && beatenCount(grade) === 3;
    $('btnBack').textContent = promoteNext ? (grade < 6 ? '🎉 升級！▶' : '🎓 畢業典禮 ▶') : '回到走廊 ▶';
    if (promoteNext) $('resLine').textContent += grade < 6 ? `　三位老師都被你打敗了，你可以升上${GRADE_NAMES[grade + 1]}年級囉！` : '　三位老師都被你打敗了，你要畢業囉！';
  }

  function flyCoin(fromEl, toEl, text, done) {
    const a = stagePos(fromEl), b = stagePos(toEl);
    const f = document.createElement('div');
    f.className = 'fly'; f.innerHTML = text;
    f.style.left = (a.x - 30) + 'px'; f.style.top = (a.y - 20) + 'px';
    stage.appendChild(f);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      f.style.left = (b.x - 30) + 'px'; f.style.top = (b.y - 14) + 'px'; f.style.opacity = '0.2';
    }));
    setTimeout(() => { f.remove(); if (done) done(); }, 720);
  }
  function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  // ---------- 通關 ----------
  function openClear() {
    state = 'clear';
    showScreen('clear');
    const grad = grade === 6;
    $('clearEmoji').textContent = grad ? '🎓🏆🎓' : '🎉🏆🎉';
    $('clearTitle').textContent = grad ? '恭喜畢業！' : `升級！你現在是${GRADE_NAMES[grade + 1]}年級了！`;
    $('clearText').innerHTML = grad
      ? '校長：「你打敗了一到六年級所有的老師，<br>恭喜你從我們學校畢業，真是了不起的好學生！」'
      : `校長：「你打敗了${GRADE_NAMES[grade]}年級的國語、數學、英文老師，<br>從今天起，你就是${GRADE_NAMES[grade + 1]}年級的學生了！」`;
    $('btnClearNext').textContent = grad ? '複習其他年級 ▶' : `前往${GRADE_NAMES[grade + 1]}年級走廊 ▶`;
    setCoinsText();
    sfx('win');
    const box = $('confetti'); box.innerHTML = '';
    const colors = ['#ff6b6b', '#ffd43b', '#51cf66', '#339af0', '#cc5de8', '#ff922b'];
    for (let i = 0; i < 70; i++) {
      const c = document.createElement('i');
      c.style.left = Math.random() * 100 + '%';
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = (2 + Math.random() * 2.5) + 's';
      c.style.animationDelay = (Math.random() * 1.5) + 's';
      box.appendChild(c);
    }
  }

  // ---------- 輸入 ----------
  document.addEventListener('keydown', (ev) => {
    const k = ev.key;
    const isMove = /^(ArrowLeft|ArrowRight|a|A|d|D)$/.test(k);
    if (ev.repeat && !isMove) { if (k === 'Enter' || k === ' ') ev.preventDefault(); return; }
    const act = k === 'e' || k === 'E' || k === ' ' || k === 'Enter';
    if (state === 'hallway') {
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = true; ev.preventDefault(); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = true; ev.preventDefault(); }
      else if (act) { ev.preventDefault(); if (!ev.repeat) interact(target); }
      else if (k === 'Escape') goGrades();
    } else if (state === 'dialog') {
      if (act || k === 'Escape') { ev.preventDefault(); if (!ev.repeat) nextLine(); }
    } else if (state === 'vs') {
      if (k === 'Enter' || k === ' ') { ev.preventDefault(); startQuiz(vsSub); }
      else if (k === 'Escape') { ev.preventDefault(); backToHall(); }
    } else if (state === 'quiz' && quiz) {
      const q = quiz.qs[quiz.idx];
      if (!quiz.answered && q.type === 'choice' && /^[1-4]$/.test(k)) { ev.preventDefault(); answerChoice(Number(k) - 1); }
      else if (k === 'Enter' || (k === ' ' && quiz.answered)) {
        ev.preventDefault();
        if (ev.repeat) return;
        if (quiz.answered) nextQuestion(); else if (q.type === 'fill') answerFill();
      }
    } else if (state === 'result') {
      if (k === 'Enter' || k === ' ') { ev.preventDefault(); if (!ev.repeat) afterResult(); }
    } else if (state === 'title') {
      if (k === 'Enter') { ev.preventDefault(); $('btnStart').click(); }
    } else if (state === 'grades') {
      if (/^[1-6]$/.test(k) && isUnlocked(Number(k))) enterHallway(Number(k));
      else if (k === 'Escape') goTitle();
    } else if (state === 'clear') {
      if (k === 'Enter') { ev.preventDefault(); clearNext(); }
    }
  });
  document.addEventListener('keyup', (ev) => {
    const k = ev.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
  });
  window.addEventListener('blur', () => { keys.left = keys.right = false; });

  // 點擊畫面：走過去，點到角色就自動對話
  cv.addEventListener('pointerdown', (ev) => {
    if (state !== 'hallway') return;
    const r = cv.getBoundingClientRect();
    const wx = (ev.clientX - r.left) / r.width * W + camX;
    const wy = (ev.clientY - r.top) / r.height * H;
    let hit = null;
    for (const e of entities) {
      const half = e.kind === 'door' ? 80 : 32;
      const top = e.kind === 'door' ? 80 : e.kind === 'teacher' ? FEET_Y - 175 : FEET_Y - 125;
      if (Math.abs(wx - e.x) < half && wy > top && wy < FEET_Y + 10) hit = e;
    }
    if (hit) {
      if (target === hit) { interact(hit); return; }
      player.pending = hit;
      player.targetX = hit.x + (player.x < hit.x ? -45 : 45);
    } else {
      player.pending = null;
      player.targetX = clamp(wx, 50, WORLD_W - 50);
    }
  });

  // 觸控按鈕
  function holdBtn(el, key) {
    const on = (e) => { e.preventDefault(); keys[key] = true; player.targetX = null; player.pending = null; };
    const off = (e) => { e.preventDefault(); keys[key] = false; };
    el.addEventListener('pointerdown', on);
    for (const t of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(t, off);
  }
  holdBtn($('tLeft'), 'left'); holdBtn($('tRight'), 'right');
  $('tAct').addEventListener('pointerdown', (e) => { e.preventDefault(); if (state === 'hallway') interact(target); });

  // 按鈕
  $('btnStart').addEventListener('click', () => { sfx('start'); if (allCleared()) goGrades(); else enterHallway(currentGrade()); });
  // 清除進度：按兩次才會真的清除
  let resetArmed = null;
  $('btnReset').addEventListener('click', () => {
    const b = $('btnReset');
    if (!resetArmed) {
      b.textContent = '⚠ 再按一次，確定清除所有金幣和進度';
      resetArmed = setTimeout(() => { resetArmed = null; b.textContent = '清除進度'; }, 3000);
      return;
    }
    clearTimeout(resetArmed); resetArmed = null;
    const look = save.look, muted = save.muted;
    save = { coins: 0, beaten: {}, look, muted }; persist(); setCoinsText();
    b.textContent = '✔ 已清除';
    setTimeout(() => { b.textContent = '清除進度'; }, 1500);
  });
  document.querySelectorAll('.look').forEach((b) => b.addEventListener('click', () => {
    save.look = b.dataset.look; persist(); sfx('click'); refreshLooks();
  }));
  $('btnGradesBack').addEventListener('click', () => { sfx('click'); goTitle(); });
  $('btnGrades').addEventListener('click', () => { sfx('click'); goGrades(); });
  $('btnMute').addEventListener('click', () => { save.muted = !save.muted; persist(); updateHud(); sfx('click'); });
  $('btnVsStart').addEventListener('click', () => startQuiz(vsSub));
  $('btnVsLater').addEventListener('click', () => { sfx('click'); backToHall(); });
  $('fillOk').addEventListener('click', answerFill);
  $('btnNext').addEventListener('click', nextQuestion);
  $('btnBack').addEventListener('click', () => { sfx('click'); afterResult(); });
  $('btnRetry').addEventListener('click', () => { sfx('click'); openVs(quiz.sub); });
  $('btnClearHall').addEventListener('click', () => { sfx('click'); backToHall(); });
  $('btnClearNext').addEventListener('click', clearNext);
  function clearNext() { sfx('click'); if (grade < 6) enterHallway(grade + 1); else goGrades(); }

  // 開始
  goTitle();
  requestAnimationFrame(loop);

  // 給自動化測試用的觀察介面
  window.__game = {
    get state() { return state; }, get grade() { return grade; }, get coins() { return save.coins; },
    get quiz() { return quiz; }, get player() { return player; }, get target() { return target; },
    entities: () => entities,
    get ambushBreak() { return ambushBreak; },
    get currentGrade() { return currentGrade(); },
  };
})();
