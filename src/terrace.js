// Metres in terrace coordinates. The masonry and controls share the same footprints.
import { clamp, wrap } from './river.js';
const { PI, sin, cos, abs, hypot, round, min, max } = Math;
export const step = PI / 4,
  half = step / 2,
  top = (d) => 108.7 - 14.72 * (d - 1);
export const depth = 14.72,
  outer = 2.3,
  inner = 12.73;
export const center = [0, ...[1, 2, 3, 4, 5].map((i) => top(i) - outer), 23.2];
export const heights = [0, 29.96, 38.11, 46.26, 54.41, 62.56, 75.9];
export const gateWidth = 2.62,
  alleyWidth = 1.53;
export function plan(d, a, r) {
  const R = top(d),
    u = R - r,
    angle = wrap(8 * a) / 8;
  const lane = abs(angle) * (R - 7.45),
    alley = (half - abs(angle)) * (R - 7.45);
  return { R, u, lane, alley, angle, side: u < 7.45 ? 1 : -1 };
}
export function afloat(d, a, r, m = 0.56) {
  const { u, lane } = plan(d, a, r);
  return u > 0.5 + m && u < 14.6 - m && (u < 4.05 - m || u > 10.85 + m || lane < gateWidth - m);
}
export function onLand(d, a, r) {
  const { u, lane, alley } = plan(d, a, r);
  if (alley < 1.04) return u >= 3.97 && u <= 10.93;
  if (u < 4.45 || u > 10.45) return false;
  if (loggia(d, a)) return true;
  if (lane < gateWidth) return abs(u - 5.14) < 0.61 || abs(u - 9.76) < 0.61;
  return u < 5.46 || u > 9.44 || alley < alleyWidth - 0.19;
}
export function pavement(d, a, r) {
  const { lane, alley, u } = plan(d, a, r);
  if (alley < 1.24) return 0.58 - 0.39 * clamp((abs(u - 7.45) - 2.5) / 0.91, 0, 1);
  return 0.58 + 1.62 * Math.max(0, 1 - (lane / 4.48) ** 2);
}
export function crossStreet(s, dt, steer) {
  let { deck: d, a, r, v, h, walk } = s,
    R = top(d);
  const dx = dt * v * sin(h),
    dz = -dt * v * cos(h);
  const x = r * sin(a) + dx,
    z = r * cos(a) + dz;
  const b = a + wrap(Math.atan2(x, z) - a),
    q = hypot(x, z);
  const valid = walk ? onLand : afloat;
  if (valid(d, b, q)) {
    s.a = b;
    s.r = q;
  } else if (valid(d, b, r)) s.a = b;
  else if (valid(d, a, q)) s.r = q;
  const { u, lane, side, angle, alley } = plan(d, s.a, s.r);
  // Hold the chosen heading through junctions. No change to the helm during a manual turn.
  if (!steer && abs(v) > 0.2) {
    const heading = wrap(h + s.a),
      radial = Math.abs(sin(heading)) < 0.44;
    let axis = PI / 2 - s.a;
    if (radial && (walk ? alley < alleyWidth || loggia(d, s.a) : lane < gateWidth)) axis = -s.a;
    const err = wrap(axis - h),
      near = abs(err) > PI / 2 ? wrap(err - PI) : err;
    if (abs(near) < 0.44) {
      s.h = wrap(h + a - s.a + near * (1 - Math.exp(-dt * 3)));
      if (radial && !(walk && loggia(d, s.a))) {
        const target = walk ? (angle > 0 ? half : -half) : 0;
        const v2 = s.a + (target - angle) * min(1, dt * 2.85);
        if (valid(d, v2, s.r)) s.a = v2;
      }
    }
  }
}
export function dock(s) {
  if (!s.deck || s.deck === 6 || s.lift || s.overview) return false;
  const { u, R, angle, alley } = plan(s.deck, s.a, s.r);
  const b = s.a - angle + (angle < 0 ? -half : half),
    outside = u < 7.45;
  s.v = s.turn = 0;
  if (!s.walk) {
    const depth = outside ? outer : inner;
    s.pilot = {
      moor: true,
      points: [
        [s.a, depth],
        [b, depth],
        [b, outside ? 3.24 : 11.66],
      ],
    };
  } else {
    if (!s.berth) return false;
    const { a, r } = s.berth,
      exit = outside ? 5.14 : 9.76,
      entry = R - r < 7.45 ? 5.14 : 9.76;
    const end = s.a + wrap(a - s.a);
    s.pilot = {
      moor: true,
      points: [
        [s.a, exit],
        [end, exit],
        [end, entry],
        [end, entry === 5.14 ? 4.07 : 10.83],
      ],
    };
  }
  return true;
}
function transfer(s) {
  const R = top(s.deck);
  if (s.walk) {
    Object.assign(s, s.berth, { walk: false, berth: null });
  } else {
    const outer = s.r > R - 7.45;
    s.berth = { a: s.a, r: s.r, h: PI / 2 - s.a };
    s.walk = true;
    s.r = R - (outer ? 4.07 : 10.83);
    s.h = (outer ? 0 : PI) - s.a;
  }
  s.theta = s.h;
  s.pilot = null;
  s.turn = s.v = 0;
}

