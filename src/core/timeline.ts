export interface TimelineAudioConfig {
  mode: 'keep' | 'mute' | 'trim';
  range?: [number, number];
}

export interface Timeline {
  durationMs: number;
  inMs: number;
  outMs: number;
  playheadMs: number;
  fps: number;
  audio: TimelineAudioConfig;
}

export function createDefaultTimeline(durationMs = 10000, fps = 30): Timeline {
  return {
    durationMs,
    inMs: 0,
    outMs: durationMs,
    playheadMs: 0,
    fps,
    audio: { mode: 'keep' },
  };
}

export function formatTimecode(timeMs: number, fps = 30): string {
  const totalSeconds = Math.max(0, Math.floor(timeMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const frames = Math.floor(((timeMs % 1000) / 1000) * fps);

  const pad = (num: number, size = 2) => String(num).padStart(size, '0');

  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}:${pad(frames)}`;
}
