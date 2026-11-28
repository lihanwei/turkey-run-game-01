// Gobble! The Great Turkey Escape: game loop, states, HUD, screens and
// the screenshot scenes. Static files only, no network, no cookies.
import {
  VIEW_W,
  VIEW_H,
  GROUND_Y,
  BASE_SPEED,
  MAX_SPEED,
  ESCAPE_DISTANCE,
  PLAYER_X,
  stageFor,
  stageIndexFor,
  clamp,
  formatNumber,
} from './config.js';
import { SoundEngine } from './audio.js';
import { Input, hitButton } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { ObstacleField, boxesOverlap } from './obstacles.js';
import { drawScenery } from './scenery.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const START_BUTTON = { x: 380, y: 424, w: 200, h: 52 };
const RESTART_BUTTON = { x: 380, y: 420, w: 200, h: 52 };
const MUTE_BUTTON = { x: 912, y: 12, w: 36, h: 36 };
const PAUSE_BUTTON = { x: 868, y: 12, w: 36, h: 36 };

function drawHeart(c, x, y, size, filled) {
  c.save();
  c.translate(x, y);
  c.scale(size / 16, size / 16);
  c.beginPath();
  c.moveTo(0, 5);
  c.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  c.bezierCurveTo(6, -12, 11, -4, 0, 5);
  c.closePath();
  c.fillStyle = filled ? '#e23b2e' : 'rgba(255,255,255,0.25)';
  c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.4)';
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
}

class Game {
  constructor() {
    this.sound = new SoundEngine();
    this.input = new Input(canvas);
    this.input.onFirstGesture = () => this.sound.ensure();
    this.turkey = new Turkey(PLAYER_X);
    this.farmer = new Farmer();
    this.field = new ObstacleField();
    this.state = 'title';
    this.stateTimer = 0;
    this.score = 0;
    this.distance = 0;
    this.hearts = 3;
    this.speed = BASE_SPEED;
    this.scroll = 0;
    this.time = 0;
    this.best = this.loadBest();
    this.popups = [];
    this.inPuddle = false;
    this.nextMilestone = 250;
    this.frozen = false;
    this.last = performance.now();
    window.__gobble = this;
  }

  loadBest() {
    try {
      const value = window.localStorage.getItem('gobble-best');
      return value ? parseInt(value, 10) || 0 : 0;
    } catch (error) {
      return 0;
    }
  }

  saveBest() {
    if (this.score <= this.best) return;
    this.best = Math.floor(this.score);
    try {
      window.localStorage.setItem('gobble-best', String(this.best));
    } catch (error) {
      // Storage may be unavailable; the best score simply does not persist.
    }
  }

  reset() {
    this.score = 0;
    this.distance = 0;
    this.hearts = 3;
    this.speed = BASE_SPEED;
    this.scroll = 0;
    this.popups = [];
    this.inPuddle = false;
    this.nextMilestone = 250;
    this.turkey.reset(PLAYER_X);
    this.farmer.reset();
    this.field.reset();
  }

  startRun() {
    this.reset();
    this.state = 'playing';
    this.stateTimer = 0;
    this.sound.ensure();
    this.sound.gobble();
    this.sound.startMusic();
  }

  endRun(escaped) {
    this.state = escaped ? 'escaped' : 'caught';
    this.stateTimer = 0;
    if (escaped) this.score += 500;
    this.saveBest();
    this.sound.stopMusic();
    if (escaped) this.sound.escaped();
    else this.sound.caught();
  }

  addPopup(x, y, text, color) {
    this.popups.push({ x, y, text, color: color || '#ffffff', life: 1.1 });
  }

  update(dt) {
    this.stateTimer += dt;
    if (this.state === 'title') {
      this.time += dt;
      this.scroll += 26 * dt;
      const clicks = this.input.consumeClicks();
      if (
        this.input.wasPressed('Space', 'Enter', 'ArrowUp', 'KeyW') ||
        clicks.some((click) => hitButton(click, START_BUTTON))
      ) {
        this.sound.click();
        this.startRun();
      }
      this.handleChromeButtons(clicks);
    } else if (this.state === 'playing') {
      this.updatePlaying(dt);
    } else if (this.state === 'paused') {
      if (this.input.wasPressed('KeyP', 'Escape')) {
        this.state = 'playing';
        this.sound.click();
      }
      const clicks = this.input.consumeClicks();
      this.handleChromeButtons(clicks);
    } else if (this.state === 'caught' || this.state === 'escaped') {
      this.time += dt;
      const clicks = this.input.consumeClicks();
      const ready = this.stateTimer > 0.6;
      if (
        ready &&
        (this.input.wasPressed('KeyR', 'Space', 'Enter') ||
          clicks.some((click) => hitButton(click, RESTART_BUTTON)))
      ) {
        this.sound.click();
        this.startRun();
      }
      this.handleChromeButtons(clicks);
    }
    this.input.endFrame();
  }

