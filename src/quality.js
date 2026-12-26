// Keeps the game smooth without going blurry. Each level: [pixels per CSS pixel, ambient occlusion, fine meshes, shadows every other frame].
// Detail goes first and resolution last. Phones often cap pages at 30 fps (low power mode, embedded pages), so 33 ms is not "slow".
export const LEVELS = [[2.25, 1, 1, 0], [2.25, 1, 1, 1], [2, 1, 0, 1], [1.75, 1, 0, 1], [1.5, 0, 0, 1]];
export class Quality {
  constructor(level = 0) { this.level = level; this.ms = 16; this.slow = 0; this.trial = null; this.locked = false; }
  // Feed one frame time in milliseconds.
  frame(ms) {
    if (ms > 250) return; this.ms += (ms - this.ms) * .05;
    if (this.trial) { // did the last step down help? If not, the pixels were never the problem: take it back.
      if (++this.trial.n > 90) { if (this.ms > this.trial.before * .88) { this.level = this.trial.from; this.locked = true; } this.trial = null; this.slow = 0; } return;
    }
    this.slow = this.ms > 37 ? this.slow + 1 : 0;
    if (!this.locked && this.slow > 45 && this.level < LEVELS.length - 1) { this.trial = { from: this.level, before: this.ms, n: 0 }; this.level++; }
  }
}
