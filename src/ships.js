import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { noise } from './world.js';
const ids = ['0e1f16189e8b4b4d9d9c3c60893d692b', 'efec3744c8c14aa5b7a91344d3c170da'];
export async function fleet(scene) {
  const loader = new GLTFLoader();
  const ships = await Promise.all(
    ids.map(async (id, i) => {
      const { scene: o } = await loader.loadAsync('data:model/gltf-binary;base64,' + SHIP_FILES[i]);
      o.updateMatrixWorld(true);
      const ship = new T.Group(),
        rig = new T.Group();
      for (const q of [
        ...(i
          ? [
              o.getObjectByName('polySurface5085_MAT_BackFaceCulling_0'),
              o.getObjectByName('polySurface5084_MAT_BackParts_0'),
            ]
          : []),
      ])
        q.removeFromParent();
      const b = new T.Box3().setFromObject(o),
        c = b.getCenter(new T.Vector3()),
        v = b.getSize(new T.Vector3());
      const scale = i ? 36 / v.z : 24 / v.x;
      o.position.sub(c);
      o.position.y = -b.min.y - (i ? 8.65 : 0.43);
      rig.add(o);
      rig.scale.setScalar(scale);
      rig.rotation.y = i ? Math.PI : -Math.PI / 2;
      ship.add(rig);
      const cache = new Map();
      ship.userData.heat = { value: 0 };
      ship.userData.wet = { value: 1 };
      o.traverse((m) => {
        if (!m.isMesh) return;
        m.castShadow = m.receiveShadow = true;
        const old = m.material;
        if (!cache.has(old)) {
          const mat = new T.MeshLambertMaterial({
            map: old.map,
            color: old.color,
            side: T.DoubleSide,
            vertexColors: !!m.geometry.attributes.color,
            alphaTest: 0.41,
          });
          if (i) {
            mat.color.multiplyScalar(0.86);
            mat.onBeforeCompile = (s) => {
              s.uniforms.localFromWorld = { value: ship.userData.inv };
              s.vertexShader =
                'uniform mat4 localFromWorld;varying vec3 pl;\n' +
                s.vertexShader.replace(
                  '#include <project_vertex>',
                  '#include <project_vertex>\npl=(localFromWorld*modelMatrix*vec4(position,1.)).xyz;',
                );
              s.uniforms.wetHull = ship.userData.wet;
              s.fragmentShader =
                'uniform float wetHull;varying vec3 pl;\n' +
                noise +
                '\n' +
                s.fragmentShader
                  .replace(
                    '#include <color_fragment>',
                    `#include <color_fragment>
          float salt=fb(pl.zy*vec2(.65,3.61)+pl.xy*.37);
          diffuseColor.rgb*=.77+.31*salt+.07*fb(pl.xy*7.)+.1*n(vec2(pl.x+pl.z,pl.y*23.));
          float water=wetHull*(1.-smoothstep(-.2,1.5,pl.y));
          float keel=1.-smoothstep(-.25,.4,pl.y);
          float joint=abs(fract(pl.y*2.84+pl.z*.006)-.5);
          vec3 timber=vec3(.27,.097,.033)*(.64+salt*.58)*(.6+.4*smoothstep(.001,.027,joint));
          diffuseColor.rgb=mix(diffuseColor.rgb,timber,.87*keel);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.66,.7),water);
         `,
                  )
                  .replace(
                    '#include <opaque_fragment>',
                    `
           outgoingLight+=vec3(.009,.037,.045)*water*(.45+salt);
           #include <opaque_fragment>`,
                  );
            };
          }
          if (!i)
            mat.onBeforeCompile = (s) => {
              s.vertexShader =
                'varying vec3 shipLocal; uniform mat4 invShip;\n' +
                s.vertexShader.replace(
                  '#include <project_vertex>',
                  '#include <project_vertex>\n shipLocal=(invShip*modelMatrix*vec4(position,1.)).xyz;',
                );
              s.uniforms.burning = ship.userData.heat;
              s.uniforms.invShip = { value: ship.userData.inv };
              s.fragmentShader =
                'uniform float burning;varying vec3 shipLocal;\n' +
                noise +
                '\n' +
                s.fragmentShader
                  .replace(
                    '#include <color_fragment>',
                    `#include <color_fragment>
        vec3 p=shipLocal;
        float salt=fb(p.zy*vec2(.78,2.51)+p.x*.35);
        float scuff=fb(vec2(p.z*1.41,p.y*21.+p.x*2.8));
        float hull=1.-smoothstep(3.9,5.7,p.y);
        float dirt=smoothstep(.4,.77,salt+.26*scuff)*hull;
        diffuseColor.rgb*=1.+hull*.18*(n(vec2(p.x+p.z,p.y*34.+salt))-.5);
        diffuseColor.rgb*=mix(vec3(.94,.89,.81),vec3(.45,.32,.24),dirt);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.021,.01),.66*hull*smoothstep(.62,.77,scuff));
        float crack=abs(p.y-1.86-.11*p.z-.43*abs(sin(1.83*p.z))-.13*sin(5.*p.z));
        if(abs(p.x)>2.2&&abs(p.z+.67)<3.71)diffuseColor.rgb*=.16+.84*smoothstep(.025,.094,crack);
        if(p.y>5.4&&p.y<16.1&&abs(p.x)>2.4){
          diffuseColor.rgb*=.68+.46*salt;
          if(abs(p.z)<3.65){
           vec2 q=p.xy-(p.x<0.?vec2(-5.45,10.28):vec2(5.87,13.49));
           q=mat2(.979,.203,-.203,.979)*q;
           vec2 edge=abs(q)-vec2(.98,.77)+.058*(salt-.5);
           float seam=max(edge.x,edge.y);
           if(seam<.068){
             vec3 linen=vec3(.57,.4,.24)*(.59+.74*salt+.14*scuff);
             float thread=abs(fract(dot(q,vec2(4.24,4.24)))-.5);
             if(seam>-.12&&thread<.128)linen*=.15;
             diffuseColor.rgb=linen*(seam>.025?.42:1.);
           }
          }
        }
       `,
                  )
                  .replace(
                    '#include <opaque_fragment>',
                    `
        float heat=burning*(.61+.78*salt)*exp(-.235*abs(p.y-5.));
        outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.36,.46,.09)+vec3(.67,.13,.009)*heat,burning);
        #include <opaque_fragment>`,
                  );
            };
          cache.set(old, mat);
        }
        m.material = cache.get(old);
      });
      ship.userData.inv = new T.Matrix4();
      if (!i) {
        // Place repair boards on the actual hull, following the intersected surface.
        ship.updateMatrixWorld(true);
        const rc = new T.Raycaster(),
          wood = new T.MeshLambertMaterial({ color: 0xa7764b }),
          nail = new T.MeshLambertMaterial({ color: 0x433a39 });
        for (let side of [-1, 1])
          for (let j = 0; j < 6; j++) {
            const z = [-4.52, -3.4, -2.18, 0.28, 2.91, 4.08][j],
              y = 1.9 + 0.33 * Math.sin(j);
            rc.set(new T.Vector3(side * 8, y, z), new T.Vector3(-side, 0, 0));
            const hit = rc.intersectObject(rig, true)[0];
            if (!hit) continue;
            if (j === 3) continue;
            const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
            if (normal.x * side < 0) normal.negate();
            const m = new T.Mesh(new T.BoxGeometry(0.45, 1.74, 0.112), wood);
            m.position.copy(hit.point).addScaledVector(normal, 0.064);
            m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal);
            m.rotateZ(0.39 * Math.sin(2.52 * j) + 0.18);
            ship.add(m);
            for (let y of [-0.62, 0.62]) {
              let pin = new T.Mesh(new T.SphereGeometry(0.056, 7, 5), nail);
              pin.position.set(0, y, 0.061);
              m.add(pin);
            }
          }
      }
      ship.visible = false;
      scene.add(ship);
      return ship;
    }),
  );
  return ships;
}
