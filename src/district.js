import { paletteFor, sampleLot } from './lots.js';
import * as T from 'three';
import { blocks, bridges, floorAt, berthIndex, market } from './plan.js';
import { roofs, buildHouse } from './roofs.js';
import { town } from './town.js';
const { sin, cos, PI, abs, min, max } = Math,
  half = PI * 0.5;
const ivory = 0xfff3d8,
  cream = 0xf3dabe,
  stone = 0xbfa9a2,
  iron = 0x383547,
  wood = 0x864430,
  gold = 0xe7ac54;
const palette = [
  [0xffdfa0, 0xd96633, 0xb14432],
  [0xdbedeb, 0x227889, 0x295178],
  [0xf3c6b2, 0x9c342f, 0xb04f40],
  [0xe7ceba, 0x385d70, 0x984338],
  [0xf8cec7, 0xa53756, 0xa34441],
  [0xffefd3, 0x227980, 0x36818c],
  [0xf8d7af, 0xc54031, 0x83363a],
  [0xede4cd, 0x366056, 0x3b6c65],
];
const titles = ['LIMONE', 'AZZURRO', 'FORNO', 'VELA', 'FIORI', 'MARINA', 'PESCE', 'LIBRI'];
export function district(o, api) {
  const {
    box,
    ball,
    cyl,
    line,
    ring,
    trim,
    cap,
    rail,
    at,
    house,
    aperture,
    guest,
    quay,
    arcade,
    balcony,
    lamp,
    stucco,
    pick,
    rnd,
    add,
    baluster,
  } = api;
  const { id, x, z, w, d, theme, lod, kind } = o;
  const [plaster, color, roof] = palette[theme],
    full = lod === 2,
    mid = lod >= 1;
  if (kind === 'person') {
    guest(0, 0, 0, 0, color, id % 2 === 0, id % 3 ? iron : wood, 0.94 + (id % 3) * 0.045);
    return;
  }
  if (kind === 'bridge') {
    const r = o.span / 2;
    at(x, 0, z, o.yaw);
    const top = (u) => 6.44 + 2.71 * (1 - (u / r) ** 2);
    // Masonry crown, separate string course, turned balusters and cobbled stairs.
    for (let i = 0; i < 28; i++) {
      let a = (i / 14 - 1) * r,
        b = a + r / 14,
        X = (a + b) / 2,
        Y = top(X),
        theta = Math.atan((top(b) - top(a)) / (b - a));
      box(
        X,
        Y - 0.76,
        0,
        (b - a + 0.03) / cos(theta),
        1.45,
        3.85,
        i % 3 === 0 ? 0xeac3a4 : cream,
        0,
        0,
        theta,
      );
      for (const t of [-1, 1]) {
        if (mid)
          box(
            X,
            Y - 1.29,
            t * 1.94,
            (b - a + 0.03) / cos(theta),
            0.32,
            0.17,
            i % 2 ? stone : ivory,
            0,
            0,
            theta,
          );
        box(X, Y + 0.9, t * 1.85, (b - a + 0.02) / cos(theta), 0.18, 0.29, ivory, 0, 0, theta);
        if (full) baluster(X, Y - 0.08, t * 1.85);
        else box(X, Y + 0.39, t * 1.85, 0.14, 0.92, 0.16, cream);
      }
    }
    for (let t of [-1, 1]) {
      box(t * (r + 1.31), 4.16, 0, 2.62, 4.54, 3.84, cream);
      for (let j = 0; j < 18; j++)
        for (let s of [-1, 1]) {
          let h = 4.46 * (1 - j / 18);
          box(t * (r + 1.31), 1.98 + h / 2, s * (2.09 + j * 0.419), 2.6, h, 0.43, stone);
          if (full) box(t * (r + 1.31), 1.98 + h, s * (2.24 + j * 0.419), 2.62, 0.051, 0.17, ivory);
        }
      if (mid) lamp(t * (r - 0.15), 6.45, 1.88);
    }
    if (mid && id % 3 !== 2) {
      const y = (u) => 11.64 + 1.77 * (u / r) ** 2;
      for (let s of [-1, 1]) {
        cyl(s * r, 9.93, -1.75, 0.081, 7.06, wood);
        ball(s * r, 13.51, -1.75, 0.169, gold);
      }
      for (let j = 0; j < 22; j++) {
        let a = (j / 11 - 1) * r,
          b = a + r / 11;
        line([a, y(a), -1.75], [b, y(b), -1.75], 0.034, iron);
        add(
          'flag',
          () => new T.ConeGeometry(1, 1, 3),
          0.5 * (a + b),
          y(0.5 * (a + b)) - 0.44,
          -1.75,
          0.4,
          0.91,
          0.045,
          [color, ivory, 0xe2a647, 0x258588, 0xb94633][j % 5],
          PI,
          0.1,
          0.092 * sin(j),
        );
      }
    }
    if (mid) {
      // Iron rails on the waterside of the stairs and a hanging street lantern.
      for (let s of [-1, 1])
        for (let t of [-1, 1]) {
          let X = s * (r + 0.15);
          line([X, 7.37, t * 1.9], [X, 2.94, t * 9.45], 0.111, iron);
          for (let k = 0; k < 16; k++)
            box(X, 6.88 - k * 0.28, t * (1.91 + k * 0.476), 0.072, 1.038, 0.072, iron);
        }
      for (let s of [-1, 1]) {
        cyl(0, 7.12, s * 2.01, 0.059, 1.92, iron);
        for (let j of [-1, 1]) line([j * 0.69, 7.88, s * 1.965], [0, 6.61, s * 2.01], 0.071, gold);
        cyl(0, 6.32, s * 2.06, 0.12, 0.42, gold);
        ball(0, 6.06, s * 2.07, 0.385, 0x3c6379);
        cyl(0, 5.75, s * 2.06, 0.251, 0.66, 0xffcd74, 1.32);
        cyl(0, 5.33, s * 2.06, 0.279, 0.183, iron, 1.25);
      }
    }
    if (mid) guest(0.57, 9.12, 1.27, 0.14, color, true, iron);
    return;
  }
  const H = 1.94;
  at(x, 0, z);
  box(0, 0.36, 0, w, 2.89, d, stone);
  box(0, 1.84, 0, w + 0.09, 0.2, d + 0.09, ivory);
  function tree(X, Z, h) {
    cyl(X, H + h * 0.34, Z, 0.28, h * 0.68, wood, 0.69, 8);
    ball(X, H + h * 0.77, Z, h * 0.29, 0x55734a, h * 0.36, h * 0.29);
    for (let i = 0; i < 7; i++) {
      let a = i * 2.4;
      ball(
        X + 1.17 * cos(a),
        H + h * (0.77 + 0.21 * sin(a * 3)),
        Z + 1.17 * sin(a),
        1.09,
        i % 2 ? 0x829948 : 0x639452,
        1.31,
        1.18,
      );
      if (full)
        for (let j = 0; j < 4; j++)
          ball(
            X + 2.03 * cos(a + j * 0.21),
            H + h * (0.74 + 0.21 * sin(a * 3)) + 0.39 * j,
            Z + 2.03 * sin(a + j * 0.21),
            0.155,
            j % 2 ? gold : 0xf5a331,
          );
    }
  }
  const passage = market(o);
  if (passage) {
    const off = passage.offset,
      aisle = d - 23.2;
    at(x + off, H, z);
    box(0, 0.014, 0, id === 12 ? 8.72 : 7.5, 0.056, aisle, cream);
    if (mid && id !== 12) {
      const count = Math.ceil(aisle / 1.39);
      for (let j = 0; j < count; j++) {
        const v = aisle * ((j + 0.5) / count - 0.5);
        for (let s of [-1, 1]) {
          box(1.66 * s, 0.052, v, 0.124, 0.032, aisle / count - 0.045, j % 3 ? stone : color);
          if (j % 4 === 1) box(0, 0.051, v, 0.55, 0.022, 0.55, color, 0, PI * 0.25);
        }
      }
    }
    for (let side of id === 12 ? [] : [-1, 1]) {
      const X = x + off + side * 4.24;
      for (let k = 0; k < 3; k++) {
        const v = (k - 1) * aisle * 0.292;
        at(X, H, z + v, side < 0 ? half : -half);
        if (k === 1) {
          if (mid) lamp(0, 0, 0.16);
          continue;
        }
        const l = aisle * 0.263;
        box(0, 1.68, -0.96, l, 3.36, 1.94, plaster);
        cap(0, 3.36, -0.96, l + 0.14, 0.95, 2.22, k ? color : roof);
        if (mid) {
          box(0, 1.37, 0.06, l * 0.86, 2.65, 0.16, iron);
          const title = (theme + (side < 0 ? 0 : 3) + (k ? 5 : 0)) % 8;
          const accent = palette[title][1];
          box(0, 3.01, 0.034, l * 0.97, 0.16, 0.37, accent);
          const goods = [0xe89823, 0x72b5c8, 0xf6bc62, 0xdf5c41, 0xf47882, 0x539b8d, 0x8caac5, 0xba6944];
          if (full) {
            for (let r = 0; r < 3; r++) {
              for (let j = -6; j <= 6; j++) {
                const u = j * 0.058 * l,
                  v = 0.57 + 0.72 * r;
                const batch = (r * 5 + j * 7 + title * 3 + 41) % 11;
                const tint = goods[(title + r + (batch < 3 ? 2 : 0)) % 8];
                if (title === 7 || title === 3) {
                  const height = 0.29 + 0.24 * rnd();
                  box(u, v - 0.12 + height / 2, 0.241, 0.049 * l, height, 0.22, tint);
                  box(u, v + 0.033, 0.354, 0.049 * l, 0.038, 0.034, gold);
                } else if (title === 4) {
                  cyl(u, v + 0.02, 0.219, 0.104, 0.232, wood, 1.22, 6);
                  ball(u, v + 0.206, 0.23, 0.123, 0x436a49, 0.137);
                  ball(u, v + 0.296, 0.247, 0.088, j % 2 ? ivory : 0xf67067);
                } else if (title === 1 || title === 5) {
                  const tall = 0.234 + 0.016 * (batch % 5);
                  cyl(u, v - 0.111 + tall * 0.5, 0.221, 0.122, tall, tint, 1.08, 10);
                  cyl(u, v - 0.094 + tall, 0.221, 0.13, 0.043, batch % 4 ? ivory : gold, 1, 10);
                  cyl(u, v - 0.017, 0.221, 0.126, 0.066, batch % 2 ? cream : gold, 1, 10);
                } else if (title === 6) ball(u, v + 0.012, 0.217, 0.026 * l, 0x70b4bd, 0.079, 0.097);
                else
                  ball(
                    u,
                    v + 0.015,
                    0.214 + 0.009 * (batch % 5),
                    title === 2 ? 0.027 * l : 0.108 + 0.006 * (batch % 4),
                    title === 2 ? 0xe2a24a : [0xeca839, 0xd4a019, 0xf8cd49][(r + Number(batch < 4)) % 3],
                    0.11 + 0.006 * (batch % 4),
                    0.115,
                  );
              }
            }
            for (const k of [-1, 1]) cyl(k * 0.43 * l, 1.31, 1.06, 0.048, 2.65, wood, 1, 7);
            box(0, 3.5, 0.16, Math.min(4.44, l), 0.78, 0.26, wood);
            box(0, 3.5, 0.32, Math.min(4.3, l - 0.09), 0.664, 0.13, accent);
            o.labels.push([X - side * 0.407, H + 3.51, z + v, side < 0 ? half : -half, title]);
          }
          for (let j = -3; j <= 3; j++) {
            box(0.121 * l * j, 2.91, 0.61, 0.122 * l, 0.119, 1.49, j % 2 ? cream : accent, 0.216);
            box(0.121 * l * j, 2.68, 1.321, 0.122 * l, 0.21, 0.051, j % 2 ? cream : accent);
            box(0.121 * l * j, 1.37, 0.19, 0.072, 2.63, 0.094, wood);
          }
          for (let i = 0; i < 3; i++) box(0, 0.41 + 0.72 * i, 0.215, l * 0.84, 0.071, 0.19, ivory);
        }
      }
    }
    if (mid) {
      at(x + off, H + (id === 12 ? 1.21 : 0), z);
      for (let j = -1; j <= 1; j++) {
        const Z = j * aisle * 0.23;
        line([-4.27, 4.34, Z], [0, 3.85, Z], 0.021, wood);
        line([0, 3.85, Z], [4.27, 4.34, Z], 0.021, wood);
        for (let k = -6; k <= 6; k++) {
          const X = k * 0.6,
            y = 3.85 + 0.114 * abs(X);
          box(X, y - 0.257, Z, 0.39, 0.495, 0.035, (k + j) % 3 ? color : ivory);
          box(X, y - 0.429, Z + 0.021, 0.39, 0.052, 0.045, gold);
        }
      }
    }
  } else if (!kind && min(w, d) > 32) {
    if (id % 3 === 0) {
      const h = 17 + (id % 8);
      box(0, H + h / 2, 0, 7.3, h, 7.3, plaster);
      for (let j of [h - 4.2, h - 0.1, h + 3.4]) box(0, H + j, 0, 8, 0.29, 8, ivory);
      cyl(0, H + h + 1.71, 0, 3.67, 3.31, iron, 1, 8);
      for (let i = 0; i < 12; i++)
        cyl(3.86 * sin((i * PI) / 6), H + h + 1.71, 3.86 * cos((i * PI) / 6), 0.233, 3.36, cream);
      cyl(0, H + h + 6, 0, 5, 5.16, roof, 0.018, 8);
      ball(0, H + h + 8.65, 0, 0.41, gold);
    } else {
      for (let i = -1; i < 2; i++) tree(i * 3.41, i * 2.83, 9 + (id % 5) - 0.96 * abs(i));
    }
  }
  if (kind !== 'garden' && kind !== 'beacon' && mid) {
    for (let k = 0; k < 4; k++) {
      const a = k * half + PI * 0.25;
      const X = Math.sign(sin(a)) * (w / 2 - 3.45),
        Z = Math.sign(cos(a)) * (d / 2 - 3.45);
      cyl(X, 2.25, Z, 0.78, 0.67, 0xa45336, 1.16, 10);
      cyl(X, 2.61, Z, 0.97, 0.12, cream, 1, 10);
      tree(X, Z, 3.74 + 0.44 * ((id + k) % 4));
    }
  }
  const landing = roofs.find((r) => r.id === id);
  if (!landing && (kind === 'tower' || kind === 'beacon' || kind === 'garden')) {
    const beacon = kind === 'beacon',
      spire = kind !== 'garden',
      ht = beacon ? 28 : spire ? 32 + (id % 5) : 8,
      R = beacon ? 4.1 : spire ? 5.1 : 7;
    cyl(0, H + ht * 0.5, 0, R, ht, plaster, 0.77, 20);
    for (let i = 1; i < 8; i++) {
      const r = R * (1.019 - (0.23 * i) / 8);
      cyl(0, H + (ht * i) / 8, 0, r, beacon ? 1.39 : 0.29, beacon ? 0xbe4237 : ivory, 1, 20);
      if (mid && spire)
        for (let j = 0; j < 8; j++) {
          let a = (j * PI) / 4;
          box(
            (r - 0.11) * sin(a),
            H + (ht * (i - 0.5)) / 8,
            (r - 0.11) * cos(a),
            1.04,
            1.75,
            0.34,
            0x484056,
            0,
            a,
          );
        }
    }
    cyl(0, H + ht, 0, R * 0.96, 0.58, cream, 1, 24);
    cyl(0, H + ht + 1.7, 0, R * 0.68, 3, beacon ? gold : color, 1, 24);
    for (let j = 0; j < 12; j++)
      cyl(R * 0.714 * sin((j * PI) / 6), H + ht + 1.7, R * 0.714 * cos((j * PI) / 6), 0.17, 3.19, ivory);
    add(
      'cuppola',
      () => new T.SphereGeometry(1, 24, 10, 0, PI * 2, 0, half),
      0,
      H + ht + 3,
      0,
      R * 0.92,
      R * 0.91,
      R * 0.92,
      roof,
    );
    cyl(0, H + ht + 3 + R, 0, 0.21, 3.4, gold);
    ball(0, H + ht + 4.74 + R, 0, 0.428, gold);
  }
  if (kind === 'garden' || kind === 'beacon') {
    for (let i = 0; i < 12; i++)
      tree((w * 0.5 - 6) * sin((i * PI) / 6), (d * 0.5 - 6) * cos((i * PI) / 6), 5 + 0.93 * (i % 3));
  }

  if (landing) buildHouse(landing, api, H, lod);
  for (let f = 0; f < 4; f++) {
    const a = f * half,
      L = f % 2 ? d : w,
      depth = f % 2 ? w : d;
    const face = (u, y, v) =>
      at(x + sin(a) * (depth / 2 + v) + cos(a) * u, y, z + cos(a) * (depth / 2 + v) - sin(a) * u, a);
    face(0, H, 0);
    if (mid) {
      for (let i = 0, N = Math.floor(L / 2.94); i < N; i++) {
        let X = ((i + 0.5) * L) / N - L / 2;
        if (full) aperture(X, -2.31, 0.014, 1.42, 1.89);
        else box(X, -1.23, 0.013, 1.38, 1.52, 0.09, iron);
        if (i === berthIndex(L)) {
          for (let j = 0; j < 7; j++) {
            box(X, -0.184 - j * 0.207, 0.093 + j * 0.18, 2.74, 0.364, 0.196, j % 2 ? 0xcfb598 : cream);
            box(X, -0.032 - j * 0.207, 0.163 + j * 0.18, 2.77, 0.079, 0.075, ivory);
          }
          for (const s of [-1, 1]) {
            const u = X + s * 1.286;
            cyl(u, -0.846, 1.188, 0.11, 2.79, wood);
            for (let j = 0; j < 6; j++)
              cyl(u, -0.724 + j * 0.208, 1.188, 0.122, 0.206, j % 2 ? 0xca3925 : ivory);
            ball(u, 0.54, 1.188, 0.16, gold);
            line([u, 0.96, 0], [u, 0.39, 1.188], 0.061, iron);
          }
        } else if (
          floorAt(x + sin(a) * (depth / 2 - 1) + cos(a) * X, z + cos(a) * (depth / 2 - 1) - sin(a) * X) <
          2
        ) {
          box(X, 0.92, 0, L / N, 0.102, 0.12, iron);
          let n = full ? 9 : 3;
          for (let j = 0; j < n; j++)
            box(X + (((j + 0.5) / n - 0.5) * L) / N, 0.48, 0, 0.051, 0.96, 0.056, iron);
        } else
          for (let s of [-1, 1]) {
            cyl(X + s * 1.21, 0.28, 0.018, 0.117, 1.36, wood);
            cyl(X + s * 1.21, 0.67, 0.018, 0.124, 0.241, color);
            ball(X + s * 1.21, 1.02, 0.018, 0.148, gold);
          }
      }
      if (full) {
        if (floorAt(x + sin(a) * (depth / 2 - 1), z + cos(a) * (depth / 2 - 1)) < 2)
          lamp(1.94, 0, -0.45);
        lamp(-L * 0.5 + 4, 0, -0.41);
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < Math.ceil(L / 1.5); i++)
            box(
              -L / 2 + ((i + 0.5) * L) / Math.ceil(L / 1.5),
              0.014,
              -0.49 - 0.929 * j,
              L / Math.ceil(L / 1.5) - 0.032,
              0.044,
              0.895,
              (j + i) % 3 ? 0xe1cbb7 : 0xd9bda4,
            );
      }
    }
    if (kind === 'garden' || kind === 'beacon') {
      if (full) {
        guest(L * 0.31, 0.03, -0.92, 0, color, true, wood);
      }
      continue;
    }
    if (mid && f % 2) {
      // Return walls of the corner palazzi face the cross canals.
      for (let k of [-1, 1]) {
        face(k * (L / 2 - 7.95), H, -4.36);
        for (let j = 0; j < 2; j++)
          for (let i = -1; i <= 1; i++) {
            aperture(i * 2.18, 0.48 + j * 3.68, 0.03, 1.18, 2.34, j ? 'louver' : 'pane');
            if (j && full) balcony(i * 2.18, 4.14, 0.12, 1.66);
          }
        trim(0, 3.79, 0.06, 7.03, stone);
      }
    }
    const width = L - 8.8 - (f % 2 ? 14 : 0);
    if (width < 4) continue;
    let N = max(1, Math.round(width / 9.48)),
      W = width / N;
    for (let i = 0; i < N; i++) {
      const key = id * 13 + f * 17 + i * 31,
        style = key % 3,
        seed = 337 * id + 11 * f + 7;
      const X0 = (i + 0.5 - N * 0.5) * W,
        portal = passage && !(f % 2) && abs(X0 * cos(a) - passage.offset) < 0.05;
      const boundary = (k) =>
        k === 0 || k === N || (passage && !(f % 2)) ? 0 : (sampleLot(seed, k) - 0.5) * 1.9;
      const l = boundary(i),
        r = boundary(i + 1);
      const floorRoll = sampleLot(seed + 26, i);
      const fl = portal ? 3 : floorRoll < 0.27 ? 2 : floorRoll < 0.76 ? 3 : 4;
      const span = W - 0.07 + r - l;
      let X = X0 + (r + l) * 0.5,
        ht = portal ? 3 * 3.712 : fl * (3.32 + sampleLot(seed + 23, i) * 0.63);
      const paint = paletteFor(seed, i, theme);
      const c = paint.tint,
        top = paint.roof;
      if (passage && !(f % 2) && abs(X * cos(a) - passage.offset) < 0.05) {
        face(X, H + 3.72, -4.4);
        if (full) house(span, ht - 3.72, 3, fl - 1, c, top, 'venetian', 7.1);
        else {
          box(0, (ht - 3.72) / 2, -3.55, span, ht - 3.72, 7.1, c);
          cap(0, ht - 3.72, -3.55, W + 0.31, 2.6, 7.48, top);
        }
        face(X, H, -4.4);
        const pier = (span - 3.62) / 2;
        for (const s of [-1, 1]) {
          const dx = s * (1.81 + pier / 2);
          box(dx, 1.86, -3.55, pier, 3.72, 7.11, c);
          box(dx, 0.19, -3.55, pier + 0.12, 0.38, 7.25, stone);
          if (mid) {
            aperture(dx, 0.51, 0.07, 1.27, 2.07, 'louver', color);
            for (let i = 0; i < 4; i++) {
              let v = -i * 2.34;
              cyl(s * 1.81, 1.67, v, 0.19, 3.31, ivory, 1, 10);
              box(s * 1.81, 3.22, v, 0.53, 0.28, 0.52, cream);
              box(s * 1.81, 0.31, v, 0.56, 0.62, 0.58, stone);
              if (i < 3) {
                box(s * 1.78, 1.45, v - 1.17, 0.13, 1.64, 1.24, wood);
                box(s * 1.69, 1.45, v - 1.17, 0.064, 1.43, 1.08, color);
                o.labels.push([
                  x + passage.offset + s * 1.642 * cos(a),
                  H + 1.46,
                  z + cos(a) * (depth / 2 - 5.57 + v),
                  a - s * half,
                  (theme + 8 + 2 * i + (s < 0 ? 1 : 0)) % 8,
                  1.03,
                  0.37,
                ]);
              }
            }
          }
        }
        box(0, 3.58, -3.52, span, 0.33, 7.42, cream);
        if (mid) {
          for (let i = 0; i < 3; i++) {
            const v = -0.94 - 2.41 * i;
            box(0, 3.39, v, 3.57, 0.14, 0.17, wood);
            cyl(0, 3.13, v, 0.045, 0.55, iron);
            ball(0, 2.84, v, 0.165, 0xffc359, 0.254);
          }
          for (let j = 0; j < 10; j++)
            box(0, 0.016, -0.38 - 0.728 * j, 3.65, 0.049, 0.71, j % 2 ? cream : ivory);
          box(0, 4.04, 0.29, 4.75, 0.78, 0.17, color);
          o.labels.push([x + passage.offset, H + 4.04, z + cos(a) * (depth / 2 - 3.98), a, theme]);
        }
        continue;
      }
      face(X, H, -4.29 - sampleLot(seed + 32, i) * 0.69);
      if (full) {
        house(span, ht, span < 8.25 ? 2 : 3, fl, c, top, ['normal', 'gothic', 'venetian'][style], 7.1);
      } else {
        box(0, ht / 2, -3.55, span, ht, 7.1, c);
        cap(0, ht, -3.55, W + 0.31, min(W * 0.311, 3.46), 7.48, top);
        if (mid) {
          for (let k = 0; k < fl; k++) {
            for (let j = -1; j <= 1; j++) {
              box((j * W) / 3, 1.54 + k * 3.712, 0.03, 1.36, 1.86, 0.12, 0x584f62);
              cap((j * W) / 3, 2.47 + k * 3.712, 0.03, 1.36, 0.69, 0.12, 0x584f62);
              box((j * W) / 3, 1.81 + k * 3.712, 0.13, 0.082, 2.46, 0.08, cream);
              box((j * W) / 3, 0.68 + k * 3.712, 0.12, 1.62, 0.11, 0.22, cream);
            }
            box(0, k * 3.712 + 0.11, 0.06, W, 0.18, 0.21, ivory);
          }
        } else
          for (let k = 0; k < fl; k++) box(0, 1.81 + 3.712 * k, 0.038, W * 0.79, 1.51, 0.18, 0x897474);
      }
      if (mid) {
        // Rear façades and exposed returns are visible on the descent.
        function courtyard(a, b, u, v, n, floor, atSide) {
          const rx = atSide ? 0 : 1,
            rz = 1 - rx,
            off = atSide ? Math.sign(a) : -1;
          for (let k = floor; k < fl; k++) {
            const y = 3.712 * k;
            for (let j = 0; j < n; j++) {
              const X = a + ((j + 0.5) / n - 0.5) * u,
                Z = b + ((j + 0.5) / n - 0.5) * v;
              box(X, y + 1.68, Z, rx * 1.08 + 0.12, 1.83, rz * 1.08 + 0.12, 0x4f4959);
              if (atSide)
                add(
                  'sideArch',
                  () => new T.CylinderGeometry(1, 1, 1, 12, 1, false, -half, PI),
                  X,
                  y + 2.59,
                  Z,
                  0.6,
                  0.12,
                  0.6,
                  0x4f4959,
                  -half,
                  half,
                );
              else cap(X, y + 2.59, Z, 1.2, 0.6, 0.12, 0x4f4959);
              const A = X + 0.085 * off * rz,
                B = Z + 0.085 * off * rx;
              box(A, y + 1.89, B, 0.077, 2.4, 0.077, ivory);
              box(A, y + 0.748, B, rx * 1.21 + 0.23, 0.12, rz * 1.21 + 0.23, cream);
            }
            box(a, y + 0.14, b, u + 0.17, 0.19, v + 0.17, cream);
          }
        }
        courtyard(0, -7.13, W, 0, 3, 0, false);
        for (const s of [-1, 1]) {
          const other = i + s,
            edge = other < 0 || other >= N;
          const floor = edge ? 0 : 2 + (((key + 31 * s) % 5) % 3);
          if (floor < fl)
            courtyard(s * (span / 2 + 0.02), -3.55, 0, 6.91, 3, edge ? 0 : floor + 1, true);
        }
        if (!full) {
          box(0, ht, -3.55, W + 0.36, 0.21, 7.5, ivory);
          cap(0, ht, 0.228, W * 0.88, min(W * 0.274, 3.04), 0.079, 0xd88464);
          cap(0, ht, 0.268, W * 0.56, min(W * 0.169, 1.86), 0.079, roof);
          for (let i = 0; i < 13; i++) {
            const a = ((i + 0.5) * PI) / 13;
            box(
              (cos(a) * (W + 0.34)) / 2,
              ht + min(W * 0.311, 3.46) * sin(a),
              -3.55,
              0.049,
              0.064,
              7.5,
              0x943c39,
            );
          }
        }
      }
      if (key % 3 === 1) {
        box(-W * 0.29, ht + 1.4, -5.12, 0.86, 3.92, 0.86, plaster);
        box(-W * 0.29, ht + 3.42, -5.12, 1.19, 0.31, 1.17, roof);
      }
      if (!mid) continue;
      const clr = i % 2 ? color : palette[(theme + 3) % 8][1];
      if (full && key % 5 === 1) {
        // Potted vines spilling down the face of the upper storey.
        for (let k = 0; k < 13; k++) {
          let u = (k / 12 - 0.5) * W * 0.89,
            h = 7.61 - 0.11 * cos(k * 1.2);
          for (let n = 0; n < 3 + (k % 4); n++) {
            const y = h - 0.18 * n;
            ball(u + 0.037 * sin(n + k), y, 0.36, 0.18, n % 2 ? 0x527447 : 0x819442, 0.239, 0.16);
            if ((n + k) % 3 === 1) ball(u, y + 0.04, 0.49, 0.117, k % 4 ? 0xd64951 : ivory, 0.1, 0.09);
          }
        }
      }
      if (key % 4 === 2) {
        if (full) {
          box(0, 1.31, 0.2, 1.72, 2.59, 0.21, wood);
          box(0.37, 1.15, 0.35, 0.09, 0.26, 0.12, gold);
          for (let j of [-1, 1]) {
            cyl(j * 1.46, 0.344, 0.58, 0.31, 0.67, 0xb56040, 1.4);
            ball(j * 1.46, 1.05, 0.58, 0.521, 0x4b7043, 0.74);
          }
        }
        continue;
      }
      let fw = W * 0.85;
      for (let j = 0; j < 9; j++) {
        let shade = j % 2 ? ivory : clr;
        box(((j - 4) * fw) / 9, 3.03, 1, fw / 9, 0.129, 2.34, shade, 0.263);
        if (full) box(((j - 4) * fw) / 9, 2.61, 2.12, fw / 9, 0.291, 0.092, shade);
      }
      if (!full) continue;
      box(0, 1.344, 0.191, fw, 2.68, 0.18, 0x234656);
      for (let j = -3; j <= 3; j++) box((j * fw) / 6, 1.36, 0.323, 0.077, 2.68, 0.12, wood);
      for (let j = 0; j < 4; j++) box(0, 0.21 + j * 0.68, 0.352, fw, 0.064, 0.123, gold);
      box(0, 3.83, 0.27, 4.42, 0.91, 0.33, wood);
      box(0, 3.83, 0.46, 4.29, 0.77, 0.115, clr);
      const title = (theme + i) % 8;
      o.labels.push([
        x + sin(a) * (depth / 2 - 3.86) + cos(a) * X,
        H + 3.83,
        z + cos(a) * (depth / 2 - 3.86) - sin(a) * X,
        a,
        title,
      ]);
      for (const s of [-1, 1]) {
        box(s * fw * 0.47, 1.337, 1.95, 0.097, 2.67, 0.097, wood);
        box(s * fw * 0.266, 0.48, 1.335, fw * 0.398, 0.96, 1.2, wood);
        for (let j = 0; j < 4; j++)
          box(s * fw * 0.266, 0.165 + j * 0.221, 1.954, fw * 0.395, 0.178, 0.06, 0xb87243);
        const set = [0xe88d29, 0x5397a6, 0xe3a256, 0xc25647, 0xce4874, 0x428273, 0x799099, 0x7b473f];
        for (let j = -3; j <= 3; j++)
          for (let k = 0; k < 3; k++) {
            const px = s * fw * 0.266 + j * fw * 0.045,
              py = 1.067 + 0.048 * rnd(),
              pz = 0.98 + 0.339 * k;
            if (title === 7) box(px, py + 0.1, pz, 0.26, 0.32 + rnd() * 0.3, 0.31, pick(set));
            else if (title === 4) {
              ball(px, py + 0.04, pz, 0.182, 0x447342, 0.35);
              ball(px, py + 0.36, pz, 0.14, pick([0xde4768, gold, ivory]));
            } else
              ball(
                px,
                py,
                pz,
                0.133,
                j % 3 ? set[title] : gold,
                title % 2 ? 0.238 : 0.151,
                title === 6 ? 0.273 : 0.147,
              );
          }
      }
      if (i === 0)
        guest(
          x + sin(a) * (depth / 2 - 3.22) + cos(a) * X,
          H + 0.04,
          z + cos(a) * (depth / 2 - 3.22) - sin(a) * X,
          a,
          clr,
          !!(id % 2),
          iron,
        );
    }
  }
}

