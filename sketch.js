let upperPoints = [];
let lowerPoints = [];
const numPoints = 6; 
const playerSize = 25;
let level = 1;
const maxLevels = 5;

let state = 'MENU'; 
let lerpVal = 0;
let startPos, targetPos;
let shakeAmount = 0; 
let flashAlpha = 0;
let isShocking = false; 

let explosionParticles = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  generateLevel(level);
}

function draw() {
  if (shakeAmount > 0) {
    translate(random(-shakeAmount, shakeAmount), random(-shakeAmount, shakeAmount));
    shakeAmount *= 0.85; 
  }

  if (isShocking && frameCount % 2 === 0) {
    background(255); 
  } else {
    background(5, 5, 10); 
  }

  if (state === 'MENU') {
    drawMenu();
  } else if (state === 'WIN_ALL') {
    drawWinScreen();
  } else {
    drawCourse();
    if (state === 'GUIDING') autoGuide();
    else if (state === 'WAITING') waitForPlayer();
    else if (state === 'PLAYING') playGame();
    else if (state === 'GAMEOVER') {
      drawExplosion(); 
      drawOverlay(); 
    }
  }

  if (flashAlpha > 0) {
    fill(255, 255, 255, flashAlpha);
    rect(-width, -height, width * 3, height * 3);
    flashAlpha -= 15;
    if (flashAlpha <= 0) isShocking = false;
  }
}

function triggerGameOver() {
  state = 'GAMEOVER';
  shakeAmount = 45;   
  flashAlpha = 255;   
  isShocking = true;  
  explosionParticles = [];
  
  for (let i = 0; i < 100; i++) {
    explosionParticles.push(new ElectricParticle(mouseX, mouseY));
  }
}

class ElectricParticle {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = p5.Vector.random2D().mult(random(10, 35)); 
    this.life = 255;
    this.decay = random(10, 20);
    this.color = random([color(255), color(0, 255, 255), color(200, 0, 255)]);
  }
  update() {
    this.pos.add(this.vel);
    this.vel.mult(0.9);
    this.life -= this.decay;
  }
  draw() {
    strokeWeight(random(1, 5));
    stroke(this.color, this.life);
    line(this.pos.x, this.pos.y, this.pos.x + random(-25, 25), this.pos.y + random(-25, 25));
  }
  isDead() { return this.life <= 0; }
}

function drawMenu() {
  textAlign(CENTER, CENTER);
  
  // 標題
  fill(0, 255, 255);
  textSize(60);
  text("⚡ 絕命電流 ⚡", width / 2, height * 0.25);
  
  // 強光警告（加紅框感）
  fill(255, 50, 50);
  textSize(24);
  text("⚠️ 注意：觸電時含強烈畫面閃爍與震動 ⚠️", width / 2, height * 0.38);
  
  // 遊戲規則
  fill(255);
  textSize(20);
  let desc = "【 嚴酷挑戰規則 】\n\n" +
             "● 成功連續通過 5 個隨機彎道關卡\n" +
             "● 任何一關觸電，進度將立即歸零並重回 STAGE 1\n" +
             "● 自動引導結束後，需移動滑鼠至黃圈接管電流";
  text(desc, width / 2, height * 0.58);
  
  drawButton("啟動高壓挑戰", width / 2, height * 0.8);
}

function drawCourse() {
  let pulse = sin(frameCount * 0.2) * 50 + 205;
  stroke(0, pulse, 255);
  strokeWeight(6);
  noFill();
  
  drawingContext.shadowBlur = 20;
  drawingContext.shadowColor = color(0, 150, 255);
  
  beginShape();
  curveVertex(upperPoints[0].x, upperPoints[0].y);
  for (let p of upperPoints) curveVertex(p.x, p.y);
  curveVertex(upperPoints[numPoints-1].x, upperPoints[numPoints-1].y);
  endShape();

  beginShape();
  curveVertex(lowerPoints[0].x, lowerPoints[0].y);
  for (let p of lowerPoints) curveVertex(p.x, p.y);
  curveVertex(lowerPoints[numPoints-1].x, lowerPoints[numPoints-1].y);
  endShape();
  
  drawingContext.shadowBlur = 0;

  noStroke();
  fill(255, 200);
  textSize(22);
  textAlign(LEFT);
  text(`STAGE: ${level} / ${maxLevels}`, 50, 50);
  textAlign(CENTER);
}

