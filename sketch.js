let bg = {};
let sprite = {};
let guinnessImg;
let cheeseImg;
let ballImg;


let planeImg;
let skyImg;
let usaImg;

const files = {
  IE: "Irish.png",
  CH: "Swiss.png",
  ES: "Spain.png",
  MAIN: "character.png",
  CH_PLAYER: "swisscharacter.png",
  ES_PLAYER: "spainman.png",
  GUINNESS: "guinness.png",
  CHEESE: "cheese.png",
  BALL: "soccerball.png",
  PLANE: "plane.png",
  SKY: "sky.png",
  USA: "USA.png"
};

function preload() {
  bg.ie = loadImage(files.IE);
  bg.ch = loadImage(files.CH);
  bg.es = loadImage(files.ES);

  sprite.main = loadImage(files.MAIN);
  sprite.ch = loadImage(files.CH_PLAYER, () => {}, () => { sprite.ch = null; });
  sprite.es = loadImage(files.ES_PLAYER, () => {}, () => { sprite.es = null; });

  guinnessImg = loadImage(files.GUINNESS);
  cheeseImg   = loadImage(files.CHEESE);
  ballImg     = loadImage(files.BALL);

  planeImg = loadImage(files.PLANE);
  skyImg   = loadImage(files.SKY);
  usaImg   = loadImage(files.USA);
}

const W = 1152, H = 768;
const WORLD = { gravity: 0.75, groundY: 0 };

const player = {
  x: 120, y: 0,
  w: 90, h: 135,
  vx: 0, vy: 0,
  speed: 4.2,
  onGround: false,
  dir: 1
};

const scenes = ["IE", "CH", "ES"];
let sceneIndex = 0;

// gameMode controls big scenes
// "usaStart" -> "plane" (toIreland) -> "levels" -> "plane" (toUSA) -> "usaEnd"
let gameMode = "usaStart";
let planeDirection = "toIreland";   // "toIreland" or "toUSA"

// state & fade are only for level transitions
let state = "play";
let fade = 0;
let fadeFromTag = null;
let nextSceneIndex = 0;

const portal = { x: W - 200, w: 160, y: 0, h: 220 };

/* ---------- Guinness (Ireland) ---------- */
const MAX_GUINNESS = 5;
let guinnessList = [];
let guinnessCollected = 0;

/* ---------- Cheese (Switzerland) ---------- */
const MAX_CHEESE = 5;
let cheeseList = [];
let cheeseCollected = 0;


const MAX_BALLS = 5;
let ballList = [];
let ballsCollected = 0;


let planeX = -300;
let planeY = H * 0.35;

function setup() {
  createCanvas(W, H);

  // Pre-set Ireland ground and player (used once levels begin)
  WORLD.groundY = groundForScene("IE");
  player.y = WORLD.groundY - player.h;

  initLevel("IE");
}

/* ---------- Utility ---------- */

function currentSceneTag() {
  return scenes[sceneIndex];
}

/* ---------- Level Init ---------- */

function initLevel(tag) {
  guinnessList = [];
  cheeseList = [];
  ballList = [];
  guinnessCollected = 0;
  cheeseCollected = 0;
  ballsCollected = 0;

  if (tag === "IE") initGuinness();
  if (tag === "CH") initCheese();
  if (tag === "ES") initBalls();
}

/* ---------- Main Draw Loop ---------- */

function draw() {
  if (gameMode === "usaStart") {
    drawUSAStartScene();
    return;
  }
  if (gameMode === "plane") {
    drawPlaneScene();
    return;
  }
  if (gameMode === "usaEnd") {
    drawUSSceneEnd();
    return;
  }

  // ------- LEVELS (Ireland, Switzerland, Spain) -------
  const tag = currentSceneTag();

  WORLD.groundY = groundForScene(tag);
  portal.y = WORLD.groundY - 220;

  drawBackground();
  drawGround();
  handleGame();
  drawPortal();

  if (tag === "IE")      drawGuinness();
  else if (tag === "CH") drawCheese();
  else if (tag === "ES") drawBalls();

  drawPlayer();
  drawHUD();
  drawFade();
}

