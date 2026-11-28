// Obstacles, pickups and the spawner for Gobble! Fences, hay bales,
// carving knives, the oven, hanging pots and mud puddles, plus corn,
// golden corn and the feather shield.
import { GROUND_Y, VIEW_W } from './config.js';

const OBSTACLE_DEFS = {
  fence: { w: 34, h: 56 },
  bale: { w: 72, h: 62 },
  knife: { w: 30, h: 48 },
  oven: { w: 96, h: 112 },
  pot: { w: 56, h: 58 },
  puddle: { w: 118, h: 12 },
};

function makeObstacle(kind, x) {
  const def = OBSTACLE_DEFS[kind];
  let y;
  if (kind === 'pot') y = GROUND_Y - 100;
  else if (kind === 'puddle') y = GROUND_Y - 12;
  else y = GROUND_Y - def.h;
  return { type: 'obstacle', kind, x, y, w: def.w, h: def.h, hit: false };
}

function makePickup(kind, x, y) {
  return { type: 'pickup', kind, x, y, w: 26, h: 26, taken: false };
}

function cornArc(x, baseY) {
  return [
    makePickup('corn', x - 46, baseY - 46),
    makePickup('corn', x, baseY - 96),
    makePickup('corn', x + 46, baseY - 46),
  ];
}

// A pattern is a list of items placed at offsets from the spawn point.
function pickPattern(stageIndex, hasFeather) {
  const roll = Math.random();
  const patterns = [];
  patterns.push(() => [makeObstacle('fence', 0), ...cornArc(0, GROUND_Y)]);
  patterns.push(() => [makeObstacle('fence', 0), makeObstacle('fence', 170)]);
  patterns.push(() => [makeObstacle('bale', 0), ...cornArc(0, GROUND_Y)]);
  patterns.push(() => [makeObstacle('knife', 0), makeObstacle('knife', 110)]);
  patterns.push(() => [
    makeObstacle('pot', 0),
    makePickup('corn', -30, GROUND_Y - 26),
    makePickup('corn', 30, GROUND_Y - 26),
  ]);
  patterns.push(() => [
    makeObstacle('puddle', 0),
    makePickup('corn', -40, GROUND_Y - 70),
    makePickup('corn', 40, GROUND_Y - 70),
  ]);
  patterns.push(() => [
    makePickup('corn', -60, GROUND_Y - 30),
    makePickup('corn', -20, GROUND_Y - 30),
    makePickup('corn', 20, GROUND_Y - 30),
    makePickup('corn', 60, GROUND_Y - 30),
  ]);
  if (stageIndex >= 2) {
    patterns.push(() => [makeObstacle('oven', 0), ...cornArc(0, GROUND_Y)]);
    patterns.push(() => [
      makeObstacle('knife', 0),
      makeObstacle('pot', 150),
      makePickup('gold', 75, GROUND_Y - 90),
    ]);
  }
  if (stageIndex >= 1) {
    patterns.push(() => [
      makeObstacle('bale', 0),
      makeObstacle('knife', 140),
      makePickup('gold', 70, GROUND_Y - 110),
    ]);
  }
  if (hasFeather) {
    patterns.push(() => [
      makePickup('feather', 0, GROUND_Y - 80),
      makeObstacle('fence', 130),
    ]);
  }
  const index = Math.floor(roll * patterns.length);
  return patterns[index]();
}

export class ObstacleField {
  constructor() {
    this.items = [];
    this.spawnIn = 480;
    this.sinceFeather = 0;
  }

  reset() {
    this.items = [];
    this.spawnIn = 480;
    this.sinceFeather = 0;
  }

  // Place a fixed set of items, used by the screenshot scenes.
  placeFixed(list) {
    this.items = list.map((entry) => {
      if (entry.kind === 'corn' || entry.kind === 'gold' || entry.kind === 'feather') {
        return makePickup(entry.kind, entry.x, entry.y);
      }
      return makeObstacle(entry.kind, entry.x);
    });
    this.spawnIn = 100000;
  }

  update(dt, speed, distance, stageIndex) {
    for (const item of this.items) {
      item.x -= speed * dt;
    }
    this.items = this.items.filter((item) => item.x + item.w > -80);
    this.sinceFeather += speed * dt;

    this.spawnIn -= speed * dt;
    if (this.spawnIn <= 0) {
      const wantFeather = this.sinceFeather > 5200 && Math.random() < 0.5;
      const pattern = pickPattern(stageIndex, wantFeather);
      if (wantFeather) this.sinceFeather = 0;
      const startX = VIEW_W + 60;
      for (const item of pattern) {
        item.x += startX;
        this.items.push(item);
      }
      const gap = 330 + Math.random() * 300 - Math.min(120, speed * 0.12);
      this.spawnIn = Math.max(260, gap);
    }
  }

  draw(ctx, time) {
    for (const item of this.items) {
      if (item.type === 'obstacle') this.drawObstacle(ctx, item, time);
      else this.drawPickup(ctx, item, time);
    }
  }

