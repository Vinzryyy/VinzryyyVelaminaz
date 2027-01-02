/**
 * The rustle of a turning page, made on the spot from filtered noise, so
 * there is no sound file to download. Off until the visitor turns it on.
 */
const KEY = "book-sound";

export function soundIsOn(): boolean {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

export function setSound(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Private mode: it just won't be remembered
  }
}

let ctx: AudioContext | undefined;

export function playPage(): void {
  if (typeof AudioContext === "undefined") return;
  ctx ??= new AudioContext();
  void ctx.resume();
  const length = 0.42;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Paper crackles: uneven noise rather than a steady hiss
  let grain = 1;
  for (let i = 0; i < data.length; i++) {
    if (i % 90 === 0) grain = 0.35 + Math.random() * 0.65;
    data[i] = (Math.random() * 2 - 1) * grain;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 0.8;
  const t = ctx.currentTime;
  band.frequency.setValueAtTime(1400 + Math.random() * 400, t);
  band.frequency.exponentialRampToValueAtTime(5200, t + length * 0.55);
  band.frequency.exponentialRampToValueAtTime(1800, t + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.11, t + 0.09);
  gain.gain.exponentialRampToValueAtTime(0.035, t + 0.24);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  noise.connect(band).connect(gain).connect(ctx.destination);
  noise.start();
}
