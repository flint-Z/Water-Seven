import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Octree } from 'three/examples/jsm/math/Octree.js';
import { aeration } from './aeration.js';
import { Particles } from './reef/Particles.js';
import { scans } from './scanned-reef.js';
const V = (...a) => new T.Vector3(...a),
  floorY = -7.14;
const props = [
  [7062, 2.1, -4.81, -37, 2.3, 0.04, '沉锚'],
  [7064, -1.98, -5.61, -62, 2.18, 0.08, '陶罐'],
  [7078, 5, -5.03, -93, 10.21, -0.82, '沉船遗迹'],
];
export const finds = props.map(([id, x, y, z, len, yaw, title]) => ({ x, y, z, title }));
function flatten(raw) {
  raw.updateMatrixWorld(true);
  const v = V(),
    positions = [],
    colors = [],
    normals = [],
    idx = [];
  raw.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.matrixWorld,
      nm = new T.Matrix3().getNormalMatrix(m),
      g = o.geometry;
    const { position: p, normal: n, color: c } = g.attributes,
      base = positions.length / 3;
    const tint = o.material.color;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      positions.push(v.x, v.y, v.z);
      if (n) v.fromBufferAttribute(n, i).applyNormalMatrix(nm);
      else v.set(0, 1, 0);
      normals.push(v.x, v.y, v.z);
      if (c) colors.push(c.getX(i) * tint.r, c.getY(i) * tint.g, c.getZ(i) * tint.b);
      else colors.push(tint.r, tint.g, tint.b);
    }
    for (let i = 0; i < (g.index?.count ?? p.count); i++)
      idx.push(base + (g.index ? g.index.getX(i) : i));
  });
  const geo = new T.BufferGeometry();
  for (const [name, a] of Object.entries({ position: positions, normal: normals, color: colors }))
    geo.setAttribute(name, new T.Float32BufferAttribute(a, 3));
  geo.setIndex(idx);
  geo.computeBoundingBox();
  const box = geo.boundingBox,
    t = box.getCenter(V()),
    size = box.getSize(V());
  geo.translate(-t.x, -box.min.y, -t.z);
  return { geo, size };
}
export async function oceanLife(w) {
  const root = new T.Group(),
    loader = new GLTFLoader(),
    bed = {};
  w.scene.add(root);
  root.visible = false;
  const library = await Promise.all(
    Object.entries(REEF_ASSETS).map(async ([k, src]) => [
      k,
      await loader.loadAsync('data:model/gltf-binary;base64,' + src),
    ]),
  );
  for (const [k, model] of library) {
    if (k === 'WoodenTorch_Fire') {
      const holder = new T.Group(),
        m = model.scene;
      const b = new T.Box3().setFromObject(m, true),
        center = b.getCenter(V()),
        len = b.max.y - b.min.y;
      const kScale = 1.79 / len;
      m.scale.multiplyScalar(kScale);
      m.position.set(-center.x * kScale, -b.min.y * kScale - 0.326, -center.z * kScale);
      m.traverse((a) => {
        if (!a.isMesh) return;
        a.material.roughness = 0.87;
        if (a.material.name === 'Fire') a.visible = false;
        if (a.material.name === 'Yellow') a.material.color.setHex(0x76432b);
        if (a.material.name === 'LightGrey') {
          a.material.color.setHex(0x36251b);
          a.material.emissive?.setHex(0x000000);
          holder.userData.cuff = a.material;
        }
      });
      holder.add(m);
      holder.name = 'WoodenTorch';
      holder.visible = false;
      w.scene.add(holder);
      w.torch = holder;
    } else bed[k] = flatten(model.scene);
  }
  const bubbles = aeration(root, w.sea.material.uniforms.plunge);
  const haze = new Particles(2490, 23);
  haze.uniforms.uSize.value = 18.2;
  root.add(haze.points);
  const light = new T.HemisphereLight(0x96e1ff, 0x315875, 1.68),
    sun = new T.DirectionalLight(0xfff6d4, 3.71);
  sun.position.set(-9, 20, -8);
  root.add(light, sun);
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, fog: false });
  const stone = new T.Group();
  root.add(stone);
  const spawn = (id, x, z, extent, yaw, dy = 0, parent = root) => {
    const { geo, size } = bed[id],
      model = new T.Mesh(geo, mat),
      scale = extent / Math.max(size.x, size.y, size.z);
    model.scale.setScalar(scale);
    model.rotation.y = yaw;
    model.position.set(x, floorY + dy, z);
    parent.add(model);
    return model;
  };
  // Keep the swim lane clear. The wreck remains beyond the living reef.
  const { geo, size } = bed[7054],
    tiles = new T.InstancedMesh(geo, mat, 121);
  const matrix = new T.Matrix4();
  for (let j = 0; j < 121; j++) {
    matrix.makeScale(7.001 / size.x, 0.92, 7.001 / size.z);
    matrix.setPosition(((j % 11) - 5) * 7, floorY - 0.061, (Math.floor(j / 11) - 5) * 7);
    tiles.setMatrixAt(j, matrix);
  }
  tiles.frustumCulled = false;
  root.add(tiles);
  for (const [id, x, _, z, extent, a] of props) spawn(id, x, z, extent, a, 0, stone);
  const coral = await scans(root, tiles, w);
  for (const [id, x, z, len, a] of [
    [7075, -6.21, -82, 11.26, -1.49],
    [7050, 3, -110, 8, 0.25],
    [7075, 20, -98, 14, 1.54],
    [7050, -19, -98, 8, 1.59],
    [7050, 14, -19, 6, 0.03],
  ])
    spawn(id, x, z, len, a, -0.1, stone);
  // The same indexed source meshes, including the open rock arches, drive exact player contacts.
  const collide = new Octree().fromGraphNode(stone),
    ball = new T.Sphere(V(), 0.27);
  let streetCollider;
  function resolve(p) {
    coral.repel(p);
    ball.center.set(p.x, p.y, p.z);
    for (let k = 0; k < 3; k++) {
      const hit = collide.sphereIntersect(ball) || streetCollider?.sphereIntersect(ball);
      if (!hit || !Number.isFinite(hit.depth)) break;
      ball.center.addScaledVector(hit.normal, Math.min(0.38, hit.depth + 0.001));
    }
    p.x = ball.center.x;
    p.y = Math.max(floorY + 0.48, ball.center.y);
    p.z = ball.center.z;
  }
  // Further out, repeated banks of source rocks and seagrass occupy fixed world cells.
  let seed = 8539;
  function rand() {
    return (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  const patches = [];
  for (let i = 0; i < 25; i++) {
    const q = new T.Group();
    root.add(q);
    patches.push(q);
    spawn(i % 2 ? 7057 : 7058, 0, 0, 3.5, rand() * 6, -0.22, q);
    spawn(7041, -1.2, 1, 2.78, rand() * 6, 0, q);
    spawn('Rock_Moss_3', 1, -0.85, 2.38, rand() * 5, 0, q);
  }
  const oldShadow = sun.shadow,
    aim = new T.Object3D();
  root.add(aim);
  sun.target = aim;
  sun.castShadow = true;
  oldShadow.mapSize.set(2048, 2048);
  Object.assign(oldShadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.1, far: 66 });
  oldShadow.camera.updateProjectionMatrix();
  oldShadow.normalBias = 0.012;
  oldShadow.bias = -0.00021;
  let prev = false,
    lastX = 1e4,
    lastZ = 1e4;
  root.traverse((o) => o.layers.set(1));
  w.sea.layers.enable(1);
  for (const a of [...w.boats.data, ...w.boats.extra.values()])
    a.vessel.traverse((o) => o.layers.enable(1));
  function update(cam, t, under) {
    root.visible = under;
    cam.layers.set(under ? 1 : 0);
    if (prev !== under) {
      w.renderer.shadowMap.needsUpdate = true;
      prev = under;
    }
    if (!under) return;
    const pos = cam.position;
    haze.update(t, cam);
    bubbles(t);
    tiles.position.set(Math.round(pos.x / 7) * 7, 0, Math.round(pos.z / 7) * 7);
    for (let i = 0; i < patches.length; i++) {
      const a = patches[i],
        x = (i % 5) + 5 * Math.round((pos.x / 12 - (i % 5)) / 5),
        z = Math.floor(i / 5) + 5 * Math.round((pos.z / 12 - Math.floor(i / 5)) / 5);
      const X = x * 12 + Math.cos(x * 36 + z * 65) * 4.71,
        Z = z * 12 + Math.sin(x * 87 - z * 28) * 4.26;
      a.visible = Math.abs(X) > 9 || Z < -117 || Z > 0;
      a.position.set(X, 0, Z);
    }
    coral.update(cam, t);
    if (Math.abs(pos.z - lastZ) > 3.7 || Math.abs(pos.x - lastX) > 3.7) {
      lastZ = pos.z;
      lastX = pos.x;
      aim.position.set(pos.x, -5.7, pos.z - 2.5);
      sun.position.copy(aim.position).add(V(-6.2, 20, -8.26));
      w.renderer.shadowMap.needsUpdate = true;
    }
  }
  function attachOldStreet(old) {
    old.traverse((o) => o.layers.set(1));
    root.add(old);
    old.updateMatrixWorld(true);
    streetCollider = new Octree().fromGraphNode(old);
  }
  return { update, resolve, attachOldStreet };
}
