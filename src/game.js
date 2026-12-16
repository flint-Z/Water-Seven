import { playable } from './play.js';
import { decode } from './flight-sound.js';
import { pavement } from './terrace.js';
import { story } from './story.js';
import { loggia, plan as streetPlan } from './terrace.js';
import {
  blocks,
  market,
  inMarket,
  berths,
  berthNear,
  yardX,
  yardZ,
  gates,
  north,
  scale as ratio,
  nearest,
  neighborhoods,
  bridges,
} from './plan.js';
import { cityView, places } from './island.js';
import * as T from 'three';
import { oceanLife } from './reef.js';
import { loadCrew } from './crew.js';
import { init, noise } from './world.js';
import { River, clearance, clamp, wrap, stops } from './river.js';
import { floatingPose } from './lagoon.js';
const $ = (id) => document.getElementById(id),
  canvas = $('sea');
const { abs, min, max, sin, cos, PI } = Math;
const river = new River(),
  keys = new Set();
if (!canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })) {
  $('notice').hidden = false;
  $('title').textContent = '需要 WebGL 2';
  $('info').textContent = '请使用已开启硬件加速的浏览器。';
  $('reset').hidden = $('resume').hidden = true;
  throw Error('No WebGL2');
}
const world = init(canvas),
  { renderer, camera, scene } = world;
const clouds = atlasSky();
function atlasSky() {
  const sky = new T.Mesh(
    new T.SphereGeometry(2150, 48, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { time: { value: 0 }, evening: { value: 0 }, storm: { value: 0 } },
      vertexShader:
        'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        noise +
        `
 uniform float time,evening,storm;varying vec3 dir;
 void main(){
 vec3 d=normalize(dir);float h=max(0.,d.y+.03);
 vec2 q=d.xz*4./(h+.22)+vec2(.012*time,0.);
 float mist=fb(q*.55);
 float a=fb(q+mist*1.29)+.112*fb(q*3.54);
 float cloud=smoothstep(.53,.587,a-.112*h)*smoothstep(.01,.18,h);
 vec3 col=mix(vec3(.68,.873,1.),vec3(.052,.361,.86),smoothstep(-.03,.51,h));
 col+=vec3(.09,.074,.049)*smoothstep(.39,.71,mist);
 vec3 soft=mix(vec3(.542,.719,.945),vec3(1.,.985,.931),smoothstep(.41,.646,fb(q+mist*1.29+vec2(-.125,.185))));
 col=mix(col,soft,cloud);
 col=mix(col,mix(vec3(.99,.425,.155),vec3(.236,.145,.397),smoothstep(.012,.58,h))+.19*col,evening);col=mix(col,mix(vec3(.59,.64,.78),vec3(.044,.057,.135),smoothstep(.0,.64,h))*(.45+.57*a),storm);if(storm>.99){
    col=mix(vec3(1.,.644,.472),vec3(.378,.424,.701),smoothstep(.015,.34,h));
    col=mix(col,vec3(.925,.813,.843),smoothstep(.31,.69,a)*.68);
    col+=vec3(.18,.124,.081)*mist;
  }gl_FragColor=vec4(col,1.);
 }`,
    }),
  );
  scene.add(sky);
  return sky;
}
const buoy = new T.Group(),
  letter = new T.Group();
function prop(group, geometry, color, x, y, z) {
  const obj = new T.Mesh(geometry, new T.MeshBasicMaterial({ color }));
  obj.position.set(x, y, z);
  group.add(obj);
  return obj;
}
for (let r of [2.68, 2.84]) {
  let o = prop(buoy, new T.TorusGeometry(r, r > 2.8 ? 0.043 : 0.024, 6, 72), 0xffdc75, 0, 0.114, 0);
  o.rotation.x = PI / 2;
}
prop(letter, new T.BoxGeometry(1.17, 0.774, 0.135), 0xbd7836, 0, 0, 0);
prop(letter, new T.BoxGeometry(1.05, 0.64, 0.166), 0xfff0bc, 0, 0, 0);
for (let s of [-1, 1])
  prop(letter, new T.BoxGeometry(0.661, 0.057, 0.185), 0x8e5839, s * 0.254, 0.134, 0).rotation.z =
    s * 0.586;
prop(letter, new T.SphereGeometry(0.126, 12, 10), 0xd04d2c, 0, -0.034, 0.086);
prop(letter, new T.ConeGeometry(0.174, 0.242, 4), 0xffd469, 0, -0.71, 0).rotation.x = PI;
buoy.add(letter);
scene.add(buoy);
let yaw = 0,
  pitch = 0.0,
  zoom = 7.06,
  camHeading = 0,
  view = 0,
  drag = null,
  idle = 0,
  hidden = false,
  paused = false,
  win = false,
  toastEnd = 0,
  previous = 0,
  quality = 1,
  frames = 0,
  avg = 0;
let sound = true,
  ctx,
  water,
  band,
  wetGain,
  openGain,
  wetBus,
  bubbles,
  submerged = false;