  handleChromeButtons(clicks) {
    for (const click of clicks) {
      if (hitButton(click, MUTE_BUTTON)) {
        this.sound.ensure();
        this.sound.setMuted(!this.sound.muted);
        if (!this.sound.muted && this.state === 'playing') this.sound.startMusic();
        this.sound.click();
      }
      if (hitButton(click, PAUSE_BUTTON) && this.state === 'playing') {
        this.state = 'paused';
        this.sound.click();
      }
    }
  }

  updatePlaying(dt) {
    this.time += dt;
    const stageIndex = stageIndexFor(this.distance);
    const targetSpeed = Math.min(MAX_SPEED, BASE_SPEED + this.distance * 0.085);
    this.speed = targetSpeed * (this.inPuddle ? 0.55 : 1);
    this.distance += (this.speed * dt) / 50;
    this.score += this.speed * dt * 0.06;
    this.scroll += this.speed * dt;

    this.turkey.update(dt, this.input, this.sound, this.speed);
    this.farmer.update(dt, this.speed);
    this.field.update(dt, this.speed, this.distance, stageIndex);

    // Milestone bonus every 250 m: the farmer falls a little behind.
    if (this.distance >= this.nextMilestone) {
      this.score += 100;
      this.farmer.fallBack(0.12);
      this.addPopup(PLAYER_X + 30, GROUND_Y - 130, 'MILESTONE +100', '#ffd94d');
      this.sound.gobble();
      this.nextMilestone += 250;
    }

    // Puddle check: standing in mud slows the turkey down.
    this.inPuddle = false;
    const turkeyBox = this.turkey.box();
    for (const item of this.field.items) {
      if (item.type === 'obstacle' && item.kind === 'puddle' && this.turkey.onGround) {
        if (boxesOverlap(turkeyBox, item)) this.inPuddle = true;
      }
    }

    this.handleCollisions(turkeyBox);

    for (const popup of this.popups) {
      popup.y -= 34 * dt;
      popup.life -= dt;
    }
    this.popups = this.popups.filter((popup) => popup.life > 0);

    if (this.input.wasPressed('KeyP', 'Escape')) {
      this.state = 'paused';
      this.sound.click();
    }
    if (this.input.wasPressed('KeyM')) {
      this.sound.ensure();
      this.sound.setMuted(!this.sound.muted);
      if (!this.sound.muted) this.sound.startMusic();
    }
    const clicks = this.input.consumeClicks();
    this.handleChromeButtons(clicks);

    if (this.distance >= ESCAPE_DISTANCE) {
      this.endRun(true);
    }
  }

  handleCollisions(turkeyBox) {
    for (const item of this.field.items) {
      if (item.type === 'pickup') {
        if (!item.taken && boxesOverlap(turkeyBox, item)) {
          item.taken = true;
          if (item.kind === 'corn') {
            this.score += 10;
            this.addPopup(item.x, item.y - 10, '+10', '#ffe27a');
            this.sound.pickup();
          } else if (item.kind === 'gold') {
            this.score += 50;
            this.addPopup(item.x, item.y - 10, '+50', '#ffd94d');
            this.sound.golden();
          } else if (item.kind === 'feather') {
            this.turkey.shield = true;
            this.addPopup(item.x, item.y - 10, 'FEATHER SHIELD!', '#9fd8ff');
            this.sound.feather();
          }
        }
        continue;
      }
      if (item.kind === 'puddle' || item.hit) continue;
      if (!boxesOverlap(turkeyBox, item)) continue;
      if (this.turkey.invulnerable > 0) continue;
      item.hit = true;
      if (this.turkey.shield) {
        this.turkey.shield = false;
        this.turkey.invulnerable = 1.2;
        this.addPopup(this.turkey.x + 20, GROUND_Y - 120, 'SHIELD SAVED YOU!', '#9fd8ff');
        this.sound.feather();
        this.field.items = this.field.items.filter((entry) => entry !== item);
        continue;
      }
      this.hearts -= 1;
      this.turkey.invulnerable = 1.3;
      this.farmer.lunge(0.34);
      this.sound.hit();
      this.sound.farmerYell();
      this.field.items = this.field.items.filter((entry) => entry !== item);
      if (this.hearts <= 0) {
        this.turkey.down = true;
        this.endRun(false);
        return;
      }
    }
  }

