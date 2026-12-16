import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
const V = (...a) => new T.Vector3(...a),
  { sin, cos, max, min, abs, PI } = Math;
function normalize(model, spin = 0) {
  const wrap = new T.Group();
  wrap.add(model);
  wrap.rotation.y = spin;
  wrap.updateMatrixWorld(true);
  const parts = [];
  wrap.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone();
    for (const k in g.attributes) {
      const b = g.attributes[k];
      if (k === 'tangent') {
        g.deleteAttribute(k);
        continue;
      }
      if (b.isInterleavedBufferAttribute || !(b.array instanceof Float32Array)) {
        const a = new Float32Array(b.count * b.itemSize);
        for (let j = 0; j < b.count; j++)
          for (let l = 0; l < b.itemSize; l++) a[j * b.itemSize + l] = b.getComponent(j, l);
        g.setAttribute(k, new T.BufferAttribute(a, b.itemSize));
      }
    }
    g.applyMatrix4(o.matrixWorld);
    const m = new T.MeshLambertMaterial({
      map: o.material.map,
      color: o.material.color.clone(),
      side: T.DoubleSide,
      fog: false,
    });
    if (m.map) m.map.anisotropy = 4;
    g.computeBoundingBox();
    parts.push({ g, m });
  });
  const box = new T.Box3();
  for (const p of parts) box.union(p.g.boundingBox);
  const sz = box.getSize(V()),
    sc = 1 / Math.max(sz.x, sz.y, sz.z),
    c = box.getCenter(V());
  for (const { g } of parts) {
    g.translate(-c.x, spin ? -c.y : -box.min.y, -c.z);
    g.scale(sc, sc, sc);
    g.computeBoundingSphere();
  }
  return { parts, sz: sz.multiplyScalar(sc) };
}
// Halcyon LOD meshes, independent colony transforms. Actor collision uses the
// volume at the rock core, leaving open slots between branches for swimming.
export async function scans(root, tiles, w) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const lib = Object.fromEntries(
    await Promise.all(
      Object.entries(SCANS).map(async ([k, b]) => [
        k,
        await loader.loadAsync('data:model/gltf-binary;base64,' + b),
      ]),
    ),
  );
  const tex = await Promise.all(
    SAND.map((x) => new T.TextureLoader().loadAsync('data:image/webp;base64,' + x)),
  );
  for (const [i, m] of tex.entries()) {
    m.wrapS = m.wrapT = T.RepeatWrapping;
    m.colorSpace = i === 1 ? T.NoColorSpace : T.SRGBColorSpace;
    m.anisotropy = 4;
  }
  const sand = new T.MeshStandardMaterial({
    color: 0xede8dc,
    map: tex[0],
    normalMap: tex[1],
    normalScale: new T.Vector2(0.57, 0.57),
    roughness: 0.88,
    fog: false,
    side: T.DoubleSide,
  });
  sand.onBeforeCompile = (s) => {
    s.uniforms.grit = { value: tex[2] };
    s.vertexShader =
      'varying vec2 seaFloor;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        'seaFloor=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xz;\n#include <project_vertex>',
      );
    s.fragmentShader =
      'uniform sampler2D grit;varying vec2 seaFloor;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
    vec2 shore=seaFloor*.366;
    vec3 base=texture2D(map,shore).rgb;
    float k=smoothstep(.4,4.63,abs(seaFloor.x-1.02*sin(.57*seaFloor.y))+.38*cos(3.6*seaFloor.x));
    vec3 pebbles=texture2D(grit,seaFloor*.31).rgb;
    diffuseColor.rgb*=mix(base*1.73*vec3(.89,1.09,1.14),pebbles*.62,.16+.75*k);
   `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
    vec3 micro=texture2D(normalMap,seaFloor*.366).xyz*2.-1.;
    normal=normalize(normal+mat3(viewMatrix)*vec3(micro.x,0.,micro.y)*.6);
   `,
        );
  };
  tiles.material = sand;
  tiles.receiveShadow = true;
  const ids = ['rock', 'porites', 'pocillopora', 'staghorn', 'brain', 'acropora'];
  const kits = ids.map((s) => normalize(lib['coral_' + s].scene));
  const floor = -7.127,
    solids = [],
    colour = [0x9c9388, 0xa67453, 0xe37458, 0xd8b57e, 0xaaca7a, 0xe09866];
  const pools = kits.map(() => []);
  let seed = 7129;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const batch = [],
    dummy = new T.Object3D(),
    tint = new T.Color();
  function place(id, x, y, z, width, stretch = 1, tilt = 0) {
    const h = kits[id].sz.y * width * stretch;
    dummy.position.set(x, y, z);
    dummy.rotation.set(tilt, rand() * 6.28, (rand() - 0.5) * 0.26, 'YXZ');
    dummy.scale.set(width, width * stretch, width);
    dummy.updateMatrix();
    tint.setHex(colour[id]).lerp(new T.Color(1, 1, 1), id === 0 ? 0.69 : 0.19);
    if (id === 3 && rand() < 0.49) tint.setRGB(0.794, 0.45, 0.65);
    if (id === 2 && rand() < 0.47) tint.setRGB(2.25, 0.51, 0.24);
    tint.multiplyScalar((0.9 + rand() * 0.44) * (id === 0 ? 0.91 : 1.48));
    pools[id].push({ x, z, width, m: dummy.matrix.clone(), color: tint.clone() });
    if (width > 1.18) solids.push([x, y + h * 0.46, z, width * 0.365, max(0.21, h * 0.475)]);
    return h;
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j < 40; j++) {
      const z = -8 - j * 3.35 + rand() * 1.57,
        channel = 1.45 + 0.86 * sin(z * 0.44 + side);
      const shelf = 0.5 + 0.5 * sin(z * 0.212 + side * 2.1);
      const edge =
        2.36 + channel + rand() * 0.79 + 0.71 * cos(0.31 * z + side * 0.8) + 2.32 * shelf * shelf;
      const x = side * edge,
        span = 3.14 + rand() * 2.9,
        peak = 0.54 + 0.46 * sin(0.32 * z + side * 0.85);
      const h = place(0, x, floor - 0.37, z, span, 0.64 + 1.02 * peak);
      const crown = floor + h * 0.7 - 0.36;
      if (j % 3 !== 0 && peak > 0.18)
        place(j % 2 ? 1 : 3, x - 0.33 * side, crown, z, 1.25 + rand() * 1.4, 1.12);
      if (j % 4 === 1 && peak > 0.14) place(5, x - 1.04 * side, crown - 0.18, z - 0.55, 2.51);
      for (let k = 0; k < (shelf > 0.69 ? 1 : 4); k++) {
        const xx = x - side * (0.94 + rand() * 1.19),
          zz = z + (k - 1.5) * 1.08;
        const y = place(1, xx, floor - 0.13, zz, 1.43 + rand() * 1.28, 0.77 + rand() * 0.58);
        const id = [2, 3, 4, 2, 3][(j + k) % 5];
        place(id, xx - 0.315 * side, floor + y * 0.71 - 0.14, zz, 0.68 + rand() * 1.35);
        if (k % 2 === 0)
          place(k ? 3 : 2, xx - side * 0.78, floor - 0.03, zz - 0.58, 0.6 + 0.94 * rand());
      }
      if (j % 2 === 0)
        place(0, side * (7.31 + 0.6 * rand()), floor - 0.41, z - 1, 6 + rand() * 1.8, 1.44);
    }
  }
  // Low side-scatter, isolated large structures and foreground silhouettes in the clock canal.
  for (const [id, x, z, n, y, sy] of [
    [0, -4.51, -52, 5.65, -7.38, 1.22],
    [1, 3.48, -53.43, 3.6, -7.26, 1.43],
    [5, -2.62, -51.85, 2.84, -4.38, 1.4],
    [3, -1.92, -51.36, 1.71, -5.24, 1.09],
    [2, 2.76, -53.1, 1.51, -5.21, 1.01],
    [0, 4.9, -59.7, 5.7, -7.3, 1.49],
    [3, 2.46, -58.7, 2.53, -5.1, 1.15],
    [2, -2.46, -61.55, 2.23, -6.13, 1.17],
    [4, -0.96, -63.19, 1.18, -7.2, 1],
    [3, -2.81, -65, 1.87, -6.56, 1.03],
    [5, 2.72, -66, 2.7, -5.79, 1.02],
  ])
    place(id, x, y, z, n, sy);
  // Sparse outcrops interrupt the channel, opening to an asymmetric, deeper blue vista.
  for (let i = 0; i < 20; i++) {
    const z = -9 - i * 6.76;
    const side = i % 3 === 0 ? -1 : 1;
    for (let k = 0; k < 4; k++) {
      const x = side * (1.1 + rand() * 2.26);
      const w = 0.16 + rand() * 0.5;
      place(k === 2 ? 3 : 0, x, floor - 0.06, z + rand() * 1.7, w, 0.64 + rand() * 0.38);
    }
  }
  for (const side of [-1, 1])
    for (let j = 0; j < 16; j++) {
      const z = -8 - j * 8.21;
      place(0, side * (9.5 + rand() * 3.71), floor - 0.9, z, 6.8 + rand() * 4.16, 0.94 + rand() * 0.81);
    }
  for (const [id, kit] of kits.entries()) {
    const parts = kit.parts.map(({ g, m }) => {
      let o = new T.InstancedMesh(g, m, pools[id].length);
      o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      o.frustumCulled = false;
      o.receiveShadow = true;
      o.castShadow = id === 0 || id === 1 || id === 3;
      root.add(o);
      return o;
    });
    batch.push({ parts, data: pools[id], id });
  }
  const turtle = lib.turtle.scene,
    swimmer = new T.Group();
  swimmer.add(turtle);
  root.add(swimmer);
  let box = new T.Box3().setFromObject(turtle, true),
    size = box.getSize(V());
  turtle.position.sub(box.getCenter(V()));
  swimmer.scale.setScalar(1.38 / max(size.x, size.y, size.z));
  const mixer = new T.AnimationMixer(turtle);
  mixer.clipAction(lib.turtle.animations[0]).play();
  turtle.traverse((o) => {
    if (o.isMesh) {
      o.material.metalness = 0;
      o.material.roughness = 0.71;
      o.material.fog = false;
      o.receiveShadow = true;
      o.frustumCulled = false;
    }
  });
  const species = ['angelfish', 'parrotfish', 'goatfish'],
    swimTime = { value: 0 };
  const schools = species.map((id, j) => {
    const kit = normalize(lib[id].scene, PI / 2);
    return kit.parts.map(({ g, m }) => {
      m.onBeforeCompile = (s) => {
        s.uniforms.swimTime = swimTime;
        s.vertexShader =
          'uniform float swimTime;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `
       vec3 transformed=position;
       float tail=1.-smoothstep(-.48,.17,position.z);
       transformed.x+=tail*tail*.128*sin(swimTime*10.4+float(gl_InstanceID)*3.51+position.z*6.);
      `,
          );
      };
      m.color.multiplyScalar(2.16);
      const o = new T.InstancedMesh(g, m, 72);
      root.add(o);
      o.frustumCulled = false;
      o.receiveShadow = true;
      return o;
    });
  });
  const d = V();
  function update(cam, t) {
    const pos = cam.position;
    swimTime.value = t;
    const a = t * 0.279 - 2.4;
    swimmer.position.set(-0.12 + 2.61 * sin(a), -3.27 + 0.33 * sin(t * 0.74), -57.18 - 2.49 * cos(a));
    swimmer.rotation.set(
      0.07 * sin(a * 2),
      Math.atan2(2.61 * cos(a), 2.49 * sin(a)),
      0.12 * cos(a),
      'YXZ',
    );
    mixer.setTime(t * 0.91);
    for (const { data, parts, id } of batch) {
      let n = 0;
      for (const q of data) {
        if ((q.x - pos.x) ** 2 + (q.z - pos.z) ** 2 > ((id > 1 ? 20 : 24) + q.width * 1.5) ** 2)
          continue;
        for (const m of parts) {
          m.setMatrixAt(n, q.m);
          m.setColorAt(n, q.color);
        }
        n++;
      }
      for (const m of parts) {
        m.count = n;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    }
    for (const [id, group] of schools.entries()) {
      let n = 0;
      for (let j = 0; j < 9; j++) {
        const center = -20 - j * 10.57 - id * 3.8;
        if (abs(center - pos.z) > 26.8) continue;
        for (let k = 0; k < (id === 0 ? 12 : 7); k++) {
          const a = t * (0.388 + 0.041 * id) + j * 3.7 + 0.125 * k;
          const drift = 0.92 * sin(k * 3.135 + j * 109.3) + 0.51 * cos(k * 37.754 + j * 71);
          const x = (2.16 + 0.31 * sin(1.1 * k)) * sin(a) + 0.66 * drift,
            z = center + 1.84 * cos(a) + 0.85 * sin(33 * k);
          const y = -1.94 - id * 1.28 + 0.45 * cos(4.8 * k + 0.45 * j) + 0.35 * sin(a * 1.57);
          dummy.position.set(x, y, z);
          d.copy(dummy.position).sub(pos);
          if (d.lengthSq() < 2.1) {
            const dist = d.length();
            dummy.position.addScaledVector(d.normalize(), 1.44 - dist);
          }
          dummy.rotation.set(
            0.088 * cos(a * 3),
            Math.atan2(2.16 * cos(a), -1.84 * sin(a)),
            0.09 * sin(t + k),
            'YXZ',
          );
          dummy.scale.setScalar([0.284, 0.422, 0.32][id] * (1 + 0.21 * sin(81 * k)));
          dummy.updateMatrix();
          for (const o of group) o.setMatrixAt(n, dummy.matrix);
          n++;
        }
      }
      for (const o of group) {
        o.count = n;
        o.instanceMatrix.needsUpdate = true;
      }
    }
  }
  function repel(p) {
    for (const [x, y, z, r, h] of solids) {
      if (abs(p.z - z) > r + 0.3 || abs(p.x - x) > r + 0.3) continue;
      const d = Math.hypot((p.x - x) / r, (p.z - z) / r, (p.y - y) / h);
      if (d < 1 && d > 0.00001) {
        p.x = x + (p.x - x) / d;
        p.z = z + (p.z - z) / d;
        p.y = Math.max(floor + 0.51, y + (p.y - y) / d);
      }
    }
  }
  return { update, repel, swimmer };
}
