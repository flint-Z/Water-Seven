import * as T from 'three';
// The flame is a small world-space volume above the imported torch's wick.
// Its local Y remains vertical even when the grip tilts. The second light stays on the hull.
export function embers(scene) {
  const rng = new Uint8Array(32 ** 3);
  let x = 18422;
  for (let i = 0; i < rng.length; i++) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    rng[i] = x >>> 24;
  }
  const field = new T.Data3DTexture(rng, 32, 32, 32);
  field.format = T.RedFormat;
  field.type = T.UnsignedByteType;
  field.minFilter = field.magFilter = T.LinearFilter;
  field.wrapS = field.wrapT = field.wrapR = T.RepeatWrapping;
  field.needsUpdate = true;
  function source(name) {
    const u = { wind: { value: field }, t: { value: 0 }, hot: { value: 1 } };
    const v = new T.Mesh(
      new T.BoxGeometry(0.84, 1.24, 0.84).translate(0, 0.54, 0),
      new T.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        side: T.FrontSide,
        vertexShader: `varying vec3 loc,dir; void main(){
       loc=position;
       dir=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
        fragmentShader: `precision highp sampler3D;
     uniform sampler3D wind;uniform float t,hot;
     varying vec3 loc,dir;
     float rnd(vec3 p){return texture(wind,p/32.).r;}
     void main(){
       vec3 d=normalize(loc-dir);
       vec3 dist=(vec3(.42,.62,.42)*sign(d)-loc+vec3(0.,.54,0.))/(d+1.e-6);
       float dt=min(dist.x,min(dist.y,dist.z))/22.;
       float energy=0.,occ=0.;
       for(int i=0;i<22;i++){
          vec3 a=loc+d*((float(i)+.5)*dt);
          float h=a.y;
          a.xz-=vec2(.052*sin(t*5.-4.6*h)+.095,.055*cos(t*3.7-5.5*h))*h;
          vec3 q=a*vec3(6.,4.7,6.)-vec3(0.,4.2*t,t*.37);
          vec3 w=vec3(rnd(q+.72),rnd(q+9.),rnd(q+17.))-.5;
          float f=rnd(q*2.1+w*1.6)+.36*rnd(4.4*q+2.*w);
          float r=length(a.xz+w.xz*(.053+.24*h));
          float core=.132-.15*h-r+.069*w.y+.097*(f-.6);
          float wet=smoothstep(-.06,.073,core)*smoothstep(-.035,.047,h)*(1.-smoothstep(.67,1.12,h));
          energy+=wet*dt*.85;
          occ+=smoothstep(-.012,.046,core)*wet*dt;
       }
       float emiss=1.-exp(-energy*9.);
       if(emiss<.013)discard;
       vec3 flame=mix(vec3(1.52,.046,.002),vec3(2.56,.61,.02),smoothstep(.21,.84,emiss));
       flame=mix(flame,vec3(2.14,1.38,.49),smoothstep(.01,.117,occ));
       gl_FragColor=vec4(flame,hot*emiss);
     }`,
      }),
    );
    const glow = new T.PointLight(0xff963b, 0, 5, 1.74);
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        Array.from(rng.slice(0, 210), (a) => a / 255),
        3,
      ),
    );
    const sparks = new T.Points(
      g,
      new T.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `uniform float t,hot;varying float strength;
     void main(){
      float life=fract(position.x+t*(.48+.34*position.y));
      vec3 p=vec3((position.y-.32)*(.081+life*.41)+.063*sin(life*9.+position.z*18.),.13+1.13*life,(position.z-.5)*(.12+.42*life));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp((6.+position.z*9.)/max(.15,-mv.z),1.,7.);
      strength=hot*smoothstep(.06,.27,life)*(1.-smoothstep(.39,1.,life));
     }`,
        fragmentShader: `varying float strength;void main(){
     gl_FragColor=vec4(1.,.32,.027,strength*(1.-smoothstep(.16,.5,length(gl_PointCoord-.5))));
   }`,
      }),
    );
    v.name = name;
    v.renderOrder = 6;
    sparks.renderOrder = 7;
    sparks.frustumCulled = false;
    v.add(sparks);
    scene.add(v, glow);
    function put(at, t, k, size) {
      glow.intensity = k * size * (4.31 + 0.32 * Math.sin(t * 11.3) + 0.45 * Math.sin(t * 17.21));
      v.visible = glow.visible = k > 0.004;
      if (!v.visible) return;
      v.position.copy(at);
      glow.position.copy(at);
      glow.position.y += size * 0.23;
      v.scale.setScalar(size);
      u.t.value = t;
      u.hot.value = k;
    }
    put(null, 0, 0, 1);
    return put;
  }
  const wick = source('Torch / flame'),
    patch = source('Merry / first ember');
  return {
    off() {
      wick(null, 0, 0, 1);
      patch(null, 0, 0, 1);
    },
    update(at, wood, t, age, approach) {
      const ease = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
      wick(at, t, age < 0 ? 1 : 0, 0.68 + 0.1 * approach);
      const k = age < 0 ? 0 : 1 - ease(2.2, 3.8, age);
      patch(wood, t + 1.77, k, 0.68 + ease(-0.03, 2.65, age) * 2.32);
    },
  };
}
