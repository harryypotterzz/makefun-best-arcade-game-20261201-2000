// Keyboard + mouse + touch, in one place. The game loop reads this, never
// the DOM directly, so input stays testable and the shot modes can drive it.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, seen: false };
    this.touch = { x: 0, y: 0, down: false, seen: false };
    this.onGesture = null;
    this.attach();
  }

  attach() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      if (this.onGesture) this.onGesture();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
      this.touch.down = false;
    });
    this.canvas.addEventListener('pointermove', (e) => {
      const p = this.toGame(e.clientX, e.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.seen = true;
    });
    this.canvas.addEventListener('pointerdown', (e) => {
      const p = this.toGame(e.clientX, e.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
      this.mouse.seen = true;
      if (this.onGesture) this.onGesture();
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const t = e.touches[0];
      if (!t) return;
      const p = this.toGame(t.clientX, t.clientY);
      this.touch.x = p.x;
      this.touch.y = p.y;
      this.touch.down = true;
      this.touch.seen = true;
      if (this.onGesture) this.onGesture();
    }, { passive: false });
    this.canvas.addEventListener('touchend', () => {
      this.touch.down = false;
    });
  }

  toGame(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * this.canvas.width,
      y: ((clientY - r.top) / r.height) * this.canvas.height,
    };
  }

  // True only on the frame the key went down.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  // Call once per frame, after the game has read input.
  endFrame() {
    this.pressed.clear();
  }

  get left() {
    return this.keys.has('ArrowLeft') || this.keys.has('KeyA');
  }

  get right() {
    return this.keys.has('ArrowRight') || this.keys.has('KeyD');
  }

  get up() {
    return this.keys.has('ArrowUp') || this.keys.has('KeyW');
  }

  get down() {
    return this.keys.has('ArrowDown') || this.keys.has('KeyS');
  }

  get fire() {
    return this.keys.has('Space') || this.keys.has('KeyZ') || this.mouse.down || this.touch.down;
  }

  get steer() {
    if (this.touch.seen) return { x: this.touch.x, y: this.touch.y, active: this.touch.down };
    if (this.mouse.seen) return { x: this.mouse.x, y: this.mouse.y, active: this.mouse.down };
    return { x: 0, y: 0, active: false };
  }
}
