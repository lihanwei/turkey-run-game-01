// The player: Tom the turkey. Hand-drawn with canvas shapes, with a
// run cycle, a jump pose, a slide pose and a caught pose.
import { GROUND_Y, GRAVITY, JUMP_VELOCITY, DOUBLE_JUMP_VELOCITY, clamp } from './config.js';

export class Turkey {
  constructor(x) {
    this.x = x;
    this.feetY = GROUND_Y;
    this.vy = 0;
    this.jumps = 0;
    this.onGround = true;
    this.sliding = false;
    this.slideTimer = 0;
    this.runPhase = 0;
    this.invulnerable = 0;
    this.shield = false;
    this.down = false;
    this.wasAirborne = false;
  }

  reset(x) {
    this.x = x;
    this.feetY = GROUND_Y;
    this.vy = 0;
    this.jumps = 0;
    this.onGround = true;
    this.sliding = false;
    this.slideTimer = 0;
    this.invulnerable = 0;
    this.shield = false;
    this.down = false;
    this.wasAirborne = false;
  }

  // Collision box in world coordinates. Sliding makes the bird low and long.
  box() {
    if (this.sliding) {
      return { x: this.x + 2, y: this.feetY - 36, w: 62, h: 36 };
    }
    return { x: this.x + 10, y: this.feetY - 62, w: 44, h: 62 };
  }

