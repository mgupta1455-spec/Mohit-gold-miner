// =====================================================
// Gold Miner - a simple HTML5 Canvas game
// Plain JavaScript, no libraries, no build step.
// =====================================================

// ---------- 1. Setup ----------
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;   // 800 (logical size; CSS scales it)
const H = canvas.height;  // 600
const GROUND_Y = 120;     // where the dirt starts
const PIVOT = { x: W / 2, y: 95 }; // where the rope hangs from

const LEVEL_TIME = 60; // seconds per level

// Overlay elements (start / level complete / game over screens)
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const overlayBtn = document.getElementById("overlay-btn");

// ---------- 2. Item types ----------
// weight = how slowly it is pulled up (higher = slower)
const ITEM_TYPES = {
  goldSmall: { radius: 14, value: 50,  weight: 1.0 },
  goldMed:   { radius: 24, value: 150, weight: 2.0 },
  goldBig:   { radius: 38, value: 500, weight: 4.0 },
  rockSmall: { radius: 20, value: 20,  weight: 2.5 },
  rockBig:   { radius: 32, value: 50,  weight: 5.0 },
  diamond:   { radius: 11, value: 600, weight: 0.8 },
  bag:       { radius: 17, value: 0,   weight: 1.5 }, // value decided when caught
};

// ---------- 3. Game state ----------
let state = "menu"; // "menu" | "playing" | "levelEnd" | "gameOver"
let level = 1;
let score = 0;
let target = 0;
let timeLeft = LEVEL_TIME;
let items = [];
let popups = []; // floating "+$150" texts
let highScore = loadHighScore();

const hook = {
  angle: 0,          // radians, 0 = straight down
  swingDir: 1,       // 1 or -1
  length: 30,        // current rope length
  minLength: 30,
  mode: "swing",     // "swing" | "extend" | "retract"
  caught: null,      // the item on the hook
};

// ---------- 4. Helpers ----------
function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function randInt(min, max) {
  return Math.floor(rand(min, max + 1));
}

function loadHighScore() {
  try {
    return Number(localStorage.getItem("goldMinerHighScore")) || 0;
  } catch (e) {
    return 0;
  }
}

function saveHighScore() {
  if (score > highScore) {
    highScore = score;
    try {
      localStorage.setItem("goldMinerHighScore", String(highScore));
    } catch (e) {
      /* storage blocked - ignore */
    }
  }
}

// Goal for each level (cumulative money)
function targetForLevel(n) {
  let t = 0;
  for (let i = 1; i <= n; i++) t += 400 + i * 250;
  return t; // level 1 = 650, level 2 = 1550, level 3 = 2700 ...
}

// Hook tip position based on angle and length
function hookTip() {
  return {
    x: PIVOT.x + Math.sin(hook.angle) * hook.length,
    y: PIVOT.y + Math.cos(hook.angle) * hook.length,
  };
}

// ---------- 5. Level generation ----------
function createItem(typeName, x, y) {
  const t = ITEM_TYPES[typeName];
  const item = { type: typeName, x, y, radius: t.radius, value: t.value, weight: t.weight };

  // Rocks get a random lumpy shape, generated once
  if (typeName.startsWith("rock")) {
    item.shape = [];
    const points = 9;
    for (let i = 0; i < points; i++) {
      item.shape.push(rand(0.75, 1.1));
    }
  }
  return item;
}

function placeItem(typeName) {
  const r = ITEM_TYPES[typeName].radius;
  // Try a few random spots until one doesn't overlap anything
  for (let tries = 0; tries < 100; tries++) {
    const x = rand(r + 10, W - r - 10);
    const y = rand(GROUND_Y + 80 + r, H - r - 10);
    const overlaps = items.some(
      (o) => Math.hypot(o.x - x, o.y - y) < o.radius + r + 8
    );
    if (!overlaps) {
      items.push(createItem(typeName, x, y));
      return;
    }
  }
}

function buildLevel() {
  items = [];
  // More and better items as levels go up
  const counts = {
    goldBig: 1 + Math.floor(level / 2),
    goldMed: 3 + Math.floor(level / 2),
    goldSmall: 4,
    rockBig: 2 + Math.floor(level / 2),
    rockSmall: 3,
    diamond: level >= 2 ? Math.min(level - 1, 3) : 0,
    bag: 2,
  };
  // Place big things first so they get space
  ["goldBig", "rockBig", "goldMed", "rockSmall", "goldSmall", "diamond", "bag"].forEach((type) => {
    for (let i = 0; i < counts[type]; i++) placeItem(type);
  });
}

// ---------- 6. Game flow ----------
function startLevel() {
  target = targetForLevel(level);
  timeLeft = LEVEL_TIME;
  popups = [];
  hook.angle = 0;
  hook.length = hook.minLength;
  hook.mode = "swing";
  hook.caught = null;
  buildLevel();
  state = "playing";
  overlay.classList.add("hidden");
}