function underwater(on) {
  if (!ctx || !wetGain || on === submerged) return;
  submerged = on;
  const now = ctx.currentTime;
  for (const [g, v] of [
    [openGain, on ? 0.018 : 1],
    [wetGain, on ? 0.83 : 0],
    [bubbles, on ? 0.19 : 0],
  ]) {
    g.gain.cancelScheduledValues(now);
    g.gain.setTargetAtTime(v, now, on ? 0.048 : 0.078);
  }
}
function audio() {
  if (!sound || !window.AudioContext) return;
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  ctx = new AudioContext();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
    samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource();
  s.buffer = buffer;
  s.loop = true;
  band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 540;
  band.Q.value = 0.51;
  water = ctx.createGain();
  water.gain.value = 0;
  s.connect(band).connect(water);
  s.start();
  openGain = ctx.createGain();
  wetGain = ctx.createGain();
  bubbles = ctx.createGain();
  wetGain.gain.value = 0;
  bubbles.gain.value = 0;
  wetBus = ctx.createBiquadFilter();
  wetBus.type = 'lowpass';
  wetBus.frequency.value = 610;
  wetBus.Q.value = 0.58;
  water.connect(openGain).connect(ctx.destination);
  water.connect(wetBus).connect(wetGain).connect(ctx.destination);
  bubbles.connect(ctx.destination);
  const raw = Uint8Array.from(atob(WATER_SOUND), (c) => c.charCodeAt(0));
  ctx.decodeAudioData(raw.buffer).then((buf) => {
    const air = ctx.createBufferSource();
    air.buffer = buf;
    air.loop = true;
    air.connect(bubbles);
    air.start();
  });
}
let shoes;
function footfall(n, run) {
  if (!sound || !ctx || paused || cine.on) return;
  shoes ??= Array.from({ length: 4 }, (_, i) => decode(ctx, FLIGHT_FX['stride' + i]));
  const src = ctx.createBufferSource(),
    vol = ctx.createGain(),
    pan = ctx.createStereoPanner();
  src.buffer = shoes[n % 4];
  vol.gain.value = 0.114 + run * 0.058;
  pan.pan.value = n % 2 ? 0.21 : -0.21;
  src.connect(vol).connect(pan).connect(ctx.destination);
  src.start(ctx.currentTime, 0.031);
}
function tickFeet(step) {
  const g = world.player.state,
    f = river.foot;
  if (downtown && f) g.update(f, f.x, f.y, f.z, f.h, 1, step, footfall);
  else if (!downtown && port.walk && !port.overview) {
    const { r, a, h, deck } = port;
    g.update(port.berth || port, r * sin(a), pavement(deck, a, r), r * cos(a), h, 0.612, step, footfall);
  } else g.owner = null;
}
function bell(freq) {
  if (!ctx || !sound) return;
  const voice = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime;
  voice.frequency.value = freq;
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.exponentialRampToValueAtTime(0.072, t + 0.016);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.79);
  voice.connect(gain).connect(ctx.destination);
  voice.start(t);
  voice.stop(t + 0.8);
}
function resize() {
  const r =
    min(devicePixelRatio * 1.22, 1.65, Math.sqrt(2180000 / (innerWidth * innerHeight))) * quality;
  world.size(max(2, Math.round(innerWidth * r)), max(2, Math.round(innerHeight * r)));
  camera.fov = innerWidth < innerHeight ? 74 : 55;
  camera.updateProjectionMatrix();
}
// Changing the drawing buffer clears its pixels. Do so immediately before drawing,
// never after submitting a frame or while the pause menu holds the last frame.
let pendingSize = false;
const observe = new ResizeObserver(() => {
  pendingSize = true;
});
observe.observe(canvas);
resize();
const target = new T.Vector3();
let pierEase = null,
  boom = 1;
function lens(dt) {
  const p = river.player,
    t = river.time;
  world.scene.userData.firstRide = view === 1;
  const focus = river.lookout;
  const range = Math.hypot(p.x, p.z + north) / ratio;
  const facing = cos(Math.atan2(-p.x, p.z + north) - camHeading - yaw);
  const yardView =
    clamp((p.z - yardZ - 23) / 20, 0, 1) *
    clamp((86 - Math.hypot(p.x - yardX, p.z - yardZ)) / 30, 0, 1) *
    Math.max(0, cos(camHeading + yaw));
  const reveal =
    focus || river.foot || view === 2
      ? 0
      : clamp((151 - range) / 22, 0, 1) * clamp((facing - 0.4) / 0.56, 0, 1);
  camera.fov =
    innerWidth < innerHeight
      ? 74
      : focus
        ? 47.2
        : river.foot
          ? tour.state.mode === 3
            ? 66
            : 79
          : view === 1
            ? 76
            : 57 + yardView * 5;
  camera.updateProjectionMatrix();
  if (!river.foot && !drag && river.time > idle && abs(p.speed) > 0.22) {
    yaw *= Math.exp(-dt * 3.1);
    pitch *= Math.exp(-dt * 2.38);
  }
  // Keep the horizon level. A short angular prediction compensates the follow
  // filter, so that the mount stays in front during the middle of a bend.
  const seat = view === 1,
    follow = seat ? 8.8 : 6.7;
  const ahead = (seat ? 0.105 : 0.098) * p.turn;
  camHeading = wrap(camHeading + wrap(p.h + ahead - camHeading) * -Math.expm1(-dt * follow));
  const a = camHeading + yaw,
    dx = sin(a),
    dz = -cos(a);
  if (focus) {
    camera.position.set(-0.06, 4.96, -2.63);
    camera.rotation.set(-0.166 + pitch, 0.065 - yaw, 0, 'YXZ');
  } else if (river.foot) {
    const f = river.foot;
    camera.position.set(f.x, f.y + 1.598, f.z);
    camera.rotation.set(pitch - 0.294, -f.h - yaw, 0, 'YXZ');
  } else if (view === 1) {
    camera.position.set(p.x + 0.34 * sin(p.h), 3.16, p.z - 0.34 * cos(p.h));
    camera.rotation.set(-0.137 + pitch, -a, 0, 'YXZ');
  } else if (tour.active && tour.state.mode === 1 && view === 0) {
    const profile = tour.state.sideView;
    const rear = profile ? 1.58 : 2.37 + 0.34 * (zoom - 7),
      side = profile ? 4.11 : -2.03,
      ox = -side * dz - dx * rear,
      oz = side * dx - dz * rear;
    let d = 1;
    for (let span = 0.08; span < 1.08; span += 0.08) {
      const f = min(span, 1);
      if (clearance(p.x + ox * f, p.z + oz * f, 0.34)) continue;
      let lo = max(0.085, f - 0.08),
        hi = f;
      for (let u = 0; u < 5; u++) {
        let q = (hi + lo) * 0.5;
        if (clearance(p.x + ox * q, p.z + oz * q, 0.34)) lo = q;
        else hi = q;
      }
      d = lo;
      break;
    }
    boom = min(d, boom + (d - boom) * -Math.expm1(-dt * 3.6));
    d = boom;
    camera.position.set(
      p.x + ox * d,
      (profile ? 1.47 + 1.58 * (1 - d) : 3.06) - pitch * 1.42,
      p.z + oz * d,
    );
    camera.lookAt(
      p.x + dx * (profile ? 0.46 : 1.48),
      (profile ? 0.88 : 1.25) + pitch * 2.65,
      p.z + dz * (profile ? 0.46 : 1.48),
    );
    camera.fov = innerWidth < innerHeight ? 80 : 65;
    camera.updateProjectionMatrix();
  } else {
    const desired = view === 2 ? 4.4 : zoom + yardView * 2.7;
    let dist = 0;
    while (dist < desired - 0.01) {
      const b = min(desired, dist + 0.17);
      if (!clearance(p.x - dx * b, p.z - dz * b, 0.39)) break;
      dist = b;
    }
    const height = (view === 2 ? 7.1 : 4.36 + 0.18 * (zoom - 7)) - pitch * 3;
    let cap = 8.53;
    const x = p.x - dist * dx,
      z = p.z - dist * dz;
    if (abs(x) < 10 && abs(z + 62) < 2.42) cap = min(cap, 7.83 - 0.4 * abs(x - 2.27));
    if (abs(x) < 7 && abs(z + 84) < 6)
      cap = min(cap, 4.02 + 2.38 * Math.sqrt(max(0, 1 - (x / 4.4) ** 2)));
    for (const b of bridges) {
      const u = abs(b.yaw ? z - b.z : x - b.x),
        v = abs(b.yaw ? x - b.x : z - b.z);
      if (v < 2.61 && u < b.span / 2) cap = min(cap, 4.26 + 2.71 * (1 - ((2 * u) / b.span) ** 2));
    }
    if (abs(z + north) < 216) cap = min(cap, 4.67);
    if (abs(x) < 15 && abs(z + 20.7) < 3.3)
      cap = min(cap, 4.83 + 5.3 * Math.sqrt(max(0, 1 - ((x - 1) / 13.2) ** 2)));
    camera.position.set(x, min(cap, height), z);
    const lead = (view === 2 ? 1.4 : 3.26) * clamp(dist / 5.14, 0.16, 1);
    target.set(p.x + dx * lead, 1.36 + pitch * 3 + yardView * 1.22, p.z + dz * lead);
    camera.lookAt(target);
  }

  const launch = tour.state.launchAt;
  if (launch != null && tour.state.mode === 1 && tour.state.time - launch < 2.31) {
    const u = clamp((tour.state.time - launch) / 2.3, 0, 1);
    const soft = (v) => {
      v = clamp(v, 0, 1);
      return v * v * (3 - 2 * v);
    };
    const src = tour.state.stepOff;
    const v = soft((u - 0.055) / 0.88);
    camera.position.lerp(src.eye, 1 - v);
    camera.position.y += 0.365 * sin(PI * v);
    camera.quaternion.slerp(src.rot, 1 - soft((u - 0.1) / 0.9));
    camera.rotation.x -= 0.14 * Math.pow(sin(PI * u), 2);
    camera.fov += (src.fov - camera.fov) * (1 - soft(u));
    camera.updateProjectionMatrix();
  }
  if (pierEase) {
    const q = pierEase;
    q.t += dt;
    const w = Math.min(1, q.t / 1.55),
      s = w * w * (3 - 2 * w);
    camera.position.lerp(q.eye, 1 - s);
    camera.quaternion.slerp(q.rot, 1 - s);
    camera.fov += (q.lens - camera.fov) * (1 - s);
    camera.updateProjectionMatrix();
    if (w === 1) pierEase = null;
  }
  clouds.position.copy(camera.position);
  clouds.material.uniforms.time.value = t;
  buoy.visible = !!river.target && !hidden;
  if (buoy.visible) {
    buoy.position.set(river.target.x, 0, river.target.z);
    letter.position.y = 2.03 + 0.15 * sin(t * 2.73);
    letter.quaternion.copy(camera.quaternion);
  }
}
const atlas = cityView(world),
  port = atlas.state,
  guide = $('guide').innerHTML;
