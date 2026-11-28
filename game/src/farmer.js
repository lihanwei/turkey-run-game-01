// The farmer: Old Jed, chasing the turkey with his pitchfork. He runs
// a few steps behind and lunges closer every time the turkey stumbles.
import { GROUND_Y, clamp } from './config.js';

export class Farmer {
  constructor() {
    this.closeness = 0.25;
    this.runPhase = 0;
    this.yellTimer = 0;
  }

  reset() {
    this.closeness = 0.25;
    this.yellTimer = 0;
  }

  // Screen x of the farmer, from the turkey's x and how close he is.
  xFor(turkeyX) {
    return turkeyX - 118 + this.closeness * 92;
  }

  lunge(amount) {
    this.closeness = clamp(this.closeness + amount, 0, 1);
    this.yellTimer = 1.1;
  }

  fallBack(amount) {
    this.closeness = clamp(this.closeness - amount, 0, 1);
  }

  update(dt, speed) {
    this.runPhase += dt * (6 + speed / 55);
    if (this.yellTimer > 0) this.yellTimer -= dt;
  }

  draw(ctx, time, turkeyX, caught) {
    const x = caught ? turkeyX - 6 : this.xFor(turkeyX);
    const feetY = GROUND_Y;
    ctx.save();
    ctx.translate(x, feetY);

    ctx.fillStyle = 'rgba(60, 30, 10, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 26, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const lean = caught ? 0.28 : 0.1 + this.closeness * 0.18;
    ctx.rotate(lean);
    const swing = Math.sin(this.runPhase) * 10;
    const swing2 = Math.sin(this.runPhase + Math.PI) * 10;

    // Legs: blue overalls.
    ctx.strokeStyle = '#2f5d8a';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-6 + swing, 0);
    ctx.moveTo(8, -52);
    ctx.lineTo(8 + swing2, 0);
    ctx.stroke();
    // Boots.
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(-12 + swing, -6, 14, 7);
    ctx.fillRect(2 + swing2, -6, 14, 7);

    // Body: red plaid shirt under overalls.
    ctx.fillStyle = '#b03a2e';
    ctx.fillRect(-16, -96, 34, 46);
    ctx.strokeStyle = '#7e241b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, -80);
    ctx.lineTo(18, -80);
    ctx.moveTo(-16, -66);
    ctx.lineTo(18, -66);
    ctx.moveTo(-4, -96);
    ctx.lineTo(-4, -50);
    ctx.stroke();
    // Overall straps and bib.
    ctx.fillStyle = '#2f5d8a';
    ctx.fillRect(-14, -96, 7, 26);
    ctx.fillRect(9, -96, 7, 26);
    ctx.fillRect(-14, -76, 30, 26);

    // Arm reaching forward with the pitchfork.
    const reach = caught ? 34 : 20 + this.closeness * 14;
    ctx.strokeStyle = '#e8b98a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(12, -88);
    ctx.lineTo(12 + reach, -72);
    ctx.stroke();
    // Pitchfork.
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(12 + reach - 6, -100);
    ctx.lineTo(12 + reach + 16, -46);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(12 + reach + 14 + i * 5, -50);
      ctx.lineTo(12 + reach + 20 + i * 5, -66);
      ctx.stroke();
    }
    // Back arm pumping.
    ctx.strokeStyle = '#e8b98a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-12, -88);
    ctx.lineTo(-26 - Math.sin(this.runPhase) * 6, -66);
    ctx.stroke();

    // Head with a straw hat and a moustache.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(2, -112, 13, 0, Math.PI * 2);
    ctx.fill();
    // Angry brows.
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(4, -118);
    ctx.lineTo(12, -114);
    ctx.moveTo(16, -118);
    ctx.lineTo(10, -114);
    ctx.stroke();
    // Eyes.
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(8, -112, 1.8, 0, Math.PI * 2);
    ctx.arc(14, -112, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Moustache and beard.
    ctx.fillStyle = '#8a6d3b';
    ctx.beginPath();
    ctx.ellipse(10, -104, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(9, -99, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(2, -122, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(2, -126, 13, 8, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#b03a2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -124);
    ctx.lineTo(14, -124);
    ctx.stroke();

    // Sweat drops when he is almost on the turkey.
    if (this.closeness > 0.8 && !caught) {
      ctx.fillStyle = 'rgba(160, 210, 255, 0.9)';
      for (let i = 0; i < 2; i++) {
        const sx = -14 - i * 8 + Math.sin(time * 6 + i * 2) * 3;
        ctx.beginPath();
        ctx.arc(sx, -128 - i * 10, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    // Shout bubble when he lunges.
    if (this.yellTimer > 0 && !caught) {
      ctx.save();
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      const label = this.closeness > 0.7 ? 'GOTCHA!' : 'COME BACK HERE!';
      const w = ctx.measureText(label).width + 18;
      const bx = x + 10;
      const by = feetY - 168;
      ctx.fillStyle = '#fff8e6';
      ctx.strokeStyle = '#7a4a21';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx - w / 2, by - 22, w, 26, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - 6, by + 4);
      ctx.lineTo(bx + 4, by + 4);
      ctx.lineTo(bx - 2, by + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7a2d12';
      ctx.fillText(label, bx, by - 4);
      ctx.restore();
    }
  }
}
