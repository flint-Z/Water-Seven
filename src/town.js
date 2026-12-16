import * as T from 'three';
export const V = (x, y, z) => new T.Vector3(x, y, z);
const { PI, sin, cos, abs, sqrt } = Math,
  half = PI * 0.5;
import { district } from './district.js';
const shapes = new Map();
function geometry(key, create) {
  if (!shapes.has(key)) shapes.set(key, create());
  return shapes.get(key);
}
export function town(tile, material) {
  const mass = new T.Group(),
    things = new Map(),
    tmp = new T.Object3D(),
    base = new T.Matrix4();
  let seed = tile ? 9001 + tile.id * 47 : 229;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (x) => x[Math.floor(x.length * rnd())];
  const ivory = 0xfff0d8,
    cream = 0xf1d9ba,
    slab = 0xd4b8a7,
    light = 0xfff9ee,
    stone = 0xb5a3a2,
    wall = 0xf4dfd2,
    ink = 0x272135,
    iron = 0x3b3040,
    lilac = 0x878094,
    purple = 0x554457,
    wood = 0x915038,
    rose = 0xb44639,
    roof = 0xb8544c,
    red = 0x943e38,
    teal = 0x335a61,
    ochre = 0xc89c60;
  const gazes = [],
    motions = [];
  let headPivot = null;
  let group = 'Lagoon',
    actor = false;
  function at(x = 0, y = 0, z = 0, theta = 0) {
    base.makeRotationY(theta);
    base.setPosition(x, y, z);
  }
  function add(id, make, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) {
    let key = (actor ? 'People/' : '') + group + ' / ' + id;
    if (!things.has(key)) things.set(key, { g: geometry(id, make), arr: [] });
    tmp.position.set(x, y, z);
    tmp.rotation.set(rx, ry, rz, 'YXZ');
    tmp.scale.set(w, h, d);
    tmp.updateMatrix();
    things
      .get(key)
      .arr.push([new T.Matrix4().multiplyMatrices(base, tmp.matrix), new T.Color(c), headPivot]);
  }
  function box(x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) {
    add('stone', () => new T.BoxGeometry(), x, y, z, w, h, d, c, rx, ry, rz);
  }
  function cyl(x, y, z, r, h, c, k = 1, n = 12, rz = 0) {
    add('post' + k + '-' + n, () => new T.CylinderGeometry(k, 1, 1, n), x, y, z, r, h, r, c, 0, 0, rz);
  }
  function ball(x, y, z, r, c, h = r, d = r) {
    add('sphere', () => new T.SphereGeometry(1, 10, 7), x, y, z, r, h, d, c);
  }
  function line(a, b, w, c) {
    let dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const e = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(dx, dy, dz).normalize()),
      'YXZ',
    );
    box(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      w,
      Math.hypot(dx, dy, dz),
      w,
      c,
      e.x,
      e.y,
      e.z,
    );
  }
  function profile(id, x, y, z, w, h, d, c, fn) {
    add(
      id,
      () => {
        const s = new T.Shape();
        fn(s);
        s.closePath();
        return new T.ExtrudeGeometry(s, { depth: 1, steps: 1, curveSegments: 14, bevelEnabled: false });
      },
      x,
      y,
      z,
      w,
      h,
      d,
      c,
    );
  }
  function cap(x, y, z, w, h, d, c) {
    add(
      'barrel',
      () => new T.CylinderGeometry(1, 1, 1, 28, 1, false, -half, PI),
      x,
      y,
      z,
      w * 0.5,
      d,
      h,
      c,
      -half,
    );
  }
  function ring(x, y, z, r, h, t, d, c) {
    profile('ring' + t, x, y, z, r, h, d, c, (s) => {
      s.absarc(0, 0, 1, 0, PI, false);
      s.absarc(0, 0, 1 - t, PI, 0, true);
    });
  }
  function trim(x, y, z, w, c) {
    box(x, y, z, w, 0.083, 0.19, c);
    box(x, y + 0.084, z + 0.043, w + 0.03, 0.067, 0.21, ivory);
  }
  function aperture(x, y, z, w, H, style = 'open', colour = purple) {
    const r = w * 0.5,
      b = y + H - r;
    const shade = style === 'open' ? 0x39304a : colour;
    box(x, (y + b) * 0.5, z, w, b - y, 0.14, shade);
    cap(x, b, z, w, r, 0.14, shade);
    ring(x, b, z + 0.06, r + 0.109, r + 0.11, 0.149, 0.109, slab);
    for (let s of [-1, 1]) box(x + s * (r + 0.042), (b + y) * 0.5, z + 0.096, 0.102, b - y, 0.127, slab);
    if (style === 'open') {
      box(x - r + 0.067, (b + y) * 0.5, z + 0.086, 0.126, b - y, 0.035, 0x574a65);
      ring(x, b, z + 0.072, r, r, 0.16, 0.043, 0x4e4560);
    } else if (style === 'louver') {
      for (let j = 0; j < 8; j++) {
        let Y = y + 0.11 + (j * (H - 0.25)) / 8;
        let W = (Y > b ? Math.sqrt(Math.max(0.01, 1 - ((Y - b) / r) ** 2)) : 1) * w;
        box(x, Y, z + 0.093, W * 0.95, 0.034, 0.085, 0x544f62, 0.21);
      }
      box(x, b + 0.018, z + 0.099, w, 0.064, 0.095, iron);
    } else {
      box(x, b, z + 0.113, w, 0.058, 0.078, ivory);
      box(x, y + H * 0.49, z + 0.104, 0.064, H * 0.99, 0.07, cream);
      box(x, y + H * 0.33, z + 0.12, w, 0.045, 0.068, stone);
    }
    if (style !== 'open') box(x, y, z + 0.107, w + 0.28, 0.107, 0.34, ivory);
  }
  function pointed(x, y, z, w, H) {
    profile('gothic', x, y, z, w, H, 0.147, lilac, (s) => {
      s.moveTo(-0.5, 0);
      s.lineTo(0.5, 0);
      s.lineTo(0.5, 0.67);
      s.quadraticCurveTo(0.48, 0.85, 0, 1);
      s.quadraticCurveTo(-0.48, 0.85, -0.5, 0.67);
    });
    for (let f of [-1, 1]) {
      box(x + f * w * 0.51, y + H * 0.34, z + 0.145, 0.11, H * 0.7, 0.15, ivory);
      line([x + f * w * 0.51, y + H * 0.69, z + 0.15], [x, y + H, z + 0.15], 0.096, ivory);
    }
    box(x, y + H * 0.48, z + 0.159, 0.058, H * 0.93, 0.093, slab);
    box(x, y + H * 0.65, z + 0.143, w, 0.068, 0.11, cream);
    box(x, y, z + 0.135, w + 0.39, 0.137, 0.36, light);
  }
  function baluster(x, y, z, h = 1) {
    box(x, y + 0.103 * h, z, 0.235, 0.206 * h, 0.222, cream);
    cyl(x, y + 0.338 * h, z, 0.108, 0.316 * h, ivory, 1.46, 8);
    cyl(x, y + 0.575 * h, z, 0.159, 0.194 * h, ivory, 0.55, 8);
    cyl(x, y + 0.774 * h, z, 0.09, 0.238 * h, ivory, 1.18, 8);
    box(x, y + 0.898 * h, z, 0.245, 0.084 * h, 0.246, light);
  }
  function rail(x, y, z, len, h = 1, shade = cream) {
    const n = Math.round(len / 0.499);
    box(x, y + 0.055, z, len, 0.142, 0.392, slab);
    box(x, y + 0.953 * h, z, len + 0.038, 0.141, 0.38, shade);
    box(x, y + 1.038 * h, z, len + 0.077, 0.067, 0.43, light);
    for (let j = 0; j < n; j++) baluster(x - len * 0.5 + ((j + 0.5) * len) / n, y, z, h);
  }
  function balcony(x, y, z, w) {
    box(x, y, z + 0.195, w + 0.34, 0.132, 0.78, slab);
    box(x, y + 0.801, z + 0.504, w + 0.19, 0.044, 0.052, ink);
    for (let i = 0, N = Math.ceil(w / 0.188); i <= N; i++)
      box(x - w / 2 + (w * i) / N, y + 0.43, z + 0.493, 0.034, 0.739, 0.041, iron);
    for (let s of [-1, 1]) box(x + s * w * 0.5, y + 0.801, z + 0.302, 0.044, 0.048, 0.476, iron);
  }
  function quay(x, w, H, count, c = wall) {
    box(x, H * 0.5 - 0.5, -2.5, w, H + 1, 5, c);
    const span = w / count;
    for (let i = 0; i < count; i++) {
      const X = x - w * 0.5 + span * (i + 0.5),
        W = Math.min(1.39, span * 0.62);
      const variant = Math.abs(Math.round(base.elements[12] * 3 + base.elements[14]) + i);
      aperture(X, -0.59, 0.013, W, H + 0.049);
      if (tile || H < 1.94) continue;
      // Shuttered boat stores, tide-stained piers and iron tie rings.
      if (variant % 5 === 2) {
        const colour = variant % 2 ? 0x386063 : 0x97503e;
        for (let k = -3; k <= 3; k++) {
          const top = H - 0.68 + W * 0.462 * sqrt(1 - (k * k) / 12.25);
          box(X + W * k * 0.132, (top - 0.43) / 2, 0.114, W * 0.129, top + 0.43, 0.059, colour);
        }
        for (const y of [0.39, H - 0.89]) box(X, y, 0.163, 0.89 * W, 0.09, 0.054, wood);
        box(X, 0.61, 0.172, 0.062, 2.06, 0.063, iron);
      } else if (variant % 5 === 0) {
        for (const s of [-1, 1]) box(X + s * W * 0.27, H * 0.26, 0.119, 0.043, H * 0.81, 0.051, iron);
        box(X, H * 0.53, 0.12, 0.93 * W, 0.065, 0.046, iron);
      }
      if (i > 0) {
        const u = X - span * 0.5;
        box(u, 0.22, 0.036, 0.29, 1.08, 0.146, stone);
        if (variant % 3 === 1) {
          box(u, 0.76, 0.124, 0.192, 0.238, 0.079, wood);
          add('tie', () => new T.TorusGeometry(1, 0.19, 6, 12), u, 0.683, 0.193, 0.13, 0.13, 0.13, iron);
        }
        box(u, H - 0.22, 0.082, 0.312, 0.194, 0.261, stone);
      }
    }
    box(x, H - 0.07, 0.01, w + 0.04, 0.142, 0.294, slab);
    box(x, H + 0.046, 0, w + 0.035, 0.108, 0.389, light);
  }
  function stucco(x, y, z, w, h, n) {
    for (let i = 0; i < n; i++) {
      let X = x + (rnd() - 0.5) * w,
        Y = y + rnd() * h;
      box(
        X,
        Y,
        z,
        0.036 + rnd() * 0.41,
        0.021 + rnd() * 0.085,
        0.032,
        pick([0xc4aca5, 0xcbbab3, 0xe5c4aa, 0xf7ebe2]),
      );
      if (i % 3 === 1) box(X + 0.158, Y + 0.116, z, 0.294, 0.062, 0.04, stone);
    }
  }
  function house(w, h, n, floors, c, top = roof, style = 'normal', depth = 9) {
    box(0, h * 0.5, -depth * 0.5, w, h, depth, c);
    const pitch = h / floors;
    for (let j = 0; j < floors; j++) {
      let Y = j * pitch;
      trim(0, Y + 0.113, 0.058, w, j === 0 ? stone : cream);
      for (let i = 0; i < n; i++) {
        let x = ((i + 0.5 - n / 2) * w) / n,
          y = Y + 0.54,
          wi = Math.min((w / n) * 0.477, 1.513),
          he = Math.min(2.59, pitch * 0.681);
        if (style === 'gothic' && j % 2 === 1) pointed(x, y, 0.026, wi, he);
        else
          aperture(
            x,
            y,
            0.02,
            wi,
            he,
            style === 'venetian' ? 'louver' : pick(['pane', 'louver', 'pane']),
            pick([lilac, 0x6f6776, 0x66677a, 0x4d4b61]),
          );
        // Small variations in the residential facades use a deterministic layout.
        const hsh = (i * 13 + 7 * j + n * 11) % 17;
        if (j > 0 && hsh % 4 === 1 && style !== 'gothic') {
          const w2 = wi * 0.416;
          for (let sign of [-1, 1]) {
            let X = x + sign * (wi * 0.5 + w2 * 0.52 + 0.068),
              slant = sign * (0.26 + 0.035 * hsh);
            box(X, y + 0.428 * he, 0.18, w2, 0.84 * he, 0.084, hsh < 9 ? teal : wood, 0, -slant);
            for (let g = 0; g < 9; g++)
              box(
                X,
                y + 0.11 * he + g * he * 0.08,
                0.237,
                w2 * 0.88,
                0.045,
                0.045,
                0xa19689,
                0.11,
                -slant,
              );
          }
        }
        if ((hsh % 5 === 0 || hsh === 4) && j < 3) {
          let z = style === 'venetian' && j > 0 ? 0.743 : 0.25;
          box(x, y + 0.071, z, wi * 0.94, 0.236, 0.261, 0xb45e43);
          box(x, y + 0.184, z, wi, 0.061, 0.315, 0xeb9e69);
          for (let g = 0; g < 11; g++) {
            let px = x + wi * 0.077 * (g - 5),
              py = y + 0.292 + 0.086 * sin(g * 2.16 + i),
              pz = z + 0.143 * cos(g * 3 + j);
            ball(px, py, pz, 0.123, g % 3 === 0 ? 0x819950 : 0x426348, 0.156, 0.16);
            if (g % 3 !== 0)
              ball(px + 0.036, py + 0.072, pz + 0.122, 0.085, g % 4 ? 0xe75c58 : 0xffd685);
          }
        }
        if (j > 0 && (style === 'venetian' || (i % 3 === 1 && style !== 'gothic')))
          balcony(x, y, 0.018, wi + 0.08);
      }
    }
    stucco(0, 0.2, 0.014, w - 0.36, h - 0.4, Math.round(w * h * 0.29));
    trim(0, h - 0.2, 0.05, w + 0.29, stone);
    box(0, h, -depth / 2, w + 0.38, 0.21, depth + 0.44, pearl);
    const rh = Math.min(w * (0.201 + 0.158 * (0.5 + 0.5 * sin(w * 17 + h * 1.23))), 3.77);
    cap(0, h, -depth / 2, w + 0.36, rh, depth + 0.43, top);
    for (let i = 0; i < 3; i++)
      cap(
        0,
        h,
        0.224 + i * 0.038,
        w * (0.94 - 0.212 * i),
        rh * (0.93 - 0.216 * i),
        0.079,
        i === 1 ? top : cream,
      );
    for (let i = 0; i < 19; i++) {
      let a = ((i + 0.5) * PI) / 19;
      box(
        (Math.cos(a) * (w + 0.381)) / 2,
        h + rh * Math.sin(a),
        -depth / 2,
        0.037,
        0.047,
        depth + 0.475,
        top,
      );
    }
  }
  const pearl = ivory;
  function lamp(x, y, z) {
    cyl(x, y + 1.254, z, 0.062, 2.55, iron, 0.82, 10);
    cyl(x, y + 0.325, z, 0.154, 0.69, ink, 0.7, 8);
    ball(x, y + 2.67, z, 0.099, iron);
    for (let k of [-1, 1]) {
      let p = [x, y + 2.153, z];
      for (let i = 1; i <= 11; i++) {
        let a = (PI * i) / 11,
          q = [x + k * (0.36 - 0.36 * cos(a)), y + 2.168 + 0.505 * sin(a), z];
        line(p, q, 0.061, iron);
        p = q;
      }
      let X = x + k * 0.72;
      cyl(X, y + 2.072, z, 0.203, 0.136, iron, 0.42, 6);
      cyl(X, y + 1.87, z, 0.132, 0.311, 0xffefbe, 1.29, 6);
      cyl(X, y + 1.69, z, 0.101, 0.067, iron, 1.4, 6);
    }
  }
  // Ashlar joints with occasional broken seams in the facing stone.
  function blockwork(x, y, z, w, h) {
    for (let row = 1; row < h / 0.5; row++) {
      let yy = row * 0.485 + y;
      for (let col = 0; col < w - 0.35; col += 1.12) {
        let start = col + (row % 2) * 0.47;
        let len = Math.min(w - start, 0.54 + 0.47 * sin(row * 2.136 + col * 12.7));
        if (len < 0.18) continue;
        box(x + start + len * 0.5, yy, z, len, 0.017, 0.012, 0x957872);
        if ((row + Math.round(col)) % 3 !== 0)
          box(x + start, yy + 0.237, z, 0.018, 0.471, 0.015, 0xa48e82);
      }
    }
  }
  function guest(x, y, z, a, coat, skirt, hair, scale = 1) {
    actor = true;
    at(x, y, z, a);
    base.scale(V(scale, scale, scale));
    const face = 0xf2bc91;
    for (let i of [-1, 1]) {
      const foot = 0.129 * i;
      const joint = (y, weight) => {
        if (tile?.kind !== 'person') return;
        headPivot = {
          index: tile.id,
          weight,
          pivot: base.clone().multiply(new T.Matrix4().makeTranslation(0, y, 0)),
          matrix: new T.Matrix4(),
        };
        headPivot.inv = headPivot.pivot.clone().invert();
        gazes.push(headPivot);
      };
      joint(0.81, i);
      ball(foot, 0.064, 0.13 * i + 0.05, 0.096, ink, 0.069, 0.154);
      line([foot, 0.11, 0.13 * i], [i * 0.103, 0.818, 0], 0.151, skirt ? wood : teal);
      joint(1.386, -i * 0.65);
      line([i * 0.204, 1.366, 0], [i * 0.303, 1.074, 0.148], 0.166, coat);
      ball(i * 0.206, 1.39, 0, 0.112, coat);
      const lean = skirt ? 0 : 0.129,
        tip = i === 1 && skirt ? [0.162, 1.494, 0.246] : [i * (0.216 + lean), 1.024 - lean, 0.339];
      line([i * 0.303, 1.074, 0.148], tip, 0.109, cream);
      ball(...tip, 0.075, face);
      headPivot = null;
    }
    cyl(0, 1.14, 0, 0.235, 0.669, coat, 1.071);
    if (skirt) cyl(0, 0.63, 0, 0.429, 0.774, coat, 0.506);
    cyl(0, 0.962, 0, 0.248, 0.085, wood);
    cyl(0, 1.48, 0.036, 0.146, 0.227, face);
    headPivot = {
      index: gazes.length,
      pivot: base.clone().multiply(new T.Matrix4().makeTranslation(0, 1.48, 0)),
      matrix: new T.Matrix4(),
    };
    headPivot.inv = headPivot.pivot.clone().invert();
    gazes.push(headPivot);
    ball(0, 1.675, 0.083, 0.183, face, 0.226, 0.191);
    ball(0, 1.778, 0.032, 0.202, hair, 0.17, 0.219);
    ball(0, 1.653, -0.07, 0.186, hair, 0.184, 0.141);
    if (skirt) {
      ball(0, 1.807, -0.181, 0.128, hair);
      for (let s of [-1, 1]) ball(s * 0.146, 1.503, -0.047, 0.089, hair, 0.27, 0.122);
      ball(0.098, 1.791, -0.154, 0.071, rose);
    } else {
      cyl(0, 1.802, 0.035, 0.302, 0.046, ochre);
      cyl(0, 1.875, 0.011, 0.218, 0.123, cream, 0.897);
    }
    for (let i of [-1, 1]) ball(i * 0.085, 1.691, 0.246, 0.017, ink, 0.024);
    ball(0, 1.656, 0.263, 0.037, face, 0.035, 0.038);
    ball(0, 1.596, 0.257, 0.051, wood, 0.012, 0.014);
    headPivot = null;
    if (skirt) {
      line([-0.174, 1.446, 0.162], [0.273, 0.961, 0.191], 0.053, wood);
      box(0.31, 0.918, 0.179, 0.241, 0.296, 0.224, ochre);
    }
    cyl(0, 1.481, 0.04, 0.215, 0.104, skirt ? rose : ochre, 0.912);
    actor = false;
  }
  function arcade(x, z, theta, colour, w) {
    at(x, 0, z, theta);
    box(0, 0.38, -1.06, w + 1.6, 0.88, 3.62, slab);
    box(0, 0.867, -1.06, w + 1.64, 0.21, 3.7, ivory);
    box(0, 2.5, -1.3, w, 3.42, 0.51, wood);
    box(0, 2.36, -0.99, w - 0.413, 2.6, 0.256, teal);
    for (let i = -2; i <= 2; i++) box(w * 0.174 * i, 2.33, -0.768, 0.117, 2.71, 0.165, ochre);
    for (let i = -4; i <= 4; i++) {
      box((i * w) / 9, 3.725, -0.076, w / 9, 0.114, 2.063, i % 2 === 0 ? colour : pearl, 0.239);
      box((i * w) / 9, 3.38, 0.913, w / 9, 0.274, 0.105, i % 2 === 0 ? colour : pearl);
    }
    for (let side of [-1, 1]) {
      box(side * w * 0.46, 2.236, 0.571, 0.111, 2.75, 0.113, wood);
      box(side * w * 0.322, 1.284, 0.084, w * 0.284, 0.636, 1.028, ochre);
    }
    for (let i = 0; i < 36; i++)
      ball(
        pick([-1, 1]) * w * 0.321 + (rnd() - 0.5) * w * 0.215,
        1.615 + rnd() * 0.151,
        (rnd() - 0.5) * 0.766,
        0.133,
        pick([0xc84232, 0xe1ab46, 0x73904a]),
      );
  }
  if (tile) {
    district(tile, {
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
    });
  } else {
    // Portico and abutments framing the canal
    group = 'West promenade';
    at(-17.9, 0, -17.03);
    quay(0, 11.62, 2.31, 5, 0xd0ae91);
    rail(0, 2.438, 0.016, 11.58, 1.03);
    blockwork(-5.76, 0.091, 0.009, 11.5, 2.22);
    at(-12.092, 0, -23.71, half);
    quay(0, 13.4, 2.31, 5, 0xe6cdc1);
    rail(0, 2.437, 0, 13.37, 1);
    at(-12.326, 0, -35.3, half);
    quay(0, 10.1, 2.31, 4);
    rail(0, 2.437, 0, 10.09, 1);
    at(-12.28, 2.396, -35.31, half);
    house(16.75, 14.07, 7, 4, 0xf4e0d3, red, 'venetian');
    at(-17.877, 2.46, -22.79);
    house(8.21, 11.4, 3, 3, 0xebcfad, roof, 'venetian');
    at();
    lamp(-12.28, 2.43, -27.45);
    lamp(-12.64, 2.43, -37.25);
    group = 'East steps';
    at(7.72, 0, -38.1, -half);
    quay(0, 24, 3.25, 9, 0xeed3ba);
    rail(-5.6, 3.36, 0, 12.75, 0.94);
    at(9.66, 0, -26.098);
    quay(0, 3.88, 3.25, 2, 0xe0c2a7);
    rail(0, 3.361, 0.01, 3.93, 1);
    blockwork(-1.92, 0.05, 0.009, 3.84, 3.11);
    at(13.39, 0, -25.1);
    for (let i = 0; i < 16; i++) {
      let y = 0.211 * i;
      box(0, y / 2 - 0.1, 2.04 - i * 0.411, 3.014, y + 0.201, 0.441, 0xc8b6ae);
      box(0, y, 2.178 - i * 0.411, 2.996, 0.063, 0.181, light);
    }
    for (let s of [-1, 1]) {
      box(1.636 * s, 1.378, -1.08, 0.294, 0.641, 7.69, slab, 0.475);
      box(1.636 * s, 1.698, -1.08, 0.351, 0.129, 7.72, pearl, 0.475);
    }
    at(20.12, 0, -27.03);
    quay(0, 10, 3.25, 4);
    rail(0, 3.367, 0, 10, 0.94);
    // Solid landing under the upper tread, all the way to the flower windows.
    at(13.39, 0, -30.82);
    box(0, 1.53, 0, 4.17, 3.44, 3.04, slab);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++)
        box(
          (i - 2.5) * 0.683,
          3.302,
          (j - 1.5) * 0.747,
          0.678,
          0.101,
          0.742,
          (i + j) % 3 ? light : pearl,
        );
    at(13.13, 3.35, -31.748);
    house(9.1, 12.6, 3, 3, 0xffe2b0, red, 'gothic');
    at(8.33, 3.35, -37.803, -half);
    house(12.06, 12.62, 4, 3, 0xffe4be, roof, 'gothic');
    at(20.03, 3.35, -29.18);
    house(9.65, 13.23, 3, 3, 0xeee3dd, roof, 'gothic');
    at(10.62, 3.338, -48.72, -half);
    house(10.26, 9.54, 4, 3, cream, rose, 'venetian');

    at(13.13, 3.35, -31.748);
    for (let s = -1; s <= 1; s++) {
      const x = s * 3.03;
      for (let i = -3; i <= 3; i++) {
        box(x + 0.322 * i, 2.85, 0.504, 0.324, 0.09, 1.12, i % 2 ? pearl : s === 0 ? teal : rose, 0.24);
        box(x + 0.322 * i, 2.632, 1.033, 0.323, 0.18, 0.063, i % 2 ? pearl : s === 0 ? teal : rose);
      }
      box(x, 0.59, 0.226, 1.92, 0.251, 0.42, wood);
      box(x, 0.68, 0.227, 2.02, 0.062, 0.451, ochre);
      for (let i = -5; i <= 5; i++) {
        ball(
          x + i * 0.155,
          0.81 + 0.06 * sin(i),
          0.27,
          0.151,
          i % 2 ? 0x457453 : 0x73924c,
          0.131,
          0.161,
        );
        ball(
          x + i * 0.155,
          0.9 + 0.07 * sin(i * 3),
          0.334,
          0.079,
          i % 3 === 0 ? 0xf5b741 : i % 2 ? 0xd94756 : 0xffede2,
        );
      }
    }
    // Stone arch with individual voussoirs, a stepped parapet and vaulted soffit
    group = 'Grand arch';
    at(1, 0, -20.73);
    function low(x) {
      return 5.54 + 5.485 * sqrt(Math.max(0, 1 - (x / 13.2) ** 2));
    }
    function high(x) {
      return 14.42 - 0.017 * x * x;
    }
    function slice(x0, x1, b, t, z, d, col, name) {
      profile(name, x0, 0, z, x1 - x0, 1, d, col, (s) => {
        s.moveTo(0, b(x0));
        s.lineTo(1, b(x1));
        s.lineTo(1, t(x1));
        s.lineTo(0, t(x0));
      });
    }
    for (let i = 0; i < 48; i++) {
      const x0 = 13.2 * sin((i / 48 - 0.5) * PI),
        x1 = 13.2 * sin(((i + 1) / 48 - 0.5) * PI);
      slice(x0, x1, low, high, -2.45, 4.9, 0xe5c3a7, 'voussoir' + i);
      for (let z of [2.442, -2.55])
        slice(
          x0 + 0.003,
          x1 - 0.003,
          low,
          (x) => low(x) + 0.779,
          z,
          0.122,
          pick([0xe3c3ab, 0xd7b099, cream, 0xe9c2a0]),
          'trim' + i,
        );
      for (let z of [-2.36, 2.36]) {
        line([x0, high(x0), z], [x1, high(x1), z], 0.368, ivory);
        line([x0, high(x0) + 1, z], [x1, high(x1) + 1, z], 0.26, pearl);
        baluster((x0 + x1) / 2, high((x0 + x1) / 2), z, 1);
      }
      if (i % 2 === 0) line([x0, low(x0) - 0.018, -2.42], [x0, low(x0) - 0.018, 2.47], 0.032, stone);
    }
    for (let s of [-1, 1]) {
      if (s > 0) continue;
      box(15.14 * s, 6.025, 0, 3.9, 7.53, 4.92, 0xdebaa7);
      for (let i = 0; i < 10; i++)
        box(15.13 * s, 2.693 + i * 0.735, 2.492, 3.835, 0.708, 0.135, pick([cream, slab, 0xe4c8ae]));
      at(1, 0, -20.73);
    }
    at(-14.14, 2.33, -18.166);
    blockwork(-1.87, 0.062, 0.007, 3.76, 6.94);
    at(-12.198, 2.345, -20.73, half);
    for (let i = 0; i < 10; i++) {
      box(0, 0.375 + 0.735 * i, 0.019, 4.89, 0.69, 0.069, pick([0xb09188, 0xc2a99a, 0xc9aea1]));
      box(i % 2 ? 1 : -1, 0.375 + 0.735 * i, 0.068, 0.028, 0.677, 0.043, purple);
    }
    at(-14.134, 2.329, -18.127);
    aperture(-0.58, 0, 0, 2.04, 4.031, 'open');
    stucco(0.04, 4.43, 0, 3.55, 2.55, 19);
    at(-12.983, 2.421, -24.93, half);
    for (let j = 0; j < 2; j++) aperture(-1.02 + 2.112 * j, 0.09, 0, 1.42, 3.006, 'louver', 0x93818b);
    box(0, 2.232, -0.201, 4.073, 4.55, 0.318, cream);

    at(9.607, 3.35, -31.831);

    rail(0, 0, 1.81, 3.484, 0.91);
    // Far waterline arches, loggia and the second, peaked pedestrian crossing
    group = 'Upper canal';
    at(-9.88, 0, -47.8);
    quay(0, 6.78, 3.38, 3);
    house(6.74, 10.99, 3, 3, 0xf0c5ac, red);
    at(-6.483, 0, -53.21, half);
    quay(0, 10.82, 3.38, 4);
    at(-10.33, 0, -44.29);
    quay(0, 6.7, 2.21, 3);
    at(-10.33, 2.29, -44.29);
    rail(0, 0.025, 0.056, 6.62, 0.87);
    for (let i = 0; i < 4; i++) cyl(-3.046 + 2.032 * i, 2.078, -0.029, 0.131, 4.012, pearl, 0.92);
    cap(0, 4.18, -3.45, 7.028, 1.86, 7.47, red);
    box(0, 4.15, -3.45, 7.36, 0.31, 7.57, roof);
    at(-12.18, 0, -60.47);
    house(11.1, 18.11, 4, 5, wall, roof, 'venetian');
    at(13.01, 0, -56.85);
    house(10.02, 15.77, 4, 4, 0xf2d6c8, red);
    at(7.99, 3.11, -58.83, -half);
    for (let j = 0; j < 3; j++) {
      aperture(0, j * 3.9, 0.049, 1.39, 2.65, 'pane', teal);
      balcony(0, j * 3.9, 0.108, 1.73);
    }
    at(2.27, 0, -60.83);
    box(0, 10.322, 0, 2.17, 1.82, 2.35, cream);
    aperture(0, 9.43, 1.23, 1.17, 1.66);
    cap(0, 11.23, 0, 2.37, 1.221, 2.67, red);
    cap(0, 11.24, 1.37, 1.883, 0.901, 0.1, 0xf4bb98);
    cap(0, 11.246, 1.438, 1.31, 0.653, 0.106, red);

    const peak = (x) => 9.42 - 0.398 * abs(x);
    for (let k = 0; k < 36; k++) {
      let x = k * 0.51 - 9.18;
      slice(x, x + 0.51, (t) => peak(t) - 0.97, peak, -1.36, 1.98, 0xe3c8b0, 'ramp' + k);
      line([x, peak(x) + 0.99, 0.56], [x + 0.51, peak(x + 0.51) + 0.99, 0.56], 0.245, pearl);
      baluster(x + 0.26, peak(x + 0.26), 0.55, 0.99);
    }
    at(2.09, 0, -79.12);
    // Through arch under the belfry. Clear width 8.8 metres.
    for (const side of [-1, 1]) {
      // The arch lining owns the water-facing plane x=±4.4. Recess the
      // return walls 36 mm behind it without moving the outer corner.
      const recess = 0.036,
        front = 11.68 - recess,
        centre = side * (10.24 + recess * 0.5);
      at(centre, 0, -79.12);
      quay(0, front, 3.08, 4);
      at(centre, 3.19, -79.12);
      house(front, 7.94, 4, 2, 0xf8dfc7, 0xa4433e, 'venetian', 10);
      at(side * 4.4, 0, -84.24, -side * half);
      quay(0, 10.31, 3.08, 4);
      const sill = 3.08,
        soffit = 7.995;
      box(0, (sill + soffit) / 2, -1, 10.31, soffit - sill, 2, slab);
    }
    at(0, 0, -79.12);
    box(0, 9.43, -5, 8.86, 3.45, 10, cream);
    for (let j = 0; j < 18; j++) {
      const L = (x) => 4.11 + 3.52 * sqrt(Math.max(0, 1 - (x / 4.41) ** 2));
      slice(-4.41 + 0.49 * j, -4.41 + 0.49 * (j + 1), L, () => 7.83, -10, 10, slab, 'arc' + j);
    }
    for (let z of [0.02, -10.36]) ring(0, 4.11, z, 4.89, 3.99, 0.11, 0.36, ivory);
    at(0, 11.05, -84.12);
    box(0, 0.17, 0, 25, 0.36, 10.3, ivory);
    box(0, 1.8, 0, 16, 3.3, 9.81, red);
    for (let j = -4; j <= 4; j++) aperture(j * 1.69, 0.49, 4.93, 0.92, 2.29, 'pane');
    at(2.09, 0, -82);
    cyl(0, 16, 0, 8.38, 3.5, 0x90443e, 1, 32);
    for (let i = 0; i < 20; i++) {
      let a = (i * PI) / 10;
      cyl(8.55 * sin(a), 16, 8.55 * cos(a), 0.195, 4.006, ivory, 1, 8);
    }
    cyl(0, 18.94, 0, 9.1, 3.11, roof, 0.43, 36);
    at(2.09, 19.97, -81);
    cap(0, 0, -0.34, 4.32, 2.42, 4.08, red);
    cap(0, 0, 1.72, 3.42, 2.076, 0.16, cream);
    cap(0, 0, 1.85, 2.52, 1.655, 0.16, rose);
    group = 'Shops';
    arcade(-11.743, -40.8, half, 0xaa4235, 5.1);
    arcade(8.561, -53.44, -half, teal, 6.45);
    at(7.64, 0, -58.1, -half);
    quay(0, 4.5, 1.01, 2);
    rail(0, 1.12, 0, 4.51, 0.76);
    for (let j = 0; j < 2; j++) {
      at(8.153, 0, -54 - j * 3.68);
      cyl(0, 0.938, 0, 0.119, 3.3, pearl, 1, 10);
      for (let i = 0; i < 6; i++) cyl(0, 0.12 + 0.427 * i, 0, 0.126, 0.211, red, 1, 10);
      ball(0, 2.66, 0, 0.165, ochre);
    }
    // Quayside residents. Local +Z faces out from the promenade.
    group = 'Quayside';
    guest(-12.66, 2.43, -17.54, -1.07, ivory, true, ink, 0.95);
    guest(-14.15, 2.43, -17.57, 1.24, teal, false, wood, 1.02);
    guest(-12.53, 2.43, -24.56, 1.7, 0xa84e4c, true, wood, 0.91);
    guest(11.13, 3.35, -26.61, -0.77, teal, false, ink, 1.05);
    guest(8.78, 3.35, -26.65, 0.44, 0xdda662, true, wood, 0.9);
    guest(8.12, 3.35, -32.25, -1.26, 0x437886, false, wood);
    guest(-8.44, 2.3, -44.74, 0.22, ivory, true, ink);
    // Complete the shoreline for reverse travel and side views.
    group = 'South wharf';
    // The lookout is a real stone mole with a navigable channel on either side.
    at(0.67, 0, -6.04, PI);
    quay(0, 11.98, 2.13, 5);
    at(0.67, 0, -1.08, PI);
    quay(0, 11.98, 2.13, 5);
    at(0.67, 0, 3.92);
    rail(0, 2.23, 0.006, 11.95);
    for (const s of [-1, 1]) {
      at(0.67 + 5.98 * s, 2.24, -1.04, s * half);
      rail(0, 0, 0, 9.86, 0.92);
      lamp(-2.44, 0, -0.25);
      at(0.67 + 5.3 * s, 2.22, 2.56);
      cyl(0, 2.39, 0, 0.088, 4.78, wood);
      for (let j = 0; j < 6; j++)
        box(0, 4.43 - j * 0.087, -0.64, 0.055, 0.091, 1.27 - j * 0.12, j < 2 ? cream : teal);
    }
    at(0.67, 2.24, 2.45);
    box(0, 0.52, 0, 5, 1.04, 1.25, wood);
    for (let j = -4; j <= 4; j++) box(j * 0.62, 2.67, 0, 0.62, 0.14, 2.4, j % 2 ? red : cream, 0.18);
    for (const s of [-1, 1]) box(2.5 * s, 1.31, 0, 0.11, 2.62, 0.11, wood);
    for (let j = 0; j < 3; j++) {
      const x = 0.43 + j * 0.712;
      box(x, 1.072, -0.02, 0.66, 0.048, 0.89, cream);
      for (let k = -1; k <= 1; k++) {
        ball(x, 1.22, k * 0.28, 0.219, rose, 0.14, 0.129);
        for (let s of [-1, 1]) ball(x + s * 0.225, 1.229, k * 0.28, 0.061, ivory);
      }
      const m = -0.46 - j * 0.691;
      cyl(m, 1.39, -0.12, 0.037, 0.73, ochre);
      for (let s of [-1, 1]) {
        ball(m + s * 0.125, 1.788, -0.17, 0.175, j % 2 ? teal : purple, 0.208, 0.086);
        ball(m + s * 0.125, 1.807, -0.243, 0.088, ink, 0.058, 0.027);
        ball(m + s * 0.21, 1.996, -0.185, 0.063, ochre, 0.133, 0.042);
      }
      ball(m, 1.69, -0.24, 0.061, ochre, 0.157, 0.08);
    }
    guest(0.74, 2.23, 3.44, PI, teal, true, ink);
    at(-12.09, 0, -11.49, half);
    quay(0, 11.18, 2.31, 4);
    rail(0, 2.42, 0, 11.2);
    at(-13.8, 2.39, -12.8, half);
    house(12.05, 11.55, 4, 3, 0xe4bbad, red, 'gothic');
    at(14.15, 0, -14.99, -half);
    quay(0, 18.16, 2.37, 7);
    rail(0, 2.48, 0, 18.1);
    at(15.55, 2.46, -12.5, -half);
    house(11.32, 12.18, 4, 4, 0xffe1c1, roof, 'venetian');
    at(16.03, 0, -20.73);
    box(0, 4.16, 0, 3.85, 8.32, 4.91, 0xe3c3aa);
    for (let f of [0, PI]) {
      at(16, 2.45, -20.73 + 2.48 * cos(f), f);
      aperture(0, 0, 0, 1.81, 3.85);
    }
    at(-14.14, 2.41, -23.28, PI);
    aperture(0, 0, 0, 1.94, 4.03);
    // The west loggia already occupies this footprint.
    at(-12.15, 0, -43, half);
    quay(0, 7.2, 2.31, 3);
    at(7.68, 0, -53.41, -half);
    quay(0, 7.1, 2.27, 3);
    at(8.92, 2.37, -53.19, -half);
    house(7.31, 10.3, 3, 3, cream, red);
    group = 'North basin';
    for (const sign of [-1, 1]) {
      at(sign * 6.4, 0, -71.58, -half * sign);
      quay(0, 15.08, 2.39, 6);
      rail(0, 2.5, 0, 15.01);
      const end = sign === 1 ? 57.48 : 58.66;
      at(sign * 6.4, 0, -(60.64 + end) * 0.5, -half * sign);
      quay(0, 60.64 - end, 2.39, 1);
      rail(0, 2.5, 0, 60.62 - end);
      for (let j = 0; j < 2; j++) {
        at(sign * 7.86, 2.5, -63.63 - j * 10.48, -sign * half);
        house(
          10.6,
          10.61 + j * 3.3,
          4,
          3 + j,
          j === 0 ? 0xedc2a5 : 0xffe7c9,
          sign < 0 ? red : rose,
          j ? 'gothic' : 'venetian',
        );
        lamp(-2, 0, 1.062);
      }
      at(sign * 7.92, 0, -62.23, -sign * half);
      box(0, 3.29, 0, 3.66, 7.42, 3.046, 0xdac2ae);
      aperture(0, -0.139, 1.54, 1.6, 3.41);
      trim(0, 3.56, 1.58, 3.71, slab);
      aperture(0, 3.98, 1.541, 1.31, 2.2, 'louver', teal);
    }
    at(2.27, 0, -60.83);
    for (let k = 0; k < 36; k++) {
      const x = k * 0.51 - 9.18;
      line([x, peak(x) + 0.99, -2.36], [x + 0.51, peak(x + 0.51) + 0.99, -2.36], 0.245, pearl);
      baluster(x + 0.26, peak(x + 0.26), -2.32, 0.99);
      line([x, peak(x) - 0.91, -0.361], [x + 0.51, peak(x + 0.51) - 0.91, -0.361], 0.14, stone);
    }
    // Dial and hour markers in relief on the delivery office.
    at(1.792, 9.04, -78.64);
    ball(0, 0, 0, 1.71, ochre, 1.71, 0.23);
    ball(0, 0, 0.132, 1.501, cream, 1.501, 0.16);
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6;
      box(1.265 * sin(a), 1.265 * cos(a), 0.278, 0.092, 0.238, 0.09, ink, 0, 0, -a);
    }
    line([0, 0, 0.355], [-0.731, 0.611, 0.355], 0.113, ink);
    line([0, 0, 0.363], [0.33, 1.13, 0.363], 0.091, ink);
    ball(0, 0, 0.397, 0.13, ochre);
    // Landing stages marked by striped piles and varnished planks.
    function jetty(x, z, a, c) {
      at(x, 0, z, a);
      for (let j = 0; j < 12; j++)
        box(-1.88 + j * 0.342, 0.469, -0.737, 0.331, 0.174, 1.492, j % 2 ? wood : 0xad6940);
      for (let s of [-1, 1]) {
        cyl(1.94 * s, 0.631, 0, 0.132, 2.34, wood);
        for (let j = 0; j < 6; j++) cyl(1.94 * s, 0.822 + j * 0.175, 0, 0.135, 0.174, j % 2 ? cream : c);
        cyl(1.94 * s, 1.765, 0, 0.174, 0.23, ochre, 0.028);
        ball(1.94 * s, 1.912, 0, 0.065, ochre);
      }
      box(-1.16, 1.001, -0.72, 0.834, 0.924, 0.738, 0xc2834e);
      for (let i of [-1, 1])
        line([-1.529, 1 + 0.37 * i, -0.323], [-0.788, 1 - 0.37 * i, -0.323], 0.072, wood);
    }
    jetty(-11.25, -32.4, half, teal);
    jetty(5.84, -52.65, -half, red);
    jetty(-6.8, -77.73, 0, red);
    jetty(4.12, -8.46, PI, teal);
    at(4.12, 0, -6.06);
    for (let j = 0; j < 9; j++) {
      box(0, 2.11 - j * 0.199, -0.114 - j * 0.237, 2.38, 0.24, 0.249, j % 2 ? wood : 0xb47949);
      box(0, 2.189 - j * 0.199, -0.224 - j * 0.237, 2.4, 0.055, 0.047, ochre);
    }
    for (let s of [-1, 1]) line([s * 1.22, 3.16, 0], [s * 1.22, 1.36, -2.11], 0.074, ink);

    // Complete the outer banks. The old stage is now seen from all four sides.
    group = 'Rue des Orfèvres';
    for (let s of [-1, 1]) {
      const X = s === 1 ? 25 : -23;
      at(X, 0, -47.44, s * half);
      quay(0, 83.55, 2.3, 32);
      for (let k = 0; k < 7; k++) {
        let z = -11.65 - k * 11.93;
        at(X, 2.41, z, s * half);
        rail(0, 0, 0.016, 11.89, 0.87);
        at(X - s * 1.29, 2.4, z, s * half);
        house(
          11.87,
          8.7 + (k % 3) * 1.15,
          4,
          3,
          k % 2 ? 0xffddc1 : 0xf1ceb6,
          k % 3 ? red : rose,
          k % 2 ? 'gothic' : 'venetian',
          4.5,
        );
        if (k % 2 === 0) lamp(2.71, 0, 1.03);
      }
      const cx = s === 1 ? 19.54 : -17.56;
      at(cx, 0, -5.68);
      quay(0, 10.94, 2.31, 4);
      at(cx, 2.42, -6.79);
      house(10.85, 9.69, 4, 3, ivory, red, 'venetian', 4.6);
      at(s * (s === 1 ? 14.72 : 13.73), 0, -89.18, PI);
      quay(0, s === 1 ? 20.52 : 18.53, 2.37, 7);
      at(s * (s === 1 ? 14.72 : 13.73), 2.48, -88.89, PI);
      house(s === 1 ? 20.52 : 18.53, 9.86, 7, 3, cream, rose, 'venetian', 4.62);
    }
    // Fit out the blind gables that face the inbound boat.
    group = 'Mercantile galleries';
    function shade(x, y, w, col) {
      for (let j = -4; j <= 4; j++) {
        box(x + (j * w) / 9, y, 0.59, w / 9 + 0.002, 0.075, 1.32, j % 2 ? cream : col, 0.263);
        box(x + (j * w) / 9, y - 0.217, 1.216, w / 9, 0.154, 0.066, j % 2 ? pearl : col);
      }
      for (const s of [-1, 1])
        line([x + s * w * 0.43, y - 0.58, 0.039], [x + s * w * 0.43, y - 0.133, 1.18], 0.044, iron);
    }
    function planter(x, y, z, w) {
      box(x, y, z, w, 0.207, 0.32, wood);
      box(x, y + 0.074, z, w + 0.056, 0.076, 0.356, ochre);
      for (let j = -6; j <= 6; j++) {
        const X = x + w * j * 0.073;
        ball(X, y + 0.177 + 0.058 * cos(j), z, 0.118, j % 2 ? 0x426547 : 0x678b51, 0.143, 0.159);
        if (j % 3)
          ball(X, y + 0.254 + 0.074 * sin(2 * j), z + 0.104, 0.069, j % 2 ? 0xd6444c : 0xffc259);
      }
    }
    // Service balconies opening onto the west wing under the second arch.
    at(-6.594, 3.42, -53.23, half);
    for (let i = -1; i <= 1; i++) {
      const x = i * 2.54;
      aperture(x, 0.36, 0.164, 1.48, 2.94, 'pane', teal);
      aperture(x, 4.06, 0.164, 1.33, 2.34, 'louver', 0x4c6571);
      balcony(x, 4.05, 0.18, 1.55);
      planter(x, 4.38, 0.731, 1.42);
    }
    trim(0, 3.71, 0.29, 7.98, pearl);
    shade(0, 3.13, 6.86, 0xad4138);
    for (const side of [-1, 1]) {
      at(side * 7.84, 2.5, -72.71, -side * half);
      shade(0.28, 2.99, 4.97, side > 0 ? 0xb0513a : 0x427471);
      for (const x of [-1.25, 1.27]) planter(x, 0.56, 0.328, 1.52);
      at(side * 6.395, 2.505, -68.49, -side * half);
      for (const x of [-3.92, 1.83, 6.47]) planter(x, 0.85, 0.137, 1.62);
    }
    at(-12.274, 2.43, -35.31, half);
    for (const x of [-4.79, 4.79]) shade(x, 2.94, 3.96, teal);
    at(8.315, 3.368, -37.803, -half);
    shade(2.94, 3.19, 4.87, rose);
    for (const x of [-4.5, -1.5, 1.5]) planter(x, 0.51, 0.27, 1.56);
    at(7.72, 3.378, -38.1, -half);
    for (const x of [-9.8, -5.4, -1.68]) planter(x, 0.778, 0.085, 1.56);
    // Foreground ironwork
    group = 'Berth';
    at(0.67, 2.22, -6.06, 0);
    for (let j = -1; j <= 0; j++) {
      const x = j * 2.81;
      for (let i = -3; i <= 3; i++) box(x + i * 0.362, 0.57, 0, 0.057, 1.16, 0.069, 0x3c5361);
      add(
        'gate',
        () => {
          const pts = [V(-1.346, -0.3, 0), V(-1.346, 1.951, 0)];
          for (let s of [-1, 1])
            for (let i = 0; i <= 10; i++) {
              const u = ((s < 0 ? i : 10 - i) * PI) / 20;
              pts.push(V(s * (1.167 + 0.179 * cos(u)), 1.951 + 0.179 * sin(u), 0));
            }
          pts.push(V(1.346, -0.3, 0));
          const path = new T.CurvePath();
          for (let k = 1; k < pts.length; k++)
            if (pts[k - 1].distanceTo(pts[k]) > 1e-5) path.add(new T.LineCurve3(pts[k - 1], pts[k]));
          return new T.TubeGeometry(path, 200, 0.061, 12, false);
        },
        x,
        0,
        0,
        1,
        0.546,
        1,
        0x44505c,
      );
      box(x + 1.405, 0.94, 0.037, 0.291, 0.136, 0.099, 0x445866);
      for (let s of [-1, 1]) ball(x + 1.405 + s * 0.088, 0.94, 0.099, 0.028, 0x97a3aa);
      cyl(x - 1.405, 0.72, 0, 0.089, 0.21, ink);
    }
  }
  let mat = material || new T.MeshLambertMaterial({ side: T.DoubleSide });
  for (let [id, { g, arr }] of things) {
    const m = new T.InstancedMesh(g, mat, arr.length);
    m.name = id;
    arr.forEach(([matrix, col, gaze], i) => {
      if (gaze) motions.push({ m, i, gaze, local: gaze.inv.clone().multiply(matrix) });
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, col);
    });
    m.castShadow = m.receiveShadow = !tile || tile.lod > 0;
    m.computeBoundingSphere();
    mass.add(m);
  }
  const rot = new T.Matrix4(),
    pose = new T.Matrix4(),
    eul = new T.Euler();
  function look(t) {
    for (const g of gazes) {
      if (g.weight) {
        g.matrix.multiplyMatrices(
          g.pivot,
          rot.makeRotationX(g.weight * (0.366 * sin(g.index + t * 5.18) + 0.15)),
        );
        continue;
      }
      const u = g.index * 3.7 + t,
        nod = 0.115 * sin(u * 3.4) * (0.5 + 0.5 * cos(u * 1.2));
      const glance =
        (g.index === 0 || g.index === 3 ? 0.71 : -0.44) *
        Math.exp(-(((t - 3 - g.index * 0.68) / 1.56) ** 2));
      rot.makeRotationFromEuler(
        eul.set(
          0.046 + nod + 0.073 * cos(1.83 * u),
          0.184 * sin(u * 0.92) + glance,
          0.053 * sin(1.8 * u),
          'YXZ',
        ),
      );
      g.matrix.multiplyMatrices(g.pivot, rot);
    }
    for (const { m, i, gaze, local } of motions) {
      m.setMatrixAt(i, pose.multiplyMatrices(gaze.matrix, local));
      m.instanceMatrix.needsUpdate = true;
    }
  }
  return { mass, mat, look };
}
