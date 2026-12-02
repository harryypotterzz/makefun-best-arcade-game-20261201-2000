// All sound is synthesized with WebAudio: no audio files, no network.
// Every method is a no-op until the first user gesture wakes the context,
// so the game also runs fine headless (screenshots) with no audio at all.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.bassStep = 0;
  }

  // Call from any user gesture (keydown / pointerdown). Safe to call often.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
    }
  }

  tone({ freq = 440, freqEnd = null, type = 'sine', dur = 0.15, vol = 0.2, when = 0, slideTo = null }) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
    if (slideTo !== null) osc.frequency.linearRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise({ dur = 0.2, vol = 0.25, low = 400, high = 4000, when = 0 }) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = (low + high) / 2;
    filter.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  shoot() {
    this.tone({ freq: 880 + Math.random() * 120, freqEnd: 520, type: 'square', dur: 0.07, vol: 0.08 });
  }

  pop() {
    this.noise({ dur: 0.18, vol: 0.22, low: 300, high: 2600 });
    this.tone({ freq: 220, freqEnd: 55, type: 'sine', dur: 0.22, vol: 0.25 });
  }

  pickup(step = 0) {
    const base = 660 * Math.pow(1.122, Math.min(step, 12));
    this.tone({ freq: base, type: 'sine', dur: 0.12, vol: 0.16 });
    this.tone({ freq: base * 1.5, type: 'sine', dur: 0.14, vol: 0.12, when: 0.05 });
  }

  graze() {
    this.tone({ freq: 1320, type: 'sine', dur: 0.06, vol: 0.07 });
  }

  hit() {
    this.noise({ dur: 0.35, vol: 0.3, low: 150, high: 1200 });
    this.tone({ freq: 320, freqEnd: 60, type: 'sawtooth', dur: 0.4, vol: 0.22 });
  }

  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', dur: 0.22, vol: 0.16, when: i * 0.09 });
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.18, when: i * 0.22 });
    });
  }

  // A slow pad plus a walking bass line, quiet under the action.
  startMusic() {
    if (!this.ctx || this.musicTimer !== null) return;
    const padNotes = [110, 130.81, 164.81];
    for (const f of padNotes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (Math.random() - 0.5) * 8;
      const g = this.ctx.createGain();
      g.gain.value = 0.05;
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start();
    }
    const bassLine = [55, 65.41, 49, 58.27];
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.muted) return;
      const f = bassLine[this.bassStep % bassLine.length];
      this.bassStep++;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const t0 = this.ctx.currentTime;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.5, t0 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(t0);
      osc.stop(t0 + 1);
    }, 500);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
