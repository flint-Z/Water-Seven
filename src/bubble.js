import * as T from 'three';
const { sin, cos, PI } = Math;
export function parcels(goods) {
  const group = new T.Group(),
    float = new T.Group(),
    tray = new T.Group(),
    cargo = new T.Group();
  group.add(float);
  float.add(tray, cargo);
  const time = { value: 0 };
  const shell = new T.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 N,V;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     N=normalMatrix*normal;V=-p.xyz;
     gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `uniform float time;varying vec3 N,V;
    void main(){
     vec3 n=normalize(N),v=normalize(V);
     float rim=1.-max(0.,dot(v,n));
     vec3 film=.57+.4*cos(vec3(0.,2.,4.)+8.*rim+4.*n.y+.68*sin(time+n.x*4.));
     float gloss=smoothstep(.88,.90,dot(n,normalize(vec3(-.43,.62,.71))))*(1.-smoothstep(.95,.985,dot(n,normalize(vec3(-.43,.62,.71)))));
     float gleam=smoothstep(.984,.996,dot(n,normalize(vec3(.37,-.58,.76))));
     vec3 col=mix(vec3(.38,.93,1.),film,.69)+vec3(.37)*rim;
     gl_FragColor=vec4(mix(col,vec3(1.),gloss+.95*gleam),min(1.,.085+.92*rim*rim+.7*gloss+gleam));
     #include <colorspace_fragment>
    }`,
  });
  const bubble = new T.Mesh(new T.SphereGeometry(0.59, 48, 28), shell);
  bubble.renderOrder = 5;
  float.add(bubble);
  const cache = new Map();
  function mesh(parent, g, c, x, y, z) {
    if (!cache.has(c)) cache.set(c, new T.MeshLambertMaterial({ color: c }));
    const m = new T.Mesh(g, cache.get(c));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const gold = 0xe9ab50,
    cream = 0xffebbd,
    wood = 0x9f542c;
  mesh(tray, new T.CylinderGeometry(0.376, 0.283, 0.103, 32), wood, 0, -0.442, 0);
  for (let y of [-0.48, -0.398])
    mesh(tray, new T.TorusGeometry(y < -0.42 ? 0.31 : 0.377, 0.028, 8, 42), gold, 0, y, 0).rotation.x =
      PI / 2;
  mesh(tray, new T.CylinderGeometry(0.333, 0.31, 0.055, 32), 0x328385, 0, -0.381, 0);
  const tether = mesh(group, new T.CylinderGeometry(0.012, 0.012, 1, 8), cream, 0, 0, 0);
  const axis = new T.Vector3(0, 1, 0),
    delta = new T.Vector3(),
    origin = new T.Vector3();
  const palette = {
    MASK: 0x355997,
    MEAT: 0xc94738,
    FRUTTA: 0xf48d1a,
    FORNO: 0xd68f44,
    CAFFÈ: 0xb44c35,
    MARINA: 0xd1a548,
    FIORI: 0xed4972,
    LIBRI: 0x46849e,
    GELATO: 0xffd84f,
  };
  let enabled = false;
  try {
    enabled =
      localStorage.getItem('canal.float') === 'yes' ||
      (goods.size > 0 && localStorage.getItem('canal.float') === null);
  } catch {}
  function show(v) {
    enabled = v;
    if (!v) group.visible = false;
    try {
      localStorage.setItem('canal.float', v ? 'yes' : 'no');
    } catch {}
    return enabled;
  }
  function fill() {
    const count = goods.size;
    if (cargo.children.length === count) return;
    cargo.clear();
    for (let [i, id] of [...goods].entries()) {
      const g = new T.Group();
      cargo.add(g);
      const c = palette[id];
      const a = i * 2.4,
        r = count > 1 ? 0.207 : 0;
      g.position.set(r * cos(a), -0.216 + 0.117 * Math.floor(i / 3), r * sin(a));
      g.rotation.y = a;
      const ball = (x, y, z, s, k) => mesh(g, new T.SphereGeometry(s, 12, 9), k, x, y, z);
      if (id === 'MASK') {
        for (let s of [-1, 1]) {
          ball(s * 0.117, 0, 0, 0.143, c);
          ball(s * 0.117, 0.033, -0.117, 0.062, cream);
        }
        ball(0, -0.043, -0.101, 0.078, gold);
      } else if (id === 'MEAT') {
        ball(0, 0, 0, 0.166, c).scale.x = 1.21;
        for (let s of [-1, 1]) ball(0.224 * s, 0, 0, 0.064, cream);
      } else if (id === 'FRUTTA') {
        ball(0, 0, 0, 0.155, c);
        ball(0.052, 0.154, 0, 0.074, 0x4b932c).scale.y = 0.48;
      } else if (id === 'FORNO') {
        ball(0, 0.056, 0, 0.109, c).scale.y = 2.18;
        for (let j = -1; j <= 1; j++) ball(0, 0.061 + 0.104 * j, -0.093, 0.035, cream).scale.x = 2;
      } else if (id === 'FIORI') {
        for (let j = 0; j < 5; j++)
          ball(0.105 * sin(j * 1.257), 0.12 + 0.105 * cos(j * 1.257), 0, 0.081, c);
        ball(0, 0.12, 0, 0.077, 0xffd739);
      } else if (id === 'GELATO') {
        mesh(g, new T.ConeGeometry(0.118, 0.253, 12), wood, 0, 0, 0).rotation.x = PI;
        ball(0, 0.16, 0, 0.145, c);
      } else if (id === 'MARINA') {
        ball(0, 0, 0, 0.15, c);
        ball(0, 0, -0.078, 0.097, 0x1c7692);
      } else {
        mesh(g, new T.BoxGeometry(0.229, 0.306, 0.14), c, 0, 0, 0);
        mesh(g, new T.BoxGeometry(0.242, 0.057, 0.155), cream, 0, 0.056, 0);
      }
    }
  }
  function update(parent, t, walk, speed, turn, hide) {
    if (parent !== group.parent) parent.add(group);
    group.visible = enabled && !hide;
    if (!group.visible) return;
    fill();
    time.value = t;
    let k = Math.min(1, Math.abs(speed) * 0.27);
    const x = 1.36 + 0.096 * sin(t * 2.32) + 0.12 * turn,
      y = 1.71 + 0.117 * sin(t * 2.56) - 0.24 * k,
      z = -1.01 - 0.38 * k + 0.084 * cos(2 * t);
    if (walk) {
      group.scale.setScalar(0.38);
      float.position.set(2.12 + 0.064 * sin(t * 2.15), -0.62 + 0.11 * sin(t * 2.45), -3.56);
      origin.set(1, -1.96, -1.6);
    } else {
      group.scale.setScalar(1);
      float.position.set(x, y, z);
      origin.set(0.54, 0.83, -1.37);
    }
    float.rotation.z = 0.074 * sin(t * 2.2) + 0.066 * turn;
    cargo.rotation.y = t * 0.53;
    delta.copy(float.position);
    delta.y -= 0.491;
    delta.sub(origin);
    tether.position.copy(origin).addScaledVector(delta, 0.5);
    tether.scale.y = delta.length();
    tether.quaternion.setFromUnitVectors(axis, delta.normalize());
  }
  return {
    show,
    toggle: () => show(!enabled),
    update,
    get on() {
      return enabled;
    },
  };
}
