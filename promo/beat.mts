// Original 120 BPM synth loop. Generate a mono 48 kHz WAV without sample libraries.
import { mkdirSync, writeFileSync } from "node:fs";

const rate = 48_000;
const mix = new Float32Array(rate * 16);
let seed = 18;
const noise = () => (seed = (seed * 16_807) % 2_147_483_647) / 1_073_741_824 - 1;
const sine = (cycles: number) => Math.sin(2 * Math.PI * cycles);
function note(start: number, duration: number, voice: (time: number) => number) {
  const offset = Math.round(start * rate);
  for (let i = 0; i < duration * rate && offset + i < mix.length; i++) {
    const t = i / rate;
    mix[offset + i]! += voice(t) * Math.min(1, t * 1200, (duration - t) * 70);
  }
}
for (let bar = 0; bar < 8; bar++) {
  const start = bar * 2;
  const root = [50, 47, 43, 45, 47, 43, 45, 50][bar]!;
  const hz = (n: number) => 440 * 2 ** ((root + n - 69) / 12);
  const third = [1, 4].includes(bar) ? 3 : 4;
  for (const beat of [0, 0.5, 1, 1.5]) {
    if (bar === 7 && beat > 0) {
      break;
    }
    note(
      start + beat,
      0.35,
      (t) => 0.56 * sine(51 * t + 2.6 * (1 - Math.exp(-45 * t))) * Math.exp(-13 * t)
    );
    if (beat % 1) {
      note(start + beat, 0.21, (t) => (0.21 * noise() + 0.14 * sine(183 * t)) * Math.exp(-21 * t));
    }
    note(start + beat + 0.25, 0.1, (t) => noise() * 0.1 * Math.exp(-42 * t));
  }
  for (const at of bar === 7 ? [0] : [0, 0.75, 1, 1.625]) {
    note(start + at, 0.44, (t) => 0.26 * sine(hz(-12) * t) * Math.exp(-5 * t));
    for (const pitch of [0, third, 7, 14]) {
      note(
        start + at,
        0.65,
        (t) => 0.071 * sine(hz(pitch) * t + 0.12 * sine(3 * t)) * Math.exp(-7 * t)
      );
    }
  }
  const melody = bar === 7 ? [12, 19, 24] : [12, 19, 24, 26, 19, 12];
  for (const [i, pitch] of melody.entries()) {
    const at = start + [0, 0.125, 0.25, 0.875, 1.25, 1.5][i]!;
    for (const delay of [0, 0.375]) {
      note(
        at + delay,
        0.83,
        (t) =>
          (delay ? 0.04 : 0.15) *
          sine(hz(pitch) * t + 0.38 * sine(hz(pitch) * 2 * t) * Math.exp(-18 * t)) *
          Math.exp(-7 * t)
      );
    }
  }
  note(start, 0.32, (t) => noise() * 0.13 * Math.exp(-15 * t));
}
const bytes = Buffer.alloc(44 + mix.length * 2);
bytes.write("RIFF");
bytes.write("WAVEfmt ", 8);
bytes.write("data", 36);
for (const [i, n] of [
  [4, bytes.length - 8],
  [16, 16],
  [24, rate],
  [28, rate * 2],
  [40, mix.length * 2],
] as const) {
  bytes.writeUInt32LE(n, i);
}
for (const [i, n] of [
  [20, 1],
  [22, 1],
  [32, 2],
  [34, 16],
] as const) {
  bytes.writeUInt16LE(n, i);
}
for (const [i, s] of mix.entries()) {
  bytes.writeInt16LE(Math.round(29_600 * Math.tanh(s * 1.35)), 44 + 2 * i);
}
mkdirSync("public", { recursive: true });
writeFileSync("public/beat.wav", bytes);

// A second, sparse 150 BPM score for the eight-second cut.
mix.fill(0);
seed = 21;
for (const beat of [0, 1.5, 2, 3, 4, 5, 6, 7, 8, 8.75, 9.5, 10, 12, 13.5, 14, 15.5]) {
  const start = beat * 0.4;
  const accent = beat % 2 === 0;
  note(
    start,
    0.44,
    (t) => (accent ? 0.71 : 0.34) * sine(48 * t + 2.9 * (1 - Math.exp(-46 * t))) * Math.exp(-11 * t)
  );
  note(start, 0.075, (t) => noise() * 0.23 * Math.exp(-62 * t));
  if (accent) {
    const pitch = [293.66, 440, 587.33, 659.26, 880, 220, 329.63, 440][beat / 2]!;
    for (const ratio of [0.25, 1, 1.501, 2.003]) {
      note(start, 1.35, (t) => 0.122 * sine(pitch * ratio * t) * Math.exp(-t * (ratio + 2.3)));
    }
  }
}
for (const beat of [4, 6, 8, 10, 14]) {
  let filtered = 0;
  note(beat * 0.4 - 0.22, 0.38, (t) => {
    filtered += 0.23 * (noise() - filtered);
    return filtered * 0.44 * Math.exp(-Math.abs(t - 0.22) * 20);
  });
}
for (const [i, pitch] of [587.33, 880, 1174.66].entries()) {
  note(
    6.15 + i * 0.073,
    1.6,
    (t) => 0.14 * sine(pitch * t + 0.16 * sine(2 * pitch * t)) * Math.exp(-3.9 * t)
  );
}
const fast = bytes.subarray(0, 44 + rate * 8 * 2);
fast.writeUInt32LE(fast.length - 8, 4);
fast.writeUInt32LE(fast.length - 44, 40);
for (const [i, s] of mix.subarray(0, rate * 8).entries()) {
  fast.writeInt16LE(Math.round(28_600 * Math.tanh(s * 1.35)), 44 + 2 * i);
}
writeFileSync("public/fast.wav", fast);
