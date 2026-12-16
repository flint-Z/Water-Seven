import { repair, onPier } from './meetings.js';
// One coordinate system for all navigable sea-level waterways. Metres, north is -Z.
export const north = 430,
  limit = 860,
  scale = 2.4;
// Cancel the island atlas and carriage node scales at sea level.
export const coachScale = 0.89,
  railScale = 1 / (scale * coachScale);
export const neighborhoods = [
  '柠檬港',
  '蓝瓷巷',
  '钟楼市集',
  '织帆街',
  '玫瑰花岛',
  '白塔港',
  '灯火渔市',
  '海风书院',
];
export const blocks = [],
  bridges = [];
function block(id, bounds, theme, kind = '') {
  const [l, r, n, s] = bounds;
  blocks.push({
    id,
    l,
    r,
    n,
    s,
    theme,
    kind,
    x: (l + r) / 2,
    z: (n + s) / 2,
    w: r - l,
    d: s - n,
    bounds,
  });
}
// A dense port apron facing the canal gates. Leave the original arch basin open in the centre.
const cols = [
  [-235, -184],
  [-174, -136],
  [-122, -77],
  [-66, -34],
  [-23, 25],
  [37, 81],
  [92, 141],
  [154, 194],
  [206, 242],
];
for (let i = 0; i < 9; i++) {
  const [l, r] = cols[i],
    edge = Math.abs(4 - i);
  const theme = [5, 3, 0, 4, 2, 1, 7, 6, 5][i];
  if (i !== 4) {
    block(i, [l, r, -113 - (edge > 1 ? 9 : 0), -54], theme, i === 1 || i === 6 ? 'tower' : '');
    block(10 + i, [l, r, -43, 3], theme, i === 0 || i === 8 ? 'beacon' : i === 3 ? 'garden' : '');
  }
  if (edge < 4)
    block(
      20 + i,
      [l, r, 15, edge === 3 ? 46 : edge === 2 ? 57 : 65],
      theme,
      i === 4 ? 'tower' : i === 6 ? 'garden' : '',
    );
}
for (const A of blocks)
  for (const k of [1, 10]) {
    const B = blocks.find((o) => o.id === A.id + k);
    if (!B) continue;
    const across = k === 1;
    if (across && A.id % 10 === 8) continue;
    const x = across ? (A.r + B.l) / 2 : A.x,
      z = across ? A.z : (A.s + B.n) / 2;
    bridges.push({
      A,
      B,
      x,
      z,
      span: across ? B.l - A.r : B.n - A.s,
      yaw: across ? 0 : Math.PI / 2,
      shade: A.theme,
    });
  }
export const gates = [
  ['拱桥水街', -3.76, -14.97, 0.55],
  ['柠檬港', -129, 1, 0],
  ['蓝瓷巷', 86.5, 34, 0],
  ['钟楼市集', 31, -13, 0],
  ['织帆街', -179, -24, 0],
  ['玫瑰花岛', -71, 42, 0],
  ['白塔港', -179, -71, 0],
  ['灯火渔市', 147, -12, 0],
  ['海风书院', 86.5, -79, 0],
];
export const nearest = (x, z) =>
  blocks.reduce(
    (best, o) => {
      let X = Math.max(o.l, Math.min(x, o.r)),
        Z = Math.max(o.n, Math.min(z, o.s)),
        d = Math.hypot(X - x, Z - z);
      return d < best.d ? { o, d, X, Z } : best;
    },
    { d: Infinity },
  );