function newGame() {
  level = 1;
  score = 0;
  startLevel();
}

function endLevel() {
  if (score >= target) {
    state = "levelEnd";
    showOverlay(
      `Level ${level} complete!`,
      `You have $${score}. Next goal: $${targetForLevel(level + 1)}.`,
      "Next Level"
    );
  } else {
    state = "gameOver";
    saveHighScore();
    showOverlay(
      "Game Over",
      `You reached $${score} but needed $${target}.<br>Best score: $${highScore}`,
      "Play Again"
    );
  }
}

function showOverlay(title, text, buttonLabel) {
  overlayTitle.textContent = title;
  overlayText.innerHTML = text;
  overlayBtn.textContent = buttonLabel;
  overlay.classList.remove("hidden");
}

overlayBtn.addEventListener("click", () => {
  if (state === "levelEnd") {
    level++;
    startLevel();
  } else {
    newGame();
  }
});

// ---------- 7. Input ----------
function fireHook() {
  if (state === "playing" && hook.mode === "swing") {
    hook.mode = "extend";
  }
}

canvas.addEventListener("pointerdown", fireHook);

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowDown") {
    e.preventDefault(); // stop page scrolling
    if (state === "playing") {
      fireHook();
    } else if (!overlay.classList.contains("hidden")) {
      overlayBtn.click();
    }
  }
});

// ---------- 8. Update (game logic) ----------
const SWING_SPEED = 1.6;     // radians per second
const MAX_ANGLE = 1.25;      // ~72 degrees
const EXTEND_SPEED = 420;    // pixels per second
const RETRACT_SPEED = 520;   // pixels per second (empty hook)

function update(dt) {
  if (state !== "playing") return;

  // Timer
  timeLeft -= dt;
  if (timeLeft <= 0) {
    timeLeft = 0;
    endLevel();
    return;
  }

  if (hook.mode === "swing") {
    hook.angle += SWING_SPEED * hook.swingDir * dt;
    if (hook.angle > MAX_ANGLE) { hook.angle = MAX_ANGLE; hook.swingDir = -1; }
    if (hook.angle < -MAX_ANGLE) { hook.angle = -MAX_ANGLE; hook.swingDir = 1; }
  }

  else if (hook.mode === "extend") {
    hook.length += EXTEND_SPEED * dt;
    const tip = hookTip();

    // Went off screen? Pull back empty.
    if (tip.x < 0 || tip.x > W || tip.y > H) {
      hook.mode = "retract";
    }

    // Hit an item?
    for (const item of items) {
      if (Math.hypot(item.x - tip.x, item.y - tip.y) < item.radius + 6) {
        hook.caught = item;
        hook.mode = "retract";
        break;
      }
    }
  }

  else if (hook.mode === "retract") {
    const speed = hook.caught ? RETRACT_SPEED / hook.caught.weight : RETRACT_SPEED;
    hook.length -= speed * dt;

    // Drag the caught item along with the hook
    if (hook.caught) {
      const tip = hookTip();
      hook.caught.x = tip.x + Math.sin(hook.angle) * hook.caught.radius;
      hook.caught.y = tip.y + Math.cos(hook.angle) * hook.caught.radius;
    }

    // Back at the top
    if (hook.length <= hook.minLength) {
      hook.length = hook.minLength;
      if (hook.caught) collect(hook.caught);
      hook.caught = null;
      hook.mode = "swing";

      // Everything collected? Finish early.
      if (items.length === 0) endLevel();
    }
  }

  // Floating texts drift up and fade
  popups.forEach((p) => { p.y -= 40 * dt; p.life -= dt; });
  popups = popups.filter((p) => p.life > 0);
}

function collect(item) {
  let value = item.value;
  if (item.type === "bag") value = randInt(1, 16) * 50; // $50 - $800 surprise
  score += value;
  items = items.filter((i) => i !== item);
  popups.push({ text: `+$${value}`, x: PIVOT.x + 60, y: PIVOT.y - 10, life: 1.2 });
}

// ---------- 9. Drawing ----------
function drawBackground() {
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, "#7ec8ff");
  sky.addColorStop(1, "#cfeaff");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y);

  // Dirt
  const dirt = ctx.createLinearGradient(0, GROUND_Y, 0, H);
  dirt.addColorStop(0, "#b5793a");
  dirt.addColorStop(1, "#5a3518");
  ctx.fillStyle = dirt;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

  // Grass line
  ctx.fillStyle = "#4caf50";
  ctx.fillRect(0, GROUND_Y - 6, W, 8);
}