// Keep the same waterfront silhouette across all three levels of detail.
export function waterfront(material) {
  const root = new T.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  let c = canvas.getContext('2d');
  c.font = 'bold 88px Georgia';
  c.fillStyle = '#fff3ca';
  c.textAlign = 'center';
  titles.forEach((s, i) => c.fillText(s, 256, i * 128 + 94, 486));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const labelMat = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const nodes = [
    ...blocks.filter((o) => o.source === undefined),
    ...bridges.map((b, i) => ({
      ...b,
      theme: b.shade,
      id: 100 + i,
      kind: 'bridge',
      w: b.span,
      d: b.span,
    })),
  ].map((o) => ({ o }));
  function create(o, lod) {
    const labels = [],
      m = town({ ...o, labels, lod }, material);
    if (labels.length) {
      const p = [],
        uv = [];
      for (let [x, y, z, a, index, labelW = 3.74, labelH = 0.762] of labels)
        for (let [u, v] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
          [1, 1],
          [0, 1],
        ]) {
          p.push(
            x + (u - 0.5) * labelW * cos(a),
            y + (v - 0.5) * labelH,
            z - (u - 0.5) * labelW * sin(a),
          );
          uv.push(u, 1 - (index + 1 - v) / 8);
        }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      m.mass.add(new T.Mesh(geo, labelMat));
    }
    root.add(m.mass);
    return m;
  }
  // One resident mesh per block. Keep a sorted prefix of its instances, so
  // distant views remove only small ornaments, never the building itself.
  function indexDetails(mesh) {
    const g = mesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const size = g.boundingBox.getSize(new T.Vector3()),
      h = new T.Matrix4();
    const rows = [],
      n = mesh.count,
      measure = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      mesh.getMatrixAt(i, h);
      const m = h.elements;
      const sides = [
        size.x * Math.hypot(m[0], m[1], m[2]),
        size.y * Math.hypot(m[4], m[5], m[6]),
        size.z * Math.hypot(m[8], m[9], m[10]),
      ].sort((a, b) => b - a);
      const importance = Math.sqrt(sides[0] * sides[1]);
      rows.push([importance, i]);
    }
    rows.sort((a, b) => b[0] - a[0]);
    const m = mesh.instanceMatrix.array,
      c = mesh.instanceColor.array,
      transforms = m.slice(),
      colors = c.slice();
    for (let k = 0; k < n; k++) {
      const [s, i] = rows[k];
      measure[k] = s;
      for (let j = 0; j < 16; j++) m[16 * k + j] = transforms[16 * i + j];
      for (let j = 0; j < 3; j++) c[3 * k + j] = colors[3 * i + j];
    }
    return (limit) => {
      let lo = 0,
        hi = n;
      while (lo < hi) {
        const k = (lo + hi) >> 1;
        if (measure[k] >= limit) lo = k + 1;
        else hi = k;
      }
      mesh.count = lo;
      mesh.visible = lo > 0;
    };
  }
  for (const node of nodes) {
    const m = create(node.o, node.o.kind === 'bridge' && node.o.A.id >= 200 ? 1 : 2);
    node.details = m.mass.children
      .filter((q) => q.isInstancedMesh && !q.name.startsWith('People/'))
      .map(indexDetails);
    node.model = m;
  }
  // Reuse the actual harbour blocks. Far copies share a batched silhouette, nearby quays
  // expand to the same original detailed surfaces used in the old town.
  const groups = new Map(),
    outer = blocks.filter((o) => o.source !== undefined);
  const unit = new T.Matrix4(),
    pivot = new T.Matrix4(),
    tone = new T.Color();
  const proxies = [];
  for (const o of outer) {
    const original = nodes.find((e) => e.o.id === o.source),
      offsetX = o.x - original.o.x,
      offsetZ = o.z - original.o.z;
    const pack = new T.Group();
    pack.name = 'Canal ' + o.id;
    const edits = [];
    for (const source of original.model.mass.children) {
      if (!source.isInstancedMesh || source.name.startsWith('People/')) continue;
      const num = source.count;
      if (!num) continue;
      const size = source.geometry.boundingBox.getSize(new T.Vector3());
      const list = [],
        big = [];
      for (let j = 0; j < num; j++) {
        source.getMatrixAt(j, unit);
        source.getColorAt(j, tone);
        const m = unit.elements;
        const r = [
          size.x * Math.hypot(m[0], m[1], m[2]),
          size.y * Math.hypot(m[4], m[5], m[6]),
          size.z * Math.hypot(m[8], m[9], m[10]),
        ].sort((a, b) => b - a);
        if (r[0] * r[1] < 0.23) break;
        const up = m[13] > 3.2 ? o.tall : 1;
        m[12] += offsetX;
        m[14] += offsetZ;
        m[13] = 1.98 + (m[13] - 1.98) * up;
        m[1] *= up;
        m[5] *= up;
        m[9] *= up;
        tone.multiplyScalar(1.02 + 0.081 * sin(1.8 * o.id));
        const entry = [unit.clone(), tone.clone()];
        if (r[0] * r[1] > 4.86) big.push(entry);
        else list.push(entry);
      }
      if (big.length) {
        const key = source.name;
        if (!groups.has(key)) groups.set(key, { g: source.geometry, m: source.material, v: [] });
        groups.get(key).v.push(...big);
      }
      if (!list.length) continue;
      const part = new T.InstancedMesh(source.geometry, source.material, list.length);
      part.receiveShadow = true;
      part.name = source.name;
      list.forEach(([m, c], k) => {
        part.setMatrixAt(k, m);
        part.setColorAt(k, c);
      });
      pack.add(part);
    }
    proxies.push({ o, pack });
    pack.visible = false;
    root.add(pack);
  }
  for (const [key, { g, m, v }] of groups) {
    const a = new T.InstancedMesh(g, m, v.length);
    a.name = 'Outer/' + key;
    v.forEach(([matrix, c], i) => {
      a.setMatrixAt(i, matrix);
      a.setColorAt(i, c);
    });
    root.add(a);
  }
  function update(x, z, t, bird = false, flight = false, shot = null) {
    for (const { o, pack } of proxies)
      pack.visible = !bird && !shot && Math.hypot(x - o.x, z - o.z) < 137;
    for (const e of nodes) {
      const { o } = e;
      const distance = (x, z) =>
        Math.hypot(max(0, abs(x - o.x) - o.w / 2), max(0, abs(z - o.z) - o.d / 2));
      // Fix the draw budget for the entire take, including the reflection pass.
      let dist = bird ? 335 : distance(x, z);
      if (shot)
        dist = flight
          ? max(0, abs(o.x + 50) - o.w * 0.5)
          : [3, 4, 5, 17].includes(shot.id)
            ? distance(0, -32)
            : [7, 11].includes(shot.id)
              ? distance(-45, 84)
              : shot.id === 12
                ? distance(0, 171)
                : 360;
      const limit = min(2.45, max(0, dist - 32) * 0.0078);
      if (e.limit !== limit) {
        for (const set of e.details) set(limit);
        e.limit = limit;
      }
      if (dist < 75) e.model.look(t);
    }
  }
  return { root, update, nodes };
}