// The steps run parallel to the bank, meeting the vaulted span at its crown.
export function floorAt(x, z) {
  for (const b of bridges) {
    let u = Math.abs(b.yaw ? z - b.z : x - b.x),
      v = Math.abs(b.yaw ? x - b.x : z - b.z),
      r = b.span / 2;
    if (u > r + 2.55 || v > 9.45) continue;
    if (u <= r && v < 1.66) return 6.44 + 2.71 * (1 - (u / r) ** 2);
    if (u >= r) return 1.98 + 4.46 * Math.min(1, (9.45 - v) / 7.55);
  }
  return 1.98;
}
export function stepQuay(f, dx, dz) {
  const valid = (x, z) => {
    if (f.o?.id === 12 && z < -9.5 && z > -31) {
      // Slide around solid props, while leaving the narrowest route unobstructed.
      if (z > -17.5 && z < -10.1 && x > -101.42) return false;
      for (const pz of [-11.09, -12.45, -13.81, -14.74, -24.15])
        if (Math.hypot(z - pz, x + 101.52) < 0.54) return false;
      if (z > -12.21 && x < -104.95) return false;
      if (z < -16.99 && z > -20.41 && x < -105.51) return false;
    }
    for (let b of bridges) {
      const u = b.yaw ? z - b.z : x - b.x,
        v = b.yaw ? x - b.x : z - b.z;
      if (Math.abs(u) <= b.span / 2 + 2.1 && Math.abs(v) < 1.52) {
        f.o = u > 0 ? b.B : b.A;
        return true;
      }
    }
    let o = f.o;
    if (x < o.l + 0.64 || x > o.r - 0.64 || z < o.n + 0.64 || z > o.s - 0.64) return false;
    return inMarket(o, x, z) || x <= o.l + 2.1 || x >= o.r - 2.1 || z <= o.n + 2.1 || z >= o.s - 2.1;
  };
  if (valid(f.x + dx, f.z)) f.x += dx;
  if (valid(f.x, f.z + dz)) f.z += dz;
  f.y = floorAt(f.x, f.z);
}

// All landing anchors point out of the wall, towards navigable water.
export const yardX = 400,
  yardZ = -772;
gates.push(['弗兰奇之家', yardX + 74, yardZ + 52, -Math.PI / 2]);
import { islands } from './outskirts.js';
for (const [i, [source, x, z, tall]] of islands.entries()) {
  const o = blocks.find((b) => b.id === source);
  block(200 + i, [x - o.w / 2, x + o.w / 2, z - o.d / 2, z + o.d / 2], o.theme, o.kind);
  Object.assign(blocks.at(-1), { source, tall });
}
// Join neighbouring quays on their real edges, with clearance for the canal traffic below.
for (const A of blocks.filter((q) => q.id >= 200))
  for (const B of blocks.filter((q) => q.id > A.id)) {
    const xgap = B.l - A.r,
      zgap = B.n - A.s;
    if (xgap >= 7 && xgap < 23 && Math.abs(A.z - B.z) < 12 && A.id % 4 !== 2)
      bridges.push({ A, B, x: (A.r + B.l) / 2, z: (A.z + B.z) / 2, span: xgap, yaw: 0, shade: A.theme });
    else if (zgap >= 7 && zgap < 21 && Math.abs(A.x - B.x) < 15 && A.id % 3 !== 2)
      bridges.push({
        A,
        B,
        x: (A.x + B.x) / 2,
        z: (A.s + B.n) / 2,
        span: zgap,
        yaw: Math.PI / 2,
        shade: A.theme,
      });
  }
export const berths = [];
export function berthIndex(L) {
  return Math.floor(L / 2.94) - 2;
}
function landing(id, o, x, z, a, run, rise, base = 0.43) {
  const nx = Math.round(Math.sin(a)),
    nz = Math.round(Math.cos(a));
  const bx = x + nx * (run + 1.27),
    bz = z + nz * (run + 1.27);
  const q = { id, o, x, z, nx, nz, bx, bz, a, run, rise, base };
  berths.push(q);
  return q;
}
for (const o of blocks)
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2,
      L = k % 2 ? o.d : o.w,
      r = (k % 2 ? o.w : o.d) / 2;
    const u = ((berthIndex(L) + 0.5) * L) / Math.floor(L / 2.94) - L / 2;
    landing(
      '石阶码头',
      o,
      o.x + r * Math.sin(a) + u * Math.cos(a),
      o.z + r * Math.cos(a) - u * Math.sin(a),
      a,
      1.26,
      1.98,
    );
  }
