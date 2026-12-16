import * as T from 'three';
// A periodic 9 m square of the air-water interface. Trace one ray per grid vertex,
// then rasterize its footprint in bottom coordinates. Overlapping folds add light.
export function refraction(renderer) {
  const rt = new T.WebGLRenderTarget(512, 512, {
    type: T.HalfFloatType,
    depthBuffer: false,
    wrapS: T.RepeatWrapping,
    wrapT: T.RepeatWrapping,
  });
  rt.texture.wrapS = rt.texture.wrapT = T.RepeatWrapping;
  rt.texture.generateMipmaps = true;
  rt.texture.minFilter = T.LinearMipmapLinearFilter;
  const time = { value: 0 },
    cam = new T.Camera(),
    scene = new T.Scene();
  const shader = new T.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    depthTest: false,
    depthWrite: false,
    forceSinglePass: true,
    vertexShader: `uniform float time;varying vec2 original,landing;
 void main(){
    vec2 v=position.xy;original=v;
    vec2 g=vec2(0.);
    g+=vec2( .054,.035)*sin(dot(v,vec2(5.,3.)*6.283185)-time*1.73);
    g+=vec2(-.044,.063)*sin(dot(v,vec2(-3.,5.)*6.283185)-time*2.22);
    g+=vec2(.035,-.012)*sin(dot(v,vec2(9.,-3.)*6.283185)+time*2.47);
    g+=vec2(.006,.036)*sin(dot(v,vec2(2.,11.)*6.283185)+time*2.87);
    g+=vec2(-.016,.013)*cos(dot(v,vec2(-14.,10.)*6.283185)-time*2.74);
    vec3 sun=normalize(vec3(.41,-1.,.56));
    vec3 ray=refract(sun,normalize(vec3(g.x,1.,g.y)),.75);
    vec3 unbent=refract(sun,vec3(0.,1.,0.),.75);
    landing=v+(ray.xz/-ray.y-unbent.xz/-unbent.y)*.967;
    gl_Position=vec4(2.*landing,0.,1.);
 }`,
    fragmentShader: `varying vec2 original,landing;
 float area(vec2 a){vec2 x=dFdx(a),y=dFdy(a);return abs(x.x*y.y-y.x*x.y);}
 void main(){
   float gain=clamp(area(original)/max(.00000001,area(landing)),.018,3.6);
   gl_FragColor=vec4(vec3(gain),1.);
 }`,
  });
  const grid = new T.Mesh(new T.PlaneGeometry(1.24, 1.24, 208, 208), shader);
  grid.frustumCulled = false;
  scene.add(grid);
  const color = new T.Color();
  function draw(t) {
    time.value = t;
    const old = renderer.getRenderTarget(),
      alpha = renderer.getClearAlpha(),
      shadow = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    renderer.getClearColor(color);
    renderer.setClearColor(0, 0);
    renderer.setRenderTarget(rt);
    renderer.render(scene, cam);
    renderer.setClearColor(color, alpha);
    renderer.setRenderTarget(old);
    renderer.shadowMap.needsUpdate = shadow;
  }
  return { draw, tex: rt.texture };
}
export const immersion = `
 uniform float depthBelow,diveTime;
 uniform vec3 eyeWorld;
 uniform mat4 viewToWorld;
 uniform sampler2D sunMap;
 vec3 immerse(vec3 inputCol,vec2 uv,float z){
   vec3 ray=(viewToWorld*vec4(uv*2.-1.,1.,1.)).xyz;
   vec3 p=eyeWorld+ray*z;
   float d=min(62.,length(ray)*z);
   vec3 r=normalize(ray);
   vec3 up=normalize(vec3(-.31,1.,-.413));
   vec2 incident=up.xz/up.y;
   vec2 top=p.xz-incident*p.y;
   float sunDot=max(.0,dot(r,up));
   float glow=pow(sunDot,9.);
   float sky=smoothstep(-.38,.88,r.y);
   float deep=smoothstep(0.,7.8,-p.y);
   vec3 fog=mix(vec3(.0017,.064,.192),vec3(.012,.358,.606),sky);
   fog+=vec3(.24,.54,.51)*glow;
   vec3 tr=exp(-d*vec3(.137,.087,.074))*(1.-smoothstep(14.,24.,d));
   float flecks=texture2D(sunMap,top/9.,.72).r;
   float flicker=clamp(flecks,.12,4.);
   float wave=fb(top*.36+vec2(.12,.052)*diveTime);
   float shadow=mix(.43,1.15,smoothstep(.23,.68,wave));
   float canopy=.5+.5*sin(.92*top.x+.21*top.y+1.8*n(.33*top));
   shadow*=.62+.38*canopy;
   vec3 local=inputCol*vec3(2.52,1.93,1.62)*mix(vec3(1.),vec3(.76,.96,1.01),deep);
   float solid=smoothstep(.18,1.51,-p.y);
   local*=mix(1.,(.70+.49*flicker)*shadow,solid);
   float haze=1.-exp(-d*.179);
   // Sample a refracted light column in world space, from the eye to the nearest opaque surface.
   float shafts=0.;
   float span=min(20.,d);
   for(int i=0;i<15;i++){
     vec3 v=eyeWorld+r*span*((float(i)+.5)/15.);
     vec2 surface=(v.xz-incident*v.y);
     float cut=n(surface*.69+vec2(.059,-.064)*diveTime);
     float sunshaft=sin(2.28*surface.x+.47*surface.y+2.4*cut+.2*diveTime)*.5+.5;
     cut=mix(cut,sunshaft,.39);
     float wavelet=texture2D(sunMap,surface/9.,2.48).r;
     shafts+=smoothstep(.53,.84,cut)*(.37+.63*min(1.48,wavelet))*smoothstep(-8.4,-.32,v.y);
   }
   shafts*=haze*(.52+sky+.8*glow)/15.;
   vec3 lit=local*tr+fog*(1.-tr)+vec3(.304,.672,.704)*shafts;
   lit+=vec3(.032,.074,.079)*pow(sunDot,24.)*haze;
   lit=mix(vec3(dot(lit,vec3(.245,.62,.135))),lit,1.124);
   lit=max(lit,vec3(.0007));
   lit=lit/(1.+.26*lit);
   return min(vec3(2.4),lit)*(1.-.245*smoothstep(.21,.76,length(uv-.5)));
 }
`;