/* ---------- Scene Ground Height ---------- */

function groundForScene(scene) {
  if (scene === "IE" || scene === "ES") return height - 190;
  if (scene === "CH") return height - 160;
  return height - 120;
}

/* ---------- Level Game Logic ---------- */

function handleGame() {
  const tag = currentSceneTag();

  if (state === "play") {
    updatePlayer();

    if (tag === "IE") {
      updateGuinness();
      checkGuinnessCollection();
    } else if (tag === "CH") {
      checkCheeseCollection();
    } else if (tag === "ES") {
      updateBalls();
      checkBallCollection();
    }

    if (isInPortal(player) && canUsePortal(tag) && (keyIsDown(69) || keyIsDown(13))) {
      startFadeOut();
    }

  } else if (state === "fadingOut") {
    fade += 10;
    if (fade >= 255) {
      fade = 255;

      if (fadeFromTag === "ES") {
        // After Spain: fly back home
        startPlaneScene("toUSA");
      } else {
        sceneIndex = nextScene();
        const newTag = currentSceneTag();

        WORLD.groundY = groundForScene(newTag);
        player.x = 120;
        player.y = WORLD.groundY - player.h;

        initLevel(newTag);
        startFadeIn();
      }
    }

  } else if (state === "fadingIn") {
    fade -= 10;
    if (fade <= 0) {
      fade = 0;
      state = "play";
    }
  }
}

/* ---------- Level / Portal Helpers ---------- */

function nextScene() {
  return (sceneIndex + 1) % scenes.length;
}

function startFadeOut() {
  fadeFromTag = currentSceneTag();
  nextSceneIndex = nextScene();
  state = "fadingOut";
}

function startFadeIn() {
  state = "fadingIn";
}

function canUsePortal(tag) {
  if (tag === "IE") return guinnessCollected >= MAX_GUINNESS;
  if (tag === "CH") return cheeseCollected >= MAX_CHEESE;
  if (tag === "ES") return ballsCollected   >= MAX_BALLS;
  return true;
}

/* ---------- PLANE SCENE (transition) ---------- */

function startPlaneScene(direction) {
  gameMode = "plane";
  planeDirection = direction; // "toIreland" or "toUSA"
  planeX = -300;
  planeY = H * 0.35;
  state = "play";
  fade = 0;
}

function drawPlaneScene() {
  // background sky
  if (skyImg) image(skyImg, 0, 0, width, height);
  else background(135, 206, 250);

  // move plane
  planeX += 4;
  planeY = H * 0.35 + sin(frameCount * 0.05) * 20;

  if (planeX > width + 250) {
    if (planeDirection === "toIreland") {
      startLevelsFromIreland();
    } else {
      startUSSceneEnd();
    }
  }

  // draw plane
  push();
  imageMode(CENTER);
  if (planeImg) image(planeImg, planeX, planeY, 260, 150);
  else {
    fill(255);
    rect(planeX, planeY, 200, 80, 20);
  }
  pop();

  // label
  fill(255);
  stroke(0, 120);
  strokeWeight(4);
  textAlign(CENTER, TOP);
  textSize(24);
  const msg = planeDirection === "toIreland" ? "Flying to Europe..." : "Flying back home...";
  text(msg, width / 2, 30);
}

/* ---------- Start Levels After Flight ---------- */

function startLevelsFromIreland() {
  gameMode = "levels";
  sceneIndex = 0; // Ireland
  state = "play";
  fade = 0;

  WORLD.groundY = groundForScene("IE");
  player.x = 120;
  player.y = WORLD.groundY - player.h;

  initLevel("IE");
}

/* ---------- USA SCENES ---------- */

