import { stairStart, stairPeriod } from './gait.js';
import { marks, support, strides } from './flight-path.js';
const cache = new Map();
// Include each transient just once, even if the picture is held or skips frames.
export function cues(count) {
  if (cache.has(count)) return cache.get(count);
  const timeline = marks(count),
    events = [];
  const put = (at, clip, gain, rate = 1) => events.push({ at, clip, gain, rate });
  // Align the recorded shoe contact, not the leading air, with the camera's dip.
  strides.forEach((time, i) => {
    const rate = [0.94, 1, 0.95, 1.04, 0.99, 1.08, 1.04, 0.96][i];
    const j = [0, 1, 2, 3, 0, 3, 2, 1][i];
    put(time - [0.042, 0.04, 0.036, 0.036][j] / rate, 'stride' + j, 0.17 + 0.026 * i, rate);
  });
  timeline.forEach((time, i) => {
    const final = i === count,
      main = i === count - 1;
    if (i) {
      put(time - 0.012, final ? 'wood' : 'plant', final ? 0.46 : 0.34, [1, 0.97, 1.04, 0.93, 0.96][i]);
      put(time, 'weight', final ? 0.45 : main ? 0.32 : 0.24, final ? 0.8 : 0.94);
      if (final) put(time + 0.168, 'wood', 0.15, 1.16);
    }
    if (final) return;
    const off = time + (i ? support : 0);
    if (!i) put(off - 0.17, 'cloth', 0.069, 0.99);
    // The air cut crests just after toe-off; the longer rush falls behind it.
    put(off - 0.046, 'swish', main ? 0.54 : i ? 0.41 : 0.49, main ? 0.92 : [1.02, 1.08, 1, 0.98][i]);
    put(off + 0.038, 'push', main ? 0.142 : 0.099, main ? 0.84 : 1.03 - 0.04 * i);
  });
  events.sort((a, b) => a.at - b.at);
  cache.set(count, events);
  return events;
}
export function decode(ctx, b) {
  const bytes = atob(b.base64),
    frames = bytes.length / (2 * b.channels);
  const buffer = ctx.createBuffer(b.channels, frames, b.rate);
  for (let channel = 0; channel < b.channels; channel++) {
    const out = buffer.getChannelData(channel);
    for (let i = 0, j = channel * 2; i < frames; i++, j += b.channels * 2) {
      const v = bytes.charCodeAt(j) | (bytes.charCodeAt(j + 1) << 8);
      out[i] = (v >= 32768 ? v - 65536 : v) / 32768;
    }
  }
  return buffer;
}
export function windBus() {
  let ctx,
    master,
    bed,
    source,
    token = '',
    bank;
  function enable(target) {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    ctx = target || new AudioContext({ latencyHint: 'interactive' });
    bank = Object.fromEntries(Object.entries(FLIGHT_FX).map(([key, b]) => [key, decode(ctx, b)]));
  }
  function silence(at = ctx?.currentTime) {
    if (!master) return;
    master.gain.setTargetAtTime(0, at, 0.009);
    source.stop(at + 0.07);
    token = '';
    source = master = bed = null;
  }
  function start(at, key, t) {
    silence(at);
    token = key;
    master = ctx.createGain();
    master.connect(ctx.destination);
    bed = ctx.createGain();
    bed.gain.value = 0;
    bed.connect(master);
    source = ctx.createBufferSource();
    source.buffer = bank.air;
    source.loop = true;
    source.connect(bed);
    source.start(at, t % source.buffer.duration);
  }
  function sync(a, prev, amount, at = ctx?.currentTime) {
    if (!ctx) return;
    if (!a?.sound || a.id === 15 || (!a.playing && !a.helm)) {
      silence(at);
      return;
    }
    const key = a.id + '-' + a.n;
    if (key !== token || a.t < prev) start(at, key, a.t);
    const level = (a.flight ?? a.id === 1) ? 0.238 : 0.18;
    bed.gain.setTargetAtTime(level * amount * a.wind, at, 0.066);
    if (a.t <= prev) return;
    if (!(a.flight ?? a.id === 1)) {
      if (a.id === 4 || a.id === 5 || a.id === 8)
        for (let i = 0; i < (a.id === 4 ? 14 : a.id === 5 ? 7 : 5); i++) {
          const atStep = (a.id === 4 ? stairStart + i * stairPeriod : 0.59 + 0.407 * i) - 0.038;
          if (atStep > prev && atStep <= a.t) {
            const hit = ctx.createBufferSource(),
              gain = ctx.createGain();
            hit.buffer = bank['stride' + (i % 4)];
            hit.playbackRate.value = 0.85 + 0.05 * (i % 3);
            gain.gain.value = a.id === 5 ? 0.13 * (i > 11 ? 0.68 : 1) : 0.16;
            hit.connect(gain).connect(master);
            hit.start(at);
          }
        }
      return;
    }
    for (const cue of cues(a.n)) {
      if (cue.at <= prev || cue.at > a.t) continue;
      const hit = ctx.createBufferSource(),
        gain = ctx.createGain();
      hit.buffer = bank[cue.clip];
      hit.playbackRate.value = cue.rate;
      gain.gain.value = cue.gain;
      hit.connect(gain).connect(master);
      hit.start(at);
    }
  }
  return { enable, sync, silence };
}
