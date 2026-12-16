import { terraceLot } from './lots.js';
import { shopGrid, step, half, top, gateWidth, alleyWidth, depth, outer } from './terrace.js';
const { sin, cos, PI, abs, max, min } = Math;
const chalk = 0xfff6e3,
  pearl = 0xffecc9,
  slab = 0xd8bb9c,
  iron = 0x344053,
  gold = 0xe0af54;
const streets = [0xa84452, 0xc17937, 0x237784, 0x355988, 0x488262];
export function buildDeck(i, api) {
  const {
    at,
    box,
    arch,
    bead,
    band,
    cyl,
    ribbon,
    rod,
    barrel,
    boutique,
    shrub,
    lantern,
    pole,
    zone,
    waters,
    levels,
    liquids,
    scale,
    home,
  } = api;
  const R = top(i + 1),
    B = R - depth,
    y = 30.66 + 8.15 * i,
    M = R - 7.45;
  const name = 'Level ' + (i + 1),
    c = streets[i],
    tau = PI * 2;
  const gap = gateWidth / M,
    cut = alleyWidth / M;
  zone(name + ' Stone');
  at();
  band(R, y - 4.93, 8.18, i ? 0xdfd1c0 : 0xd2cdc7);
  ribbon(R - 0.53, R, 0, tau, y, 0.94, slab);
  ribbon(R - 0.47, R, 0, tau, y + 0.62, 0.73, pearl);
  ribbon(R - 0.57, R + 0.04, 0, tau, y + 0.69, 0.13, chalk);
  ribbon(B, R - 0.46, 0, tau, y - 0.716, 0.112, 0x2687ac, 'water');
  waters.push([R - outer, y - 0.7]);
  let shops = 0;
  for (let j = 0; j < 8; j++) {
    const a = step * j,
      mid = a + half;
    zone(name + ' Stone');
    // Vertical cascades feed the crossing without blocking its navigable centre.
    liquids.push([a, 0, i === 4 ? y + 7.1 : y + 7.86, B + 0.61, 0, y - 1.02, B + 0.94, 3.57, 0]);
    at(a, B + 0.46, y);
    box(0, 6.57, 0, 4.48, 0.43, 1.19, pearl);
    for (let sign of [-1, 1]) {
      box(sign * 2.12, 3.11, 0.14, 0.37, 7.62, 0.49, slab);
      cyl(sign * 2.12, 3.25, 0.43, 0.149, 7.28, chalk, 1, 8);
      bead(sign * 2.12, 7.12, 0.43, 0.28, gold);
    }
    // Deep, mostly submerged loggias along the foot of the next terrace.
    let n = Math.round((B * step) / 2.89);
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n;
      at(a + step * u, B + 0.055, y);
      const w = ((B * step) / n) * 0.75;
      box(0, 2.76, 0, w * 1.37, 7.15, 0.24, k % 4 ? 0xe6ceb4 : 0xf4dfc2);
      box(0, 0.32, 0.18, w, 2.34, 0.128, 0x373349);
      barrel(0, 1.49, 0.18, w, w * 0.5, 0.129, 0x373349);
      arch(0, 1.49, 0.19, w * 0.58, 0.143, 0.174, chalk);
      for (let s of [-1, 1]) box(s * w * 0.54, 0.319, 0.28, 0.166, 2.34, 0.168, chalk);
      box(0, 3.03, 0.24, w * 1.37, 0.17, 0.51, pearl);
      for (let s of [-1, 1]) {
        box(s * w * 0.33, 4.59, 0.179, 0.748, 1.57, 0.117, k % 3 ? 0x426172 : 0x68748a);
        barrel(s * w * 0.33, 5.371, 0.179, 0.748, 0.37, 0.117, 0x445771);
        box(s * w * 0.33, 4.76, 0.26, 0.056, 1.85, 0.075, pearl);
        box(s * w * 0.33, 5.31, 0.26, 0.76, 0.052, 0.073, pearl);
      }
      box(0, 3.82, 0.26, w * 1.24, 0.14, 0.54, slab);
      if (k % 2 === 0) {
        box(0, 3.97, 0.48, w * 0.94, 0.25, 0.32, 0x985134);
        for (let f = -3; f <= 3; f++) {
          bead(f * 0.125 * w, 4.14 + 0.04 * sin(f), 0.54, 0.172, f % 2 ? 0x387241 : 0x699347);
          bead(f * 0.125 * w, 4.24 + 0.038 * cos(f), 0.65, 0.083, f % 2 ? 0xe96676 : 0xffc166);
        }
      }
    }
    // One open market block between each pair of transverse waterways.
    const notch = 1.23 / M;
    for (const start of [a + gap, mid + notch]) {
      ribbon(R - 10.85, R - 4.05, start, half - gap - notch, y - 0.13, 0.84, 0xe9cfaf, 'paving');
      for (let r of [R - 10.81, R - 4.22])
        ribbon(r, r + 0.185, start, half - gap - notch, y - 0.074, 0.17, chalk);
    }
    ribbon(R - 9.97, R - 4.93, mid - notch, 2 * notch, y - 0.13, 0.84, 0xe9cfaf, 'paving');
    ribbon(R - 9.94, R - 4.96, mid - cut, 2 * cut, y - 0.102, 0.054, 0xd7ae81, 'alley');
    for (const d of [1, -1]) {
      at(mid, M + d * 2.5, y, 0, d === 1 ? 0 : PI);
      for (let k = 0; k < 5; k++) {
        box(0, -0.23 - k * 0.089, 0.11 + 0.231 * k, 2.51, 0.201, 0.246, k % 2 ? 0xb77448 : 0xd29054);
        box(0, -0.172 - k * 0.089, 0.237 + 0.231 * k, 2.52, 0.046, 0.029, gold);
      }
      for (let side of [-1, 1]) {
        const x = side * 1.18;
        cyl(x, -0.188, 0.976, 0.095, 1.2, iron, 1, 8);
        for (let i = 0; i < 4; i++)
          cyl(x, 0.058 + i * 0.093, 0.976, 0.102, 0.094, i % 2 ? chalk : 0xd54432, 1, 8);
        bead(x, 0.477, 0.976, 0.12, gold);
        box(x, -0.024, 0.446, 0.079, 0.066, 1.06, iron, 0.29);
      }
    }
    for (let t of [-1, 1]) {
      for (let k = 0; k < 11; k++) {
        at(mid + t * (cut - 0.15 / M), R - 5.14 - k * 0.444, y - 0.09);
        box(0, 0, 0, 0.133, 0.044, 0.429, k % 2 ? pearl : 0xae5e3a);
      }
    }
    // Bridges are high enough to pass underneath, with a separate walking surface.
    for (let u of [5.14, 9.76]) {
      const count = 25;
      for (let l = 0; l < count; l++) {
        const X = (l - 12) * 0.36,
          t = a + X / M,
          h = 1.62 * (1 - (X / 4.48) ** 2);
        at(t, R - u, y + h - 0.12);
        const w = (0.367 * (R - u)) / M;
        box(0, -0.12, 0, w + 0.01, 0.244, 1.74, l % 2 ? pearl : 0xe8c5a4);
        for (let f of [-1, 1]) {
          box(0, 0.04, f * 0.832, w + 0.017, 0.138, 0.164, slab);
          if (l % 2 === 0) {
            cyl(0, 0.328, f * 0.832, 0.042, 0.58, iron, 1, 6);
            bead(0, 0.625, f * 0.832, 0.066, gold);
          }
          box(0, 0.593, f * 0.832, w + 0.042, 0.066, 0.073, iron, 0, 0, -0.161 * X);
        }
      }
    }
    const pavers = Math.ceil(((step - 2 * gap) * M) / 1.32);
    for (let k = 0; k < pavers; k++) {
      const t = a + gap + ((step - 2 * gap) * (k + 0.5)) / pavers;
      if (Math.abs(t - mid) < cut) continue;
      for (let side of [-1, 1]) {
        const r = M + side * 2.3;
        at(t, r, y - 0.125);
        const w = ((step - 2 * gap) * r) / pavers;
        box(0, 0, 0, w - 0.02, 0.026, 1.81, k % 5 === 0 ? 0xe5c7a7 : k % 3 === 1 ? 0xeed8b9 : 0xead2b4);
        if (k % 6 === 1 && Math.abs(t - mid) * M > 3) {
          at(t, r + side * 0.97, y - 0.125);
          scale(0.48);
          if (k % 12 === 1) lantern();
          else shrub(0, 0, 0, 0.91, true);
        }
      }
    }
    // Viewing platforms and striped mooring posts mark every entrance.
    for (let u of [4.21, 10.73])
      for (let s of [-1, 1]) {
        at(mid + (s * 2.16) / M, R - u, y - 0.1);
        scale(0.56);
        pole();
      }
    for (let s of [-1, 1]) {
      at(mid + (s * 1.25) / M, R - 6.38, y - 0.105);
      scale(0.55);
      lantern();
      at(mid + (s * 1.25) / M, R - 8.6, y - 0.105);
      scale(0.55);
      shrub(0, 0, 0, 0.93, true);
    }
    zone(name + ' Shops');
    // Leave a real pedestrian lane between the paired rows, running across the block.
    for (let s of [-1, 1]) {
      const grid = shopGrid(i + 1),
        { num, cell, angle } = grid;
      for (let k = 0; k < num; k++) {
        const lot = terraceLot(i + 1, j, s, k, grid),
          t = lot.angle,
          kind = (j * 2 + k + i + (s + 1) * 2) % 7;
        if (s < 0 && k === Math.floor(num / 2)) {
          at(t, M, y - 0.116);
          const span = cell * 0.46;
          for (const side of [-1, 1]) {
            const x = side * (span + 1.28) * 0.5;
            box(x, 1.57, 0, span - 1.28, 3.14, 2.18, pearl);
            for (const end of [-1, 1]) {
              cyl(side * 1.25, 0.91, 1.12 * end, 0.144, 1.82, chalk, 1, 8);
              box(side * 1.25, 1.75, 1.12 * end, 0.43, 0.16, 0.43, slab);
              box(x, 1.11, 1.13 * end, (span - 1.28) * 0.64, 1.42, 0.12, c);
            }
          }
          for (const end of [-1, 1]) arch(0, 1.8, end * 1.16 - 0.08, 1.39, 0.148, 0.18, chalk);
          box(0, 3.27, 0, 2 * span, 0.4, 2.72, pearl);
          box(0, 3.53, 0, 2 * span + 0.11, 0.17, 2.86, c);
          for (let n = -4; n <= 4; n++) {
            box(n * 0.245, 0.009, 0, 0.233, 0.025, 2.61, n % 2 ? pearl : slab);
            box(n * 0.24, 3.02, 1.37, 0.211, 0.42, 0.05, n % 2 ? c : pearl);
          }
          cyl(0, 2.88, 0, 0.036, 0.51, iron, 1, 6);
          bead(0, 2.54, 0, 0.145, gold, 0.208);
          continue;
        }
        at(t, R - 6.47 - lot.inset, y - 0.128);
        scale(0.52);
        boutique(
          lot.width / 0.52,
          lot.floors,
          kind,
          [c, 0x156565, 0xb44534, 0x3c688c, 0x914555][(k + j + i) % 5],
          i,
          lot,
        );
        shops++;
        // The second facade faces into the quieter inner canal.
        at(t, R - 8.53 - lot.inset, y - 0.128, 0, PI);
        let w = lot.width * 0.977;
        box(0, 1.76, 0.018, w, 3.48, 0.144, lot.tint);
        box(0, 1.84, 0.124, w, 0.118, 0.26, pearl);
        for (const q of [-1, 0, 1]) {
          let x = q * w * 0.31;
          box(x, 0.75, 0.14, w * 0.213, 1.47, 0.152, q ? 0x42546b : c);
          barrel(x, 1.48, 0.14, w * 0.213, 0.254, 0.158, 0x3c4358);
          box(x, 2.61, 0.15, 0.7, 0.82, 0.126, 0x335069);
          box(x, 2.61, 0.23, 0.052, 0.84, 0.061, chalk);
          box(x, 2.19, 0.241, 0.78, 0.09, 0.27, pearl);
        }
        box(0, 0.7, 0.24, 0.07, 1.28, 0.063, gold);
        box(0, 1.2, 0.24, w * 0.963, 0.064, 0.059, pearl);
        for (let f of [-1, 1]) {
          box(f * w * 0.31, 0.76, 0.244, w * 0.196, 0.049, 0.036, pearl);
          box(f * w * 0.31, 0.73, 0.245, 0.042, 1.39, 0.036, pearl);
        }
        box(0, 0.12, 0.18, w, 0.18, 0.23, slab);
        for (let l = -4; l <= 4; l++)
          box((l * w) / 10, 1.58, 0.486, w * 0.102, 0.08, 0.83, l % 2 ? pearl : c, 0.23);
        if (k % 2 === 0) {
          scale(0.54);
          shrub(0, 0, 0.79, 1);
        }
      }
    }

    // Archways over the walkable alleys, with a district-coloured hanging lantern.
    for (let u of [6.63, 8.27]) {
      at(mid, R - u, y - 0.13);
      const h = (alleyWidth * (R - u)) / M;
      for (let s of [-1, 1]) {
        box(s * h, 1.02, 0, 0.224, 2.06, 0.32, pearl);
        box(s * h, 0.13, 0, 0.332, 0.26, 0.386, slab);
      }
      arch(0, 2.04, -0.164, h + 0.119, 0.121, 0.33, pearl);
      cyl(0, 3.25, 0, 0.026, 0.67, iron, 1, 7);
      cyl(0, 2.94, 0, 0.126, 0.285, 0xffc75a, 1.3, 7);
      cyl(0, 3.11, 0, 0.19, 0.091, c, 0.53, 7);
    }
    // A distinctive corner at each junction, visible from both directions.
    for (let s of [-1, 1]) {
      at(a + s * (gap + 0.89 / M), M, y - 0.128);
      cyl(0, 2.13, 0, 0.982, 4.26, 0xffe3bb, 1, 12);
      cyl(0, 4.276, 0, 1.04, 0.159, pearl, 1, 12);
      cyl(0, 4.99, 0, 1.15, 1.34, c, 0.03, 12);
      bead(0, 5.709, 0, 0.124, gold);
      for (let k = 0; k < 8; k++) {
        let b = (k * PI) / 4;
        box(0.967 * sin(b), 3.32, 0.967 * cos(b), 0.412, 0.94, 0.105, 0x3b4962, 0, b);
        box(0.968 * sin(b), 1.31, 0.968 * cos(b), 0.445, 1.31, 0.109, c, 0, b);
      }
    }
  }
  levels.push({ R, cR: R - outer, streetR: R - 5.14, shopR: R - 6.47, y, shops, stairs: 16, boats: 0 });
}
