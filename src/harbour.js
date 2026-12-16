import { repair } from './meetings.js';
import { yardX, yardZ } from './plan.js';
import { woven, grain } from './finishes.js';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';
const { sin, cos, PI, abs, hypot, min, max } = Math;

const V = (...a) => new T.Vector3(...a);
function bounds(o) {
  return new T.Box3().setFromObject(o, true);
}
const half = PI / 2;
function printedPanel(root, base, text, x, y, z, w, h, angle, index, clock) {
  const o = base.clone(),
    size = bounds(o),
    d = size.getSize(V()),
    c = size.getCenter(V());
  const pivot = new T.Group();
  root.add(pivot);
  pivot.add(o);
  o.position.copy(c).multiplyScalar(-1);
  pivot.scale.set(0.028 / d.x, h / d.y, w / d.z);
  pivot.rotation.y = angle;
  pivot.position.set(x, y, z);
  // The print is a fabric texture. Keep the downloaded banner's own silhouette, seams and folds.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const g = canvas.getContext('2d'),
    cream = false;
  const dye = cream ? '#eed7a7' : '#852615',
    ink = cream ? '#8f2418' : '#ffe9bc';
  g.fillStyle = dye;
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = ink;
  for (const j of [29, 39, 453, 465]) g.fillRect(0, j, 512, j === 39 || j === 465 ? 4 : 8);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 247px "KaiTi","Microsoft YaHei",sans-serif';
  g.fillText(text, 256, 258);
  g.globalAlpha = 0.078;
  for (let i = 0; i < 512; i += 4) {
    g.fillRect(i, 0, 1, 512);
    g.fillRect(0, i, 512, 1);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  o.traverse((m) => {
    if (!m.isMesh) return;
    m.material = new T.MeshStandardMaterial({ map: tex, side: T.DoubleSide, roughness: 0.96 });
    woven(m.material);
    const geo = (m.geometry = new TessellateModifier(0.019, 10).modify(m.geometry));
    const p = geo.attributes.position,
      uv = geo.attributes.uv;
    for (let j = 0; j < p.count; j++)
      uv.setXY(j, (p.getZ(j) - size.min.z) / d.z, (p.getY(j) - size.min.y) / d.y);
    const before = p.array.slice();
    clock.push((t) => {
      for (let i = 0; i < p.count; i++) {
        const v = 1 - uv.getY(i),
          u = uv.getX(i),
          phase = index * 0.89 + u * 3.1 + v * 1.37;
        const lift = 0.54 + 0.34 * sin(t * 1.31 + 0.2 * index) + 0.13 * sin(t * 2.82);
        const fold =
          sin(20 * u + index * 1.71 + v * 1.4 + 0.63 * lift) +
          0.31 * sin(43 * u - v * 1.42 + index * 0.37);
        p.setX(
          i,
          before[i * 3] +
            (0.011 + 0.043 * v) * fold +
            v * v * lift * (0.143 * sin(t * 2.1 - phase) + 0.04 * sin(t * 3.1 + phase * 1.54) - 0.111),
        );
        p.setZ(i, before[i * 3 + 2] + 0.004 * v * fold);
        p.setY(i, before[3 * i + 1] + 0.022 * v * lift * (1 + sin(t * 3.25 - phase)));
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
    });
  });
}
export async function harbour(scene, renderer) {
  const loader = new GLTFLoader(),
    models = {},
    tick = [];
  await Promise.all(
    Object.entries(PORT_FILES).map(async ([name, file]) => {
      const g = await loader.loadAsync('data:model/gltf-binary;base64,' + file);
      models[name] = g.scene;
    }),
  );
  const root = new T.Group();
  root.name = 'Morning at Dock Seven';
  scene.add(root);
  const still = new T.Group();
  root.add(still);
  function put(name, x, y, z, w, a = 0, h = 0, depth = 0) {
    const item = models['k-' + name].clone(),
      group = new T.Group(),
      box = bounds(item),
      d = box.getSize(V()),
      c = box.getCenter(V());
    item.position.set(-c.x, -box.min.y, -c.z);
    group.add(item);
    still.add(group);
    group.scale.set(w / d.x, h ? h / d.y : w / d.x, depth ? depth / d.z : w / d.x);
    group.position.set(x, y, z);
    group.rotation.y = a;
    group.name = name;
    item.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        if (name === 'lantern-hanging') {
          m.material = m.material.clone();
          m.material.emissive.setRGB(0.23, 0.082, 0.009);
          m.material.emissiveMap = m.material.map;
        }
      }
    });
    if (name === 'table' || name === 'stall-stool' || name === 'stall-bench') grain(group);
    return group;
  }
  const workshop = new T.Group();
  workshop.name = 'Franky House / repair bench';
  scene.add(workshop);
  workshop.position.set(yardX, repair.y, yardZ);
  const deck = (...params) => workshop.add(put(...params));
  deck('table', repair.benchX, 0, repair.benchZ, 1.91, half, 0.87, 0.82);
  deck('crate', 2.73, 0, 8.86, 0.71, 0.23, 0.66, 0.71);
  deck('barrel', 2.58, 0, 12.06, 0.59, 0.22, 0.81, 0.59);
  deck('lantern-hanging', 2.64, 0.87, 9.94, 0.22, 0.35, 0.37, 0.23);
  for (const z of [-10.59, -11.23, -11.87]) put('stall-stool', -105.28, 1.98, z, 0.39, z, 0.53, 0.41);
  put('table', -105.93, 1.982, -11.18, 2.21, half, 0.86, 0.76);
  put('stall-bench', -101.74, 1.986, -25.2, 0.58, 0, 0.55, 1.8);
  put('barrel', -101.3, 1.985, -22.27, 0.61);
  put('crate', -101.33, 1.985, -22.98, 0.78);
  put('crate', -100.94, 1.985, -23.67, 0.64, 0.92);
  // Lanterns under the awning.
  for (const z of [-11.71, -16.37]) put('lantern-hanging', -101.15, 4.52, z, 0.34, 0, 0.54, 0.34);
  for (const [x, h, z, p] of [
    [-105.09, 3.86, -11.56, 1.6],
    [-101.41, 4.42, -11.71, 3.3],
    [-101.42, 4.48, -16.37, 3.5],
  ]) {
    const light = new T.PointLight(0xffbc76, p, 4.25, 1.75);
    light.position.set(x, h, z);
    root.add(light);
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  return (f, s) => {
    workshop.visible = s.mode <= 3;
    root.visible = !!f && s.mode === 3 && Math.abs(f.x + 104) < 44;
    if (!root.visible) return;
    const t = s.time;
    for (const cb of tick) cb(motion.matches ? 0 : t);
  };
}
