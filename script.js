// ========== المتغيرات الأساسية ==========
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const btnReset = document.getElementById("btn-reset");
const btnPower = document.getElementById("btn-power");
const diffSlider = document.getElementById("difficulty");
const diffText = document.getElementById("txt-diff");

const barPlating = document.getElementById("bar-plating");
const txtPlating = document.getElementById("txt-plating");
const txtAnode = document.getElementById("txt-anode");
const txtCaught = document.getElementById("txt-caught");
const txtMissed = document.getElementById("txt-missed");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const overlayBtn = document.getElementById("overlay-btn");

const W = canvas.width;
const H = canvas.height;

// منطقة الكأس
const beaker = { x: 110, y: 40, w: 700, h: 440 };

// حالة اللعبة
let ions = [];
let running = false;
let plating = 0;
let anodeAmount = 100;
let caught = 0;
let missed = 0;
let difficulty = +diffSlider.value;
const MAX_MISSED = 45;

// اللاعب (العملة)
const coin = {
  x: beaker.x + beaker.w - 80,
  y: beaker.y + beaker.h / 2,
  r: 36,
  speed: 4
};

// البوس المخيف
const boss = {
  x: beaker.x + beaker.w / 2,
  y: beaker.y + beaker.h / 3,
  r: 55,
  active: false
};

// لوحة المفاتيح
const keys = {};
window.addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;
});
window.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

