import * as T from 'three';
export function spray(time, front, len) {
  const count = front ? 1730 : 410,
    random = new Float32Array(count * 3);
  let seed = front ? 793 : 5519;
  for (let i = 0; i < random.length; i++) random[i] = (seed = (seed * 16807) % 2147483647) / 2147483647;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(random, 3));
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tick: time },
    vertexShader: `uniform float tick;varying float opacity,light;
 void main(){
   vec3 s=position;
   float a=fract(s.x+tick*(.91+s.y*.35)),side=s.z<.5?-1.:1.;
   float jet=fract(s.z*127.);
   float z=${(len * 0.49).toFixed(2)}-a*${(len * 1.15).toFixed(2)};
   float power=${front ? '1.' : '0.43'};
   float fan=smoothstep(0.,.105,a)*(1.-smoothstep(.2,1.,a));
   float h=-.22+fan*power*(.21+jet*jet*1.17)+.11*sin(z*3.7+tick*6.1);
   float x=1.43+a*(.81+2.14*power)*(.46+s.y);
   if(power>.9&&s.y<.18){
    x=(.03+s.y*6.+a*3.75);
    z+=.18;
    h=-.12+.87*fan*jet;
   }
   if(jet>.83)h+=power*3.94*(jet-.83)*fan;
   vec4 eye=modelViewMatrix*vec4(x*side,h,z,1.);
   gl_Position=projectionMatrix*eye;
   float width=(jet>.83?.085:.28+.57*s.y)*(.55+.45*power);
   gl_PointSize=clamp(width*length(modelViewMatrix[0].xyz)*720./max(1.,-eye.z),1.15,126.);
   opacity=(1.-smoothstep(.42,1.,a))*.35;
   light=.76+.22*jet;
 }`,
    fragmentShader: `varying float opacity,light;
 void main(){
   float d=length(gl_PointCoord-.5);
   gl_FragColor=vec4(vec3(.67,.91,1.)*light,opacity*(1.-smoothstep(.22,.50,d)));
 }`,
  });
  const result = new T.Points(g, m);
  result.frustumCulled = false;
  return result;
}
export function lettering() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.font = 'bold 91px Georgia,serif';
  ctx.textAlign = 'center';
  ctx.fillText('WATER 7', 256, 94);
  return new T.CanvasTexture(c);
}
