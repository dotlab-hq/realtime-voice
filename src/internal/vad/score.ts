const SMOOTHING_FACTOR = 0.4;

export class ScoreSmoothing {
  private smoothed: number = 0;
  private initialized = false;

  update(raw: number): number {
    if (!this.initialized) {
      this.smoothed = raw;
      this.initialized = true;
    } else {
      this.smoothed = SMOOTHING_FACTOR * raw + (1 - SMOOTHING_FACTOR) * this.smoothed;
    }
    return this.smoothed;
  }

  reset(): void {
    this.smoothed = 0;
    this.initialized = false;
  }
}
