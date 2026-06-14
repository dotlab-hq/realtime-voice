import type { InferenceSession, Tensor } from "onnxruntime-web";
import { loadVADSession } from "@/internal/vad/loader";
import { createZeroState, type VADState } from "@/internal/vad/reset";
import { ScoreSmoothing } from "@/internal/vad/score";

const CHUNK_SIZE = 512;

export interface VADResult {
  speechProb: number;
  isSpeech: boolean;
  timestamp: number;
}

export class SileroVAD {
  private session: InferenceSession | null = null;
  private state: VADState = createZeroState();
  private smoothing = new ScoreSmoothing();
  private threshold: number;

  constructor(threshold = 0.5) {
    this.threshold = threshold;
  }

  async init(modelPath: string): Promise<void> {
    this.session = await loadVADSession(modelPath);
  }

  async processFrame(frame: Float32Array): Promise<VADResult> {
    if (!this.session) throw new Error("VAD not initialized");

    const inputTensor = new Tensor("float32", frame, [1, frame.length]);
    const hTensor = new Tensor("float32", this.state.h, [2, 1, 64]);
    const cTensor = new Tensor("float32", this.state.c, [2, 1, 64]);
    const srTensor = new Tensor("int64", BigInt64Array.from([BigInt(24000)]), []);

    const results = await this.session.run({
      input: inputTensor,
      h: hTensor,
      c: cTensor,
      sr: srTensor,
    });

    const prob = (results.output.data as Float32Array)[0];
    const hn = results.hn;
    const cn = results.cn;

    // Update state
    this.state.h = new Float32Array(hn.data as Float32Array);
    this.state.c = new Float32Array(cn.data as Float32Array);

    const smoothed = this.smoothing.update(prob);

    return {
      speechProb: smoothed,
      isSpeech: smoothed >= this.threshold,
      timestamp: performance.now(),
    };
  }

  setThreshold(threshold: number): void {
    this.threshold = threshold;
  }

  reset(): void {
    this.state = createZeroState();
    this.smoothing.reset();
  }

  destroy(): void {
    this.session = null;
    this.reset();
  }
}

export type { VADState };
