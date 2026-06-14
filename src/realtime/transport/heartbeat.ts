const PING_INTERVAL_MS = 30_000;
const MAX_MISSED_PONGS = 2;

export class Heartbeat {
  private interval: ReturnType<typeof setInterval> | null = null;
  private missedPongs = 0;
  private pingFn: () => void;
  private onTimeout: () => void;

  constructor(pingFn: () => void, onTimeout: () => void) {
    this.pingFn = pingFn;
    this.onTimeout = onTimeout;
  }

  start(): void {
    this.stop();
    this.missedPongs = 0;
    this.interval = setInterval(() => {
      this.missedPongs++;
      if (this.missedPongs > MAX_MISSED_PONGS) {
        this.onTimeout();
        return;
      }
      this.pingFn();
    }, PING_INTERVAL_MS);
  }

  onPong(): void {
    this.missedPongs = 0;
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }
}
