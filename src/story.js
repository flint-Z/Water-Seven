import * as T from 'three';
import { stairStart, stairPeriod, leadPhase } from './gait.js';
import { floatBoat, floatingPose } from './lagoon.js';
import {
  sample,
  apronAngle,
  crown,
  shipZ,
  marks,
  lead,
  duration as flightLength,
} from './flight-path.js';
import { fleet } from './ships.js';
import { yardX as X, yardZ as Z } from './plan.js';
const { PI, sin, cos, abs, min, max } = Math,
  clamp = (x, a = 0, b = 1) => max(a, min(b, x)),
  ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
import { cuts, index, notes } from './takes.js';
import { swim } from './boats.js';
import { weather } from './weather.js';
import { mixer } from './mixer.js';
const parts = cuts.map((c) => c[1]);
import { windBus } from './flight-sound.js';
export function story(world, atlas, river, clouds, buoy) {
  const { camera: cam, renderer, scene } = world,
    box = document.getElementById('studio');
  const a = {
    on: false,
    id: 0,
    t: 0,
    clock: 0,
    auto: false,
    playing: false,
    helm: null,
    angle: 0,
    offset: new T.Vector3(),
    yaw: 0,
    pitch: 0,
    keys: new Set(),
    rate: 1,
    n: 4,
    door: 0,
    wind: 0.75,
    sound: true,
  };
  const target = new T.Vector3(),
    eye = new T.Vector3(),
    forward = new T.Vector3(),
    wind = windBus();
  const runtime = (id) => (id === index('jump') ? flightLength(a.n) : cuts[id][2]);
  const effects = weather(scene),
    mix = mixer(a, runtime);
  const course = new T.CatmullRomCurve3(
    [
      [-0.81, -75.2],
      [-0.76, -62],
      [-0.15, -49.6],
      [0.6, -37],
      [1.84, -29.35],
      [4.3, -24.4],
      [7.6, -21.88],
      [10.71, -20.89],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
  );
  // The apron embeds into the existing fountain coping. No standalone tower at the upper launch.
  const apron = new T.Group();
  scene.add(apron);
  apron.visible = false;
  apron.position.set(crown.x, crown.y - 1.58, crown.z);
  apron.rotation.y = apronAngle;
  {
    const stones = [];
    function add(x, y, z, w, h, d, color) {
      stones.push([x, y, z, w, h, d, color]);
    }
    add(0, -0.87, -10.69, 9.6, 1.57, 22.32, 0xc59976);
    for (let j = 0; j < 18; j++)
      for (let i = 0; i < 8; i++)
        add(
          (i - 3.5) * 1.2,
          -0.063,
          0.464 - (j + 0.5) * 1.24,
          1.19,
          0.126,
          1.23,
          [0xdbc2a4, 0xe3ceb7, 0xf6dec5][(j * j + i) % 3],
        );
    for (const side of [-1, 1]) {
      // Continuous edges and ironwork make the accelerating ground flow visible.
      const edge = side * 4.49;
      add(edge, 0.078, -11, 0.61, 0.161, 21.8, 0x967461);
      for (const h of [0.21, 1.08]) add(edge, h, -11, 0.11, 0.096, 21.8, 0x284252);
      for (let j = 1; j < 44; j++) {
        const z = -0.496 * j;
        add(edge, 0.6, z, 0.06, 1.03, 0.069, 0x284252);
        if (j % 7 === 0) {
          add(edge, 0.65, z, 0.424, 1.28, 0.46, 0xf0d9b7);
          add(edge, 1.29, z, 0.55, 0.154, 0.56, 0xb79373);
          add(edge, 1.44, z, 0.29, 0.16, 0.307, 0x296270);
        }
      }
      for (const at of [-20.82, -13.88, -6.94]) {
        add(edge, 1.67, at, 0.24, 0.44, 0.23, 0x284252);
        add(edge, 1.91, at, 0.41, 0.12, 0.4, 0x9a6c39);
        add(edge, 2.2, at, 0.36, 0.51, 0.35, 0xffdb8a);
        for (const l of [-1, 1])
          for (const m of [-1, 1])
            add(edge + l * 0.185, 2.2, at + m * 0.18, 0.039, 0.56, 0.041, 0x284252);
        add(edge, 2.49, at, 0.51, 0.1, 0.51, 0x284252);
        add(edge, 2.6, at, 0.33, 0.16, 0.33, 0x326670);
        add(edge, 2.73, at, 0.102, 0.15, 0.102, 0xc68a4a);
      }
      for (let j = 0; j < 18; j++)
        add(
          side * 2.92,
          0.004,
          -0.16 - j * 1.24,
          0.119,
          0.012,
          1.219,
          j % 4 === 0 ? 0xb3734e : 0x9f8169,
        );
      for (let j = 0; j < 2; j++) {
        const x = side * (1.93 + j * 2.56);
        add(x, 0.075, 0, 0.686, 0.18, 0.69, 0xb79883);
        add(x, 0.67, 0, 0.439, 1.14, 0.44, 0xffe7bd);
        add(x, 1.19, 0, 0.592, 0.16, 0.59, 0xdbb098);
        add(x, 1.34, 0, 0.34, 0.18, 0.34, 0x276177);
      }
      for (let j = 0; j < 8; j++) add(side * (2.16 + j * 0.29), 0.58, 0, 0.061, 1.19, 0.064, 0x234055);
      for (let h of [0.075, 1.1]) add(side * 3.21, h, 0, 2.56, 0.127, 0.15, 0x34495a);
    }
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), world.masonry, stones.length);
    stones.forEach(([x, y, z, w, h, d, c], i) => {
      mesh.setMatrixAt(i, new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z));
      mesh.setColorAt(i, new T.Color(c));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    apron.add(mesh);
  }
  let ships = [],
    started = false,
    drag = null;
  const ready = Promise.all([fleet(scene), world.player.loaded, mix.prepared]).then(([out]) => {
    ships = out;
    started = true;
    return true;
  });
  const nextTour = ['上层水街 C', '喷泉近景 C', '入海水道 C', '主岛全景 C'];
  const sideview = document.getElementById('sideview');
  sideview.onclick = () => {
    sideview.blur();
    key('KeyC');
  };
  const select = document.getElementById('allCuts');
  select.onchange = () => {
    select.blur();
    a.auto = false;
    take(+select.value);
  };
  const caption = document.getElementById('caption'),
    noteSwitch = document.getElementById('notes');
  let showNotes = true;
  noteSwitch.onclick = () => key('KeyT');
  const status = document.getElementById('slate'),
    tabs = document.getElementById('takes');
  parts.forEach((s, i) => {
    select.add(new Option(String(i + 1).padStart(2, '0') + '　' + s, i));
    const b = document.createElement('button');
    b.title = cuts[i][4];
    b.textContent = String(i + 1).padStart(2, '0') + '  ' + s;
    b.onclick = () => {
      b.blur();
      a.auto = false;
      take(i, true);
    };
    tabs.appendChild(b);
  });
  function take(id, play = false) {
    wind.silence();
    Object.assign(a, {
      id,
      flight: id === index('jump'),
      t: 0,
      yaw: 0,
      pitch: 0,
      angle: 0,
      playing: play,
      zoom: 0,
      helm: null,
    });
    a.offset.set(0, 0, 0);
    a.keys.clear();
    if (!play) mix.pause();
    renderer.shadowMap.needsUpdate = true;
    document.getElementById('highlight').hidden = !a.flight;
    sideview.hidden = !a.flight && id !== 2;
    sideview.textContent = id === 2 ? nextTour[0] : '跟拍玩家 C';
    select.value = id;
    if (play) {
      wind.enable();
      mix.enable();
    }
    mix.select(id);
    Array.from(tabs.children).forEach((el, i) => el.classList.toggle('chosen', i === id));
    tabs.children[id]?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function display(v) {
    box.hidden = !v;
    document.body.classList.toggle('clean', a.on && !v);
  }
  function start(id = 0, clean = false) {
    a.on = true;
    a.auto = false;
    display(!clean);
    take(id);
    document.getElementById('hud').hidden = true;
    document.getElementById('notice').hidden = true;
    atlas.bubble.update(cam, 0, true, 0, 0, true);
    buoy.visible = false;
  }
  function stop() {
    a.on = false;
    world.player.hide();
    caption.hidden = true;
    scene.fog.density = 0.00323;
    display(false);
    a.keys.clear();
    mix.pause();
    wind.silence();
    apron.visible = false;
    effects('', 0);
    world.dissolve.value = 0;
    world.grade.value = 0;
    world.winter.value = 0;
    world.sea.material.uniforms.blaze.value = 0;
    world.sea.material.uniforms.blastAge.value = -1;
    for (let m of ships) m.visible = false;
    document.getElementById('hud').hidden = false;
    document.body.classList.remove('clean');
    atmosphere(0);
    renderer.shadowMap.needsUpdate = true;
  }
  const sun = scene.children.find((o) => o.isDirectionalLight),
    tint = new T.Color(0xffa453),
    day = new T.Color(0xfff1cb);
  function atmosphere(w) {
    clouds.material.uniforms.storm.value = a.on
      ? { train: 0.36, duel: 0.56, snow: 1, rescue: 0.73, call: 0.98 }[cuts[a.id][0]] || 0
      : 0;
    clouds.material.uniforms.evening.value = w;
    sun.color.copy(day).lerp(tint, w);
    sun.intensity = 3.23 - 1.19 * w;
    scene.fog.color.set(0xd3ebff).lerp(tint, w * 0.67);
  }
  let air = 0,
    runner = null;
  const deck = new T.Vector3();

  function flight(t) {
    deck.set(-50.5, 5.57, shipZ + 1.06);
    if (a.ship) deck.set(-1.06, 5.57, -6).applyMatrix4(a.ship.matrixWorld);
    const p = sample(a.n, t, deck);
    // Absorb each velocity change in the first-person view. The runner and
    // contact checks use the original trajectory and exact touchdown time.
    if (a.live && marks(a.n).some((mark) => Math.abs(mark - t) < 0.105)) {
      const before = sample(a.n, t - 0.105, deck),
        after = sample(a.n, t + 0.105, deck);
      for (const axis of ['x', 'y', 'z']) p[axis] += 0.18 * (before[axis] + after[axis] - 2 * p[axis]);
    }
    eye.set(p.x, p.y, p.z);
    target.set(p.x + 12 * sin(p.heading), p.y + 12 * p.tilt, p.z + 12 * cos(p.heading));
    a.level = p.level;
    air = p.air;
    runner = p;
    const cues = marks(a.n),
      start = cues[p.k],
      span = cues[p.k + 1] - start;
    const elapsed = t - start,
      remain = span - elapsed;
    const fly = (p.flying = ease((elapsed - 0.14) / 0.72) * ease((remain - 0.2) / 0.89));
    // Change from a running fist to an open hand below the camera frame.
    p.lift = ease((elapsed - 0.01) / 0.77) * ease((remain - 0.045) / 0.73);
    p.tuck = 1 - ease((t - 0.06) / 0.51) * (1 - ease((t - cues[0] + 0.57) / 0.54));
    p.beat =
      t < cues[0]
        ? leadPhase(t)
        : 7.65 + p.k + 0.5 * ease(elapsed / 0.92) + 0.34 * ease((1.02 - remain) / 0.92);
    p.strength = t > cues[a.n] ? 1 - ease((t - cues[a.n]) / 0.46) : 1;
    const third = !a.live && a.angle === 1;
    if (third) {
      p.third = true;
      const h = p.heading,
        arc = clamp(elapsed / span);
      const y = p.y - 0.587 + 0.076 * fly;
      const pos = new T.Vector3(p.x, y, p.z);
      world.player.move(scene, pos, h, 1, p.beat, true, fly, true, -0.096 + 0.2 * arc, p.strength, 1.11);
      const bearing = h + 1.05 + 1.13 * arc,
        dist = 3.25 + 0.93 * sin(arc * PI);
      eye.set(p.x + sin(bearing) * dist, y + 0.74 + 1.02 * sin(PI * arc), p.z + cos(bearing) * dist);
      target.set(p.x + 0.35 * sin(h), y - 0.15, p.z + 0.35 * cos(h));
      return [39 + 4 * fly, -0.045 * sin(PI * arc)];
    }
    if (a.angle === 3) {
      const h = ease((p.z + 221) / 134);
      eye.set(p.x + 76 - 36 * h, p.y + 27 + 9 * h, p.z + 44 - 31 * h);
      target.set(p.x, p.y - 5, p.z + 8);
      return [62, 0];
    }
    return [p.fov, p.roll];
  }

  function draw(delta) {
    const id = a.id,
      duration = runtime(id),
      dt = Math.min(delta, 0.25);
    const previousTime = a.t;
    a.clock += dt;
    if (a.playing && started) a.t = min(duration, a.t + dt * a.rate);
    const t = a.t,
      u = t / duration,
      k = ease(u),
      now = a.clock;
    const keys = a.keys,
      go = (q, w) => Number(keys.has(q)) - Number(keys.has(w)),
      helm = a.helm;
    if (helm) {
      const throttle = go('KeyW', 'KeyS');
      helm.v +=
        (throttle * (throttle < 0 ? 5 : keys.has('ShiftLeft') ? 19 : 10) - helm.v) *
        (1 - Math.exp(-dt * 1.72));
      helm.r += (0.59 * go('KeyD', 'KeyA') - helm.r) * (1 - Math.exp(-dt * 3.8));
      helm.h += dt * helm.r;
      helm.x = clamp(helm.x + dt * helm.v * sin(helm.h), -246, 225);
      helm.z = clamp(helm.z - dt * helm.v * cos(helm.h), Math.max(157, 155 + 0.16 * helm.x), 510);
    }
    const tag = cuts[id][0],
      jump = a.flight,
      old = ['patch', 'port', 'jump', 'verdict', 'duel', 'call', 'rescue', 'snow'].includes(tag),
      lion = ['sunny', 'return', 'burst'].includes(tag);
    const snow = tag === 'snow',
      burst = tag === 'burst',
      tour = tag === 'tour',
      step = tag === 'step';
    atlas.seaLevel(
      { x: 0, z: 501, h: 0, speed: 0 },
      now,
      true,
      jump
        ? t - 15 - lead
        : tag === 'train'
          ? t - 4.2
          : lion
            ? 14 + t * 0.37
            : ['port', 'duel', 'verdict'].includes(tag)
              ? t - 16
              : now,
    );
    scene.fog.density =
      tag === 'dawn'
        ? 0.00091
        : tag === 'wide'
          ? 0.00049
          : jump
            ? 0.00205
            : snow || tag === 'rescue'
              ? 0.009
              : old || lion
                ? 0.00112
                : 0.00323;
    air = 0.035;
    a.door = tag === 'hall' ? 1 : 0;
    let roll = 0,
      fov = 53;
    world.sea.material.uniforms.blastAge.value = burst ? t - 2.31 : -1;
    apron.visible = jump;
    for (const m of ships) m.visible = false;
    const ship = (a.ship = started ? (old ? ships[0] : lion ? ships[1] : null) : null);
    a.speed = 0;
    a.skiff = null;
    const phase = a.angle * PI * 0.5;
    if (ship) {
      ship.visible = true;
      const port = tag === 'port',
        patch = tag === 'patch',
        rescue = tag === 'rescue',
        moor = jump || tag === 'verdict' || tag === 'duel';
      const fly = max(0, t - 2.5),
        height = burst ? max(0, 41 * fly - 4.905 * fly * fly) : 0;
      const sink = ease((t - 28.65) / 6.38);
      const z = patch
        ? 435 - 7 * t
        : port
          ? 407 - 21 * t
          : tag === 'duel'
            ? 164
            : moor
              ? shipZ
              : snow
                ? 624
                : tag === 'call'
                  ? 620
                  : rescue
                    ? 620 - 6.3 * t
                    : burst
                      ? 213 + 9 * t + 19 * fly
                      : tag === 'return'
                        ? 213 - 11.7 * (1 - u * u)
                        : 213;
      const x = moor ? -44.5 : 15;
      ship.position.set(x, height - (snow ? 32 * sink : 0), z);
      const yaw = lion || tag === 'call' ? PI : moor ? PI / 2 : snow ? 0.4 : 0;
      ship.rotation.set(
        burst
          ? 0.045 * ease((t - 1.88) / 0.62) + 0.53 * ease(fly / 0.63) - 0.86 * ease(fly / 7.7)
          : snow
            ? -0.48 * sink
            : 0,
        yaw,
        snow ? -0.1 - 0.65 * sink : 0,
        'YXZ',
      );
      if (helm) {
        ship.position.x = helm.x;
        ship.position.z = helm.z;
        ship.rotation.y = -helm.h;
        ship.rotation.z -= 0.078 * helm.r;
        a.speed = abs(helm.v);
      }
      const float = floatingPose(
        ship.position.x,
        ship.position.z,
        ship.rotation.y,
        now,
        lion ? 8.7 : 6.3,
      );
      const buoyancy = burst ? 1 - ease(fly / 0.37) : snow ? 1 - sink : 1;
      ship.position.y += buoyancy * float.y;
      ship.rotation.x += float.pitch * buoyancy;
      ship.rotation.z += float.roll * buoyancy;
      ship.updateMatrixWorld(true);
      ship.userData.inv.copy(ship.matrixWorld).invert();
      if (!helm)
        a.speed = port
          ? 21
          : patch
            ? 7
            : burst && fly === 0
              ? 9
              : tag === 'return'
                ? 9 * u
                : rescue
                  ? 6.3
                  : 0;
      function orbit(rad, dist, y, ty, lens) {
        eye.set(x + dist * sin(rad + phase), y, z + dist * cos(rad + phase));
        target.set(x, ty, z);
        fov = lens;
      }
      if (helm) {
        orbit(0.31 - helm.h, 44, 17, 9, 55);
        air = 0.042 + 0.011 * abs(helm.v);
      } else if (patch) {
        orbit(
          2.13 + 0.36 * k,
          19 + 10 * k - 6 * sin(PI * u),
          3.6 + 2.4 * k,
          3.51 + 6.47 * k - 2.86 * sin(PI * u),
          45 + 11 * k,
        );
        target.z -= 2.3 + 0.21 * sin(PI * u);
      } else if (port) {
        orbit(0.62 - 0.48 * k, 39 + 26 * k, 14 + 22 * k, 9 + 11 * k, 58);
        target.z -= 7 + 22 * k;
      } else if (tag === 'verdict') {
        orbit(-0.32 + 0.57 * k, 16 - 5 * k, 3.21, 2.52, 42);
        target.x -= 3.5 - 6 * k;
      } else if (tag === 'duel') {
        orbit(PI + 0.46 - 0.38 * k, 35 + 6 * k, 3.15, 9, 48);
      } else if (rescue) {
        orbit(2.89 - 0.32 * k, 53 - 16 * k, 5.84 - 3.61 * k, 9.4, 45 + 6 * k);
      } else if (snow) {
        const beat = (from, to) => ease((t - from) / (to - from));
        if (t < 4.12) {
          const q = beat(0, 4.12);
          orbit(2.53 - 0.24 * q, 46 - 8 * q, 6.1, 9, 43);
        } else if (t < 8.62) {
          const q = beat(4.12, 8.62);
          orbit(2.15 - 0.22 * q, 24 + 2 * q, 3.35, 4.18, 42);
          target.z -= 2.8;
        } else if (t < 15.82) {
          const q = beat(8.62, 15.82);
          orbit(3.12 + 0.48 * q, 29 - 4 * q, 4.3 + 0.97 * q, 7.93, 42);
          target.x -= 2.8;
          target.z -= 6.41;
        } else if (t < 23.53) {
          const q = beat(15.82, 23.53);
          orbit(2.16 + 0.56 * q, 48 + 16 * q, 12 + 5 * q, 10.8, 41);
        } else if (t < 27.83) {
          const q = beat(23.53, 27.83);
          orbit(3.52 - 0.18 * q, 24 + 2 * q, 5.8, 7.23, 43);
          target.x -= 2.48;
          target.z -= 7.74;
        } else {
          const q = beat(27.83, 36);
          orbit(2.12 + 0.13 * q, 44 + 14 * q, 5.6 - 2.4 * q, 8.1 - 7.21 * sink, 42 + 3 * q);
        }
        air = 0;
      } else if (tag === 'sunny') {
        orbit(1.22 - 0.76 * k, 49 + 5 * k, 8 + 8 * k, 13.73, 48);
      } else if (tag === 'return') {
        orbit(-2.34 - 0.49 * k, 36 - 8 * k, 5.6 - 2.19 * k, 6.3 - 2.41 * k, 49 - 5 * k);
        target.z -= 9 + 6 * k;
      } else if (burst) {
        const swing = ease((t - 1.39) / 6.1),
          blast = ease((t - 2.21) / 1.4);
        const shock = ease((t - 2.3) / 0.21) * Math.exp(-4.6 * fly);
        const build = ease(t / 2.32);
        orbit(
          2 * PI - 2.83 - (PI * 2 - 2.83 - 2.71) * build - 2.1 * swing,
          28 + 11 * build + 29 * blast + 6 * k,
          3.41 + 3.69 * build + height * 0.85 + 13 * k + 0.19 * shock * sin(34 * t),
          3.89 + 2.29 * build + height + 5.22 * blast,
          44 + build + 12 * blast + 4 * shock,
        );
        roll = shock * 0.012 * sin(t * 36) - 0.052 * sin(PI * swing);
        target.z -= 15 - 1.7 * build + 8 * sin(PI * swing) - 13.3 * swing;
        air = 0.11 + 0.87 * ease(fly / 0.57) * (1 - 0.64 * k);
      }
    }
    world.player.hide();
    runner = null;
    if (jump) [fov, roll] = flight(t);
    if (tag === 'wide') {
      const ang = -0.64 + 1.28 * (k * 0.55 + u * 0.45),
        r = 773 - 33 * k;
      eye.set(r * sin(ang), 274 + 127 * k, -402 + r * cos(ang));
      target.set(0, 86, -413);
      fov = 42;
      if (a.angle === 1) {
        eye.set(-53 + 35 * u, 137 - 14 * k, -186 - 10 * u);
        target.set(6 + 12 * u, 117, -222);
        fov = 58;
      }
      if (a.angle === 2) {
        eye.set(-105 + 44 * u, 215 + 21 * k, -269);
        target.set(0, 222 + 6 * k, -402);
        fov = 57;
      }
      if (a.angle === 3) {
        eye.set(-108 + 45 * u, 84 - 14 * k, -79 - 7 * u);
        target.set(-76 + 3 * u, 13 + 3 * k, -142);
        fov = 64;
      }
    }
    if (tour || step || tag === 'robin') {
      // Decelerate over the last 20%. Match both eye and gaze at the exact mooring sample.
      const v = tour ? (u < 0.8 ? u / 0.9 : 1 - (1 - u) ** 2 / 0.36) : 1;
      const p = course.getPointAt(v),
        d = course.getTangentAt(v),
        h = Math.atan2(d.x, d.z);
      a.skiff = {
        p,
        h,
        time: tour ? t : 11 + (step ? t : 7 + t),
        speed: tour ? (course.getLength() / 0.9 / duration) * min(1, (1 - u) * 5) : 0,
      };
      const landing = step ? t : tour ? 0 : 7 + t;
      // Cross in front of the rail, climb on the centreline, clear its upper end before turning.
      const stride = clamp((landing - 1.49) / 5.39);
      const approach = ease(landing / 1.43),
        stroll = ease((landing - 6.44) / 4.05);
      const climb = stride * 0.9 + ease(stride) * 0.1;
      const x = 10.71 + 2.68 * approach - 4.61 * stroll;
      const z =
        -20.89 -
        2.07 * (0.56 * clamp(landing / 1.55) + 0.44 * ease((landing - 0.55) / 1.04)) -
        6.62 * climb -
        1.02 * ease((landing - 6.46) / 1.17) +
        1.89 * ease((landing - 8.32) / 2.17);
      const stepBob =
        0.029 *
        sin((PI * (landing - stairStart)) / stairPeriod) ** 2 *
        ease(landing / 0.53) *
        (1 - ease((landing - 9.55) / 0.95));
      eye.set(x, 1.92 - 0.17 * approach + 3.27 * climb + stepBob, z);
      const look = ease((landing - 5.68) / 2.33),
        reveal = ease((landing - 7.98) / 2.48);
      const bearing = -0.08 - 1.58 * look + 0.86 * reveal;
      target.set(
        x + 10 * sin(bearing),
        eye.y - 1.74 + 1.37 * look + 1.01 * reveal,
        z - 10 * cos(bearing),
      );
      fov = 73;
      if (tour) {
        const board = ease((u - 0.67) / 0.32);
        const bob = floatingPose(p.x, p.z, h, now).y * 0.71 * (1 - board);
        const close = ease((u - 0.31) / 0.34);
        const arm = 6.28 - 5.59 * close;
        eye.set(
          p.x - d.x * arm - (1.63 + 1.06 * sin(PI * u)) * d.z * (1 - close),
          3.11 - 1.19 * close + bob,
          p.z - d.z * arm + (1.63 + 1.06 * sin(PI * u)) * d.x * (1 - close),
        );
        eye.lerp(new T.Vector3(10.71, 1.92, -20.89), ease((u - 0.85) / 0.15));
        const a = h + Math.atan2(sin(0.08 + PI - h), cos(0.08 + PI - h)) * board;
        target.set(
          eye.x + 10 * sin(a) + 1.82 * d.z * (1 - close),
          eye.y - 1.74 + 0.92 * close * (1 - board),
          eye.z + 10 * cos(a) - 1.82 * d.x * (1 - close),
        );
        fov = 65 + 8 * close;
      }
    }
    if (tag === 'yard') {
      eye.set(X - 4.92 + 3.8 * k, 3.32 + 0.037 * sin(t * 15.44) * sin(u * PI), Z + 48 - 12 * u);
      target.set(X, 9.3 - 1.8 * k, Z + 3);
      fov = 48 + 9 * k;
    }
    if (tag === 'hall') {
      eye.set(X - 1.04 + 1.23 * k, 3.17 + 0.37 * k, Z + 2.18 - 3.51 * u);
      target.set(X + 0.48, 5.47 + 0.6 * k, Z - 13);
      fov = 65 + 6 * k;
    }
    if (tag === 'ground') {
      eye.set(X - 31.4 + 4.5 * k, 2.58 + 1.31 * k, Z + 24 + 7 * k);
      target.set(X - 12 + 7 * k, 5.31 + 2.7 * k, Z + 1.86);
      fov = 59;
    }
    if (tag === 'dawn') {
      eye.set(-143 + 121 * u, 222 + 54 * k, -146 - 23 * u);
      target.set(0, 203 + 27 * k, -395);
      fov = 48 + 5 * k;
    }
    if (tag === 'canal') {
      eye.set(1.82 - 1.43 * k, 1.29 + 0.54 * k, -11.7 - 17.5 * u);
      target.set(-1.7, 3.91, -49);
      fov = 70;
    }
    if (tag === 'train') {
      const cars = atlas.express.cars,
        head = cars[0].getWorldPosition(new T.Vector3());
      const d = cars[0].getWorldDirection(new T.Vector3()),
        side = new T.Vector3(-d.z, 0, d.x);
      if (t < 3.65) {
        const q = t / 3.65;
        eye
          .copy(head)
          .addScaledVector(d, 35 - 21 * q)
          .addScaledVector(side, 13 + 13 * q);
        eye.y += 4.65 + 4.8 * q;
        target.copy(head).addScaledVector(d, -4 * q);
        target.y += 6.51;
        fov = 48 + 4 * q;
      } else {
        const tail = cars.at(-1).getWorldPosition(new T.Vector3()),
          q = (t - 3.65) / 4.85;
        target.copy(tail).lerp(head, 0.59 - 0.07 * q);
        target.y += 5;
        eye
          .copy(target)
          .addScaledVector(d, 153 - 86 * q)
          .addScaledVector(side, 106 + 105 * q);
        eye.y += 42 + 28 * q;
        fov = 53;
      }
      scene.fog.density = 0.00158;
    }
    if (tag === 'call') {
      eye.set(27 - 12 * k, 3.3 - 1.7 * k, 445 + 72 * k);
      target.set(4 + 11 * k, 7.4, 620);
      fov = 44 - 8 * k;
      scene.fog.density = 0.008 - 0.004 * k;
      scene.fog.color.set(0x70849c);
    }
    if (!started && (old || lion)) {
      eye.set(25, 12, 250);
      target.set(0, 62, -395);
    }
    atmosphere(
      {
        dawn: 0.26,
        canal: 0.1,
        duel: 0.55,
        return: 0.37,
        yard: 0.28,
        hall: 0.28,
        ground: 0.32,
        verdict: 0.18,
        sunny: 0.19,
        burst: 0.22,
      }[tag] || 0,
    );
    world.grade.value = { duel: 1, train: 0.12, call: 0.78, rescue: 0.65, snow: 0.18 }[tag] || 0;
    if (tag === 'call') scene.fog.color.set(0x8295ac);
    world.winter.value = snow ? 1 : 0;
    if (snow) scene.fog.color.set(0xc1bdcf);
    world.dissolve.value = snow ? ease((t - 35.23) / 1.77) : tag === 'dawn' ? 1 - ease(t / 1.32) : 0;
    const flame = snow ? ease((t + 1.93) / 5.1) * (1 - ease((t - 28.19) / 5.41)) : 0;
    if (started) ships[0].userData.heat.value = flame * (0.95 + 0.05 * sin(9 * t));
    world.sea.material.uniforms.blaze.value = flame;

    const dist = helm ? 0 : dt * (keys.has('ShiftLeft') ? 23 : 5.3);
    a.yaw += dt * 0.94 * go('ArrowLeft', 'ArrowRight');
    a.pitch = clamp(a.pitch + dt * 0.75 * go('ArrowUp', 'ArrowDown'), -1.36, 1.36);
    cam.position.copy(eye);
    cam.lookAt(target);
    cam.rotation.reorder('YXZ');
    cam.rotation.y += a.yaw;
    cam.rotation.x += a.pitch;
    if (step) cam.rotation.x -= 0.29 * ease(t / 0.86) * (1 - ease((t - 1.57) / 1.45));
    cam.rotation.z = roll;
    cam.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    a.offset.addScaledVector(forward, dist * go('KeyW', 'KeyS'));
    a.offset.addScaledVector(forward.cross(cam.up), dist * go('KeyD', 'KeyA'));
    a.offset.y += dist * go('KeyE', 'KeyQ');
    cam.position.add(a.offset);
    cam.position.y = max(0.56, cam.position.y);
    cam.fov = clamp(fov + a.zoom + (cam.aspect < 1.3 ? 13 : 0), 23, 102);
    cam.updateProjectionMatrix();
    clouds.position.copy(cam.position);
    clouds.material.uniforms.time.value = now;
    if (step || tag === 'yard' || tag === 'robin') {
      const walking =
        tag === 'robin' ? 1 - ease((t - 2.53) / 0.97) : step ? ease(t / 0.72) : sin(u * PI);
      world.player.walk(
        scene,
        cam,
        t,
        walking * 1.6,
        1,
        false,
        step
          ? (t - stairStart) / stairPeriod
          : tag === 'robin'
            ? (7 - stairStart) / stairPeriod + t / 0.407
            : (t - 0.59) / 0.407,
        0,
        step ? 0.52 * (1 - ease((t - 6.4) / 0.6)) : 0,
      );
    }
    if (runner && !runner.third && a.angle !== 3 && runner.tuck < 0.995)
      world.player.walk(scene, cam, t, 1.32 * runner.strength, 1, true, runner.beat, runner.tuck);
    if (runner && !runner.third && a.angle !== 3 && runner.lift > 0.001)
      world.player.balance(scene, cam, t, runner.lift);
    effects(tag, t, ship, renderer, cam);
    wind.sync(a, previousTime, air);
    mix.sync(dt);
    const line = showNotes && notes[id].find(([s, e]) => s <= t && t < e)?.[2];
    caption.hidden = !line || !box.hidden;
    if (line && caption.textContent !== line) caption.textContent = line;
    if (!box.hidden) {
      status.textContent =
        (!started ? '装载船模…' : helm ? '掌舵' : a.playing ? '播放中' : '定机位') +
        '　' +
        t.toFixed(1) +
        ' / ' +
        duration +
        ' s　' +
        a.rate.toFixed(1) +
        '×' +
        (jump ? '　' + a.n + ' 跃 · ' + a.level : '') +
        '　' +
        (a.sound ? '风声 ' + Math.round(100 * a.wind) + '%' : '音效关');
      document.getElementById('scrub').value = u * 1000;
    }
    world.paint(river, a);
    if (t >= duration && a.playing) {
      if (a.auto && id < parts.length - 1) take(id + 1, true);
      else {
        a.playing = false;
        a.auto = false;
        wind.silence();
        mix.pause();
      }
    }
  }
  a.wake = (boats, tracks) => {
    if (a.skiff) {
      const b = boats.data[0],
        { p, h, speed } = a.skiff,
        q = b.vessel;
      q.visible = true;
      b.person.visible = false;
      q.children.slice(-2).forEach((v) => (v.visible = false));
      q.scale.setScalar(1);
      floatBoat(q, p.x, p.z, h, a.clock, 1, speed, 0.1 * sin(a.t));
      swim(b, a.clock, speed, 0.1 * sin(a.t));
      boats.vectors[0].set(p.x, p.z, sin(h), cos(h));
      boats.motion[0].set(1, speed, sin(b.beat), cos(b.beat));
      // Reconstruct the actual route, including deceleration, even on seek.
      let distance = 0;
      for (let j = 0; j < 8; j++) {
        const sec = 0.34 * j,
          u = min(1, (a.skiff.time - sec) / 11);
        const v = u < 0.8 ? u / 0.9 : 1 - (1 - u) ** 2 / 0.36;
        const pos = course.getPointAt(max(0, v));
        pos.addScaledVector(course.getTangentAt(max(0, v)), min(0, v) * course.getLength() - 1.24);
        if (j) distance += Math.hypot(pos.x - tracks[j - 1].x, pos.z - tracks[j - 1].y);
        tracks[j].set(pos.x, pos.z, distance, sec);
      }
      return;
    }
    if (!a.ship || abs(a.ship.position.y) > 2.26) return;
    const m = a.ship,
      p = m.position,
      d = -cos(m.rotation.y),
      x = -sin(m.rotation.y),
      s = ['sunny', 'burst', 'return'].includes(cuts[a.id][0]) ? 6.8 : 4.56;
    boats.vectors[0].set(p.x, p.z, x, d);
    boats.motion[0].set(s, a.speed * 0.28, 0, 0);
    for (let j = 0; j < 8; j++) {
      const length = j * 0.31 * a.speed;
      tracks[j].set(p.x - x * (1.81 * s + length), p.z - d * (1.81 * s + length), length / s, 0.31 * j);
    }
  };
  function play(auto = false) {
    wind.enable();
    mix.enable();
    a.helm = null;
    if (a.t >= runtime(a.id)) a.t = 0;
    a.playing = auto || !a.playing;
    if (a.id === 0 && a.t === 0 && !auto) a.auto = false;
    if (auto) a.auto = true;
    if (!a.playing) mix.pause();
    else mix.sync(0);
  }
  function key(code) {
    if (/^Digit[0-9]$/.test(code)) {
      a.auto = false;
      take((+code.slice(-1) || 10) - 1);
      return;
    }
    switch (code) {
      case 'KeyB':
        if (!a.flight) break;
        a.t = marks(a.n)[a.n - 2] - 0.84;
        a.auto = false;
        a.playing = false;
        wind.silence();

        display(false);
        play();
        break;
      case 'Enter':
        display(false);
        play(true);
        break;
      case 'Space':
        play();
        break;
      case 'PageUp':
      case 'PageDown':
        a.auto = false;
        take(clamp(a.id + (code === 'PageUp' ? -1 : 1), 0, parts.length - 1));
        break;
      case 'KeyT':
        showNotes = !showNotes;
        noteSwitch.textContent = '送别字幕 ' + (showNotes ? '开' : '关') + ' T';
        break;
      case 'KeyH':
        display(box.hidden);
        break;
      case 'KeyR':
        take(a.id);
        break;
      case 'KeyK':
        if (['port', 'sunny', 'patch'].includes(cuts[a.id][0]) && a.ship) {
          wind.enable();
          a.playing = a.auto = false;
          mix.pause();
          a.helm = a.helm
            ? null
            : { x: a.ship.position.x, z: a.ship.position.z, h: -a.ship.rotation.y, v: 0, r: 0 };
          a.angle = a.yaw = a.pitch = 0;
          a.offset.set(0, 0, 0);
        }
        break;
      case 'KeyC':
        a.angle = (a.angle + 1) % 4;
        if (a.id === 2) sideview.textContent = nextTour[a.angle];
        if (a.flight)
          sideview.textContent = ['跟拍玩家 C', '第一视角 C', '侧拍五层 C', '自动切镜 C'][a.angle];
        break;
      case 'KeyN':
        a.sound = !a.sound;
        if (!a.sound) wind.silence();
        break;
      case 'BracketLeft':
        a.rate = clamp(a.rate - 0.1, 0.4, 2);
        break;
      case 'BracketRight':
        a.rate = clamp(a.rate + 0.1, 0.4, 2);
        break;
      case 'KeyJ':
        if (!a.flight) break;
        a.n = { 4: 3, 3: 2, 2: 4 }[a.n];
        take(a.id);
        break;
      case 'Minus':
        a.wind = clamp(a.wind - 0.125, 0, 1.5);
        break;
      case 'Equal':
        a.wind = clamp(a.wind + 0.125, 0, 1.5);
        break;
      case 'Comma':
      case 'Period':
        a.playing = false;
        a.t = clamp(a.t + (code === 'Comma' ? -0.25 : 0.25), 0, runtime(a.id));
        break;
      default:
        a.keys.add(code);
    }
  }
  const canvas = renderer.domElement;
  function bind(name, fn) {
    canvas.addEventListener(
      name,
      (e) => {
        if (!a.on) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        fn(e);
      },
      { capture: true, passive: false },
    );
  }
  bind('pointerdown', (e) => {
    drag = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
  });
  bind('pointermove', (e) => {
    if (drag) {
      a.yaw -= (e.clientX - drag[0]) * 0.004;
      a.pitch -= (e.clientY - drag[1]) * 0.0037;
      drag = [e.clientX, e.clientY];
    }
  });
  bind('lostpointercapture', () => (drag = null));
  bind('dblclick', () => {
    a.offset.set(0, 0, 0);
    a.yaw = a.pitch = a.zoom = 0;
  });
  bind('wheel', (e) => (a.zoom = clamp(a.zoom + e.deltaY * 0.025, -40, 37)));
  document.getElementById('recordAll').onclick = () => {
    take(0);
    key('Enter');
  };
  document.getElementById('continue').onclick = () => key('Enter');
  document.getElementById('highlight').onclick = () => key('KeyB');
  document.getElementById('oneShot').onclick = () => {
    display(false);
    a.auto = false;
    if (!a.playing) play();
  };
  document.getElementById('scrub').oninput = (e) => {
    a.playing = false;
    a.t = (runtime(a.id) * e.target.value) / 1000;
    mix.pause();
    wind.silence();
  };
  return Object.assign(a, {
    fleet: () => ships,
    effects,
    atmosphere,
    ready,
    start,
    stop,
    draw,
    key,
    take,
    total: parts.length,
    index,
    hold() {
      a.keys.clear();
      a.playing = false;
      wind.silence();
      mix.pause();
    },
  });
}
