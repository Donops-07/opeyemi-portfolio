export interface PoWProof {
  challenge: string;
  nonce: string;
  hash: string;
  durationMs: number;
}

export function solveProofOfWork(
  challenge: string,
  difficultyZeros = 3,
  timeoutMs = 6000
): Promise<PoWProof> {
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./pow-worker.ts", import.meta.url), { type: "module" });
    } catch (err) {
      reject(new Error(`PoW worker creation failed: ${(err as Error).message}`));
      return;
    }

    const timer = window.setTimeout(() => {
      worker.terminate();
      reject(new Error("PoW worker timed out"));
    }, timeoutMs);

    worker.onmessage = (event: MessageEvent) => {
      window.clearTimeout(timer);
      worker.terminate();
      if (event.data?.status === "SUCCESS") {
        resolve({
          challenge: event.data.challenge,
          nonce: event.data.nonce,
          hash: event.data.hash,
          durationMs: event.data.durationMs,
        });
      } else {
        reject(new Error("PoW worker returned invalid payload"));
      }
    };

    worker.onerror = (err) => {
      window.clearTimeout(timer);
      worker.terminate();
      reject(new Error(`PoW worker runtime error: ${err.message}`));
    };

    worker.postMessage({ challenge, difficultyZeros });
  });
}
