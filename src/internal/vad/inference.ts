import type { InferenceSession, Tensor } from "onnxruntime-web";

export interface VADInferenceResult {
  prob: number;
  hn: Tensor;
  cn: Tensor;
}

export async function processFrame(
  session: InferenceSession,
  frame: Float32Array,
  state: VADState,
  sampleRate: number = 24000,
): Promise<VADInferenceResult> {
  const inputTensor = new Tensor("float32", frame, [1, frame.length]);
  const hTensor = new Tensor("float32", state.h, [2, 1, 64]);
  const cTensor = new Tensor("float32", state.c, [2, 1, 64]);
  const srTensor = new Tensor("int64", BigInt64Array.from([BigInt(sampleRate)]), []);

  const results = await session.run({
    input: inputTensor,
    h: hTensor,
    c: cTensor,
    sr: srTensor,
  });

  const prob = (results.output.data as Float32Array)[0];
  const hn = results.hn;
  const cn = results.cn;

  return {
    prob,
    hn,
    cn,
  };
}
