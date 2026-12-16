import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import loaderFont from './font.json';
import { noise } from './world.js';
import * as T from 'three';

import { yardX, yardZ, cape } from './plan.js';
const { PI, sin, cos } = Math;
const iron = 0x26374a,
  blue = 0x236875,
  green = 0x429596,
  rust = 0xad412c,
  cream = 0xffe6bd,
  red = 0xd44127,
  gold = 0xf4ac36,
  wood = 0x8d4731,
  oak = 0xc57a47,
  glass = 0x173f54,
  light = 0xffda80;
export function yard() {
  const root = new T.Group(),
    hoist = new T.Group(),
    load = new T.Group();
  root.position.set(yardX, 0, yardZ);
  root.add(hoist);
  hoist.add(load);
  const dummy = new T.Object3D(),
    batches = new Map();
  const cube = new T.BoxGeometry(),
    pipe = new T.CylinderGeometry(1, 1, 1, 16),
    orb = new T.SphereGeometry(1, 10, 8),
    tire = new T.TorusGeometry(1, 0.146, 8, 32),
    rock = new T.DodecahedronGeometry();
  let group = root;
  function instance(g, c, x, y, z, w, h, d, X = 0, Y = 0, Z = 0) {
    if (!batches.has(group)) batches.set(group, new Map());
    let list = batches.get(group);
    if (!list.has(g)) list.set(g, []);
    dummy.position.set(x, y, z);
    dummy.rotation.set(X, Y, Z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    list.get(g).push([dummy.matrix.clone(), new T.Color(c)]);
  }
  const box = (...a) => instance(cube, ...a);
  const cyl = (c, x, y, z, r, h, X = 0) => instance(pipe, c, x, y, z, r, h, r, X);
  const wheel = (c, x, y, z, r) => instance(tire, c, x, y, z, r, r, r);
  const ball = (c, x, y, z, r) => instance(orb, c, x, y, z, r, r, r);
  function beam(c, A, B, r) {
    const a = new T.Vector3(...A),
      b = new T.Vector3(...B),
      d = b.clone().sub(a);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
    const e = new T.Euler().setFromQuaternion(q);
    box(c, ...a.lerp(b, 0.5).toArray(), r, d.length() + 0.04, r, e.x, e.y, e.z);
  }
  function sign(text, x, y, z, w, h, paint = '#143b4a', letters = '#ffe0a3') {
    const canvas = document.createElement('canvas');
    canvas.width = 1536;
    canvas.height = Math.round((1536 * h) / w);
    const ctx = canvas.getContext('2d'),
      H = canvas.height;
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, 1536, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 ' + H * 0.91 + 'px Georgia,serif';
    ctx.fillStyle = '#412128';
    ctx.fillText(text, 772, H * 0.57, 1472);
    ctx.fillStyle = letters;
    ctx.fillText(text, 768, H * 0.53, 1472);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map }));
    m.position.set(x, y, z);
    root.add(m);
  }
  // Old breakwater and exposed frames of a stranded hulk.
  for (const [i, [px, pz, r]] of cape.entries()) {
    const x = px - yardX,
      z = pz - yardZ;
    for (let k = 0; k < 5; k++) {
      const w = k ? r * 0.53 : r;
      instance(
        rock,
        [0x675867, 0x876b5d, 0x88797a, 0xa08978, 0x5c5260][k],
        x + w * 1.37 * sin(k * 1.57),
        k ? 0 : 1.24,
        z + w * 1.37 * cos(k * 1.57) - (k ? 0 : w * 1.37),
        w,
        w * (k ? 0.69 : 0.84),
        w,
        0.29 * i,
        i * 1.39,
        0.14,
      );
    }
    if (i % 3 === 1) {
      cyl(wood, x, 4, z, 0.4, 9);
      cyl(iron, x, 7.68, z, 0.43, 0.38);
      ball(gold, x, 8.56, z, 0.59);
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = -24 - i * 1.69,
      z = -6 + i * 0.61,
      y = 6 + 5.66 * (i / 11) ** 2;
    beam(wood, [x, 2, z], [x + 1.29, y + 3, z + 2.29], 0.42);
    for (let j = 0; j < 6; j++) {
      box(
        j % 2 ? wood : oak,
        x,
        3 + j * 0.53 + 4.3 * (i / 11) ** 2,
        z + 2.9,
        2.13,
        0.52,
        0.38,
        0,
        0.337,
        -0.031 * i,
      );
    }
  }
  cyl(wood, -34, 11, -1, 0.45, 19);
  box(wood, -34, 17, -1, 12, 0.49, 0.45, 0, 0.37, -0.14);
  for (let s of [-1, 1]) beam(iron, [-34, 19.9, -1], [-34 + s * 7, 6, -1 - 2 * s], 0.082);
  // Earth and grass on the seaward edge of the city. The jetty is off to one side.
  const mint = 0x89c398,
    shadow = 0x538f73,
    pink = 0xc6867d,
    trim = 0x713f54,
    slate = 0x545185;
  box(0x96816a, 0, 0.07, 32, 98, 3.12, 116);
  const earth = new T.MeshLambertMaterial({ color: 0xffffff });
  earth.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 terrain;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n terrain=position;');
    s.fragmentShader =
      'varying vec3 terrain;\n' +
      noise +
      '\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    vec2 p=terrain.xy;
    float footprint=length(fwidth(p));
    float broad=fb(.145*p+fb(p*.22)*1.24);
    float dust=mix(fb(p*1.18),.5,smoothstep(.07,.48,footprint));
    float fine=mix(n(p*10.),.5,smoothstep(.018,.087,footprint));
    float turf=smoothstep(.52,.718,broad+.19*dust+.06*fine-.24*exp(-.01*p.x*p.x));
    vec3 dirt=mix(vec3(.29,.156,.113),vec3(.58,.393,.24),clamp(.11+1.09*dust+.29*fine,0.,1.));
    vec3 grass=mix(vec3(.19,.21,.075),vec3(.263,.331,.108),dust+.31*fine);
    diffuseColor.rgb=mix(dirt,grass,turf)*(.57+.5*broad+.23*fine+.09*mix(n(p*4.),.5,smoothstep(.035,.14,footprint)));
    vec2 spot=vec2(p.x,32.-p.y);
    vec2 bench=(spot-vec2(2.59,10.49))*vec2(1.68,.8);
    vec2 keg=spot-vec2(2.58,12.06);
    vec2 caseP=spot-vec2(2.73,8.86);
    vec2 feet=spot-vec2(1.37,10.70);
    float shade=.56*exp(-dot(bench,bench))+.63*exp(-8.*dot(keg,keg))+.61*exp(-6.*dot(caseP,caseP));
    shade+=.57*exp(-5.*dot(feet,feet));
    diffuseColor.rgb*=1.-clamp(shade,0.,.78);
   `,
      );
  };
  const ground = new T.Mesh(new T.PlaneGeometry(98, 116), earth);
  ground.rotation.x = -PI / 2;
  ground.position.set(0, 1.72, 32);
  ground.receiveShadow = true;
  root.add(ground);
  for (let i = 0; i < 76; i++) {
    const x = 46 * sin(i * 379.72),
      z = 6 + 68 * (0.5 + 0.5 * cos(i * 347.123)),
      w = 0.047 + 0.09 * (1 + sin(i * 451.46));
    if (Math.abs(x) < 29) continue;
    instance(rock, i % 2 ? 0xcba67a : 0xb0946b, x, 1.698, z, w, 0.32 * w, 0.54 * w, 0, i * 3.1);
  }
  for (let s of [-1, 1])
    for (let i = 0; i < 49; i++) {
      if (i > 29 && i < 34 && s > 0) continue;
      instance(
        rock,
        i % 2 ? 0xa08668 : 0x827165,
        48 * s,
        0.24,
        -22 + 2.29 * i,
        2.42,
        2.16 + 0.66 * sin(i * 17),
        3.14,
        i * 0.51,
        i * 1.34,
        0.5,
      );
    }
  for (let j = 0; j < 11; j++) {
    const x = j * 9.32 - 46.6,
      z = 82 + 2.2 * sin(j * 255),
      w = 9.25,
      h = 12 + ((j * 11) % 6);
    const wall = [0xf6ddc6, 0xf4efdf, 0xd9c7bd, 0xffebc2][j % 4];
    box(wall, x, 1.7 + h / 2, z, w, h, 9);
    for (let s of [-1, 1])
      box(j % 3 ? 0xb04438 : 0xd78249, x + s * 2.4, h + 3.1, z, 5.67, 0.34, 9.77, 0, 0, -s * 0.55);
    for (let k = 0; k < 13; k++) box(wall, x, h + 1.74 + 0.099 * k, z, w - 0.702 * k, 0.21, 9);
    for (let k = 0; k < h - 2; k += 3.14) {
      box(cream, x, k + 1.82, z - 4.57, w + 0.06, 0.24, 0.34);
      for (let u = -1; u <= 1; u++) {
        box(0x4d5269, x + u * 2.8, k + 3.42, z - 4.56, 1.35, 2.14, 0.24);
        box(cream, x + u * 2.8, k + 3.42, z - 4.74, 0.085, 2.16, 0.09);
        box(cream, x + u * 2.8, k + 3.73, z - 4.74, 1.4, 0.084, 0.09);
        box(pink, x + u * 2.8, k + 2.29, z - 4.79, 1.79, 0.18, 0.49);
      }
    }
  }
  const pier = new T.Group();
  root.add(pier);
  pier.position.set(33, 0, 52);
  pier.rotation.y = PI / 2;
  group = pier;
  for (let s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const x = s * 2.64,
        z = 16.73 + j * 1.54;
      cyl(wood, x, 0.48, z, 0.183, 3.42);
      for (let k = 0; k < 6; k++) cyl(k % 2 ? red : cream, x, 1.19 + 0.19 * k, z, 0.188, 0.18);
      ball(gold, x, 2.32, z, 0.229);
    }
  for (let j = 0; j < 10; j++) {
    box(j % 2 ? oak : wood, 0, 1.61 - 0.135 * j, 16.15 + j * 0.297, 5.28, 0.21, 0.308);
    box(cream, 0, 1.68 - 0.135 * j, 16.302 + j * 0.297, 5.29, 0.065, 0.043);
  }
  box(oak, 0, 0.37, 19.48, 5.52, 0.24, 1.07);
  group = root;
  const cone = (r1, r2, h, n = 48) => new T.CylinderGeometry(r1, r2, h, n);
  function arch(x, y, z, r, c, t) {
    for (let j = 0; j < 22; j++) {
      const a = (PI * j) / 22,
        b = (PI * (j + 1)) / 22;
      beam(c, [x + r * cos(a), y + r * sin(a), z], [x + r * cos(b), y + r * sin(b), z], t);
    }
  }
  // The two gabled wings bracket a cylindrical central hall.
  for (let s of [-1, 1]) {
    const X = s * 10.68;
    box(mint, X, 6.75, -7.93, 8.77, 10.1, 21.55);
    for (let k = 0; k < 19; k++)
      box(k % 3 ? mint : 0x97c894, X, 1.97 + k * 0.528, 2.91, 8.76, 0.504, 0.27);
    for (let k = 0; k < 18; k++) box(mint, X, 11.79 + k * 0.256, 2.9, 8.71 - k * 0.479, 0.29, 0.31);
    for (let d of [-1, 1]) {
      box(slate, X + d * 2.31, 14.01, -7.68, 6.81, 0.45, 22.47, 0, 0, -d * 0.775);
      beam(trim, [X, 16.52, 3.78], [X + d * 4.8, 11.78, 3.78], 0.53);
      beam(pink, [X, 16.62, 4.02], [X + d * 4.8, 11.88, 4.02], 0.33);
    }
    ball(trim, X, 16.58, 3.84, 0.59);
    ball(cream, X, 16.58, 4.19, 0.37);
    box(pink, X, 6.23, 3.31, 8.87, 0.63, 0.66);
    for (let k = 0; k < 2; k++) {
      const y = 1.71 + k * 5.03;
      box(k ? 0xbdd9eb : shadow, X, y + 1.48, 3.14, 3.13, 3.1, 0.21);
      cyl(k ? 0xbdd9eb : shadow, X, y + 3, 3.14, 1.56, 0.2, PI / 2);
      for (let d of [-1, 1]) box(pink, X + d * 1.87, y + 1.49, 3.24, 0.59, 3.25, 0.46);
      arch(X, y + 3, 3.24, 1.87, pink, 0.58);
      for (let j = -1; j <= 1; j++) box(trim, X + 0.82 * j, y + 1.94, 3.38, 0.13, 4.08, 0.14);
      for (let j = 1; j < 4; j++) box(trim, X, y + j, 3.38, 3.24, 0.14, 0.17);
    }
  }

  cyl(mint, 0, 14.88, -6.64, 11.08, 9.1);
  for (let j = 0; j < 76; j++) {
    let a = (2 * PI * j) / 76;
    box(j % 2 ? 0x79ad7c : mint, 11.06 * sin(a), 15.02, -6.64 + 11.06 * cos(a), 0.89, 8.72, 0.23, 0, a);
  }
  for (let y of [11.79, 18.9, 19.37]) cyl(y === 18.9 ? trim : pink, 0, y, -6.64, 11.34, 0.43);
  instance(cone(6.8, 11.94, 4.16), slate, 0, 21.43, -6.64, 1, 1, 1);
  cyl(0x816581, 0, 23.49, -6.64, 6.97, 0.43);
  instance(cone(0.3, 7, 3.72), 0x725e87, 0, 25.43, -6.64, 1, 1, 1);
  for (let s of [-1, 1]) {
    const x = s * 3.42;
    cyl(0xfff3dc, x, 17.49, 4.47, 1.38, 0.61, PI / 2);
    wheel(gold, x, 17.49, 4.73, 1.57);
    box(trim, x, 17.49, 5.01, 0.145, 2.72, 0.11);
    box(trim, x, 17.49, 5.01, 2.72, 0.145, 0.11);
    box(mint, s * 5.48, 6.55, 3.56, 3.81, 9.67, 1.13);
    box(0xb88b98, s * 4.3, 6.12, 5.12, 1.65, 8.86, 1.21);
    box(pink, s * 5.88, 6.93, 5.32, 0.53, 10.46, 1.37);
    beam(trim, [0, 16.51, 5.55], [s * 6.23, 12, 5.55], 0.57);
    for (let i = 0; i < 10; i++)
      box(i % 2 ? pink : 0xb46f60, s * (0.33 + 0.58 * i), 12.27, 5.34, 0.59, 7.78 - 0.69 * i, 0.41);
    for (let j = 0; j < 4; j++) {
      let x = s * (4.93 + 1.57 * j);
      box(trim, x, 2.83, 6.11, 0.39, 2.21, 0.47);
      box(0x9e5678, x, 4.04, 6.11, 1.73, 0.33, 0.47);
      if (j < 3) beam(0xa96481, [x, 3.82, 6.12], [x + s * 1.57, 1.8, 6.12], 0.25);
    }
  }
  box(0xa77883, 0, 9.57, 4.53, 8.31, 3.5, 1.79);
  // The paired doors open for the playable hall. Their hinges also serve the exterior take.
  const doors = [];
  for (let s of [-1, 1]) {
    const hinge = new T.Group();
    hinge.position.set(s * 3.68, 1.72, 5.14);
    root.add(hinge);
    doors.push({ hinge, s });
    group = hinge;
    for (let k = 0; k < 9; k++) {
      const x = 0.208 + k * 0.41,
        h = 5.24 + Math.sqrt(Math.max(0, 3.26 - (x - 1.85) ** 2));
      box(k % 2 ? 0x5b976c : 0x659f69, -x * s, h * 0.5, 0, 0.394, h, 0.28);
    }
    for (let y of [1.31, 4.25]) {
      box(trim, -1.7 * s, y, 0.2, 3.43, 0.36, 0.22);
      for (let x of [0.32, 2.95]) ball(gold, -s * x, y, 0.33, 0.076);
    }
    box(trim, -1.845 * s, 6.01, 0.16, 3.7, 2.04, 0.23);
    for (let j = 0; j < 7; j++) box(mint, -s * (0.3 + 0.51 * j), 5.34, 0.29, 0.47, 1.12, 0.1);
    ball(gold, -s * 3.34, 2.17, 0.27, 0.145);
    group = root;
  }
  const star = new T.Shape();
  for (let j = 0; j < 10; j++) {
    const r = j % 2 ? 0.68 : 1.36;
    star[j ? 'lineTo' : 'moveTo'](r * sin((j * PI) / 5), r * cos((j * PI) / 5));
  }
  const emblem = new T.ExtrudeGeometry(star, { depth: 0.27, bevelSize: 0.04, bevelThickness: 0.036 });
  cyl(trim, 0, 9.67, 5.93, 1.91, 0.59, PI / 2);
  cyl(gold, 0, 9.67, 6.28, 1.61, 0.31, PI / 2);
  instance(emblem, 0x644145, 0, 9.67, 6.47, 1, 1, 1);
  const font = new Font(loaderFont);
  const word = 'FRANKY HOUSE',
    letters = [];
  let width = 0;
  for (const c of word) {
    const g =
      c === ' '
        ? emblem
        : new TextGeometry(c, { font, size: 1.52, depth: 0.33, curveSegments: 4, bevelEnabled: false });
    g.computeBoundingBox();
    let w = c === ' ' ? 1.34 : g.boundingBox.max.x;
    letters.push({ c, g, center: width + w * 0.5, w });
    width += w + 0.094;
  }
  for (let { c, g, center, w } of letters) {
    const x = center - width / 2,
      y = 13.16 - 0.038 * x * x,
      a = -0.071 * x;
    box(0x482432, x, y, 6.08, w + 0.42, 2.21, 1.36, 0, 0, a);
    if (c === ' ') instance(g, 0xffdf63, x, y, 6.87, 0.58, 0.61, 1);
    else
      instance(
        g,
        0xffdd6c,
        x - 0.5 * w * cos(a) + 0.74 * sin(a),
        y - 0.76 * cos(a) - 0.5 * w * sin(a),
        6.76,
        1,
        1,
        1,
        0,
        0,
        a,
      );
  }
  // Ballroom balcony and checkerboard floor.
  for (let u = -6; u < 6; u++)
    for (let v = 0; v < 11; v++)
      box((u + v) % 2 ? 0x84bdc4 : 0x3f5994, u * 2 + 0.99, 1.743, 2.87 - 2 * v, 2, 0.04, 2);
  box(0x85acbf, 0, 7, -17.86, 24, 11, 0.47);
  for (let i = -11; i <= 11; i++) {
    box(0x597699, i, 7.6, -17.37, 0.117, 8.7, 0.27);
    if (Math.abs(i) > 5) box(0x849fc0, i, 7, 1.48, 1, 10.3, 0.31);
  }
  for (let s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const z = 1.04 - j * 2.12;
      box(0x9bc4cb, s * 5.69, 5.16, z, 0.14, 4.96, 1.84);
      box(0x558ead, s * 5.58, 5.39, z, 0.1, 4.37, 1.49);
      box(0xa9c9c4, s * 5.51, 5.42, z, 0.09, 4.51, 0.078);
      for (let y of [3.72, 5.66, 7.14]) box(0xb1cfca, s * 5.47, y, z, 0.1, 0.073, 1.46);
    }
    box(0x6f95ab, s * 5.97, 6.3, -7.52, 0.29, 10.3, 19.75);
    for (let j = 0; j < 13; j++) {
      box(cream, s * 5.61, 9.47, 1.35 - j * 1.62, 0.137, 1.24, 0.146);
      instance(orb, 0xb24063, s * 5.61, 8.62, 1.35 - j * 1.62, 0.71, 0.95, 1.82);
    }
    for (let k = 0; k < 8; k++) {
      box(0x507996, s * 5.77, 5.09, 1.03 - 1.99 * k, 0.37, 6.78, 0.18);
      for (let h of [2.1, 2.26, 7.96]) box(0xa4c0d1, s * 5.7, h, 1.03 - 1.99 * k, 0.29, 0.13, 1.96);
    }
    for (let j = 0; j < 10; j++)
      cyl(
        j % 2 ? 0xce425a : 0x9e2755,
        s * (3.9 + j * 0.35),
        5.67,
        -12.72 + 0.19 * cos(3 * j),
        0.36,
        8.24,
      );
    for (let y of [8.94, 10.12]) box(cream, s * 5.61, y, -7.45, 0.39, 0.24, 19.4);
  }
  for (let j = 1; j <= 3; j++) {
    instance(
      cone(3.3 + j * 0.28, 3.49 + j * 0.28, 0.42),
      j % 2 ? 0xc04842 : gold,
      0,
      9.87 - j * 0.386,
      -9.06,
      1,
      1,
      1,
    );
  }
  for (let i = -10; i <= 10; i++) {
    let x = 3.52 * sin(i * 0.29),
      z = -9.06 + 3.52 * cos(i * 0.29);
    cyl(gold, x, 8.11, z, 0.036, 1.02);
    ball(0xffdf80, x, 7.59, z, 0.114);
  }
  box(0x304f85, 0, 10.21, -7.54, 12, 0.39, 20.01);
  for (let j = 0; j < 5; j++)
    box(j % 2 ? 0x507097 : 0x7096c4, 0, 1.85 + j * 0.164, -10.51 - j * 0.48, 8 - j * 0.23, 0.31, 0.49);
  for (let i = -6; i <= 6; i++) {
    instance(
      orb,
      i % 2 ? 0xd7435d : 0xb12b48,
      i * 0.826,
      9.02 - 0.33 * cos(i * 0.41),
      -12.68,
      0.83,
      1.14,
      0.68,
    );
    cyl(gold, i * 0.814, 8.1 - 0.33 * cos(i * 0.41), -11.89, 0.047, 0.37);
    ball(gold, i * 0.814, 7.88 - 0.33 * cos(i * 0.41), -11.89, 0.091);
  }
  box(0xcc4163, 0, 8.83, -12.85, 10, 1.3, 1.4);
  box(0x4e839b, 0, 9.42, -12.4, 13, 1.07, 1.59);
  instance(emblem, 0xffd86e, 0, 9.46, -11.39, 0.68, 0.68, 1);

  // Half-dismantled hull on stocks, including the keel and paired frames.
  for (let j = 0; j < 10; j++) {
    const z = -13 + j * 1.61,
      k = 0.47 + 0.59 * sin((j * PI) / 9);
    box(wood, -9, 2.31, z, 5, 0.45, 0.46);
    for (let s of [-1, 1]) {
      const x = -9 + s * 1.98 * k;
      beam(oak, [-9, 2.61, z], [x, 3.68, z], 0.246);
      beam(oak, [x, 3.68, z], [-9 + s * 2.55 * k, 5.52 + 0.12 * Math.abs(4 - j), z], 0.26);
      if (j < 9) {
        let next = 0.47 + 0.59 * sin(((j + 1) * PI) / 9);
        for (let y = 0; y < 4; y++)
          beam(
            y % 2 ? rust : wood,
            [-9 + s * k * (1 + y * 0.236), 3.18 + y * 0.158, z],
            [-9 + s * next * (1 + y * 0.236), 3.18 + y * 0.158, z + 1.61],
            0.203,
          );
      }
    }
  }
  box(wood, -9, 2.58, -5.74, 0.45, 0.78, 16.9);
  function keg(x, y, z) {
    cyl(wood, x, y, z, 0.617, 1.46);
    cyl(oak, x, y, z, 0.659, 1.13);
    for (let dy of [-0.58, 0, 0.58]) cyl(iron, x, y + dy, z, 0.678, 0.09);
  }
  for (let j = 0; j < 7; j++) {
    keg(9.73, 2.46, 1.5 - 2 * j);
    keg(-17 + j * 0.94, 2.46, -3.1);
    if (j % 2) keg(9.73, 3.93, 1.5 - 2 * j);
  }
  // Operator lever on the right of the central axis.
  box(iron, 3.6, 2.28, -3, 1.33, 1.16, 0.93);
  box(gold, 3.6, 2.92, -3, 1.46, 0.174, 1.15);
  beam(iron, [3.6, 2.99, -3], [3.6, 3.58, -2.74], 0.09);
  ball(red, 3.6, 3.62, -2.74, 0.193);
  sign('T   /   LIFT', 3.6, 2.49, -2.51, 1.23, 0.54);
  // Tall quayside derrick with a travelling timber sling.
  hoist.position.set(-23, 0, -6);
  group = hoist;
  for (let j = 0; j < 6; j++) {
    const y = 2 + j * 2.45;
    for (let s of [-1, 1]) {
      box(gold, s * 1.21, y + 1.23, 0, 0.26, 2.54, 0.31);
      beam(rust, [1.21 * s, y, 0], [-1.21 * s, y + 2.45, 0], 0.154);
    }
    box(iron, 0, y, 0, 2.91, 0.188, 0.65);
  }
  group = hoist;
  for (const y of [13.81, 15.4]) box(gold, -2.88, y, 0, 14.4, 0.27, 0.66);
  for (let j = 0; j < 10; j++)
    beam(
      rust,
      [-10 + j * 1.4, 13.8 + (j % 2) * 1.6, 0],
      [-8.6 + j * 1.4, 15.4 - (j % 2) * 1.6, 0],
      0.188,
    );
  box(blue, 2.6, 13.43, 0, 3.72, 3.81, 2.6);
  box(glass, 2.6, 14.14, 1.34, 3.2, 1.68, 0.22);
  wheel(iron, -9.46, 14.54, 0.34, 0.68);
  group = load;
  for (let j = 0; j < 4; j++) box(j % 2 ? wood : oak, 0, 0.24 * j, 0, 4.68, 0.231, 1.41);
  for (let s of [-1, 1]) {
    box(iron, s * 1.49, 0.35, 0, 0.13, 1.14, 1.46);
    beam(iron, [s * 1.49, 0.87, 0], [0, 2.66, 0], 0.118);
  }
  wheel(gold, 0, 2.85, 0, 0.32);
  const rope = new T.Mesh(cube, new T.MeshLambertMaterial({ color: iron }));
  hoist.add(rope);
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide });
  // Local coordinates stay locked to the building and its moving doors.
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 room;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
    room=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-vec3(${yardX}.,0.,${yardZ}.);`,
      );
    s.fragmentShader =
      'varying vec3 room;\n' +
      noise +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
    vec2 st=vec2(room.x+room.z,room.y);
    float worn=fb(st*.81)+.19*n(st*21.);
    float hall=(1.-smoothstep(5.6,6.2,abs(room.x)))*(1.-smoothstep(2.2,3.1,room.z))*smoothstep(-18.5,-17.6,room.z)*(1.-smoothstep(10.,10.4,room.y));
    diffuseColor.rgb*=.74+.39*worn;
    diffuseColor.rgb*=mix(vec3(.66,.58,.51),vec3(1.),smoothstep(1.65,2.97,room.y+.26*worn)+hall*.42);
  `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    vec2 floorUV=room.xz+vec2(0.,9.);
    float pool=exp(-.046*dot(floorUV,floorUV));
    float reflected=exp(-.3*room.x*room.x)*exp(-.015*floorUV.y*floorUV.y);
    float bulb=smoothstep(.54,.81,diffuseColor.r)*smoothstep(7.39,7.52,room.y);
    vec3 amber=vec3(1.,.55,.196);
    vec3 goldLight=amber*(bulb*1.18+.168*pool*(.8+.4*worn)+.13*reflected);
    float stage=smoothstep(8.,13.,-room.z);
    outgoingLight=mix(outgoingLight,outgoingLight*(.85+pool*1.4+stage*.68)+goldLight,hall);
    outgoingLight+=vec3(.15,.056,.008)*smoothstep(.57,.82,diffuseColor.r)*smoothstep(6.,8.,room.y);
    #include <opaque_fragment>`,
        );
  };
  for (let [parent, list] of batches)
    for (let [g, arr] of list) {
      const m = new T.InstancedMesh(g, material, arr.length);
      arr.forEach(([mat, col], i) => {
        m.setMatrixAt(i, mat);
        m.setColorAt(i, col);
      });
      m.castShadow = parent === root;
      m.receiveShadow = true;
      parent.add(m);
    }
  let start = -100;
  function lift(t) {
    if (t - start < 8) return false;
    start = t;
    return true;
  }
  function update(t) {
    const u = Math.max(0, Math.min(1, (t - start) / 8));
    const h = 3.04 + 6.55 * sin(PI * u) ** 2;
    hoist.rotation.y = 0.23 + 0.83 * sin(PI * u) ** 4;
    load.position.set(-9.46, h, 0);
    load.rotation.z = 0.032 * sin(t * 1.9);
    rope.position.set(-9.46, (14.55 + h + 3.1) * 0.5, 0);
    rope.scale.set(0.082, 14.55 - h - 3.1, 0.082);
  }
  return {
    root,
    lift,
    update,
    load,
    doors,
    open(value) {
      for (const { hinge, s } of doors) hinge.rotation.y = -s * 1.55 * value;
    },
  };
}