landing('花窗码头', null, -12.82, -32.4, Math.PI / 2, 2.9, 0.556, 0.556);
landing('南港栈桥', null, 4.12, -6.06, Math.PI, 2.46, 2.24, 0.56);
landing('东岸长阶', null, 13.39, -29.58, 0, 6.62, 3.35, 0.08);
landing('拆船码头', null, yardX + 49, yardZ + 52, Math.PI / 2, 4, 1.72, 0.48);
export function berthNear(p) {
  const f = p.berth;
  let best = null,
    d = Infinity;
  for (const q of f && !f.o ? [f] : berths) {
    if (f && f.o && q !== f && q.o !== p.o) continue;
    const away = (p.x - q.x) * q.nx + (p.z - q.z) * q.nz;
    if (!f && away < q.run - 0.25) continue;
    const len = Math.hypot(p.x - q.bx, p.z - q.bz);
    if (len < d) {
      best = q;
      d = len;
    }
  }
  return {
    q: best,
    d,
    ready: f ? d < (f.id === '花窗码头' ? 4.5 : 2.59) : d < 3.25 && Math.abs(p.speed) < 3.2,
  };
}
function walkPier(f, dx, dz) {
  if (f.o) {
    const q = berthNear(f).q;
    if (q?.o === f.o && Math.hypot(f.x - q.x, f.z - q.z) < 2.4) f.berth = q;
  }
  const b = f.berth;
  const valid = (x, z) => {
    let run = (x - b.x) * b.nx + (z - b.z) * b.nz,
      offset = Math.abs((x - b.x) * b.nz - (z - b.z) * b.nx);
    if (offset < 1.03 && run <= b.run && run >= -0.92) return true;
    if (b.o) return false;
    if (b.id === '南港栈桥')
      return x > -4.85 && x < 6.19 && z > -5.57 && z < 3.35 && (z < 1.04 || Math.abs(x - 0.67) > 2.99);
    if (b.id === '东岸长阶')
      return x > 8.12 && x < 14.67 && z > -31.16 && z < -26.55 && (x < 11.46 || z < -29.58);
    const X = Math.abs(x - yardX),
      Z = z - yardZ;
    if (onPier(f)) {
      const A = x - yardX;
      if (Math.abs(A - repair.benchX) < 0.71 && Math.abs(Z - repair.benchZ) < 1.27) return false;
      if (Math.hypot(A - 2.58, Z - 12.06) < 0.52 || Math.hypot(A - 2.73, Z - 8.86) < 0.58) return false;
    }
    if (Math.abs(x - yardX - 3.6) < 0.98 && Math.abs(Z + 3) < 0.75) return false;
    return (
      (Z > 6.9 && Z < 74.4 && X < 48.56 && !(X > 17 && Z < 12)) ||
      (Z > 2.65 && Z < 7.2 && X < 3.22) ||
      (Z <= 3.2 && Z > -14.9 && X < 10.1 && !(X > 5.9 && Z < 0.2) && !(Z < -8.1 && X < 4.2))
    );
  };
  if (valid(f.x + dx, f.z)) f.x += dx;
  else if (b.o) stepQuay(f, dx, 0);
  if (valid(f.x, f.z + dz)) f.z += dz;
  else if (b.o) stepQuay(f, 0, dz);
  const run = (f.x - b.x) * b.nx + (f.z - b.z) * b.nz;
  f.y =
    (!b.o || f.o === b.o) &&
    run > 0 &&
    run <= b.run + 0.1 &&
    Math.abs((f.x - b.x) * b.nz - (f.z - b.z) * b.nx) < 1.1
      ? b.rise - (b.rise - b.base) * Math.min(1, run / (b.run * (b.id === '拆船码头' ? 0.72 : 1)))
      : b.o
        ? floorAt(f.x, f.z)
        : onPier(f) && f.z - yardZ < 3.87
          ? 1.763
          : b.rise;
}
export { walkPier };

// The stone mole joins the yard to the northeast side of the city.
export const cape = Array.from({ length: 26 }, (_, i) => {
  const f = i / 25;
  return [
    yardX - 44 - 174 * f,
    yardZ - 9 + 179 * f - 22 * Math.sin(Math.PI * f),
    7.85 + 2.4 * Math.cos(i * 1.47),
  ];
});

// Facades and navigation use the same centres, including on the reverse bank.
export function market(o) {
  if (o.kind || o.w < 38 || o.d < 40 || o.id === 23 || o.id === 3) return null;
  const n = Math.round((o.w - 8.8) / 9.48),
    unit = (o.w - 8.8) / n;
  return { offset: n % 2 ? 0 : unit * 0.5 * (o.id % 2 ? 1 : -1), width: unit };
}
export function inMarket(o, x, z) {
  const m = market(o);
  if (!m) return false;
  const dx = Math.abs(x - o.x - m.offset),
    dz = Math.abs(z - o.z);
  return dx < 1.43 || (dx < 3.63 && dz < o.d * 0.5 - 12.38);
}
