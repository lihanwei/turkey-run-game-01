// Scenery for Gobble! A parallax farmyard, cornfield, kitchen interior
// and forest edge, all drawn with canvas shapes in an autumn palette.
import { VIEW_W, VIEW_H, GROUND_Y, ESCAPE_DISTANCE, METERS_PER_PIXEL, hash01 } from './config.js';

function drawSky(ctx, stage, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  gradient.addColorStop(0, stage.skyTop);
  gradient.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  // Sun with slow rays.
  const sunX = VIEW_W - 130;
  const sunY = 74;
  ctx.fillStyle = 'rgba(255, 236, 160, 0.5)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 52 + Math.sin(time * 0.8) * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 36, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, scroll, time) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 5; i++) {
    const speed = 6 + hash01(i) * 8;
    const span = VIEW_W + 320;
    const x = (((hash01(i + 20) * span - scroll * speed * 0.05 - time * 4) % span) + span) % span - 160;
    const y = 36 + hash01(i + 40) * 110;
    const s = 0.7 + hash01(i + 60) * 0.7;
    ctx.beginPath();
    ctx.arc(x, y, 20 * s, 0, Math.PI * 2);
    ctx.arc(x + 22 * s, y + 4, 15 * s, 0, Math.PI * 2);
    ctx.arc(x - 22 * s, y + 5, 14 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx, stage, scroll) {
  ctx.fillStyle = stage.far;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 16) {
    const worldX = x + scroll * 0.15;
    const y = GROUND_Y - 46 - Math.sin(worldX * 0.006) * 26 - Math.sin(worldX * 0.017) * 10;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = stage.hill;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 16) {
    const worldX = x + scroll * 0.3;
    const y = GROUND_Y - 18 - Math.sin(worldX * 0.009 + 2) * 16;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawBarn(ctx, x, groundY) {
  ctx.fillStyle = '#a63a2a';
  ctx.fillRect(x, groundY - 118, 130, 118);
  ctx.fillStyle = '#7e2a1e';
  ctx.beginPath();
  ctx.moveTo(x - 10, groundY - 118);
  ctx.lineTo(x + 65, groundY - 168);
  ctx.lineTo(x + 140, groundY - 118);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4e3c2';
  ctx.fillRect(x + 48, groundY - 62, 34, 62);
  ctx.strokeStyle = '#7e2a1e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 48, groundY - 62);
  ctx.lineTo(x + 82, groundY);
  ctx.moveTo(x + 82, groundY - 62);
  ctx.lineTo(x + 48, groundY);
  ctx.stroke();
  ctx.fillStyle = '#f4e3c2';
  ctx.fillRect(x + 16, groundY - 100, 22, 22);
  ctx.fillRect(x + 92, groundY - 100, 22, 22);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BARN', x + 65, groundY - 126);
}

function drawFenceRow(ctx, scroll, groundY) {
  ctx.fillStyle = '#8a5a34';
  const spacing = 86;
  const offset = -(scroll * 0.6 % spacing);
  for (let x = offset; x < VIEW_W + spacing; x += spacing) {
    ctx.fillRect(x, groundY - 44, 7, 44);
    ctx.fillRect(x + 42, groundY - 44, 7, 44);
  }
  ctx.fillStyle = '#a9743f';
  ctx.fillRect(0, groundY - 38, VIEW_W, 7);
  ctx.fillRect(0, groundY - 20, VIEW_W, 7);
}

function drawCornRow(ctx, scroll, groundY, time) {
  const spacing = 74;
  const offset = -(scroll * 0.6 % spacing);
  for (let x = offset - spacing; x < VIEW_W + spacing; x += spacing) {
    const sway = Math.sin(time * 1.6 + x * 0.05) * 4;
    const h = 96 + hash01(Math.round(x)) * 40;
    ctx.strokeStyle = '#4d7a2e';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, groundY);
    ctx.quadraticCurveTo(x + sway, groundY - h * 0.6, x + sway * 1.6, groundY - h);
    ctx.stroke();
    ctx.fillStyle = '#f2c531';
    ctx.beginPath();
    ctx.ellipse(x + sway, groundY - h * 0.55, 8, 15, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5da34a';
    ctx.beginPath();
    ctx.ellipse(x - 12, groundY - h * 0.5, 14, 5, -0.6, 0, Math.PI * 2);
    ctx.ellipse(x + 12, groundY - h * 0.45, 14, 5, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKitchenWall(ctx, scroll, time) {
  // Warm wall, a window onto the farm, a shelf of jars and hanging pans.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let x = 0; x < VIEW_W; x += 120) {
    ctx.fillRect(x, 0, 3, GROUND_Y);
  }
  const windowX = 120 - (scroll * 0.12 % 700);
  ctx.fillStyle = '#f4e3c2';
  ctx.fillRect(windowX, 70, 170, 130);
  ctx.fillStyle = '#9fd0e8';
  ctx.fillRect(windowX + 10, 80, 150, 110);
  ctx.fillStyle = '#8fbf6a';
  ctx.beginPath();
  ctx.moveTo(windowX + 10, 190);
  ctx.quadraticCurveTo(windowX + 80, 130, windowX + 160, 190);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(windowX + 130, 108, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(windowX + 85, 80);
  ctx.lineTo(windowX + 85, 190);
  ctx.moveTo(windowX + 10, 135);
  ctx.lineTo(windowX + 160, 135);
  ctx.stroke();
  // Shelf with jars.
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(VIEW_W - 330, 120, 260, 10);
  const jarColors = ['#c96a3b', '#7a9a4a', '#d9a441', '#a65a7a'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = jarColors[i];
    ctx.fillRect(VIEW_W - 310 + i * 62, 82, 34, 38);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(VIEW_W - 306 + i * 62, 88, 8, 26);
  }
  // Hanging pans.
  ctx.strokeStyle = '#3a3a3f';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const px = 420 + i * 90;
    ctx.beginPath();
    ctx.moveTo(px, 30);
    ctx.lineTo(px, 58);
    ctx.stroke();
    ctx.fillStyle = '#4a4a50';
    ctx.beginPath();
    ctx.arc(px, 78, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c2c30';
    ctx.beginPath();
    ctx.arc(px, 78, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  // Counter along the bottom.
  ctx.fillStyle = '#5d3a24';
  ctx.fillRect(0, GROUND_Y - 66, VIEW_W, 66);
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(0, GROUND_Y - 66, VIEW_W, 10);
}

function drawForest(ctx, scroll, groundY, time) {
  const spacing = 110;
  const offset = -(scroll * 0.5 % spacing);
  for (let x = offset - spacing; x < VIEW_W + spacing; x += spacing) {
    const h = 130 + hash01(Math.round(x / spacing)) * 70;
    const sway = Math.sin(time + x * 0.03) * 2;
    ctx.fillStyle = '#1d4d33';
    ctx.fillRect(x + 14, groundY - h * 0.4, 10, h * 0.4);
    ctx.beginPath();
    ctx.moveTo(x - 26 + sway, groundY - h * 0.45);
    ctx.lineTo(x + 19 + sway, groundY - h);
    ctx.lineTo(x + 64 + sway, groundY - h * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 18 + sway, groundY - h * 0.62);
    ctx.lineTo(x + 19 + sway, groundY - h * 1.08);
    ctx.lineTo(x + 56 + sway, groundY - h * 0.62);
    ctx.closePath();
    ctx.fill();
  }
  // Fireflies near the forest edge.
  ctx.fillStyle = 'rgba(255, 240, 140, 0.9)';
  for (let i = 0; i < 8; i++) {
    const fx = (hash01(i + 100) * VIEW_W + Math.sin(time * 0.7 + i) * 24 + VIEW_W) % VIEW_W;
    const fy = 200 + hash01(i + 200) * 180 + Math.cos(time * 0.9 + i) * 12;
    ctx.beginPath();
    ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround(ctx, stage, scroll) {
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = stage.groundDark;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
  // Pebbles and tufts, placed by world position so they scroll steadily.
  const spacing = 52;
  const startIndex = Math.floor(scroll / spacing) - 1;
  for (let i = startIndex; i < startIndex + VIEW_W / spacing + 2; i++) {
    const x = i * spacing - scroll;
    const r = hash01(i);
    if (r < 0.4) {
      ctx.fillStyle = stage.groundDark;
      ctx.beginPath();
      ctx.ellipse(x, GROUND_Y + 22 + hash01(i + 7) * 52, 5 + r * 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (r < 0.7) {
      ctx.strokeStyle = stage.far;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 14 + hash01(i + 11) * 60);
      ctx.lineTo(x - 4, GROUND_Y + 4 + hash01(i + 11) * 60);
      ctx.moveTo(x + 3, GROUND_Y + 14 + hash01(i + 11) * 60);
      ctx.lineTo(x + 7, GROUND_Y + 5 + hash01(i + 11) * 60);
      ctx.stroke();
    }
  }
}

// The gate is drawn by drawScenery below; this helper keeps the math in one place.
export function gateScreenX(distance, playerX) {
  return playerX + (ESCAPE_DISTANCE - distance) * METERS_PER_PIXEL;
}

export function drawScenery(ctx, stage, stageIndex, scroll, distance, time, playerX) {
  drawSky(ctx, stage, time);
  drawClouds(ctx, scroll, time);
  drawHills(ctx, stage, scroll);

  if (stageIndex === 0) {
    const barnX = 640 - (scroll * 0.4 % 1400);
    drawBarn(ctx, barnX, GROUND_Y);
    drawFenceRow(ctx, scroll, GROUND_Y);
  } else if (stageIndex === 1) {
    drawCornRow(ctx, scroll, GROUND_Y, time);
  } else if (stageIndex === 2) {
    drawKitchenWall(ctx, scroll, time);
  } else {
    drawForest(ctx, scroll, GROUND_Y, time);
  }

  drawGround(ctx, stage, scroll);

  // The wooden arch at the forest edge: run through it to escape.
  const gateX = gateScreenX(distance, playerX);
  if (gateX > -160 && gateX < VIEW_W + 160) {
    ctx.fillStyle = '#6e4520';
    ctx.fillRect(gateX - 70, GROUND_Y - 190, 16, 190);
    ctx.fillRect(gateX + 54, GROUND_Y - 190, 16, 190);
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(gateX - 78, GROUND_Y - 196, 156, 16);
    ctx.fillStyle = '#2f6b4a';
    ctx.beginPath();
    ctx.arc(gateX - 70, GROUND_Y - 196, 26, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gateX + 70, GROUND_Y - 196, 26, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOREST', gateX, GROUND_Y - 204);
  }
}
