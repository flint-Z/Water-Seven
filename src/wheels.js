import * as T from 'three';
// Tag the axle and rim components already present in Digital Goblin's engine.
// Group coincident vertices so UV seams don't split a spoke off its wheel.
export function wheelRig(geo) {
  const p = geo.attributes.position,
    ids = geo.index.array;
  const parent = Array.from({ length: p.count }, (_, i) => i),
    seen = new Map();
  function root(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  function join(i, j) {
    parent[root(i)] = root(j);
  }
  const pt = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const hash = pt.fromBufferAttribute(p, i).multiplyScalar(100).round().toArray().join(',');
    if (seen.has(hash)) join(i, seen.get(hash));
    else seen.set(hash, i);
  }
  for (let k = 0; k < ids.length; k += 3) {
    join(ids[k], ids[k + 1]);
    join(ids[k], ids[k + 2]);
  }
  const bounds = new Map(),
    pivots = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const id = root(i);
    if (!bounds.has(id)) bounds.set(id, new T.Box3());
    bounds.get(id).expandByPoint(pt.fromBufferAttribute(p, i));
  }
  const wheels = new Map();
  let stack;
  for (const [id, box] of bounds) {
    const size = box.getSize(new T.Vector3()),
      mid = box.getCenter(new T.Vector3());
    if (Math.abs(mid.z - 123.7) < 1 && mid.y > 185 && size.y > 38) stack = id;
    const z = [-86, 12.6, 114, 185.8].find((z) => Math.abs(mid.z - z) < 1.6);
    const small = z > 170,
      y = small ? 26.36 : 46.19;
    if (
      z === undefined ||
      Math.abs(mid.y - y) > 1.4 ||
      Math.abs(mid.x) > 42 ||
      size.z > 99 ||
      size.y > 99
    )
      continue;
    wheels.set(id, [
      (y + 1.117) * 0.02175,
      ((z - 19.091) * 10.18) / 446.744,
      (small ? 23.95 : 47.35) * 0.02175,
    ]);
  }
  if (wheels.size < 24) throw Error('Missing locomotive wheels');
  for (let i = 0; i < p.count; i++) {
    const q = wheels.get(root(i));
    if (q) pivots.set(q, 3 * i);
  }
  geo.setAttribute('axle', new T.BufferAttribute(pivots, 3));
  if (stack === undefined) throw Error('Missing chimney');
  // Keep the flared cap. Seat the base inside the boiler before extending the stack.
  for (let i = 0; i < p.count; i++)
    if (root(i) === stack) {
      const u = (p.getY(i) - 172.9) / 39.5,
        scale = u < 0.68 ? 0.64 : 1.04;
      p.setXYZ(i, p.getX(i) * scale, 160 + u * 125, 123.7 + (p.getZ(i) - 123.7) * scale);
    }
}
export function spin(sh, time, velocity) {
  sh.uniforms.railTime = time;
  sh.vertexShader =
    'uniform float railTime; attribute vec3 axle;\n' +
    sh.vertexShader
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
  float a=railTime*${velocity.toFixed(7)}/max(.01,axle.z);
  mat2 turn=mat2(cos(a),-sin(a),sin(a),cos(a));
  if(axle.z>0.)objectNormal.yz=turn*objectNormal.yz;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  if(axle.z>0.)transformed.yz=axle.xy+turn*(transformed.yz-axle.xy);`,
      );
}
