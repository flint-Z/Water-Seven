import * as T from 'three';
// World-space touchdown. The ship sails through the spray, while the impact
// stays at the point of entry. The two sides have different cresting times.
export function waterImpact(scene, sea) {
  const pool = new T.Group();
  scene.add(pool);
  pool.visible = false;
  let seed = 447,
    stamp = null,
    age = -1;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const uni = { elapsed: { value: -1 }, resolution: { value: 1080 }, energy: { value: 1 } };
  const spritz = new T.BufferGeometry(),
    count = 9400;
  const origins = new Float32Array(count * 3),
    vel = new Float32Array(count * 3),
    data = new Float32Array(count * 4);
  for (let j = 0; j < count; j++) {
    const side = j % 2 ? 1 : -1,
      group = j % 61;
    const tip = group % 3 === 0;
    const head = (group % 11) / 10;
    const z = tip
      ? (group % 5 < 2 ? -1 : 1) * (10.5 + 3.9 * rnd())
      : -10 + head * 20 + 2.7 * (rnd() - 0.5);
    const edge = Math.sqrt(Math.max(0.07, 1 - (z * z) / 228));
    let v = 6.9 + rnd() * 3.6 + 4.1 * Math.cos(group * 3.67) ** 6;
    const mist = j < 1600,
      drop = j >= 4500;
    if (drop) v *= 0.62 + 0.65 * rnd();
    if (mist) v *= 0.79;
    const delay = (j < 8050 ? 0.145 * rnd() ** 2 : 0.18 + 0.26 * rnd()) + 0.056 * (z / 16 + 0.77);
    const size = mist ? 1.18 + 1.43 * rnd() : drop ? 0.056 + 0.17 * rnd() ** 2 : 0.3 + 0.68 * rnd();
    origins.set([side * (3.75 + 1.15 * rnd()) * edge, 0.13 + 0.19 * rnd(), z], j * 3);
    vel.set(
      [
        side * (4.3 + 6 * rnd() + 1.67 * Math.sin(group)) * edge,
        v,
        z * (0.47 + 0.31 * rnd()) - 9.4 - 5.6 * rnd(),
      ],
      j * 3,
    );
    data.set([delay, size, mist ? 0 : drop ? 2 : 1, rnd()], j * 4);
  }
  for (const [key, arr, len] of [
    ['position', origins, 3],
    ['impulse', vel, 3],
    ['detail', data, 4],
  ])
    spritz.setAttribute(key, new T.BufferAttribute(arr, len));
  const foam = new T.ShaderMaterial({
    uniforms: uni,
    depthWrite: false,
    transparent: true,
    vertexShader: `
 attribute vec4 detail;attribute vec3 impulse;
 uniform float elapsed,resolution,energy;
 varying vec4 tint;varying float power;
 void main(){
   float t=elapsed-detail.x;
   float flight=max(0.,t);
   float travel=(1.-exp(-.67*flight))/.67;
   vec3 p=position+energy*impulse*vec3(travel,flight,travel);
   p.y-=6.75*flight*flight;
   bool mist=detail.z<.5;bool droplet=detail.z>1.5;
   vec4 mv=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*mv;
   float d=detail.y*(.68+.61*smoothstep(0.,.8,flight));
   gl_PointSize=clamp(d*resolution/max(1.,-mv.z),1.1,81.);
   float life=mix(.88,1.46,detail.w);
   float opacity=smoothstep(-.005,.045,t)*smoothstep(-.04,.25,p.y)*(1.-smoothstep(life*.43,life,t));
   vec3 light=mix(vec3(.20,.59,.77),vec3(.98,1.,1.),clamp(.34+p.y*.17+detail.w*.35,0.,1.));
   tint=vec4(light,opacity*(mist?.104:droplet?.88:.43));
   power=mist?2.1:droplet?.23:.95;
 }`,
    fragmentShader: `varying vec4 tint;varying float power;
 void main(){
  vec2 xy=(gl_PointCoord-.5)*2.;
  float mask=1.-dot(xy,xy);if(mask<.001 || tint.a<.001) discard;
  gl_FragColor=vec4(tint.rgb,tint.a*pow(mask,power));
 }`,
  });
  const spray = new T.Points(spritz, foam);
  spray.renderOrder = 7;
  spray.frustumCulled = false;
  pool.add(spray);
  // Rolling sheet below the broken fringe, expanded in local lateral and longitudinal axes.
  const rows = 15,
    arcs = 196,
    g = new T.PlaneGeometry(1, 1, arcs, rows);
  const sheet = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: uni,
      side: T.DoubleSide,
      depthWrite: false,
      transparent: true,
      vertexShader: `uniform float elapsed,energy;
   varying vec2 st;varying float alpha,y;
   void main(){
    float a=uv.x*6.2831853, w=uv.y;
    float t=max(0.,elapsed-.07*(1.+cos(a)));
    float crest=.65+.14*sin(11.*a)+.11*cos(23.*a)+.13*sin(a*37.)+.08*cos(a*53.);
    float d=4.+t*(11.-3.3*w)+1.6*w*w+crest*.8;
    float h=energy*max(0.,crest*16.*t-10.75*t*t);
    y=-.22+w*h;
    vec3 p=vec3(d*sin(a),y,(d+9.)*cos(a)-6.*t);
    alpha=smoothstep(.0,.07,t)*(1.-smoothstep(.32,1.19,t))*(1.-smoothstep(.33,1.,w));
    st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
      fragmentShader: `varying vec2 st;varying float alpha,y;
   void main(){
    if(y<.02||alpha<=.001) discard;
    float streak=.5+.24*cos(st.x*628.32+st.y*4.)+.24*sin(st.x*446.11-st.y*3.);
    vec3 color=mix(vec3(.13,.57,.75),vec3(.95,.99,1.),min(1.,.19+y*.32+.61*streak));
    gl_FragColor=vec4(color,alpha*(.52+.42*streak));
   }`,
    }),
  );
  sheet.renderOrder = 6;
  sheet.frustumCulled = false;
  pool.add(sheet);
  return {
    get age() {
      return age;
    },
    reset() {
      pool.visible = false;
      age = -1;
      stamp = null;
      sea.seaHit.value.w = -1;
    },
    hit(x, z, h, boost, time) {
      stamp = time;
      pool.position.set(x, 0, z);
      pool.rotation.y = -h;
      pool.visible = true;
      uni.energy.value = 0.75 + boost * 0.25;
      sea.seaHit.value.set(x, z, h, 0);
    },
    update(t, px) {
      if (stamp === null) return;
      age = t - stamp;
      pool.visible = age <= 2.07;
      sea.seaHit.value.w = age;
      uni.elapsed.value = age;
      uni.resolution.value = px;
    },
  };
}
