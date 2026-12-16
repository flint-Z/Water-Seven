import { waterfalls } from './fountain.js';
import * as T from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { V } from './city.js';
const common = `
uniform float time;
varying vec3 P;
varying vec2 U;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float N(vec2 v){
 vec2 p=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
}
float fb(vec2 p){
 mat2 r=mat2(1.7,-1.24,1.24,1.7);
 return N(p)*.53+N(r*p)*.265+N(r*r*p)*.134+N(r*r*r*p)*.071;
}
`;
const finish = `
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function atmosphere(scene, time) {
  const sky = new T.Mesh(
    new T.SphereGeometry(2700, 48, 32),
    new T.ShaderMaterial({
      depthWrite: false,
      side: T.BackSide,
      uniforms: { time },
      vertexShader:
        common +
        `
 void main(){P=position;U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        common +
        `
 void main(){
 vec3 d=normalize(P-cameraPosition);
 float h=max(0.,d.y+.036);
 vec3 sun=normalize(vec3(-.59,.50,-.57));
 float gl=max(0.,dot(sun,d));
 vec3 col=mix(vec3(.64,.849,1.),vec3(.033,.343,.845),smoothstep(-.025,.24,h));
 col=mix(col,vec3(.018,.21,.68),smoothstep(.22,.75,h));
 float thin=fb(d.xz*4./(h+.18)+time*.003);
 col+=.18*smoothstep(.46,.78,thin)*smoothstep(.18,.55,h);
 vec2 p=d.xz*6.4+vec2(h*4.1,h*10.7)+vec2(time*.01,0.);
 float n=fb(p)+.135*fb(3.*p)-.44*smoothstep(.034,.254,h);
 float sh=fb(p+vec2(.21,-.26));
 vec3 cloud=mix(vec3(.47,.70,.91),vec3(1.,.996,.935),smoothstep(.28,.58,sh+.015));
 col=mix(col,cloud,smoothstep(.487,.546,n)*smoothstep(-.043,.018,d.y)*.98);
 col+=vec3(1.,.91,.78)*(.54*pow(gl,10.)+.52*pow(gl,39.)+1.7*pow(gl,180.));
 gl_FragColor=vec4(col,1.);` +
        finish,
    }),
  );
  sky.name = 'Sky';
  scene.add(sky);
  const sea = new Reflector(new T.CircleGeometry(2560, 180), {
    textureWidth: 1024,
    textureHeight: 768,
    multisample: 0,
    clipBias: 0.00007,
  });
  sea.name = 'Tide';
  sea.rotation.x = -Math.PI / 2;
  // island.js binds the shared lagoon shader once it has the boat uniforms.
  scene.add(sea);
  return sea;
}
export function cascades(scene, time, lines) {
  return waterfalls(scene, time, lines, common, finish);
}