// Assist with the nearest junction only. The same collision tests apply throughout.
export function approach(s) {
  if (s.deck < 1 || s.deck > 5 || s.lift || s.overview) return;
  if (s.pilot) {
    s.pilot = null;
    s.v = 0;
    return;
  }
  const { R, u, lane, alley } = plan(s.deck, s.a, s.r);
  const offset = s.walk ? half : 0,
    b = offset + round((s.a - offset) / step) * step;
  const A = s.walk ? 5.14 : outer,
    B = s.walk ? 9.76 : inner;
  const start = u < 7.45 ? A : B;
  const end = start === A ? B : A;
  const radialHeading = end > start ? 0 : PI;
  const cross = s.walk ? alley < alleyWidth - 0.2 : lane < gateWidth - 0.56;
  s.pilot = {
    b,
    radialHeading,
    points: cross
      ? [
          [b, u],
          [b, end],
        ]
      : [
          [s.a, start],
          [b, start],
          [b, end],
        ],
  };
  s.turn = s.v = 0;
}
export function guide(s, dt) {
  const p = s.pilot;
  if (!p) return;
  if (!p.points.length) {
    if (p.moor) {
      transfer(s);
      return;
    }
    const e = wrap(PI / 2 - s.a - s.h);
    s.h = wrap(s.h + clamp(e, -dt * 3.25, dt * 3.25));
    s.turn = s.v = 0;
    if (abs(e) < 0.04) s.pilot = null;
    return;
  }
  let [a, u] = p.points[0],
    R = top(s.deck);
  let radial = R - u - s.r,
    along = (a - s.a) * s.r;
  const distance = hypot(radial, along);
  if (distance < 0.014) {
    s.a = a;
    s.r = R - u;
    s.v = 0;
    p.points.shift();
    return;
  }
  const theta = Math.atan2(along, -radial) - s.a;
  const error = wrap(theta - s.h);
  s.turn = clamp(error * 5.1, -3, 3);
  s.h = wrap(s.h + clamp(error, -dt * 3.25, dt * 3.25));
  s.v = abs(error) > 0.22 ? 0 : min(s.walk ? 1.85 : 6.4, distance / dt);
  const f = (s.v * dt) / distance;
  const a2 = s.a + f * (a - s.a),
    r2 = s.r + radial * f;
  if (!(s.walk ? onLand : afloat)(s.deck, a2, r2)) {
    s.pilot = null;
    s.v = 0;
    return;
  }
  s.a = a2;
  s.r = r2;
}

// Identical angular subdivision for shop construction and roof contacts.
export function shopGrid(d) {
  const R = top(d),
    M = R - 7.45,
    span = M * half - gateWidth - alleyWidth - 0.39;
  const num = Math.max(1, Math.floor(span / 4.33)),
    cell = span / num;
  return { num, cell, angle: (mid, s, k) => mid + (s * (alleyWidth + 0.09 + (k + 0.5) * cell)) / M };
}

export function loggia(d, a) {
  if (d < 1 || d > 5) return false;
  const grid = shopGrid(d),
    mid = (Math.floor(a / step) + 0.5) * step;
  return Math.abs(a - grid.angle(mid, -1, Math.floor(grid.num / 2))) * (top(d) - 7.45) < 1.02;
}
