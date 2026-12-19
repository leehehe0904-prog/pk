// 角色資料與繪圖
const SUBJECTS = {
  chinese: { name: '國語', color: '#e8594f', icon: '📖', room: '國語教室' },
  math:    { name: '數學', color: '#3d8be0', icon: '📐', room: '數學教室' },
  english: { name: '英文', color: '#2fae6a', icon: '🔤', room: 'English Room' },
};
const SUBJECT_ORDER = ['chinese', 'math', 'english'];
const GRADE_NAMES = ['', '一', '二', '三', '四', '五', '六'];

// 老師外觀：gender, hair 顏色, style 髮型, shirt 衣服顏色, glasses, mustache
function T(name, gender, hair, style, shirt, glasses, intro, extra = {}) {
  return Object.assign({ name, gender, hair, style, shirt, glasses, intro, adult: true,
    pants: gender === 'f' ? '#4a4a6a' : '#3b3f4a', skin: '#ffd9b8' }, extra);
}

const TEACHERS = {
  1: {
    chinese: T('林老師', 'f', '#3b2a1a', 'bun', '#f39bb8', false, '小朋友好！林老師要來考考你認不認識國字喔～'),
    math:    T('陳老師', 'm', '#222', 'short', '#7fb3ef', true, '一、二、三！數數看你能答對幾題？'),
    english: T('Amy 老師', 'f', '#a5642c', 'long', '#8fd6a6', false, 'Hello! Are you ready? Let\'s go!'),
  },
  2: {
    chinese: T('黃老師', 'f', '#2b1d14', 'bob', '#ffb36b', false, '注音、部首、量詞，黃老師都要考喔！'),
    math:    T('張老師', 'm', '#1d1d1d', 'spiky', '#4f6fb3', false, '九九乘法背熟了嗎？張老師來囉！'),
    english: T('Ben 老師', 'm', '#c7853a', 'short', '#4fc0b8', false, 'Good morning! 準備好說英文了嗎？'),
  },
  3: {
    chinese: T('吳老師', 'm', '#2a2a2a', 'short', '#b0525e', true, '成語、修辭、標點符號，一個都不能少！'),
    math:    T('劉老師', 'f', '#3a2418', 'pony', '#6cc3f0', false, '除法和分數，劉老師最拿手了！'),
    english: T('Cindy 老師', 'f', '#e0b04a', 'long', '#a6e3c8', false, 'Hi there! I have five questions for you.'),
  },
  4: {
    chinese: T('蔡老師', 'f', '#1e1414', 'long', '#a27ad6', true, '蔡老師的成語故事題，你答得出來嗎？'),
    math:    T('楊老師', 'm', '#555', 'bald', '#8a8f99', true, '大數、角度、面積……楊老師全都要考！'),
    english: T('David 老師', 'm', '#6b4423', 'spiky', '#93a84a', false, "What's up? Let's have some fun!"),
  },
  5: {
    chinese: T('許老師', 'm', '#2b2b2b', 'short', '#8c5a3c', true, '「學而不思則罔」，好好想一想再回答！'),
    math:    T('鄭老師', 'f', '#2a1810', 'bun', '#e05555', true, '小數、分數、體積，鄭老師一題都不放過！'),
    english: T('Emma 老師', 'f', '#d9a15b', 'pony', '#b5dc5a', false, 'Past tense? Present tense? Show me!'),
  },
  6: {
    chinese: T('謝老師', 'f', '#151515', 'bob', '#c23a4b', false, '畢業前的最後考驗，謝老師可不會放水喔！'),
    math:    T('王老師', 'm', '#3a3a3a', 'bald', '#3c4a63', true, '比例、圓周率、速率……王老師等你很久了！', { mustache: true }),
    english: T('Frank 老師', 'm', '#3d2a1a', 'short', '#3f9e72', false, 'Have you ever beaten Frank? Try it!'),
  },
};

const TEACHER_LINES = {
  win: ['哇！你真的好厲害，老師甘拜下風！', '太棒了！你通過老師的考驗了！', '不錯不錯，看來你回家有好好複習！'],
  lose: ['差一點點！複習一下再來挑戰吧！', '別灰心，多練習幾次一定會進步！', '老師等你再來，加油喔！'],
};

