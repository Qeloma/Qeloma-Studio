export async function extractAudioWaveform(
  videoUrl: string,
  samplesCount = 100
): Promise<number[]> {
  try {
    const response = await fetch(videoUrl);
    const arrayBuffer = await response.arrayBuffer();

    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) {
      return Array(samplesCount).fill(0.3);
    }

    const audioCtx = new AudioContextClass();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0);

    const step = Math.floor(channelData.length / samplesCount);
    const waveform: number[] = [];

    for (let i = 0; i < samplesCount; i++) {
      const start = i * step;
      let sum = 0;
      for (let j = 0; j < step; j++) {
        sum += Math.abs(channelData[start + j] || 0);
      }
      const avg = sum / (step || 1);
      // Normalize to 0..1 range with a minimum threshold for visuals
      waveform.push(Math.min(1, Math.max(0.08, avg * 3)));
    }

    await audioCtx.close();
    return waveform;
  } catch {
    // Return dummy stylized waveform fallback if decoding fails
    const fallback: number[] = [];
    for (let i = 0; i < samplesCount; i++) {
      const val = Math.sin(i * 0.15) * 0.35 + Math.cos(i * 0.3) * 0.25 + 0.4;
      fallback.push(Math.min(1, Math.max(0.1, val)));
    }
    return fallback;
  }
}
