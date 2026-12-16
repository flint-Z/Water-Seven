import { terraceLot } from './lots.js';
import { roofs } from './roofs.js';
import { top, half, shopGrid } from './terrace.js';
import { north, scale } from './plan.js';
const { PI, cos, sin, hypot, atan2, exp } = Math;
const clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export const shipZ = 84;
const eye = 1.58;
function polar(a, r, h, label) {
  return { x: scale * r * sin(a), y: scale * h + eye, z: scale * r * cos(a) - north, label };
}
function ridge(d, k) {
  const lot = terraceLot(d, 7, 1, k, shopGrid(d));
  const h =
    30.66 + 8.15 * (d - 1) - 0.128 + 0.52 * (3.78 + 2.36 * lot.floors) + lot.width * 0.338 * lot.pitch;
  return polar(lot.angle, top(d) - 6.47 - lot.inset - 1.96 * 0.52, h, '水街 ' + d);
}
export const apronAngle = -0.254;
export const crown = polar(apronAngle, 36.87, 76.2, '顶台');
const upper = [crown, ridge(5, 0), ridge(4, 1), ridge(3, 2), ridge(2, 2), ridge(1, 3)];
const lower = roofs.map(({ x, z, top }, i) => ({
  x,
  y: top + eye,
  z,
  label: ['北楼', '钟楼', '南楼'][i],
}));
const end = { x: -50.5, y: 5.57, z: shipZ + 1.06, label: '甲板' };
// All presets start above the five wards and land on the same moving deck.
export const takeoff = 2.6,
  lead = takeoff - 1.1,
  runLength = 19;
export const strides = [0.28, 0.74, 1.13, 1.47, 1.77, 2.04, 2.27, 2.47];
// Sprint animation stays in the avatar. Keep the lens horizon level.
function runPose(t) {
  return { sway: 0, dip: 0, u: clamp(t / takeoff) };
}
const legs = {
  4: { via: [upper[3], upper[5], lower[1]], marks: [takeoff, 7.2, 11.5, 18.4, 23.6] },
  3: { via: [upper[4], lower[0]], marks: [takeoff, 9.1, 16.1, 23.6] },
  2: { via: [upper[5]], marks: [takeoff, 11.1, 23.6] },
};
export const duration = (n) => marks(n)[n] + 1.9;
export const marks = (n) => legs[n].marks;
export function route(n, deck = end) {
  return [crown, ...legs[n].via, deck];
}
// Marks denote touchdown. Transfer weight on the tiles before pushing off.
export const support = 0.12,
  gravity = 9.81;
export function ballistics(n, k, drop) {
  const times = marks(n),
    span = times[k + 1] - times[k] - (k ? support : 0);
  // The long 2/3-jump variants stretch physical time, never the height of an arc.
  const scale = Math.min(1, 6.9 / span),
    g = gravity * scale * scale;
  const vy = (g * span) / 2 - drop / span;
  return { span, g, vy, peak: vy ** 2 / (2 * g), ascent: vy / g };
}
function headingAt(points, k) {
  const a = points[k],
    b = points[k + 1];
  return atan2(b.x - a.x, b.z - a.z);
}
export function sample(n, t, deck = end) {
  const pts = route(n, deck),
    times = marks(n),
    run = times[0],
    settle = t - times[n];
  let k = 0;
  while (k < n - 1 && t >= times[k + 1]) k++;
  const b = pts[k],
    e = pts[k + 1],
    drop = b.y - e.y,
    last = k === n - 1;
  const { span, g, vy } = ballistics(n, k, drop);
  const elapsed = t - times[k],
    contact = k ? support : 0;
  const u = clamp((elapsed - contact) / span),
    r = u * span,
    tail = span - r,
    f = sin(PI * u);
  const dx = e.x - b.x,
    dz = e.z - b.z,
    dt = span + contact;
  const sprint = t < run ? runPose(t) : null;
  // Feet move along the ridge during the plant. Airborne travel is linear in XZ.
  function travel(axis) {
    const d = e[axis] - b[axis];
    if (sprint) {
      const h = sprint.u,
        along = axis === 'x' ? sin(apronAngle) : cos(apronAngle);
      const lateral = axis === 'x' ? cos(apronAngle) : -sin(apronAngle);
      // Match the velocity of the first airborne frame in both horizontal axes.
      return (
        b[axis] -
        along * runLength * (1 - ease(h)) +
        run * h * (1 - h) * ((1 - h) * 1.55 * along - (h * d) / span) +
        lateral * sprint.sway
      );
    }
    if (!k) return b[axis] + d * u;
    const v0 = (b[axis] - pts[k - 1][axis]) / (times[k] - times[k - 1]);
    const v1 = (d - v0 * support * 0.5) / (dt - support * 0.5);
    const h = clamp(elapsed / support);
    return b[axis] + support * h * (v0 + 0.5 * h * (v1 - v0)) + v1 * r;
  }
  const x = travel('x'),
    z = travel('z');
  const vz = dz / dt,
    vertical = vy - g * r;
  const plant = k && elapsed < contact;
  const compress = 0;
  const y = b.y + r * (vy - 0.5 * g * r) - compress;
  const turn = ease((t - times[n] + 0.46) / (duration(n) - times[n] + 0.46));
  let aim = headingAt(pts, k);
  if (k > 0) aim += (headingAt(pts, k - 1) - aim) * 0.5 * (1 - ease(elapsed / 0.46));
  if (!last) aim += (headingAt(pts, k + 1) - aim) * 0.5 * (1 - ease(tail / 0.46));
  const glance = 0.22 * exp(-((z + 302) ** 2) / 720) - 0.19 * exp(-((z + 224) ** 2) / 940);
  if (sprint) aim = apronAngle + (aim - apronAngle) * ease(sprint.u);
  const heading = aim * (1 - turn) - 0.54 * turn;
  const high = 1 - ease((z + 200) / 140);
  const asc = clamp(vertical / 24),
    fall = clamp(-vertical / 35);
  const lift = asc * ease(r / 0.64),
    dive = fall * ease(tail / 0.77);
  const dip = 0.42 + 0.12 * high - 0.13 * lift + 0.28 * dive;
  const tilt = (0.39 * (1 - ease(t / run)) - dip) * (1 - turn) - 0.16 * turn - (sprint?.dip || 0) * 0.09;
  const speed = hypot(dx / dt, vz, vertical);
  const air =
    t < run
      ? 0.044 + 0.088 * ease(t / run)
      : settle >= 0
        ? 0.048 + 0.14 * exp(-6 * settle)
        : 0.085 +
          (0.14 + 0.71 * clamp((speed - 13) / 34) + 0.11 * fall) * ease(r / 0.55) * ease(tail / 0.42);
  const level = t < run ? '助跑' : settle >= 0 ? '甲板' : last ? '飞向甲板' : '飞向' + e.label;
  return {
    x,
    y,
    z,
    heading,
    tilt,
    air,
    k,
    level,
    vertical,
    impact: plant || (settle >= 0 && settle < 0.16),
    fov: 74,
    roll: 0,
  };
}
