// Keyboard and mouse input for Gobble! Tracks held keys, keys pressed
// since the last frame, and clicks in canvas coordinates.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.clicks = [];
    this.onFirstGesture = null;

    window.addEventListener('keydown', (event) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.held.add(event.code);
        this.pressed.add(event.code);
      }
      if (this.onFirstGesture) this.onFirstGesture();
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
    });
    canvas.addEventListener('mousedown', (event) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.clicks.push({
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY,
      });
      if (this.onFirstGesture) this.onFirstGesture();
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  isDown(code) {
    return this.held.has(code);
  }

  wasPressed(...codes) {
    return codes.some((code) => this.pressed.has(code));
  }

  consumeClicks() {
    const clicks = this.clicks;
    this.clicks = [];
    return clicks;
  }

  endFrame() {
    this.pressed.clear();
  }
}

// Hit test for a rectangular canvas button.
export function hitButton(click, rect) {
  return (
    click.x >= rect.x &&
    click.x <= rect.x + rect.w &&
    click.y >= rect.y &&
    click.y <= rect.y + rect.h
  );
}
