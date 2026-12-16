import { wrap } from './river.js';

const { sin, cos, hypot, atan2, min, max, abs } = Math;
const smooth = (u) => ((u = max(0, min(1, u))), u * u * (3 - 2 * u));
const mix = (a, b, u) => a + (b - a) * u;

// Approach the swimmer's shoulder. Check the whole waterline footprint including
// the bow and the space in which the camera will lift clear of the gunwale.
export function callBlue(d, open) {
  const h = d.h;
  for (const a of [0, 0.61, -0.61, 1.27, -1.27, Math.PI]) {
    for (const side of [1, -1]) {
      const heading = h + a,
        s = sin(heading),
        c = cos(heading);
      const x = d.x + 2.58 * side * c + 1.07 * s,
        z = d.z + 2.58 * side * s - 1.07 * c;
      if (![-1.15, 0, 1, 2].every((t) => open({ x: x + s * t, z: z - c * t }, t > 1 ? 0.64 : 1.07)))
        continue;
      if (!open({ x: (d.x + x) * 0.5, z: (d.z + z) * 0.5 }, 0.63)) continue;
      const look = atan2(x - d.x, d.z - z);
      d.call = {
        x,
        z,
        h: wrap(heading),
        time: 0,
        side,
        look,
        ready: false,
        from: d.h,
        pitch: d.pitch,
        mount: 0,
      };
      d.speed = 0;
      return true;
    }
  }
  return false;
}

// The empty mount moves on the surface and uses the same collisions and wake
// as the ridden one. No change of player position on the call or on boarding.
export function follow(p, d, dt) {
  const q = d.call,
    dx = (q || d).x - p.x,
    dz = (q || d).z - p.z;
  const r = hypot(dx, dz),
    gap = q ? 0 : 6.65;
  let course = r > 0.002 ? atan2(dx, -dz) : p.h;
  if (q) {
    const side = q.side * (cos(q.h) * (p.x - d.x) + sin(q.h) * (p.z - d.z));
    const behind = cos(q.h) * (p.z - d.z) - sin(q.h) * (p.x - d.x);
    if (behind > 1.1 && side < 1.9) {
      course = atan2(dx - sin(q.h) * 2.4, -dz - cos(q.h) * 2.4);
    }
  }
  const desired = q
    ? mix(q.h, q.h + wrap(course - q.h), smooth((r - 0.35) / 3.35))
    : r > gap
      ? course
      : p.h;
  const delta = wrap(desired - p.h);
  const turn = max(-1.52, min(1.52, delta * 3.9));
  p.turn += (turn - p.turn) * -Math.expm1(-dt * 8.4);
  p.h = wrap(p.h + p.turn * dt);
  const speed = min(q ? 4.35 : 8.2, max(0, r - gap) * (q ? 2.42 : 1.8));
  p.speed += (speed - p.speed) * -Math.expm1(-dt * 6.7);
  const dist = min(max(0, r - gap), p.speed * dt);
  p.x += sin(course) * dist;
  p.z -= cos(course) * dist;
  p.drift = p.helm = 0;
}

export function boardingView(d, p, dt) {
  const q = d.call;
  q.time += dt;
  if (!q.mount) {
    const u = smooth(q.time / 1.97);
    d.h = q.from + wrap(q.look - q.from) * u;
    d.pitch = mix(q.pitch, 0.112, u);
    q.ready =
      q.time > 1.96 &&
      hypot(q.x - p.x, q.z - p.z) < 0.24 &&
      abs(wrap(p.h - q.h)) < 0.16 &&
      p.speed < 0.6;
    return false;
  }
  q.mount += dt;
  const t = min(1, q.mount / 2.12),
    reach = smooth(t / 0.26),
    across = smooth((t - 0.28) / 0.66),
    sit = smooth((t - 0.67) / 0.33);
  const slide = reach * 0.26 + across * 0.74,
    face = smooth((t - 0.31) / 0.69);
  d.x = mix(q.sx, p.x + 0.34 * sin(p.h), slide);
  d.z = mix(q.sz, p.z - 0.34 * cos(p.h), slide);
  d.y = 0.81 + 2.56 * smooth((t - 0.075) / 0.63) - 0.21 * sit;
  d.h = q.look + wrap(p.h - q.look) * face;
  d.pitch = 0.112 - 0.48 * smooth(t / 0.59) + 0.231 * smooth((t - 0.59) / 0.41);
  d.fov = mix(q.fov, 76, smooth(t));
  return t === 1;
}
