import { railScale } from './plan.js';
import { portHouses } from './waterfront.js';
import * as T from 'three';
import { buildDeck } from './build-terrace.js';
import digits from './numbers.json';
const { sin, cos, PI, sqrt, abs } = Math,
  tau = 2 * PI;
export const V = (x, y, z) => new T.Vector3(x, y, z);
export function build() {
  const root = new T.Group(),
    pools = new Map(),
    geo = new Map(),
    colors = new Map();
  let seed = 73515;
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    pick = (a) => a[Math.floor(rng() * a.length)];
  let zone = 'Masonry',
    mat = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const pearl = 0xffefce,
    chalk = 0xfff7e5,
    stone = 0xd6d6ce,
    ash = 0x9faeb9,
    slate = 0x63728a,
    navy = 0x22334d,
    ink = 0x14243d,
    tile = 0x206398,
    gold = 0xcf8946;
  const tmp = new T.Object3D(),
    offset = new T.Matrix4();
  function push(key, make, x, y, z, w, h, d, col, rx = 0, ry = 0, rz = 0) {
    let id = zone + ':' + key,
      arr = pools.get(id);
    if (!arr) {
      if (!geo.has(key)) geo.set(key, make());
      arr = [];
      pools.set(id, arr);
    }
    tmp.position.set(x, y, z);
    tmp.rotation.set(rx, ry, rz, 'YXZ');
    tmp.scale.set(w, h, d);
    tmp.updateMatrix();
    if (!colors.has(col)) colors.set(col, new T.Color(col));
    arr.push([new T.Matrix4().multiplyMatrices(offset, tmp.matrix), colors.get(col)]);
  }
  const at = (a = 0, r = 0, Y = 0, l = 0, turn = 0) => {
    offset.makeRotationY(a + turn);
    offset.setPosition(sin(a) * r + cos(a) * l, Y, cos(a) * r - sin(a) * l);
  };
  const box = (x, y, z, w, h, d, c, rx, ry, rz) =>
    push('block', () => new T.BoxGeometry(), x, y, z, w, h, d, c, rx, ry, rz);
  function cyl(x, y, z, r, h, c, k = 1, n = 48, rx = 0, rz = 0) {
    push(
      'column' + k + 'n' + n,
      () => new T.CylinderGeometry(k, 1, 1, n),
      x,
      y,
      z,
      r,
      h,
      r,
      c,
      rx,
      0,
      rz,
    );
  }
  function band(r, y, h, c, k = 1) {
    cyl(0, y, 0, r, h, c, k, 160);
  }
  function dome(x, y, z, r, h, d, c) {
    push('dome', () => new T.SphereGeometry(1, 24, 10, 0, tau, 0, PI / 2), x, y, z, r, h, d, c);
  }
  function barrel(x, y, z, w, h, d, c, angle = 0) {
    push(
      'vault',
      () => new T.CylinderGeometry(1, 1, 1, 12, 1, false, -PI / 2, PI),
      x,
      y,
      z,
      w / 2,
      d,
      h,
      c,
      -PI / 2,
      angle,
    );
  }
  function arch(x, y, z, r, thick, depth, c) {
    push(
      'arch' + thick,
      () => {
        let s = new T.Shape();
        s.absarc(0, 0, 1, 0, PI, false);
        s.absarc(0, 0, 1 - thick, PI, 0, true);
        s.closePath();
        return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 12 });
      },
      x,
      y,
      z,
      r,
      r,
      depth,
      c,
    );
  }
  function rod(a, b, w, c) {
    let v = V(...b).sub(V(...a)),
      m = V(...a).lerp(V(...b), 0.5);
    const e = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v.clone().normalize()),
      'YXZ',
    );
    box(m.x, m.y, m.z, w, v.length(), w, c, e.x, e.y, e.z);
  }
  function digit(n, x, y, z, h, c) {
    push(
      'no' + n,
      () => {
        const p = new T.ShapePath();
        for (const [m, ...args] of digits[n])
          if (m !== 'closePath') p[m](...args);
          else p.currentPath.closePath();
        const g = new T.ExtrudeGeometry(p.toShapes(false), {
          depth: 18,
          bevelEnabled: false,
          curveSegments: 6,
        });
        g.center();
        g.scale(1 / 1466, 1 / 1466, 1 / 1466);
        return g;
      },
      x,
      y,
      z,
      h,
      h,
      h,
      c,
    );
  }
  function opening(x, y, z, w, h, c = chalk) {
    const r = w * 0.5;
    box(x, y + (h - r) * 0.5, z, w, h - r, 0.28, ink);
    barrel(x, y + h - r, z, w, r, 0.28, ink);
    for (let i of [-1, 1]) box(x + i * (r + 0.24), y + (h - r) * 0.5, z + 0.22, 0.58, h - r, 0.76, c);
    arch(x, y + h - r, z - 0.12, r + 0.55, 0.13, 0.84, c);
  }
  const homes = [
    0xf6bd92, 0xb7cfd0, 0xe9b6ae, 0xfce9cc, 0xeab771, 0xefaa7e, 0xffe1a1, 0xfef1d9, 0xffefd8, 0xe1c8b7,
    0xf6ce89, 0xeecebc, 0xffe8c2, 0xfff1ce, 0xe3c0a2, 0xe6edf1, 0xeaa289, 0xc0d3cc,
  ];
  const roofs = [
    0x356881, 0x287877, 0x5d567b, 0x963728, 0xb94026, 0xd95330, 0xdb623c, 0xa22f21, 0xbf4928, 0xe47448,
    0xce5639,
  ];
  function home(w, h, d, big = false) {
    const wall = pick(homes),
      roof = pick(roofs),
      trim = pick([pearl, chalk, 0xe9c39b]),
      shade = pick([navy, 0x3b5467, 0x596270, 0x305568]);
    box(0, h * 0.5, 0, w, h, d, wall);
    box(0, h - 0.16, 0, w + 0.18, 0.34, d + 0.21, trim);
    const vault = rng() < 0.67;
    if (vault) {
      barrel(0, h, 0, w + 0.38, w * 0.32, d + 0.39, roof);
      barrel(0, h, d / 2 + 0.203, w * 0.89, w * 0.264, 0.04, wall);
      if (big || rng() < 0.55) {
        barrel(0, h + 0.1, d / 2 + 0.24, w * 0.23, w * 0.12, 0.065, shade);
        box(0, h + 0.1, d * 0.5 + 0.3, w * 0.32, 0.13, 0.09, trim);
      }
    } else {
      const rh = w * 0.3;
      for (const sign of [-1, 1])
        box(sign * w * 0.255, h + rh * 0.5, 0, w * 0.63, 0.24, d + 0.43, roof, 0, 0, -sign * 0.535);
      push(
        'gable',
        () => {
          let s = new T.Shape();
          s.moveTo(-0.5, 0);
          s.lineTo(0.5, 0);
          s.lineTo(0, 1);
          s.closePath();
          return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
        },
        0,
        h,
        -d / 2,
        w,
        rh,
        d,
        wall,
      );
    }
    if (rng() < 0.46) {
      box(w * 0.29, h + 0.77, -d * 0.24, 0.56, 1.94, 0.61, wall);
      box(w * 0.29, h + 1.78, -d * 0.24, 0.8, 0.24, 0.77, roof);
    }
    const floors = Math.max(2, Math.round(h / 2.45)),
      cols = w > 5.7 ? 3 : 2;
    for (let j = 0; j < floors; j++) {
      const yy = (h * (j + 0.48)) / floors;
      if (j && big) box(0, (h * j) / floors, d / 2 + 0.05, w, 0.14, 0.22, trim);
      for (let k = 0; k < cols; k++) {
        let x = w * ((k + 0.5) / cols - 0.5),
          ww = (w / cols) * 0.37,
          door = !j && k === 0;
        box(x, yy - (door ? 0.24 : 0), d * 0.5 + 0.044, ww, door ? 1.68 : 1.09, 0.125, shade);
        if (big || j === floors - 1) box(x, yy - 0.55, d * 0.5 + 0.1, ww + 0.29, 0.12, 0.25, trim);
        if (big) {
          barrel(x, yy + 0.52, d * 0.5 + 0.05, ww, ww * 0.44, 0.13, shade);
          box(x, yy, d * 0.5 + 0.13, 0.065, 1.04, 0.05, trim);
        }
      }
      if (big || rng() < 0.4)
        for (let sign of [-1, 1])
          for (let t of [-0.22, 0.22]) box(sign * w * 0.5, yy, t * d, 0.13, 1.12, 0.78, shade);
    }
    // Full-depth shutter pairs and corner trim on the residential banks.
    const code = Math.round(5 * offset.elements[12] + 3 * offset.elements[14]);
    if (big) {
      const shutter = [0x395d66, 0x974335, 0x32675b, 0x526785][Math.abs(code) % 4];
      for (const sx of [-1, 1]) {
        box(sx * (w * 0.5 - 0.096), h * 0.5, d * 0.5 + 0.055, 0.183, h - 0.1, 0.145, trim);
        for (let j = 0; j < floors; j++) {
          const y = (h * (j + 0.48)) / floors;
          box(sx * w * 0.5, y, 0, 0.13, 1.16, 0.78, shade);
          box(sx * (w * 0.5 + 0.05), y - 0.6, 0, 0.19, 0.115, 1, trim);
        }
      }
      for (let j = 1; j < floors; j++)
        for (let k = 0; k < cols; k++) {
          const x = w * ((k + 0.5) / cols - 0.5),
            y = (h * (j + 0.48)) / floors;
          const unit = w / cols;
          if ((code + j + k) % 3) {
            for (const s of [-1, 1])
              box(
                x + s * unit * 0.27,
                y,
                d * 0.5 + 0.18,
                0.126 * unit,
                1.1,
                0.095,
                shutter,
                0,
                s * 0.26,
              );
          } else {
            box(x, y - 0.49, d * 0.5 + 0.34, 0.65 * unit, 0.22, 0.44, 0xa95339);
            box(x, y - 0.34, d * 0.5 + 0.34, 0.58 * unit, 0.16, 0.38, 0x467346);
          }
        }
      if (Math.abs(code) % 4 < 2) {
        const y = (h * (floors - 1)) / floors;
        box(0, y + 0.16, d * 0.5 + 0.46, w * 0.79, 0.16, 0.98, trim);
        box(0, y + 0.88, d * 0.5 + 0.88, w * 0.8, 0.063, 0.083, navy);
        for (let j = -5; j <= 5; j++)
          box(j * w * 0.078, y + 0.51, d * 0.5 + 0.88, 0.042, 0.74, 0.069, navy);
      }
    }
    if (big && rng() < 0.65) {
      box(0, 2.6, d * 0.5 + 0.5, w * 0.84, 0.17, 1.4, pick(roofs), 0.29);
      box(0, 0.28, d * 0.5 + 0.4, w + 0.26, 0.56, 1.24, ash);
    }
  }
  // Curving retaining walls and the pitched bed below the city.
  at();
  band(108, 13.6, 32, stone);
  band(108.8, 1, 4.1, slate);
  band(109, 3.5, 0.8, ash);
  for (const [y, r, h, c] of [
    [27.8, 108.8, 0.65, slate],
    [28.6, 109, 0.72, ash],
    [29.37, 109.4, 1.05, pearl],
  ])
    band(r, y, h, c);

  for (let i = 0; i < 128; i++) {
    const a = (i * tau) / 128;
    at(a, 108.21);
    if (i % 2 === 0) box(0, 14.8, 0, 0.26, 23.9, 0.39, ash);
    for (let j = 0; j < 6; j++)
      if (rng() < 0.55)
        box(
          (rng() - 0.5) * 3,
          5 + 3.45 * j + rng() * 2,
          -0.16,
          0.8 + rng() * 2,
          0.46 + rng() * 0.45,
          0.16,
          pick([0xc0c2bb, 0xe9dfc9, 0xb6bfc1]),
        );
  }
  // Each street has a walkable cross-section. Local +Z points from shop to quay.
  const N = 8,
    liquids = [],
    signs = [],
    levels = [],
    waters = [];
  function ribbon(R0, R1, theta, extent, y, h, color, name = 'ring') {
    const steps = Math.max(2, Math.ceil((R1 * extent) / 1.35));
    const key = name + '_' + [R0, R1, extent.toFixed(5)].join('_');
    at(theta);
    push(
      key,
      () => {
        const p = [],
          ids = [];
        function v(a, r, Y) {
          return [Math.sin(a) * r, Y, Math.cos(a) * r];
        }
        function face(a, b, c, d) {
          let k = p.length / 3;
          p.push(...a, ...b, ...c, ...d);
          ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
        }
        for (let i = 0; i < steps; i++) {
          let a = (i * extent) / steps,
            b = ((i + 1) * extent) / steps;
          face(v(a, R0, 1), v(a, R1, 1), v(b, R1, 1), v(b, R0, 1));
          face(v(a, R1, 0), v(b, R1, 0), v(b, R1, 1), v(a, R1, 1));
          face(v(b, R0, 0), v(a, R0, 0), v(a, R0, 1), v(b, R0, 1));
        }
        for (let a of [0, extent]) face(v(a, R0, 0), v(a, R1, 0), v(a, R1, 1), v(a, R0, 1));
        const g = new T.BufferGeometry();
        g.setIndex(ids);
        g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        g.computeVertexNormals();
        return g;
      },
      0,
      y - h,
      0,
      1,
      h,
      1,
      color,
    );
  }
  const wood = 0x734329,
    oak = 0xb07946,
    brass = 0xf1b450,
    iron = 0x223e48,
    glass = 0x274458;
  const awnings = [0xae392a, 0x12655c, 0x20568c, 0xbc6227, 0x722c41, 0x347891, 0x365b4d];
  const titles = ['FRUTTA', 'CAFFÈ', 'FORNO', 'MARINA', 'FIORI', 'LIBRI', 'GELATO'];
  function bead(x, y, z, r, c, h = r, d = r) {
    push('bead', () => new T.IcosahedronGeometry(1, 0), x, y, z, r, h, d, c);
  }
  function shrub(x, y, z, s, tree = false) {
    cyl(x, y + 0.22 * s, z, 0.31 * s, 0.44 * s, 0xc56a43, 1.29, 8);
    cyl(x, y + 0.45 * s, z, 0.422 * s, 0.09 * s, 0xe09163, 1, 8);
    if (tree) cyl(x, y + 1.39 * s, z, 0.086 * s, 2.3 * s, wood, 1, 7);
    const Y = y + (tree ? 2.52 : 0.77) * s,
      k = s * (tree ? 1.23 : 0.55);
    for (let j = 0; j < 6; j++)
      bead(
        x + k * 0.52 * cos(j * 2.4),
        Y + ((0.39 * j) / 5) * k,
        z + k * 0.49 * sin(j * 2.4),
        0.68 * k,
        [0x236041, 0x42814a, 0x599444, 0x7ba64e, 0x439555, 0x91b644][j],
        k * (tree ? 0.79 : 0.54),
      );
  }
  function lantern() {
    cyl(0, 0.2, 0, 0.17, 0.42, iron, 0.81, 8);
    cyl(0, 1.57, 0, 0.071, 2.78, iron, 0.78, 8);
    cyl(0, 2.84, 0, 0.18, 0.12, brass, 1, 8);
    cyl(0, 3.1, 0, 0.171, 0.49, 0xffe7a3, 1.29, 6);
    cyl(0, 3.45, 0, 0.31, 0.26, iron, 0.19, 6);
    for (let s of [-1, 1]) box(s * 0.158, 3.09, 0.088, 0.031, 0.51, 0.039, iron, 0, 0, -s * 0.11);
  }
  function pole() {
    cyl(0, 0.34, 0, 0.093, 2.52, pearl, 1, 10);
    for (let i = 0; i < 6; i++) cyl(0, -0.79 + 0.411 * i, 0, 0.098, 0.217, 0xcd3830, 1, 10);
    cyl(0, 1.54, 0, 0.154, 0.17, tile, 1, 10);
    cyl(0, 1.68, 0, 0.17, 0.12, brass, 0.55, 10);
    bead(0, 1.83, 0, 0.118, 0x3070a7);
  }
  function boutique(w, floors, kind, accent, deck, lot) {
    const H = 3.78 + floors * 2.36,
      { tint, roof } = lot,
      z = 0;
    const shutter = pick([0x295264, 0x2f635e, 0x823e2e, 0x497583, 0xa46d35]);
    box(0, H * 0.5, -1.97, w, H, 3.94, tint);
    box(0, 0.26, 0.071, w, 0.52, 0.23, 0xb5a994);
    box(0, H - 0.09, -1.96, w + 0.24, 0.27, 4.23, pearl);
    box(0, H - 0.34, 0.12, w + 0.15, 0.12, 0.39, 0xc2966e);
    const sector = Math.atan2(offset.elements[12], offset.elements[14]);
    const accentRoof = lot.roof;
    const eaves = offset.clone();
    offset
      .multiply(new T.Matrix4().makeTranslation(0, H * (1 - lot.pitch), 0))
      .scale(V(1, lot.pitch, 1));
    function tileTint(gain) {
      return new T.Color(roof).multiplyScalar(gain).getHex();
    }
    barrel(0, H, -1.96, w + 0.34, w * 0.338, 4.42, accentRoof);
    barrel(0, H, 0.266, w * 0.882, w * 0.284, 0.054, tint);
    barrel(0, H + 0.025, 0.3, w * 0.38, w * 0.14, 0.09, trimTone(deck));
    barrel(0, H + 0.028, 0.361, w * 0.29, w * 0.116, 0.065, glass);
    box(0, H + 0.22, 0.406, 0.081, 0.52, 0.06, pearl);
    box(0, H, 0.392, w * 0.53, 0.12, 0.26, pearl);
    for (let f = 0; f < 3; f++)
      barrel(0, H, -3.51 + 1.52 * f, w + 0.395, w * 0.343, 0.078, tileTint(0.69));
    if (!lot.landing && lot.detail < 0.42) {
      box(0.32 * w, H + 1.1, -2.9, 0.56, 2.52, 0.59, tint);
      box(0.32 * w, H + 2.4, -2.9, 0.82, 0.22, 0.78, roof);
    }
    // Cluster skylights and belvederes above the ridge, away from the roof run.
    const typ = Math.abs(Math.round(sector * 721) + kind * 13 + deck * 23) % 23;
    if (!lot.landing && lot.detail > 0.74 && lot.pitch > 0.82) {
      const crest = H + w * 0.338;
      if (typ % 3 === 1) {
        const top = crest + 1.64 + deck * 0.21;
        cyl(0, (crest - 0.64 + top) / 2, -1.96, 1.16, top - crest + 0.64, tint, 1, 12);
        cyl(0, top - 0.59, -1.96, 1.19, 0.97, glass, 1, 12);
        for (let i = 0; i < 8; i++)
          cyl(
            1.18 * cos((i * PI) / 4),
            top - 0.56,
            -1.96 + 1.18 * sin((i * PI) / 4),
            0.1,
            1.16,
            pearl,
            1,
            6,
          );
        cyl(0, top, -1.96, 1.42, 0.18, pearl, 1, 12);
        dome(0, top, -1.96, 1.36, 1.61, 1.36, typ ? 0x327473 : accentRoof);
        cyl(0, top + 1.81, -1.96, 0.112, 0.72, brass, 0.28, 8);
      } else {
        box(0, crest - 0.14, -1.96, 2.51, 1.96, 2.32, tint);
        box(0, crest + 0.39, -0.776, 1.94, 0.52, 0.073, glass);
        box(0, crest + 0.42, -0.724, 0.12, 0.62, 0.06, pearl);
        barrel(0, crest + 0.82, -1.96, 2.78, 0.87, 2.65, accentRoof);
      }
    }
    // The upper wards are seen at eye level from the roof run.
    const angle = Math.atan2(offset.elements[12], offset.elements[14]);
    if (angle < 0 && angle > -0.49) {
      const half = (w + 0.34) * 0.5,
        h = w * 0.338;
      const tile = [0.83, 0.96, 1.06, 1.11, 0.92, 1.17].map(tileTint);
      const ridgeTint = tileTint(1.33);
      for (let i = 0; i < 24; i++) {
        const a = PI * ((i + 0.5) / 24 - 0.5),
          dx = half * cos(a),
          dy = -h * sin(a);
        const slope = Math.atan2(dy, dx),
          width = (PI * Math.hypot(dx, dy)) / 24;
        for (let j = 0; j < 7; j++) {
          box(
            half * sin(a),
            H + h * cos(a),
            -1.96 + (j - 3) * 0.631,
            width - 0.009,
            0.084,
            0.622,
            tile[(i * 5 + j * 13 + i * j + deck * 3) % 6],
            0,
            0,
            slope,
          );
        }
        const b = a + PI / 48;
        box(
          (half + 0.042) * sin(b),
          H + (h + 0.042) * cos(b),
          -1.96,
          0.063,
          0.068,
          4.44,
          ridgeTint,
          0,
          0,
          slope,
        );
      }
      barrel(0, H, -4.191, w * 0.9, w * 0.295, 0.094, pearl);
      barrel(0, H, -4.24, w * 0.795, w * 0.248, 0.087, trimTone(deck));
      box(0, H - 0.056, -4.18, w + 0.28, 0.195, 0.41, pearl);
      for (const side of [-1, 0, 1]) {
        const X = side * w * 0.172;
        box(X, H + 0.627, -4.32, 0.75, 0.993, 0.085, glass);
        barrel(X, H + 1.117, -4.32, 0.76, 0.37, 0.09, glass);
        box(X, H + 0.104, -4.4, 1.019, 0.115, 0.21, chalk);
        box(X, H + 0.75, -4.38, 0.052, 1.27, 0.058, pearl);
        box(X, H + 1.08, -4.38, 0.78, 0.062, 0.07, pearl);
      }
      if (floors === 3) {
        box(0, H - 1.89, -4.087, w, 0.124, 0.34, pearl);
        for (const j of [-1, 0, 1]) {
          const X = j * w * 0.31;
          box(X, H - 1.12, -4.096, 1.34, 1.28, 0.19, pearl);
          box(X, H - 1.12, -4.21, 1.115, 1.085, 0.128, glass);
          box(X, H - 1.12, -4.29, 0.06, 1.16, 0.055, pearl);
          for (const s of [-1, 1]) box(X + s * 0.838, H - 1.12, -4.144, 0.31, 1.32, 0.107, shutter);
        }
      }
    }
    offset.copy(eaves);
    let cols = w > 7.9 ? 3 : 2;
    for (let j = 0; j < floors; j++) {
      let Y = 4.76 + 2.36 * j;
      box(0, Y - 1.03, 0.044, w, 0.138, 0.22, pearl);
      for (let k = 0; k < cols; k++) {
        let X = ((k + 0.5) / cols - 0.5) * w;
        box(X, Y, 0.066, 1.08, 1.6, 0.183, pearl);
        box(X, Y, 0.17, 0.884, 1.46, 0.055, glass);
        box(X, Y, 0.212, 0.044, 1.46, 0.043, pearl);
        box(X, Y + 0.32, 0.211, 0.91, 0.054, 0.043, pearl);
        box(X, Y - 0.78, 0.201, 1.4, 0.14, 0.48, stone);
        for (let s of [-1, 1]) box(X + s * 0.722, Y, 0.146, 0.349, 1.51, 0.12, shutter, 0, s * 0.16);
        if (j === 0 && k % 2 === 0) {
          box(X, Y - 0.62, 0.48, 1.17, 0.27, 0.34, wood);
          for (let t = -2; t <= 2; t++)
            bead(
              X + t * 0.2,
              Y - 0.45,
              0.48,
              0.179,
              t % 2 ? 0x55804b : pick([0xff956e, 0xf15552, 0xf4c167]),
            );
        }
      }
    }
    if (floors > 1) {
      let y = 6.09;
      box(0, y, 0.34, w * 0.79, 0.19, 0.84, pearl);
      box(0, y + 0.85, 0.744, w * 0.807, 0.076, 0.078, iron);
      for (let t = -6; t <= 6; t++) box(t * w * 0.065, y + 0.45, 0.732, 0.044, 0.83, 0.044, iron);
    }
    // Recessed shop glazing, raised joinery, door, handle and brass fascia.
    box(0, 1.78, 0.09, w - 0.15, 3.21, 0.34, wood);
    let dx = -w * 0.29,
      rx = w * 0.146,
      rw = w * 0.545;
    box(dx, 1.26, 0.319, 1.27, 2.5, 0.17, accent);
    box(dx, 1.69, 0.413, 0.92, 1.36, 0.058, glass);
    box(dx, 0.56, 0.414, 0.94, 0.55, 0.061, wood);
    box(dx + 0.47, 1.07, 0.47, 0.062, 0.45, 0.124, brass);
    box(rx, 1.49, 0.301, rw, 1.95, 0.12, glass);
    for (let j of [-1, 0, 1]) box(rx + j * rw * 0.248, 1.51, 0.42, 0.075, 1.98, 0.112, oak);
    box(rx, 2.04, 0.42, rw, 0.088, 0.128, oak);
    box(rx, 0.5, 0.435, rw + 0.24, 0.14, 0.38, pearl);
    for (let s of [-1, 1]) {
      box(s * (w * 0.5 - 0.17), 1.68, 0.325, 0.28, 3.4, 0.34, pearl);
      box(s * (w * 0.5 - 0.17), 0.27, 0.377, 0.41, 0.54, 0.41, stone);
    }
    box(0, 3.31, 0.38, w - 0.26, 0.766, 0.28, accent);
    box(0, 3.72, 0.39, w, 0.1, 0.43, brass);
    const marker = V(0, 3.31, 0.544).applyMatrix4(offset);
    signs.push([
      titles[kind],
      marker,
      Math.atan2(offset.elements[8], offset.elements[10]),
      Math.min(w - 0.58, 4.26) * 0.52,
      deck,
    ]);
    const stripe = (w - 0.46) / 11;
    for (let j = -5; j <= 5; j++) {
      let c = j % 2 ? accent : 0xffe9bd;
      box(j * stripe, 2.668, 1.075, stripe + 0.004, 0.089, 1.65, c, 0.262);
      box(j * stripe, 2.348, 1.858, stripe + 0.004, 0.232, 0.098, c);
    }
    for (let i of [-1, 1])
      rod([i * (w * 0.5 - 0.36), 1.96, 0.42], [i * (w * 0.5 - 0.36), 2.42, 1.86], 0.054, iron);
    if (kind === 0 || kind === 2 || kind === 4 || kind === 5) {
      box(rx, 0.39, 1.03, rw, 0.77, 0.8, oak);
      box(rx, 0.82, 1.05, rw + 0.18, 0.11, 0.94, wood);
      for (let j = -1; j <= 1; j++) {
        let X = rx + (j * rw) / 3;
        box(X, 0.92, 1.08, rw * 0.31, 0.21, 0.72, 0xcf9650);
        if (kind === 5)
          for (let i = 0; i < 6; i++)
            box(
              X + (0.5 - i * 0.2) * rw * 0.21,
              1.21,
              1,
              0.091,
              0.41 + rng() * 0.2,
              0.27,
              pick(awnings),
            );
        else if (kind === 4) shrub(X, 0.97, 1, 0.66);
        else
          for (let i = 0; i < 8; i++)
            bead(
              X + ((i % 4) - 1.5) * rw * 0.066,
              1.07 + 0.051 * (i % 2),
              0.916 + Math.floor(i / 4) * 0.285,
              0.143,
              kind === 2 ? 0xe5a15a : [0xe85732, 0xd2ba44, 0x7da93d][j + 1],
              0.16,
              kind === 2 ? 0.29 : 0.139,
            );
      }
    } else if (kind === 3) {
      for (let i = 0; i < 3; i++) {
        cyl(0.15 + i * 0.81, 0.54, 0.97, 0.335, 1.08, oak, 1, 10);
        for (let y of [0.19, 0.85]) cyl(0.15 + i * 0.81, y, 0.97, 0.351, 0.09, iron, 1, 10);
      }
    } else {
      let xp = rx;
      cyl(xp, 0.8, 1.46, 0.561, 0.083, pearl, 1, 14);
      cyl(xp, 0.388, 1.46, 0.083, 0.78, iron, 1, 8);
      for (let s of [-1, 1]) {
        box(xp + s * 0.83, 0.46, 1.46, 0.5, 0.1, 0.52, oak);
        box(xp + s * 1.05, 0.84, 1.46, 0.099, 0.72, 0.5, oak);
        for (let j of [-1, 1]) box(xp + s * 0.83, 0.225, 1.46 + j * 0.184, 0.082, 0.451, 0.071, iron);
      }
      cyl(xp, 0.965, 1.46, 0.1, 0.24, accent, 1.15, 8);
    }
    if (rng() < 0.47) shrub(-w * 0.423, 0.04, 0.985, 0.88);
    // A stall keeper in front of alternating shop doors.
    if ((signs.length + deck * 3) % 4 === 1) {
      const skin = pick([0xc5805b, 0xefbc8e, 0xffc99a]),
        coat = pick(awnings),
        hair = pick([0x322131, 0x5b3830, 0x6d3c29]);
      const X = -w * 0.285,
        Z = 1.15;
      for (let s of [-1, 1]) {
        cyl(X + 0.106 * s, 0.42, Z, 0.087, 0.771, slate, 1.21, 7);
        bead(X + 0.106 * s, 0.091, Z + 0.052, 0.117, ink, 0.095, 0.178);
        rod([X + 0.203 * s, 1.273, Z], [X + 0.297 * s, 0.981, Z + 0.094], 0.123, coat);
        rod([X + 0.297 * s, 0.981, Z + 0.094], [X + 0.176 * s, 1.067, Z + 0.262], 0.103, skin);
        bead(X + 0.176 * s, 1.067, Z + 0.262, 0.076, skin);
      }
      cyl(X, 1.026, Z, 0.211, 0.666, coat, 1.14, 10);
      cyl(X, 1.364, Z, 0.183, 0.089, pearl, 1.27, 8);
      cyl(X, 1.424, Z, 0.103, 0.187, skin, 1.09, 8);
      dome(X, 1.505, Z + 0.045, 0.178, 0.276, 0.178, skin);
      cyl(X, 1.493, Z + 0.045, 0.124, 0.154, skin, 1.48, 10);
      dome(X, 1.638, Z, 0.199, 0.193, 0.221, hair);
      for (let s of [-1, 1]) bead(X + 0.082 * s, 1.591, Z + 0.194, 0.023, ink, 0.032, 0.021);
      if (kind < 4) {
        cyl(X, 1.702, Z, 0.305, 0.045, brass, 1, 14);
        cyl(X, 1.765, Z, 0.214, 0.13, pearl, 0.87, 12);
      }
    }
  }
  function trimTone(i) {
    return [0xf3e6cc, 0xf6ddad, 0xded8bb, 0xead3af, 0xecdbc7][i];
  }

  for (let i = 0; i < 5; i++)
    buildDeck(i, {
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
      waters,
      levels,
      liquids,
      home,
      zone: (n) => {
        zone = n;
      },
      scale: (s) => offset.scale(V(s, s, s)),
    });
  zone = 'Crown';
  at();
  at();
  for (let [r, y, h, c, k] of [
    [35, 67, 11, stone],
    [35.5, 63, 0.82, slate],
    [35.5, 64, 1, pearl],
    [35.5, 71, 1, slate],
    [36, 72, 0.96, ash],
    [36.65, 73, 1.1, pearl],
    [36.7, 74.3, 1.73, stone],
    [37, 75.4, 0.63, chalk],
    [35.9, 75.47, 0.15, 0x1d718d],
    [8, 79, 6, pearl, 0.54],
    [4.32, 85, 6, stone, 0.72],
    [3.1, 89, 2, ash, 1.82],
    [5.6, 91.6, 3.4, slate, 2.4],
    [13.44, 94.9, 3.4, stone, 1.1],
    [15.1, 97, 1.22, chalk],
    [14.54, 97.65, 0.17, 0x53d0ee],
    [4.3, 100, 5, stone, 0.58],
    [2.5, 106, 7, pearl, 0.9],
    [2.25, 110, 2, slate, 2.03],
    [4.6, 112.15, 2.4, ash, 1.84],
    [8.6, 114.8, 3, stone],
    [9, 116.42, 0.72, pearl],
    [8.61, 116.8, 0.24, 0x52cff4],
  ])
    band(r, y, h, c, k);
  for (let i = 0; i < N; i++) {
    at((i * tau) / N, 35.2);
    opening(0, 62.9, 0, 7.4, 7.6);
    at((i * tau) / N + PI / N, 35.13);
    box(0, 67.4, 0, 0.6, 5, 0.25, ash);
  }
  for (let i = 0; i < 60; i++) {
    at((tau * i) / 60, 14.37);
    box(0, 95.15, 0, 0.33, 2.69, 0.53, pearl);
  }
  for (let i = 0; i < 4; i++) {
    at((tau * i) / 4, 14.62);
    box(0, 94.74, 0, 5.1, 5.14, 1, slate);
    box(0, 94.74, 0.55, 4.5, 4.6, 0.21, pearl);
    digit(7, 0, 94.84, 0.72, 3.8, navy);
  }
  zone = 'Docks';
  for (let i = 0; i < 7; i++) {
    const a = ((i - 1.5) * tau) / 7;
    at(a, 108);
    box(0, 15, 0, 13.6, 30, 1.98, ash);
    box(0, 15, 1.1, 11.54, 26, 0.47, stone);
    digit(i + 1, 0, 18.32, 1.65, 12.4, ink);
    for (let k of [-1, 1]) {
      let x = k * 6.6;
      box(x, 15, 1.2, 1.54, 31, 3.1, stone);
      box(x, 15, 2.8, 0.7, 30, 0.25, chalk);
      barrel(x, 30.36, 1.3, 1.56, 1.4, 2.9, pearl);
      box(x * 1.09, 5.2, 4.2, 2.4, 10.5, 7.5, stone);
      barrel(x * 1.09, 10.42, 4.2, 2.5, 1.38, 7.6, chalk);
      box(x * 0.79, 34, 3.71, 1.16, 14, 1.55, slate, 0.45);
      cyl(x * 0.79, 39.6, 6.55, 1.1, 1.48, 0x72503d, 1, 16, 0, PI / 2);
      rod([x * 0.79, 39.5, 6.55], [x * 0.79, 29, 0.45], 0.19, ink);
    }
    box(0, 39.6, 6.55, 10.6, 0.23, 0.23, ink);
    for (let t = 0; t < 26; t++) box(0, 10.4 - t * 0.4, 1 + t * 0.44, 11.5, 0.52, 1, stone);
    for (let k of [-1, 1]) {
      let a2 = a + k * 0.192;
      at(a2, 108);
      box(0, 15, 0, 14.8, 30, 1.85, stone);
      opening(0, 7, 1.02, 12, 23.1, slate);
      arch(0, 24.1, 1.7, 7.3, 0.14, 1, pearl);
      for (let s of [-1, 1]) {
        box(6.78 * s, 12.08, 2.1, 1, 24.2, 1, pearl);
        box(6.79 * s, 5.8, 10, 1.26, 7.4, 22, stone, 0.47);
        box(6.79 * s, 9.2, 11.67, 1.62, 0.43, 22, pearl, 0.47);
      }
      box(0, 3.72, 11.5, 12.1, 1.42, 22.4, 0x21566c, 0.476);
      liquids.push([a2, 0, 10.6, 109.7, 0, 0.1, 130, 11.95, 1]);
    }
  }
  // The service arcade breaks up the high retaining wall behind the station.
  zone = 'Dock loggias';
  for (let j = 0; j < 7; j++) {
    const centre = ((j - 1) * tau) / 7;
    const count = j === 1 ? 11 : 9;
    for (let k = 0; k < count; k++) {
      const a = centre + (k - (count - 1) * 0.5) * 0.031;
      at(a, 108.56, 0);
      box(0, 22.96, 0, 3.54, 8.65, 1.04, stone);
      box(0, 19.06, 0.42, 3.57, 0.28, 1.22, ash);
      opening(0, 19.38, 0.53, 2.14, 5.56, pearl);
      box(0, 19.49, 0.76, 2.63, 0.28, 0.69, pearl);
      for (const s of [-1, 1]) cyl(s * 1.43, 22.57, 0.63, 0.113, 6.63, pearl, 1, 8);
      box(0, 26.36, 0.53, 3.52, 0.224, 1.04, pearl);
      if (k % 3 === 0) box(0, 25.68, 0.78, 0.83, 0.63, 0.32, ash);
    }
  }
  zone = 'Blue Station';
  at(0, 112);
  box(0, 1, 0, 47, 2.65, 12.4, ash);
  box(0, 5.25, 0, 46, 7.1, 10.1, pearl);
  box(0, 9.6, 0, 47, 1.68, 11.1, tile);
  barrel(0, 10.2, 0, 11, 2.72, 47.1, 0x1469ac, PI / 2);
  for (let i = -7; i <= 7; i++) if (abs(i) > 1) opening(i * 3.04, 2.12, 5.1, 2, 5.83, stone);
  box(0, 7.6, 4.1, 10.1, 12.4, 9.4, stone);
  box(0, 13.86, 4.1, 11.3, 0.64, 10.1, pearl);
  dome(0, 14.18, 3.61, 5.5, 6.5, 5.5, 0x2277ac);
  for (let j = 0; j < 18; j++) {
    let a = (tau * j) / 18;
    rod(
      [5.46 * sin(a), 14.38, 3.6 + 5.46 * cos(a)],
      [3.91 * sin(a), 18.83, 3.6 + 3.91 * cos(a)],
      0.24,
      pearl,
    );
  }
  cyl(0, 21.3, 3.61, 0.27, 3.97, gold, 1, 12);
  dome(0, 23.4, 3.61, 0.64, 0.85, 0.64, gold);
  opening(0, 2, 8.86, 3.8, 9.67);
  for (let s of [-1, 1]) {
    rod([0, 16.6, 9.2], [s * 5.9, 13.67, 9.2], 0.72, chalk);
    for (let x of [3.13, 4.42]) {
      cyl(x * s, 8, 9.4, 0.46, 10.64, chalk, 1, 12);
      box(x * s, 3, 9.4, 1.15, 2.2, 1.12, ash);
    }
  }
  cyl(0, 13.55, 9.71, 1.71, 0.44, navy, 1, 32, PI / 2);
  cyl(0, 13.55, 10, 1.46, 0.28, pearl, 1, 32, PI / 2);
  rod([0, 13.55, 10.2], [0.8, 13.98, 10.2], 0.16, navy);
  rod([0, 13.55, 10.21], [-0.23, 14.69, 10.21], 0.12, navy);
  zone = 'Waterfront';
  for (let i = 0; i < 7; i++) {
    let a = ((i - 0.5) * tau) / 7;
    if (i === 0 || i === 1) continue;
    at(a, 127);
    cyl(0, 0.8, 0, 19.3, 3.15, ash, 1, 42);
    cyl(0, 2.43, 0, 19.5, 0.75, pearl, 1, 42);
    for (let l = -2; l <= 2; l++)
      for (let j = 0; j < 3; j++) {
        at(a, 121 + 7.4 * j - abs(l) * 0.82, 2.61, l * 6.75, (rng() - 0.5) * 0.33);
        home(5.5 + rng(), (2 - j) * 2.23 + 5 + rng() * 6, 6.34, true);
      }
    at(a, 139, 2.63, i % 2 === 0 ? 8 : -8);
    cyl(0, 9, 0, 2.87, 18, pearl, 0.79, 16);
    cyl(0, 18, 0, 2.63, 1, ash, 1, 16);
    cyl(0, 20, 0, 2.29, 3.1, tile, 1, 16);
    dome(0, 21.65, 0, 2.9, 3.4, 2.9, 0xb94a2b);
    cyl(0, 25, 0, 0.13, 2, gold);
    for (let j = 0; j < 3; j++) box(0, 6 + j * 4, 2.55 - j * 0.12, 1.15, 2.45, 0.24, navy);
  }
  for (let s of [-1, 1]) {
    at(s * 1.117, 134);
    for (let i = 0; i < 8; i++) {
      let h = 2.9 + i * 0.64;
      box(0, h * 0.5, -8 + i * 2.74, 4.7, h, 2.9, stone);
    }
    cyl(0, 5, 13, 4.3, 11, ash, 0.8);
    cyl(0, 11, 13, 3.64, 3, pearl);
    for (let i = 0; i < 5; i++)
      cyl(0, 14 + i * 2.76, 13, 3.01 - i * 0.26, 2.77, i % 2 ? pearl : 0xb93e27, 0.92, 24);
    cyl(0, 26.7, 13, 2.5, 1, navy);
    cyl(0, 28.1, 13, 1.83, 2.1, 0xffd776);
    cyl(0, 30.37, 13, 2.63, 2.62, 0xb6301b, 0.03, 24);
  }
  zone = 'Sea boroughs';
  for (let side of [-1, 1]) {
    const a = side * 0.914;
    at(a, 135);
    cyl(0, 0.54, 0, 18.4, 3.1, ash, 1, 42);
    cyl(0, 2.3, 0, 18.66, 0.76, pearl, 1, 42);
    for (let j = 0; j < 3; j++)
      for (let i = -2; i <= 2; i++) {
        let sideHouse = abs(i) === 2;
        at(a, 126 + j * 7 - (sideHouse ? 1 : 0), 2.53, 6.2 * i, (rng() - 0.5) * 0.23);
        home(5.12 + rng() * 0.92, 5 + (2 - j) * 2.24 + rng() * 4.9, 5.98, true);
      }
    at(a, 147, 2.51, 0);
    home(7.5, 6.4, 6.1, true);
    at(a, 145, 2.5, 7.1 * side);
    cyl(0, 8, 0, 2.6, 16, 0xf6d597, 0.91, 12);
    cyl(0, 16, 0, 2.93, 1, pearl, 1, 12);
    cyl(0, 18, 0, 2.62, 3, 0xf4cd93, 1, 12);
    dome(0, 19.5, 0, 2.67, 3.45, 2.67, 0xbc4629);
    for (let i = 0; i < 6; i++) {
      let aa = (tau * i) / 6;
      box(Math.sin(aa) * 2.59, 18, Math.cos(aa) * 2.59, 0.99, 2.3, 0.14, slate, 0, aa);
    }
    cyl(0, 23.55, 0, 0.105, 2.4, gold);
    at(side * 1.25, 146);
    box(0, 1.73, 0, 41, 2.4, 7.3, stone);
    box(0, 3.12, 0, 41.3, 0.44, 7.65, pearl);
    for (let j = -4; j <= 4; j++) opening(j * 4.45, -0.58, 3.66, 3.1, 3.4, stone);
    for (let j = -3; j <= 3; j++) {
      at(side * 1.25, 145, 3.19, j * 5.21);
      home(4.86, 5.3 + rng() * 4.86, 5.6, true);
    }
    at(side * 0.94, 115);
    box(0, 1.64, 0, 8.36, 2.56, 17.4, stone);
    for (let x of [-4, 4]) box(x, 3.34, 0, 0.52, 0.97, 17.4, pearl);
  }
  for (let i = 0; i < 7; i++) {
    let a = ((i - 1.5) * tau) / 7;
    for (let j of [-1, 1]) {
      at(a + 0.192 * j, 108);
      for (let k of [-1, 1]) {
        for (let y = 1.35; y < 23.92; y += 2.5)
          box(k * 6.95, y, 2.44, 1.38, 2.27, 1.24, y < 10 ? ash : stone);
        for (let x = 0; x < 7; x++) {
          let t = (x + 0.45) * 0.218;
          box(k * 6.94 * cos(t), 24.08 + 6.94 * sin(t), 2.44, 1.43, 1.34, 1.22, stone, 0, 0, t * k);
        }
      }
      box(0, 30.95, 2.49, 1.66, 2.45, 1.57, pearl);
    }
  }
  // The railway bends offshore. The sleepers are aligned to arc-length samples.
  zone = 'Shipyards';
  for (let s of [-1, 1]) {
    const angle = s * 1.796;
    at(angle, 133);
    box(0, 1.2, -19, 26, 3.55, 13, stone);
    for (let sign of [-1, 1]) {
      let x = sign * 9.7;
      box(x, 0.6, 4, 6, 3.64, 35, ash);
      box(x, 2.52, 4, 6.37, 0.3, 35.2, pearl);
      for (let j = 0; j < 16; j++) {
        box(x, 2.78, j * 2.12 - 12, 5.25, 0.24, 1.91, 0xab7647);
        cyl(sign * 7.18, 2.47, j * 2.12 - 12, 0.29, 1.87, navy, 1, 8);
      }
      for (let z of [-7, 15]) {
        box(x, 4.03, z, 5, 2.62, 5, slate);
        for (let dx of [-1, 1])
          for (let dz of [-1, 1])
            rod([x + dx * 2, 5.21, z + dz * 2], [x + dx, 20.22, z + dz], 0.43, 0x97552c);
        for (let y of [6, 10, 14, 18]) {
          const u = 2 - (y - 6) / 15;
          for (let f of [-1, 1])
            rod([x + u * f, y, z + u], [x - (u - 0.25) * f, y + 4, z + u - 0.25], 0.29, gold);
        }
        box(x, 19, z, 4.54, 1.28, 4.2, slate);
        box(x, 20, z, 3, 2.5, 3, gold);
        rod([x + 3 * sign, 18, z], [x - 10 * sign, 26, z], 1.02, 0xd18a38);
        rod([x + 1 * sign, 22, z], [x - 10 * sign, 26, z], 0.17, ink);
        rod([x - 10 * sign, 26, z], [x - 10 * sign, 12, z], 0.105, ink);
        cyl(x - 10 * sign, 11.7, z, 0.4, 0.8, slate, 1, 8);
      }
    }
    for (let i = 0; i < 22; i++) {
      let z = -10 + i * 1.31,
        w = 5.17 * Math.sqrt(1 - Math.pow((i - 10.5) / 11, 2));
      box(0, 2.36, z, w * 1.43, 2.46, 1.35, 0x683729);
      for (let j of [-1, 1]) {
        box(w * 0.79 * j, 4.8, z, 0.52, 4.27, 1.32, 0x94522d, 0, 0, -j * 0.34);
        box(w * 0.79 * j, 5.51, z, 0.31, 5.87, 0.29, 0xe4ad66, 0, 0, -j * 0.27);
      }
    }
  }
  portHouses({ at, box, home, zone: (n) => (zone = n), barrel, cyl, dome });
  zone = 'Sea Railway';
  at(0, 0, -0.49);
  const track = new T.CatmullRomCurve3(
    [
      V(-390, 0.57, 125),
      V(-215, 0.57, 167),
      V(-107, 0.57, 203),
      V(-22, 0.57, 223),
      V(94, 0.57, 228),
      V(191, 0.57, 261),
      V(302, 0.57, 274),
      V(360, 0.57, 129),
      V(324, 0.57, -96),
      V(260, 0.57, -225),
      V(100, 0.57, -286),
      V(-125, 0.57, -261),
      V(-305, 0.57, -163),
      V(-428, 0.57, -34),
    ],
    true,
  );
  track.arcLengthDivisions = 2048;
  const count = Math.ceil(track.getLength() / (1.42 * railScale));
  for (let j = 0; j < count; j++) {
    let p = track.getPointAt(j / count),
      q = track.getPointAt((j + 1) / count),
      v = q.clone().sub(p),
      a = Math.atan2(v.x, v.z),
      len = v.length();
    box(p.x, 0.44, p.z, 3.55 * railScale, 0.35, 0.47 * railScale, 0x72432b, 0, a);
    for (let s of [-1, 1])
      box(
        (p.x + q.x) * 0.5 + s * 0.842 * railScale * cos(a),
        0.71,
        (p.z + q.z) * 0.5 - s * 0.842 * railScale * sin(a),
        0.19 * railScale,
        0.25,
        len + 0.03,
        0x25384a,
        0,
        a,
      );
    for (let s of [-1, 1])
      box(
        (p.x + q.x) * 0.5 + s * 0.842 * railScale * cos(a),
        0.844,
        (p.z + q.z) * 0.5 - s * 0.842 * railScale * sin(a),
        0.149 * railScale,
        0.034,
        len + 0.014,
        0xb7c7cd,
        0,
        a,
      );
    for (let s of [-1, 1]) {
      const x = (p.x + q.x) * 0.5 + s * 1.06 * railScale * cos(a),
        z = (p.z + q.z) * 0.5 - s * 1.06 * railScale * sin(a);
      box(x, -0.043, z, 0.25 * railScale, 0.628, len + 0.023, 0x313e51, 0, a);
      box(x, -0.34, z, 0.44 * railScale, 0.113, len + 0.03, slate, 0, a);
    }
  }
  // Upper houses rest on the existing canal wall. Leave the navigation channel
  // and the eight cascade gaps open. Use the port house kit at ward scale.
  for (const [i, level] of levels.entries()) {
    zone = 'Level ' + (i + 1) + ' Inner bank';
    const back = level.R - 14.72,
      r = back + 1.67;
    level.innerHomes = 0;
    for (let sector = 0; sector < 8; sector++) {
      const span = (r * PI) / 4 - 7.8,
        count = Math.floor(span / (3.34 + 0.31 * ((i + sector) % 3)));
      const cell = span / count;
      for (let k = 0; k < count; k++) {
        const a = (sector * PI) / 4 + (3.9 + cell * (k + 0.5)) / r;
        const heading = Math.atan2(sin(a), cos(a));
        const low = heading < -0.03 && heading > -0.51;
        const height = low ? 3.14 : 3.18 + 0.34 * ((i + sector + Math.floor(k / 3)) % 3);
        const depth = 2.12 + 0.61 * rng(),
          width = cell * 0.88;
        const walk = height - 0.22;
        at(a, back + depth * 0.5 + 0.19, level.y);
        box(0, walk, 0, cell * 0.984, 0.46, depth + 0.64, stone);
        box(0, walk + 0.18, depth * 0.5 + 0.22, cell, 0.127, 0.29, pearl);
        for (const sign of [-1, 1]) {
          const x = sign * width * 0.37;
          box(x, height * 0.5 - 0.27, -depth * 0.5 + 0.19, 0.36, height + 0.98, 0.51, ash);
          box(x, walk - 0.61, -0.14, 0.27, 0.31, depth + 0.28, stone, -0.44);
          box(x, walk - 0.26, depth * 0.36, 0.41, 0.24, 0.49, pearl);
        }
        at(a, back + depth * 0.5 + 0.19, level.y + height);
        if ((k + 3 * sector + i) % 9 === 4) {
          for (const x of [-0.9, 0.85]) shrub(x, 0, 0.1, 1.25, true);
          box(0, 0.16, depth * 0.5, width, 0.32, 0.22, pearl);
          continue;
        }
        const floors = low ? 2 : 2 + ((Math.floor((k + sector * 3) / 2) + i) % 3) + Number(rng() > 0.68);
        const s = 0.57;
        offset.scale(V(s, s, s));
        home(width / s, floors * 2.45, depth / s, true);
        level.innerHomes++;
      }
    }
  }
  const batches = [];
  for (let [id, instances] of pools) {
    let g = geo.get(id.split(':')[1]),
      m = new T.InstancedMesh(g, mat, instances.length);
    for (let i = 0; i < instances.length; i++) {
      m.setMatrixAt(i, instances[i][0]);
      m.setColorAt(i, instances[i][1]);
    }
    m.name = id;
    m.castShadow = m.receiveShadow = !id.includes(':water');
    m.computeBoundingSphere();
    root.add(m);
    batches.push(m);
  }
  return { root, mat, liquids, batches, track, signs, levels, waters };
}