function drawUSAStartScene() {
  if (usaImg) image(usaImg, 0, 0, width, height);
  else background(100, 180, 220);

  fill(255);
  stroke(0, 150);
  strokeWeight(6);
  textAlign(CENTER, CENTER);

  textSize(40);
  text("Home: USA Airport", width / 2, height / 2 - 40);

  textSize(26);
  text("Press E to start your trip to Europe.", width / 2, height / 2 + 10);
}

function startUSSceneEnd() {
  gameMode = "usaEnd";
}

function drawUSSceneEnd() {
  if (usaImg) image(usaImg, 0, 0, width, height);
  else background(100, 180, 220);

  fill(255);
  stroke(0, 150);
  strokeWeight(6);
  textAlign(CENTER, CENTER);

  textSize(40);
  text("Welcome back to the USA!", width / 2, height / 2 - 40);

  textSize(26);
  text("Trip complete. Press R to relive the abroad experience.", width / 2, height / 2 + 20);
}

/* ---------- Restart Whole Game ---------- */

function resetGame() {
  gameMode = "usaStart";
  sceneIndex = 0;
  state = "play";
  fade = 0;

  WORLD.groundY = groundForScene("IE");
  player.x = 120;
  player.y = WORLD.groundY - player.h;

  initLevel("IE");
}

/* ---------- Guinness Logic ---------- */

function initGuinness() {
  guinnessList = [];
  guinnessCollected = 0;

  const gW = 40;
  const gH = 80;

  for (let i = 0; i < MAX_GUINNESS; i++) {
    const x = random(120, W - 240);
    const y = random(-500, -100);

    guinnessList.push({
      x,
      y,
      w: gW,
      h: gH,
      vx: random(-1, 1),
      vy: 0,
      collected: false
    });
  }
}

function updateGuinness() {
  const groundY_IE = groundForScene("IE");

  for (let g of guinnessList) {
    if (g.collected) continue;

    g.vy += WORLD.gravity;
    g.x  += g.vx;
    g.y  += g.vy;

    if (g.y + g.h >= groundY_IE) {
      g.y = groundY_IE - g.h;
      g.vy *= -0.55;
      if (abs(g.vy) < 1) g.vy = 0;
      g.vx += random(-0.6, 0.6);
    }

    if (g.x <= 0) {
      g.x = 0;
      g.vx *= -0.7;
    }
    if (g.x + g.w >= width) {
      g.x = width - g.w;
      g.vx *= -0.7;
    }

    g.vx *= 0.98;
  }
}

function checkGuinnessCollection() {
  for (let g of guinnessList) {
    if (g.collected) continue;

    const overlap =
      player.x < g.x + g.w &&
      player.x + player.w > g.x &&
      player.y < g.y + g.h &&
      player.y + player.h > g.y;

    if (overlap) {
      g.collected = true;
      guinnessCollected++;
    }
  }
}

function drawGuinness() {
  for (let g of guinnessList) {
    if (g.collected) continue;

    push();
    imageMode(CENTER);
    if (guinnessImg) {
      image(guinnessImg, g.x + g.w / 2, g.y + g.h / 2, g.w, g.h);
    } else {
      noStroke();
      fill(0);
      rect(g.x, g.y, g.w, g.h, 8);
    }
    pop();
  }
}

/* ---------- Cheese Logic ---------- */

function initCheese() {
  cheeseList = [];
  cheeseCollected = 0;

  const groundY_CH = groundForScene("CH");
  const cW = 55;
  const cH = 55;

  const leftMargin = 150;
  const rightMargin = W - 300;
  const spacing = (rightMargin - leftMargin) / (MAX_CHEESE - 1);

  for (let i = 0; i < MAX_CHEESE; i++) {
    const x = leftMargin + i * spacing;
    const y = groundY_CH - cH;

    cheeseList.push({
      x,
      y,
      w: cW,
      h: cH,
      collected: false
    });
  }
}