// 學生 NPC：每個年級 4 位
function S(name, gender, hair, style, shirt, lines) {
  return { name, gender, hair, style, shirt, lines, adult: false,
    pants: gender === 'f' ? '#2f4f8f' : '#33405e', skin: '#ffdcc0', skirt: gender === 'f' };
}

const STUDENTS = {
  1: [
    S('小美', 'f', '#3a2418', 'pony', '#ffd23f', ['嗨！你也是一年級的嗎？', '前面的林老師是國語老師，她最喜歡考量詞！', '一「條」魚、一「本」書、一「隻」狗，記起來喔！']),
    S('阿明', 'm', '#222', 'spiky', '#ff8a5c', ['我剛剛被陳老師考數學……', '小提示：用手指頭數一數，加法就不怕了！']),
    S('小芸', 'f', '#4a2a1a', 'bob', '#c39bff', ['Amy 老師說英文的時候好好聽喔～', '紅色是 red、藍色是 blue，你記住了嗎？']),
    S('胖虎弟', 'm', '#333', 'short', '#6ed3ff', ['走廊不可以奔跑喔！……不過我也常常跑。', '打敗三位老師，校長室的門就會打開！']),
  ],
  2: [
    S('大雄哥', 'm', '#1b1b1b', 'short', '#ffb000', ['九九乘法我都背到七的乘法了！', '7 × 6 = 42，7 × 7 = 49……']),
    S('小琪', 'f', '#2a1a10', 'long', '#ff9ec7', ['黃老師說，「河」和「海」都跟水有關，所以部首是三點水！']),
    S('阿凱', 'm', '#3a2a1a', 'spiky', '#7be07b', ['Good morning 是早安，Good night 是晚安～', '這個我考試從來沒錯過！']),
    S('小安', 'f', '#222', 'pony', '#82c8ff', ['1 公尺等於 100 公分喔！', '我量過，我的鉛筆盒大約 20 公分！']),
  ],
  3: [
    S('志豪', 'm', '#1e1e1e', 'short', '#ff6f61', ['除法就是把東西平分！', '56 顆糖分給 8 個人，每人 7 顆～']),
    S('欣怡', 'f', '#3b2416', 'bob', '#ffd86b', ['「狐假虎威」的故事好好笑！', '狐狸借老虎的威風嚇跑其他動物呢。']),
    S('家豪', 'm', '#4a3020', 'spiky', '#5bc0eb', ['I am、You are、He is……', 'be 動詞要看主詞來選喔！']),
    S('佳穎', 'f', '#2a1a12', 'long', '#b9a6ff', ['自己的「己」開口在右邊，已經的「已」開一點點！', '吳老師很愛考這題喔～']),
  ],
  4: [
    S('品翰', 'm', '#222', 'spiky', '#ff9f43', ['直角是 90 度，比它大的叫鈍角，比它小的叫銳角！']),
    S('雅婷', 'f', '#3a2010', 'pony', '#ff7eb6', ['「守株待兔」的農夫一直等兔子撞樹，結果田都荒廢了……', '所以要努力，不能只靠運氣！']),
    S('冠宇', 'm', '#2b2b2b', 'short', '#4cd3a5', ['He goes、She goes……主詞是第三人稱單數，動詞要加 s！']),
    S('思妤', 'f', '#1a1a1a', 'bob', '#7aa8ff', ['長方形面積 = 長 × 寬！', '楊老師說單位要寫「平方公分」喔。']),
  ],
  5: [
    S('宥廷', 'm', '#1f1f1f', 'short', '#f75c5c', ['最大公因數、最小公倍數，我老是搞混……', '找「公因數」是用除的，找「公倍數」是用乘的！']),
    S('語彤', 'f', '#3a2418', 'long', '#ffc94a', ['許老師說「破釜沉舟」是項羽的故事喔！', '把鍋子打破、船弄沉，表示一定要贏！']),
    S('柏宇', 'm', '#4a3020', 'spiky', '#55c4ff', ['昨天的事情要用過去式！', 'watch → watched，play → played，go → went！']),
    S('芷晴', 'f', '#222', 'pony', '#c78bff', ['分數加法要先通分喔！', '1/2 + 1/3 = 3/6 + 2/6 = 5/6！']),
  ],
  6: [
    S('承恩', 'm', '#202020', 'short', '#ff8c42', ['圓周長 = 直徑 × 3.14！', '圓面積 = 半徑 × 半徑 × 3.14，不要搞混！']),
    S('子晴', 'f', '#2b1a10', 'bob', '#ff6f91', ['快畢業了，好捨不得大家……', '謝老師說《論語》裡的「說」要念成「悅」喔。']),
    S('睿恩', 'm', '#3a2a1a', 'spiky', '#3ddc97', ['Have you ever been to Japan? 我去過喔！', 'have + 過去分詞，been 是 be 的過去分詞！']),
    S('以晨', 'f', '#1a1a1a', 'long', '#8fa8ff', ['速率 = 距離 ÷ 時間！', '時速 60 公里開 3 小時，就是 180 公里～']),
  ],
};