  drawObstacle(ctx, item, time) {
    ctx.save();
    if (item.kind === 'fence') {
      ctx.fillStyle = '#8a5a34';
      ctx.fillRect(item.x, item.y, 6, item.h);
      ctx.fillRect(item.x + item.w - 6, item.y, 6, item.h);
      ctx.fillStyle = '#a9743f';
      ctx.fillRect(item.x - 4, item.y + 8, item.w + 8, 9);
      ctx.fillRect(item.x - 4, item.y + 30, item.w + 8, 9);
      ctx.fillStyle = '#6e4520';
      ctx.fillRect(item.x - 4, item.y, item.w + 8, 5);
    } else if (item.kind === 'bale') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.ellipse(item.x + item.w / 2, item.y + item.h / 2, item.w / 2, item.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b98a2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(item.x + item.w / 2, item.y + item.h / 2, item.w / 2 - 8, item.h / 2 - 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(item.x + item.w / 2, item.y + item.h / 2, item.w / 2 - 18, item.h / 2 - 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#8a6d2b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(item.x + 10, item.y + 12);
      ctx.lineTo(item.x + 26, item.y + 50);
      ctx.moveTo(item.x + 60, item.y + 10);
      ctx.lineTo(item.x + 46, item.y + 52);
      ctx.stroke();
    } else if (item.kind === 'knife') {
      // A carving knife stuck blade-up in the dirt.
      ctx.fillStyle = '#6e4520';
      ctx.fillRect(item.x + 8, item.y + item.h - 10, 14, 10);
      ctx.fillStyle = '#c9ced6';
      ctx.beginPath();
      ctx.moveTo(item.x + 6, item.y + item.h - 8);
      ctx.lineTo(item.x + 15, item.y);
      ctx.lineTo(item.x + 24, item.y + item.h - 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      const glint = item.y + 8 + ((time * 30 + item.x) % 24);
      ctx.beginPath();
      ctx.moveTo(item.x + 13, glint);
      ctx.lineTo(item.x + 10, item.y + item.h - 14);
      ctx.stroke();
    } else if (item.kind === 'oven') {
      const flicker = 0.6 + Math.sin(time * 9 + item.x) * 0.25;
      ctx.fillStyle = '#3a3a3f';
      ctx.fillRect(item.x, item.y, item.w, item.h);
      ctx.fillStyle = '#55555c';
      ctx.fillRect(item.x + 6, item.y + 6, item.w - 12, 18);
      // Fire glow in the oven window.
      ctx.fillStyle = `rgba(255, ${Math.floor(120 + flicker * 60)}, 30, ${0.75 + flicker * 0.2})`;
      ctx.fillRect(item.x + 16, item.y + 34, item.w - 32, 44);
      ctx.fillStyle = '#ff8c1a';
      ctx.beginPath();
      ctx.moveTo(item.x + 26, item.y + 74);
      ctx.quadraticCurveTo(item.x + 34, item.y + 44, item.x + 44, item.y + 74);
      ctx.quadraticCurveTo(item.x + 54, item.y + 50, item.x + 66, item.y + 74);
      ctx.closePath();
      ctx.fill();
      // Stovetop and knobs.
      ctx.fillStyle = '#222226';
      ctx.fillRect(item.x, item.y - 6, item.w, 8);
      ctx.fillStyle = '#c0392b';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(item.x + 22 + i * 26, item.y + 92, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Heat shimmer marks.
      ctx.strokeStyle = 'rgba(255, 140, 40, 0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const hx = item.x + 18 + i * 30;
        ctx.beginPath();
        ctx.moveTo(hx, item.y - 12);
        ctx.quadraticCurveTo(hx + 6, item.y - 22, hx, item.y - 32);
        ctx.stroke();
      }
    } else if (item.kind === 'pot') {
      // A pot hanging from a hook: slide underneath it.
      ctx.strokeStyle = '#5d3a24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(item.x + item.w / 2, item.y - 18);
      ctx.lineTo(item.x + item.w / 2, item.y);
      ctx.stroke();
      ctx.fillStyle = '#3a3a3f';
      ctx.beginPath();
      ctx.ellipse(item.x + item.w / 2, item.y + 16, item.w / 2, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(item.x, item.y + 8, item.w, 26);
      ctx.beginPath();
      ctx.ellipse(item.x + item.w / 2, item.y + 34, item.w / 2, 14, 0, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#c9ced6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(item.x + 6, item.y + 18, 8, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
      // Steam.
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const sx = item.x + 16 + i * 24;
        ctx.beginPath();
        ctx.moveTo(sx, item.y - 4);
        ctx.quadraticCurveTo(sx + 5, item.y - 12, sx, item.y - 20);
        ctx.stroke();
      }
    } else if (item.kind === 'puddle') {
      ctx.fillStyle = '#7a5a3a';
      ctx.beginPath();
      ctx.ellipse(item.x + item.w / 2, item.y + 6, item.w / 2, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a6d4a';
      ctx.beginPath();
      ctx.ellipse(item.x + item.w / 2 - 18, item.y + 5, 18, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(item.x + item.w / 2, item.y + 5, item.w / 2 - 12, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPickup(ctx, item, time) {
    if (item.taken) return;
    const bob = Math.sin(time * 4 + item.x * 0.02) * 4;
    ctx.save();
    ctx.translate(item.x + item.w / 2, item.y + item.h / 2 + bob);
    if (item.kind === 'corn') {
      ctx.rotate(0.5);
      ctx.fillStyle = '#f2c531';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe27a';
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          ctx.beginPath();
          ctx.arc(c * 3.4, r * 6, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#5da34a';
      ctx.beginPath();
      ctx.moveTo(-5, 10);
      ctx.lineTo(0, 18);
      ctx.lineTo(5, 10);
      ctx.closePath();
      ctx.fill();
    } else if (item.kind === 'gold') {
      ctx.rotate(0.5);
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff3b0';
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          ctx.beginPath();
          ctx.arc(c * 4, r * 7, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (item.kind === 'feather') {
      ctx.rotate(-0.4 + Math.sin(time * 2) * 0.15);
      ctx.fillStyle = '#f4e3c2';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b5541e';
      ctx.beginPath();
      ctx.ellipse(0, -6, 3.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 14);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
