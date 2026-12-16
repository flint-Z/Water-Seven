import { skinFinish } from './skin.js';
import { gait, poseLeg } from './gait.js';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const { PI, cos, sin, abs, min, max } = Math,
  V = T.Vector3,
  Q = T.Quaternion;
export function avatar() {
  const actor = new T.Group(),
    pivot = new T.Group();
  actor.add(pivot);
  actor.name = 'Player';
  actor.visible = false;
  const bones = {},
    pose = [],
    skin = [],
    first = { value: 0 },
    dir = new V(),
    inv = new Q(),
    fix = new Q(),
    rot = new Q();
  let model,
    ready = false,
    upper,
    lower,
    pelvis;
  const state = gait();
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.22, 1.66),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader:
        'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 p;void main(){gl_FragColor=vec4(.025,.017,.04,.42*exp(-4.*dot(p,p))*(1.-smoothstep(.78,1.,length(p))));}',
    }),
  );
  shadow.visible = false;
  actor.add(shadow);
  // Use the player's uploaded Luffy for every arm, hand, close-up and seated pose.
  const loaded = new GLTFLoader()
    .loadAsync('data:model/gltf-binary;base64,' + CAST_ASSETS[2])
    .then((g) => {
      model = new T.Group();
      model.add(g.scene);
      model.scale.setScalar(0.675);
      model.traverse((o) => {
        if (o.isBone) {
          const name = o.name.split('_')[0].replace(/^mixamorig/, '');
          bones[name] = o;
          pose.push([o, o.quaternion.clone()]);
        }
        if (!o.isMesh) return;
        o.frustumCulled = false;
        o.castShadow = false;
        o.receiveShadow = true;
        const mat = (o.material = o.material.clone());
        mat.roughness = 0.81;
        mat.metalness = 0.01;
        if (mat.map) {
          mat.emissiveMap = mat.map;
          mat.emissive.setRGB(0.15, 0.115, 0.085);
        }
        skin.push({ o, part: mat.name });
        if (mat.name !== 'LuffyD') return;
        const geo = o.geometry,
          si = geo.attributes.skinIndex,
          sw = geo.attributes.skinWeight;
        const arm = new Float32Array(si.count);
        for (let i = 0; i < si.count; i++)
          for (let j = 0; j < 4; j++) {
            const bone = o.skeleton.bones[si.getComponent(i, j)];
            if (/(Left|Right)(ForeArm|Arm|Hand|Shoulder)/.test(bone?.name))
              arm[i] += sw.getComponent(i, j);
          }
        geo.setAttribute('limbs', new T.BufferAttribute(arm, 1));
        skinFinish(o, first);
      });
      model.updateMatrixWorld(true);
      // Anchor the imported skeleton at its pelvis for rotation in the air.
      const joint = (id) => bones[id].getWorldPosition(new V());
      upper = joint('LeftUpLeg').distanceTo(joint('LeftLeg'));
      lower = joint('LeftLeg').distanceTo(joint('LeftFoot'));
      pelvis = 0.969;
      model.position.sub(bones.Hips.getWorldPosition(new V()));
      pivot.add(model);
      ready = true;
    });
  function aim(name, end, x, y, z) {
    const a = bones[name],
      b = bones[end];
    a.updateWorldMatrix(true, false);
    b.updateWorldMatrix(false, false);
    dir
      .setFromMatrixPosition(b.matrixWorld)
      .sub(new V().setFromMatrixPosition(a.matrixWorld))
      .normalize();
    const dest = new V(x, y, z).normalize().applyQuaternion(rot);
    fix.setFromUnitVectors(dir, dest);
    a.parent.getWorldQuaternion(inv).invert();
    const parent = inv.clone().invert();
    a.quaternion.premultiply(inv.multiply(fix).multiply(parent));
  }
  function move(
    scene,
    point,
    heading,
    scale,
    step,
    run,
    air,
    third,
    lean = 0,
    stance = 1,
    length = 0.76,
    slope = 0,
    runup = false,
  ) {
    if (!ready) return;
    if (actor.parent !== scene) scene.add(actor);
    shadow.visible = false;
    actor.visible = true;
    actor.scale.setScalar(scale);
    actor.position.copy(point);
    actor.rotation.set(0, heading, 0, 'YXZ');
    const bank = sin(step * 3.07 + 0.35) * air;
    pivot.rotation.set(
      third ? 0.035 + 0.125 * run + air * (PI * 0.5 - 0.035 - 0.125 * run + lean) : 0.008,
      0,
      0.106 * bank,
      'XYZ',
    );
    pivot.getWorldQuaternion(rot);
    for (const [b, q] of pose) b.quaternion.copy(q);
    const armsOnly = runup || (!third && run && air > 0);
    first.value = third ? 0 : armsOnly ? 2 : 1;
    for (const { o, part } of skin) o.visible = third || part === 'LuffyD';
    const stride = (1 - air) * stance;
    bones.Spine2.rotation.y += 0.13 * stride * cos(PI * step - 0.16) + 0.08 * bank;
    bones.Spine.rotation.z += 0.03 * sin(PI * step) * stride;
    for (const side of [1, -1]) {
      const id = side === 1 ? 'Left' : 'Right',
        swing = side * cos(PI * step - 0.15) * stride;
      const blend = (walk, fly) => walk * (1 - air) + fly * air;
      const [thigh, shin, ankle] = poseLeg(
        step + (side < 0 ? 1 : 0),
        stride,
        run,
        length,
        slope,
        upper,
        lower,
      );
      const hip = blend(thigh, third ? 0.042 + side * (0.071 + 0.055 * bank) : -1.47);
      const calf = blend(shin, hip - 0.119 - 0.081 * side - 0.054 * bank);
      aim(id + 'UpLeg', id + 'Leg', 0.05 * side, -cos(hip), sin(hip));
      aim(id + 'Leg', id + 'Foot', 0.018 * side, -cos(calf), sin(calf));
      aim(id + 'Foot', id + 'ToeBase', 0.065 * side, blend(ankle, -1.61), 1);
      // Elbows travel behind the torso, palms stay inside the lower corners of the view.
      const b = blend(
        -(0.42 + 0.21 * run) * swing + (third ? -0.128 : 0.035),
        third
          ? -0.08 + 0.12 * side * bank
          : runup
            ? -0.66 + side * 0.08 * bank
            : 0.52 + 0.025 * side * bank,
      );
      aim(
        id + 'Arm',
        id + 'ForeArm',
        side * blend(third ? 0.14 : 0.218, third ? 0.51 + side * 0.14 * bank : runup ? 0.32 : 0.81),
        -cos(b),
        sin(b),
      );
      const f = blend(
        (third ? 0.44 : 0.774) + (0.31 + 0.54 * run) * stride - 0.48 * swing,
        third
          ? -0.12 + 0.125 * side * bank
          : runup
            ? -0.26 + side * 0.08 * bank
            : 1.1 + 0.043 * side * bank,
      );
      aim(
        id + 'ForeArm',
        id + 'Hand',
        side *
          blend(
            (third ? -0.04 : 0.045) - (runup ? -0.12 : 0.15) * run,
            third ? 0.32 - 0.09 * side * bank : 0.17,
          ),
        -cos(f),
        sin(f),
      );
      // The mesh uses +X for the left arm in bind space.
      const palm = bones[id + 'Hand'];
      const across = bones[id + 'HandPinky1']
        .getWorldPosition(new V())
        .sub(bones[id + 'HandIndex1'].getWorldPosition(new V()))
        .normalize();
      for (const digit of ['Index', 'Middle', 'Ring', 'Pinky'])
        for (let j = 1; j <= 3; j++) {
          const joint = bones[id + 'Hand' + digit + j];
          if (!joint) continue;
          joint.parent.getWorldQuaternion(inv).invert();
          const curl = runup
            ? (1 - air * 0.21) *
              [0, 0.95, 1.15, 0.74][j] *
              { Index: 0.94, Middle: 1, Ring: 1.04, Pinky: 1.06 }[digit]
            : (0.36 + 0.4 * run) * (1 - air * (third ? 0.84 : 0.7)) * (j === 1 ? 0.67 : 1);
          joint.quaternion.premultiply(
            fix.setFromAxisAngle(across.clone().applyQuaternion(inv), side * curl),
          );
        }
      palm.quaternion.slerp(new Q(), 0.15);
      if (runup) {
        // Rest the thumb along the curled index finger. Work in joint space
        // so both hands track the forearm even at the ends of the swing.
        const at = (name) => bones[id + 'Hand' + name].getWorldPosition(new V());
        const knuckle = at('Index2').lerp(at('Index3'), 0.4);
        for (const [name, tip, weight] of [
          ['Thumb1', 'Thumb2', 0.32],
          ['Thumb2', 'Thumb3', 0.8],
        ]) {
          const joint = bones[id + 'Hand' + name],
            from = at(name);
          const q = new Q().setFromUnitVectors(
            at(tip).sub(from).normalize(),
            knuckle.clone().sub(from).normalize(),
          );
          const frame = joint.parent.getWorldQuaternion(new Q());
          joint.quaternion.premultiply(
            new Q().slerp(frame.clone().invert().multiply(q).multiply(frame), weight),
          );
        }
        const axis = at('Middle1')
          .sub(at(''))
          .normalize()
          .applyQuaternion(palm.parent.getWorldQuaternion(inv).invert());
        palm.quaternion.premultiply(fix.setFromAxisAngle(axis, side * (1.036 + 0.066 * swing)));
      }
    }
    if (third) {
      const head = bones.Head;
      head.parent.getWorldQuaternion(inv).invert();
      const axis = new V(1, 0, 0).applyQuaternion(rot).applyQuaternion(inv);
      head.quaternion.premultiply(
        fix.setFromAxisAngle(axis, -air * (1.07 + 0.06 * bank) - 0.1 * run * (1 - air)),
      );
    }
    actor.updateMatrixWorld(true);
  }
  function walk(
    scene,
    camera,
    time,
    speed,
    scale = 1,
    run = false,
    forced = null,
    air = 0,
    slope = 0,
    floor = null,
  ) {
    if (!ready) return;
    const free = forced === null,
      beat = free ? state.beat : forced,
      activity = free ? state.weight : min(1, abs(speed) * 0.75);
    const sprint = free ? state.run : +run;
    const third = free && state.third;
    const p = camera.position.clone(),
      heading = camera.rotation.y + PI;
    const dip = activity * (0.025 + 0.019 * sprint) * sin(PI * beat) ** 2;
    if (free) {
      const ground = floor ?? p.y - 1.67 * scale;
      p.y = ground + scale * (pelvis - 0.015 - 0.057 * activity - 0.101 * sprint + dip);
      const lateral = 0.026 * activity * sin(PI * beat);
      p.x += scale * lateral * cos(heading);
      p.z -= scale * lateral * sin(heading);
      if (third) {
        // Moving a camera around the avatar never rotates the actual runner.
        let dist = 3.38 * scale;
        const clear = state.clear;
        if (clear)
          for (let d = 0.48; d <= 3.56; d += 0.155) {
            if (
              !clear(
                camera.position.x - sin(heading) * d * scale,
                camera.position.z - cos(heading) * d * scale,
              )
            ) {
              dist = max(1.06, d - 0.31) * scale;
              break;
            }
          }
        camera.position.x -= sin(heading) * dist;
        camera.position.z -= cos(heading) * dist;
        camera.position.y =
          ground + scale * (2.07 + min(2.45, max(-0.39, -camera.rotation.x - 0.29) * 2.1));
        camera.lookAt(p.x, p.y + 0.19 * scale, p.z);
        camera.fov = 51 + min(22, 14 * (3.38 - dist / scale));
        camera.updateProjectionMatrix();
      }
    } else p.y -= scale * (0.685 - dip);
    const down = -camera.rotation.x + (camera.fov * PI) / 360;
    const setback = third ? 0 : 0.036 + 0.014 * sprint + min(0.215, max(0, down - 1.45) * 0.47);
    p.x -= sin(heading) * setback * scale;
    p.z -= cos(heading) * setback * scale;
    if (!free && run) {
      const tuck = air * air * (3 - 2 * air),
        back = scale * (0.067 + 0.11 * tuck);
      p.y -= scale * (0.217 + 0.28 * tuck);
      p.x -= sin(heading) * back;
      p.z -= cos(heading) * back;
    }
    move(
      scene,
      p,
      third ? PI - state.heading : heading,
      scale,
      beat,
      sprint,
      air,
      third,
      0,
      activity,
      free ? state.step : run ? 1.15 : 0.59,
      free ? state.slope : slope,
      !free && run,
    );
    if (third) {
      shadow.visible = true;
      shadow.position.set(0, -pelvis + 0.015 + 0.057 * activity + 0.101 * sprint - dip + 0.045, 0);
      shadow.rotation.set(-PI / 2 - Math.atan(state.slope), 0, 0);
    }
  }
  // Keep the uploaded arms visible at the bottom of the view while gliding.
  // Lower the shoulders before touchdown without changing the player camera.
  function balance(scene, camera, t, lift) {
    const p = camera.position.clone(),
      heading = camera.rotation.y + PI;
    p.y -= 0.748 + min(0.162, max(0, -camera.rotation.x - 0.43) * 0.6) + (1 - lift) * 0.83;
    p.x -= sin(heading) * 0.065;
    p.z -= cos(heading) * 0.065;
    move(scene, p, heading, 1, t * 0.71, 1, 1, false);
  }
  function leap(q) {
    if (!ready) return;
    const a = sin(q * PI),
      lead = sin(q * PI * 1.35);
    pivot.rotation.x += 0.23 * a;
    pivot.getWorldQuaternion(rot);
    for (const side of [1, -1]) {
      const id = side === 1 ? 'Left' : 'Right';
      const knee = a * (0.75 + side * 0.62),
        calf = a * (-0.97 + 0.33 * side);
      aim(id + 'UpLeg', id + 'Leg', 0.05 * side, -cos(knee), sin(knee));
      aim(id + 'Leg', id + 'Foot', 0.04 * side, -cos(calf), sin(calf));
      aim(id + 'Foot', id + 'ToeBase', 0.07 * side, -0.25 - a * 0.85, 1);
      aim(
        id + 'Arm',
        id + 'ForeArm',
        side * (0.15 + a * 0.75),
        -1 + 0.84 * a,
        -0.12 - side * a * lead * 0.89,
      );
      aim(id + 'ForeArm', id + 'Hand', side * 0.44 * a, -1 + a * 0.75, 0.4 - side * 0.55 * a);
    }
    actor.updateMatrixWorld(true);
  }
  function ground() {
    shadow.visible = true;
    shadow.position.set(0, -pelvis + 0.049, 0);
    shadow.rotation.set(-PI / 2, 0, 0);
  }
  function gesture(type, t = 0, handles = null) {
    if (!ready) return;
    pivot.getWorldQuaternion(rot);
    for (const side of [1, -1]) {
      const id = side === 1 ? 'Left' : 'Right';
      if ((type === 'light' || type === 'stow') && side === 1) continue;
      if (type === 'stow') {
        aim(id + 'Arm', id + 'ForeArm', side * 0.29, -1, 0.08);
        aim(id + 'ForeArm', id + 'Hand', side * 0.21, -t * 0.82, 0.95 - 0.45 * t);
        continue;
      }
      if (type === 'ride') {
        aim(id + 'UpLeg', id + 'Leg', side * 0.19, -0.13, 0.95);
        aim(id + 'Leg', id + 'Foot', side * 0.06, -0.98, 0.24);
        aim(id + 'Foot', id + 'ToeBase', side * 0.15, -0.31, 1);
        aim(id + 'Arm', id + 'ForeArm', side * 0.18, -0.68, 0.64);
        aim(id + 'ForeArm', id + 'Hand', -side * 0.14, -0.12, 0.91);
        continue;
      }
      if (type === 'helm') continue;
      let up = t;
      aim(id + 'Arm', id + 'ForeArm', side * 0.5, -0.78 + 0.7 * up, 0.61 + 0.37 * up);
      aim(
        id + 'ForeArm',
        id + 'Hand',
        side * (type === 'light' ? -0.12 : 0.16),
        -0.13 + 0.19 * up,
        0.92,
      );
    }
    if (type === 'helm') grip({ handles });
    if (type === 'helm' || type === 'light') {
      for (const side of type === 'helm' ? [1, -1] : [-1]) {
        const id = side === 1 ? 'LeftHand' : 'RightHand';
        const pt = (name) => bones[id + name].getWorldPosition(new V());
        const axis = pt('Pinky1').sub(pt('Index1')).normalize();
        for (const digit of ['Index', 'Middle', 'Ring', 'Pinky'])
          for (let i = 1; i <= 3; i++) {
            const finger = bones[id + digit + i];
            const curl = [0, 0.63, 0.81, 0.44][i] * (type === 'helm' ? 0.97 : 1.13);
            finger.parent.getWorldQuaternion(inv).invert();
            finger.quaternion.premultiply(
              fix.setFromAxisAngle(axis.clone().applyQuaternion(inv), side * curl),
            );
          }
      }
    }
    if (type === 'light') {
      aim('RightHandThumb2', 'RightHandThumb3', 0.52, -0.17, 0.84);
      aim('RightHandThumb3', 'RightHandThumb4', 0.04, -0.37, 0.94);
    }
    actor.updateMatrixWorld(true);
    return bones.RightHandMiddle1.getWorldPosition(new V());
  }
  // Two-link IK with alternating fixed hand and foot contacts on the imported rungs.
  function grip(ladder, distance) {
    if (!ready) return;
    const rungs = ladder.rungs,
      world = ladder.assembly?.matrixWorld;
    const joint = (b) => b.getWorldPosition(new V());
    function steer(b, child, t) {
      const p = joint(b),
        a = joint(child).sub(p).normalize(),
        to = t.clone().sub(p).normalize();
      const d = new Q().setFromUnitVectors(a, to),
        par = b.parent.getWorldQuaternion(new Q());
      b.quaternion.premultiply(par.clone().invert().multiply(d).multiply(par));
      b.updateWorldMatrix(true, true);
    }
    function bend(id, goal, axis, isArm) {
      const [a, b, end] = (isArm ? ['Arm', 'ForeArm', 'Hand'] : ['UpLeg', 'Leg', 'Foot']).map(
        (n) => bones[id + n],
      );
      const root = joint(a),
        mid = joint(b),
        l = root.distanceTo(mid),
        h = mid.distanceTo(joint(end));
      const u = goal.clone().sub(root),
        span = Math.max(0.05, Math.min(l + h - 0.0001, u.length()));
      u.normalize();
      const q = (l * l - h * h + span * span) / (2 * span);
      const perp = axis.addScaledVector(u, -axis.dot(u)).normalize();
      const j = root.addScaledVector(u, q).addScaledVector(perp, Math.sqrt(Math.max(0, l * l - q * q)));
      steer(a, b, j);
      steer(b, end, goal);
    }
    if (ladder.handles) {
      // Solve from the rotated ship wheel. The target is the middle knuckle,
      // not the wrist. Subtract the wrist-to-knuckle vector in the same frame.
      for (const side of [1, -1]) {
        const id = side === 1 ? 'Left' : 'Right';
        const pole = new V(side * 0.45, -1, -0.3).applyQuaternion(rot);
        const knuckle = ladder.handles[(side + 1) / 2];
        const forward = new V(0.17 * side, 0.24, 1).normalize().applyQuaternion(rot);
        const palm = joint(bones[id + 'Hand']).distanceTo(joint(bones[id + 'HandMiddle1']));
        const wrist = knuckle.clone().addScaledVector(forward, -palm);
        bend(id, wrist, pole, true);
        steer(bones[id + 'Hand'], bones[id + 'HandMiddle1'], knuckle);
      }
      return;
    }
    if (ladder.arms) {
      pivot.rotation.x = ladder.roll;
      actor.updateMatrixWorld(true);
      for (const s of [-1, 1]) {
        const i = (s + 1) / 2,
          id = s === 1 ? 'Left' : 'Right';
        const hand = ladder.arms[i],
          foot = ladder.feet[i];
        bend(id, hand, new V(-0.45, -0.22, -s * 0.83), true);
        steer(bones[id + 'Hand'], bones[id + 'HandMiddle1'], hand.clone().add(new V(0.13, -0.01, 0)));
        bend(id, foot, new V(0.39, 0.2, -s * 0.86), false);
        steer(
          bones[id + 'Foot'],
          bones[id + 'ToeBase'],
          foot.clone().add(new V(0.14, -0.08, -s * 0.01)),
        );
      }
      actor.updateMatrixWorld(true);
      return;
    }
    for (const s of [-1, 1]) {
      const id = s === 1 ? 'Left' : 'Right';
      for (const hand of [true, false]) {
        const y = distance + (hand ? 1.51 : 0.105),
          spacing = ladder.span / rungs.length;
        const phase = (y - rungs[0]) / spacing,
          odd = (s === 1) === hand ? 1 : 0;
        const k = 2 * Math.floor((phase - odd + 1) / 2) + odd;
        const reach = Math.max(0, Math.min(1, (phase - k - 0.27) / 0.73));
        const a = rungs[Math.min(rungs.length - 1, Math.max(0, k))];
        const b = rungs[Math.min(rungs.length - 1, Math.max(0, k + 2))];
        const z = hand ? 0.105 : 0.163;
        const grip = new V(
          -s * (hand ? 0.25 : 0.168),
          a + (b - a) * reach * reach * (3 - 2 * reach),
          z + 0.155 * Math.sin(Math.PI * reach),
        ).applyMatrix4(world);
        const pole = new V(-s * 0.48, hand ? -1 : 0.43, hand ? 0.26 : -1).transformDirection(world);
        bend(id, grip, pole, hand);
        if (hand)
          steer(
            bones[id + 'Hand'],
            bones[id + 'HandMiddle1'],
            grip
              .clone()
              .addScaledVector(ladder.dir, 0.11)
              .add(new V(0, 0.049, 0)),
          );
      }
    }
    actor.updateMatrixWorld(true);
  }
  // The passenger and camera share the carriage's moving frame of reference.
  function sit(cab, time, x, z, look = 0) {
    if (!ready) return;
    const pt = new V(x, -0.335, z - 0.123);
    move(cab, pt, PI, 1.067, 0, 0, 0, true, 0, 0);
    const turn = (name, angle) => {
      const b = bones[name];
      const axis = new V(0, 1, 0)
        .applyQuaternion(rot)
        .applyQuaternion(b.parent.getWorldQuaternion(inv).invert());
      b.quaternion.premultiply(fix.setFromAxisAngle(axis, -angle));
    };
    const g = 0.052 * sin(time * 0.95) + 0.025 * sin(time * 1.61);
    turn('Spine', 0.09);
    turn('Spine2', 0.16);
    turn('Neck', 0.31);
    turn('Head', 0.54 + g + max(-0.34, min(0.29, look)));
    for (const side of [1, -1]) {
      const id = side === 1 ? 'Left' : 'Right';
      aim(id + 'UpLeg', id + 'Leg', side * 0.095, 0.142, 1);
      aim(id + 'Leg', id + 'Foot', side * 0.018, -1, 0.125 + 0.014 * side);
      aim(id + 'Foot', id + 'ToeBase', side * 0.085, -1.58, 1);
      aim(id + 'Arm', id + 'ForeArm', side * 0.09, -1, 0.18);
      aim(id + 'ForeArm', id + 'Hand', -side * 0.19, -0.63, 0.85);
      aim(id + 'Hand', id + 'HandMiddle1', -side * 0.1, -0.12, 1);
    }
    actor.updateMatrixWorld(true);
    // Hide only the local head in the wearer's view.
    first.value = 3;
    for (const { o, part } of skin) o.visible = part === 'LuffyD';
    const head = cab.worldToLocal(bones.Head.getWorldPosition(new V()));
    const eye = head.clone().add(new V(0.098, 0.111, -0.045));
    return { eye: eye.toArray(), hip: pt.toArray(), head: head.toArray() };
  }
  return {
    state,
    loaded,
    walk,
    balance,
    move,
    sit,
    actor,
    grip,
    gesture,
    leap,
    ground,
    hip: () => pelvis,
    hide() {
      actor.visible = false;
    },
  };
}