  draw() {
    const stage = stageFor(this.distance);
    const stageIndex = stageIndexFor(this.distance);
    drawScenery(ctx, stage, stageIndex, this.scroll, this.distance, this.time, PLAYER_X);
    this.field.draw(ctx, this.time);
    const caught = this.state === 'caught';
    this.farmer.draw(ctx, this.time, PLAYER_X, caught);
    this.turkey.draw(ctx, this.time);

    for (const popup of this.popups) {
      ctx.save();
      ctx.globalAlpha = clamp(popup.life, 0, 1);
      ctx.font = 'bold 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = popup.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 3;
      ctx.strokeText(popup.text, popup.x, popup.y);
      ctx.fillText(popup.text, popup.x, popup.y);
      ctx.restore();
    }

    if (this.state === 'title') this.drawTitle();
    else if (this.state === 'paused') this.drawPaused();
    else if (this.state === 'caught') this.drawEndScreen(false);
    else if (this.state === 'escaped') this.drawEndScreen(true);
    else this.drawHUD();
  }

  drawHUD() {
    const stage = stageFor(this.distance);
    ctx.save();
    // Top strip.
    ctx.fillStyle = 'rgba(30, 18, 8, 0.42)';
    ctx.fillRect(0, 0, VIEW_W, 58);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(`SCORE ${formatNumber(this.score)}`, 16, 26);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText(
      `${formatNumber(this.distance)} m  •  ${stage.name}  •  ESCAPE AT ${ESCAPE_DISTANCE} m`,
      16,
      48,
    );
    // Hearts.
    for (let i = 0; i < 3; i++) {
      drawHeart(ctx, 700 + i * 30, 26, 22, i < this.hearts);
    }
    if (this.turkey.shield) {
      ctx.fillStyle = '#9fd8ff';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText('SHIELD', 856, 30);
    }
    // Escape progress bar.
    const barX = 640;
    const barW = 210;
    const progress = clamp(this.distance / ESCAPE_DISTANCE, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(barX, 40, barW, 9);
    ctx.fillStyle = '#7ddc6a';
    ctx.fillRect(barX, 40, barW * progress, 9);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('FARM', barX - 8, 49);
    ctx.textAlign = 'left';
    ctx.fillText('FOREST', barX + barW + 8, 49);
    // Farmer closeness meter, bottom left.
    const meterX = 16;
    const meterY = VIEW_H - 30;
    const meterW = 150;
    ctx.fillStyle = 'rgba(30, 18, 8, 0.5)';
    ctx.fillRect(meterX - 6, meterY - 18, meterW + 62, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText('FARMER', meterX, meterY);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(meterX + 62, meterY - 12, meterW - 62, 10);
    const danger = this.farmer.closeness > 0.66 && Math.floor(this.time * 6) % 2 === 0;
    ctx.fillStyle = danger ? '#ff5a3c' : '#e23b2e';
    ctx.fillRect(meterX + 62, meterY - 12, (meterW - 62) * this.farmer.closeness, 10);
    // Chrome buttons.
    this.drawChromeButton(MUTE_BUTTON, this.sound.muted ? '✕' : '♪');
    this.drawChromeButton(PAUSE_BUTTON, '❚❚');
    ctx.restore();
  }

  drawChromeButton(rect, label) {
    ctx.fillStyle = 'rgba(30, 18, 8, 0.55)';
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 6);
  }

  drawTitle() {
    ctx.save();
    ctx.fillStyle = 'rgba(40, 20, 5, 0.35)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 76px Georgia, serif';
    ctx.strokeStyle = '#7a2d12';
    ctx.lineWidth = 8;
    ctx.strokeText('GOBBLE!', VIEW_W / 2, 118);
    ctx.fillText('GOBBLE!', VIEW_W / 2, 118);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('THE GREAT TURKEY ESCAPE', VIEW_W / 2, 156);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillText('Thanksgiving is coming. Run, Tom, run!', VIEW_W / 2, 188);

    // Danger row: what to dodge.
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText('DODGE THE KNIVES  •  JUMP THE FENCES  •  OUTRUN THE FARMER', VIEW_W / 2, 226);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SPACE / ↑  jump  (twice = double jump)      ↓  slide under pots', VIEW_W / 2, 262);
    ctx.fillText('Eat corn for points  •  Grab a feather for a shield  •  P pause  •  M mute', VIEW_W / 2, 288);
    ctx.fillText('Reach the forest at 1500 m to escape. Three stumbles and the farmer gets you.', VIEW_W / 2, 314);

    // Start button.
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.roundRect(START_BUTTON.x, START_BUTTON.y, START_BUTTON.w, START_BUTTON.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('START THE ESCAPE', VIEW_W / 2, START_BUTTON.y + 34);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText('or press SPACE', VIEW_W / 2, START_BUTTON.y + 74);
    if (this.best > 0) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText(`BEST SCORE: ${formatNumber(this.best)}`, VIEW_W / 2, 352);
    }
    this.drawChromeButton(MUTE_BUTTON, this.sound.muted ? '✕' : '♪');
    ctx.restore();
  }

  drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 10, 5, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('PAUSED', VIEW_W / 2, 250);
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Press P to keep running', VIEW_W / 2, 290);
    ctx.restore();
  }

