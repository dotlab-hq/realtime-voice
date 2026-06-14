import * as ort from "onnxruntime-web";

ort.env.wasm.numThreads = 1;

let sessionPromise: Promise<ort.InferenceSession> | null = null;

export async function loadVADSession(modelPath: string): Promise<ort.InferenceSession> {
  if (!sessionPromise) {
    sessionPromise = ort.InferenceSession.create(modelPath, {
      executionProviders: ["wasm"],
    });
  }
  return sessionPromise;
}
