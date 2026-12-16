// A cycle spans two contacts. The supporting shoe travels back one step
// relative to the pelvis, cancelling the forward translation of the player.
import { strides } from './flight-path.js';
const { min, max, abs, PI, sin, cos, floor, hypot, exp } = Math;
const sat = (x) => max(0, min(1, x));
export const stairStart = 1.64,
  stairPeriod = 0.341;
export function leadPhase(t) {
  let i = 0;
  while (i < strides.length - 1 && t > strides[i + 1]) i++;
  return i + (t - strides[i]) / ((strides[i + 1] ?? 2.68) - strides[i]);
}
export function gait() {
  const g = {
    beat: 0.5,
    weight: 0,
    run: 0,
    slope: 0,
    step: 0.76,
    contacts: 0,
    third: false,
    owner: null,
  };
  g.update = (owner, x, y, z, heading, scale, dt, hit) => {
    g.heading = heading;
    if (!owner || owner !== g.owner || hypot(x - g.x, z - g.z) > scale) {
      Object.assign(g, { owner, x, y, z, beat: 0.5, weight: 0, run: 0, slope: 0, step: 0.76 });
      return;
    }
    const dx = x - g.x,
      dz = z - g.z,
      dy = y - g.y;
    Object.assign(g, { x, y, z });
    const travel = hypot(dx, dz) / scale,
      speed = travel / dt;
    const sign = dx * sin(heading) - dz * cos(heading) < 0 ? -1 : 1;
    const mix = 1 - exp(-dt * 13);
    g.weight += (sat(speed / 0.92) - g.weight) * mix;
    g.run += (sat((speed - 2.0) / 1.65) - g.run) * mix;
    g.slope += (max(-0.85, min(0.85, (sign * dy) / scale / max(travel, 0.001))) - g.slope) * mix;
    g.step = 0.76 + 0.435 * g.run;
    if (travel < 1e-6) return;
    const prev = g.beat;
    g.beat += (sign * travel) / g.step;
    if (floor(prev) !== floor(g.beat)) {
      hit(++g.contacts, g.run);
    }
  };
  return g;
}
export function poseLeg(t, weight, run, step, slope, upper, lower) {
  const u = t - 2 * floor(t / 2),
    s = max(0, u - 1);
  const swing = sin(PI * s) ** 2;
  // Feet have the same world velocity on either side of touchdown.
  const z = step * (0.5 - u + 2 * s * s * (3 - 2 * s)) * weight;
  const lift = (0.136 + 0.136 * run + 0.205 * abs(slope)) * swing * weight;
  const rise = (0.032 + 0.081 * run) * sin(PI * u) ** 2 * weight;
  const y = max(
    0.29,
    upper + lower - 0.027 - (0.061 + 0.11 * run) * weight + rise - lift - max(-0.15, slope * z),
  );
  const d = min(upper + lower - 0.0005, hypot(z, y));
  const line = Math.atan2(z, y),
    angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  return [
    line + angle(upper, lower),
    line - angle(lower, upper),
    -0.34 - 0.42 * swing + 0.135 * weight * cos(PI * u),
  ];
}