function checkCheeseCollection() {
  for (let c of cheeseList) {
    if (c.collected) continue;

    const overlap =
      player.x < c.x + c.w &&
      player.x + player.w > c.x &&
      player.y < c.y + c.h &&
      player.y + player.h > c.y;

    if (overlap) {
      c.collected = true;
      cheeseCollected++;
    }
  }
}

function drawCheese() {
  for (let c of cheeseList) {
    if (c.collected) continue;

    push();
    imageMode(CENTER);
    if (cheeseImg) {
      image(cheeseImg, c.x + c.w / 2, c.y + c.h / 2, c.w, c.h);
    } else {
      fill(255, 255, 0);
      rect(c.x, c.y, c.w, c.h, 10);
    }
    pop();
  }
}

/* ---------- Soccer Ball Logic ---------- */

function initBalls() {
  ballList = [];
  ballsCollected = 0;

  const bW = 60;
  const bH = 60;

  for (let i = 0; i < MAX_BALLS; i++) {
    const x = random(80, W - 200);
    const y = random(-600, -150);

    ballList.push({
      x,
      y,
      w: bW,
      h: bH,
      vx: random(-3, 3),
      vy: 0,
      collected: false
    });
  }
}

function updateBalls() {
  const groundY_ES = groundForScene("ES");

  for (let b of ballList) {
    if (b.collected) continue;

    b.vy += WORLD.gravity;
    b.x  += b.vx;
    b.y  += b.vy;

    if (b.y + b.h >= groundY_ES) {
      b.y = groundY_ES - b.h;
      b.vy *= -0.9;
      b.vx += random(-3, 3);
    }

    if (b.x <= 0) {
      b.x = 0;
      b.vx *= -0.85;
    }
    if (b.x + b.w >= width) {
      b.x = width - b.w;
      b.vx *= -0.85;
    }

    if (b.y < -300 && b.vy < 0) {
      b.vy *= -0.7;
    }

    b.vx *= 0.99;
  }
}

function checkBallCollection() {
  for (let b of ballList) {
    if (b.collected) continue;

    const overlap =
      player.x < b.x + b.w &&
      player.x + player.w > b.x &&
      player.y < b.y + b.h &&
      player.y + player.h > b.y;

    if (overlap) {
      b.collected = true;
      ballsCollected++;
    }
  }
}

function drawBalls() {
  for (let b of ballList) {
    if (b.collected) continue;

    push();
    imageMode(CENTER);
    if (ballImg) {
      image(ballImg, b.x + b.w / 2, b.y + b.h / 2, b.w, b.h);
    } else {
      fill(255);
      ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w, b.h);
    }
    pop();
  }
}

/* ---------- Visuals ---------- */

function drawBackground() {
  const img = currentBG();
  if (img) image(img, 0, 0, width, height);
  else background(150, 200, 255);
}

function currentBG() {
  const tag = currentSceneTag();
  return tag === "IE" ? bg.ie : tag === "CH" ? bg.ch : bg.es;
}

function currentSprite() {
  const tag = currentSceneTag();
  if (tag === "ES" && sprite.es) return sprite.es;
  if (tag === "CH" && sprite.ch) return sprite.ch;
  return sprite.main;
}

function drawGround() {
  noStroke();
  fill(35, 60, 70);
  rect(0, WORLD.groundY, width, height - WORLD.groundY);
}

