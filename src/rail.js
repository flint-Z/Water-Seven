import { railScale } from './plan.js';
import { carPitch } from './meetings.js';
import { carriage } from './coach.js';
import { wheelRig, spin } from './wheels.js';
import { spray, lettering } from './rail-spray.js';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
export function seaTrain(scene, track) {
  const train = new T.Group();
  train.name = 'Coastal Express';
  scene.add(train);
  const cars = [],
    length = track.getLength(),
    loader = new GLTFLoader();
  const engineLength = 10.18,
    wagonLength = 11.9,
    tenderLength = 6.24,
    space = 0.22;
  const railTop = -0.49 + 0.844 + 0.017;
  const exhaust = new T.BufferGeometry(),
    seeds = new Float32Array(360 * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = ((Math.sin(i * 917.12) * 428.2) % 1) * 0.5 + 0.5;
  exhaust.setAttribute('position', new T.BufferAttribute(seeds, 3));
  const time = { value: 0 };
  const smoke = new T.Points(
    exhaust,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: time },
      vertexShader: `uniform float t;varying float alpha;
    void main(){
     float age=fract(position.x+t*.456);
     vec3 p=vec3((position.y-.5)*(.7+age*5.),6.14+age*(5.+position.z*4.),2.38-age*age*33.);
     p.x+=.63*age*sin(17.*age+t*3.);
     vec4 eye=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*eye;
     gl_PointSize=clamp((.72+3.8*age)*length(modelViewMatrix[0].xyz)*490./max(1.,-eye.z),1.,188.);
     alpha=(1.-age)*(.136+.19*position.z);
    }`,
      fragmentShader: `varying float alpha;void main(){
    float d=length(gl_PointCoord-.5);
    gl_FragColor=vec4(.198,.227,.255,alpha*(1.-smoothstep(.08,.5,d)));
   }`,
    }),
  );
  smoke.frustumCulled = false;
  async function load(src, i) {
    const { scene: g } = await loader.loadAsync('data:model/gltf-binary;base64,' + src);
    g.updateMatrixWorld(true);
    let mesh;
    g.traverse((o) => {
      if (o.isMesh) mesh = o;
    });
    const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    const mat = mesh.material.clone();
    mat.metalness = 0.13;
    mat.roughness = 0.61;
    mat.normalScale.setScalar(0.53);
    if (!i) wheelRig(geo);
    if (i) {
      // Remove electrical roof equipment from the passenger car.
      const p = geo.attributes.position,
        ix = geo.index.array,
        keep = [];
      for (let j = 0; j < ix.length; j += 3) {
        const a = ix[j],
          b = ix[j + 1],
          c = ix[j + 2];
        if (Math.max(p.getY(a), p.getY(b), p.getY(c)) < 456) keep.push(a, b, c);
      }
      geo.setIndex(keep);
    }
    geo.computeBoundingBox();
    const b = geo.boundingBox,
      s = b.getSize(new T.Vector3()),
      m = b.getCenter(new T.Vector3());
    geo.translate(-m.x, -b.min.y, -m.z);
    geo.scale((i ? 3.11 : 3.34) / s.x, i ? 0.00912 : 0.02175, (i ? wagonLength : engineLength) / s.z);
    geo.computeBoundingSphere();
    mat.customProgramCacheKey = () => (i ? 'passenger16' : 'engine16');
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader =
        'varying vec3 part;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npart=position;');
      sh.fragmentShader =
        'varying vec3 part;\n' +
        sh.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
    vec3 paint=diffuseColor.rgb;
    float f=dot(paint,vec3(.30,.52,.18));
    ${
      i
        ? `
      float y=part.y;
      vec3 green=vec3(.009,.155,.077),red=vec3(.42,.013,.039),gold=vec3(.93,.306,.044);
      vec3 coat=green;
      float rim=min(abs(y-3.49),abs(y-1.26));
      if(y>3.55)coat=red;
      if(y>4.09)coat=green*.51;
      if(rim<.078)coat=gold;
      if(abs(part.x)>1.265&&y>1.39&&y<3.4){
        float pair=mod(part.z+1.14,2.28)-1.14;
        float xp=abs(abs(pair)-.47);
        float arch=length(vec2(xp,max(y-2.77,0.)));
        float d=max(arch,1.55-y);
        if(d<.467)coat=gold;
        if(d<.406)coat=red*.88;
        if(d<.308&&y>1.89)coat=mix(vec3(.017,.072,.098),vec3(.076,.16,.23),smoothstep(2.,3.,y));
        if(abs(y-1.86)<.032&&d<.408)coat=gold;
        if(abs(pair)>.993)coat=gold*.81;
      }
      paint=mix(paint*.71,coat*(.87+min(.61,1.25*f)),smoothstep(1.01,1.14,y));
    `
        : `
      float y=part.y;
      vec3 evergreen=vec3(.009,.164,.069),ruby=vec3(.49,.012,.042),brass=vec3(.91,.54,.107);
      float top=smoothstep(1.41,1.66,y);
      vec3 enamel=evergreen*(.58+.49*smoothstep(2.31,3.36,y));
      if(part.z< -2.35){
       enamel=y>4.03?ruby:evergreen;
       if(abs(y-3.95)<.067||abs(y-2.11)<.051)enamel=brass;
       if(y>2.24&&y<3.86&&abs(part.x)>1.16)enamel=ruby;
      }else if(y>3.66){
       enamel=brass;
       if(abs(part.z-2.38)<.68)enamel=y<5.63?ruby:evergreen*.69;
       else if(abs(part.z)>.68)enamel=evergreen;
      }
      if(abs(y-1.62)<.069||abs(y-3.56)<.047)enamel=brass;
      if(part.z>3.89&&y<2.09)enamel=brass;
      paint=mix(paint*1.61,enamel*(.84+min(.79,f*2.)),top);
      if(part.z>3.86&&y<1.85)paint=brass*.82;
      if(y>3.45&&abs(part.z-2.38)<.72)paint=(y<3.98?evergreen:y<5.48?ruby:evergreen*.69)*(.8+f);
    `
    }
    diffuseColor.rgb=paint;`,
        );
      if (!i) {
        spin(sh, time, 14.08 / railScale);
        sh.fragmentShader = sh.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
     float lamp=length(part.xy-vec2(.012,4.224));
     outgoingLight+=vec3(2.4,1.52,.47)*smoothstep(3.62,3.72,part.z)*(1.-smoothstep(.13,.21,lamp));
     outgoingLight+=vec3(.009,.025,.038)*smoothstep(1.35,2.18,part.y);
     #include <opaque_fragment>`,
        );
      }
    };
    const obj = new T.Mesh(geo, mat);
    obj.castShadow = obj.receiveShadow = true;
    return obj;
  }
  let newCar,
    standard,
    missing,
    inside = false;
  const ready = Promise.all([...RAIL_FILES.map(load), carriage()]).then(
    ([engine, coach, coachAsset]) => {
      newCar = coachAsset;
      standard = coach.material;
      missing = standard.clone();
      missing.visible = false;
      engine.add(smoke);
      const sign = lettering();
      for (let i = 0; i <= 9; i++) {
        const car = i ? coach.clone() : engine;
        car.scale.setScalar(railScale);
        car.name = i > 1 ? 'Coach ' + (i - 1) : i ? 'Tender' : 'Steam engine';
        if (i === 1) {
          car.geometry = car.geometry.clone().scale(1, 0.77, tenderLength / wagonLength);
          car.material = car.material.clone();
          car.material.customProgramCacheKey = () => 'tender';
          car.material.onBeforeCompile = (s) => {
            s.uniforms.letters = { value: sign };
            s.vertexShader =
              'varying vec3 q;\n' +
              s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nq=position;');
            s.fragmentShader =
              'uniform sampler2D letters;varying vec3 q;\n' +
              s.fragmentShader.replace(
                '#include <color_fragment>',
                `#include <color_fragment>
       if(q.y>.94){
         vec2 coord=vec2(.5-q.z*sign(q.x)/4.72,.5+(q.y-1.98)/1.23);
         float line=1.-smoothstep(.034,.069,min(abs(q.y-1.17),abs(q.y-2.79)));
         float label=texture2D(letters,coord).a*step(1.29,abs(q.x));
         diffuseColor.rgb=mix(vec3(.008,.136,.063),vec3(.94,.48,.097),max(label,line));
       }
     `,
              );
          };
        }
        car.add(spray(time, !i, i ? (i === 1 ? tenderLength : wagonLength) : engineLength));
        if (i === 2 || i === 3) {
          const interior = i === 3 ? newCar.body : newCar.other;
          car.add(interior);
          interior.visible = false;
        }
        train.add(car);
        cars.push(car);
      }
    },
  );
  function move(t) {
    time.value = t;
    const head = (391 + t * 14.08) / length;
    cars.forEach((car, i) => {
      const distance =
        i === 0
          ? 0
          : i === 1
            ? (engineLength + tenderLength) * 0.5 + space
            : (engineLength + wagonLength) * 0.5 +
              tenderLength +
              2 * space +
              (i - 2) * (wagonLength + space);
      const extra = carPitch - wagonLength - space;
      const stretch = inside
        ? i < 2
          ? 0
          : i === 2
            ? extra * 0.5
            : i === 3
              ? extra * 1.5
              : extra * 2
        : 0;
      const u = T.MathUtils.euclideanModulo(head - ((distance + stretch) * railScale) / length, 1);
      const p = track.getPointAt(u),
        d = track.getTangentAt(u);
      car.position.set(p.x, railTop, p.z);
      car.rotation.y = Math.atan2(d.x, d.z);
    });
  }
  // Express is at sea level. A skiff can cross once the final coach has cleared it.
  function clearance(x, z) {
    let nearest = Infinity,
      away = 0;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i],
        a = c.rotation.y,
        dx = x - c.position.x,
        dz = z - c.position.z;
      const s = Math.sin(a),
        co = Math.cos(a);
      const along = dx * s + dz * co,
        side = dx * co - dz * s;
      const half = (i === 0 ? engineLength : i === 1 ? tenderLength : wagonLength) * 0.5 * railScale;
      const limit = 1.39 + 1.58 * railScale;
      if (Math.abs(along) > half + 1.45 || Math.abs(side) > limit || Math.abs(along) > nearest) continue;
      const amount = (side < 0 ? -1 : 1) * (limit - Math.abs(side));
      away = { x: x + co * amount, z: z - s * amount };
      nearest = Math.abs(along);
    }
    return away;
  }
  function cabin(enable) {
    if (!newCar) return;
    inside = enable;
    newCar.body.visible = newCar.other.visible = enable;
    cars[2].material = cars[3].material = enable ? missing : standard;
    newCar.gangway(0);
    newCar.slide(0);
  }
  return {
    ready,
    move,
    cars,
    clearance,
    velocity: 14.08,
    cabin,
    get coach() {
      return newCar;
    },
  };
}
