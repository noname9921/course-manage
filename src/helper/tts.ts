import type { Listening } from "../types/listening";

const worker = new Worker(new URL("./tts.worker.ts", import.meta.url), { type: "module" });

type Pending = {
  resolve: (blob?: Blob) => void;
  reject: (e: Error) => void;
  onProgress?: (done: number, total: number) => void;
};
const pending = new Map<number, Pending>();
let nextId = 0;

worker.onmessage = (e) => {
  const { id, type } = e.data;
  const p = pending.get(id);
  if (!p) return;
  if (type === "progress") p.onProgress?.(e.data.done, e.data.total);
  else if (type === "result") { pending.delete(id); p.resolve(e.data.blob); }
  else if (type === "error") { pending.delete(id); p.reject(new Error(e.data.message)); }
};

function call(msg: object, onProgress?: Pending["onProgress"]) {
  return new Promise<Blob | undefined>((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject, onProgress });
    worker.postMessage({ id, ...msg });
  });
}

export const preload = () => call({ type: "preload" }).then(() => { });

export async function getAudioUrl(listening: Listening, onProgress?: (d: number, t: number) => void) {
  const blob = await call({ type: "generate", listening }, onProgress);
  return URL.createObjectURL(blob!);
}