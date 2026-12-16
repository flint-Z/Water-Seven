import * as T from 'three';
import { exhaust } from './burst.js';
import { noise } from './world.js';
const clamp = (x) => Math.max(0, Math.min(1, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export function weather(scene) {
  const layer = new T.Group();
  scene.add(layer);
  const thrust = exhaust(layer);
  let seed = 2231;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const uni = {
    tick: { value: 0 },
    fire: { value: 0 },
    center: { value: new T.Vector3() },
    size: { value: 1 },
    focus: { value: new T.Vector3() },
  };
  function spray(n, kind, vs, fs, blend = false) {
    const g = new T.BufferGeometry(),
      coords = new Float32Array(n * 3);
    for (let i = 0; i < coords.length; i++) coords[i] = rand();
    g.setAttribute('position', new T.BufferAttribute(coords, 3));
    const m = new T.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      blending: blend ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: `uniform float tick,fire,size;uniform vec3 center,focus; varying float a;varying vec3 r;varying float depthV;
    void main(){r=position;vec3 p=center;float s=0.;a=1.;
    ${vs}
    vec4 v=modelViewMatrix*vec4(p,1.);
    depthV=-v.z;gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(size*s/max(.15,-v.z),1.,114.);
    if(p.y<0.||v.z>-.7)a=0.;
    }`,
      fragmentShader:
        noise +
        `uniform float tick;varying float a;varying vec3 r;varying float depthV;
   void main(){vec2 uv=gl_PointCoord*2.-1.;float d=length(uv);if(d>1.||a<.001)discard;
   ${fs}
   }`,
    });
    const v = new T.Points(g, m);
    v.name = kind;
    v.frustumCulled = false;
    layer.add(v);
    return v;
  }
  const snow = spray(
    5100,
    'Snow over the bay',
    `
   p=vec3(center.x,0.,center.z);
   p.x+=mod(r.x*99.+tick*.48+sin(r.y*70.+tick*.73)*.72,99.)-49.5;
   p.z+=r.z*104.-52.+.42*sin(tick*.61+r.x*51.);
   p.y=mod(r.y*38.-tick*(.51+r.x*.73),38.);
   s=.135+.33*r.z*r.x;a=.58*smoothstep(1.8,5.,distance(cameraPosition,p));`,
    `gl_FragColor=vec4( .78,.83,.88,a*(1.-smoothstep(.17,.91,d))*(1.-smoothstep(29.,88.,depthV)*.43));`,
  );
  const flakes = spray(
    740,
    'Floating snow',
    `
   vec3 drift=vec3(tick*.299+.51*sin(tick*.7+22.*r.z),-tick*(.35+.36*r.z)+.135*sin(tick*1.3+33.*r.y),.41*cos(.64*tick+26.*r.y));
   vec3 cell=vec3(25.,16.,26.);
   p=focus+mod(cell*r+drift-focus,cell)-.5*cell;
   vec3 edge=abs(p-focus)/cell;
   float near=distance(p,cameraPosition);
   s=(.2+.32*r.x*r.x)*(.9+.15*sin(tick+20.*r.y));
   a=.57*smoothstep(1.44,3.82,near)*(1.-smoothstep(.39,.5,max(max(edge.x,edge.y),edge.z)));
  `,
    `
   float soft=1.-smoothstep(2.7,9.,depthV);
   float theta=atan(uv.y,uv.x)+tick*(.1+r.x*.17)+r.y*33.;
   float rim=d+.032*sin(9.*theta)+.02*sin(23.*theta);
   float light=exp(-3.9*d*d);
   float core=1.-smoothstep(.27-.18*soft,.53+.16*soft,rim);
   vec3 ivory=mix(vec3(.65,.72,.81),vec3(.96,.91,.84),r.x);
   gl_FragColor=vec4(ivory,a*(core*.72+light*.26)*(1.-soft*.46));`,
  );
  flakes.renderOrder = 8;
  const glow = spray(
    1100,
    'sparks',
    `
 float f=fract(r.z+tick*(.28+.21*r.x));
 p+=vec3((r.y-.5)*5.+f*f*5.+sin(r.x*61.+tick*3.+f*5.),3.+f*(8.+14.*r.y),(r.x-.5)*16.+sin(2.*tick+r.z*90.+f*6.));
 a=(1.-f)*fire;s=.052+.11*r.y;`,
    `gl_FragColor=vec4(2.,.6,.064,a*(1.-d*d));`,
    true,
  );
  const steam = spray(
    560,
    'smoke',
    `
 float f=fract(r.z+.17*tick);p+=vec3((r.x-.5)*(6.+f*6.)+8.*f*f,5.+f*23.,(r.y-.5)*(15.+f*9.));
 s=4.+11.*f;a=.39*fire*(1.-f)*smoothstep(0.,.27,f);`,
    `gl_FragColor=vec4(.085,.053,.065,a*(1.-d)*(.5+fb(uv*3.+r.x*19.)));`,
  );
  const foam = spray(
    5200,
    'foam',
    `
 float delay=1.3*r.y;float age=tick-delay;
 float angle=r.x*6.283185;float rad=3.+(3.+r.z*13.)*age;
 p+=vec3(cos(angle)*rad,max(-1.,.2+age*(8.+r.z*13.-10.*age)),sin(angle)*rad+5.*delay-6.*age);
 s=.19+1.08*r.z;a=step(0.,age)*.78*(1.-smoothstep(.48,2.16,age));`,
    `gl_FragColor=vec4(.78,.95,1.,a*(1.-d*d));`,
  );
  // Billboard ribbons on the listing deck. Each tongue is advected independently.
  const fire = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `uniform float fire,tick;varying vec2 q;varying float seed;
   void main(){
     vec3 home=instanceMatrix[3].xyz;seed=home.z*7.+home.x;
     q=uv;
     float arrive=length(home.xz-vec2(3.65,1.9))*.069;
     float ignite=smoothstep(arrive,arrive+.31,fire);
     vec4 eye=modelViewMatrix*vec4(home,1.);
     eye.x+=position.x*instanceMatrix[0].x+1.3*uv.y*uv.y;
     eye.y+=uv.y*instanceMatrix[1].y*(.92+.14*sin(tick*4.+seed))*ignite;
     gl_Position=projectionMatrix*eye;
   }`,
      fragmentShader:
        noise +
        `varying vec2 q;varying float seed;uniform float fire,tick;
   void main(){
     vec2 p=vec2(q.x*3.,q.y*3.-tick*1.41)+seed;
     float f=fb(p+fb(p*1.9));
     float v=1.-q.y-abs(q.x*2.-1.+(f-.5)*.9)+1.48*(f-.5);
     float a=smoothstep(-.09,.11,v)*smoothstep(.0,.18,q.y)*(1.-smoothstep(.75,1.,q.y));
     vec3 c=mix(vec3(1.25,.073,.006),vec3(2.15,.66,.025),smoothstep(.02,.42,v));
     c=mix(c,vec3(2.4,1.7,.4),smoothstep(.41,.77,v));
     gl_FragColor=vec4(c,fire*a*.91);
   }`,
    }),
    124,
  );
  for (let i = 0; i < fire.count; i++) {
    const z = (rand() - 0.5) * 13.8,
      x = (rand() - 0.5) * 5.64;
    fire.setMatrixAt(
      i,
      new T.Matrix4()
        .makeScale(1.3 + rand() * 3, 2.8 + rand() * 5.9, 1)
        .setPosition(x, 2 + rand() * 2.7, z),
    );
  }
  fire.frustumCulled = false;
  fire.renderOrder = 2;
  glow.renderOrder = 3;
  snow.renderOrder = 4;
  layer.add(fire);
  const hot = new T.PointLight(0xff8d31, 0, 32, 1.55);
  layer.add(hot);
  return (id, t, ship, renderer, cam, customHeat = null, blastPos = null) => {
    layer.visible = id === 'snow' || id === 'burst' || id === 'return';
    if (!layer.visible || !ship) {
      layer.visible = false;
      return;
    }
    thrust(id !== 'snow', id === 'return' ? t - 2.6 : t, ship, renderer);
    const burning = id === 'snow',
      heat = customHeat ?? smooth((t + 1.93) / 5.1) * (1 - smooth((t - 28.19) / 5.41));
    uni.size.value = renderer.domElement.height;
    uni.tick.value = burning ? t : t - 2.31;
    uni.fire.value = heat;
    foam.visible = id === 'burst' && t >= 2.31 && t < 5.66;
    snow.visible = flakes.visible = burning;
    if (burning) uni.focus.value.copy(cam.position);
    fire.visible = glow.visible = steam.visible = hot.visible = burning && heat > 0.001;
    uni.center.value.copy(ship.position);
    if (!burning) {
      if (blastPos) uni.center.value.copy(blastPos);
      else uni.center.value.set(15, 0, 217);
      return;
    }
    fire.position.copy(ship.position);
    fire.quaternion.copy(ship.quaternion);
    hot.position.copy(ship.position);
    hot.position.y += 7;
    hot.intensity = heat * (92 + 18 * Math.sin(t * 14));
  };
}
