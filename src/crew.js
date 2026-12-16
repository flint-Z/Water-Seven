import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { onPier } from './meetings.js';
import { harbour } from './harbour.js';
import { loadMarket } from './market.js';
const V = (...p) => new T.Vector3(...p),
  Q = () => new T.Quaternion(),
  { PI, cos, sin, min, max, abs } = Math;
const clamp = (x) => min(1, max(0, x)),
  ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export async function actor(loader, data, index) {
  const { scene: g, animations } = await loader.loadAsync('data:model/gltf-binary;base64,' + data);
  const root = new T.Group(),
    body = new T.Group(),
    joints = {},
    pose = [];
  root.add(body);
  body.add(g);
  if (index === 4)
    for (let name of ['Cube_0', 'Torus002_0']) g.getObjectByName(name)?.removeFromParent();
  g.traverse((o) => {
    if (o.isBone) {
      joints[o.name] = o;
      pose.push([o, o.quaternion.clone()]);
    }
    if (o.isMesh) {
      o.frustumCulled = false;
      o.castShadow = true;
      o.receiveShadow = true;
      const mat = o.material;
      o.material = mat.clone();
      if (mat.name === 'OutLine' || (index === 4 && o.name.startsWith('Cube'))) o.visible = false;
      o.material.metalness = 0.02;
      o.material.roughness = 0.78;
      if (mat.map && o.material.emissive) {
        o.material.emissiveMap = mat.map;
        o.material.emissive.setRGB(0.083, 0.066, 0.044);
      }
    }
  });
  const mixer = new T.AnimationMixer(g),
    actions = {};
  if (index === 2)
    for (const clip of animations) {
      if (!['standing', 'walk', 'run', 'wave', 'jumpDown'].includes(clip.name)) continue;
      const copy = clip.clone();
      for (const tr of copy.tracks)
        if (tr.name.endsWith('.position') && tr.name.includes('Hips'))
          for (let i = 3; i < tr.values.length; i += 3) {
            tr.values[i] = tr.values[0];
            tr.values[i + 2] = tr.values[2];
          }
      actions[clip.name] = mixer.clipAction(copy);
    }
  let action,
    clock = 0;
  function play(name, t) {
    const dt = Math.min(0.088, max(0, t - clock));
    clock = t;
    const to = actions[name];
    if (!to) return;
    if (action !== to) {
      if (action) action.fadeOut(0.18);
      to.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      if (action) to.fadeIn(0.18);
      action = to;
    }
    mixer.update(dt);
  }
  play('standing', 0.01);
  g.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(g, true),
    size = bounds.getSize(V()),
    center = bounds.getCenter(V());
  const scale = [1.69, 1.77, 1.72, 0.9, 1.78, 1.74, 1.88, 2.25][index] / size.y;
  let base = index === 4 ? joints.Quadril_Armature.getWorldPosition(V()) : center;
  body.scale.setScalar(scale);
  body.position.set(-base.x * scale, -bounds.min.y * scale, -base.z * scale);
  root.updateMatrixWorld(true);
  const get = (key) => Object.values(joints).find((o) => o.name.includes(key));
  const reset = () => {
    for (let [j, q] of pose) j.quaternion.copy(q);
    root.updateMatrixWorld(true);
  };
  return { g, root, body, play, joints, get, reset };
}
// Skin the supplied unrigged shoulder vertices to two hinges. All surface detail stays on the source mesh.
function bindChopper(a) {
  const f = a.g.getObjectByName('Body_LP_Material_0'),
    ratio = 0.9 / 1.23;
  a.root.updateMatrixWorld(true);
  const geo = f.geometry.clone().applyMatrix4(f.matrixWorld);
  const base = new T.Bone(),
    left = new T.Bone(),
    right = new T.Bone();
  base.add(left, right);
  left.position.set(0.101, 0.422, -0.057).multiplyScalar(ratio);
  right.position.set(-0.101, 0.422, -0.057).multiplyScalar(ratio);
  const p = geo.attributes.position,
    weights = [],
    ids = [];
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j) / ratio,
      y = p.getY(j) / ratio,
      z = p.getZ(j) / ratio;
    const amount =
      ease((abs(x) - 0.084) / 0.057) *
      (1 - ease((abs(y - 0.422) - 0.073) / 0.052)) *
      (1 - ease((abs(z + 0.057) - 0.106) / 0.045));
    weights.push(1 - amount, amount, 0, 0);
    ids.push(0, x > 0 ? 1 : 2, 0, 0);
  }
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4));
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  const skin = new T.SkinnedMesh(geo, f.material);
  f.visible = false;
  skin.add(base);
  skin.bind(new T.Skeleton([base, left, right]));
  skin.frustumCulled = false;
  a.root.add(skin);
  return (force) => {
    left.rotation.set(0, 1.34, 0.65 + 0.13 * force, 'YZX');
    right.rotation.set(0, -1.34, -0.65 - 0.13 * force, 'YZX');
  };
}
export async function loadCrew(w, tour, b, cine) {
  const { scene, camera } = w;
  const shop = await loadMarket(scene);
  const loader = new GLTFLoader();
  const actors = await Promise.all([2, 3, 4].map((i) => actor(loader, CAST_ASSETS[i], i)));
  const [luffy, chopper, zoro] = actors;
  const decal = w.player.actor.children.find((m) => m.isMesh && !m.isSkinnedMesh);
  const marketLife = await harbour(scene, w.renderer);
  for (const a of [luffy, chopper]) {
    const contact = decal.clone();
    contact.visible = true;
    contact.position.set(0, 0.024, 0);
    contact.rotation.set(-PI / 2, 0, 0);
    contact.scale.set(0.86, 0.62, 1);
    a.root.add(contact);
    a.root.traverse((o) => {
      if (o.isMesh) o.castShadow = false;
    });
  }
  const lift = bindChopper(chopper);
  const event = new T.Group();
  event.position.set(-50, 35.61, -20);
  scene.add(event);
  event.add(zoro.root, chopper.root, shop.pipe);
  event.visible = false;
  scene.add(luffy.root);
  // The inverted model is static. Clip the hidden half at the inside lip,
  // so the torso and arms can never draw on the outside of the flue.
  const rim = 1.08;
  zoro.root.rotation.set(0, 1.12, PI, 'YXZ');
  zoro.root.position.set(0, rim + 0.844, 0);
  zoro.reset();
  zoro.g.traverse((m) => {
    if (!m.isMesh) return;
    m.material.emissiveMap = null;
    m.material.emissive?.setRGB(0.009, 0.023, 0.017);
    m.material.clippingPlanes = [new T.Plane(new T.Vector3(0, 1, 0), -event.position.y - rim + 0.061)];
    m.material.clipShadows = true;
    m.castShadow = false;
  });
  w.renderer.localClippingEnabled = true;
  // Both hooves rest on the same course of tiles, just off the ridge cap.
  chopper.root.position.set(-0.306, -0.2159, 1.51);
  chopper.root.rotation.set(-0.025, -0.89, 0);
  lift(-1.4);
  const update = (shot, t) => {
    const s = tour.state,
      street = s.mode === 3,
      atYard = s.mode <= 3 && onPier(b.foot),
      hero = (street || atYard) && s.view === 1;
    shop.update(camera.position, shot, t);
    marketLife(b.foot, s);
    event.visible = s.mode === 9;
    luffy.root.visible = hero;

    if (street || atYard) {
      const f = b.foot;
      if (hero) {
        luffy.play(abs(f.v) < 0.14 ? 'standing' : abs(f.v) > 2.5 ? 'run' : 'walk', s.time);
        luffy.root.rotation.set(0, PI - f.h, 0);
        luffy.root.position.set(f.x, f.y, f.z);
        w.player.hide();
        const a = f.h,
          dist = 2.93;
        camera.position.set(f.x - sin(a) * dist, f.y + 2.04, f.z + cos(a) * dist);
        camera.lookAt(f.x + 1.6 * sin(a), f.y + 1.29, f.z - 1.6 * cos(a));
        camera.fov = 67;
        camera.updateProjectionMatrix();
      }
    }
  };
  return { update, actors, drowned: shop.drowned };
}
