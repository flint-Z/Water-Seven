import { floatBoat } from './lagoon.js';

import { top, inner, outer, pavement } from './terrace.js';
import { twin, swim } from './boats.js';
import * as T from 'three';
const { sin, cos, PI, hypot } = Math;
export function locals(scene, world) {
  const group = new T.Group();
  scene.add(group);
  const taxis = Array.from({ length: 20 }, (_, i) => {
    const rig = twin(world.boats.data[3 + (i % 5)], i),
      { vessel } = rig;
    group.add(vessel);
    vessel.scale.setScalar(0.348);
    return rig;
  });
  function update(s, t, vectors, motion, path) {
    const visible = [];
    for (let i = 1; i < 8; i++) vectors[i].set(999, 999, 0, -1);
    group.visible = s.deck > 0 && s.deck < 6 && !s.overview && !s.lift;
    if (!group.visible) return;
    const R = top(s.deck);
    for (let j = 0; j < taxis.length; j++) {
      const rig = taxis[j],
        m = rig.vessel,
        radius = R - (j % 2 ? inner : outer);
      const dir = j % 4 < 2 ? 1 : -1,
        a = (j * PI) / 10 + 0.052 + (dir * t * 1.43) / radius;
      const x = sin(a),
        z = cos(a),
        distance = hypot(radius * x - s.r * sin(s.a), radius * z - s.r * cos(s.a));
      const pier = s.walk ? s.berth : null;
      const passing = pier
        ? Math.max(
            0,
            1 - hypot(radius * x - pier.r * sin(pier.a), radius * z - pier.r * cos(pier.a)) / 5.3,
          )
        : 0;
      const r =
        radius +
        dir * (0.635 + 0.33 * Math.max(0, 1 - distance / 6) * (1 - passing)) +
        (j % 2 ? -1 : 1) * 0.97 * passing;
      floatBoat(m, x * r, z * r, a + (dir * PI) / 2, t, 0.348, 1.43, dir * 0.12, s.y, 0.53);
      m.visible = true;
      if (m.visible) {
        swim(rig, t + j * 1.69, 3.5, dir * 0.12);
        visible.push({ m, distance, dir, r, a, rig });
      }
    }
    visible
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 7)
      .forEach(({ m, r, a, dir, rig }, i) => {
        const n = i + 1;
        vectors[n].set(m.position.x, m.position.z, dir * cos(a), -dir * sin(a));
        motion[n].set(0.348, 1.43, sin(rig.beat), cos(rig.beat));
        for (let k = 0; k < 8; k++) {
          const l = 1.21 + k * 1.31,
            b = a - (dir * l * 0.348) / r;
          path[8 * n + k].set(r * sin(b), r * cos(b), l - 1.21, k * 0.32);
        }
      });
  }
  return { group, update, taxis };
}