// ========== دوال رسم كيوت عامة ==========
function drawKawaiiCircle(ctx, x, y, r, options = {}) {
  const bodyColor = options.bodyColor || "#ffd6a3";
  const borderColor = options.borderColor || "#f97316";
  const glowColor = options.glowColor || borderColor;
  const blushColor = options.blushColor || "#fda4af";

  ctx.save();

  // توهج
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 18;

  // نتوءات حولية
  const bumps = 8;
  for (let i = 0; i < bumps; i++) {
    const ang = (i / bumps) * Math.PI * 2;
    const bx = x + Math.cos(ang) * (r + 6);
    const by = y + Math.sin(ang) * (r + 6);
    ctx.fillStyle = borderColor;
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // الجسم
  const grad = ctx.createRadialGradient(
    x - r * 0.3,
    y - r * 0.3,
    r * 0.1,
    x,
    y,
    r
  );
  grad.addColorStop(0, "#fff7ed");
  grad.addColorStop(1, bodyColor);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;

  // لمعة
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.beginPath();
  ctx.ellipse(x - r * 0.2, y - r * 0.35, r * 0.5, r * 0.3, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // عيون
  ctx.fillStyle = "#111827";
  const eyeOffsetX = r * 0.4;
  const eyeOffsetY = r * 0.05;
  const eyeR = r * 0.18;

  [-1, 1].forEach((side) => {
    const ex = x + side * eyeOffsetX;
    const ey = y + eyeOffsetY;
    ctx.beginPath();
    ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(ex - eyeR * 0.3, ey - eyeR * 0.3, eyeR * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111827";
  });

  // فم
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#111827";
  ctx.beginPath();
  ctx.arc(x, y + r * 0.2, r * 0.25, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // خدود
  ctx.fillStyle = blushColor;
  [-1, 1].forEach((side) => {
    const bx = x + side * r * 0.5;
    const by = y + r * 0.25;
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

// ========== رسم البوس المخيف ==========
function drawScaryBoss(x, y, r) {
  ctx.save();

  // توهج بنفسجي مخيف
  ctx.shadowColor = "#7c3aed";
  ctx.shadowBlur = 30;

  // الجسم
  const grad = ctx.createRadialGradient(
    x - r * 0.3,
    y - r * 0.3,
    r * 0.2,
    x,
    y,
    r
  );
  grad.addColorStop(0, "#4c1d95");
  grad.addColorStop(1, "#1e1b4b");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;

  // عيون حمراء
  const eyeOffsetX = r * 0.45;
  const eyeY = y - r * 0.15;
  const eyeR = r * 0.22;

  [ -1, 1 ].forEach(side => {
    const ex = x + side * eyeOffsetX;

    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fecaca";
    ctx.beginPath();
    ctx.arc(ex - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.4, 0, Math.PI * 2);
    ctx.fill();
  });

  // فم بأسنان
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.3, r * 0.6, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();

  const teeth = 8;
  for (let i = 0; i < teeth; i++) {
    const tx = x - r * 0.5 + (i / (teeth - 1)) * r;
    const ty = y + r * 0.25;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + 4, ty + 10);
    ctx.lineTo(tx - 4, ty + 10);
    ctx.closePath();
    ctx.fillStyle = "white";
    ctx.fill();
  }

  // قرون
  ctx.fillStyle = "#111827";
  ctx.beginPath();
  ctx.moveTo(x - r * 0.5, y - r * 0.8);
  ctx.lineTo(x - r * 0.8, y - r * 1.4);
  ctx.lineTo(x - r * 0.3, y - r);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x + r * 0.5, y - r * 0.8);
  ctx.lineTo(x + r * 0.8, y - r * 1.4);
  ctx.lineTo(x + r * 0.3, y - r);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// ========== كلاس الأيون ==========
class CuIon {
  constructor() {
    this.reset();
  }
  reset() {
    this.x = beaker.x + 80;
    this.y = beaker.y + 40 + Math.random() * (beaker.h - 80);
    const base = 0.15;
    this.vx = base + (difficulty * 0.07);
    this.vy = (Math.random() - 0.5) * 0.2;
    this.r = 16;
  }
  update() {
    if (!running) return;
    this.x += this.vx;
    this.y += this.vy;
    if (
      this.y < beaker.y + 40 ||
      this.y > beaker.y + beaker.h - 40
    ) {
      this.vy *= -1;
    }
  }
  draw() {
    drawKawaiiCircle(ctx, this.x, this.y, this.r, {
      bodyColor: "#bfdbfe",
      borderColor: "#60a5fa",
      glowColor: "#38bdf8",
      blushColor: "#93c5fd"
    });

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 10px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("Cu²⁺", this.x, this.y - this.r - 6);
  }
}

// ========== توليد الأيونات ==========
function spawnIons(n = 30) {
  ions = [];
  for (let i = 0; i < n; i++) ions.push(new CuIon());
}

// ========== شريحة النحاس ==========
function drawCopperPlate() {
  const x = beaker.x + 20;
  const y = beaker.y + 80;
  const w = 55;
  const h = beaker.h - 160;
  const r = 14;

  const heightFactor = anodeAmount / 100;
  const realH = h * heightFactor;
  const yTop = y + (h - realH);

  ctx.save();
  ctx.shadowColor = "#f97316";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#f97316";
  ctx.strokeStyle = "#c2410c";
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(x + r, yTop);
  ctx.lineTo(x + w - r, yTop);
  ctx.quadraticCurveTo(x + w, yTop, x + w, yTop + r);
  ctx.lineTo(x + w, yTop + realH - r);
  ctx.quadraticCurveTo(x + w, yTop + realH, x + w - r, yTop + realH);
  ctx.lineTo(x + r, yTop + realH);
  ctx.quadraticCurveTo(x, yTop + realH, x, yTop + realH - r);
  ctx.lineTo(x, yTop + r);
  ctx.quadraticCurveTo(x, yTop, x + r, yTop);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#fde68a";
  ctx.font = "bold 11px system-ui";
  ctx.textAlign = "center";
  ctx.fillText("أنود", x + w / 2, y + h + 18);

  ctx.restore();
}

// ========== HUD ==========
function updateHUD() {
  const p = Math.max(0, Math.min(100, plating));
  barPlating.style.width = p + "%";
  txtPlating.textContent = p.toFixed(0) + "%";
  txtAnode.textContent = anodeAmount.toFixed(0) + "%";
  txtCaught.textContent = caught;
  txtMissed.textContent = missed;
}

// ========== نافذة النتيجة ==========
function showOverlay(type) {
  overlay.classList.remove("hidden");
  if (type === "win") {
    overlayTitle.textContent = "🎉 فوز!";
    overlayText.textContent =
      "أحسنتِ! طُلِيَت العملة بطبقة نحاس كاملة تقريبًا، والأنود فقد جزءًا من كتلته كما في تجربة الطلاء الكهربائي.";
  } else {
    overlayTitle.textContent = "🙈 خسارة";
    overlayText.textContent =
      "ضاعت عليك أيونات نحاس كثيرة قبل إكمال الطلاء. جرّبي تخفيض الصعوبة وتحريك العملة أكثر.";
  }
}
function hideOverlay() {
  overlay.classList.add("hidden");
}

// ========== إعادة ضبط ==========
function resetGame() {
  plating = 0;
  anodeAmount = 100;
  caught = 0;
  missed = 0;
  boss.active = false;
  boss.x = beaker.x + beaker.w / 2;
  boss.y = beaker.y + beaker.h / 3;
  running = false;
  spawnIons();
  updateHUD();
  hideOverlay();
}

btnReset.addEventListener("click", resetGame);
btnPower.addEventListener("click", () => {
  running = !running;
});

diffSlider.addEventListener("input", () => {
  difficulty = +diffSlider.value;
  diffText.textContent = difficulty;
  ions.forEach((ion) => ion.reset());
});

overlayBtn.addEventListener("click", resetGame);

// ========== التحديث ==========
function update() {
  // حركة العملة في 4 اتجاهات
  if (keys["arrowup"] || keys["w"]) coin.y -= coin.speed;
  if (keys["arrowdown"] || keys["s"]) coin.y += coin.speed;
  if (keys["arrowleft"] || keys["a"]) coin.x -= coin.speed;
  if (keys["arrowright"] || keys["d"]) coin.x += coin.speed;

  const margin = 40;
  coin.x = Math.max(beaker.x + margin, Math.min(beaker.x + beaker.w - margin, coin.x));
  coin.y = Math.max(beaker.y + margin, Math.min(beaker.y + beaker.h - margin, coin.y));

  ions.forEach((ion) => {
    ion.update();

    // التقاط أيون
    const d = Math.hypot(ion.x - coin.x, ion.y - coin.y);
    if (running && d < coin.r) {
      plating += 2.2;
      anodeAmount -= 0.4;
      caught++;
      ion.reset();
    }

    // هروب أيون
    if (ion.x > beaker.x + beaker.w + 10) {
      missed++;
      ion.reset();
    }
  });

  // تفعيل البوس عند 70%
  if (!boss.active && plating >= 70) {
    boss.active = true;
  }

  // حركة البوس المخيف
  if (boss.active && running) {
    const dx = coin.x - boss.x;
    const dy = coin.y - boss.y;
    boss.x += dx * 0.01;
    boss.y += dy * 0.01;

    const d = Math.hypot(dx, dy);
    if (d < boss.r + coin.r) {
      plating -= 0.8;
      if (plating < 0) plating = 0;
    }
  }

  updateHUD();

  // فوز / خسارة
  if (plating >= 100 && overlay.classList.contains("hidden")) {
    running = false;
    showOverlay("win");
  }

  if (missed >= MAX_MISSED && overlay.classList.contains("hidden")) {
    running = false;
    showOverlay("lose");
  }
}

// ========== الرسم ==========
function drawScene() {
  ctx.clearRect(0, 0, W, H);

  // الكأس
  ctx.strokeStyle = "#22d3ee66";
  ctx.lineWidth = 3;
  ctx.strokeRect(beaker.x, beaker.y, beaker.w, beaker.h);

  // المحلول
  const g = ctx.createLinearGradient(
    beaker.x,
    beaker.y,
    beaker.x,
    beaker.y + beaker.h
  );
  g.addColorStop(0, "rgba(56,189,248,0.3)");
  g.addColorStop(1, "rgba(37,99,235,0.3)");
  ctx.fillStyle = g;
  ctx.fillRect(beaker.x + 2, beaker.y + 20, beaker.w - 4, beaker.h - 22);

  drawCopperPlate();

  // العملة الكاثود
  drawKawaiiCircle(ctx, coin.x, coin.y, coin.r, {
    bodyColor: "#fed7aa",
    borderColor: "#f97316",
    glowColor: "#fb923c",
    blushColor: "#fdba74"
  });
  ctx.fillStyle = "#111827";
  ctx.font = "bold 12px system-ui";
  ctx.textAlign = "center";
  ctx.fillText("الكاثود", coin.x, coin.y + coin.r + 16);

  // الأيونات
  ions.forEach((ion) => ion.draw());

  // البوس المخيف
  if (boss.active) {
    drawScaryBoss(boss.x, boss.y, boss.r);
    ctx.fillStyle = "#fecaca";
    ctx.font = "bold 13px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("⚠️ BOSS ⚠️", boss.x, boss.y + boss.r + 18);
  }
}

// ========== الحلقة ==========
function loop() {
  update();
  drawScene();
  requestAnimationFrame(loop);
}

resetGame();
loop();
