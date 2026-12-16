import { waterImpact } from './splash34.js';
import * as T from 'three';
import { floatingPose, floatBoat } from './lagoon.js';
import { repair, onPier, coachGap, changeCar, roomAt, cabinFloor, seatAt } from './meetings.js';
import { berthNear, inMarket, berths, yardX, yardZ } from './plan.js';
import { instruments } from './instruments.js';
import { embers } from './embers.js';
import { marks } from './flight-path.js';
import { clearance } from './river.js';
import { callBlue, follow, boardingView } from './recall.js';
import { finds } from './reef.js';

import { streetSound } from './street-sound.js';
const originalBank = LIVE_AUDIO;
const bank = { ...originalBank, touchdown: WAVE34 };
const { PI, sin, cos, min, max, abs, exp } = Math,
  clamp = (x, l = 0, h = 1) => max(l, min(h, x)),
  ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  V = (...x) => new T.Vector3(...x);
function soundFX() {
  let active = [],
    mute = false,
    paused = false;
  function play(k, volume = 0.4, loop = false) {
    if (!bank[k] || ((mute || paused) && !loop)) return;
    const a = new Audio('data:audio/mpeg;base64,' + bank[k]);
    a.volume = volume;
    a.loop = loop;
    active = active.filter((x) => !x.ended);
    active.push(a);
    if (!mute && !paused) a.play().catch(() => {});
    return a;
  }
  function stop() {
    active.forEach((a) => a.pause());
    active = [];
  }
  function refresh() {
    for (const a of active)
      if (!a.ended) {
        if (mute || paused) a.pause();
        else a.play().catch(() => {});
      }
  }
  return {
    play,
    stop,
    hold(value) {
      paused = value;
      refresh();
    },
    toggle() {
      mute = !mute;
      refresh();
    },
    get muted() {
      return mute;
    },
  };
}
export function playable(api) {
  const { world: w, atlas, river: b, clouds, keys, cine: c } = api;
  const { scene, camera: cam, renderer, player, sea } = w,
    uni = sea.material.uniforms;
  const splash = waterImpact(scene, uni);
  const hud = instruments(),
    fire = embers(scene),
    fx = soundFX();
  const roofMarks = marks(4).slice(1, -1),
    journal = new Set();
  const meet = (...names) => names.forEach((n) => journal.add(n));
  const collected = new Set(),
    soundscape = streetSound();
  let s = { mode: 0 },
    drag = null,
    held = new Set(),
    total = 0,
    pressTime = {},
    wasPaused = false;
  const down = (k) => (held.has(k) ? 1 : 0);
  const steer = () => down('KeyD') - down('KeyA') + down('ArrowRight') - down('ArrowLeft');
  const thrust = () => down('KeyW') - down('KeyS') + down('ArrowUp') - down('ArrowDown');
  function clear() {
    keys.clear();
    held.clear();
    pressTime = {};
    drag = null;
    s.spooling = false;
    s.lighting = false;
    s.charging = false;
    s.power = 0;
  }
  const blur = () => {
    clear();
  };
  function enter(mode, workshop = false) {
    if (!mode) return;
    splash.reset();
    api.underwater(false);
    b.diver = null;
    if (w.torch) w.torch.visible = false;
    soundscape.leave();
    clear();
    w.winter.value = 0;
    w.grade.value = 0;
    w.dissolve.value = 0;
    uni.blaze.value = 0;
    uni.blastAge.value = -1;
    atlas.express.cabin(mode === 5);
    cam.near = mode === 5 ? 0.052 : 0.19;
    api.quiet(fx.muted || mode >= 4);
    fx.stop();
    fx.hold(false);
    fire.off();
    c.stop();
    c.live = true;
    c.sound = false;
    s = {
      mode,
      link: 0,
      primed: false,
      plant: false,
      combo: 1,
      time: 0,
      power: 0,
      yaw: 0,
      pitch: 0,
      view: 0,
      speed: 0,
      dir: 0,
      talk: '',
      talkEnd: 0,
      speaker: '',
      notice: '',
      end: 0,
      rail: -0.65,
      board: -1,
      along: -9.595,
      seat: 0,
      seated: false,
      footstep: 0,
      truck: 0,
      burn: -1,
      approach: 0,
      x: -30,
      z: 216,
      h: 2.18,
      v: 0,
      r: 0,
      air: -1,
      blast: V(),
      boost: 0,
      paused: false,
    };
    api.select(7);
    api.prepare(7, 0, 0);
    player.state.third = false;
    atlas.bubble.show(false);
    if (mode === 1) {
      const q = berths.find((v) => v.id === '花窗码头');
      for (const i of [3, 4]) b.fleet[i].phase -= 0.125;
      b.place(q.bx, q.bz, 0.064);
      b.foot = { berth: q, o: null, x: -12.09, z: -31.54, y: 0.556, h: 1.255, v: 0 };
      api.prepare(5.45, 1.255, 0.074);
    }
    if (mode === 2 && workshop) {
      const dock = berths.find((x) => x.id === '拆船码头');
      b.place(dock.bx, dock.bz, 0);
      b.landing();
      Object.assign(b.foot, { x: yardX + 0.1, z: yardZ + 18.2, y: repair.y, h: 0 });
      s.workshop = true;
      api.prepare(7, 0, 0.385);
    } else if (mode === 2) {
      b.place(12.28, -12.9, 0);
      api.prepare(6.8, 0, 0.09);
    }
    if (mode === 3) {
      api.marketGate();
      api.prepare(7, 0, 0.304);
    }
    if (mode === 8) {
      s.spin = 0.54;
      s.range = 1152;
      s.elev = 355.91;
    }
    if (mode >= 4) {
      c.start([6, 12, 15, 20, 2, 12][mode - 4], true);
      if (mode === 4) {
        c.playing = false;
        c.auto = false;
        s.waiting = true;
      }
      if (mode === 6) fx.play('sea', 0.23, true);
      if (mode === 7) s.surf = fx.play('wake', 0.28, true);
    }
    w.player.hide();
    renderer.shadowMap.needsUpdate = true;
  }
  function say(msg, d = 1.4) {
    s.notice = msg;
    s.end = s.time + d;
  }
  function talk(name, line, len = 2.0) {
    meet(name);
    s.speaker = name;
    s.talk = line;
    s.talkEnd = s.time + len;
  }
  function hit(k) {
    const n = s.mode;
    if (k === 'KeyR') {
      enter(n, onPier(b.foot) && n === 2);
      return;
    }
    if (k === 'Digit0') return enter(2, true);
    if (k === 'KeyJ' && !s.paused) {
      hud.trim();
      return;
    }
    if (k === 'KeyH' && !s.paused) {
      hud.toggle();
      return;
    }
    if (k === 'KeyN') {
      fx.toggle();
      api.quiet(fx.muted || n >= 4 || s.paused);
      if (!s.paused && n < 4 && !fx.muted) api.audio();
      say(fx.muted ? '环境音已关' : '环境音已开');
      return;
    }
    if (k === 'KeyP' || k === 'Escape') {
      s.paused = !s.paused;
      s.cursor = n;
      s.menuTime = 0;
      clear();
      fx.hold(s.paused);
      api.quiet(s.paused || fx.muted || n >= 4);
      if (!s.paused && n < 4 && !fx.muted) api.audio();
      return;
    }
    if (k === 'KeyM') return enter(n === 8 ? 1 : 8);
    if (/^Digit[1-9]$/.test(k)) return enter(+k.slice(-1));
    if (s.paused) {
      const i = s.cursor - 1,
        col = i % 3,
        row = Math.floor(i / 3);
      if (k === 'ArrowUp' || k === 'ArrowDown')
        s.cursor = 1 + col + 3 * ((row + (k === 'ArrowDown' ? 1 : 2)) % 3);
      if (k === 'ArrowLeft' || k === 'ArrowRight')
        s.cursor = 1 + row * 3 + ((col + (k === 'ArrowRight' ? 1 : 2)) % 3);
      if (k === 'Enter') enter(s.cursor);
      return;
    }
    if (k === 'Enter') return enter((n % 9) + 1);
    if (k === 'KeyY') return enter(3);
    if (k === 'KeyL') return enter(4);
    if (n <= 3 && b.foot && k === 'Space') return;
    if (k === 'KeyX' && n === 1 && !s.dive && !b.foot) {
      if (api.values().view !== 0) {
        api.changeView();
        if (api.values().view !== 0) api.changeView();
      }
      s.sideView = !s.sideView;
      return;
    }
    if (k === 'KeyC' && !s.dive) {
      s.sideView = false;
      if (n < 4 && !b.foot) {
        api.changeView();
        if (api.values().view === 2) api.changeView();
      }
      if (n === 3 || (n <= 2 && onPier(b.foot))) s.view = 1 - s.view;

      if (n === 7 || (n === 5 && s.board > 2.96)) {
        s.view = n === 5 ? (s.view + 1) % 4 : s.view === 2 ? 0 : 2;
        s.yaw = 0;
        s.pitch = 0;
      }
    }
    if (n <= 3 && k === 'KeyU' && b.foot) {
      const near = berthNear(b.foot);
      if (!near.ready) return say('沿水岸走到石阶下水');
      if (!b.landing()) return;
      if (n === 3) {
        s.mode = 2;
        atlas.bubble.show(false);
      }
    }
    if (s.mode <= 2 && k === 'KeyU' && !b.foot && !s.dive) {
      const p = b.player;
      s.sideView = false;
      p.speed = p.turn = 0;
      const toward = { x: p.x + sin(p.h) * 2.66, z: p.z - cos(p.h) * 2.66 };
      const free = openWater(toward, 0.51);
      b.diver = s.dive = {
        x: free ? toward.x : p.x,
        y: free ? 1.48 : -2.01,
        z: free ? toward.z : p.z,
        h: p.h,
        speed: Math.max(0, s.speed || 0) * 0.62,
        pitch: -0.072,
        entry: free ? 0 : 1,
      };
      if (free && api.values().view === 1) {
        s.dive.depart = {
          x: cam.position.x,
          z: cam.position.z,
          y: cam.position.y,
          pitch: cam.rotation.x,
          h: -cam.rotation.y,
          fov: cam.fov,
        };
      }
      s.picked = collected.size;
      s.marks = finds;
      cam.near = 0.062;
      w.scene.userData.reef.resolve(b.diver);
      s.notice = '';
      return;
    }
    if (s.dive) {
      const d = s.dive;
      if (
        d.call &&
        !d.call.mount &&
        [
          'KeyQ',
          'KeyW',
          'KeyS',
          'KeyA',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
        ].includes(k)
      )
        d.call = null;
      if (k === 'KeyF' && s.focus) {
        collected.add(s.focus);
        s.picked = collected.size;
        say(s.focus + '   ' + collected.size + ' / 3', 1.8);
      }
      if (k === 'KeyU' || k === 'KeyE') {
        if (d.entry < 1 || d.y < 0.69) {
          say('空格  先浮出水面', 1.24);
          return;
        }
        if (d.call) {
          if (d.call.mount) return;
          if (k === 'KeyU') {
            d.call = null;
            s.notice = '';
            return;
          }
          if (!d.call.ready) return;
          Object.assign(d.call, { mount: 0.00001, sx: d.x, sz: d.z, fov: cam.fov });
          fx.play('cloth', 0.24);
          s.notice = '';
          return;
        }
        if (k === 'KeyU') {
          if (!callBlue(d, openWater)) say('游到开阔水面再呼唤布鲁');
          else {
            s.notice = '';
            s.focus = '';
            fx.play('surge', 0.18);
          }
          return;
        }
        if (!berthNear(d).ready) return;
        b.place(d.x, d.z, d.h);
        s.dive = b.diver = null;
        cam.near = 0.19;
        api.prepare(6.21, d.h, 0.08);
        if (b.landing() && b.foot?.o?.id === 12) s.mode = 3;
      }
      return;
    }
    if (n === 8 && k === 'KeyE') {
      const h = s.spin;
      enter(1);
      for (let r = 486; r < 738; r += 4) {
        const x = r * sin(h),
          z = r * cos(h) - 430;
        if (!openWater({ x, z }, 3.18)) continue;
        b.place(x, z, -h);
        api.prepare(6.46, -h, 0.09);
        return;
      }
      return;
    }
    if (n === 9 && k === 'KeyE') {
      enter(4);
      held.add(k);
      s.charging = true;
      return;
    }
    if (n === 3 && k === 'KeyE' && b.foot && berthNear(b.foot).ready) {
      if (b.landing()) {
        s.mode = 2;
        api.prepare(6.5, b.player.h, 0.106);
        atlas.bubble.show(false);
      }
      return;
    }
    if (n === 3 && k === 'KeyF') {
      enter(9);
      return;
    }
    if (n <= 3) {
      if (n === 3 && k === 'KeyE') {
        s.charging = true;
        return;
      }
      if (k === 'KeyE' && n !== 3) {
        if (b.foot?.berth.id === '花窗码头' && berthNear(b.foot).ready) {
          s.stepOff = { eye: cam.position.clone(), rot: cam.quaternion.clone(), fov: cam.fov };
          s.launchAt = s.time;
          b.place(b.player.x, b.player.z, b.player.h);
          api.prepare(5.45, b.player.h, 0);
          api.changeView();
          fx.play('cloth', 0.19);
          return;
        }
        let walk = !!b.foot;
        api.action();
        if (!walk && b.foot) {
          if (b.foot.o?.id === 12) s.mode = 3;
          say('已靠岸 · ' + b.foot.berth.id, 0.78);
        } else if (!walk) say('靠近台阶，按空格停稳');
      }
    }
    if (n === 4 && k === 'KeyE') {
      if (s.waiting) s.charging = true;
      else if (s.plant) {
        c.playing = true;
        s.plant = false;
        s.combo = 1;
        s.link++;
        fx.play('air', 0.21);
      } else if (roofMarks[s.link] - c.t <= 1.27) s.primed = true;
    }
    if (n === 5 && k === 'KeyE') {
      if (s.board < 0) {
        s.board = 0;
        fx.play('door', 0.34);
      } else if (s.view !== 0) {
        s.view = 0;
        s.yaw = s.pitch = 0;
      } else if (s.board > 2.96 && roomAt(s.along).bench) {
        s.seated = !s.seated;
        s.yaw = s.pitch = 0;
        if (s.seated) {
          s.bench = seatAt(s.along);
          s.gaze = 0;
        }
        fx.play('cloth', 0.25);
      } else if (s.board > 2.96) say('沿过道走到座椅旁再坐下');
    }
    if (n === 6 && k === 'KeyE' && s.burn < 0) {
      if (s.approach < 0.98) return say('再靠近些');
      s.lighting = true;
    }
    if (n === 7 && k === 'Space' && s.air < 0) {
      s.spooling = true;
      fx.play('thrust', 0.45);
    }
  }
  function release(k) {
    if (k === 'KeyE' && s.charging) {
      s.charging = false;
      s.power = 0;
    }
    if (k === 'KeyE' && s.lighting) {
      s.lighting = false;
      s.power = 0;
    }
    if (k === 'Space' && s.spooling) {
      s.spooling = false;
      if (s.power < 0.45) {
        say('蓄力不足，再按久一点');
        s.power = 0;
        return;
      }
      s.landed = undefined;
      s.air = 0;
      if (s.surf) s.surf.volume = 0;
      s.boost = s.power;
      s.power = 0;
      s.blast.set(s.x, 0, s.z);
      s.launch = s.h;
      uni.sourceWake.value.set(s.x, s.z);
      fx.play('jet', 0.74);
      fx.play('surge', 0.4);
    }
  }
  addEventListener(
    'keydown',
    (e) => {
      if (!s.mode || e.ctrlKey || e.metaKey || e.altKey || e.code.startsWith('F')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (!s.paused && s.mode < 4 && !fx.muted && e.code !== 'KeyN') api.audio();
      held.add(e.code);
      pressTime[e.code] = total;
      keys.add(e.code);
      hit(e.code);
    },
    true,
  );
  addEventListener(
    'keyup',
    (e) => {
      if (!s.mode) return;
      keys.delete(e.code);
      held.delete(e.code);
      release(e.code);
    },
    true,
  );
  addEventListener('blur', blur);
  const canvas = renderer.domElement;
  const touchKeys = new Map();
  for (const type of ['pointerdown', 'pointerup', 'pointercancel'])
    addEventListener(
      type,
      (e) => {
        if (!s.mode) return;
        if (type === 'pointerdown') {
          const code = hud.hit(e.clientX, e.clientY);
          if (!code) return;
          touchKeys.set(e.pointerId, code);
          canvas.setPointerCapture(e.pointerId);
        }
        const code = touchKeys.get(e.pointerId);
        if (!code) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        window.dispatchEvent(new KeyboardEvent(type === 'pointerdown' ? 'keydown' : 'keyup', { code }));
        if (type !== 'pointerdown') touchKeys.delete(e.pointerId);
      },
      true,
    );
  addEventListener(
    'pointerdown',
    (e) => {
      if (!s.paused && (s.mode >= 5 || s.dive)) {
        drag = [e.clientX, e.clientY];
        canvas.setPointerCapture(e.pointerId);
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  addEventListener(
    'pointermove',
    (e) => {
      if (!drag) return;
      if (s.dive) {
        if (s.dive.call) return;
        s.dive.h += (e.clientX - drag[0]) * 0.004;
        s.dive.pitch = clamp(s.dive.pitch - (e.clientY - drag[1]) * 0.004, -1.27, 1.32);
        drag = [e.clientX, e.clientY];
        e.stopImmediatePropagation();
        return;
      }
      s.yaw -= (e.clientX - drag[0]) * 0.004;
      s.pitch = clamp(s.pitch - (e.clientY - drag[1]) * 0.003, -0.8, 0.8);
      drag = [e.clientX, e.clientY];
      e.stopImmediatePropagation();
    },
    true,
  );
  addEventListener('pointerup', () => (drag = null), true);
  canvas.addEventListener('lostpointercapture', () => (drag = null));
  function lens(eye, focus, fov, roll = 0) {
    cam.position.copy(eye);
    cam.lookAt(focus);
    cam.rotation.reorder('YXZ');
    cam.rotation.y += s.yaw;
    cam.rotation.x += s.pitch;
    cam.rotation.z += roll;
    cam.fov = fov + (cam.aspect < 1.3 ? 12 : 0);
    cam.updateProjectionMatrix();
  }
  function setShip(obj, x, y, z, angle, pitch, bank, float = 1) {
    const pose = floatingPose(x, z, angle, s.time, 7);
    obj.visible = true;
    c.ship = obj;
    obj.position.set(x, y + float * pose.y, z);
    obj.rotation.set(pitch + float * pose.pitch, angle, bank + float * pose.roll, 'YXZ');
    obj.updateMatrixWorld(true);
    obj.userData.inv.copy(obj.matrixWorld).invert();
  }
  const local = (o, ...xyz) => V(...xyz).applyMatrix4(o.matrixWorld);
  function stand(o, x, y, z, h, step = 0, stride = 0, fp = false) {
    const p = local(o, x, y + player.hip() - 0.016, z);
    player.move(scene, p, o.rotation.y + h, 1, step, 0, 0, !fp, 0, stride);
    player.actor.quaternion
      .copy(o.quaternion)
      .multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), h));
    player.actor.updateMatrixWorld(true);
  }
  function panorama(dt) {
    const response = -Math.expm1(-dt * 3.5);
    s.orbitRate =
      (s.orbitRate || 0) +
      (steer() * (down('ShiftLeft') ? 0.55 : 0.145) - (s.orbitRate || 0)) * response;
    s.dolly = (s.dolly || 0) + (thrust() - (s.dolly || 0)) * response;
    s.spin += dt * s.orbitRate;
    s.range = clamp(s.range - s.dolly * dt * 102, 485, 1580);
    s.elev = clamp(122 + (s.range - 813) * 0.69, 52, 679);
    atlas.seaLevel({ x: 0, z: 501, h: 0, speed: 0 }, s.time, true, s.time);
    lens(V(s.range * sin(s.spin), s.elev, -413 + s.range * cos(s.spin)), V(0, 129, -398), 39.5);
    s.status = '水之都全景';
    s.speed = 0;
    s.task = s.time < 1 ? 'D  环绕水城' : s.time < 2.5 ? 'W  拉近视野' : 'E  在此探索';
    scene.fog.density = 0.00042;
    c.atmosphere(0.07);
    clouds.material.uniforms.storm.value = 0;
  }
  function ride(dt) {
    const { express } = atlas,
      coach = express.coach;
    const boarding = s.board >= 0;
    if (boarding) {
      s.board += dt;
      s.rail += dt * 0.84 * ease((s.board - 7.45) / 3.12);
      if (s.board > 2.96) {
        const last = s.along,
          prev = s.footstep;
        const targetV =
          !s.seated && !s.seat && s.view === 0 ? thrust() * (down('ShiftLeft') ? 3.65 : 1.56) : 0;
        s.walkV = (s.walkV || 0) + (targetV - (s.walkV || 0)) * (1 - exp(-dt * 10.8));
        if (!s.seat && !s.seated) s.along = clamp(s.along + s.walkV * dt, -9.595, coachGap + 5.39);
        s.footstep += abs(s.along - last) / 0.74;
        if (Math.floor(prev) !== Math.floor(s.footstep)) fx.play('foot', 0.14);
        s.yaw -= steer() * dt * 1.17;
        s.seat = clamp(s.seat + ((s.seated ? 1 : -1) * dt) / 2.18);
        if (s.seated && s.seat > 0.72) s.gaze = clamp(s.gaze + dt / 2.22);
      }
      if (s.board >= 2.49 && s.board - dt < 2.49) fx.play('land', 0.2);
      if (s.board >= 7.91 && s.board - dt < 7.91) {
        fx.play('whistle', 0.27);
        fx.play('rail', 0.32, true);
      }
    }
    atlas.seaLevel({ x: 0, z: 500, h: 0, speed: 0 }, s.time, true, s.rail);
    coach.slide(
      ease(s.board / 0.77) * (1 - ease((s.board - 2.9) / 0.78)),
      ease(s.board / 0.77) * (1 - ease((s.along + 5.2) / 1.2)),
    );
    const r = roomAt(s.along),
      car = express.cars[3],
      cab = coach.body;
    const opening = ease((4.8 - abs(s.along - changeCar)) / 1.57);
    if (!s.connector && opening > 0) fx.play('door', 0.16);
    s.connector = opening > 0;
    coach.gangway(opening);
    car.updateWorldMatrix(true, true);
    express.cars[2].updateWorldMatrix(true, true);
    const mix = ease((s.along - changeCar + 1.2) / 2.4);
    function pt(x, y, z) {
      const a = local(cab, x, y, z);
      return mix ? a.lerp(local(coach.other, -x, y, coachGap - z), mix) : a;
    }
    const d = car.getWorldDirection(V()).normalize(),
      side = V(d.z, 0, -d.x);
    if (!s.start) {
      s.start = pt(-8.58, 0, 2.4);
      s.face = Math.atan2(d.x, d.z);
    }
    const o = c.fleet()[0];
    setShip(o, s.start.x, 0.12, s.start.z, s.face, 0, 0, 0.15);
    o.userData.heat.value = 0;
    const q = ease((s.board - 0.43) / 2.26),
      turn = ease((s.board - 1.53) / 1.65),
      sit = ease(s.seat);
    const z = s.along;
    player.hide();
    s.seatPose = null;
    const occupied = r.back ? coach.other : cab;
    const bench = s.bench;
    if (s.seat >= 1 && bench) {
      s.seatPose = player.sit(occupied, s.time, bench.x, bench.z, s.yaw);
    }
    if (s.view === 0) {
      if (s.seat > 0 && bench) {
        const here = (...v) => local(occupied, ...v);
        const shift = ease((s.seat - 0.23) / 0.48),
          lower = ease((s.seat - 0.69) / 0.31);
        const target = s.seatPose?.eye ?? [bench.x + 0.098, 0.46244, bench.z - 0.18745];
        const gap = bench.z - 0.63;
        const x = target[0] * shift,
          y = cabinFloor + 1.596 + (target[1] - cabinFloor - 1.596) * lower;
        const depth = r.localZ + (gap - r.localZ) * ease(s.seat / 0.28) + (target[2] - gap) * lower;
        const gaze = ease(s.gaze);
        const theta =
          (r.back ? PI : 0) * (1 - sit) +
          1.61 * ease(s.seat / 0.91) +
          0.25 * ease((s.seat - 0.13) / 0.57) * (1 - gaze);
        lens(
          here(x, y, depth),
          here(x + sin(theta), y - 0.077 - 0.158 * sit * (1 - gaze), depth + cos(theta)),
          67 + sit * 9,
        );
      } else {
        const x = -4.14 * (1 - q),
          y = cabinFloor + 1.596 - 0.24 * (1 - ease((q - 0.15) / 0.64)),
          angle = PI * 0.5 * (1 - turn);
        lens(pt(x, y, z), pt(x + sin(angle), y - 0.077, z + cos(angle)), 67);
      }
    } else if (s.view === 1) {
      const a = car.getWorldPosition(V());
      lens(
        a
          .clone()
          .addScaledVector(side, -19)
          .addScaledVector(d, 19)
          .add(V(0, 6.3, 0)),
        a
          .clone()
          .addScaledVector(d, 4)
          .add(V(0, 2.5, 0)),
        60,
      );
    } else if (s.view === 2) {
      const engine = express.cars[0],
        p = engine.getWorldPosition(V()),
        front = engine.getWorldDirection(V()),
        n = V(front.z, 0, -front.x);
      lens(
        p
          .clone()
          .addScaledVector(n, -9)
          .addScaledVector(front, 16)
          .add(V(0, 3.6, 0)),
        p
          .clone()
          .addScaledVector(front, -3)
          .add(V(0, 2.56, 0)),
        53,
      );
    } else {
      const eye = pt(0, 3.09, z);
      lens(
        eye,
        eye
          .clone()
          .addScaledVector(d, 8)
          .addScaledVector(side, -10)
          .add(V(0, -0.36, 0)),
        76,
      );
    }
    s.speed = express.velocity * 2.4 * 0.84 * ease((s.board - 7.45) / 3.12);
    s.dir = s.face;
    s.status = !boarding
      ? '海上列车 · 候车'
      : s.board < 2.96
        ? '正在上车'
        : s.view === 1
          ? '海上列车 · 跟车'
          : s.view === 2
            ? '海上列车 · 车头'
            : s.view === 3
              ? '海上列车 · 车顶'
              : abs(s.along - changeCar) < 1.8
                ? '车厢连接处'
                : r.number + (s.seated ? ' · 靠窗' : ' · 过道');
    s.task = !boarding
      ? 'E  开门上车'
      : s.board < 2.96
        ? '正在登车'
        : s.view === 3
          ? '6  送别海湾'
          : s.view
            ? 'C  切换视角'
            : s.along < -5.14
              ? 'W  走进车厢'
              : s.seated
                ? s.seat < 1
                  ? '正在入座'
                  : 'E  起身'
                : s.seat
                  ? '正在起身'
                  : !r.bench || (!r.back && s.along > 6.8)
                    ? r.back
                      ? 'S  返回一号车厢'
                      : 'W  前往二号车厢'
                    : 'E  靠窗坐下';
    scene.fog.density = 0.00112;
    c.atmosphere(0.1);
    clouds.material.uniforms.storm.value = 0;
  }

  const strikeRay = new T.Raycaster();
  function farewell(dt) {
    const o = c.fleet()[0];
    if (s.burn >= 0) s.burn += dt;
    else s.approach = clamp(s.approach + (s.lighting ? 1 : thrust()) * dt * 0.46);
    const elapsed = max(0, s.burn),
      drift = ease((elapsed - 0.65) / 6.8);
    setShip(o, 15, 0.15, 624, 0.24, 0, 0, 0.13);
    const off = 5.344 + 5.2 * (1 - ease(s.approach)) + drift * 20;
    const point = local(o, off, 0, 1.58);
    point.y = 0.02;
    c.skiff = { p: point, h: 0.24, time: s.time, speed: abs(thrust()) * 2 };
    const pos = point.clone();
    pos.y = 0.439 + 0.18 * floatingPose(point.x, point.z, 0.24, s.time, 1).y;
    const right = V(cos(0.24), 0, -sin(0.24)),
      front = V(sin(0.24), 0, cos(0.24));
    pos.addScaledVector(right, -0.18).addScaledVector(front, 0.52);
    const reach = (s.extension = clamp(
      (s.extension || 0) + dt * (s.burn >= 0 ? (elapsed < 0.32 ? 0 : -0.69) : s.lighting ? 0.69 : -1.35),
    ));
    const k = ease(reach);
    player.move(
      scene,
      pos.clone().add(V(0, player.hip() - 0.061, 0)),
      0.24 - PI / 2,
      1,
      0.3,
      0,
      0,
      false,
      0.022 * k,
      0,
    );
    const grip = player.gesture('light', k);
    const torch = w.torch;
    const downAfter = ease((s.burn - 0.51) / 1.31);
    if (downAfter > 0) grip.copy(player.gesture('stow', downAfter));
    if (!s.strike) {
      // Find the exterior planking on the actual mesh in hull coordinates.
      strikeRay.set(local(o, 8, 2.089, 1.906), V(-1, 0, 0).transformDirection(o.matrixWorld));
      const hit = strikeRay.intersectObject(o, true).find((h) => h.object.isMesh);
      if (hit) s.strike = hit.point.clone().applyMatrix4(o.userData.inv);
    }
    const wood = s.strike ? local(o, ...s.strike.toArray()) : grip.clone().addScaledVector(right, -3);
    const dir = V(0, 0.78, 0).addScaledVector(right, -0.82).addScaledVector(front, -0.34).normalize();
    dir.lerp(wood.clone().sub(grip).normalize(), k).normalize();
    dir.lerp(V(0, -0.37, -0.21).addScaledVector(right, -0.88).normalize(), downAfter).normalize();
    // Seat the shaft between the knuckles and the thumb. Leave the flame
    // attached to the head throughout extension and withdrawal.
    grip.addScaledVector(right, -0.033).addScaledVector(front, 0.033);
    torch.scale.set(0.59, 1, 0.59);
    torch.position.copy(grip);
    torch.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
    torch.visible = true;
    const head = grip.clone().addScaledVector(dir, 0.917);
    s.gap = head.distanceTo(wood);
    const touch = s.strike && s.approach >= 0.985 && reach >= 0.97 && s.gap <= 0.14;
    if (s.lighting && s.burn < 0) {
      s.contactTime = touch ? (s.contactTime || 0) + dt : 0;
      s.power = Math.min(0.99, reach * 0.76 + s.contactTime * 0.48);
      if (s.contactTime >= 0.5) {
        s.burn = 0;
        s.lighting = false;
        s.power = 0;
        s.ignitionGap = s.gap;
        fx.play('fire', 0.44, true);
      }
    } else s.contactTime = 0;
    torch.userData.cuff.emissive.setHex(s.burn < 0 ? 0x872304 : 0x000000);
    s.inHand = s.burn < 0;
    const age = s.burn,
      heat = ease((age - 0.57) / 4.45);
    o.userData.heat.value = heat;
    uni.blaze.value = heat;
    fire.update(head, wood.addScaledVector(right, 0.047), s.time, age, k);
    const retreat = ease((age - 1.22) / 6.25);
    // Stay on the small craft as it drifts astern. Keep the tip and
    // contact point visible above the right hand, then look up at the ship.
    const eye = pos.clone().addScaledVector(right, -0.054).addScaledVector(front, -0.027);
    eye.y = pos.y + 1.637;
    const aim = eye.clone().addScaledVector(right, -1).addScaledVector(front, -0.066);
    aim.y = eye.y - 0.026 + 0.085 * k;
    aim.lerp(eye.clone().add(local(o, 0, 7.93, 0).sub(eye).normalize()), retreat);
    lens(eye, aim, 79 - 26 * retreat);
    s.speed = 0;
    s.status = age < 0 ? '送别海湾' : '梅利号';
    s.task =
      age >= 0 ? (age > 7 ? '7  登上桑尼号' : '') : s.approach < 0.98 ? 'W  靠近梅利号' : 'E  按住点火';
    c.atmosphere(0.51);
    w.grade.value = 0.3;
    w.winter.value = 1;
    scene.fog.color.set(0xc1bdcf);
    scene.fog.density = 0.0032;
    c.effects('snow', s.time, o, renderer, cam, heat);
  }

  // Rotate only the steering wheel on the model, in deck coordinates.
  let wheel = null;
  function rudder(o, a) {
    const m = o.getObjectByName('polySurface5029_MAT_GoldandWheel_0');
    if (!m) return;
    const p = m.geometry.attributes.position,
      v = V();
    if (!wheel) {
      const mat = o.userData.inv.clone().multiply(m.matrixWorld),
        points = [];
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(mat);
        const x = v.x + 0.00284,
          y = v.y - 7.5767;
        if (v.z > -11.052 && v.z < -10.933 && x * x + y * y < 0.36) points.push([i, x, y, v.z]);
      }
      wheel = { points, back: mat.invert() };
    }
    if (wheel.angle === a) return;
    wheel.angle = a;
    for (const [i, x, y, z] of wheel.points) {
      v.set(x * cos(a) - y * sin(a) - 0.00284, y * cos(a) + x * sin(a) + 7.5767, z).applyMatrix4(
        wheel.back,
      );
      p.setXYZ(i, v.x, v.y, v.z);
    }
    p.needsUpdate = true;
  }
  function sail(dt) {
    const o = c.fleet()[1];
    if (s.spooling) s.power = clamp(s.power + dt / 1.58);
    let height = 0,
      pitch = 0,
      bank = 0;
    if (s.air >= 0) {
      s.air += dt;
      const v0 = 18 + 18 * s.boost,
        flight = (2 * v0) / 9.81;
      height = max(0, v0 * s.air - 4.905 * s.air * s.air);
      pitch = 0.3 * sin((PI * 2 * s.air) / flight) * ease(s.air / 0.43);
      s.v = (23 + 12 * s.boost) * (1 - 0.21 * ease((s.air - flight + 0.75) / 0.75));
      if (s.air >= flight) {
        s.air = -1;
        s.landed = s.time;
        s.v = (23 + 12 * s.boost) * 0.79;
        s.view = 2;
        splash.hit(s.x, s.z, s.h, s.boost, s.time);
        fx.play('touchdown', 0.71);
      }
    } else {
      s.r += (0.59 * steer() - s.r) * (1 - exp(-dt * 4));
      s.h += s.r * dt;
      bank = -s.r * 0.034;
      const drag = s.landed !== undefined && s.time - s.landed < 3.4 ? 1.14 : 1.66;
      s.v += (thrust() * (thrust() < 0 ? 5 : down('ShiftLeft') ? 19 : 11) - s.v) * (1 - exp(-dt * drag));
      if (s.landed !== undefined) {
        const t = s.time - s.landed;
        height = -0.91 * sin(7.6 * t) * exp(-2.28 * t);
        pitch = -0.084 * sin(5.34 * t) * exp(-1.63 * t);
        bank = 0.037 * sin(6.1 * t) * exp(-1.5 * t);
      }
    }
    const travel = s.v * dt;
    // Steer along a quay instead of stopping at a rectangular world boundary.
    const X = s.x + travel * sin(s.h),
      Z = s.z - travel * cos(s.h);
    if (clearance(X, s.z, 7.2)) s.x = X;
    if (clearance(s.x, Z, 7.2)) s.z = Z;
    const check = { x: s.x, z: s.z, speed: s.v };
    atlas.constrain(check);
    s.x = check.x;
    s.z = check.z;
    s.v = check.speed;
    setShip(o, s.x, height, s.z, -s.h, pitch, bank, (1 - ease(height / 6)) * 0.21);
    if (s.surf) s.surf.volume = s.air >= 0 ? 0 : 0.28 * clamp(abs(s.v) / 9);
    o.userData.wet.value = 1 - ease(height / 1.7);
    splash.update(s.time, renderer.domElement.height);
    s.entryAge = splash.age;
    s.height = height;
    c.speed = abs(s.v);
    s.speed = c.speed;
    s.dir = s.h;
    const view = s.air >= 0 || (s.landed !== undefined && s.time - s.landed < 3.6) ? 2 : s.view;
    const angle = -s.r * 0.5;
    rudder(o, angle);
    stand(o, 0, 6.667, -10.692, PI, 0, 0, view === 0);
    if (view !== 0) player.ground();
    const handles = [1, -1].map((sign) => {
      const a = (sign * PI) / 4 - angle;
      return local(
        o,
        -0.00284 + 0.535 * sin(a) + sign * 0.046 * cos(a),
        7.5767 + 0.535 * cos(a) - sign * 0.046 * sin(a),
        -10.972,
      );
    });
    player.gesture('helm', 0, handles);
    const stable = (x, y, z) =>
      V(s.x + cos(s.h) * x - sin(s.h) * z, y + height, s.z + sin(s.h) * x + cos(s.h) * z);

    if (view === 0) lens(stable(0, 8.383, -10.571), stable(0, 7.13, -13.26), 77);
    if (view === 2) {
      const u =
        s.landed !== undefined
          ? 1 - ease((s.time - s.landed - 1.8) / 3.5)
          : ease((max(0, s.air) - 0.12) / 6.22);
      const acc =
        s.landed !== undefined ? 1 : ease((s.air - ((2 * (18 + 18 * s.boost)) / 9.81 - 1.77)) / 1.67);
      const settle = s.landed !== undefined ? ease((s.time - s.landed - 0.58) / 2.33) : 0;
      const h = -s.h + 0.66 + u * 0.82 - 0.21 * acc + 0.19 * settle,
        r = 61 + u * 8 - 4.25 * acc;
      const hang = acc * (1 - settle);
      const lead = Math.sqrt(height * height + 16) - 4;
      const yBase =
        s.landed !== undefined
          ? height * 0.11
          : height * (1 - hang) + (hang * lead) / (1 + lead * 0.027);
      const eye = V(s.x + r * sin(h), yBase + 14 - u * 8 + 8.33 * acc, s.z + r * cos(h));
      const watch = V(s.x, yBase + 12.3 - 0.98 * acc + 0.34 * settle + 0.61 * (height - yBase), s.z);
      lens(eye, watch, 51 + 5 * u - 1.55 * acc);
    }
    scene.fog.density = 0.00082;
    c.atmosphere(0.18);
    if (s.spooling || s.air >= 0)
      c.effects(
        'burst',
        s.air >= 0 ? 2.31 + s.air : -2.34 + 4.63 * s.power,
        o,
        renderer,
        cam,
        null,
        s.blast,
      );
    else c.effects('', 0);
    uni.blastAge.value = s.air;
    s.task =
      s.air >= 0
        ? '风来喷射'
        : s.time < 1.6 && !s.spooling
          ? 'W  驾驶桑尼号'
          : s.spooling
            ? s.power < 0.45
              ? '空格  持续蓄力'
              : '空格  松开喷射'
            : '空格  按住蓄力';
    s.status = s.air >= 0 ? '腾空' : '桑尼号';
  }
  function special(dt) {
    c.clock += dt;
    c.ship = null;
    c.skiff = null;
    c.speed = 0;
    for (let o of c.fleet()) o.visible = false;
    if (s.mode === 9) {
      atlas.seaLevel({ x: 0, z: 501, h: 0, speed: 0 }, s.time, true, s.time);
      const origin = V(-50, 35.61, -20);
      const u = ease(s.time / 6.55);
      lens(
        origin.clone().add(V(4.36 - 0.8 * u, 1.83 - 0.21 * u, 0.75 + 1.05 * u)),
        origin.clone().add(V(0, 0.975, 0.46)),
        40,
      );
      s.status = '钟楼屋顶';
      s.task = 'E  按住长跳';
      if (s.time < 0.14) {
        meet('索隆');
        talk('乔巴', '索隆，你怎么在这儿？', 3.4);
      }
      c.atmosphere(0.06);
      clouds.material.uniforms.storm.value = 0;
      scene.fog.density = 0.00165;
    } else if (s.mode === 5) ride(dt);
    else if (s.mode === 8) panorama(dt);
    else {
      atlas.seaLevel({ x: 0, z: 500, h: 0, speed: 0 }, s.time, true, s.time);
      if (s.mode === 6) farewell(dt);
      else sail(dt);
    }
    clouds.position.copy(cam.position);
    clouds.material.uniforms.time.value = c.clock;
    w.paint(b, c);
  }
  const wake = c.wake;
  c.wake = (boats, tracks) => {
    if (s.mode === 7 && s.air >= 0) {
      for (const v of boats.motion) v.set(0, 0, 0, 0);
      for (const t of tracks) t.set(1e4, 1e4, 0, 0);
      return;
    }
    if (s.mode === 7 && s.landed !== undefined) {
      wake(boats, tracks);
      const elapsed = s.time - s.landed;
      boats.motion[0].y *= ease(elapsed / 0.54);
      // History starts at re-entry. Clamp all older samples to the first
      // stern position so there is no segment to a faraway sentinel.
      if (s.tailAt !== s.landed) {
        s.tailAt = s.landed;
        s.tail = [];
      }
      const hist = s.tail,
        scale = boats.motion[0].x,
        dir = boats.vectors[0];
      const x = s.x - dir.z * 1.81 * scale,
        z = s.z - dir.w * 1.81 * scale;
      if (!hist.length || elapsed > hist[hist.length - 1].t) hist.push({ x, z, t: elapsed });
      while (hist.length > 2 && hist[1].t < elapsed - 2.25) hist.shift();
      let k = hist.length - 1,
        dist = 0,
        ox = x,
        oz = z;
      for (let i = 0; i < 8; i++) {
        const target = max(0, elapsed - 0.31 * i);
        while (k > 0 && hist[k].t > target) k--;
        const a = hist[k],
          b = hist[min(k + 1, hist.length - 1)];
        const f = clamp((target - a.t) / max(0.000001, b.t - a.t));
        const px = a.x + f * (b.x - a.x),
          pz = a.z + f * (b.z - a.z);
        dist += Math.hypot(px - ox, pz - oz);
        tracks[i].set(px, pz, dist / scale, elapsed - target);
        ox = px;
        oz = pz;
      }
      s.tailRange = dist;
      s.tailHead = Math.max(...tracks.slice(0, 8).map((v) => (v.x - s.x) * dir.z + (v.y - s.z) * dir.w));
      return;
    }
    if (s.mode !== 6) return wake(boats, tracks);
    let v = boats.data[0];
    v.vessel.visible = true;
    v.person.visible = false;
    v.vessel.children.slice(-2).forEach((a) => (a.visible = false));
    v.vessel.scale.setScalar(1);
    v.vessel.position.copy(c.skiff.p);
    v.vessel.position.y = 0.118 + 0.18 * floatingPose(c.skiff.p.x, c.skiff.p.z, 0.24, s.time, 1).y;
    v.vessel.rotation.set(0, 0.24, 0, 'YXZ');
    v.head.position.set(0, -0.05, 1.94);
    v.head.rotation.set(0.02, 0, 0);
    boats.vectors[0].set(c.skiff.p.x, c.skiff.p.z, sin(0.24), cos(0.24));
    boats.motion[0].set(1, 0, 0, 0);
  };
  function openWater(d, r) {
    if (!clearance(d.x, d.z, r)) return false;
    const a = { x: d.x, z: d.z, speed: 0 };
    atlas.constrain(a);
    return Math.hypot(d.x - a.x, d.z - a.z) < 0.01;
  }
  function swim(dt) {
    const d = s.dive,
      reef = w.scene.userData.reef;
    const count = Math.max(1, Math.ceil(dt * 90 - 1e-8));
    for (let i = 0; i < count; i++) b.step(dt / count, 0, 0, true, false, follow);
    if (d.call) {
      const q = d.call;
      d.y = 0.81;
      const aboard = boardingView(d, b.player, dt);
      s.status = q.mount ? '正在骑上布鲁' : q.ready ? '布鲁在身旁' : '布鲁游过来了';
      s.task = q.mount ? '' : q.ready ? 'E  重新骑上布鲁' : 'U  取消呼唤';
      s.speed = 0;
      s.dir = d.h;
      if (!q.ready && !q.mount && q.time > 8) {
        d.call = null;
        say('这里太挤了，换个地方试试');
      }
      if (aboard) {
        s.dive = b.diver = null;
        cam.near = 0.19;
        api.prepare(6.21, b.player.h, 0);
        api.changeView();
        s.remount = s.time;
        s.status = '已骑上布鲁';
        s.task = 'W  出发';
        api.draw(0);
        return;
      }
      atlas.seaLevel(d, b.time, true);
      w.paint(b);
      return;
    }
    d.h += steer() * dt * 1.72;
    d.speed += ((down('ShiftLeft') ? 7.22 : 3.75) * thrust() - d.speed) * (1 - exp(-6.45 * dt));
    const amount = d.speed * dt,
      level = (down('Space') - down('KeyQ')) * 3.11;
    const distance = amount * cos(d.pitch);
    for (let k = 0; k < 3; k++) {
      const old = { x: d.x, y: d.y, z: d.z };
      d.x += (distance * sin(d.h)) / 3;
      d.z -= (distance * cos(d.h)) / 3;
      d.y = clamp(d.y + (amount * sin(d.pitch) + level * dt) / 3, -6.61, 0.81);
      if (d.y > -0.86 && !openWater(d, 0.24)) {
        if (old.y <= -0.86) d.y = -0.86;
        else {
          d.x = old.x;
          d.z = old.z;
        }
      }
      if (d.y > -0.86) {
        for (const o of [...b.fleet, ...b.traffic]) {
          const dx = d.x - o.x,
            dz = d.z - o.z,
            xx = dx * cos(o.h) + dz * sin(o.h),
            zz = dz * cos(o.h) - dx * sin(o.h);
          if (xx * xx + zz * zz * 0.27 < 1.23 * o.s * o.s) d.y = -0.87;
        }
      }
      reef.resolve(d);
    }
    if (d.entry < 1) {
      d.entry = Math.min(1, d.entry + dt / 0.83);
      const f = d.entry;
      d.y = d.depart
        ? d.depart.y - (d.depart.y + 2.84) * ease((f - 0.28) / 0.72) + 0.25 * Math.sin(Math.PI * f)
        : 1.48 - 4.32 * f * f * (3 - 2 * f);
    } else if (!level && Math.abs(d.y) < 0.69) d.y += Math.sign(d.y || 1) * dt * 0.96;
    if (d.entry >= 1) d.y = !level && d.y > 0.68 ? 0.81 : Math.min(0.81, d.y);
    s.focus = '';
    let best = Infinity;
    for (const o of finds) {
      const r = Math.hypot(d.x - o.x, d.y - o.y, d.z - o.z);
      if (r < best && !collected.has(o.title) && r < (o.title === '沉船遗迹' ? 6.84 : 4.15)) {
        best = r;
        s.focus = o.title;
      }
    }
    s.status = d.entry < 1 && d.y > 0 ? '跃入水中' : d.y > 0 ? '水面游泳' : '水下探索';
    s.speed = abs(d.speed);
    s.dir = d.h;
    s.task =
      d.entry < 1
        ? ''
        : d.y >= 0.69 && berthNear(d).ready
          ? 'E  上岸'
          : s.focus
            ? 'F  查看' + s.focus
            : d.y >= 0.69
              ? 'U  呼唤布鲁'
              : '空格  上浮';
    atlas.seaLevel(d, b.time, true);
    w.paint(b);
  }
  function tick(dt) {
    if (!s.mode) return;
    if (s.paused) s.menuTime += dt;
    if (!s.paused) {
      s.time += dt;
      total += dt;
      if (s.charging) {
        s.power = clamp(s.power + dt / 0.83);
        if (s.power >= 1) {
          if (s.mode === 3) enter(4);
          s.power = 0;
          s.charging = false;
          s.waiting = false;
          c.playing = true;
          fx.play('air', 0.25);
        }
      }
      if (s.dive) swim(dt);
      else if (s.mode <= 3) {
        if (s.launchAt != null && s.time - s.launchAt < 2.32) {
          b.player.h = 0.064 + 0.686 * ease((s.time - s.launchAt - 0.08) / 1.89);
        }
        api.advance(dt);
        api.draw(dt);
        let p = b.foot || b.player;
        s.speed = abs(b.foot ? p.v : p.speed);
        s.dir = p.h;
        s.status =
          s.mode === 3
            ? '柠檬港市集'
            : b.foot
              ? b.foot.berth.id
              : s.mode === 1
                ? '拱桥水街'
                : '东岸码头';
        const near = berthNear(p);
        s.task =
          s.mode === 3
            ? 'W  沿街漫步'
            : b.foot
              ? 'Y  前往市集'
              : near.ready
                ? 'E  上岸'
                : s.mode === 1
                  ? s.time < 1.1
                    ? 'W  骑乘布鲁'
                    : s.time < 2.6
                      ? 'Shift  加速'
                      : s.time < 3.92
                        ? 'U  入水探索'
                        : api.values().view === 1
                          ? s.time > 11.6
                            ? '2  东岸码头'
                            : s.time > 9.53
                              ? 'D  右转'
                              : 'W  穿过桥洞'
                          : 'C  第一人称'
                  : near.d > 5
                    ? 'W  驶近码头'
                    : '空格  刹车';
        if (s.mode === 1 && b.foot && !s.workshop)
          s.task =
            b.foot.y < b.foot.berth.rise - 0.1
              ? 'W  走上石阶'
              : near.ready
                ? 'E  骑上布鲁'
                : 'W  沿岸漫步';
        if (s.mode === 1 && b.foot?.berth.id === '花窗码头') s.task = 'E  骑上布鲁';
        if (s.launchAt != null && !s.remount && !b.foot) {
          const age = s.time - s.launchAt;
          if (age < 2.3) {
            s.status = '正在骑上布鲁';
            s.task = '';
          } else if (age < 5.05) s.task = 'W  出发';
          else if (age < 6.0) s.task = 'W  穿过桥洞';
          else if (!near.ready) s.task = 'U  入水探索';
        }
        if (s.remount && !b.foot && !near.ready) {
          if (s.time - s.remount < 1.48) s.status = '已骑上布鲁';
          s.task =
            s.speed < 0.4
              ? 'W  出发'
              : near.d < 6
                ? '空格  刹车'
                : s.time - s.remount < 4
                  ? 'W  骑乘布鲁'
                  : 'C  切换视角';
        }
        if (s.mode === 1 && !b.foot && s.sideView) s.task = 'X  退出侧跟拍';
        s.workshop = onPier(b.foot) || false;
        if (s.workshop) {
          s.status = '弗兰奇之家';
          s.task = near.ready ? 'E  骑上布鲁' : b.foot.z < yardZ + 5 ? 'W  探索大厅' : 'W  自由探索';
        }
        if (s.mode === 3) {
          s.task = near.ready
            ? 'E  骑上布鲁'
            : s.charging
              ? 'E  按住长跳'
              : b.foot.z < -16
                ? 'F  查看屋顶'
                : b.foot.z < -12
                  ? 'E  按住长跳'
                  : 'W  沿街漫步';
        }
      } else if (s.mode === 4) {
        // A missed transfer waits on the roof. Only a new E press starts another jump.
        const mark = roofMarks[s.link];
        if (!s.plant && !s.waiting && c.playing && mark !== undefined && c.t + dt > mark + 1e-6) {
          fx.play('land', 0.21);
          if (s.primed) {
            s.combo++;
            s.link++;
            s.primed = false;
            s.chainUntil = s.time + 0.78;
            fx.play('air', 0.17);
          } else {
            c.t = mark + 0.001;
            c.playing = false;
            s.plant = true;
          }
        }
        c.draw(dt);
        s.speed = 0;
        s.status = c.level || '屋顶飞跃';
        s.task = s.waiting
          ? 'E  按住长跳'
          : c.t < 1.4
            ? '长跳已触发'
            : c.t < 22
              ? '屋顶飞跃'
              : '5  海上列车';
        if (!s.waiting && c.t < 23.6)
          s.status =
            c.t < 2.6
              ? '屋顶助跑'
              : '长跳    ' + (c.t < 7.2 ? 1 : c.t < 11.5 ? 2 : c.t < 18.4 ? 3 : 4) + ' / 4';
        if (s.plant) {
          s.task = 'E  继续起跳';
          s.status = '屋顶落脚点';
        } else if (s.chainUntil > s.time) s.task = '连跳 × ' + s.combo;
        else if (roofMarks[s.link] - c.t <= 1.27) s.task = s.primed ? '准备接跳' : 'E  落地接跳';
        else if (c.t >= 23.6 && s.combo === 4) s.status = '甲板   ·   四连跳';
      } else special(dt);
    }
    soundscape.update(api.ambience(), b.foot, s, fx.muted, cam);
    api.underwater(!!s.dive && s.dive.y < 0);
    hud.draw(s, w, b, held, pressTime, total, c, fx.muted, journal);
  }
  return {
    get active() {
      return !!s.mode;
    },
    get state() {
      return s;
    },
    tick,
    enter,
    blur,
    hud,
  };
}
