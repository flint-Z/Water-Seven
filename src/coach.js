import { coachScale } from './plan.js';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// ROY's passenger carriage. Keep the doors separate from the light fixtures, seats and shell.
export async function carriage() {
  const raw = (await new GLTFLoader().loadAsync('data:model/gltf-binary;base64,' + CABIN_GLTF)).scene;
  raw.updateMatrixWorld(true);
  const body = new T.Group(),
    outer = new T.Group(),
    inner = new T.Group(),
    mats = new Map();
  body.name = 'Lagoon carriage';
  body.add(outer, inner);
  raw.traverse((m) => {
    if (!m.isMesh || m.material.name === 'Material.062') return;
    const j = Number(m.name.split('_')[1]);
    if (j >= 85 || new T.Box3().setFromObject(m).min.z < -100) return;
    const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
    const mat = m.material.clone(),
      id = mat.name.split('.')[1];
    mat.side = T.DoubleSide;
    mat.metalness = 0.025;
    if (['064', '072', '074', '073'].includes(id)) {
      mat.color.setRGB(0.84, 0.76, 0.68);
      mat.emissiveMap = mat.map;
      mat.emissive.setRGB(0.18, 0.105, 0.063);
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader =
          'varying vec3 coachPos;\n' +
          sh.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n coachPos=position;',
          );
        sh.fragmentShader =
          'varying vec3 coachPos;\n' +
          sh.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
      float p=coachPos.z+.056;
      float x=coachPos.x;
      float sun=smoothstep(.18,.44,cos((p-.21*x)*4.69))*smoothstep(-1.75,.75,x);
      float floorLight=1.-smoothstep(-.94,-.61,coachPos.y);
      float ao=1.-.37*smoothstep(.79,1.48,abs(x));
      vec2 fp=coachPos.xz-vec2(-.86,.424);
      ao*=1.-.79*floorLight*exp(-dot(fp,fp)*9.2);
      float seats=smoothstep(.18,.65,abs(x))*smoothstep(1.,1.33,abs(mod(coachPos.z+.69,1.34)-.67)*2.);
      ao*=1.-.36*floorLight*seats;
      outgoingLight*=ao*(vec3(.98,1.,.97)+vec3(1.35,1.02,.65)*sun*(.37+.6*floorLight));
      if(abs(x)>.28&&coachPos.y<.102&&coachPos.y>-.617&&coachPos.z> -5.82&&coachPos.z<10.68&&abs(x)<1.36&&abs(mod(coachPos.z+5.24,1.34)-.67)<.146){
       outgoingLight=mix(outgoingLight,vec3(.014,.14,.132)*(.53+sun*.48+outgoingLight.r),.91);
      }
      #include <opaque_fragment>`,
          );
      };
    }
    if (id === '059') {
      mat.color.setHex(0x981f25);
      mat.emissive.setHex(0x300f08);
    }
    if (id === '063') {
      mat.color.setHex(0x194239);
      mat.emissive.setHex(0x091713);
    }
    if (id === '061') {
      mat.color.setHex(0xffc366);
      mat.emissive.setHex(0x612a0a);
    }
    if (id === '060') mat.color.setHex(0xffebbf);
    if (id === '055' || id === '051') {
      mat.color.setHex(0xffdfaa);
      mat.emissive.setHex(0xffc069);
    }
    if (id === '053') mat.emissive.setHex(0xa04b12);
    let target = j === 30 || j === 31 ? outer : j === 45 || j === 49 ? inner : body;
    const item = new T.Mesh(geo, mat);
    item.name = m.name;
    target.add(item);
  });
  body.scale.setScalar(coachScale);
  body.position.set(0, 2.11, -0.952);
  function slide(f, vestibule = f) {
    outer.position.z = f * 0.915;
    outer.position.x = -0.105 * Math.min(1, f * 5);
    inner.position.x = 0.72 * vestibule;
    inner.position.z = 0.055 * vestibule;
  }
  // Reuse the original gangway flooring. Both vestibules face the same coupling.
  const endDoors = [40, 41, 53].map((id) => body.getObjectByName('Object_' + id));
  const other = body.clone(true);
  other.rotation.y = Math.PI;
  other.position.z = -body.position.z;
  const backDoors = endDoors.map((o) => other.getObjectByName(o.name));
  for (const otherPart of other.children) {
    if (!otherPart.isMesh) continue;
    const m = otherPart.material;
    if (m.name === 'Material.064') {
      otherPart.material = m.clone();
      otherPart.material.onBeforeCompile = (sh) => {
        m.onBeforeCompile(sh);
        sh.fragmentShader = sh.fragmentShader.replace('vec3(.014,.14,.132)', 'vec3(.225,.034,.014)');
      };
      otherPart.material.customProgramCacheKey = () => 'second-saloon';
    }
  }
  for (const coach of [body, other]) {
    const deck = coach.getObjectByName('Object_26').clone();
    deck.name = 'Vestibule tread';
    deck.scale.set(0.285, 1, 0.037);
    deck.position.set(0, -0.002, 12.57);
    coach.add(deck);
  }
  function gangway(k) {
    for (const panel of [...endDoors, ...backDoors])
      panel.position.x = k * (panel.name === 'Object_53' ? 0.725 : 1.037);
  }
  return { body, other, slide, gangway };
}