let downtown = false,
  returnStreet = false,
  shortcut = 7;
river.coast = atlas.constrain;
const clock = () => (downtown ? river.time : cityT);
let cityT = 0;
const select = (deck) => {
  keys.clear();
  yaw = pitch = 0;
  idle = 0;
  view = 0;
  toastEnd = -1;
  zoom = 7.06;
  if (deck >= 7 || deck === 0) {
    downtown = true;
    if (!returnStreet || deck !== shortcut) {
      river.reset();
      atlas.warp(0);
      if (deck === 0) river.place(0, 133 * ratio - north, 0);
      else if (deck > 7) river.place(...gates[deck - 7].slice(1));
    }
    shortcut = deck;
    camHeading = river.player.h;
  } else {
    downtown = false;
    atlas.warp(deck);
  }
  returnStreet = false;
  renderer.shadowMap.needsUpdate = true;
};
function toggleMap() {
  if (paused) return;
  if (downtown) {
    downtown = false;
    port.overview = true;
    returnStreet = true;
    renderer.shadowMap.needsUpdate = true;
  } else if (port.overview && returnStreet) {
    select(shortcut);
    return;
  } else port.overview = !port.overview;
  yaw = pitch = 0;
  keys.clear();
  toastEnd = -1;
  idle = 0;
}
const menu = $('lines');
[...places, ...gates.slice(1).map((g) => g[0])].forEach((name, i) => {
  const b = document.createElement('button');
  b.textContent = i >= 7 ? name : i === 0 ? '外港启航' : i === 6 ? '塔顶喷泉' : i + 'F ' + name;
  b.onclick = () => {
    b.blur();
    audio();
    returnStreet = false;
    select(i);
  };
  menu.appendChild(b);
});
const stages = Array.from(menu.children);
// Locate the player in the same perspective projection as the map.
const you = document.createElement('span');
you.id = 'locator';
you.innerText = '你在这里';
$('hud').appendChild(you);
const spot = new T.Vector3();
function locator() {
  you.hidden = downtown || !port.overview;
  if (you.hidden) return;
  const f = river.foot || river.player;
  if (returnStreet) spot.set(f.x / ratio, 6, (f.z + north) / ratio);
  else spot.set(port.r * sin(port.a), port.y + 4, port.r * cos(port.a));
  spot.project(atlas.camera);
  you.hidden = spot.z > 1 || Math.abs(spot.x) > 1 || Math.abs(spot.y) > 1;
  you.style.left = 50 + 50 * spot.x + '%';
  you.style.top = 50 - 50 * spot.y + '%';
}
function enterStreet() {
  if (paused || downtown || port.overview || port.lift || port.deck === 6) return;
  atlas.approach();
  yaw = pitch = 0;
  view = 0;
  say(port.pilot ? (port.walk ? '走进商店街 · 方向键可接手' : '驶入横渠 · 方向键可接手') : '已交回操控');
}
function shoppingBag() {
  if (paused) return;
  const up = atlas.bubble.toggle();
  if (river.lookout && downtown && up) {
    river.lookout = false;
    camHeading = river.player.h;
  }
  say(
    up
      ? atlas.bag.size
        ? '泡泡购物袋 · 已装入 ' + atlas.bag.size + ' 种特产'
        : '泡泡购物袋 · 到楼层店铺按 T 装入特产'
      : '收起购物袋',
    2.7,
  );
}
function shop() {
  if (paused) return;
  if (downtown) {
    const f = river.foot;
    if (!f) return;
    if (f.o && inMarket(f.o, f.x, f.z) && abs(f.z - f.o.z) < f.o.d / 2 - 12) {
      const item = ['FRUTTA', 'GELATO', 'FORNO', 'MARINA', 'FIORI', 'MARINA', 'CAFFÈ', 'LIBRI'][
        f.o.theme
      ];
      atlas.bag.add(item);
      atlas.bubble.show(true);
      try {
        localStorage.setItem('lagoon.goods.1', JSON.stringify([...atlas.bag]));
      } catch {}
      bell(692);
      say(neighborhoods[f.o.theme] + ' · 当地特产已装袋');
      return;
    }
    if (f.berth.id === '拆船码头') {
      if (Math.hypot(f.x - yardX - 3.6, f.z - yardZ + 3) > 4.6)
        return say('进入大厅 · 找右手边的红色拉杆');
      if (world.shop.lift(river.time)) {
        bell(467);
        say('起吊木料 · 看门外右侧吊臂', 3);
        f.h = -1.22;
        yaw = 0;
        pitch = 0.27;
      } else say('正在吊运木料');
      return;
    }
    if (f.berth.id === '南港栈桥' && Math.hypot(f.x - 0.67, f.z - 1.5) < 4.2) {
      const mask = f.x < 0.67;
      atlas.bag.add(mask ? 'MASK' : 'MEAT');
      atlas.bubble.show(true);
      try {
        localStorage.setItem('lagoon.goods.1', JSON.stringify([...atlas.bag]));
      } catch {}
      bell(691);
      say(mask ? '南港面具摊 · 舞会面具已装袋' : '南港肉铺 · 水水肉已装进购物袋');
    }
    return;
  }
  if (!port.walk) return;
  const q = atlas.collect();
  if (!q) {
    say('沿街走到店铺门前即可领取');
    return;
  }
  if (!q.owned) bell(781);
  say((q.owned ? '已收藏 · ' : '收到 · ') + q.item + '   ' + atlas.bag.size + ' / 9');
}
function action() {
  if (downtown) {
    if (river.lookout) {
      river.lookout = false;
      river.player.h = 0.105;
      camHeading = river.player.h;
      yaw = pitch = 0;
      return;
    }
    if (river.target) {
      order();
      return;
    }
    const { q, d } = berthNear(river.foot || river.player);
    if (river.landing()) {
      pierEase = {
        eye: camera.position.clone(),
        rot: camera.quaternion.clone(),
        lens: camera.fov,
        t: 0,
      };
      yaw = 0;
      pitch = river.foot ? 0.21 : 0;
      camHeading = river.player.h;
      return;
    }
    say(
      river.foot
        ? '沿最近码头走下台阶，再按 E 上船'
        : d < 3.25
          ? '按住空格减速再上岸'
          : '驶近红白桩之间的台阶 · ' + Math.ceil(d) + ' 米',
    );
    return;
  }
  if (port.overview) {
    toggleMap();
    return;
  }
  if (port.deck > 0 && port.deck < 6) {
    if (port.pilot?.moor) {
      port.pilot = null;
      port.v = 0;
      return;
    }
    atlas.land();
    yaw = pitch = 0;
    return;
  }
  if (!port.deck) {
    select(7);
    return;
  }
  atlas.elevator(-1);
}
const tips =
  '<span><kbd>W A S D</kbd>驾驶</span><span><kbd>Shift</kbd>加速</span><span><kbd>空格</kbd>刹车</span><span><kbd>H</kbd>净屏</span>';
