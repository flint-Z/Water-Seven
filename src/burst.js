import * as T from 'three';
import { noise } from './world.js';
// The port sits on the transom of the imported hull. Its local position stays
// fixed; pressure pulses and vapor travel independently after leaving it.
export function exhaust(layer) {
  const base = new T.Group();
  layer.add(base);
  const jet = new T.Group();
  base.add(jet);
  jet.position.set(0, 3.58, 16.03);
  let seed = 53;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const u = {
    pressure: { value: 0 },
    t: { value: 0 },
    force: { value: 0 },
    lengthJet: { value: 0 },
    pixels: { value: 0 },
  };
  function stream(count, ring) {
    const g = new T.BufferGeometry(),
      data = new Float32Array(count * 3);
    for (let i = 0; i < data.length; i++) data[i] = random();
    g.setAttribute('position', new T.BufferAttribute(data, 3));
    const m = new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float t,force,lengthJet,pixels;varying float a,b;varying vec3 col;
   void main(){
     vec3 r=position;
     float age=fract(r.y+t*(.93+r.z*.66));
     float angle=r.x*6.283185;
     float z=age*66.;
     float radius=(1.13+.129*z+.004*z*z)*sqrt(r.z);
     float size=(.86+age*4.)*(.3+r.z);
     ${
       ring
         ? `age=fract(t*1.2+floor(r.z*3.)/3.);
        z=age*64.;radius=1.68+z*.37+sin(angle*8.+t*12.)*.12+r.y*.56;
        size=.56+r.y*1.15+age*.71;`
         : ''
     }
     vec3 p=vec3(radius*cos(angle),radius*sin(angle)-age*age*8.,z);
     vec4 v=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp(pixels*size/max(.3,-v.z),1.,180.);
     a=force*(1.-smoothstep(.16,1.,age))*(1.-smoothstep(lengthJet,lengthJet+3.,z));
     if((modelMatrix*vec4(p,1.)).y<-.2)a=0.;
     b=age;
     col=mix(vec3(.94,1.,1.),vec3(.81,.91,.99),smoothstep(.03,1.,r.z));
   }`,
      fragmentShader: `varying float a,b;varying vec3 col;void main(){
    float d=length(gl_PointCoord-.5)*2.;
    if(a<.001||d>1.)discard;
    gl_FragColor=vec4(${ring ? 'vec3(.98,1.,1.)' : 'mix(col,vec3(.99),b)'},a*(1.-smoothstep(.03,1.,d))*${ring ? '.63' : '.37'});
   }`,
    });
    const v = new T.Points(g, m);
    v.frustumCulled = false;
    v.renderOrder = 6;
    jet.add(v);
  }
  stream(1550, false);
  stream(740, true);
  const core = new T.Mesh(
    new T.CylinderGeometry(1.68, 5.7, 1, 48, 26, true),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float lengthJet,t;varying vec2 q;void main(){
   q=uv;float z=1.-uv.y;vec3 p=vec3(position.x,position.z,z*min(32.,lengthJet));
   p.xy*=.88+.07*sin(t*29.+uv.x*62.83+z*10.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,
      fragmentShader:
        noise +
        `varying vec2 q;uniform float t,force;
   void main(){float d=fb(vec2(58.*q.x,q.y*5.+14.*t));
    gl_FragColor=vec4(.88,.95,1.,(.1+d*.23)*force*q.y*q.y);}`,
    }),
  );
  core.frustumCulled = false;
  jet.add(core);
  // Condensation streaks converge along the local +Z axis of the stern outlet.
  const streaks = new T.InstancedBufferGeometry();
  const points = [],
    ids = [];
  for (let j = 0; j <= 9; j++) {
    points.push(j / 9, -1, 0, j / 9, 1, 0);
    const a = 2 * j;
    if (j) ids.push(a - 2, a - 1, a, a, a - 1, a + 1);
  }
  streaks.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  streaks.setIndex(ids);
  const seeds = Float32Array.from({ length: 288 * 3 }, random);
  streaks.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 3));
  streaks.instanceCount = 288;
  const flow = new T.Mesh(
    streaks,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `attribute vec3 seed;uniform float pressure,t;varying float alpha;
    void main(){
     float sweep=fract(seed.y+(t+4.91)*(.39+.39*seed.z+.096*(t+4.91)));
     float f=1.-sweep+position.x*(.039+.16*seed.z);
     float angle=seed.x*6.28318+f*1.44+.63*t;
     float radius=(.48+seed.y*.85+f*f*(2.5+seed.z*3.4))*(1.-.33*pressure);
     vec3 p=vec3(cos(angle)*radius,sin(angle)*radius,.13+f*(2.6+seed.z*7.2));
     p.xy+=vec2(cos(angle),sin(angle))*position.y*(.008+.031*seed.y)*sin(position.x*3.14159);
     alpha=pressure*smoothstep(0.,.19,sweep)*(1.-smoothstep(.82,1.,sweep))*(1.-position.x)*smoothstep(-3.4,-2.7,p.y);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `varying float alpha;void main(){gl_FragColor=vec4(.72,.94,1.,alpha*.8);}`,
    }),
  );
  flow.frustumCulled = false;
  jet.add(flow);
  const vapor = new T.Mesh(
    new T.SphereGeometry(1, 48, 24),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 local;uniform float pressure;
    void main(){local=position;vec3 p=position*vec3(1.51,1.51,.64)*(.66+.34*pressure);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:
        noise +
        `varying vec3 local;uniform float pressure,t;
   void main(){
    float r=length(local.xy),a=atan(local.y,local.x);
    float rip=fb(local.xy*3.+t*.62);
    float w=.5+.5*cos(r*17.+t*8.+rip*6.+2.*a);
    float hot=(1.-smoothstep(.0,.73,r))*pressure;
    vec3 c=mix(vec3(.05,.45,.76),vec3(1.,1.,.97),hot);
    gl_FragColor=vec4(c,pressure*(.13+.68*w+hot)*(1.-smoothstep(.77,1.,r)));
   }`,
    }),
  );
  vapor.renderOrder = 5;
  vapor.position.z = 0.11;
  jet.add(vapor);
  const flare = new T.PointLight(0x7cecff, 0, 16, 1.45);
  flare.position.z = 1;
  jet.add(flare);
  return (on, t, ship, renderer) => {
    base.visible = on && t >= -2.6 && t < 3.49;
    if (!base.visible) return;
    base.position.copy(ship.position);
    base.rotation.copy(ship.rotation);
    const v = t - 2.31,
      clamp = (x) => Math.max(0, Math.min(1, x));
    const ramp = clamp((t + 2.54) / 4.65);
    u.pressure.value = (0.36 * ramp + 0.64 * ramp * ramp) * (1 - clamp(v * 5));
    flow.visible = vapor.visible = u.pressure.value > 0.001;
    u.t.value = v;
    u.force.value = clamp(v * 12 + 0.19) * clamp((3.49 - t) * 0.62);
    u.lengthJet.value = 68 * clamp(v * 2.4);
    u.pixels.value = renderer.domElement.height;
    flare.intensity =
      u.pressure.value ** 2 * (36 + 4 * Math.sin(13 * t)) +
      clamp((t - 2.19) * 7.8) * clamp((3.49 - t) * 1.2) * (137 + 24 * Math.sin(t * 47));
  };
}
