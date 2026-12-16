import { facade, loaded } from './finishes.js';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const { PI, abs, sin, cos } = Math,
  mid = -104.025;
const V = (...v) => new T.Vector3(...v);
export async function loadMarket(scene) {
  const wind = { value: 0 };
  const files = new Map(),
    loader = new GLTFLoader(),
    prototypes = new Map(),
    row = new T.Group(),
    skyline = new T.Group();
  scene.userData.markets = [row, skyline];
  row.name = 'Mercato del Limone';
  skyline.name = 'Palazzi';
  scene.add(row, skyline);
  await loaded;
  const entries = Object.entries(SHOP_ASSETS);
  for (const [id, encoded] of entries) {
    let g = (await loader.loadAsync('data:model/gltf-binary;base64,' + encoded)).scene;
    g.updateMatrixWorld(true);
    files.set(+id, g);
  }
  function model(key) {
    if (prototypes.has(key)) return prototypes.get(key);
    const groups = new Map(),
      thing = new T.Group();
    const venice = typeof key === 'string',
      source = files.get(venice ? 116 : key);
    source.traverse((o) => {
      if (!o.isMesh) return;
      const name = o.name;
      if (venice && !name.startsWith(key)) return;
      if (key === 42 && /^GROUND/i.test(name)) return;
      const b = new T.Box3().setFromObject(o, true),
        d = b.getSize(V());
      if (key === 2 && (d.x > 19 || d.z > 19)) return;
      if (key === 26 && d.x > 2.6) return;
      if (key === 164 && name.startsWith('Line')) return;
      const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      for (const a in geo.attributes)
        if (!['position', 'normal', 'uv', 'color'].includes(a)) geo.deleteAttribute(a);
      const k = o.material.uuid + Object.keys(geo.attributes).join('/') + !!geo.index;
      if (!groups.has(k)) groups.set(k, { a: [], mat: o.material });
      groups.get(k).a.push(geo);
    });
    for (const { a, mat } of groups.values()) {
      const geo = a.length === 1 ? a[0] : mergeGeometries(a);
      const m = mat.clone();
      m.side = T.DoubleSide;
      m.roughness = 0.87;
      m.metalness = 0.015;
      if (m.map) {
        m.map.anisotropy = 4;
        m.emissiveMap = m.map;
        m.emissive.setRGB(0.062, 0.05, 0.036);
      }
      if (m.transparent) m.depthWrite = false;
      if (key === 164 || key === 2 || key === 26) m.color.multiplyScalar(1.44);
      const botanical = venice && /leaves|flowers|ivy/i.test(mat.name);
      if (botanical) {
        if (m.map) {
          m.alphaTest = 0.38;
          m.depthWrite = true;
          m.transparent = false;
        }
        m.color.multiplyScalar(1.66);
        m.emissive.setRGB(0.12, 0.21, 0.057);
        m.onBeforeCompile = (sh) => {
          sh.uniforms.breeze = wind;
          sh.vertexShader =
            'uniform float breeze;\n' +
            sh.vertexShader.replace(
              '#include <project_vertex>',
              `
       vec4 pWind=modelMatrix*vec4(transformed,1.);
       float gust=.024*sin(breeze*1.27+.93*pWind.x+.73*pWind.z);
       gust+=.013*cos(breeze*2.31+pWind.z*3.2+pWind.y*3.4);
       pWind.xz+=vec2(.6,1.)*gust*smoothstep(2.3,5.2,pWind.y);
       vec4 mvPosition=viewMatrix*pWind;
       gl_Position=projectionMatrix*mvPosition;`,
            );
        };
      } else facade(m, key);
      const mesh = new T.Mesh(geo, m);
      mesh.receiveShadow = true;
      mesh.castShadow = !m.transparent;
      thing.add(mesh);
    }
    const b = new T.Box3().setFromObject(thing, true),
      size = b.getSize(V()),
      p = b.getCenter(V());
    if (!size.x) throw new Error('empty ' + key);
    thing.position.set(-p.x, -b.min.y, -p.z);
    const norm = new T.Group();
    norm.add(thing);
    norm.userData.size = size.toArray();
    norm.name = String(key);
    prototypes.set(key, norm);
    return norm;
  }
  function put(group, id, x, y, z, a, width, height = 0, depth = 0) {
    let o = model(id).clone(),
      [w, h, d] = o.userData.size;
    o.scale.set(width / w, height ? height / h : width / w, depth ? depth / d : width / w);
    o.position.set(x, y, z);
    o.rotation.y = a;
    group.add(o);
    return o;
  }
  // Two different rows of real shop models, each aligned to its own pavement.
  function stall(id, side, z, w, h, d, offset = 0, facing = 0, y = 1.976) {
    return put(
      row,
      id,
      mid + side * (3.46 + d * 0.5 + offset),
      y,
      z,
      ((-side + facing) * PI) / 2,
      w,
      h,
      d,
    );
  }
  // Face the interior of the arch with the upper storeys of the existing
  // Venetian palazzo. Cut at the string course so the public passage stays open.
  const gate = put(row, 1, mid, 0.91, -33.44, 0, 8.94, 12.63, 6.18);
  gate.updateWorldMatrix(true, true);
  gate.traverse((m) => {
    if (!m.isMesh) return;
    const g = m.geometry.clone(),
      idx = g.index,
      attr = g.attributes.position,
      world = m.matrixWorld;
    const count = idx ? idx.count : attr.count,
      ids = [],
      v = V(),
      height = [];
    for (let i = 0; i < attr.count; i++)
      height.push(v.fromBufferAttribute(attr, i).applyMatrix4(world).y);
    // Trim individual triangles in the model's own coordinates. Leave capitals visible.
    for (let j = 0; j < count; j += 3) {
      const a = idx ? idx.getX(j) : j,
        b = idx ? idx.getX(j + 1) : j + 1,
        c = idx ? idx.getX(j + 2) : j + 2;
      if (Math.max(height[a], height[b], height[c]) > 5.84) ids.push(a, b, c);
    }
    const inv = world.clone().invert();
    for (let i = 0; i < height.length; i++)
      if (height[i] < 5.67) {
        v.fromBufferAttribute(attr, i).applyMatrix4(world);
        v.y = 5.67;
        v.applyMatrix4(inv);
        attr.setXYZ(i, v.x, v.y, v.z);
      }
    g.setIndex(ids);
    g.computeBoundingSphere();
    m.geometry = g;
    m.visible = !!ids.length;
  });
  for (const dx of [-2.89, 0, 2.89])
    put(row, 'Flower_pot016_', mid + dx, 5.91, -30.28, 0, 1.21, 0.65, 0.4);
  put(row, 'Bunched_ivy005_', mid - 3.69, 5.42, -30.44, 0, 1.73, 2.74, 0.44);
  put(row, 'House_1_', mid - 5.49, 1.95, -17.84, 0, 4.79, 10.63, 4.48);
  put(row, 'Flower_pot016_', mid - 5.02, 1.98, -15.35, 0, 1.44, 0.95, 0.48);
  stall(17, -1, -13.2, 6.65, 10.65, 6.95, -0.44, 0, 1.74);
  stall(1, -1, -21.48, 5.15, 11.63, 5);
  stall(8, -1, -26.87, 7.46, 8.95, 6.35, 0.48, 2);
  stall(148, -1, -18.62, 4.06, 2.87, 3.45, -2.88, 0, 1.935);
  stall(134, -1, -25.02, 3.86, 4.06, 3.32, -1.61);
  stall('House_3_', 1, -13.96, 7.84, 11.3, 7.14, 4.42, 2);
  stall(91, 1, -20.05, 4.53, 4.05, 4.48, -0.19, 3);
  stall(35, 1, -14.07, 7.03, 6.55, 4.26, -0.46);
  stall('House_3_', 1, -26.37, 7.95, 9.65, 5.2, 0.17, 2);
  stall(43, 1, -30.29, 3.8, 3.25, 1.11, 0.34);
  stall(1, 1, -21.4, 9.1, 13.9, 5.8, 4.37);
  stall('House_1_', 1, -27.76, 7.7, 12.9, 6, 4.52);
  stall(42, -1, -29.1, 6.8, 12.3, 5.8, 5.4);
  for (const [s, z, h] of [
    [-1, -16.06, 3.9],
    [1, -17.9, 4.1],
    [-1, -21.92, 4.61],
    [1, -24.5, 3.96],
    [1, -29.38, 4.6],
  ]) {
    put(row, 'StreetLight043_', mid + s * 2.63, 1.965, z, (-s * PI) / 2, 0.52, h, 0.52);
  }
  for (const [s, z, h] of [
    [-1, -16.39, 4.75],
    [1, -23.64, 5.44],
    [-1, -28.12, 5.1],
  ])
    put(row, 'Tree_004_', mid + s * 2.95, 1.964, z, PI * z, 2.88, h, 2.87);
  // Silhouette variety on quays and the terraces flanking the roof run.
  const group = ['House_1_', 8, 17, 1, 'House_3_', 95, 2, 'House_2_'];
  const land = [
    [-51, -68, 11, 14],
    [-45, -100, 9, 16],
    [-94, -82, 9, 11],
    [-114, -87, 10, 17],
    [48, -87, 9, 15],
    [49, -29, 9, 12],
    [65, -27, 11, 15],
    [-59, -31, 8.8, 13],
    [-42, -9, 8, 14],
    [117, 39, 10, 13],
    [117, -94, 12, 16],
    [-158, -90, 10, 20],
    [-101, 34, 10, 18],
    [66, 48, 8, 14],
    [166, -88, 10, 17],
    [172, -18, 9, 14],
  ];
  for (let i = 0; i < land.length; i++) {
    const [x, z, w, h] = land[i],
      key = group[i % group.length];
    put(skyline, key, x, 1.94 - (key === 95 ? h * 0.28 : 0), z, i * PI * 0.5, w, h, Math.min(w, 8.4));
  }
  for (let d = 1; d <= 5; d++) {
    const y = 2.4 * (30.55 + 8.15 * (d - 1)),
      r = 2.4 * (101.2 - 14.72 * (d - 1));
    for (let i = 0; i < 7; i++) {
      const a = -0.64 + i * 0.207 + 0.077 * (d % 2);
      if (a < -0.12 && a > -0.36) continue;
      const key = group[(2 * i + 3 * d) % 8];
      put(
        skyline,
        key,
        r * sin(a),
        y - 2,
        -430 + r * cos(a),
        a,
        8.8 + ((d + i) % 4),
        13 + ((i * 3 + d) % 7),
        7.4,
      );
    }
  }
  // Give the channel at the foot of the elevated town a recognisable waterfront.
  const quay = [
    [-54, 'House_1_', 12.1, 16],
    [-42, 17, 12.1, 19],
    [-30, 8, 11.8, 17],
    [-18, 17, 11.7, 14],
    [-6, 1, 11.7, 17],
    [6, 'House_2_', 11.6, 15.7],
    [18, 8, 11.8, 18],
    [30, 17, 11.95, 16],
    [42, 1, 12.1, 18],
    [54, 'House_3_', 12.05, 15.3],
    [66, 8, 12.12, 17],
  ];
  for (const [x, id, width, h] of quay) {
    const z = -128.42 - 0.00042 * x * x;
    put(skyline, id, x, 1.34, z, id === 8 ? PI : 0, width + 0.25, h, 7.72);
    // A recessed second row closes the long sightlines between the eaves.
    const rear = group[(Math.round((x + 54) / 12) * 3 + 1) % group.length];
    put(
      skyline,
      rear,
      x + 5.7,
      0.62,
      z - 8.15,
      rear === 8 ? PI : 0,
      12.68,
      17.4 + 3.62 * cos(0.16 * x),
      8.4,
    );
    put(skyline, 'StreetLight043_', x + 4.1, 1.59, z + 4.21, 0.12, 0.68, 5.4, 0.68);
    if (x !== 6) put(skyline, 'Tree_004_', x - 3.5, 1.58, z + 4.14, x, 3.42, 5.9, 3.43);
  }
  put(skyline, 'Tree_004_', 11.12, 1.95, -29.86, 2.8, 4.56, 6.31, 4.24);
  put(skyline, 'StreetLight043_', 15.43, 1.91, -28.68, 0, 0.55, 4.07, 0.55);
  // Existing Venice meshes. The bridge is rotated across the channel, feet sunk into the sand.
  const drowned = new T.Group();
  drowned.name = 'Old waterway';
  for (const [z, x, y, length, angle] of [
    [-68.3, -0.38, -7.29, 10.8, 0.06],
    [-45.4, -0.51, -7.36, 12.2, -0.12],
    [-103.6, 0.12, -7.55, 13.8, 0.14],
  ]) {
    const o = put(drowned, 'Bridge_', x, y, z, PI / 2 + angle, 3.66, 5.99, length);
    o.rotation.x = 0.023 * sin(z);
    o.userData.arch = true;
  }
  const houses = ['House_2_', 'House_1_', 'House_3_', 1, 8, 17];
  for (const s of [-1, 1])
    for (let j = 0; j < 11; j++) {
      const z = -18.3 - j * 9.61 + 1.4 * sin(1.63 * j + s);
      const gap = j === 5 || j === 2 ? 5.35 : 6.84 + 0.9 * sin(j * 2.3 + s);
      const id = houses[(j * 5 + (s === 1 ? 2 : 0)) % houses.length];
      const o = put(
        drowned,
        id,
        s * (gap + 2.76),
        -7.76,
        z,
        ((-s + (id === 8 || id === 'House_3_' ? 2 : 0)) * PI) / 2 + 0.045 * cos(z),
        8.7 + 0.74 * sin(z),
        6.2 + 0.9 * cos(1.8 * j + s),
        5.61,
      );
      o.rotation.z = 0.046 * sin(z);
    }
  const aged = new Map();
  drowned.traverse((o) => {
    if (!o.isMesh) return;
    if (!aged.has(o.material)) {
      const orig = o.material;
      const m = new T.MeshLambertMaterial({
        map: orig.map,
        color: orig.color.clone().lerp(new T.Color(0xc1cfb0), 0.4).multiplyScalar(1.36),
        vertexColors: orig.vertexColors,
        side: T.DoubleSide,
        fog: false,
        alphaTest: orig.transparent ? 0.5 : orig.alphaTest,
      });
      m.onBeforeCompile = (shader) => {
        shader.vertexShader =
          'varying vec3 oldWall;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            `
        oldWall=(modelMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>`,
          );
        shader.fragmentShader =
          'varying vec3 oldWall;\n' +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        vec3 u=oldWall;
        float stripe=sin(dot(u,vec3(1.5,3.41,2.8))+.87*sin(4.5*u.x+2.1*u.y)+.57*cos(u.z*7.));
        float patina=smoothstep(2.6,6.3,-u.y+.34*stripe);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.73,.52),patina);
        diffuseColor.rgb+=vec3(.018,.048,.035)*smoothstep(.22,.8,stripe)*patina;
       `,
          );
      };
      aged.set(orig, m);
    }
    o.material = aged.get(o.material);
    o.receiveShadow = true;
    o.castShadow = !!o.parent.parent?.userData.arch;
  });
  // Low shop eaves, window boxes, and trellises are split from the same Venice scene.
  for (const [s, z, a, h] of [
    [1, -11.09, 0.26, 0.89],
    [1, -12.45, 0.01, 0.61],
    [1, -13.81, 0.04, 0.74],
    [1, -14.74, -0.09, 0.59],
    [-1, -15.35, -0.05, 0.81],
    [-1, -21.19, 0.12, 0.67],
    [1, -24.15, -0.04, 0.96],
  ]) {
    put(row, 'Flower_pot016_', mid + s * (2.5 + a), 1.98, z, (-s * PI) / 2, 0.81, h, 0.51);
  }
  for (const [s, z, y, w, h, x] of [
    [1, -11.84, 5.11, 3.1, 1.36, 2.97],
    [1, -15.26, 5.34, 4.28, 1.17, 2.91],
    [-1, -14.8, 4.38, 2.88, 1.83, 3.12],
    [1, -24.75, 4.31, 3.8, 1.93, 3.48],
    [-1, -23.04, 6.13, 5.7, 1.58, 3.47],
  ]) {
    put(row, 'Bunched_ivy005_', mid + s * x, y, z, (-s * PI) / 2, w, h, 0.35);
  }
  put(row, 'Tree_004_', mid + 2.98, 1.958, -10.31, -1.45, 4.81, 6.53, 4.87);
  put(row, 'Tree_004_', mid - 2.92, 1.96, -25.52, 0.24, 3.76, 6.38, 3.65);
  const pipe = model(164).clone(),
    [x, y, z] = pipe.userData.size;
  pipe.scale.set(1.18 / x, 2.09 / y, 1.18 / z);
  pipe.position.set(0, -1.01, 0);
  pipe.name = 'Chimney';
  return {
    row,
    skyline,
    pipe,
    drowned,
    update(p, shot, t) {
      wind.value = t;
      row.visible = Math.abs(p.x - mid) < 64 && Math.abs(p.z + 20) < 95;
      skyline.visible = !shot || shot.flight || shot.id === 12 || shot.id === 2;
      if (skyline.visible)
        for (const item of skyline.children) {
          const d = item.position.distanceToSquared(p);
          item.visible =
            d <
            (p.y > 45 || shot?.flight
              ? 1600
              : item.name.startsWith('Tree') || item.name.startsWith('Street')
                ? 93
                : 165) **
              2;
        }
    },
  };
}