function updateCity(dt) {
  const empty = port.overview;
  document.body.classList.toggle('over', empty);
  const { got, next, dist, direction, count, angle } = atlas.render(
    cityT,
    dt,
    yaw,
    pitch,
    view,
    zoom,
    hidden,
  );
  if (got) {
    say(count === 13 ? '十三枚邮戳集齐了！' : got + ' · 获得邮戳');
    bell(880);
  }
  if (hidden) return;
  $('status').hidden = false;
  $('needle').hidden = true;
  $('goal').textContent = empty ? '七水之都' : places[port.deck];
  $('sub').textContent = '邮戳 ' + count + ' / 13   ·   特产 ' + atlas.bag.size + ' / 9';
  $('speed').textContent = (abs(port.v) * 1.944).toFixed(1);
  $('dial').hidden = empty || port.walk || !!port.lift;
  $('guide').hidden = empty;
  $('atlas').textContent = empty ? '返回航行 M' : '全城 M';
  $('accept').textContent = empty
    ? '进入 E'
    : port.deck === 0
      ? '拱桥街 E'
      : port.deck === 6
        ? '下行 E'
        : port.pilot?.moor
          ? '取消 E'
          : port.walk
            ? '上船 E'
            : '上岸 E';
  $('view').hidden = empty;
  $('toast').hidden = cityT >= toastEnd;
  menu.hidden = !empty;
  if (empty) {
    $('hint').textContent = '拖动环视 · 滚轮缩放 · 选择街区出发';
    stages.forEach((b, i) => b.classList.toggle('active', (returnStreet ? shortcut : port.deck) === i));
  } else {
    $('hint').textContent = port.lift
      ? '水梯运行中 · ' + places[port.lift.deck]
      : next
        ? (port.deck ? (port.deck === 6 ? '喷泉邮戳' : '环街邮戳') : next + ' 号船坞') +
          '  ·  ' +
          Math.round(dist) +
          ' 米  ' +
          (direction > 0 ? '顺时针' : '逆时针')
        : count === 13
          ? '全城邮戳已集齐'
          : '本区已盖章 · 换一层继续';
    if (next && !port.lift) {
      $('needle').hidden = false;
      const bearing =
        port.deck === 0 || port.deck === 6
          ? angle
          : wrap((direction > 0 ? PI / 2 : -PI / 2) - port.a - port.theta - yaw);
      $('needle').style.transform = 'rotate(' + (bearing - PI / 2) + 'rad)';
    }
    if (port.deck >= 1 && port.deck <= 5 && !port.lift) {
      const { u, lane, alley } = streetPlan(port.deck, port.a, port.r);
      const water = lane < 2.68 && u > 3.62 && u < 11.34 ? '横渠' : u > 7.45 ? '内河' : '外河';
      const walk = loggia(port.deck, port.a)
        ? '骑楼通道'
        : alley < 1.7
          ? '穿街巷'
          : lane < 3
            ? '拱桥'
            : u > 7.45
              ? '背街'
              : '店铺街';
      $('goal').textContent = places[port.deck] + ' · ' + (port.walk ? walk : water);
      $('needle').hidden = true;
      $('hint').textContent = port.pilot
        ? '前往' +
          (port.pilot.moor ? (port.walk ? '停船处' : '巷口码头') : port.walk ? '穿街巷' : '横渠') +
          ' · WASD 接手'
        : port.walk
          ? alley < 1.7
            ? '巷口 · 可直穿到另一岸'
            : '沿街走到拱门，或按 G 进巷'
          : lane < 2.68
            ? u > 4 && u < 10.9
              ? '过桥后 A / D 转向'
              : 'G 穿过桥洞 · 切换内外河'
            : 'G 进支渠 · 最近岔口 ' + Math.round(lane * ratio) + ' 米';
    }
    if (port.deck >= 1 && port.deck <= 5 && !port.walk && !port.pilot && !port.lift) {
      const { alley, lane } = streetPlan(port.deck, port.a, port.r);
      if (lane > 3)
        $('hint').textContent = 'E 靠岸 · 巷口码头 ' + Math.ceil(alley * ratio) + ' 米　 G 进支渠';
    }
    if (port.walk && !port.pilot) {
      const stall = atlas.stall();
      if (stall) {
        $('hint').textContent =
          stall.label + ' · ' + stall.item + (stall.owned ? ' 已收藏' : '  按 T 领取');
        $('needle').hidden = true;
      }
    }
    const type = port.walk ? 'walk' : port.deck === 6 ? 'summit' : 'boat';
    if ($('guide').dataset.mode !== type) {
      $('guide').dataset.mode = type;
      $('guide').innerHTML = port.walk
        ? '<span>W 向前 · S 后退 · A D 转  ·  C 切换人称</span><button id="goods">T 领取特产</button><span>E 回船</span>'
        : tips + '<button id="up">Q 水梯上行</button><button id="down">Z 下行</button>';
      if (port.deck < 6) {
        for (const [text, fn] of [
          [port.walk ? 'G 进巷' : 'G 进支渠', enterStreet],
          ['B 泡泡袋', shoppingBag],
        ]) {
          const b = document.createElement('button');
          b.textContent = text;
          b.onclick = () => {
            b.blur();
            fn();
          };
          $('guide').appendChild(b);
        }
      }
      if (port.walk) $('goods').onclick = shop;
      if (!port.walk) {
        $('up').onclick = () => lift(1);
        $('down').onclick = () => lift(-1);
      }
    }
  }
}
function lift(n) {
  if (paused) return;
  if (downtown) {
    if (n < 0 || river.foot || river.lookout || port.r > 172 || river.player.z > -92 || river.target) {
      say(river.target ? '先完成邮路或按 E 取消' : '水梯在北面主城外港 · M 查看全城');
      return;
    }
    downtown = false;
    cityT = river.time;
    port.overview = false;
    returnStreet = false;
    renderer.shadowMap.needsUpdate = true;
  }
  if (!atlas.elevator(n)) say(port.walk ? '先按 E 回船' : n > 0 ? '已到顶层' : '已到外港');
  else {
    yaw = pitch = 0;
    view = 0;
  }
}
function district() {
  document.body.classList.remove('over');
  menu.hidden = true;
  $('accept').hidden = false;
  $('view').hidden = false;
  $('needle').hidden = false;
  $('dial').hidden = false;
  $('atlas').textContent = '全城 M';
}