function drawMiner() {
  const x = PIVOT.x;
  const y = PIVOT.y;

  // Winch (the wheel the rope comes from)
  ctx.fillStyle = "#6d4c2b";
  ctx.fillRect(x - 30, y - 8, 60, 14);
  ctx.beginPath();
  ctx.arc(x, y - 2, 10, 0, Math.PI * 2);
  ctx.fillStyle = "#444";
  ctx.fill();

  // Body
  ctx.fillStyle = "#2f6fb5";
  ctx.fillRect(x + 22, y - 48, 26, 34);
  // Legs
  ctx.fillStyle = "#3b2a1a";
  ctx.fillRect(x + 24, y - 14, 9, 14);
  ctx.fillRect(x + 37, y - 14, 9, 14);
  // Head
  ctx.beginPath();
  ctx.arc(x + 35, y - 60, 12, 0, Math.PI * 2);
  ctx.fillStyle = "#f2c79a";
  ctx.fill();
  // Hat
  ctx.fillStyle = "#ffcc00";
  ctx.fillRect(x + 20, y - 70, 30, 6);
  ctx.fillRect(x + 25, y - 80, 20, 10);
  // Arm cranking the winch
  ctx.strokeStyle = "#2f6fb5";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 24, y - 40);
  ctx.lineTo(x + 8, y - 6);
  ctx.stroke();
}

function drawHook() {
  const tip = hookTip();

  // Rope
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PIVOT.x, PIVOT.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();

  // Claw (drawn rotated to match the rope angle)
  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(-hook.angle);
  ctx.strokeStyle = "#555";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  const open = hook.caught ? 6 : 12; // claw closes when holding something
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-open, 10); ctx.lineTo(-open + 4, 18);
  ctx.moveTo(0, 0); ctx.lineTo(open, 10);  ctx.lineTo(open - 4, 18);
  ctx.stroke();
  ctx.restore();
}

function drawGold(item) {
  const g = ctx.createRadialGradient(
    item.x - item.radius * 0.3, item.y - item.radius * 0.3, item.radius * 0.1,
    item.x, item.y, item.radius
  );
  g.addColorStop(0, "#fff6a8");
  g.addColorStop(0.5, "#ffd000");
  g.addColorStop(1, "#b8860b");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(item) {
  ctx.fillStyle = "#8a8a8a";
  ctx.strokeStyle = "#5c5c5c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  item.shape.forEach((scale, i) => {
    const a = (i / item.shape.length) * Math.PI * 2;
    const px = item.x + Math.cos(a) * item.radius * scale;
    const py = item.y + Math.sin(a) * item.radius * scale;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawDiamond(item) {
  const r = item.radius;
  ctx.fillStyle = "#7df9ff";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(item.x, item.y - r);
  ctx.lineTo(item.x + r, item.y);
  ctx.lineTo(item.x, item.y + r);
  ctx.lineTo(item.x - r, item.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawBag(item) {
  ctx.fillStyle = "#c79b5b";
  ctx.beginPath();
  ctx.arc(item.x, item.y + 3, item.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(item.x - 6, item.y - item.radius - 4, 12, 8); // tied top
  ctx.fillStyle = "#3b2616";
  ctx.font = "bold 16px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("?", item.x, item.y + 4);
}

function drawItem(item) {
  if (item.type.startsWith("gold")) drawGold(item);
  else if (item.type.startsWith("rock")) drawRock(item);
  else if (item.type === "diamond") drawDiamond(item);
  else if (item.type === "bag") drawBag(item);
}

function drawHUD() {
  ctx.fillStyle = "#1d1410";
  ctx.font = "bold 20px Arial";
  ctx.textBaseline = "top";

  ctx.textAlign = "left";
  ctx.fillText(`Money: $${score}`, 14, 12);
  ctx.fillText(`Goal: $${target}`, 14, 38);

  ctx.textAlign = "right";
  ctx.fillStyle = timeLeft <= 10 ? "#c62828" : "#1d1410";
  ctx.fillText(`Time: ${Math.ceil(timeLeft)}`, W - 14, 12);
  ctx.fillStyle = "#1d1410";
  ctx.fillText(`Level: ${level}`, W - 14, 38);

  // Floating "+$" texts
  ctx.textAlign = "center";
  popups.forEach((p) => {
    ctx.globalAlpha = Math.max(p.life, 0);
    ctx.fillStyle = "#1b7a1b";
    ctx.font = "bold 24px Arial";
    ctx.fillText(p.text, p.x, p.y);
  });
  ctx.globalAlpha = 1;
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawBackground();
  items.forEach(drawItem);
  drawHook();
  drawMiner();
  if (state !== "menu") drawHUD();
}

// ---------- 10. Main loop ----------
let lastTime = performance.now();

function loop(now) {
  // dt = seconds since last frame (capped so a tab switch doesn't break things)
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  update(dt);
  draw();
  requestAnimationFrame(loop);
}

// Show some items behind the start screen
buildLevel();
requestAnimationFrame(loop);
