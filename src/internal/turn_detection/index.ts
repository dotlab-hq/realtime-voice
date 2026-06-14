import type { ServerVadConfig } from "@/realtime/protocol/events";
import { DEFAULT_TURN_DETECTION_CONFIG } from "@/internal/turn_detection/config";
import { StateMachine, type StateTransition } from "@/internal/turn_detection/rules";

export interface TurnEvent {
  type: "speech_started" | "speech_stopped";
  timestamp: number;
}

export class TurnDetector {
  private machine = new StateMachine();
  private config: ServerVadConfig = { ...DEFAULT_TURN_DETECTION_CONFIG };

  processVADResult(isSpeech: boolean, timestamp: number): TurnEvent | null {
    const transition = this.machine.process(
      isSpeech,
      timestamp,
      this.config.prefix_padding_ms ?? 300,
      this.config.silence_duration_ms ?? 500,
    );

    if (!transition) return null;

    if (transition.to === "speaking" && transition.from === "speech_detected") {
      return { type: "speech_started", timestamp };
    }

    if (transition.to === "idle" && transition.from === "silence_pending") {
      return { type: "speech_stopped", timestamp };
    }

    return null;
  }

  configure(config: ServerVadConfig): void {
    this.config = { ...config };
    if (config.threshold !== undefined) {
      // threshold is consumed by SileroVAD, not here
    }
  }

  getThreshold(): number {
    return this.config.threshold ?? 0.5;
  }

  reset(): void {
    this.machine.reset();
  }
}
