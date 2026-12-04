/// <reference lib="webworker" />
import { KokoroTTS } from "kokoro-js";
import type { Listening } from "../types/listening";

let ttsPromise: Promise<KokoroTTS> | null = null;
const modelWaiters = new Set<number>();

function getTTS(): Promise<KokoroTTS> {
  if (!ttsPromise) {
    ttsPromise = KokoroTTS.from_pretrained(
      "onnx-community/Kokoro-82M-v1.0-ONNX",
      {
        dtype: "q8",
        device: "wasm",
        progress_callback: (progress) => {
          for (const id of modelWaiters) {
            self.postMessage({ id, type: "model-progress", progress });
          }
        },
      }
    ).catch((err) => {
      ttsPromise = null;
      throw err;
    });
  }
  return ttsPromise;
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function voiceFor(l: Listening): Promise<string> {
  const tts = await getTTS();
  const ids = Object.entries(tts.voices)
    .filter(([id, v]) => id.startsWith("a") && v.gender.toLowerCase() === l.gender)
    .map(([id]) => id)
    .sort();
  if (ids.length === 0) throw new Error(`No American ${l.gender} voices found`);

  const hash = await sha256Hex(l.passage);
  return ids[parseInt(hash.slice(0, 8), 16) % ids.length];
}

function toChunks(text: string, maxLen = 250): string[] {
  const sentences = (text.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) ?? [text])
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let cur = "";
  for (const s of sentences) {
    if (cur && (cur + " " + s).length > maxLen) {
      chunks.push(cur);
      cur = s;
    } else {
      cur = cur ? cur + " " + s : s;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

type AudioSegment = { text: string } | { pauseSeconds: number };

function toAudioSegments(text: string): AudioSegment[] {
  const segments: AudioSegment[] = [];
  const pausePattern = /\[(\d+(?:\.\d+)?)\s+second pause(?:\s+for [^\]]+)?\]/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pausePattern.exec(text)) !== null) {
    for (const chunk of toChunks(text.slice(lastIndex, match.index))) {
      segments.push({ text: chunk });
    }

    const pauseSeconds = Number(match[1]);
    if (pauseSeconds <= 0 || pauseSeconds > 60) {
      throw new Error("Pause markers must be greater than 0 and no longer than 60 seconds.");
    }
    segments.push({ pauseSeconds });
    lastIndex = pausePattern.lastIndex;
  }

  for (const chunk of toChunks(text.slice(lastIndex))) {
    segments.push({ text: chunk });
  }

  return segments;
}

async function generateBlob(
  l: Listening,
  voice: string,
  onProgress?: (done: number, total: number) => void
): Promise<Blob> {
  const tts = await getTTS();
  const segments = toAudioSegments(l.passage);

  const parts: Float32Array[] = [];
  let rate = 24000;
  let AudioClass: any;
  let completedChunks = 0;
  const totalChunks = segments.filter((segment) => "text" in segment).length;

  for (const segment of segments) {
    if ("pauseSeconds" in segment) {
      parts.push(new Float32Array(Math.round(segment.pauseSeconds * rate)));
      continue;
    }

    const a: any = await tts.generate(segment.text, { voice: voice as any, speed: l.speed });
    parts.push(a.audio);
    rate = a.sampling_rate;
    AudioClass = a.constructor;
    onProgress?.(++completedChunks, totalChunks);
  }

  if (!AudioClass) throw new Error("The listening passage contains no speech.");

  const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    all.set(p, offset);
    offset += p.length;
  }

  return new AudioClass(all, rate).toBlob();
}

self.onmessage = async (e: MessageEvent) => {
  const { id, type, listening } = e.data as {
    id: number;
    type: "preload" | "generate";
    listening?: Listening;
  };

  modelWaiters.add(id);
  try {
    if (type === "preload") {
      await getTTS();
      self.postMessage({ id, type: "result" });
      return;
    }

    const l = listening!;
    const voice = await voiceFor(l);
    const key = `/tts-cache/${await sha256Hex(`${voice}|${l.speed}|${l.passage}`)}`;
    const cache = await caches.open("tts-audio");

    const hit = await cache.match(key);
    if (hit) {
      self.postMessage({ id, type: "result", blob: await hit.blob() });
      return;
    }

    const blob = await generateBlob(l, voice, (done, total) =>
      self.postMessage({ id, type: "progress", done, total })
    );
    await cache.put(key, new Response(blob)).catch(() => { });
    self.postMessage({ id, type: "result", blob });
  } catch (err) {
    self.postMessage({ id, type: "error", message: String(err) });
  } finally {
    modelWaiters.delete(id);
  }
};