function say(message, duration = 1.9) {
  $('toast').textContent = message;
  toastEnd = clock() + duration;
}
const buttons = ['跟船', '船头', '俯看'];
// Drag can orbit the stationary avatar. When walking starts, absorb that
// offset into the simulation heading without moving the camera.
function faceView() {
  const f = downtown ? river.foot : port.walk && !port.overview ? port : null;
  if (!f) return;
  f.h = wrap(f.h + yaw);
  if (f === port) port.theta = f.h;
  world.player.state.heading = f.h;
  yaw = 0;
}
function changeView() {
  if (downtown ? river.foot : port.walk) {
    const g = world.player.state;
    faceView();
    g.third = !g.third;
    pitch = 0;
    say(g.third ? '第三人称 · 拖动环视' : '第一人称 · 低头查看步伐');
    return;
  }
  river.lookout = false;
  view = (view + 1) % 3;
  yaw = pitch = 0;
  camHeading = river.player.h;
  say(buttons[view] + '视角', 1.1);
}
function order() {
  if (paused) return;
  if (river.target) {
    river.stage = -1;
    say('已切换到自由航行');
    return;
  }
  river.start();
  say('驶入金圈，减速停稳后自动投递', 3.4);
  bell(651);
}
const fmt = (s) => s.toFixed(1) + ' 秒';
function modal(done = false) {
  keys.clear();
  drag = null;
  paused = true;
  win = done;
  if (water) water.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
  $('notice').hidden = false;
  $('title').textContent = done ? '四站投递完成' : '靠港休息';
  $('resume').textContent = done ? '自由航行' : '继续航行';
  let detail =
    'W / S 前进倒船   ·   A / D 转向\n空格刹车   ·   Shift 加速   ·   J 接单或取消\n对准红白桩减速，E 上岸，原路下阶 E 回船。\n鼠标拖动环视，滚轮调整距离\nC 切换视角   ·   H 隐藏界面   ·   R 回到南港';
  if (downtown)
    detail =
      'WASD 驾驶或步行，空格刹车，Shift 加速。\n穿过钟楼到主城，Q 上行，B 开关泡泡袋。\n沿新街区岸边按 E 上下船，J 接取邮单。\n南岸观景台按 R 返回，M 查看全城。\n拖动环视，C 换视角，H 隐藏界面。';
  if (!downtown)
    detail =
      'WASD 驾驶或步行，Shift 加速，空格刹车。\nM 打开全城，Q / Z 水梯升降，C 换视角。\nE 上岸或上船，G 过支渠或穿街巷。\nT 领取特产，B 显示或收起泡泡袋。\n收集 7 个船坞、5 条环街与塔顶的邮戳。\nH 隐藏界面，拖动环视，M 可快速换区。';
  if (done) {
    let best = river.elapsed;
    try {
      best = min(Number(localStorage.getItem('canal.best.1')) || Infinity, best);
      localStorage.setItem('canal.best.1', String(best));
    } catch {}
    detail =
      '本趟 ' +
      fmt(river.elapsed) +
      '   ·   最快 ' +
      fmt(best) +
      '\n' +
      (river.elapsed < 43
        ? '金印 · 乘风而至'
        : river.elapsed < 63
          ? '银印 · 准时送达'
          : '铜印 · 全部送达') +
      '\n43 秒内获金印，63 秒内获银印。\n自由航行时按 J 可再次接单。';
  }
  $('info').textContent = detail;
}
function resume() {
  if (win) river.stage = -1;
  paused = win = false;
  $('notice').hidden = true;
  previous = 0;
  keys.clear();
  audio();
}
function reset() {
  if (!downtown) {
    returnStreet = false;
    select(7);
    if (paused) resume();
    return;
  }
  shortcut = 7;
  river.reset();
  keys.clear();
  view = 0;
  yaw = pitch = camHeading = idle = 0;
  zoom = 7.06;
  toastEnd = 0;
  if (paused) resume();
  say('已回到南港', 1.2);
}
function hud() {
  const p = river.player;
  $('speed').textContent = (abs(p.speed) * 1.944).toFixed(1);
  $('guide').hidden = (river.moving && river.time > 5.8) || !!river.target;
  $('toast').hidden = river.time >= toastEnd;
  $('status').hidden = !river.target;
  $('accept').textContent = river.target ? '取消 E' : '靠岸 E';
  if (river.target) {
    const q = river.target;
    $('goal').textContent = q.name;
    $('sub').textContent = '邮路 ' + (river.stage + 1) + ' / 4  ·  ' + fmt(river.elapsed);
    const angle = Math.atan2(q.x - p.x, p.z - q.z) - camHeading - yaw;
    $('needle').style.transform = 'rotate(' + (angle - PI / 2) + 'rad)';
    $('hint').textContent =
      river.dist > 2.87
        ? Math.ceil(river.dist) + ' 米 · 进入金圈'
        : abs(p.speed) >= 1.32
          ? '按住刹车停稳'
          : '投递中…';
  } else {
    const q = river.foot || p,
      near = nearest(q.x, q.z),
      home = abs(q.x) < 26 && q.z < 12 && q.z > -91;
    $('goal').textContent = home
      ? q.z > -41
        ? '拱桥水街'
        : q.z > -61
          ? '东市水巷'
          : '钟楼湾'
      : near.d < 15
        ? neighborhoods[near.o.theme]
        : port.r < 175
          ? '主城外港'
          : near.d < 75
            ? neighborhoods[near.o.theme]
            : '海上列车航线';
    $('sub').textContent = river.lookout
      ? '南港 · 观景台'
      : river.foot
        ? '步行 · 滨水长廊'
        : '水巷邮差 · 自由航行';
    $('dial').hidden = !!river.foot || river.lookout;
    $('accept').textContent = river.lookout ? '登船 E' : river.foot ? '回船 E' : '靠岸 E';
    $('status').hidden = river.lookout || !!river.foot;
    $('hint').textContent = home
      ? '穿过钟楼桥洞 · 前往主城'
      : port.r < 172 && p.z <= -92
        ? '主城水梯  Q  上行'
        : '主城外港  ' + Math.round(max(0, (port.r - 151) * ratio)) + ' 米';
    $('needle').style.transform =
      'rotate(' + (Math.atan2(-q.x, q.z + north) - camHeading - yaw - PI / 2) + 'rad)';
    const dock = berthNear(q),
      yard = Math.hypot(q.x - yardX, q.z - yardZ) < 107;
    if (yard) $('goal').textContent = '弗兰奇之家';
    if (!river.lookout && (dock.d < 39 || river.foot || yard)) {
      $('status').hidden = false;
      $('needle').hidden = false;
      const b = dock.q;
      let message = river.foot
        ? dock.ready
          ? '按 E 上船'
          : '最近码头 · ' + Math.ceil(dock.d) + ' 米'
        : dock.ready
          ? '台阶入口 · E 上岸'
          : dock.d < 3.25
            ? '空格减速 · E 上岸'
            : b.id + ' · ' + Math.ceil(dock.d) + ' 米';
      let x = b.bx,
        z = b.bz;
      if (q.o && inMarket(q.o, q.x, q.z) && !dock.ready) {
        const inside = abs(q.z - q.o.z) < q.o.d / 2 - 12;
        $('sub').textContent = '步行 · 穿街市集';
        message = inside ? 'T 领取特产 · B 查看购物袋' : '穿过拱廊 · 对岸也可上船';
      }
      if (river.foot && yard && !dock.ready) {
        x = yardX + 3.6;
        z = yardZ - 3;
        if (q.h > 2.7 && q.z < yardZ + 4) {
          x = b.bx;
          z = b.bz;
          message = '回船 · 穿过空地前往东岸台阶';
        } else
          message =
            Math.hypot(q.x - x, q.z - z) < 4.6
              ? 'T 操作吊机 · 回船沿原路下阶'
              : '拆船工坊 · 右侧红色拉杆';
        $('sub').textContent = '东北海岸 · 拆船码头';
      }
      if (river.foot && b.id === '南港栈桥' && !dock.ready) {
        x = 0.67;
        z = 1.5;
        message =
          Math.hypot(q.x - x, q.z - z) < 4.2
            ? q.x < 0.67
              ? 'T 领取舞会面具'
              : 'T 领取水水肉'
            : '条纹棚 · 面具与水水肉';
      }
      $('hint').textContent = message;
      $('needle').style.transform =
        'rotate(' +
        (Math.atan2(x - q.x, q.z - z) - (river.foot ? q.h : camHeading) - yaw - PI / 2) +
        'rad)';
      if (dock.ready) $('accept').textContent = river.foot ? '上船 E' : '上岸 E';
    }
    const mode = river.lookout ? 'terrace' : river.foot ? 'foot' : 'sailing';
    if ($('guide').dataset.mode !== mode) {
      $('guide').innerHTML = river.lookout
        ? '<span><kbd>W</kbd>出航</span><span>拖动环视</span><span><kbd>M</kbd>全城地图</span><span><kbd>J</kbd>接单</span><span><kbd>H</kbd>净屏</span>'
        : river.foot
          ? '<span>W 向前 · S 后退 · Shift 跑 · C 切换人称 · E 上船</span>'
          : guide;
      $('guide').dataset.mode = mode;
    }
    if (river.lookout || river.foot) $('guide').hidden = false;
  }
}
function full() {
  (document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
  ).catch(() => say('浏览器未允许全屏'));
}
function marketGate() {
  if (cine.on) toggleStudio();
  const row = blocks.find((o) => o.id === 12),
    dock = berths.find((b) => b.o === row && b.nz === 1);
  select(7);
  river.place(dock.bx, dock.bz, 0);
  river.landing();
  const f = river.foot;
  Object.assign(f, { x: row.x + market(row).offset, z: row.s - 12.47, h: 0, y: 1.98 });
  tickFeet(0);
  say('柠檬港 · 沿拱廊穿过市集，按 C 换视角');
}
$('market').onclick = () => {
  if (!paused && !cine.on) {
    audio();
    marketGate();
  }
};
const commands = {
  KeyY: marketGate,
  KeyP: () => (paused ? resume() : modal()),
  Escape: () => (paused ? resume() : modal()),
  KeyF: full,
  KeyR: reset,
  KeyC: changeView,
  KeyG: enterStreet,
  KeyB: shoppingBag,
  KeyJ: () => {
    if (downtown && !river.foot) order();
  },
  KeyT: shop,
  KeyQ: () => lift(1),
  KeyZ: () => lift(-1),
  KeyE: action,
  KeyH: () => {
    $('hud').classList.toggle('off', (hidden = !hidden));
  },
  KeyM: toggleMap,
  KeyN: () => {
    sound = !sound;
    $('sound').textContent = sound ? '声音开' : '声音关';
    if (sound) audio();
    else if (ctx) ctx.suspend();
  },
};
for (const [id, fn] of Object.entries({
  pause: commands.KeyP,
  full,
  atlas: toggleMap,
  accept: action,
  view: changeView,
  sound: commands.KeyN,
  resume,
  reset,
})) {
  $(id).onclick = () => {
    $(id).blur();
    audio();
    fn();
  };
}
const cine = story(world, atlas, river, clouds, buoy);
const tour = playable({
  ambience: () => ctx,
  underwater,
  world,
  atlas,
  river,
  clouds,
  keys,
  cine,
  select,
  advance,
  draw,
  marketGate,
  action,
  changeView,
  commands,
  audio,
  resize,
  quiet(yes) {
    sound = !yes;
    if (yes && ctx) ctx.suspend();
  },
  prepare: (z, angle, tilt) => {
    hidden = true;
    paused = false;
    view = 0;
    $('hud').classList.add('off');
    $('notice').hidden = true;
    boom = 1;
    yaw = 0;
    pitch = tilt;
    idle = river.time + 1.7;
    camHeading = angle;
    zoom = z;
    pierEase = null;
    previous = 0;
  },
  values: () => ({ view, hidden, paused, pitch, camHeading }),
});
function toggleStudio() {
  keys.clear();
  paused = win = false;
  previous = 0;
  if (cine.on) {
    cine.stop();
    select(7);
    renderer.shadowMap.needsUpdate = true;
    $('hud').classList.toggle('off', (hidden = false));
  } else {
    if (ctx) ctx.suspend();
    cine.start(shortcut === 16 ? cine.index('yard') : 0);
  }
}
function startCourse() {
  if (!cine.on) toggleStudio();
  cine.auto = false;
  cine.take(cine.index('jump'));
  cine.key('Space');
  if (!document.getElementById('studio').hidden) cine.key('KeyH');
}
$('rooftops').onclick = startCourse;
$('shoot').onclick = toggleStudio;
$('exitshoot').onclick = toggleStudio;
const controls = new Set([
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
  'ShiftRight',
  'ShiftLeft',
]);
addEventListener('keydown', (e) => {
  if (tour.active) return;
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.tagName === 'SELECT') return;
  if (e.code === 'KeyY' && cine.on) {
    if (!e.repeat) {
      marketGate();
      audio();
    }
    return;
  }
  if (e.code === 'KeyL') {
    if (!e.repeat) startCourse();
    return;
  }
  if (e.code === 'KeyV' || (cine.on && e.code === 'Escape')) {
    if (!e.repeat) toggleStudio();
    return;
  }
  if (cine.on) {
    if (e.code === 'F11' || e.code === 'F5') return;
    e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'KeyF') full();
      else cine.key(e.code);
    }
    return;
  }
  if (controls.has(e.code) || commands[e.code]) e.preventDefault();
  if (e.repeat) return;
  audio();
  if (paused && e.code === 'Enter') return resume();
  if (commands[e.code] && (!paused || ['KeyP', 'Escape', 'KeyR', 'KeyF'].includes(e.code)))
    commands[e.code]();
  else if (!paused && controls.has(e.code)) keys.add(e.code);
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  cine.keys.delete(e.code);
});
addEventListener('blur', () => {
  keys.clear();
  drag = null;
});
document.addEventListener('visibilitychange', () => {
  if (tour.active) {
    tour.blur();
    return;
  }
  if (document.hidden && cine.on) cine.hold();
  else if (document.hidden && !paused) modal();
});
canvas.addEventListener('pointerdown', (e) => {
  if (paused || (tour.active && tour.state.paused)) return;
  audio();
  drag = [e.clientX, e.clientY, e.pointerId];
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag[2]) return;
  if (!downtown && port.overview) {
    port.orbit -= (e.clientX - drag[0]) * 0.005;
    port.elev = clamp(port.elev + (e.clientY - drag[1]) * 0.003, 0.035, 1.51);
    drag[0] = e.clientX;
    drag[1] = e.clientY;
    return;
  }
  yaw = wrap(yaw - (e.clientX - drag[0]) * 0.005);
  pitch = clamp(pitch + (e.clientY - drag[1]) * 0.0025, river.foot || port.walk ? -1.06 : -0.58, 0.38);
  drag[0] = e.clientX;
  drag[1] = e.clientY;
  idle = clock() + 1.43;
});
canvas.addEventListener('lostpointercapture', () => {
  drag = null;
});
canvas.addEventListener('dblclick', () => {
  yaw = pitch = 0;
});
canvas.addEventListener(
  'wheel',
  (e) => {
    if (!downtown && port.overview) {
      port.distance = clamp(port.distance + e.deltaY * 0.26, 172, 980);
      return;
    }
    zoom = clamp(zoom + 0.006 * e.deltaY, 4.9, 10.4);
  },
  { passive: true },
);
document.querySelectorAll('[data-key]').forEach((el) => {
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    audio();
    keys.add(el.dataset.key);
    el.classList.add('down');
  };
  el.onlostpointercapture = () => {
    keys.delete(el.dataset.key);
    el.classList.remove('down');
  };
});
const press = (a, b) => +(keys.has(a) || keys.has(b));
function advance(dt) {
  const before = river.stage;
  const forward = press('KeyW', 'ArrowUp') - press('KeyS', 'ArrowDown');
  const steer = press('KeyD', 'ArrowRight') - press('KeyA', 'ArrowLeft');
  // Integrate the entire display interval. Avoid 1/90 and 2/90 displacement
  // alternating on 60 Hz displays, while bounding individual collision steps.
  const count = Math.ceil(dt * 120 - 1e-7),
    step = count > 0 ? dt / count : 0;
  for (let i = 0; i < count; i++) {
    if ((forward || steer) && yaw) faceView();
    if (!downtown) {
      cityT += step;
      if (returnStreet && (forward || steer)) {
        select(shortcut);
        break;
      }
      const transferring = port.lift;
      atlas.move(step, forward, steer, keys.has('Space'), press('ShiftLeft', 'ShiftRight'));
      if (transferring && !port.lift && port.deck === 0) {
        downtown = true;
        river.time = cityT;
        river.place(ratio * port.r * sin(port.a), ratio * port.r * cos(port.a) - north, port.h);
        shortcut = 0;
        camHeading = port.h;
        renderer.shadowMap.needsUpdate = true;
      }
    } else river.step(step, forward, steer, keys.has('Space'), press('ShiftLeft', 'ShiftRight'));
    tickFeet(step);
  }
  if (before !== river.stage && before >= 0) {
    bell(704 + before * 99);
    say(stops[before].name + ' · 已送达');
    if (river.stage === stops.length) modal(true);
  }
  if (ctx && sound && !paused) {
    water.gain.setTargetAtTime(
      0.026 +
        0.024 * abs(downtown ? river.player.speed : port.v * 0.45) +
        0.005 * sin(river.time * 1.61),
      ctx.currentTime,
      0.09,
    );
    band.frequency.setTargetAtTime(
      551 + abs(downtown ? river.player.speed : port.v * 0.45) * 102 + sin(river.time * 2.32) * 110,
      ctx.currentTime,
      0.12,
    );
  }
}
function draw(dt) {
  if (!downtown) {
    if (!drag && cityT > idle && abs(port.v) > 0.25 && !port.walk) {
      yaw *= Math.exp(-3.4 * dt);
      pitch *= Math.exp(-2.44 * dt);
    }
    updateCity(dt);
  } else {
    const got = atlas.seaLevel(river.player, river.time, hidden);
    if (got) {
      say(got + ' 号船坞 · 获得邮戳');
      bell(880);
    }
    lens(dt);
    atlas.bubble.update(
      river.foot || view === 1 ? camera : world.boats.data[0].vessel,
      river.time,
      !!river.foot || view === 1,
      river.player.speed,
      river.player.turn,
      river.lookout,
    );
    if (!hidden) {
      district();
      hud();
    }
    world.paint(river);
  }
  if (!hidden) locator();
}
function frame(now) {
  if (paused) return;
  const ms = previous ? max(0, now - previous) : 0;
  previous = now;
  const dt = min(ms * 0.001, 0.096);
  if (pendingSize && !tour.state.paused) {
    pendingSize = false;
    resize();
  }
  if (tour.active) tour.tick(dt);
  else if (cine.on) cine.draw(ms * 0.001);
  else {
    advance(dt);
    draw(dt);
  }
  if (!cine.on && ms > 0 && ms < 250) {
    avg += ms;
    frames++;
    if (frames >= 110) {
      if (avg / frames > 33 && quality > 0.69) {
        quality -= 0.12;
        pendingSize = true;
      } else if (avg / frames < 18.7 && quality < 0.99) {
        quality += 0.12;
        pendingSize = true;
      }
      frames = 0;
      avg = 0;
    }
  }
}
const boarding = $('boarding'),
  meter = boarding.querySelector('progress');
