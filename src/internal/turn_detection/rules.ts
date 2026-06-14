export type TurnState = "idle" | "speech_detected" | "speaking" | "silence_pending";

export interface StateTransition {
  from: TurnState;
  to: TurnState;
  timestamp: number;
}

const SAMPLE_RATE = 24000;

export class StateMachine {
  private state: TurnState = "idle";
  private speechDetectedAt: number = 0;
  private silenceDetectedAt: number = 0;

  process(
    isSpeech: boolean,
    now: number,
    prefixPaddingMs: number,
    silenceDurationMs: number,
  ): StateTransition | null {
    const prev = this.state;

    switch (this.state) {
      case "idle":
        if (isSpeech) {
          this.state = "speech_detected";
          this.speechDetectedAt = now;
        }
        break;

      case "speech_detected":
        if (!isSpeech) {
          this.state = "idle";
        } else if (now - this.speechDetectedAt >= prefixPaddingMs) {
          this.state = "speaking";
        }
        break;

      case "speaking":
        if (!isSpeech) {
          this.state = "silence_pending";
          this.silenceDetectedAt = now;
        }
        break;

      case "silence_pending":
        if (isSpeech) {
          this.state = "speaking";
        } else if (now - this.silenceDetectedAt >= silenceDurationMs) {
          this.state = "idle";
        }
        break;
    }

    if (prev === this.state) return null;
    return { from: prev, to: this.state, timestamp: now };
  }

  getState(): TurnState {
    return this.state;
  }

  reset(): void {
    this.state = "idle";
    this.speechDetectedAt = 0;
    this.silenceDetectedAt = 0;
  }
}
