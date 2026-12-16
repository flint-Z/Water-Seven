import * as T from 'three';
// All trajectories are stored in lagoon world metres (+Y up). The camera and the keel
// can both turn away from the spray. Water is attached to the bow only at launch.
const { min, max, sin, cos, sqrt, hypot, abs } = Math;
export function breakers(sea, u, height) {
  const MAX = 11060,
    ANCHORS = 32,
    R = 28,
    N = 23;
  const seeds = new Float32Array(MAX * 3),
    dir = new Float32Array(MAX * 3),
    clock = new Float32Array(MAX * 4);
  const spray = new T.BufferGeometry();
  for (const [name, buf, n] of [
    ['position', seeds, 3],
    ['velocity', dir, 3],
    ['life', clock, 4],
  ])
    spray.setAttribute(name, new T.BufferAttribute(buf, n).setUsage(T.DynamicDrawUsage));
  const timer = { value: 0 };
  const foam = `
 float hash2(vec2 v){vec3 v3=fract(v.xyx*vec3(.1213,.1099,.127));
  v3+=dot(v3,v3.yzx+33.33);return fract((v3.x+v3.y)*v3.z);}
 float n2(vec2 v){vec2 q=floor(v),f=fract(v); f=f*f*(3.-2.*f);
 return mix(mix(hash2(q),hash2(q+vec2(1,0)),f.x),mix(hash2(q+vec2(0,1)),hash2(q+1.),f.x),f.y);}
 `;
  const mat = new T.ShaderMaterial({
    uniforms: { now: timer },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float now;attribute vec3 velocity;attribute vec4 life;varying vec4 tone;varying vec2 axis;
 void main(){
  float t=now-life.x,fall=life.y;
  if(t<0.||fall<.001||t>fall+.45){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
  float f=min(t,fall),z=t-fall,age=f/fall;
  float wind=1.-.22*f;
  vec3 p=position+vec3(velocity.x*wind,velocity.y-4.905*f,velocity.z*wind)*f;
  float puff=max(z,0.);
  p.y+=max(0.,puff*(1.56-4.905*puff))*life.w;
  p.xz+=vec2(sin(life.w*123.),cos(life.w*123.))*min(puff,.33)*.92;
  p.xz+=velocity.xz*puff*.142;
  vec3 v=velocity-vec3(0.,9.81*f,0.);
  vec4 eye=viewMatrix*vec4(p,1.);vec3 ev=mat3(viewMatrix)*v;
  gl_Position=projectionMatrix*eye;
  axis=normalize(ev.xy+vec2(.00013));
  float fade=1.-smoothstep(0.,.442,puff);
  tone=vec4((.29+.39*life.w)*fade*(.7+.3*age),clamp(length(ev.xy)*.165,.0,.69)*step(z,0.),puff*2.24,life.w);
  gl_PointSize=clamp(life.z*(1.+.88*age+3.6*puff)/max(.4,-eye.z),1.25,38.);
  if(eye.z>-.42||cameraPosition.y<0.)gl_Position=vec4(2.,2.,2.,1.);
 }`,
    fragmentShader: `varying vec4 tone;varying vec2 axis;
 void main(){
  vec2 q=gl_PointCoord*2.-1.;q.y*=-1.;
  float v=dot(q,axis);float h=dot(q,vec2(-axis.y,axis.x))/(1.-tone.y);
  float r=h*h+v*v;if(r>1.)discard;
  float a=(1.-smoothstep(.045,1.,r))*tone.x;
  vec3 color=mix(vec3(.43,.85,.94),vec3(1.28,1.48,1.6),tone.w);
  gl_FragColor=vec4(color,a);
  #include <colorspace_fragment>
 }`,
  });
  const drops = new T.Points(spray, mat);
  drops.renderOrder = 5;
  drops.name = 'Airborne brine';
  drops.frustumCulled = false;
  sea.add(drops);
  // Two short material sheets per vessel, connected along their recent bow tracks.
  const count = 8 * 2 * R * N,
    mesh = new T.BufferGeometry(),
    tris = [];
  const xyz = new Float32Array(count * 3),
    attrs = new Float32Array(count * 3);
  for (let id = 0; id < 16; id++)
    for (let j = 0; j < R - 1; j++)
      for (let i = 0; i < N - 1; i++) {
        const a = (id * R + j) * N + i;
        tris.push(a, a + 1, a + N, a + 1, a + 1 + N, a + N);
      }
  mesh.setIndex(tris);
  mesh.setAttribute('position', new T.BufferAttribute(xyz, 3).setUsage(T.DynamicDrawUsage));
  mesh.setAttribute('sheet', new T.BufferAttribute(attrs, 3).setUsage(T.DynamicDrawUsage));
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { now: timer },
    vertexShader: `attribute vec3 sheet;varying vec3 F,P;
    void main(){F=sheet;P=position;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader:
      foam +
      `varying vec3 F,P;uniform float now;
   void main(){
    if(F.z<.01||cameraPosition.y<0.)discard;
    vec2 uv=vec2(F.x*4.2,F.y*3.75-now*2.87);
    float coarse=n2(uv+P.xz*1.25);
    float tearing=.56*coarse+.44*n2(uv*3.5+P.yz*6.);
    float edge=F.y+.38*(tearing-.5);
    float fade=smoothstep(.0,.13,F.x)*(1.-smoothstep(.6,1.,F.x))*(1.-smoothstep(.36,.87,edge));
    float foam=smoothstep(.39,.76,tearing+.24*F.y);
    float a=fade*min(1.,F.z*1.34)*(.31+.59*foam)*smoothstep(F.y*.53-.22,F.y*.53+.18,tearing);
    if(a<.025)discard;
    vec3 color=mix(vec3(.059,.46,.58),vec3(.78,1.,1.06),foam);
    gl_FragColor=vec4(color,a);
    #include <colorspace_fragment>
  }`,
  });
  const sheets = new T.Mesh(mesh, m);
  sheets.frustumCulled = false;
  sheets.renderOrder = 3;
  sheets.name = 'Torn bow waves';
  sea.add(sheets);
  const beams = Array.from({ length: 8 }, () => ({
    head: 0,
    total: 0,
    spawn: 0,
    hist: Array.from({ length: ANCHORS }, () => ({})),
  }));
  let last = -100,
    seed = 29131,
    cursor = 0,
    entry = -70;
  function rand() {
    return (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  function tick(now, under) {
    const dt = now - last,
      restart = dt < 0 || dt > 0.42 || under;
    last = now;
    timer.value = now;
    if (under && !sheets.visible && !drops.visible) return;
    if (restart) {
      for (const b of beams) b.total = b.spawn = 0;
      clock.fill(0);
      cursor = 0;
      seed = 29131;
      spray.attributes.life.needsUpdate = true;
    }
    sheets.visible = drops.visible = !under;
    if (under || dt === 0) return;
    const step = restart ? 1 / 30 : min(0.086, dt);
    let moving = 0;
    const plunge = u.plunge.value;
    if (entry !== plunge.z && now - plunge.z < 0.22 && now >= plunge.z) {
      entry = plunge.z;
      for (let j = 0; j < 380; j++) {
        const ix = cursor * 3,
          l = cursor * 4,
          angle = rand() * 6.28,
          dy = 1 + rand() * 3.1;
        const h = 0.47 + 0.25 * rand(),
          v = 0.9 + rand() * 2.65;
        seeds[ix] = plunge.x + h * cos(angle);
        seeds[ix + 1] = 0.084;
        seeds[ix + 2] = plunge.y + h * sin(angle);
        dir[ix] = cos(angle) * v;
        dir[ix + 1] = dy;
        dir[ix + 2] = sin(angle) * v;
        clock[l] = now - 0.12 * rand();
        clock[l + 1] = (2 * dy) / 9.81;
        clock[l + 2] = 2 + 8 * rand();
        clock[l + 3] = rand();
        cursor = (cursor + 1) % MAX;
      }
    }
    for (let i = 0; i < 8; i++) {
      const p = u.fleet.value[i],
        s = u.travel.value[i],
        b = beams[i],
        size = s.x,
        large = size > 3;
      if (!(size > 0.01) || abs(p.x) > 6000 || !Number.isFinite(p.x)) {
        b.total = 0;
        attrs.fill(0, 6 * i * R * N, 6 * (i + 1) * R * N);
        continue;
      }
      let prev = b.hist[b.head];
      if (b.total && hypot(prev.x - p.x, prev.z - p.y) > max(2.8, 2.6 * size)) {
        b.total = 0;
        if (!i) {
          clock.fill(0);
          cursor = 0;
        }
      }
      const k = min(1, max(0, (abs(s.y) - 0.38) / (large ? 3.3 : 5.15)));
      const pulse = 1 + 0.183 * sin(now * 13.6 + i) + 0.103 * s.z + 0.089 * sin(now * 26.17 + i * 2.5);
      const amp = k * pulse,
        scale = large ? min(3.7, size * 0.62) : size;
      b.head = (b.head + 1) % ANCHORS;
      b.total = min(b.total + 1, ANCHORS);
      const h = b.hist[b.head],
        speed = large ? s.y / 0.28 : s.y;
      h.x = p.x;
      h.z = p.y;
      h.fx = p.z;
      h.fz = p.w;
      h.A = amp;
      h.t = now;
      h.v = speed;
      h.scale = size;
      if (k > 0) {
        moving++;
        b.spawn += step * k * (i ? 640 : large ? 3420 : 4600);
        while (b.spawn >= 1) {
          b.spawn -= 1;
          const r = rand(),
            sign = rand() > 0.5 ? 1 : -1,
            j = rand(),
            a = rand() * step;
          const dy = (0.86 + rand() ** 2.1 * 3.92) * sqrt(amp * scale);
          const outward = (1.58 + rand() * 3.46) * amp * sqrt(scale) * sign;
          const push = speed * (0.38 + rand() * 0.48);
          const fore = (large ? 1.57 - 0.97 * r : 2.01 - 1.34 * r) * size - speed * a;
          const across = (large ? 0.255 + 0.32 * r : 0.392 + 0.49 * r) * size * sign;
          const x = p.x + h.fx * fore + h.fz * across,
            z = p.y + h.fz * fore - h.fx * across;
          const y = 0.074 * scale + 0.07 + height(x, z, now) + amp * 0.16 * j;
          const idx = cursor * 3,
            l = cursor * 4;
          seeds[idx] = x;
          seeds[idx + 1] = y;
          seeds[idx + 2] = z;
          dir[idx] = push * h.fx + h.fz * outward;
          dir[idx + 1] = dy;
          dir[idx + 2] = push * h.fz - h.fx * outward;
          clock[l] = now - a;
          clock[l + 1] = (dy + sqrt(dy * dy + 19.62 * max(0.016, y - 0.047))) / 9.81;
          clock[l + 2] = (0.36 + 1.22 * j * j) * (large ? 40 : 17) * sqrt(scale);
          clock[l + 3] = rand();
          cursor = (cursor + 1) % MAX;
        }
      }
      // Interpolate the launch location at a fixed age, independent of the frame rate.
      let n = 0;
      for (let j = 0; j < R; j++) {
        const v = j / (R - 1),
          age = v * 0.535 * sqrt(scale);
        while (n < b.total - 1 && b.hist[(b.head + ANCHORS - n - 1) % ANCHORS].t > now - age) n++;
        const e = b.hist[(b.head + ANCHORS - n) % ANCHORS],
          o = b.hist[(b.head + ANCHORS - min(b.total - 1, n + 1)) % ANCHORS];
        const w = min(1, max(0, (e.t - now + age) / max(0.0001, e.t - o.t)));
        const x = e.x + (o.x - e.x) * w,
          z = e.z + (o.z - e.z) * w,
          fx = e.fx + (o.fx - e.fx) * w,
          fz = e.fz + (o.fz - e.fz) * w;
        const a = e.A + (o.A - e.A) * w,
          sp = e.v + (o.v - e.v) * w;
        if (a > 0.01) moving++;
        for (let side = 0; side < 2; side++)
          for (let l = 0; l < N; l++) {
            const q = l / (N - 1),
              m = ((i * 2 + side) * R * N + j * N + l) * 3;
            const sig = side ? 1 : -1;
            const rake =
              0.26 * sin(11.4 * q + now * 11 - 5.2 * v + side) + 0.108 * sin(27 * q - now * 17.3 + v);
            const fore =
              (large ? 1.7 - 1.23 * q : 2.12 - 1.43 * q) * size + age * sp * (0.44 - 0.13 * q);
            const across =
              sig *
              ((large ? 0.209 + 0.42 * q : 0.32 + 0.64 * q) * size +
                age * sqrt(scale) * a * (3.55 + 1.51 * q + 0.82 * rake));
            const y =
              (0.047 + (0.04 + 0.144 * a) * sin(q * 3.13)) * scale +
              age * ((2.64 + rake * 1.32 - 0.47 * q) * a * sqrt(scale) - 4.905 * age);
            xyz[m] = x + fx * fore + fz * across;
            xyz[m + 1] = y;
            xyz[m + 2] = z + fz * fore - fx * across;
            attrs[m] = q;
            attrs[m + 1] = v;
            attrs[m + 2] = a * min(1, max(0, 1 - (now - age < o.t ? (o.t - now + age) * 22 : 0)));
          }
      }
    }
    sheets.visible = moving > 0;
    for (const a of [spray, mesh]) for (const k in a.attributes) a.attributes[k].needsUpdate = true;
  }
  return tick;
}