function checkCollision() {
  let r = playerSize / 2;
  for (let i = 0; i < upperPoints.length - 1; i++) {
    let p1 = upperPoints[i], p2 = upperPoints[i+1];
    if (mouseX >= p1.x && mouseX <= p2.x) {
      let t = (mouseX - p1.x) / (p2.x - p1.x);
      let uY = curvePoint(upperPoints[max(0,i-1)].y, upperPoints[i].y, upperPoints[i+1].y, upperPoints[min(numPoints-1,i+2)].y, t);
      let lY = curvePoint(lowerPoints[max(0,i-1)].y, lowerPoints[i].y, lowerPoints[i+1].y, lowerPoints[min(numPoints-1,i+2)].y, t);
      if (mouseY - r <= uY || mouseY + r >= lY) triggerGameOver();
    }
  }
}

function playGame() {
  checkCollision();
  fill(0, 255, 0);
  noStroke();
  ellipse(mouseX, mouseY, playerSize, playerSize);
  
  if (mouseX > upperPoints[numPoints - 1].x) {
    if (level < maxLevels) {
      level++; generateLevel(level);
      startPos = createVector(mouseX, mouseY);
      lerpVal = 0; state = 'GUIDING';
    } else state = 'WIN_ALL';
  }
}

function generateLevel(lvl) {
  upperPoints = []; lowerPoints = [];
  let spacing = (width * 0.82) / (numPoints - 1);
  // 隨關卡增加難度（間距變小，隨機幅度變大）
  let difficultyGap = map(lvl, 1, 5, playerSize * 2.6, playerSize * 1.55);
  let amp = map(lvl, 1, 5, 80, 150);

  for (let i = 0; i < numPoints; i++) {
    let px = width * 0.09 + i * spacing;
    let py = height/2 + random(-amp, amp/1.5);
    let gap = random(difficultyGap, difficultyGap + 8);
    upperPoints.push(createVector(px, py));
    lowerPoints.push(createVector(px, py + gap));
  }
  targetPos = createVector(upperPoints[0].x, (upperPoints[0].y + lowerPoints[0].y) / 2);
}

function drawOverlay() {
  if (explosionParticles.length < 5) {
    fill(0, 240);
    rect(-width, -height, width*3, height*3);
    fill(255, 0, 0);
    textSize(80);
    text("！！！燒毀！！！", width / 2, height / 2 - 20);
    fill(255);
    textSize(22);
    text(`在第 ${level} 關宣告失敗。進度重置。`, width / 2, height / 2 + 60);
    text("點擊畫面重啟系統", width / 2, height / 2 + 110);
  }
}

function drawWinScreen() {
  background(0, 255, 150);
  fill(0);
  textAlign(CENTER, CENTER);
  textSize(70);
  text("⚡ 最終絕緣體 ⚡", width / 2, height / 2);
  textSize(24);
  text("恭喜突破 5 關高壓測試。你已完成挑戰。", width / 2, height / 2 + 90);
}

function autoGuide() {
  lerpVal += 0.022; 
  let currentPos = p5.Vector.lerp(startPos, targetPos, lerpVal);
  fill(0, 255, 0, 200);
  ellipse(currentPos.x, currentPos.y, playerSize, playerSize);
  if (lerpVal >= 1) state = 'WAITING';
}

function waitForPlayer() {
  let blink = floor(frameCount / 6) % 2 === 0;
  fill(blink ? color(255, 255, 0) : color(0));
  stroke(255);
  strokeWeight(2);
  ellipse(targetPos.x, targetPos.y, playerSize, playerSize);
  noStroke();
  fill(255, 100);
  ellipse(mouseX, mouseY, playerSize, playerSize);
  if (dist(mouseX, mouseY, targetPos.x, targetPos.y) < playerSize/2) state = 'PLAYING';
}

function drawButton(txt, x, y) {
  let over = dist(mouseX, mouseY, x, y) < 90;
  fill(over ? color(0, 255, 255) : color(0, 120, 200));
  rectMode(CENTER);
  rect(x, y, 220, 70, 5);
  fill(over ? 0 : 255);
  noStroke();
  textSize(26);
  text(txt, x, y + 2);
  rectMode(CORNER);
}

function drawExplosion() {
  for (let i = explosionParticles.length - 1; i >= 0; i--) {
    explosionParticles[i].update();
    explosionParticles[i].draw();
    if (explosionParticles[i].isDead()) explosionParticles.splice(i, 1);
  }
}

function mousePressed() {
  if (state === 'MENU') {
    // 檢查按鈕範圍
    if (mouseX > width/2 - 110 && mouseX < width/2 + 110 && mouseY > height*0.8 - 35 && mouseY < height*0.8 + 35) {
      level = 1; generateLevel(level);
      startPos = createVector(mouseX, mouseY);
      lerpVal = 0; state = 'GUIDING';
    }
  } else if (state === 'GAMEOVER' || state === 'WIN_ALL') {
    level = 1; state = 'MENU';
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}