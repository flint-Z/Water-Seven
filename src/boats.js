import * as T from 'three';
import { ferries } from './river.js';
import { floatBoat } from './lagoon.js';
import { V } from './town.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const { sin, cos, PI, pow, sqrt, abs, atan2 } = Math;
const ivory = 0xfff0da,
  ochre = 0xe3b569,
  ink = 0x271f32,
  cream = 0xffefcd,
  white = 0xfffaee,
  honey = 0xdba753,
  cedar = 0x914c2f,
  wood = 0x593129,
  teal = 0x286366,
  slate = 0x2c3e57,
  claret = 0x8c3235;
const dye = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
dye.onBeforeCompile = (sh) => {
  sh.fragmentShader = sh.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
 vec3 paper=diffuseColor.rgb;
 vec3 shade=vec3(.68,.68,.8)*paper;
 vec3 sunlit=vec3(1.32,1.19,1.015)*paper;
 float steps=smoothstep(.28,.38,dot(normalize(vNormal),normalize(vec3(-.5,.85,.26))));
 outgoingLight=mix(outgoingLight,mix(shade,sunlit,steps),.62);
 #include <opaque_fragment>`,
  );
};
// Batching preserves each moving part's local pivot.
function maker(detail) {
  const geo = [];
  function put(g, c, x = 0, y = 0, z = 0, rz = 0, rx = 0, ry = 0) {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count,
      color = new T.Color(c),
      col = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) color.toArray(col, 3 * k);
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.rotateZ(rz);
    g.rotateX(rx);
    g.rotateY(ry);
    g.translate(x, y, z);
    geo.push(g);
  }
  function egg(x, y, z, w, h, d, c, rx = 0, rz = 0) {
    put(new T.SphereGeometry(1, detail ? 16 : 9, detail ? 10 : 6).scale(w, h, d), c, x, y, z, rz, rx);
  }
  function post(x, y, z, top, btm, h, c, rx = 0, rz = 0) {
    put(new T.CylinderGeometry(top, btm, h, detail ? 20 : 10), c, x, y, z, rz, rx);
  }
  function cord(points, r, c, loop = false) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => V(...p)),
      loop,
    );
    put(
      new T.TubeGeometry(curve, Math.max(6, points.length * (detail ? 3 : 2)), r, detail ? 7 : 4, loop),
      c,
    );
  }
  function limb(a, b, r, s, c) {
    let u = V(...a),
      v = V(...b),
      dir = v.clone().sub(u),
      q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
    let g = new T.CylinderGeometry(s, r, dir.length(), detail ? 12 : 7);
    g.applyQuaternion(q);
    put(g, c, ...u.lerp(v, 0.5));
  }
  function skin(fn, n, m, c) {
    let v = [],
      tri = [];
    for (let j = 0; j <= m; j++)
      for (let k = 0; k <= n; k++) {
        let p = fn(k / n, j / m);
        v.push(...p);
        if (j * k) {
          let i = v.length / 3 - 1;
          tri.push(i - n - 2, i - n - 1, i, i, i - 1, i - n - 2);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.setIndex(tri);
    g.computeVertexNormals();
    put(g, c);
  }
  function seal() {
    const g = mergeGeometries(geo);
    geo.length = 0;
    const o = new T.Mesh(g, dye);
    o.receiveShadow = true;
    return o;
  }
  return { egg, post, limb, cord, put, skin, seal };
}
const schemes = [
  [0x43796e, 0x79ab84, 0xe6b952, 0xeae0bd, 0x37485f, 0xe3ae7a],
  [0x916240, 0x795044, 0x32455b, 0xd0dde2, 0xa44b3a, 0xd59567],
  [0x842d43, 0xb25140, 0xd9cda4, 0xb95d37, 0xd68b2d, 0xca8964],
  [0x493b5a, 0x447e8d, 0x754137, 0xf0c888, 0x3b6c57, 0xf1b589],
  [0x307482, 0xd49841, 0xb5805a, 0x254456, 0x9e4b40, 0xecad7c],
  [0x614141, 0x599385, 0x47576c, 0xc28643, 0x26767e, 0xbd7b53],
];
export function launch(id, hi) {
  const [paint, pad, prow, mane, shirt, skinTone] = schemes[id % schemes.length];
  const { egg, post, limb, cord, put, skin, seal } = maker(hi);
  const vessel = new T.Group();
  // Full-bellied, flared canal hull, with a transom and a curled gunwale.
  function hull(a, f) {
    const v = Math.sin(a),
      t = Math.cos(a);
    const w = (0.56 + 0.35 * Math.sin(f * 1.49)) * (1 - 0.14 * t);
    const y = -0.36 + f * (0.98 + 0.264 * t * t - 0.082 * t + 0.073 * t ** 4);
    return [w * Math.sign(v) * pow(abs(v), 0.69), y, t * (1.58 + 0.25 * f) + 0.04];
  }
  function shell(lo, high, col) {
    skin((u, v) => hull(2 * PI * u, lo + (high - lo) * v), hi ? 54 : 30, 3, col);
  }
  function seam(f, r, c) {
    cord(
      Array.from({ length: 32 }, (_, i) => hull((i / 32) * PI * 2, f)),
      r,
      c,
      true,
    );
  }
  shell(0, 0.41, wood);
  shell(0.41, 0.98, paint);
  shell(0.98, 1, cream);
  seam(0.44, 0.028, wood);
  seam(0.54, 0.021, id === 1 ? wood : honey);
  seam(0.925, 0.021, ink);
  seam(1, 0.056, cream);
  if (id === 1 || id % 3 === 2) {
    seam(0.677, 0.019, wood);
    seam(0.817, 0.013, wood);
  }
  // Refit the original sole to the shell profile. Close the entire lowest
  // ring and let the top of the floor meet the inner wall at y = .285.
  const nHull = hi ? 54 : 30;
  function cover(y, bottom) {
    const verts = [],
      faces = [];
    for (let k = 0; k < nHull; k++) {
      const a = (2 * PI * k) / nHull,
        f = bottom ? 0 : (y + 0.36) / (hull(a, 1)[1] + 0.36);
      const [x, _, z] = hull(a, f);
      verts.push(x * (bottom ? 1 : 1.001), y, z);
      if (k > 1) faces.push(0, bottom ? k : k - 1, bottom ? k - 1 : k);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.setIndex(faces);
    g.computeVertexNormals();
    put(g, bottom ? wood : cedar);
  }
  cover(-0.36, true);
  cover(0.285, false);
  for (let s of [-1, 1]) {
    let L = [];
    for (let j = -8; j <= 8; j++) {
      let t = j / 10,
        a = s * Math.acos(t);
      let [x, y, z] = hull(a, 0.711 + 0.07 * sin(t * 11));
      L.push([x * 1.013, y, z]);
      if (j % 4 === 0) {
        egg(x * 1.03, y, z, 0.045, 0.092, 0.096, cream);
        egg(x * 1.076, y, z, 0.024, 0.048, 0.05, honey);
      }
    }
    if (id % 2 === 0) cord(L, 0.0215, cream);
    if (hi)
      for (let j = -3; j <= 3; j++) {
        const [x, y, z] = hull(s * Math.acos(j * 0.223), 0.948);
        cord(
          [
            [x, y, z],
            [x * 1.011, y + 0.127, z],
          ],
          0.026,
          wood,
        );
      }
  }
  // Two carved seat backs and their upholstery.
  for (let z of [-1.42, -0.484]) {
    const size = z < -1 ? 0.664 : 0.752;
    egg(0, 0.662, z + 0.232, size, 0.139, 0.376, pad);
    egg(0, 0.523, z + 0.232, size * 0.942, 0.111, 0.382, wood);
    const crown = (u) => 1.64 + 0.134 * cos(u * PI) - 0.111 * u * u + 0.096 * cos(2 * u * PI);
    skin(
      (u, v) => {
        let l = u * 2 - 1;
        return [
          l * size * (0.87 + v * 0.13),
          0.317 + v * (crown(l) - 0.317),
          z - 0.2 * v + 0.175 * l * l,
        ];
      },
      20,
      4,
      cream,
    );
    for (let s of [-1, 1]) {
      skin(
        (u, v) => {
          let l = (2 * u - 1) * 0.866;
          return [
            l * size * (0.9 + v * 0.1),
            0.496 + v * (crown(l) - 0.63),
            z - (0.2 * (0.179 + v * (crown(l) - 0.63))) / (crown(l) - 0.317) + 0.175 * l * l + s * 0.037,
          ];
        },
        20,
        4,
        pad,
      );
      cord(
        [
          [size * s * 0.85, 0.462, z + 0.148],
          [size * s * 0.941, 1.13, z + 0.034],
          [size * s, 1.47, z - 0.016],
        ],
        0.056,
        cream,
      );
    }
    let points = [];
    for (let j = -10; j <= 10; j++) {
      let u = j / 10;
      points.push([size * u, crown(u), z - 0.201 + 0.174 * u * u]);
    }
    cord(points, 0.046, cream);
    if (hi) {
      cord(
        points.map(([x, y, Z]) => [x * 0.913, y - 0.077, Z - 0.061]),
        0.016,
        honey,
      );
      for (let s of [-1, 1]) egg(s * size * 0.978, 1.362, z - 0.021, 0.064, 0.066, 0.062, honey);
      for (let k = -2; k <= 2; k++)
        egg(k * 0.17, 1.136 - 0.034 * (k % 2), z - 0.087 + 0.017 * k * k, 0.031, 0.035, 0.031, wood);
    }
  }
  // Painted stern scroll and raised prow collar.
  cord(
    [
      [-0.56, 0.434, -1.48],
      [-0.42, 0.675, -1.74],
      [0, 0.936, -1.948],
      [0.42, 0.675, -1.74],
      [0.56, 0.434, -1.48],
    ],
    0.077,
    cream,
  );
  egg(0, 0.622, -1.792, 0.372, 0.265, 0.145, paint);
  egg(0, 0.654, -1.922, 0.121, 0.121, 0.039, honey);
  const hullMesh = seal();
  vessel.add(hullMesh);
  // Sculpted, articulated sea-horse figurehead. Its bridle follows the pilot's hands.
  const neckStops = [
    [-0.38, 0.0, 0.206, 0.23],
    [0.04, 0.026, 0.429, 0.382],
    [0.73, 0.053, 0.314, 0.282],
    [1.176, 0.042, 0.232, 0.226],
    [1.563, 0.022, 0.231, 0.234],
    [1.826, 0.041, 0.294, 0.282],
    [2.052, 0.11, 0.302, 0.301],
    [2.245, 0.158, 0.23, 0.236],
  ];
  skin(
    (u, v) => {
      let q = v * (neckStops.length - 1),
        j = Math.min(Math.floor(q), neckStops.length - 2);
      let [y, z, w, d] = neckStops[j].map((x, k) => T.MathUtils.lerp(x, neckStops[j + 1][k], q - j));
      return [sin(u * PI * 2) * w, y, z + cos(u * PI * 2) * d];
    },
    hi ? 24 : 12,
    21,
    prow,
  );
  egg(0, 2.13, 0.164, 0.336, 0.36, 0.431, prow, 0.21);
  egg(0, 2.008, 0.538, 0.297, 0.244, 0.385, prow, 0.24);
  egg(0, 1.846, 0.597, 0.254, 0.103, 0.246, prow, 0.128);
  for (let s of [-1, 1]) {
    limb([0.167 * s, 2.299, 0.089], [0.244 * s, 2.67, -0.017], 0.119, 0.022, prow);
    egg(0.23 * s, 2.475, 0.094, 0.063, 0.16, 0.049, 0x955344, -0.314, -s * 0.221);
    egg(s * 0.298, 2.165, 0.286, 0.052, 0.105, 0.099, cream);
    egg(s * 0.333, 2.169, 0.31, 0.026, 0.071, 0.047, ink);
    egg(s * 0.349, 2.201, 0.33, 0.011, 0.02, 0.021, white);
    egg(0.196 * s, 2.048, 0.809, 0.034, 0.041, 0.047, ink, 0.31);
    cord(
      [
        [s * 0.256, 2.366, 0.053],
        [0.346 * s, 2.168, 0.108],
        [s * 0.302, 1.942, 0.137],
        [s * 0.19, 1.816, 0.153],
      ],
      0.048,
      wood,
    );
    cord(
      [
        [s * 0.31, 1.962, 0.118],
        [0.278 * s, 1.96, 0.464],
        [s * 0.233, 1.869, 0.644],
      ],
      0.035,
      wood,
    );
    egg(0.336 * s, 1.97, 0.18, 0.049, 0.094, 0.089, honey);
    if (hi)
      cord(
        [
          [0.15 * s, 2.333, 0.253],
          [0.31 * s, 2.295, 0.283],
          [0.294 * s, 2.278, 0.389],
        ],
        0.018,
        ink,
      );
  }
  for (let j = 0; j < 8; j++) {
    let a = j / 7;
    let root = [0, 2.39 - a * 1.135, -0.021 - a * 0.147],
      tip = [0, 2.706 - a * 1.346, -0.235 - 0.294 * sin(a * PI)];
    egg(...root, 0.143, 0.2, 0.148, mane);
    const mid = [0, (root[1] + tip[1]) * 0.5 - 0.034, (root[2] + tip[2]) * 0.5 - 0.045];
    limb(root, mid, 0.142, 0.094, mane);
    egg(...mid, 0.093, 0.099, 0.092, mane);
    limb(mid, tip, 0.094, 0.006, mane);
  }
  for (let j = 0; j < 2; j++) {
    let q = [];
    for (let k = 0; k < 22; k++)
      q.push([
        0.295 * cos((k * PI) / 11),
        0.785 + j * 0.091 + 0.082 * sin((k * PI) / 11),
        0.058 + 0.272 * sin((k * PI) / 11),
      ]);
    cord(q, 0.043, j ? honey : wood, true);
  }
  const head = seal();
  head.position.z = 1.888;
  vessel.add(head);
  const fins = [];
  for (const s of [-1, 1]) {
    // Paired webbed flippers pivot from the shoulders. Tips trail the power stroke.
    skin(
      (u, v) => {
        const spread = Math.sin(Math.PI * u) ** 0.59;
        return [
          s * (0.02 + 0.71 * u),
          0.06 * sin(u * PI) + 0.048 * sin(v * PI) * spread,
          -0.37 * u + (v - 0.5) * 0.61 * spread,
        ];
      },
      14,
      6,
      prow,
    );
    for (let j = -1; j <= 1; j++)
      cord(
        [
          [0, 0, 0],
          [s * 0.29, 0.064, -0.13 + 0.152 * j],
          [s * 0.57, 0.042, -0.294 + 0.176 * j],
          [s * 0.71, 0, -0.381],
        ],
        0.018,
        j ? mane : cream,
      );
    const paddle = seal();
    paddle.position.set(0.287 * s, 0.108, 0.046);
    head.add(paddle);
    fins.push(paddle);
  }
  // Anonymous local boatman, articulated upper body, bent elbows, reins and hat.
  const pants = id % 2 ? 0x536f87 : 0x79624c;
  for (let s of [-1, 1]) {
    const hip = [0.176 * s, 0.839, -0.216],
      knee = [0.226 * s, 0.959, 0.555],
      foot = [0.23 * s, 0.358, 0.891];
    limb(hip, knee, 0.179, 0.131, pants);
    egg(...knee, 0.14, 0.141, 0.149, pants);
    limb(knee, foot, 0.135, 0.091, pants);
    egg(0.23 * s, 0.313, 0.967, 0.12, 0.104, 0.209, wood);
  }
  const legs = seal();
  legs.name = 'Local ferryman legs';
  legs.visible = id !== 0;
  vessel.add(legs);
  const stripes = id === 1 || id === 4;
  const shirtColor = stripes ? cream : shirt;
  skin(
    (u, v) => [
      sin(PI * 2 * u) * (0.278 + 0.055 * v),
      v * 0.835,
      cos(PI * 2 * u) * (0.226 + 0.018 * v) + 0.18 * v,
    ],
    18,
    5,
    shirtColor,
  );
  if (stripes)
    for (let i = 0; i < 3; i++)
      skin(
        (u, v) => {
          let q = i * 0.334 + 0.069 + v * 0.157;
          return [
            sin(PI * 2 * u) * (0.285 + 0.055 * q),
            q * 0.835,
            cos(PI * 2 * u) * (0.233 + 0.018 * q) + 0.18 * q,
          ];
        },
        18,
        1,
        shirt,
      );
  egg(0, 0.799, 0.18, 0.359, 0.142, 0.238, shirtColor);
  if (id === 0) {
    for (let s of [-1, 1]) {
      cord(
        [
          [s * 0.162, 0.066, 0.168],
          [s * 0.227, 0.536, 0.322],
          [s * 0.205, 0.844, 0.287],
          [s * 0.135, 0.88, 0.04],
          [s * 0.143, 0.681, -0.075],
        ],
        0.059,
        0x634030,
      );
      egg(0.156 * s, 0.495, 0.409, 0.035, 0.04, 0.018, honey);
    }
    post(0, 0.127, 0.025, 0.293, 0.282, 0.107, wood, 0.18);
  }
  for (let s of [-1, 1]) {
    const shoulder = [0.307 * s, 0.76, 0.149],
      elbow = [0.399 * s, 0.396, 0.388],
      hand = [0.182 * s, 0.548, 0.859];
    limb(shoulder, elbow, 0.14, 0.102, skinTone);
    egg(...elbow, 0.11, 0.118, 0.106, skinTone);
    egg(...shoulder, 0.149, 0.148, 0.156, shirtColor);
    limb(shoulder, [0.3576 * s, 0.5598, 0.2805], 0.157, 0.148, shirtColor);
    limb(
      [0.3548 * s, 0.5707, 0.2733],
      [0.3732 * s, 0.4979, 0.3211],
      0.153,
      0.155,
      stripes ? shirt : cream,
    );
    limb(elbow, hand, 0.102, 0.071, skinTone);
    egg(...hand, 0.088, 0.103, 0.086, skinTone);
    egg(0.155 * s, 0.589, 0.922, 0.044, 0.07, 0.046, skinTone);
    if (hi) {
      limb([0.258 * s, 0.491, 0.702], [0.246 * s, 0.504, 0.728], 0.099, 0.097, wood);
      for (let j = 0; j < 3; j++) egg(0.213 * s, 0.495 + j * 0.036, 0.908, 0.056, 0.021, 0.04, skinTone);
    }
  }
  post(0, 0.991, 0.185, 0.119, 0.147, 0.314, skinTone, 0.161);
  const body = seal();
  // The face pivots independently of the torso. Horizontal rings define jaw,
  // cheeks and brow. All positions below are in seated torso coordinates.
  const shadeHair = [0x3b2c30, 0x221d2b, 0x754235, 0x482731, 0x663323, 0x292539][id % 6];
  const seaCap = id % 3 !== 1;
  const faceRings = [
    [0.966, 0.055, 0.079, 0.327],
    [1.002, 0.125, 0.128, 0.33],
    [1.086, 0.187, 0.182, 0.292],
    [1.156, 0.207, 0.212, 0.269],
    [1.219, 0.206, 0.218, 0.26],
    [1.313, 0.214, 0.219, 0.25],
    [1.382, 0.209, 0.213, 0.217],
    [1.498, 0.116, 0.105, 0.192],
    [1.529, 0.022, 0.02, 0.193],
  ];
  skin(
    (u, v) => {
      const pos = v * (faceRings.length - 1),
        i = Math.min(faceRings.length - 2, Math.floor(pos));
      const [h, w, d, z] = faceRings[i].map((a, k) => T.MathUtils.lerp(a, faceRings[i + 1][k], pos - i));
      return [sin(PI * 2 * u) * w, h, z + d * cos(PI * 2 * u)];
    },
    hi ? 24 : 12,
    16,
    skinTone,
  );
  egg(0, 1.348, 0.149, 0.251, 0.215, 0.265, shadeHair);
  egg(0, 1.197, 0.066, 0.199, 0.167, 0.155, shadeHair);
  limb([0, 1.271, 0.446], [0, 1.149, 0.529], 0.029, 0.049, skinTone);
  egg(0, 1.149, 0.484, 0.063, 0.038, 0.068, skinTone);
  for (let s of [-1, 1]) {
    egg(0.211 * s, 1.154, 0.203, 0.051, 0.079, 0.057, skinTone);
    egg(0.245 * s, 1.161, 0.209, 0.023, 0.046, 0.037, 0xb5654b);

    if (hi) {
      cord(
        [
          [0.179 * s, 1.289, 0.371],
          [0.143 * s, 1.297, 0.423],
          [0.079 * s, 1.272, 0.462],
        ],
        0.017,
        shadeHair,
      );
      cord(
        [
          [0.107 * s, 1.094, 0.449],
          [0.059 * s, 1.075, 0.468],
          [0, 1.072, 0.475],
        ],
        0.01,
        wood,
      );
      egg(0.071 * s, 1.108, 0.462, 0.019, 0.008, 0.013, wood);
      for (let i = 0; i < 4; i++) {
        const z = 0.073 * i + 0.061;
        limb([0.187 * s, 1.374, z], [0.203 * s, 1.046 + 0.041 * i, z - 0.067], 0.073, 0.009, shadeHair);
      }
      if (id % 2) {
        for (let n = 0; n < 3; n++) {
          let x = s * (0.116 - 0.03 * n),
            z = 0.418 + 0.018 * n;
          limb(
            [x, 1.038 - 0.009 * n, z],
            [x - s * 0.011, 1.006 - 0.014 * n, z - 0.009],
            0.008,
            0.003,
            0x784637,
          );
        }
        limb([0.2 * s, 1.306, 0.303], [0.207 * s, 1.181, 0.29], 0.042, 0.012, shadeHair);
      }
    }
  }
  if (seaCap) {
    const rim = id % 2 ? ochre : 0x7badbe,
      cap = id % 2 ? honey : 0xe3efe9;
    post(0, 1.399, 0.196, 0.276, 0.287, 0.082, rim, -0.075);
    egg(0, 1.468, 0.196, 0.263, 0.165, 0.262, cap);
    egg(0, 1.435, 0.342, 0.29, 0.046, 0.263, rim, -0.093);
    post(0, 1.466, 0.191, 0.264, 0.269, 0.048, id % 2 ? claret : teal);
    if (hi) {
      egg(0, 1.459, 0.465, 0.064, 0.059, 0.021, honey);
      for (let i = 0; i < 6; i++) {
        const a = (PI * i) / 3;
        cord(
          [
            [0.259 * sin(a), 1.482, 0.196 + 0.261 * cos(a)],
            [0.195 * sin(a), 1.581, 0.196 + 0.194 * cos(a)],
            [0, 1.635, 0.196],
          ],
          0.008,
          teal,
        );
      }
    }
  } else {
    egg(0, 1.409, 0.306, 0.234, 0.134, 0.203, shadeHair);
    for (let i = -2; i <= 2; i++) {
      let x = i * 0.081;
      limb(
        [x, 1.432, 0.408 - abs(x) * 0.35],
        [x - 0.042, 1.316 + 0.043 * sin(i * 2), 0.496 - abs(x) * 0.4],
        0.081,
        0.009,
        shadeHair,
      );
    }
    cord(
      [
        [-0.164, 1.443, 0.408],
        [-0.118, 1.49, 0.424],
        [0.018, 1.501, 0.453],
        [0.139, 1.451, 0.439],
      ],
      0.012,
      0x563848,
    );
  }
  const face = seal();
  for (let s of [-1, 1]) {
    egg(0.127 * s, 0.002, 0.424, 0.049, 0.046, 0.029, white);
    egg(0.142 * s, 0, 0.444, 0.024, 0.036, 0.016, ink);
    egg(0.15 * s, 0.013, 0.456, 0.009, 0.012, 0.011, white);
    cord(
      [
        [s * 0.169, 0.026, 0.414],
        [s * 0.131, 0.039, 0.442],
        [s * 0.085, 0.025, 0.459],
      ],
      0.011,
      ink,
    );
  }
  const eyes = seal();
  eyes.position.set(0, 0.226, -0.191);
  face.add(eyes);
  face.geometry.translate(0, -0.993, -0.191);
  face.position.set(0, 0.993, 0.191);
  if (id % 2 === 1) {
    post(0, 0.923, 0.182, 0.167, 0.233, 0.09, shirt, 0.11);
  }
  if (id % 2 === 0) {
    post(0, 0.95, 0.162, 0.197, 0.264, 0.124, claret);
    cord(
      [
        [0, 0.97, -0.042],
        [0.035, 0.996, -0.233],
        [0.118, 0.945, -0.461],
        [0.146, 1.014, -0.552],
      ],
      0.061,
      claret,
    );
    if (hi) {
      cord(
        [
          [-0.146, 0.541, -0.214],
          [0, 0.734, -0.205],
          [0.146, 0.541, -0.214],
          [0, 0.364, -0.216],
        ],
        0.025,
        ivory,
        true,
      );
    }
  }
  const person = new T.Group();
  person.add(body, face, seal());
  person.position.set(0, 0.834, -0.236);
  vessel.add(person);
  person.scale.set(0.91, 1.165, 1.024);
  // Each flexible leather rein is a sweep between a moving wrist and a bridle ring.
  return { vessel, head, person, reins: bridle(vessel, person, head, hi), face, fins };
}
export function twin(src, id) {
  const vessel = src.vessel.clone(),
    child = (o) => vessel.children[src.vessel.children.indexOf(o)];
  vessel.children.slice(-2).forEach((c) => vessel.remove(c));
  const head = child(src.head),
    person = child(src.person);
  const fins = src.fins.map((o) => head.children[src.head.children.indexOf(o)]);
  return {
    vessel,
    head,
    person,
    face: person.children[src.person.children.indexOf(src.face)],
    fins,
    reins: bridle(vessel, person, head, false),
    beat: id * 2.4,
  };
}
function bridle(vessel, person, head, hi) {
  return [-1, 1].map((sign) => {
    const shape = new T.CubicBezierCurve3(V(), V(), V(), V());
    const rings = hi ? 22 : 11,
      sides = hi ? 7 : 4;
    const g = new T.PlaneGeometry(1, 1, sides, rings);
    const { position, normal } = g.attributes;
    const strap = new T.Mesh(g, new T.MeshLambertMaterial({ color: wood, side: T.DoubleSide }));
    strap.frustumCulled = false;
    vessel.add(strap);
    const r = V(),
      up = V(),
      across = V(),
      axis = V(),
      point = V();
    return () => {
      shape.v0.set(0.182 * sign, 0.548, 0.859).applyMatrix4(person.matrix);
      shape.v3.set(0.338 * sign, 1.973, 0.176).applyMatrix4(head.matrix);
      shape.v1.copy(shape.v0).add(r.set(0.212 * sign, -0.41, 0.48));
      shape.v2.copy(shape.v3).add(r.set(0.101 * sign, -0.642, -0.37));
      for (let j = 0; j <= rings; j++) {
        shape.getPoint(j / rings, point);
        shape.getTangent(j / rings, axis);
        across.crossVectors(axis, r.set(1, 0, 0)).normalize();
        up.crossVectors(across, axis);
        for (let k = 0; k <= sides; k++) {
          let n = j * (sides + 1) + k,
            a = (2 * PI * k) / sides;
          r.copy(up).multiplyScalar(cos(a)).addScaledVector(across, sin(a));
          normal.setXYZ(n, r.x, r.y, r.z);
          r.multiplyScalar(0.024).add(point);
          position.setXYZ(n, r.x, r.y, r.z);
        }
      }
      normal.needsUpdate = position.needsUpdate = true;
    };
  });
}

export function swim(rig, t, speed, turn, helm = null) {
  const { head, person, face, reins, fins } = rig;
  const power = Math.min(1, Math.abs(speed) * 0.32);
  const dt = Math.min(0.09, Math.max(0, t - (rig.last ?? t)));
  rig.last = t;
  rig.beat = ((rig.beat ?? 0) + dt * (2.18 + power * 4.16)) % (PI * 2);
  const u = rig.beat,
    beat = sin(u),
    stroke = cos(u);
  head.position.set(
    0.056 * power * beat,
    -0.032 + 0.034 * sin(2.42 * t) + power * (0.051 * stroke + 0.009 * sin(2 * u)),
    1.94 + 0.19 * power + 0.077 * power * stroke,
  );
  head.rotation.set(
    0.029 + 0.038 * sin(2.25 * t) + power * (0.054 * beat + 0.016 * sin(u * 2)),
    0.12 * sin(t * 1.5) - turn * 0.31 + power * 0.059 * stroke,
    0.027 * cos(1.88 * t) + turn * 0.053 + 0.067 * power * beat,
    'YXZ',
  );
  if (helm !== null) {
    // The head leads the yaw and settles as the reins return to centre.
    const bend = 0.106 * helm + 0.087 * turn;
    head.position.set(
      0.026 * power * beat - 0.067 * bend,
      -0.025 + 0.017 * sin(2.42 * t) + power * 0.029 * stroke,
      1.94 + 0.19 * power + 0.043 * power * stroke,
    );
    head.rotation.set(
      0.024 + 0.016 * sin(2.25 * t) + power * 0.027 * beat,
      0.039 * sin(t * 1.5) - bend + power * 0.021 * stroke,
      0.012 * cos(1.88 * t) + 0.026 * turn + 0.028 * power * beat,
      'YXZ',
    );
  }
  for (let i = 0; i < 2; i++) {
    let side = i ? 1 : -1;
    fins[i].rotation.set(
      0.08 + 0.28 * beat,
      side * (0.34 + 0.46 * power * stroke),
      side * (0.09 + 0.186 * sin(2 * t) + 0.69 * power * beat),
      'YXZ',
    );
  }
  person.rotation.set(
    0.123 + 0.043 * stroke * power,
    -0.19 * turn + 0.076 * sin(1.53 * t),
    0.058 * turn - 0.043 * power * beat,
  );
  face.rotation.set(-0.086 + 0.042 * beat, -0.21 * turn + 0.105 * cos(t * 1.25), 0.038 * stroke);
  face.children[0].scale.y = 1 - 0.972 * Math.exp(-Math.pow((((t + 0.1) % 4.47) - 1.12) / 0.063, 2));
  person.updateMatrix();
  head.updateMatrix();
  for (const update of reins) update();
}
export function harbor(scene) {
  const data = [],
    vectors = [],
    motion = [],
    extra = new Map();
  for (const [i, id] of [0, 1, 2, 3, 4, 5, 1, 2].entries()) {
    const part = launch(id, i < 3);
    scene.add(part.vessel);
    data.push(part);
    vectors.push(new T.Vector4());
    motion.push(new T.Vector4());
  }

  for (let i = 0; i < ferries.length; i++) {
    const rig = twin(data[3 + (i % 5)], i);
    rig.vessel.visible = false;
    scene.add(rig.vessel);
    extra.set(i, rig);
  }
  function update(t, tracks, fleet, traffic) {
    const player = fleet[0];
    const slots = fleet
      .slice(1)
      .map((p, i) => ({ p, i: i + 1, d: Math.hypot(p.x - player.x, p.z - player.z) }))
      .sort((a, b) => b.d - a.d);
    for (const v of extra.values()) v.vessel.visible = false;
    traffic.forEach((p) => {
      const i = p.id;
      const rig = extra.get(i),
        v = rig.vessel;
      v.visible = true;
      swim(rig, t + i * 1.17, p.speed * 1.65, p.turn);
      v.scale.setScalar(p.s);
      floatBoat(v, p.x, p.z, PI - p.h, t, p.s, p.speed, p.turn);
    });
    data.forEach(({ vessel, head, person, reins, face }, i) => {
      const p = fleet[i],
        s = p.s,
        b = PI - p.h,
        f = 2.62 * t + i * 1.88;
      const d = { x: sin(b), z: cos(b) };
      vessel.visible = true;
      vessel.scale.setScalar(s);
      floatBoat(vessel, p.x, p.z, b, t, s, p.speed, p.turn);
      let len = 0;
      const a = p.trail;
      for (let k = 0; k < 8; k++) {
        const j = k * 3;
        if (k) len += Math.hypot(a[j] - a[j - 3], a[j + 1] - a[j - 2]) / s;
        tracks[i * 8 + k].set(a[j], a[j + 1], len, a[j + 2]);
      }

      if (!i) vessel.rotation.z += 0.069 * p.turn * Math.min(1, Math.abs(p.speed) / 5.5);
      if (vessel.visible)
        swim(data[i], t + i * 1.717, p.speed * (i ? 2.62 : 1), p.turn, i ? null : p.helm);
      vectors[i].set(p.x, p.z, sin(b), cos(b));
      motion[i].set(s, Math.abs(p.speed), sin(data[i].beat || 0), cos(data[i].beat || 0));
    });
    // Reuse the seven closest wake slots, irrespective of the size of the fleet.
    for (const o of traffic) {
      if (!slots.length || slots[0].d < o.distance || o.distance > 60) break;
      let { i } = slots.shift(),
        a = o.trail,
        len = 0;
      vectors[i].set(o.x, o.z, sin(o.h), -cos(o.h));
      motion[i].set(o.s, o.speed, sin(extra.get(o.id).beat), cos(extra.get(o.id).beat));
      for (let k = 0; k < 8; k++) {
        let j = 3 * k;
        if (k) len += Math.hypot(a[j] - a[j - 3], a[j + 1] - a[j - 2]) / o.s;
        tracks[i * 8 + k].set(a[j], a[j + 1], len, a[j + 2]);
      }
    }
  }
  return { update, vectors, motion, data, extra };
}
