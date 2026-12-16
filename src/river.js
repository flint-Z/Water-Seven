import { blocks, nearest, north, walkPier, berths, berthNear, yardX, yardZ, cape } from './plan.js';
// X east, Z south. Heading 0 travels north (-Z), positive turns right.
const { sin, cos, abs, hypot, PI, min, max } = Math;
export const clamp = (x, a, b) => max(a, min(x, b));
export const wrap = (x) => Math.atan2(sin(x), cos(x));
export const stops = [
  { name: '花窗码头', x: -8.35, z: -32.4 },
  { name: '东市果铺', x: 3.62, z: -52.65 },
  { name: '钟楼邮局', x: -2.95, z: -74.5 },
  { name: '南港栈桥', x: 4.7, z: -10.4 },
];
// Solid shore footprints, including landing stages and mooring piles.
export const walls = [
  ...cape.map(([x, z, r]) => [x - r * 0.86, x + r * 0.86, z - r * 0.86, z + r * 0.86]),
  [yardX - 49, yardX + 49, yardZ - 26, yardZ + 90],
  [yardX + 49, yardX + 53, yardZ + 49, yardZ + 55],
  ...berths
    .filter((b) => b.o)
    .map(({ x, z, nx, nz, run }) => [
      x + Math.min(0, nx * run) - 1.35 * Math.abs(nz),
      x + Math.max(0, nx * run) + 1.35 * Math.abs(nz),
      z + Math.min(0, nz * run) - 1.35 * Math.abs(nx),
      z + Math.max(0, nz * run) + 1.35 * Math.abs(nx),
    ]),
  ...blocks.map((o) => o.bounds),
  [-23, -12, -89.2, -5.61],
  [14.1, 25, -89.2, -5.61],
  [-5.33, 6.67, -6.06, 3.92],
  [-23, -4.4, -89.2, -79],
  [4.4, 25, -89.2, -79],
  [7.69, 20, -88, -26.03],
  [11.6, 18, -26.4, -22.72],
  [-16, -10.89, -44, -37.47],
  [-20, -6.92, -49, -44.2],
  [-20, -6.41, -88, -47.7],
  [6.12, 20, -87, -50.05],
  [-12.1, -11.13, -34.4, -30.4],
  [5.74, 7.9, -55, -50.65],
  [-8.9, -4.72, -79.1, -77.6],
  [2.05, 6.29, -8.53, -5.97],
];
const rings = [
  // centre and radii, period, phase in turns
  [-0.6, -21.94, 7.06, 4.02, 36, 0.06],
  [-0.6, -21.94, 7.06, 4.02, 36, 0.51],
  [-1.22, -36.81, 5.6, 6.53, 45, 0.34],
  [-1.22, -36.81, 5.6, 6.53, 45, 0.84],
  [-0.32, -52.12, 2.51, 4.73, 29, 0.49],
  [0, -66.01, 3.03, 5.29, 33, 0.29],
  [0, -66.01, 3.03, 5.29, 33, 0.79],
];
// Canal ferries use separate, offset return lanes away from the arch.
export const ferries = [];
for (const [x, z, lane, span] of [
  [-179, -52, 2.32, 86],
  [-129, -31, 2.88, 112],
  [-71.5, -32, 2.4, 111],
  [-28.5, -31, 2.51, 112],
  [31, -30, 2.56, 114],
  [86.5, -32, 2.67, 113],
  [147, -31, 3.08, 112],
  [200, -49, 2.62, 89],
  [-2, 84, 182, 7],
]) {
  if (!span) continue;
  let count = span > 100 ? 5 : 4;
  for (let i = 0; i < count; i++)
    ferries.push([x, z, lane, span, Math.max(span, lane) * 1.34, i / count + 0.03]);
}
function pose(p) {
  const [x, z, rx, rz, period] = p.path;
  const u = p.phase * 2 * PI;
  p.x = x + rx * cos(u);
  p.z = z + rz * sin(u);
  p.h = Math.atan2(-rx * sin(u), -rz * cos(u));
  p.turn = clamp(
    (2 * PI * rx * rz) / (period * (rx * rx * sin(u) ** 2 + rz * rz * cos(u) ** 2)),
    0,
    0.9,
  );
  p.speed = ((2 * PI) / period) * hypot(rx * sin(u), rz * cos(u));
}
function boat(s) {
  return {
    x: 0,
    z: -13.35,
    h: 0,
    s,
    speed: 0,
    turn: 0,
    helm: 0,
    drift: 0,
    trail: new Float32Array(24),
    age: 0.16,
  };
}
function trail(p, dt, fresh = false) {
  const x = p.x - 1.21 * p.s * sin(p.h),
    z = p.z + 1.21 * p.s * cos(p.h),
    a = p.trail;
  if (fresh)
    for (let j = 0; j < 8; j++) {
      a[j * 3] = x;
      a[j * 3 + 1] = z;
      a[j * 3 + 2] = 8;
    }
  p.age += dt;
  if (p.age > 0.329 || hypot(x - a[3], z - a[4]) > 2.08) {
    a.copyWithin(6, 3, 21);
    a[3] = a[0];
    a[4] = a[1];
    a[5] = 0;
    p.age = 0;
  }
  a[0] = x;
  a[1] = z;
  a[2] = 0;
  for (let k = 5; k < 24; k += 3) a[k] += dt;
}
export function clearance(x, z, r) {
  for (let i = 0; i < walls.length; i++) {
    let [l, b, n, s] = walls[i],
      dx = x - clamp(x, l, b),
      dz = z - clamp(z, n, s);
    if (dx * dx + dz * dz < r * r) return false;
  }
  return true;
}
function hull(p, cb) {
  const f = sin(p.h) * p.s,
    g = -cos(p.h) * p.s;
  for (let i = 0; i < 4; i++) {
    const d = i === 0 ? -1.12 : i === 1 ? 0 : i === 2 ? 0.99 : 1.94;
    cb(p.x + d * f, p.z + d * g, (i === 0 ? 0.785 : i === 1 ? 0.947 : i === 2 ? 0.76 : 0.428) * p.s);
  }
}
function separate(game) {
  const p = game.player;
  let hit = false;
  function push(dx, dz, r) {
    if (dx * dx + dz * dz >= r * r) return;
    const d = hypot(dx, dz);
    if (d < 1e-6) return;
    p.x += dx * (r / d - 1);
    p.z += dz * (r / d - 1);
    hit = true;
  }
  for (let k = 0; k < 4; k++) {
    let ox = p.x,
      oz = p.z;
    hull(p, (x, z, r) => {
      for (const [l, b, n, s] of walls)
        if (x > l - 1.15 && x < b + 1.15 && z > n - 1.15 && z < s + 1.15)
          push(x - clamp(x, l, b), z - clamp(z, n, s), r + 0.095);
      for (let o of game.traffic)
        if (o.distance < 5) hull(o, (bx, bz, br) => push(x - bx, z - bz, r + br + 0.083));
      for (let j = 1; j < game.fleet.length; j++) {
        const o = game.fleet[j];
        if (abs(x - o.x) > 4 || abs(z - o.z) > 4) continue;
        hull(o, (bx, bz, br) => push(x - bx, z - bz, r + br + 0.083));
      }
    });
    if (abs(p.x - ox) + abs(p.z - oz) < 0.00002) break;
  }
  if (hit) {
    p.speed *= 0.93;
    game.contact = 0.43;
  }
}
export class River {
  constructor() {
    this.reset();
  }
  reset() {
    this.player = boat(0.96);
    this.foot = null;
    this.lookout = true;
    Object.assign(this.player, { x: -3.76, z: -14.97, h: 0.55 });
    this.fleet = [this.player];
    rings.forEach((path, i) => {
      const p = boat([0.92, 0.78, 0.78, 0.79, 0.69, 0.75, 0.68][i]);
      p.path = path;
      p.phase = path[5];
      pose(p);
      this.fleet.push(p);
    });
    this.ferries = ferries.map((path, i) => {
      const p = boat(0.78 + 0.069 * (i % 4));
      p.id = i;
      p.path = path;
      p.phase = path[5];
      pose(p);
      return p;
    });
    for (const p of [...this.fleet, ...this.ferries]) trail(p, 0, true);
    this.traffic = [];
    this.time = 0;
    this.elapsed = 0;
    this.stage = -1;
    this.dwell = 0;
    this.moving = false;
    this.contact = 0;
  }
  place(x, z, h) {
    Object.assign(this.player, { x, z, h, speed: 0, turn: 0, helm: 0, drift: 0 });
    this.contact = 0;
    this.lookout = false;
    this.foot = null;
    trail(this.player, 0, true);
  }
  landing() {
    const { q, ready } = berthNear(this.foot || this.player);
    if (!ready) return false;
    const line = Math.PI / 2 - q.a;
    const facing = wrap(line + (cos(line - this.player.h) < 0 ? Math.PI : 0));
    if (this.foot) {
      this.place(q.bx, q.bz, facing);
      return true;
    }
    const { x, z, nx, nz, run, a, o, bx, bz } = q;
    Object.assign(this.player, { x: bx, z: bz, h: facing, speed: 0, turn: 0, helm: 0, drift: 0 });
    trail(this.player, 0, true);
    this.foot = { berth: q, o, x: x + nx * (run - 0.12), z: z + nz * (run - 0.12), h: -a, v: 0 };
    walkPier(this.foot, 0, 0);
    return true;
  }
  get target() {
    return stops[this.stage];
  }
  get dist() {
    const q = this.target;
    return q ? hypot(q.x - this.player.x, q.z - this.player.z) : Infinity;
  }
  start() {
    this.lookout = false;
    this.stage = 0;
    this.dwell = 0;
    this.elapsed = 0;
  }
  step(dt, thrust, steer, brake, boost, guide = null) {
    if (dt <= 0) return;
    const p = this.player;
    this.time += dt;
    this.contact = max(0, this.contact - dt);
    if (this.lookout && thrust > 0) this.player.h = 0.105;
    if (thrust || steer) {
      this.moving = true;
      this.lookout = false;
    }
    if (this.target) this.elapsed += dt;
    if (this.foot) {
      const f = this.foot,
        o = f.o;
      f.h = wrap(f.h + dt * steer * 2.17);
      if (thrust * f.v < 0) f.v = 0;
      f.v +=
        ((brake ? 0 : thrust * (boost ? 3.82 : 1.66) * (thrust < 0 ? 0.73 : 1)) - f.v) *
        (1 - Math.exp(-dt * (brake ? 42 : 14)));
      if (!thrust && Math.abs(f.v) < 0.015) f.v = 0;
      walkPier(f, sin(f.h) * f.v * dt, -cos(f.h) * f.v * dt);
      thrust = steer = 0;
      brake = true;
    }
    if (guide) guide(p, this.diver, dt);
    else {
      let desired = brake
        ? 0
        : thrust > 0
          ? (boost ? (abs(p.x) < 26 && p.z > -91 && p.z < 10 ? 7.5 : 18.9) : 6.05) * thrust
          : thrust * 2.9;
      // The reins take up first, then the hull yaws. Limit the side load at speed.
      const response = steer && steer * p.helm >= 0 ? 8.6 : 13.8;
      p.helm += (steer - p.helm) * -Math.expm1(-response * dt);
      const v = abs(p.speed),
        drive = clamp(v / 5.7, 0, 1);
      const rate = 1.29 / Math.sqrt(1 + 0.027 * v * v);
      const oldTurn = p.turn;
      p.turn += (p.helm * rate - p.turn) * -Math.expm1(-dt * (steer ? 6.9 : 9.6));
      const halfYaw = (oldTurn + p.turn) * dt * 0.25;
      desired *= 1 - 0.15 * p.helm * p.helm * drive;
      const oldSpeed = p.speed;
      p.speed +=
        (desired - p.speed) *
        -Math.expm1(-dt * (brake ? 7.9 : !thrust ? 1.14 : thrust * p.speed < 0 ? 3.1 : 1.48));
      // The track follows the bow with a few degrees of slip, without sideways movement at rest.
      p.drift += (drive * p.turn * 0.093 - p.drift) * -Math.expm1(-dt * 8.2);
      const course = p.h + halfYaw - p.drift,
        ds = (p.speed + oldSpeed) * dt * 0.5;
      p.h = wrap(p.h + 2 * halfYaw);
      p.x += sin(course) * ds;
      p.z -= cos(course) * ds;
    }
    for (let i = 1; i < this.fleet.length; i++) {
      const o = this.fleet[i],
        dx = p.x - o.x,
        dz = p.z - o.z;
      // Slow the whole lane together so that following boats keep their distance.
      const peer =
        i === 1 || i === 3 || i === 6 ? this.fleet[i + 1] : i === 5 ? null : this.fleet[i - 1];
      const near = peer ? min(hypot(peer.x - p.x, peer.z - p.z), hypot(dx, dz)) : hypot(dx, dz);
      const rate = clamp((near - 2) / 2.7, 0.72, 1);
      o.next = (dt * rate) / o.path[4];
    }
    for (let i = 1; i < this.fleet.length; i++) {
      const o = this.fleet[i];
      o.phase = (o.phase + o.next) % 1;
      pose(o);
      o.speed *= (o.next * o.path[4]) / dt;
    }
    this.traffic.length = 0;
    for (let o of this.ferries) {
      o.phase = (o.phase + dt / o.path[4]) % 1;
      pose(o);
      o.distance = hypot(p.x - o.x, p.z - o.z);
      this.traffic.push(o);
      if (o.distance < 124) trail(o, dt);
    }
    this.traffic.sort((a, b) => a.distance - b.distance);
    if (!this.foot) separate(this);
    // The open sea has no circular perimeter.
    if (this.coast) this.coast(p);
    for (const o of this.fleet) trail(o, dt);
    if (this.target) {
      this.dwell = this.dist <= 2.87 && abs(p.speed) < 1.32 ? this.dwell + dt : 0;
      if (this.dwell >= 0.48) {
        this.stage++;
        this.dwell = 0;
      }
    }
  }
}
