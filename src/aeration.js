import * as T from 'three';
// Per-emitter, world-space bubble trails. Advection is independent of the camera.
export function aeration(parent, plunge) {
  const origin = [
    [-2.76, -32],
    [2.6, -38],
    [-1.67, -44],
    [2.1, -48],
    [-1.46, -52.5],
    [2.26, -56.8],
    [-1.8, -59.7],
    [2.29, -63.55],
    [-0.93, -66.76],
    [2.47, -70],
    [-2.81, -74],
    [1.24, -80],
    [3.21, -91],
    [8.66, -97],
  ];
  const p = [],
    seed = [];
  let key = 123;
  const rand = () => (key = (Math.imul(key, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const [x, z] of origin)
    for (let i = 0; i < 68; i++) {
      p.push(x + rand() * 0.245, -6.89 + rand() * 0.51, z + rand() * 0.27);
      seed.push(rand(), rand(), rand(), rand());
    }
  for (let i = 0; i < 540; i++) {
    const angle = rand() * 6.283,
      rad = 0.35 + rand() * 1.05;
    p.push(Math.sin(angle) * rad, -0.3 - rand() * 2.82, Math.cos(angle) * rad);
    seed.push(rand(), rand(), rand(), 2 + rand());
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('born', new T.Float32BufferAttribute(seed, 4));
  const clock = { value: 0 },
    height = { value: 720 };
  const mat = new T.ShaderMaterial({
    uniforms: { clock, height, plunge },
    transparent: true,
    depthWrite: false,
    vertexShader: `
  uniform float clock,height;uniform vec4 plunge;
  attribute vec4 born;
  varying float strength;
  void main(){
    float age=fract(born.x+clock*(.157+born.y*.085));
    vec3 p=position;
    p.xz+=(.15+.45*age)*vec2(sin(age*16.+clock*.91+6.*born.w),cos(age*18.+8.*born.y+clock*.31))+.19*age;
    p.y=mix(position.y,-.03,age);
    float fade=1.;
    if(born.w>1.){
     float t=clock-plunge.z;
     if(t<0.||t>1.49){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;strength=0.;return;}
     age=clamp(.28+t*.37,.28,.865);
     p.xz=plunge.xy+position.xz*(.51+t*.86)+vec2(.18*sin(t*9.+born.x*7.),-.23);
     p.y=position.y*(1.-exp(-t*5.1))+t*(.73+.72*born.y);
     fade=(1.-smoothstep(.39,1.42,t))*(1.-smoothstep(-.28,-.035,p.y));
    }
    vec4 eye=modelViewMatrix*vec4(p,1.);
    float size=.012+.052*born.z*born.z;
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(size*height*(1.+.28*age)/max(.2,-eye.z),1.,42.);
    strength=fade*smoothstep(.05,.21,age)*(1.-smoothstep(.84,.997,age))*smoothstep(.23,.63,-eye.z)*(1.-smoothstep(8.,23.,-eye.z));
  }`,
    fragmentShader: `
   varying float strength;
   void main(){
     vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;
     float border=smoothstep(.41,.84,r)*(1.-smoothstep(.81,1.,r));
     float shine=1.-smoothstep(.0,.30,length(q-vec2(-.27,-.5)));
     float tail=1.-smoothstep(.0,.32,length(q-vec2(.29,.56)));
     gl_FragColor=vec4(vec3(.47,.921,1.)+.71*shine,(.053+.51*border+.96*shine+.38*tail)*strength);
   }`,
  });
  const bubbles = new T.Points(g, mat);
  bubbles.renderOrder = 2;
  bubbles.frustumCulled = false;
  parent.add(bubbles);
  return (t) => {
    clock.value = t;
    height.value = innerHeight;
  };
}
