import type { Scene } from "./scene.ts";

export type Recording = { stop(): void; done: Promise<Blob> };
export type RecordingOptions = {
  /** Requested frames per second. Defaults to 30. */
  fps?: number;
  /** Automatically end the capture after this many milliseconds. */
  duration?: number;
  /** Omit to use the browser's preferred video codec and container. */
  mimeType?: string;
  /** Aborting discards the recording and rejects done with the abort reason. */
  signal?: AbortSignal;
};

function checkFps(fps: number): void {
  if (!Number.isFinite(fps) || fps <= 0) {
    throw new RangeError("hurrah: fps must be a positive finite number");
  }
}

/** Record only the canvas pixels. No microphone or display permissions are needed. */
export function recordCanvas(
  canvas: HTMLCanvasElement,
  { fps = 30, duration, mimeType, signal }: RecordingOptions = {}
): Recording {
  checkFps(fps);
  signal?.throwIfAborted();
  if (
    duration !== undefined &&
    (!Number.isFinite(duration) || duration <= 0 || duration > 2_147_483_647)
  ) {
    throw new RangeError("hurrah: use a positive duration within the browser timer range");
  }
  if (typeof MediaRecorder === "undefined" || typeof canvas.captureStream !== "function") {
    throw new TypeError("hurrah: canvas recording is unavailable in this browser");
  }
  const stream = canvas.captureStream(fps);
  const close = () => {
    for (const track of stream.getTracks()) {
      track.stop();
    }
  };
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
  } catch (error) {
    close();
    throw error;
  }
  const stop = () => {
    if (recorder.state !== "inactive") {
      recorder.stop();
    }
  };
  const done = new Promise<Blob>((resolve, reject) => {
    const chunks: Blob[] = [];
    const listeners = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cleanup = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      listeners.abort();
      close();
    };
    const abort = () => {
      stop();
      cleanup();
      reject(
        signal?.reason instanceof Error
          ? signal.reason
          : new DOMException("Recording canceled", "AbortError")
      );
    };
    recorder.addEventListener(
      "dataavailable",
      (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      },
      { signal: listeners.signal }
    );
    recorder.addEventListener(
      "error",
      () => {
        cleanup();
        reject(new Error("hurrah: the video encoder failed"));
      },
      { signal: listeners.signal }
    );
    recorder.addEventListener(
      "stop",
      () => {
        cleanup();
        if (chunks.length === 0) {
          reject(new Error("hurrah: no frames were recorded"));
          return;
        }
        resolve(new Blob(chunks, { type: chunks[0]!.type || recorder.mimeType }));
      },
      { signal: listeners.signal }
    );
    try {
      recorder.start();
      signal?.addEventListener("abort", abort, { once: true });
      if (duration !== undefined) {
        timer = setTimeout(stop, duration);
      }
    } catch (error) {
      cleanup();
      reject(error instanceof Error ? error : new Error("Recording failed", { cause: error }));
    }
  });
  return { stop, done };
}

/** Capture the currently drawn canvas, including transparent pixels. */
export async function exportFrame(
  canvas: HTMLCanvasElement,
  type = "image/png",
  quality?: number
): Promise<Blob> {
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("hurrah: could not encode the frame"));
        }
      },
      type,
      quality
    );
  });
}

/**
 * Export a manual scene one PNG at a time without retaining a video in memory.
 * @yields {Blob} Each encoded frame, starting after one frame interval.
 */
export async function* renderFrames(
  scene: Scene,
  { frames, fps = 30, signal }: { frames: number; fps?: number; signal?: AbortSignal }
): AsyncGenerator<Blob> {
  checkFps(fps);
  if (!Number.isSafeInteger(frames) || frames < 0) {
    throw new RangeError("hurrah: frames must be a nonnegative integer");
  }
  for (let i = 0; i < frames; i++) {
    signal?.throwIfAborted();
    scene.step(1000 / fps);
    scene.render();
    yield exportFrame(scene.canvas);
  }
}