const phase = (n, s) => {
  meter.value = n;
  $('phase').textContent = s;
};
function block(e) {
  if (boarding.isConnected) e.stopImmediatePropagation();
}
addEventListener('keydown', block, true);
async function startGame() {
  select(7);
  phase(2, '准备船只、玩家和声音');
  const [, , crew, reef] = await Promise.all([
    cine.ready,
    atlas.express.ready,
    loadCrew(world, tour, river, cine),
    oceanLife(world),
  ]);
  reef.attachOldStreet(crew.drowned);
  world.scene.userData.reef = reef;
  world.scene.userData.realTime = crew.update;
  if (TEST_BUILD) window.testRig.crew = crew;
  // Exercise the real materials, skinned meshes and render targets behind
  // the loading screen. The story clock, controls and audio stay stopped.
  const preview = [
    [2, 4, '准备全城远景'],
    [3, 4, '准备水面和倒影'],
    [4, 3, '准备登岸脚步'],
    [5, 1.6, '准备东岸长廊'],
    [9, 0.85, '准备工坊灯光'],
    [6, 14, '准备飞跃和跟拍'],
    [12, 2, '准备海列车'],
    [15, 11, '准备雪景和火光'],
    [20, 3, '准备出航'],
  ];
  cine.start(2, true);
  for (const [k, [i, t, label]] of preview.entries()) {
    phase(3 + k, label);
    await new Promise(requestAnimationFrame);
    cine.take(i);
    cine.t = t;
    cine.draw(0);
  }
  cine.stop();
  cine.clock = 0;
  select(7);
  resize();
  if (location.hash.startsWith('#take') || document.body.hasAttribute('data-studio')) {
    cine.start(
      clamp(
        (Number(location.hash.slice(5)) || Number(document.body.dataset.studio) || 1) - 1,
        0,
        cine.total - 1,
      ),
      !!location.hash,
    );
    cine.draw(0);
  } else if (location.hash === '#classic') {
    draw(0);
  } else {
    tour.enter(location.hash === '#market' ? 3 : 1);
    tour.tick(0);
  }
  await new Promise(requestAnimationFrame);
  boarding.remove();
  removeEventListener('keydown', block, true);
  previous = 0;
  renderer.setAnimationLoop(frame);
}
startGame().catch((e) => {
  console.error(e);
  $('phase').textContent = '场景准备失败，请刷新重试';
  meter.hidden = true;
});
// A local test build can step the same simulation with deterministic input.
if (TEST_BUILD)
  window.testRig = {
    tour,
    utils: T,
    cine,
    atlas,
    select,
    port,
    river,
    world,
    keys,
    advance,
    draw,
    frame,
    reset,
    pause: () => renderer.setAnimationLoop(null),
    state: () => ({ paused, win, hidden, quality, view, yaw, zoom }),
  };
