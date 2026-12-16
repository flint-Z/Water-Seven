import { shorelineDetail } from './distance.js';
import { frontage } from './waterfront.js';
import { seaTrain } from './rail.js';
import { finish } from './look.js';
import * as T from 'three';
import {
  approach,
  guide,
  center,
  heights,
  top,
  plan,
  afloat,
  loggia,
  pavement,
  crossStreet,
  dock,
  outer,
  inner,
} from './terrace.js';
import { locals } from './traffic.js';
import { parcels } from './bubble.js';
import { launch, swim } from './boats.js';
import { north, scale as ratio } from './plan.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { lagoon, floatBoat } from './lagoon.js';
import { noise } from './world.js';
import { build, V } from './city.js';
import { atmosphere, cascades } from './effects.js';
import { wrap, clamp } from './river.js';
const { sin, cos, PI, hypot, abs, min, max, atan2 } = Math,
  tau = 2 * PI;
export const places = ['外港', '花市环街', '面包街', '船匠街', '书铺街', '风车街', '大喷泉', '拱桥水街'];

const stampAngles = [0, 0.57, 2.51, -1.84, -0.34, 1.72, -2.52];
const smooth = (x) => {
  x = clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};
function coast(a) {
  let R = 113;
  const land = (b, r, w) => {
    const q = abs(wrap(a - b));
    if (q < w) R = max(R, r);
  };
  land(0, 124, 0.205);
  for (const block of frontage) land(block.angle, block.edge, 0.048);
  for (let i = 0; i < 7; i++) {
    let b = ((i - 1.5) * tau) / 7;
    land(b, 121, 0.087);
    land(b + 0.192, 132, 0.08);
    land(b - 0.192, 132, 0.08);
    if (i > 1) land(((i - 0.5) * tau) / 7, 148, 0.164);
  }
  for (let s of [-1, 1]) {
    land(s * 0.914, 155, 0.154);
    land(s * 1.117, 153, 0.057);
    land(s * 1.25, 153, 0.157);
    land(s * 1.796, 157, 0.112);
  }
  return R;
}
export function cityView(world) {
  const { renderer } = world;
  const scene = new T.Scene(),
    time = { value: 0 },
    camera = new T.PerspectiveCamera(49, 1, 0.14, 3600);
  scene.fog = new T.FogExp2(0xbde2fa, 0.00118);
  const city = build(),
    { root, mat, liquids, levels, signs, track } = city;
  scene.add(root);
  const staticDetail = shorelineDetail(city.batches);
  const light = new T.DirectionalLight(0xffedcd, 2.21);
  light.position.set(-102, 176, 107);
  light.castShadow = true;
  Object.assign(light.shadow.camera, {
    left: -171,
    right: 171,
    bottom: -173,
    top: 173,
    near: 1,
    far: 553,
  });
  light.shadow.mapSize.setScalar(3072);
  light.shadow.bias = -0.00019;
  light.shadow.normalBias = 0.086;
  scene.add(light, light.target, new T.HemisphereLight(0xe6f1ff, 0xa1b6da, 1.63));
  const sea = atmosphere(scene, time);
  cascades(scene, time, liquids);
  const rig = launch(0, true),
    boat = rig.vessel;
  scene.add(boat);
  boat.traverse((o) => {
    o.castShadow = false;
  });
  const player = { value: new T.Vector3() },
    heading = { value: 0 },
    speed = { value: 0 };
  // The sea and terrace canals share the same wave model as the downtown route.
  sea.geometry = world.sea.geometry;
  const seaFleet = {
    vectors: Array.from({ length: 8 }, () => new T.Vector4(1e4, 1e4, 0, 1)),
    motion: Array.from({ length: 8 }, () => new T.Vector4(1, 0, 0, 0)),
  };
  const oceanTrail = lagoon(sea, time, seaFleet, noise);
  const log = Array.from({ length: 8 }, () => new T.Vector3());
  let lastDeck = -1,
    lastSample = -10;
  function recordWake(out, x, z, t, size) {
    const x0 = x - 1.21 * size * sin(s.h),
      z0 = z + 1.21 * size * cos(s.h);
    if (
      s.deck !== lastDeck ||
      t < lastSample ||
      t - lastSample > 0.65 ||
      hypot(x0 - log[0].x, z0 - log[0].y) > 6
    ) {
      for (const v of log) v.set(x0, z0, t);
      lastSample = t;
      lastDeck = s.deck;
    } else if (t - lastSample > 0.32 || hypot(x0 - log[1].x, z0 - log[1].y) > size * 1.95) {
      for (let j = 7; j > 0; j--) log[j].copy(log[j - 1]);
      lastSample = t;
    }
    log[0].set(x0, z0, t);
    let len = 0;
    for (let j = 0; j < 8; j++) {
      const v = log[j];
      if (j) len += hypot(v.x - log[j - 1].x, v.y - log[j - 1].y) / size;
      out[j].set(v.x, v.y, len, t - v.z);
    }
  }
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 wp;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;',
      );
    s.fragmentShader =
      'varying vec3 wp;\n' +
      finish +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
   diffuseColor.rgb=masonry(diffuseColor.rgb,wp);
   float radius=length(vec2(wp.x,wp.z));
   if((abs(radius-108.)<.12&&wp.y<28.)||(abs(radius-35.)<.13&&wp.y>62.)){
    vec2 uv=vec2(atan(wp.x,wp.z)*radius/4.24,wp.y/1.56);
    uv.x+=.5*floor(mod(uv.y,2.));
    vec2 q=abs(fract(uv)-.5);
    float b=fract(sin(dot(floor(uv),vec2(34.1,7.35)))*1782.2);
    diffuseColor.rgb*=.87+.16*b-.19*smoothstep(.45,.50,max(q.x,q.y));}
   diffuseColor.rgb*=mix(vec3(.51,.64,.86),vec3(1.),smoothstep(0.,7.,wp.y));`,
      );
  };
  // Inactive canals and the upper basins share island-local coordinates,
  // even when the entire city moves into the full-size harbour scene.
  const water = new T.ShaderMaterial({
    uniforms: { time },
    side: T.DoubleSide,
    vertexShader: `uniform float time;varying vec3 basin;
   void main(){
    basin=(instanceMatrix*vec4(position,1.)).xyz;
    float r=length(basin.xz);
    if(basin.y>74.){
     float a=mod(atan(basin.x,basin.z)+.17,.62831853)-.31415926;
     float d=length(vec2(r-33.27,r*a));
     float w=smoothstep(8.,12.,r)*(1.-smoothstep(34.,35.88,r));
     basin.y+=w*(.076*sin(r*1.87+time*3.21)+.21*exp(-.24*d)*sin(d*5.14-5.7*time));
    }
    gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(basin,1.);
   }`,
    fragmentShader:
      noise +
      `uniform float time;varying vec3 basin;
   void main(){
    vec2 p=basin.xz;
    float r=length(p),a=atan(p.x,p.y);
    float tier=floor((basin.y-26.)/8.15);
    vec2 d=vec2(r-(108.7-tier*14.72-13.78),r*(mod(a+.39269908,.78539816)-.39269908));
    bool top=basin.y>74.;
    if(top)d=vec2(r-33.27,r*(mod(a+.17,.62831853)-.31415926));
    float swirl=fb(p*.48+vec2(.21*time,-.39*time));
    float folds=fb(p.yx*vec2(.86,2.4)+swirl*1.7+vec2(-.36,.25)*time);
    float dist=length(d)+(swirl-.5)*.85;
    float rush=exp(-dist*(top?.21:.53));
    float froth=(.63+.54*folds)*(1.-smoothstep(.53,top?4.68:2.57,dist));
    float pulse=sin(dist*5.14-5.7*time+folds*2.);
    vec3 col=mix(vec3(.009,.163,.266),vec3(.044,.524,.59),clamp(.85*swirl+.43*folds,0.,1.));
    if(top)col*=.68+.32*smoothstep(9.,25.,r);
    col+=vec3(.058,.22,.23)*rush*max(0.,pulse);
    col+=vec3(.21,.33,.36)*smoothstep(.65,.84,folds+.068*pulse*rush);
    col=mix(col,vec3(.82,.97,1.),clamp(froth+.54*rush*max(0.,pulse)*folds,0.,1.));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`,
  });
  for (const m of root.children) if (m.name.includes(':water')) m.material = water;
  const pool = new T.InstancedMesh(new T.RingGeometry(7.95, 35.84, 192, 36), water, 1);
  pool.setMatrixAt(0, new T.Matrix4().makeRotationX(-PI / 2).setPosition(0, 75.88, 0));
  scene.add(pool);
  // One live reflecting surface moves between canal decks. Other levels use cheaper water.
  const stripGeometries = center.map((r, d) =>
    d === 0
      ? null
      : new T.RingGeometry(
          d === 6 ? 7.96 : top(d) - 14.7,
          d === 6 ? 35.88 : top(d) - 0.46,
          d === 6 ? 318 : Math.ceil(r * 11),
          d === 6 ? 68 : 46,
        ),
  );
  const active = new Reflector(stripGeometries[1], {
    textureWidth: 960,
    textureHeight: 540,
    multisample: 0,
    clipBias: 0.0001,
  });
  active.rotation.x = -PI / 2;
  scene.add(active);
  const vectors = Array.from({ length: 8 }, () => new T.Vector4(999, 999, 0, -1));
  const motion = Array.from({ length: 8 }, () => new T.Vector4(0.53, 0, 0, 0));
  const path = lagoon(active, time, { vectors, motion }, noise, 0.53);
  const shoreStart = active.material.fragmentShader.indexOf('  float bank='),
    shoreEnd = active.material.fragmentShader.indexOf('  col*=.98');
  active.material.fragmentShader =
    active.material.fragmentShader.slice(0, shoreStart) +
    `
  float nearWater=.62;
  float shore=.24;
  vec3 col=mix(vec3(.021,.224,.446),vec3(.012,.489,.466),.36+low*.54);
 ` +
    active.material.fragmentShader.slice(shoreEnd);

  active.material.fragmentShader = active.material.fragmentShader.replace(
    'warp=clamp(1.12/dist,.019,.148)',
    'warp=clamp(.44/dist,.009,.092)',
  );
  const canalMeshes = levels.map((_, i) =>
    root.children.find((m) => m.name.startsWith('Level ' + (i + 1) + ' Stone:water_')),
  );
  canalMeshes.push(pool);
  const ocean = new T.Mesh(
    new T.CircleGeometry(2560, 180),
    new T.MeshBasicMaterial({ color: 0x309ecf }),
  );
  ocean.rotation.x = -PI / 2;
  scene.add(ocean);
  const oldPre = active.onBeforeRender;
  active.onBeforeRender = function (...args) {
    ocean.visible = false;
    oldPre.apply(this, args);
    ocean.visible = true;
  };
  // One atlas of shop fascias, used only as lettering on 3D shop signs.
  const board = document.createElement('canvas');
  board.width = 512;
  board.height = 896;
  const ctx = board.getContext('2d'),
    labels = [...new Set(signs.map((s) => s[0]))];
  ctx.font = 'bold 78px Georgia';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff1bd';
  labels.forEach((v, i) => ctx.fillText(v, 256, 128 * i + 91, 471));
  const tex = new T.CanvasTexture(board);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const verts = [],
    uv = [];
  for (let [name, pt, ang, width] of signs) {
    const i = labels.indexOf(name);
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ]) {
      let x = (u - 0.5) * width * 0.82;
      verts.push(
        pt.x + x * cos(ang) + 0.017 * sin(ang),
        pt.y + (v - 0.5) * 0.38,
        pt.z - x * sin(ang) + 0.017 * cos(ang),
      );
      uv.push(u, 1 - (i + 1 - v) / 7);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })));

  // The commuter service follows the rail spline. Each carriage has its own bogie direction.
  const express = seaTrain(scene, track);
  // The mill district has moving sails above its skyline.
  const mills = [];
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + 0.29,
      hub = new T.Group(),
      wheel = new T.Group();
    hub.position.set(sin(a) * 37, 72.46, cos(a) * 37);
    hub.rotation.y = a;
    const wood = new T.MeshLambertMaterial({ color: 0x803a2c }),
      cloth = new T.MeshLambertMaterial({ color: i % 2 ? 0xffe3ac : 0xfff7df });
    const base = new T.Mesh(new T.CylinderGeometry(1.4, 2.03, 5.8, 14), cloth);
    base.position.y = -1.05;
    hub.add(base);
    const roof = new T.Mesh(new T.ConeGeometry(1.86, 2.12, 12), wood);
    roof.position.y = 2.9;
    hub.add(roof);
    const axle = new T.Mesh(new T.CylinderGeometry(0.37, 0.37, 2, 10), wood);
    axle.rotation.x = PI / 2;
    axle.position.z = 1.84;
    hub.add(axle);
    wheel.position.z = 2.63;
    for (let j = 0; j < 4; j++) {
      let arm = new T.Group();
      arm.rotation.z = (j * PI) / 2;
      wheel.add(arm);
      let beam = new T.Mesh(new T.BoxGeometry(0.13, 4.53, 0.14), wood);
      beam.position.y = 2.23;
      arm.add(beam);
      const sail = new T.Mesh(new T.BoxGeometry(0.819, 3.4, 0.062), cloth);
      sail.position.set(0.435, 2.68, 0);
      arm.add(sail);
      for (let k = 0; k < 3; k++) {
        let edge = new T.Mesh(new T.BoxGeometry(0.88, 0.067, 0.083), wood);
        edge.position.set(0.421, 1.03 + k * 1.643, 0.01);
        arm.add(edge);
      }
    }
    hub.add(wheel);
    scene.add(hub);
    mills.push(wheel);
  }
  const rings = [];
  const support = new T.Group();
  scene.add(support);
  const shaft = new T.Mesh(
    new T.CylinderGeometry(1.18, 1.44, 1, 28, 1, true),
    new T.ShaderMaterial({
      uniforms: { time },
      side: T.DoubleSide,
      vertexShader:
        'varying vec2 U;void main(){U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 U;uniform float time;
    void main(){
      float stripe=sin(U.x*163.36+3.*sin(U.y*24.-time*3.2+sin(U.x*37.7)));
      float flow=sin(U.y*44.-time*8.+stripe*3.);
      vec3 col=mix(vec3(.031,.38,.76),vec3(.54,.9,1.),.37+.25*stripe+.18*flow);
      col+=.45*smoothstep(.86,1.,U.y);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  support.add(shaft);
  for (let i = 0; i < 2; i++) {
    let hoop = new T.Mesh(
      new T.TorusGeometry(1.34, 0.086, 8, 32),
      new T.MeshLambertMaterial({ color: i ? 0xffdb87 : 0x36536a }),
    );
    hoop.rotation.x = PI / 2;
    hoop.position.y = -0.32 + 0.17 * i;
    support.add(hoop);
  }
  const disk = new T.Mesh(
    new T.CylinderGeometry(1.36, 1.32, 0.22, 36),
    new T.MeshLambertMaterial({ color: 0x5fcced }),
  );
  disk.position.y = -0.134;
  support.add(disk);
  for (let i = 0; i < 13; i++) {
    const deck = max(0, i - 6),
      theta = deck ? stampAngles[deck] : ((i - 1.5) * tau) / 7;
    const r = deck ? center[deck] : 160.5;
    const p = V(r * sin(theta), heights[deck], r * cos(theta)),
      s = deck ? 0.66 : 2.4;
    const mat = new T.MeshBasicMaterial({ color: 0xffda7b });
    const ring = new T.Mesh(new T.TorusGeometry(2.16 * s, 0.071 * s, 6, 52), mat);
    ring.position.copy(p);
    ring.position.y += 0.119;
    ring.rotation.x = PI / 2;
    scene.add(ring);
    const diamond = new T.Mesh(new T.OctahedronGeometry(0.488 * s), mat);
    scene.add(diamond);
    const id = i + 1;
    rings.push({ id, p, s, deck, theta, ring, diamond, mat });
  }
  let stamps = new Set();
  try {
    stamps = new Set(JSON.parse(localStorage.getItem('lagoon.postmarks.v1') || '[]'));
  } catch {}
  const state = {
    deck: 0,
    r: 148,
    a: 0.052,
    h: 0,
    v: 0,
    turn: 0,
    overview: true,
    orbit: 0.087,
    elev: 0.55,
    distance: 542,
    walk: false,
    lift: null,
    y: 0,
    theta: 0,
    bank: 0,
  };
  const s = state;
  const shops = {
    FRUTTA: '橘子摊',
    FORNO: '面包坊',
    CAFFÈ: '咖啡馆',
    MARINA: '船具行',
    FIORI: '花店',
    LIBRI: '书店',
    GELATO: '冰淇淋店',
  };
  const rewards = {
    FRUTTA: '蜜橘',
    FORNO: '海盐面包',
    CAFFÈ: '手冲咖啡',
    MARINA: '铜罗盘',
    FIORI: '蓝风铃',
    LIBRI: '航海图',
    GELATO: '柠檬雪糕',
  };
  let bag = new Set();
  try {
    bag = new Set(JSON.parse(localStorage.getItem('lagoon.goods.1') || '[]'));
  } catch {}
  const life = locals(scene, world),
    bubble = parcels(bag);
  scene.add(camera);
  world.scene.add(world.camera);
  function stall() {
    if (!s.walk || s.overview) return null;
    let near = Infinity,
      name;
    for (const [title, , a, , i] of signs)
      if (i === s.deck - 1) {
        let dist = hypot(abs(wrap(a - s.a)) * s.r, top(s.deck) - 6.19 - s.r);
        if (dist < near) {
          name = title;
          near = dist;
        }
      }
    return near < 2.01 ? { name, label: shops[name], item: rewards[name], owned: bag.has(name) } : null;
  }
  function collect() {
    const q = stall();
    if (!q) return;
    bag.add(q.name);
    bubble.show(true);
    try {
      localStorage.setItem('lagoon.goods.1', JSON.stringify([...bag]));
    } catch {}
    return q;
  }
  function warp(deck, a = deck && deck < 6 ? 0 : deck ? 0.144 : 0.052) {
    Object.assign(s, {
      berth: null,
      pilot: null,
      deck,
      r: deck ? center[deck] : 148,
      a,
      h: deck === 6 ? PI / 2 - a : -a,
      v: 0,
      turn: 0,
      overview: false,
      walk: false,
      lift: null,
      y: heights[deck],
      bank: 0,
    });
    s.theta = s.h;
  }
  function elevator(change) {
    if (s.lift || s.walk || s.deck + change < 0 || s.deck + change > 6) return false;
    s.overview = false;
    let angle = (Math.round(s.a / (PI / 4)) * PI) / 4;
    if (s.deck === 0 || (s.deck === 1 && change < 0)) angle = Math.round(s.a / PI) * PI;
    const r = s.r,
      deck = s.deck + change;
    s.pilot = null;
    s.lift = {
      deck,
      angle,
      a: s.a,
      r,
      y: s.y,
      u: 0,
      span: Math.max(1, (Math.abs(s.a - angle) * r) / 35),
      high: min(s.deck, deck) === 0,
    };
    s.v = s.turn = 0;
    return true;
  }
  function move(dt, forward, steer, brake, boost) {
    if (s.overview && (forward || steer)) s.overview = false;
    if (s.overview) return;
    if (s.lift) {
      const l = s.lift;
      l.u += dt;
      const u = smooth((l.u - l.span) / (l.high ? 3.36 : 2.12)),
        approach = smooth(l.u / l.span);
      const r1 = l.deck === 0 ? 133 : center[l.deck];
      s.a = l.a + (l.angle - l.a) * approach;
      let start = l.r;
      if (s.deck === 0) start = l.r + (133 - l.r) * smooth(approach * 3);
      s.r = start + (r1 - start) * u;
      s.y =
        l.y +
        (heights[l.deck] - l.y) * u +
        (l.high ? 18.5 : max(l.deck, s.deck) === 6 ? 9.6 : 5.3) * sin(PI * u);
      s.h = wrap((l.deck > s.deck ? 0 : PI) - s.a);
      if (u >= 1) {
        warp(l.deck, l.angle);
        s.r = r1;
        if (!s.deck) {
          s.h = PI - s.a;
          s.theta = s.h;
        }
      }
      return;
    }
    if (s.pilot) {
      if (forward || steer || brake) {
        s.pilot = null;
        s.v = 0;
        s.turn = 0;
      } else {
        guide(s, dt);
        return;
      }
    }
    if (s.walk && forward * s.v < 0) s.v = 0;
    const rate = s.walk ? 1.018 : s.deck ? 4.99 : 14.5;
    s.v +=
      ((brake ? 0 : forward * rate * (boost ? (s.walk ? 2.28 : 1.8) : 1) * (forward < 0 ? 0.62 : 1)) -
        s.v) *
      (1 - Math.exp(-dt * (brake ? 10 : s.walk ? 9 : 2.36)));
    s.turn += (steer * (s.walk ? 2.4 : s.deck ? 2 : 1.37) - s.turn) * (1 - Math.exp(-dt * 10));
    s.h = wrap(s.h + s.turn * dt);
    if (s.deck >= 1 && s.deck <= 5) {
      crossStreet(s, dt, steer);
      return;
    }
    const lastAngle = s.a;
    const x = s.r * sin(s.a) + dt * s.v * sin(s.h),
      z = s.r * cos(s.a) - dt * s.v * cos(s.h);
    const ang = s.a + wrap(atan2(x, z) - s.a),
      r = hypot(x, z);
    if (!s.deck) {
      const edge = coast(ang) + 2.94;
      if (edge > s.r + 1.1 && r < edge) {
        s.v *= 0.955;
        s.r += 0.026;
      } else s.a = ang;
      s.r = clamp(max(r, edge > s.r + 1.1 ? s.r : r), coast(s.a) + 2.94, 312);
      const gap = express.clearance(s.r * sin(s.a), s.r * cos(s.a));
      if (gap) {
        s.a = atan2(gap.x, gap.z);
        s.r = hypot(gap.x, gap.z);
        s.v *= 0.78;
      }
    } else {
      s.a = ang;
      if (s.walk) {
        s.r = clamp(r, center[s.deck] - 4.39, center[s.deck] - 3.19);
      } else
        s.r =
          s.deck === 6 ? clamp(r, 10.85, 33.6) : clamp(r, center[s.deck] - 0.63, center[s.deck] + 0.63);
      // Light helm assistance along the narrow curved channels.
      if (!steer && abs(s.v) > 0.5) {
        s.h = wrap(s.h + lastAngle - ang);
        const delta = wrap(PI / 2 - s.a - s.h);
        s.h = wrap(
          s.h +
            (abs(delta) < 1.38 ? delta : abs(delta) > 1.76 ? wrap(delta - PI) : 0) *
              (1 - Math.exp(-dt * 2.7)),
        );
      }
    }
  }
  function land() {
    s.pilot = null;
    return dock(s);
  }
  const look = V(0, 0, 0),
    mark = V();
  function render(t, dt, yaw, pitch, view, zoom, hidden) {
    if (skyline.parent !== scene) {
      scene.add(skyline);
      skyline.position.z = 0;
      skyline.scale.setScalar(1);
      renderer.shadowMap.needsUpdate = true;
    }
    world.districts(scene, 0, 0, t, true);
    time.value = t;
    for (let i = 0; i < mills.length; i++) mills[i].rotation.z = i * 1.4 - t * (0.34 + i * 0.023);
    staticDetail(camera, true);
    scene.fog.density = s.overview ? 0.000294 : 0.0021;
    camera.aspect = world.camera.aspect;
    camera.fov = s.overview ? 42 : s.walk ? 80 : view === 1 ? 78 : s.deck && s.deck < 6 ? 68 : 58;
    camera.updateProjectionMatrix();
    let x = s.r * sin(s.a),
      z = s.r * cos(s.a);
    const scale = s.deck === 0 ? 1 : s.deck === 6 ? 0.85 : 0.42;
    boat.scale.setScalar(s.lift && s.lift.u >= s.lift.span ? 0.56 : scale);
    support.visible = !!s.lift && s.lift.u > s.lift.span;
    if (support.visible) {
      const tall = max(0.07, s.y - min(heights[s.deck], heights[s.lift.deck]) + 0.34);
      support.position.set(x, s.y, z);
      shaft.scale.y = tall;
      shaft.position.y = -0.5 * tall;
    }
    floatBoat(boat, x, z, PI - s.h, t, scale, s.v, s.turn, s.y, s.deck ? 0.53 : 1);
    boat.visible = true;
    rig.person.visible = !s.walk;
    for (const m of boat.children.slice(-2)) m.visible = !s.walk;
    if (s.walk && s.berth) {
      const b = s.berth;
      floatBoat(boat, b.r * sin(b.a), b.r * cos(b.a), PI - b.h, t, scale, 0, 0, s.y, 0.53);
    }
    swim(rig, t, s.walk ? 0 : s.v, s.walk ? 0 : s.turn);
    player.value.copy(boat.position);
    heading.value = s.h;
    speed.value = abs(s.v);
    if (s.overview) {
      const d = s.distance * (camera.aspect < 1.28 ? 1.33 / camera.aspect : 1);
      camera.position.set(
        d * sin(s.orbit) * cos(s.elev),
        24 + d * sin(s.elev),
        66 + d * cos(s.orbit) * cos(s.elev),
      );
      look.set(0, 28, 66);
      camera.lookAt(look);
    } else if (s.lift) {
      camera.position.set(
        x + 21 * cos(s.a) + sin(s.a) * 24,
        s.y + 16,
        z - 21 * sin(s.a) + cos(s.a) * 24,
      );
      look.set(x, s.y + 3, z);
      camera.lookAt(look);
    } else {
      s.theta = s.walk ? s.h : wrap(s.theta + wrap(s.h - s.theta) * (1 - Math.exp(-dt * 10)));
      const angle = s.theta + yaw,
        fx = sin(angle),
        fz = -cos(angle);
      if (s.walk) {
        const bridgeDist = (abs(wrap(s.a * 8)) * s.r) / 8;
        const rise = max(0, 0.65 - 0.047 * bridgeDist * bridgeDist);
        camera.position.set(x, s.y + 1.67 * 0.612 + pavement(s.deck, s.a, s.r), z);
        camera.rotation.set(pitch - 0.294, -angle, 0, 'YXZ');
      } else if (view === 1) {
        camera.position.set(
          x + 0.34 * scale * sin(s.h),
          s.y + 3.18 * scale,
          z - 0.34 * scale * cos(s.h),
        );
        camera.rotation.set(pitch - (s.deck ? 0.277 : -0.089), -angle, 0, 'YXZ');
      } else {
        let dist = zoom * scale * (view === 2 ? 0.65 : 1);
        const safe = (d) => {
          const px = x - d * fx,
            pz = z - d * fz,
            rd = hypot(px, pz);
          if (!s.deck) return rd > coast(atan2(px, pz)) + 0.55;
          return s.deck === 6
            ? rd > 9 && rd < 34.8
            : rd > top(s.deck) - 14.35 &&
                rd < top(s.deck) - 0.71 &&
                afloat(s.deck, atan2(px, pz), rd, 0.125);
        };
        while (dist > 0.7 && !safe(dist)) dist -= 0.14;
        const camX = x - fx * dist,
          camZ = z - fz * dist;
        let h = (view === 2 ? 7.3 : 4.04) * scale - pitch * scale * 3;
        if (s.deck > 0 && s.deck < 6) {
          const { lane, u } = plan(s.deck, atan2(camX, camZ), hypot(camX, camZ));
          const next = min(abs(u - 5.14), abs(u - 9.76));
          if (lane < 3.5) h = min(h, 1.78 - 0.077 * lane * lane + smooth((next - 0.98) / 1.38) * 1.9);
        }
        if (s.deck > 0 && s.deck < 6 && dist < 1.88) {
          const { u, lane } = plan(s.deck, atan2(camX, camZ), hypot(camX, camZ));
          if (u < 3.45 || u > 11.48) h += min(0.71, (1.88 - dist) * 1.32);
        }
        if (s.deck > 0 && s.deck < 6 && hypot(camX, camZ) < top(s.deck) - 11.34) h = min(h, 2.85);
        camera.position.set(camX, s.y + max(h, 1.87 * scale), camZ);
        look.set(
          x + fx * dist * 0.45,
          s.y + (s.deck ? 1.44 : 2.23) * scale + pitch * scale * 3,
          z + fz * dist * 0.45,
        );
        camera.lookAt(look);
      }
    }

    let next = null,
      dist = Infinity,
      got = '',
      target = null;
    for (const q of rings) {
      const active = q.deck === s.deck && !s.overview && !s.lift;
      const d = abs(wrap(s.a - q.theta)) * s.r,
        range = s.deck === 0 ? 9.1 : s.deck === 6 ? 4.6 : s.walk ? 4.67 : 3.1;
      const reach = hypot(d, s.r - hypot(q.p.x, q.p.z));
      if (active && reach < range && !stamps.has(q.id)) {
        stamps.add(q.id);
        got = s.deck ? places[s.deck] : q.id + ' 号船坞';
        try {
          localStorage.setItem('lagoon.postmarks.v1', JSON.stringify([...stamps]));
        } catch {}
      }
      const fresh = !stamps.has(q.id);
      if (active && fresh && reach < dist) {
        next = q.id;
        dist = reach;
        target = q;
      }
      q.diamond.visible = q.ring.visible = active && fresh && !hidden;
      q.diamond.position.copy(q.p);
      q.diamond.position.y += q.s * (1.54 + 0.21 * sin(t * 2.17));
      q.diamond.rotation.y = t * 1.7;
    }
    express.move(t);
    const wet = !!s.deck && !s.lift && !s.overview;
    sea.visible = !wet;
    active.visible = ocean.visible = wet;
    for (let i = 0; i < 6; i++) if (canalMeshes[i]) canalMeshes[i].visible = !wet || i !== s.deck - 1;
    if (wet) {
      active.geometry = stripGeometries[s.deck];
      active.position.y = heights[s.deck];
      vectors[0].set(x, z, sin(s.h), -cos(s.h));
      motion[0].set(scale, abs(s.v), sin(rig.beat), cos(rig.beat));
      if (s.walk) vectors[0].set(999, 999, 0, -1);
      recordWake(path, x, z, t, scale);
    } else {
      sea.position.set(Math.round(x * 4) / 4, 0, Math.round(z * 4) / 4);
      seaFleet.vectors[0].set(x, z, sin(s.h), -cos(s.h));
      seaFleet.motion[0].set(1, abs(s.v), sin(rig.beat), cos(rig.beat));
      recordWake(oceanTrail, x, z, t, 1);
    }
    life.update(s, t, vectors, motion, path);
    if (s.walk && !s.overview && !s.lift) {
      world.player.state.clear = (x, z) => {
        const a = atan2(x, z),
          r = hypot(x, z),
          { alley, u } = plan(s.deck, a, r);
        return (
          pavement(s.deck, a, r) < pavement(s.deck, s.a, s.r) + 0.61 &&
          (u < 5.49 || u > 9.44 || alley < 1.21 || loggia(s.deck, a))
        );
      };
      world.player.walk(scene, camera, t, s.v, 0.612);
    } else world.player.hide();
    bubble.update(
      s.walk || view === 1 ? camera : boat,
      t,
      s.walk || view === 1,
      s.v,
      s.turn,
      s.overview || !!s.lift,
    );
    if (s.overview || s.lift) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    } else world.composite(scene, camera);
    const direction = target ? wrap(target.theta - s.a) : 0;
    return {
      got,
      next,
      dist,
      direction,
      count: stamps.size,
      angle: target ? wrap(atan2(target.p.x - x, z - target.p.z) - s.theta - yaw) : 0,
    };
  }
  const skyline = new T.Group();
  for (let m of [...scene.children])
    if (
      m !== life.group &&
      !m.isLight &&
      !m.isCamera &&
      m !== light.target &&
      m !== boat &&
      m !== support &&
      m !== sea &&
      m !== active &&
      m !== ocean &&
      m.name !== 'Sky'
    )
      skyline.add(m);
  scene.add(skyline);
  // From a rider's eye the shop interiors on upper terraces are hidden by
  // the embankment. Keep the crown, gates and stone banks in the water.
  world.scene.userData.distantTrim = city.batches.filter((o) =>
    /Shops|Inner bank|Railway|boroughs|Shipyards|Harbour houses/.test(o.name),
  );
  world.scene.userData.updateTiers = (eye, full) => staticDetail(eye, full);
  function constrain(p) {
    const z = p.z + north,
      r = hypot(p.x, z) / ratio;
    if (r > 605) return;
    let a = atan2(p.x, z),
      R = coast(a) + 2.94;
    if (r < R) {
      p.x = R * ratio * sin(a);
      p.z = R * ratio * cos(a) - north;
      p.speed *= 0.94;
    }
    const gap = express.clearance(p.x / ratio, (p.z + north) / ratio);
    if (gap) {
      p.x = gap.x * ratio;
      p.z = gap.z * ratio - north;
      p.speed *= 0.8;
    }
  }
  function seaLevel(p, t, hide, railTime = t) {
    if (skyline.parent !== world.scene) {
      world.scene.add(skyline);
      skyline.position.z = -north;
      skyline.scale.setScalar(ratio);
      renderer.shadowMap.needsUpdate = true;
    }
    for (const m of canalMeshes) if (m) m.visible = true;
    time.value = t;
    const r = hypot(p.x, p.z + north) / ratio;
    Object.assign(s, {
      deck: 0,
      r,
      a: atan2(p.x, p.z + north),
      h: p.h,
      v: p.speed,
      theta: p.h,
      overview: false,
      y: 0,
    });
    player.value.set(p.x, 0, p.z);
    speed.value = abs(p.speed);
    for (let i = 0; i < mills.length; i++) mills[i].rotation.z = i * 1.4 - t * (0.34 + i * 0.023);
    express.move(railTime);
    let got = 0;
    for (const q of rings) {
      if (
        !q.deck &&
        !stamps.has(q.id) &&
        hypot(q.p.x * ratio - p.x, q.p.z * ratio - p.z - north) < 9.1 * ratio
      ) {
        stamps.add(q.id);
        got = q.id;
        try {
          localStorage.setItem('lagoon.postmarks.v1', JSON.stringify([...stamps]));
        } catch {}
      }
      q.diamond.visible = q.ring.visible = !hide && !q.deck && !stamps.has(q.id) && r < 244;
      q.diamond.position.copy(q.p);
      q.diamond.position.y += q.s * (1.54 + 0.21 * sin(t * 2.17));
      q.diamond.rotation.y = t * 1.7;
    }
    return got;
  }
  return {
    express,
    life,
    bubble,
    rig,
    approach: () => approach(s),
    seaLevel,
    constrain,
    state,
    scene,
    camera,
    warp,
    move,
    land,
    elevator,
    render,
    city,
    stamps,
    stall,
    collect,
    bag,
  };
}