const PLAYER_LOOKS = {
  boy:  { name: '你', gender: 'm', hair: '#2a1a10', style: 'spiky', shirt: '#ffffff', pants: '#2b4c8c', skin: '#ffdcc0', adult: false, backpack: '#ff7043', player: true },
  girl: { name: '你', gender: 'f', hair: '#2a1a10', style: 'pony', shirt: '#ffffff', pants: '#2b4c8c', skin: '#ffdcc0', adult: false, skirt: true, backpack: '#ec5fa8', player: true },
};

// ---------- 繪圖 ----------
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
  r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

/**
 * 畫一個人物。(x, y) 是腳底中心。
 * p: 角色資料；opt: { scale, t(秒), moving, facing(1/-1), subject(老師拿的道具), blink }
 */
function drawPerson(ctx, p, x, y, opt = {}) {
  const s = opt.scale || 1, t = opt.t || 0, facing = opt.facing || 1;
  const adult = p.adult;
  const legH = adult ? 36 : 24, bodyH = adult ? 44 : 32, bodyW = adult ? 38 : 34, r = adult ? 21 : 22;
  const swing = opt.moving ? Math.sin(t * 13) * 7 : 0;
  const bob = opt.moving ? Math.abs(Math.sin(t * 13)) * 2 : Math.sin(t * 2.2) * 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // 影子
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 0, 24, 6, 0, 0, Math.PI * 2); ctx.fill();

  ctx.scale(facing, 1);
  ctx.translate(0, -bob);

  // 腿
  ctx.lineCap = 'round';
  ctx.strokeStyle = p.skirt ? p.skin : p.pants;
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-7, -legH); ctx.lineTo(-7 + swing, -5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -legH); ctx.lineTo(7 - swing, -5); ctx.stroke();
  // 鞋子
  ctx.fillStyle = adult ? '#3a2a22' : '#f4f4f4';
  ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(-5 + swing, -3, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(9 - swing, -3, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  const bodyTop = -legH - bodyH;

  // 書包（玩家）
  if (p.backpack) {
    ctx.fillStyle = p.backpack;
    rrect(ctx, -bodyW / 2 - 10, bodyTop + 4, 16, bodyH - 6, 5); ctx.fill();
    ctx.strokeStyle = shade(p.backpack, -40); ctx.lineWidth = 2; ctx.stroke();
  }

  // 後面的頭髮（長髮、鮑伯頭）
  const hy = bodyTop - r + 6;
  ctx.fillStyle = p.hair;
  if (p.style === 'long') { rrect(ctx, -r - 3, hy - 6, 2 * r + 6, r + 26, 10); ctx.fill(); }
  if (p.style === 'bob') { rrect(ctx, -r - 3, hy - 6, 2 * r + 6, r + 12, 10); ctx.fill(); }

  // 後手臂
  ctx.strokeStyle = shade(p.shirt, -25); ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-bodyW / 2 + 4, bodyTop + 8); ctx.lineTo(-bodyW / 2 - 2 - swing * 0.6, bodyTop + bodyH - 6); ctx.stroke();

  // 裙子
  if (p.skirt) {
    ctx.fillStyle = p.pants;
    ctx.beginPath();
    ctx.moveTo(-bodyW / 2 + 1, -legH - 6); ctx.lineTo(bodyW / 2 - 1, -legH - 6);
    ctx.lineTo(bodyW / 2 + 5, -legH + 10); ctx.lineTo(-bodyW / 2 - 5, -legH + 10); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = p.pants;
    rrect(ctx, -bodyW / 2 + 2, -legH - 6, bodyW - 4, 12, 4); ctx.fill();
  }

  // 身體
  ctx.fillStyle = p.shirt;
  rrect(ctx, -bodyW / 2, bodyTop, bodyW, bodyH, 10); ctx.fill();
  ctx.strokeStyle = shade(p.shirt, -45); ctx.lineWidth = 2; ctx.stroke();

  if (adult) {
    // 領口＋識別證
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(-8, bodyTop); ctx.lineTo(0, bodyTop + 10); ctx.lineTo(8, bodyTop); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = SUBJECTS[opt.subject] ? SUBJECTS[opt.subject].color : '#c33'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-6, bodyTop + 2); ctx.lineTo(-2, bodyTop + 22); ctx.lineTo(2, bodyTop + 22); ctx.lineTo(6, bodyTop + 2); ctx.stroke();
    ctx.fillStyle = '#fff'; rrect(ctx, -6, bodyTop + 21, 12, 14, 2); ctx.fill();
    ctx.strokeStyle = '#999'; ctx.lineWidth = 1; ctx.stroke();
  } else {
    // 制服領子
    ctx.fillStyle = p.player ? '#2b4c8c' : '#fff';
    ctx.beginPath(); ctx.moveTo(-10, bodyTop); ctx.lineTo(0, bodyTop + 8); ctx.lineTo(10, bodyTop); ctx.lineTo(7, bodyTop + 1); ctx.lineTo(0, bodyTop + 5); ctx.lineTo(-7, bodyTop + 1); ctx.closePath(); ctx.fill();
    if (p.player) { // 名牌
      ctx.fillStyle = '#ffeb3b'; rrect(ctx, 4, bodyTop + 12, 10, 6, 1); ctx.fill();
    }
  }

  // 頭
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(0, hy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = shade(p.skin, -40); ctx.lineWidth = 1.5; ctx.stroke();
  // 耳朵
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(-r + 1, hy + 3, 5, 0, Math.PI * 2); ctx.fill();

  // 頭髮
  ctx.fillStyle = p.hair;
  if (p.style === 'bald') {
    ctx.beginPath(); ctx.ellipse(-r + 3, hy - 2, 6, 9, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r - 3, hy - 2, 6, 9, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(-5, hy - r + 6, 6, 3, -0.3, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-r - 2, hy + 2);
    ctx.arc(0, hy - 1, r + 2, Math.PI, 0);
    ctx.lineTo(r + 2, hy + 2);
    ctx.quadraticCurveTo(r * 0.6, hy - r * 0.55, 2, hy - r * 0.35);
    ctx.quadraticCurveTo(-r * 0.6, hy - r * 0.6, -r - 2, hy + 2);
    ctx.closePath(); ctx.fill();
    if (p.style === 'spiky') {
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 8 - 6, hy - r + 4); ctx.lineTo(i * 8 + 2, hy - r - 9 + Math.abs(i) * 2); ctx.lineTo(i * 8 + 6, hy - r + 4);
        ctx.closePath(); ctx.fill();
      }
    }
    if (p.style === 'bun') { ctx.beginPath(); ctx.arc(-4, hy - r - 6, 10, 0, Math.PI * 2); ctx.fill(); }
    if (p.style === 'pony') {
      ctx.beginPath(); ctx.ellipse(-r - 6, hy + 2, 8, 16, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff5c8a'; ctx.beginPath(); ctx.arc(-r + 1, hy - 6, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 臉
  const blink = ((t + (opt.blinkSeed || 0)) % 3.3) < 0.12;
  ctx.fillStyle = '#2b2b2b';
  const ex1 = -r * 0.28 + 4, ex2 = r * 0.42 + 4, ey = hy + 2;
  if (blink) {
    ctx.fillRect(ex1 - 3, ey, 6, 2); ctx.fillRect(ex2 - 3, ey, 6, 2);
  } else {
    ctx.beginPath(); ctx.ellipse(ex1, ey, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex2, ey, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ex1 + 1, ey - 1.5, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ex2 + 1, ey - 1.5, 1.2, 0, Math.PI * 2); ctx.fill();
  }
  // 腮紅
  ctx.fillStyle = 'rgba(255,120,120,0.35)';
  ctx.beginPath(); ctx.ellipse(ex1 - 3, ey + 8, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ex2 + 3, ey + 8, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  // 嘴巴
  ctx.strokeStyle = '#7a3b2e'; ctx.lineWidth = 2;
  ctx.beginPath();
  if (opt.mood === 'sad') ctx.arc(5, hy + r * 0.62, 4, Math.PI * 1.15, Math.PI * 1.85);
  else if (opt.mood === 'happy') { ctx.fillStyle = '#b5453a'; ctx.arc(5, hy + r * 0.38, 5, 0, Math.PI); ctx.fill(); }
  else ctx.arc(5, hy + r * 0.35, 4, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // 鬍子
  if (p.mustache) {
    ctx.fillStyle = p.hair;
    ctx.beginPath(); ctx.ellipse(1, hy + r * 0.32, 5, 2.5, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9, hy + r * 0.32, 5, 2.5, -0.2, 0, Math.PI * 2); ctx.fill();
  }
  // 眼鏡
  if (p.glasses) {
    ctx.strokeStyle = '#333'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(ex1, ey, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(ex2, ey, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex1 + 6, ey); ctx.lineTo(ex2 - 6, ey); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex1 - 6, ey); ctx.lineTo(-r + 2, ey - 2); ctx.stroke();
  }

  // 前手臂
  const armX = bodyW / 2 - 4, armY = bodyTop + 8;
  const handX = bodyW / 2 + 3 + swing * 0.6, handY = bodyTop + bodyH - 6;
  ctx.strokeStyle = p.shirt; ctx.lineWidth = 8;
  if (opt.subject && adult) {
    // 老師拿道具：手臂往前
    ctx.beginPath(); ctx.moveTo(armX, armY); ctx.lineTo(armX + 12, armY + 16); ctx.stroke();
    drawProp(ctx, opt.subject, armX + 14, armY + 14);
    ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(armX + 12, armY + 17, 4.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(armX, armY); ctx.lineTo(handX, handY); ctx.stroke();
    ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(handX, handY + 2, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawProp(ctx, subject, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (subject === 'math') {
    // 三角尺
    ctx.fillStyle = 'rgba(120,190,255,0.85)'; ctx.strokeStyle = '#2a6db5'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-2, -22); ctx.lineTo(-2, 8); ctx.lineTo(22, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(2, 4); ctx.lineTo(12, 4); ctx.closePath(); ctx.fill();
  } else {
    // 書本
    const c = subject === 'chinese' ? '#d63b30' : '#1f9a58';
    ctx.fillStyle = c; rrect(ctx, -4, -16, 22, 28, 3); ctx.fill();
    ctx.fillStyle = '#fff8e0'; ctx.fillRect(15, -14, 3, 24);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(subject === 'chinese' ? '國語' : 'ABC', 7, 2);
  }
  ctx.restore();
}

// 在小畫布上畫角色大頭像（VS 畫面、答題畫面用）
function drawPortrait(canvas, p, opt = {}) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (opt.bust) {
    // 只畫上半身（頭和肩膀）
    const span = p.adult ? 82 : 66, below = p.adult ? 52 : 38;
    const scale = canvas.height / span;
    drawPerson(ctx, p, canvas.width / 2, canvas.height + below * scale, Object.assign({ scale, t: 0.5 }, opt));
    return;
  }
  const scale = canvas.height / (p.adult ? 150 : 125);
  drawPerson(ctx, p, canvas.width / 2, canvas.height - 6 * scale, Object.assign({ scale, t: 0.5 }, opt));
}
