import { Frame, createFrameFromBitmap, disposeFrame } from '../core/frame';

export interface TimeRange {
  fromMs: number;
  toMs: number;
}

export interface VideoEncodeOptions {
  container: 'mp4' | 'webm';
  codec: 'h264' | 'vp9' | 'av1';
  fps: number;
  bitrateKbps: number;
  width?: number;
  height?: number;
  range?: TimeRange;
  audioMode?: 'keep' | 'mute' | 'trim';
}

export interface VideoMetadata {
  durationMs: number;
  width: number;
  height: number;
  fps: number;
}

export class VideoDecoderHost {
  private videoEl: HTMLVideoElement | null = null;
  private metadata: VideoMetadata | null = null;

  async load(url: string): Promise<VideoMetadata> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.preload = 'auto';

      video.onloadedmetadata = () => {
        const durationMs = Math.round(video.duration * 1000) || 10000;
        const width = video.videoWidth || 1280;
        const height = video.videoHeight || 720;
        const fps = 30; // Estimated browser default

        this.metadata = { durationMs, width, height, fps };
        this.videoEl = video;
        resolve(this.metadata);
      };

      video.onerror = () => {
        reject(new Error('Failed to load video source for decoding.'));
      };

      video.src = url;
      video.load();
    });
  }

  async seekFrame(tMs: number, index = 0): Promise<Frame> {
    if (!this.videoEl || !this.metadata) {
      throw new Error('VideoDecoderHost not initialized.');
    }

    const targetSeconds = Math.max(0, Math.min(tMs / 1000, (this.metadata.durationMs - 50) / 1000));

    await new Promise<void>((resolve) => {
      if (!this.videoEl) return resolve();
      const onSeeked = () => {
        this.videoEl?.removeEventListener('seeked', onSeeked);
        resolve();
      };
      this.videoEl.addEventListener('seeked', onSeeked);
      this.videoEl.currentTime = targetSeconds;
    });

    const bitmap = await createImageBitmap(this.videoEl, {
      resizeWidth: this.metadata.width,
      resizeHeight: this.metadata.height,
    });

    return createFrameFromBitmap(bitmap, index, tMs);
  }

  async generateFilmstrip(count = 10, thumbWidth = 120): Promise<string[]> {
    if (!this.videoEl || !this.metadata) return [];

    const thumbs: string[] = [];
    const canvas = document.createElement('canvas');
    const thumbHeight = Math.round((thumbWidth * this.metadata.height) / this.metadata.width);
    canvas.width = thumbWidth;
    canvas.height = thumbHeight;
    const ctx = canvas.getContext('2d');

    const stepMs = this.metadata.durationMs / count;

    for (let i = 0; i < count; i++) {
      const tMs = Math.min(i * stepMs, this.metadata.durationMs - 50);
      const frame = await this.seekFrame(tMs, i);
      const bm = frame.bitmap as unknown as { closed?: boolean };
      if (ctx && frame.bitmap && !bm.closed) {
        ctx.clearRect(0, 0, thumbWidth, thumbHeight);
        try {
          ctx.drawImage(frame.bitmap, 0, 0, thumbWidth, thumbHeight);
          thumbs.push(canvas.toDataURL('image/jpeg', 0.6));
        } catch (err) {
          console.warn('Skipped filmstrip frame draw:', err);
        }
      }
      frame.bitmap.close();
    }

    return thumbs;
  }

  dispose(): void {
    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.removeAttribute('src');
      this.videoEl.load();
      this.videoEl = null;
    }
  }
}

export async function* decodeFrames(
  videoUrl: string,
  range?: TimeRange,
  fps = 30,
  onProgress?: (p: number) => void
): AsyncIterable<Frame> {
  const host = new VideoDecoderHost();
  const meta = await host.load(videoUrl);

  const startMs = range?.fromMs ?? 0;
  const endMs = range?.toMs ?? meta.durationMs;
  const stepMs = 1000 / fps;
  const totalFrames = Math.max(1, Math.floor((endMs - startMs) / stepMs));

  let index = 0;
  for (let tMs = startMs; tMs < endMs; tMs += stepMs) {
    const frame = await host.seekFrame(tMs, index);
    index++;
    if (onProgress) onProgress(index / totalFrames);
    yield frame;
  }

  host.dispose();
}

export async function encodeVideoFrames(
  framesSource: (tMs: number) => Promise<Frame>,
  opts: VideoEncodeOptions,
  onProgress?: (frameIndex: number, totalFrames: number, etaSec: number) => void
): Promise<Blob> {
  const fps = opts.fps || 30;
  const startMs = opts.range?.fromMs ?? 0;
  const endMs = opts.range?.toMs ?? 10000;
  const totalDuration = endMs - startMs;
  const frameDurationMs = 1000 / fps;
  const totalFrames = Math.max(1, Math.floor(totalDuration / frameDurationMs));

  const sampleFrame = await framesSource(startMs);
  const width = opts.width || sampleFrame.width;
  const height = opts.height || sampleFrame.height;
  sampleFrame.bitmap.close();

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const stream = canvas.captureStream(fps);
  const mimeType = opts.container === 'mp4' && MediaRecorder.isTypeSupported('video/mp4')
    ? 'video/mp4'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const mediaRecorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: opts.bitrateKbps * 1000,
  });

  const chunks: Blob[] = [];
  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const recordingPromise = new Promise<Blob>((resolve, reject) => {
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      resolve(blob);
    };
    mediaRecorder.onerror = (err) => reject(err);
  });

  mediaRecorder.start();

  const startTime = Date.now();

  for (let i = 0; i < totalFrames; i++) {
    const tMs = startMs + i * frameDurationMs;
    const frame = await framesSource(tMs);

    ctx.clearRect(0, 0, width, height);
    const bm = frame.bitmap as unknown as { closed?: boolean };
    if (frame.bitmap && !bm.closed) {
      try {
        ctx.drawImage(frame.bitmap, 0, 0, width, height);
      } catch (err) {
        console.warn('Skipped video frame encode draw:', err);
      }
    }
    disposeFrame(frame);

    await new Promise((r) => setTimeout(r, Math.max(5, 1000 / fps)));

    const elapsedSec = (Date.now() - startTime) / 1000;
    const framesPerSec = (i + 1) / (elapsedSec || 0.001);
    const remainingFrames = totalFrames - (i + 1);
    const etaSec = Math.round(remainingFrames / framesPerSec);

    if (onProgress) {
      onProgress(i + 1, totalFrames, etaSec);
    }
  }

  mediaRecorder.stop();
  return recordingPromise;
}