function drawPortal() {
  const t = millis() * 0.005;
  const glow = 80 + 40 * sin(t);

  noFill();
  stroke(255, 255, 255, 180);
  strokeWeight(3);
  rect(portal.x, portal.y, portal.w, portal.h, 12);

  noStroke();
  fill(255, 255, 255, glow);
  rect(portal.x, portal.y, portal.w, portal.h, 12);

  if (isInPortal(player)) {
    const tag = currentSceneTag();

    fill(0, 180);
    rect(portal.x - 20, portal.y - 80, portal.w + 40, 80, 8);

    fill(255);
    textAlign(CENTER, CENTER);
    textSize(18);

    if (canUsePortal(tag)) {
      text("Press E to enter", portal.x + portal.w / 2, portal.y - 57);
    } else if (tag === "IE") {
      text("Collect 5 Guinness to travel", portal.x + portal.w / 2, portal.y - 57);
      text(`(${guinnessCollected} / ${MAX_GUINNESS})`, portal.x + portal.w / 2, portal.y - 32);
    } else if (tag === "CH") {
      text("Collect 5 Cheese to travel", portal.x + portal.w / 2, portal.y - 57);
      text(`(${cheeseCollected} / ${MAX_CHEESE})`, portal.x + portal.w / 2, portal.y - 32);
    } else if (tag === "ES") {
      text("Collect 5 Soccer Balls to travel", portal.x + portal.w / 2, portal.y - 57);
      text(`(${ballsCollected} / ${MAX_BALLS})`, portal.x + portal.w / 2, portal.y - 32);
    }
  }
}

function drawPlayer() {
  push();
  translate(player.x + player.w / 2, player.y + player.h / 2);
  scale(player.dir, 1);
  imageMode(CENTER);

  const spr = currentSprite();
  if (spr) image(spr, 0, 0, player.w, player.h);
  else {
    rectMode(CENTER);
    fill(255);
    rect(0, 0, player.w, player.h);
  }
  pop();
}

function drawHUD() {
  const names = { IE: "Ireland", CH: "Switzerland", ES: "Spain" };
  const tag = currentSceneTag();

  textFont("Helvetica");
  textSize(18);
  stroke(0, 120);
  strokeWeight(4);
  fill(255);
  textAlign(LEFT, TOP);

  text(`Country: ${names[tag]}`, 16, 14);
  text(`Move: ←/→   Jump: Space   Enter Country: E`, 16, 40);

  if (tag === "IE") {
    text(`Guinness: ${guinnessCollected} / ${MAX_GUINNESS}`, 16, 66);
  } else if (tag === "CH") {
    text(`Cheese: ${cheeseCollected} / ${MAX_CHEESE}`, 16, 66);
  } else if (tag === "ES") {
    text(`Soccer Balls: ${ballsCollected} / ${MAX_BALLS}`, 16, 66);
  }
}

function drawFade() {
  if (state === "fadingOut" || state === "fadingIn") {
    noStroke();
    fill(0, fade);
    rect(0, 0, width, height);
  }
}

/* ---------- Player Physics ---------- */

function updatePlayer() {
  const left  = keyIsDown(LEFT_ARROW) || keyIsDown(65);  // A
  const right = keyIsDown(RIGHT_ARROW) || keyIsDown(68); // D

  player.vx = (right - left) * player.speed;

  if (player.vx) player.dir = player.vx > 0 ? 1 : -1;

  player.vy += WORLD.gravity;
  player.x  += player.vx;
  player.y  += player.vy;

  if (player.y + player.h >= WORLD.groundY) {
    player.y = WORLD.groundY - player.h;
    player.vy = 0;
    player.onGround = true;
  } else {
    player.onGround = false;
  }

  player.x = constrain(player.x, 0, width - player.w);
}

function keyPressed() {
  // Jumping inside levels
  if (gameMode === "levels" &&
      (keyCode === UP_ARROW || key === " " || key === "w" || key === "W")) {
    if (player.onGround && state === "play") {
      player.vy = -13.5;
      player.onGround = false;
    }
  }

  if (gameMode === "usaStart" && (key === "e" || key === "E" || key === " ")) {
    startPlaneScene("toIreland");
  }


  if ((gameMode === "usaEnd" || gameMode === "plane") &&
      (key === "r" || key === "R")) {
    resetGame();
  }
}

/* ---------- Portal Collision ---------- */

function isInPortal(p) {
  return (
    p.x + p.w > portal.x &&
    p.x < portal.x + portal.w &&
    p.y + p.h > portal.y &&
    p.y < portal.y + portal.h + p.h
  );
}