  update(dt, input, sound, speed) {
    if (this.down) return;
    if (this.invulnerable > 0) this.invulnerable -= dt;

    const wantJump = input.wasPressed('Space', 'ArrowUp', 'KeyW');
    const wantSlide = input.isDown('ArrowDown') || input.isDown('KeyS');

    if (wantJump) {
      if (this.onGround) {
        this.vy = JUMP_VELOCITY;
        this.jumps = 1;
        this.onGround = false;
        this.sliding = false;
        sound.jump();
      } else if (this.jumps < 2) {
        this.vy = DOUBLE_JUMP_VELOCITY;
        this.jumps = 2;
        this.sliding = false;
        sound.doubleJump();
      }
    }

    if (this.onGround && wantSlide) {
      if (!this.sliding) {
        this.slideTimer = 0;
        sound.slide();
      }
      this.sliding = true;
      this.slideTimer += dt;
    } else if (this.sliding) {
      this.sliding = false;
      this.slideTimer = 0;
    }

    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      this.feetY += this.vy * dt;
      if (this.feetY >= GROUND_Y) {
        this.feetY = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.jumps = 0;
        if (this.wasAirborne) sound.land();
      }
    }
    this.wasAirborne = !this.onGround;
    this.runPhase += dt * (6 + speed / 60);
  }

  draw(ctx, time) {
    ctx.save();
    ctx.translate(this.x, this.feetY);

    // Soft shadow on the ground.
    const heightAbove = clamp((GROUND_Y - this.feetY) / 220, 0, 1);
    ctx.fillStyle = 'rgba(60, 30, 10, 0.28)';
    ctx.beginPath();
    ctx.ellipse(28, 4, 34 * (1 - heightAbove * 0.4), 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.down) {
      this.drawCaught(ctx);
      ctx.restore();
      return;
    }

    const blink = this.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;

    const bob = this.onGround && !this.sliding ? Math.sin(this.runPhase * 2) * 2 : 0;
    ctx.translate(0, bob);

    if (this.sliding) {
      this.drawSliding(ctx, time);
    } else if (!this.onGround) {
      this.drawFlying(ctx, time);
    } else {
      this.drawRunning(ctx, time);
    }

    if (this.shield) {
      ctx.strokeStyle = 'rgba(120, 200, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(28, -32, 46 + Math.sin(time * 5) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawTailFan(ctx, spread) {
    const colors = ['#b5541e', '#d97b2b', '#8a3d16', '#e8a33d', '#7a3410'];
    for (let i = 0; i < 5; i++) {
      const angle = (-70 + i * 35) * (Math.PI / 180);
      const len = 34 + (i === 2 ? 8 : 0);
      const tx = Math.cos(angle) * len;
      const ty = -14 + Math.sin(angle) * len * spread;
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(6, -16);
      ctx.quadraticCurveTo(6 + tx * 0.5, -16 + ty * 0.4, tx, ty);
      ctx.stroke();
      ctx.fillStyle = '#f4e3c2';
      ctx.beginPath();
      ctx.arc(tx, ty, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBody(ctx) {
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(28, -30, 24, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a06a33';
    ctx.beginPath();
    ctx.ellipse(30, -26, 18, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHead(ctx, lookX) {
    // Neck and head.
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(44, -46);
    ctx.quadraticCurveTo(50, -62, 52, -66);
    ctx.stroke();
    // Head.
    ctx.fillStyle = '#d97b6c';
    ctx.beginPath();
    ctx.arc(54, -70, 11, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.moveTo(62, -72);
    ctx.lineTo(74, -68);
    ctx.lineTo(62, -65);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(60, -60, 3.5, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eye, looking where the bird runs.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(56 + lookX, -73, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(57 + lookX, -73, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  drawLegs(ctx, phase, tucked) {
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    if (tucked) {
      ctx.beginPath();
      ctx.moveTo(20, -8);
      ctx.lineTo(16, 0);
      ctx.moveTo(34, -8);
      ctx.lineTo(38, 0);
      ctx.stroke();
      return;
    }
    const swing = Math.sin(phase) * 12;
    const swing2 = Math.sin(phase + Math.PI) * 12;
    ctx.beginPath();
    ctx.moveTo(20, -10);
    ctx.lineTo(20 + swing, 0);
    ctx.moveTo(34, -10);
    ctx.lineTo(34 + swing2, 0);
    ctx.stroke();
    // Feet.
    ctx.beginPath();
    ctx.moveTo(20 + swing - 4, 0);
    ctx.lineTo(20 + swing + 5, 0);
    ctx.moveTo(34 + swing2 - 4, 0);
    ctx.lineTo(34 + swing2 + 5, 0);
    ctx.stroke();
  }

  drawRunning(ctx, time) {
    this.drawTailFan(ctx, 1);
    this.drawLegs(ctx, this.runPhase, false);
    this.drawBody(ctx);
    // Wing, flapping with the run.
    const flap = Math.sin(this.runPhase * 2) * 6;
    ctx.fillStyle = '#6e4520';
    ctx.beginPath();
    ctx.ellipse(24, -34 + flap * 0.4, 15, 9, -0.5 + flap * 0.02, 0, Math.PI * 2);
    ctx.fill();
    this.drawHead(ctx, 1);
  }

  drawFlying(ctx, time) {
    this.drawTailFan(ctx, 1.15);
    this.drawLegs(ctx, this.runPhase, true);
    this.drawBody(ctx);
    // Wings spread wide in the air.
    const flap = Math.sin(time * 16) * 8;
    ctx.fillStyle = '#6e4520';
    ctx.beginPath();
    ctx.ellipse(20, -44 + flap, 20, 8, -0.9, 0, Math.PI * 2);
    ctx.fill();
    this.drawHead(ctx, 2);
  }

  drawSliding(ctx, time) {
    // Low, stretched-out slide: tail up, head forward.
    this.drawTailFan(ctx, 0.8);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(30, -16, 30, 13, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(52, -20);
    ctx.quadraticCurveTo(60, -26, 62, -28);
    ctx.stroke();
    ctx.fillStyle = '#d97b6c';
    ctx.beginPath();
    ctx.arc(64, -30, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.moveTo(70, -32);
    ctx.lineTo(80, -29);
    ctx.lineTo(70, -26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(66, -32, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Dust kicked up behind.
    ctx.fillStyle = 'rgba(190, 150, 100, 0.5)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-6 - i * 10, -4 - (i % 2) * 6, 4 + i, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCaught(ctx) {
    // On its back, feet in the air, dizzy.
    ctx.rotate(0.12);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(28, -12, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    this.drawTailFan(ctx, 0.9);
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(20, -20);
    ctx.lineTo(14, -34);
    ctx.moveTo(34, -20);
    ctx.lineTo(38, -36);
    ctx.stroke();
    ctx.fillStyle = '#d97b6c';
    ctx.beginPath();
    ctx.arc(56, -14, 10, 0, Math.PI * 2);
    ctx.fill();
    // Dizzy X eyes.
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(52, -18);
    ctx.lineTo(58, -12);
    ctx.moveTo(58, -18);
    ctx.lineTo(52, -12);
    ctx.stroke();
    // Stars circling.
    ctx.fillStyle = '#ffd94d';
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.6;
      ctx.beginPath();
      ctx.arc(56 + Math.cos(a) * 20, -30 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
