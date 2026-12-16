import * as T from 'three';
// Continuous flows in the island's local metre coordinates. Geometry is sampled
// in equal flight-time increments, so the texture accelerates with the water.
export function waterfalls(scene, time, lines, noise, finish) {
  const p = [],
    uv = [],
    id = [],
    data = [],
    spray = [],
    cycle = [],
    drift = [];
  const { cos, sin, sqrt, PI } = Math,
    tau = PI * 2;
  let seed = 34571;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function jet(a, r, y, R, Y, width, rise, kind) {
    const s = sin(a),
      c = cos(a),
      h = y - Y,
      v0 = sqrt(19.62 * rise);
    const duration = (v0 + sqrt(v0 * v0 + 19.62 * h)) / 9.81;
    const ramp = kind === 1,
      round = kind === 3,
      rows = round ? 40 : 32,
      cols = round ? 7 : 14;
    const base = p.length / 3,
      seed = rand() * 41;
    for (let i = 0; i <= rows; i++) {
      const f = i / rows,
        t = f * duration;
      const k = ramp ? f * (0.43 + 0.57 * f) : f;
      const u = r + (R - r) * k,
        v = ramp ? y - h * k : y + v0 * t - 4.905 * t * t;
      const spread = round
        ? width * (1 - 0.44 * f + 0.19 * sin(PI * f))
        : width * (ramp ? 1 : 1 + 0.19 * f);
      for (let j = 0; j <= cols; j++) {
        const q = j / cols,
          phi = q * tau;
        const x = spread * (round ? 0.5 * cos(phi) : q - 0.5);
        const z = u + (round ? 0.5 * spread * sin(phi) : 0);
        const bulge = round ? 0 : Math.pow(sin(q * PI), 0.6) * width * 0.055;
        p.push(s * z + c * x, v + bulge, c * z - s * x);
        uv.push(q, t);
        data.push(seed, kind, f, width);
        if (i && j) {
          const n = base + i * (cols + 1) + j;
          id.push(n - cols - 2, n - 1, n, n - cols - 2, n, n - cols - 1);
        }
      }
    }
    const n = ramp ? 740 : round ? 34 : kind === 0 ? 108 : 780;
    for (let i = 0; i < n; i++) {
      const q = rand(),
        x = (rand() - 0.5) * width * 0.98,
        z = R + (rand() - 0.4) * width * 0.19;
      const b = a + (rand() - 0.5) * (round ? tau : 4.17);
      const H = 0.17 + q * q * (ramp ? 2.9 : kind === 0 ? 1.24 : 2.79),
        d = (0.45 + rand() * 1.6) * sqrt(H);
      spray.push(z * s + x * c, Y + 0.13, z * c - x * s);
      cycle.push(rand(), H, (0.061 + 0.38 * rand() ** 2) * (ramp ? 1.6 : 1));
      drift.push(sin(b) * d, cos(b) * d, rand());
    }
  }
  for (const [a, , y, r, , Y, R, w, out] of lines) {
    if (out) jet(a, r - 0.37, 22.64, r, 10.71, w * 0.82, 0, 0);
    jet(a, r, y + 0.25, R, out ? -0.32 : Y, w, out ? 0 : 0.16, out);
  }
  for (const [y, r, h, R, count, width, rise] of [
    [116.93, 8.42, 97.57, 13.39, 9, 2.02, 0.86],
    [97.81, 14.49, 75.68, 33.27, 10, 3.88, 2.23],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5) * tau) / count - (count === 10 ? 0.17 : 0);
      jet(a, r, y, R, h, width, rise, 2);
      for (const sign of [-1, 1])
        jet(a + (sign * width * 0.39) / r, r, y, R - 0.41, h, 0.32, rise * 0.82, 3);
    }
  }
  // All upward jets fall back into the top basin.
  for (let i = 0; i < 33; i++) {
    const inner = i < 9;
    jet(
      i * 2.39996,
      inner ? 0.54 : 1.74,
      116.89,
      inner ? 3.65 + rand() * 2.01 : 6.25 + rand() * 1.68,
      116.79,
      inner ? 0.76 : 0.51 + rand() * 0.33,
      inner ? 11.4 + rand() * 9.61 : 5 + rand() * 6.3,
      3,
    );
  }
  // Detached droplets separate at the crown and fall into the same bowl.
  for (let j = 0; j < 2300; j++) {
    const a = rand() * tau,
      out = rand() > 0.5,
      r = out ? 1.79 : 0.56;
    spray.push(sin(a) * r, 116.9, cos(a) * r);
    cycle.push(rand(), out ? 4.4 + rand() * 9.1 : 10.8 + rand() * 12.5, 0.046 + rand() * 0.173);
    const d = 3.2 + rand() * 3.31;
    drift.push(d * sin(a), d * cos(a), rand());
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('flow', new T.Float32BufferAttribute(data, 4));
  g.setIndex(id);
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { time },
    transparent: true,
    depthWrite: true,
    forceSinglePass: true,
    vertexShader:
      noise +
      `
  attribute vec4 flow;varying vec4 D;varying vec3 W;
  void main(){
   U=uv;P=position;D=flow;
   float w=(U.y-time)*6.1+flow.x;
   float amp=sin(flow.z*3.141593)*min(.184,flow.w*.129);
   float ripple=sin(w+3.76*P.x+P.z)*.46+.36*cos(w*1.49+2.16*P.z);
   P.y+=amp*ripple;
   P.xz+=amp*vec2(cos(w*.77+P.z),sin(w*.93+P.x));
   vec4 world=modelMatrix*vec4(P,1.);W=world.xyz;
   gl_Position=projectionMatrix*viewMatrix*world;
  }`,
    fragmentShader:
      noise +
      `
  varying vec4 D;varying vec3 W;
  void main(){
   float f=D.z,x=U.x,t=U.y-time;
   float u=x*D.w+D.x;
   float edge=D.y>2.5?0.:smoothstep(.28,.50,abs(x-.5));
   float current=fb(vec2(u*1.7,t*3.6));
   float strand=fb(vec2(u*8.+current*2.,t*1.94));
   float mist=fb(vec2(u*4.,t*14.7)+strand*.86);
   float rim=abs(dot(normalize(cameraPosition-W),normalize(cross(dFdx(W),dFdy(W)))));
   float white=smoothstep(.61,.89,mist+.15*edge+.21*smoothstep(.64,1.,f)+.13*(strand-.5));
   float silver=smoothstep(.4,.87,strand+.34*(current-.5));
   vec3 color=mix(vec3(.013,.219,.337),vec3(.095,.626,.674),current*.81+.24*strand);
   color=mix(color,vec3(.53,.92,.94),.39*silver+.23*edge+.13*(1.-rim));
   if(D.y>2.5)color=mix(color,vec3(.56,.88,.98),.17+.43*(1.-rim));
   color=mix(color,vec3(.93,.985,1.),white*.9);
   gl_FragColor=vec4(color,.9+.095*white-.11*edge);` +
      finish,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.name = 'Gravity';
  mesh.renderOrder = 1;
  scene.add(mesh);

  const particles = new T.BufferGeometry();
  particles.setAttribute('position', new T.Float32BufferAttribute(spray, 3));
  particles.setAttribute('cycle', new T.Float32BufferAttribute(cycle, 3));
  particles.setAttribute('drift', new T.Float32BufferAttribute(drift, 3));
  const sm = new T.ShaderMaterial({
    uniforms: { time },
    depthWrite: false,
    transparent: true,
    vertexShader: `
  uniform float time;attribute vec3 cycle,drift;
  varying float opacity;
  void main(){
   float age=fract(cycle.x+time/sqrt(.8155*cycle.y));
   vec3 local=position;
   local.xz+=drift.xy*age;
   local.y+=4.*age*(1.-age)*cycle.y;
   vec4 eye=modelViewMatrix*vec4(local,1.);
   gl_Position=projectionMatrix*eye;
   float size=cycle.z*1.36*length(modelMatrix[0].xyz)*779./max(.16,-eye.z);
   gl_PointSize=clamp(size,1.,35.);
   opacity=(.44+.49*drift.z)*smoothstep(.0,.14,age)*(1.-smoothstep(.5,1.,age))*min(1.,size*1.3);
  }`,
    fragmentShader: `varying float opacity;void main(){
    float d=length(gl_PointCoord-.5)*2.;if(d>=1.)discard;
    gl_FragColor=vec4(.81,.968,.99,opacity*(1.-smoothstep(.17,1.,d)));
   }`,
  });
  const splash = new T.Points(particles, sm);
  splash.name = 'Basin spray';
  splash.renderOrder = 2;
  scene.add(splash);
  return mesh;
}