  drawEndScreen(escaped) {
    ctx.save();
    ctx.fillStyle = escaped ? 'rgba(20, 50, 25, 0.62)' : 'rgba(40, 12, 5, 0.68)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    if (escaped) {
      ctx.fillStyle = '#a8e88a';
      ctx.font = 'bold 64px Georgia, serif';
      ctx.strokeStyle = '#1d4d33';
      ctx.lineWidth = 7;
      ctx.strokeText('ESCAPED!', VIEW_W / 2, 150);
      ctx.fillText('ESCAPED!', VIEW_W / 2, 150);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 19px Georgia, serif';
      ctx.fillText('You made it to the forest. Thanksgiving will have to wait.', VIEW_W / 2, 190);
    } else {
      ctx.fillStyle = '#ff9a7a';
      ctx.font = 'bold 64px Georgia, serif';
      ctx.strokeStyle = '#4a1408';
      ctx.lineWidth = 7;
      ctx.strokeText('CAUGHT!', VIEW_W / 2, 150);
      ctx.fillText('CAUGHT!', VIEW_W / 2, 150);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 19px Georgia, serif';
      ctx.fillText('Old Jed got you... dinner is served. Better luck next run!', VIEW_W / 2, 190);
    }
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(`SCORE  ${formatNumber(this.score)}`, VIEW_W / 2, 250);
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`Distance  ${formatNumber(this.distance)} m   •   Best  ${formatNumber(this.best)}`, VIEW_W / 2, 286);
    ctx.fillText(escaped ? 'Escape bonus +500 included' : 'The farmer was faster this time', VIEW_W / 2, 318);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.roundRect(RESTART_BUTTON.x, RESTART_BUTTON.y, RESTART_BUTTON.w, RESTART_BUTTON.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('RUN AGAIN', VIEW_W / 2, RESTART_BUTTON.y + 34);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText('or press R', VIEW_W / 2, RESTART_BUTTON.y + 74);
    ctx.restore();
  }

  // Fixed scenes for real screenshots of the game.
  applyShot(name) {
    this.frozen = true;
    this.time = 1.35;
    if (name === 'title') {
      this.state = 'title';
      this.distance = 0;
      this.score = 0;
      this.hearts = 3;
      this.scroll = 200;
    } else if (name === 'play') {
      this.state = 'playing';
      this.distance = 320;
      this.score = 1180;
      this.hearts = 3;
      this.speed = 380;
      this.scroll = 320 * 50;
      this.turkey.feetY = GROUND_Y - 70;
      this.turkey.vy = -150;
      this.turkey.onGround = false;
      this.turkey.jumps = 1;
      this.farmer.closeness = 0.4;
      this.field.placeFixed([
        { kind: 'fence', x: 620 },
        { kind: 'corn', x: 574, y: GROUND_Y - 46 },
        { kind: 'corn', x: 620, y: GROUND_Y - 96 },
        { kind: 'corn', x: 666, y: GROUND_Y - 46 },
        { kind: 'knife', x: 830 },
        { kind: 'bale', x: 980 },
      ]);
    } else if (name === 'kitchen') {
      this.state = 'playing';
      this.distance = 985;
      this.score = 2740;
      this.hearts = 2;
      this.speed = 470;
      this.scroll = 985 * 50;
      this.farmer.closeness = 0.62;
      this.field.placeFixed([
        { kind: 'oven', x: 640 },
        { kind: 'gold', x: 700, y: GROUND_Y - 110 },
        { kind: 'knife', x: 800 },
        { kind: 'pot', x: 920 },
        { kind: 'corn', x: 890, y: GROUND_Y - 26 },
        { kind: 'corn', x: 950, y: GROUND_Y - 26 },
      ]);
    } else if (name === 'caught') {
      this.state = 'caught';
      this.distance = 642;
      this.score = 1865;
      this.hearts = 0;
      this.turkey.down = true;
      this.farmer.closeness = 1;
      this.scroll = 642 * 50;
    } else if (name === 'escaped') {
      this.state = 'escaped';
      this.distance = ESCAPE_DISTANCE;
      this.score = 4310;
      this.hearts = 2;
      this.scroll = ESCAPE_DISTANCE * 50;
      this.field.placeFixed([]);
    }
  }

  loop(now) {
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    if (!this.frozen) this.update(dt);
    this.draw();
    window.requestAnimationFrame((time) => this.loop(time));
  }
}

const game = new Game();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) game.applyShot(shot);
window.requestAnimationFrame((time) => game.loop(time));
