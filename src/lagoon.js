// World +Y is up. All wave coordinates, slopes and fleet tracks use world XZ.
// The reflector samples the undeformed water plane. Its normal is +Y.
// kx,kz (radians/m), angular frequency and height of each swell.
import { sprayAtBow } from './bow-spray.js';
import { breakers } from './breaker.js';
import { Vector4, Vector2, Matrix4, DoubleSide } from 'three';
import { OCEAN_WAVES, CAUSTICS } from './reef/common.js';
// Frequencies in radians/metre and radians/second. Long swells grow outside
// the sheltered waterways. Both CPU buoyancy and GPU projection read this table.
const bands = [
  [0.57, 1.21, 3.59, 0.026],
  [-1.64, 0.92, 4.29, 0.017],
  [0.42, -3.28, 5.69, 0.006],
  [3.11, 2.87, 6.44, 0.004],
  [0.24, 0.61, 2.53, 0.081],
  [-0.75, 0.34, 2.83, 0.047],
  [0.083, 0.173, 1.37, 0.129],
  [-0.257, 0.089, 1.63, 0.054],
  [0.045, -0.105, 1.06, 0.102],
].map(
  ([x, z, w, a], i) =>
    new Vector4(
      x,
      z,
      i < 6 ? Math.sqrt(9.81 * Math.hypot(x, z)) : w,
      a * [1.55, 1.8, 1.8, 2, 1.34, 1.45, 1.88, 2.04, 1.9][i],
    ),
);
const wind = bands.slice(0, 6).map((b) => {
  const k = Math.hypot(b.x, b.y);
  return new Vector4(b.x / k, b.y / k, k, b.w);
});
const oceanModule = OCEAN_WAVES.replace('#define MAX_WAVES 40', '#define MAX_WAVES 6');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
function shelter(x, z, scale) {
  const t = clamp01((Math.hypot(x, z) - 87) / 122);
  return scale < 1 ? 0 : t * t * (3 - 2 * t);
}
export function level(x, z, t, scale = 1) {
  let y = 0;
  const open = shelter(x, z, scale);
  for (let i = 0; i < bands.length; i++) {
    const b = bands[i];
    y += b.w * Math.sin(b.x * x + b.y * z - b.z * t) * (i < 6 ? 1 : open);
  }
  return y * scale;
}
// Integrate the swell over the hull's footprint. Short waves pass beneath
// the keel. The ship's local +Z axis and starboard +X drive pitch and roll.
export function floatingPose(x, z, angle, t, size = 1, scale = 1) {
  const fx = Math.sin(angle),
    fz = Math.cos(angle),
    open = shelter(x, z, scale);
  let y = 0,
    long = 0,
    across = 0;
  for (let i = 0; i < bands.length; i++) {
    const b = bands[i],
      u = b.x * fx + b.y * fz,
      v = b.x * fz - b.y * fx;
    const phase = x * b.x + z * b.y - t * b.z;
    const a = (b.w * scale * (i < 6 ? 1 : open)) / (1 + size * size * (0.52 * u * u + 0.157 * v * v));
    y += a * Math.sin(phase);
    long += a * u * Math.cos(phase);
    across += a * v * Math.cos(phase);
  }
  return { y, pitch: -Math.atan(long), roll: Math.atan(across) };
}
export function floatBoat(obj, x, z, angle, t, size, velocity, turn = 0, base = 0, scale = 1) {
  const f = floatingPose(x, z, angle, t, size, scale),
    drive = clamp01(Math.abs(velocity) / (5.4 * size));
  obj.position.set(x, base + 0.38 * f.y + 0.022 * size, z);
  obj.rotation.set(
    f.pitch * 0.32 - 0.011 * drive,
    angle,
    f.roll * 0.33 - 0.02 * drive * Math.tanh(turn),
    'YXZ',
  );
}
const waves = `
 uniform float time,blaze,blastAge,seaScale;uniform vec2 sourceWake;uniform vec4 plunge;uniform vec4 seaHit;
 uniform vec2 atlasFrame;
 uniform vec4 bands[9],fleet[8],travel[8];
 varying vec4 mirror;
 varying vec3 P;
 varying vec2 slopes;varying float compression;varying vec2 restPos;varying float rim;
 // Map a point on the active water plane to its nearest impact ellipse.
 // Returns outward and transverse coordinates, normalized by half-width.
 vec2 impactZone(vec3 w){
   vec2 xy=(w.xz+vec2(0.,atlasFrame.y))/atlasFrame.x;
   float r=length(xy),rise=w.y/atlasFrame.x;
   if(r<.01)return vec2(99.);
   if(rise<2.){
    if(abs(r-130.)>24.)return vec2(99.);
    float pitch=.8975979;
    float angle=abs(mod(atan(xy.x,xy.y),pitch)-pitch*.5)-.192;
    return vec2(r-130.,max(0.,abs(angle)*r-4.6))/4.6;
   }
   if(rise>74.){
     float angle=mod(atan(xy.x,xy.y)+.17,.62831853)-.31415926;
     return vec2(r-33.27,angle*r)/2.68;
   }
   float base=108.7-floor((rise-26.)/8.15)*14.72-13.78;
   float angle=mod(atan(xy.x,xy.y)+.39269908,.78539816)-.39269908;
   return vec2(r-base,angle*r)/1.91;
 }
`;
export function lagoon(sea, time, boats, noise, scale = 1) {
  let m = sea.material;
  const tracks = Array.from({ length: 8 * 8 }, () => new Vector4());
  Object.assign(m.uniforms, {
    time,
    atlasFrame: { value: [1, 0] },
    seaScale: { value: scale },
    sourceWake: { value: new Vector2(15, 217) },
    blastAge: { value: -1 },
    blaze: { value: 0 },
    bands: { value: bands },
    fleet: { value: boats.vectors },
    travel: { value: boats.motion },
    tracks: { value: tracks },
  });
  // Water rejection is independent of wake slots. Include idle and distant craft too.
  const all = boats.data ? [...boats.data, ...boats.extra.values()] : [];
  const blocks = Array.from({ length: Math.max(1, all.length) }, () => new Vector4());
  const u = m.uniforms;
  u.seaHit = { value: new Vector4(0, 0, 0, -1) };
  u.plunge = { value: new Vector4(0, 0, -80, 0) };
  u.hullLevel = { value: Array.from({ length: blocks.length }, () => new Vector2()) };
  u.openHulls = { value: blocks };
  u.hullCount = { value: 0 };
  u.mainHull = { value: new Matrix4() };
  u.mainType = { value: 0 };
  sea.userData.seal = (ship, large) => {
    let j = 0;
    for (const rig of all) {
      const a = rig.vessel;
      if (!a.visible) continue;
      const h = a.rotation.y;
      u.hullLevel.value[j].set(a.position.y, 1 / a.scale.x);
      blocks[j++].set(a.position.x, a.position.z, Math.sin(h) / a.scale.x, Math.cos(h) / a.scale.x);
    }
    u.hullCount.value = j;
    u.mainType.value = 0;
    if (ship?.visible && ship.position.y < 4.45 && (!large || ship.userData.wet.value > 0.001)) {
      u.mainHull.value.copy(ship.userData.inv);
      u.mainType.value = large ? 2 : 1;
    }
  };
  // The upstream analytic wave module evaluates displacement, normals & horizontal fold.
  m.side = DoubleSide;
  Object.assign(u, {
    uWaves: { value: wind },
    uTime: time,
    uWaveCount: { value: 6 },
    uWavePhase: { value: new Float32Array(6) },
    uChoppy: { value: 0.81 },
    uSpeed: { value: -1 },
    uSurfaceY: { value: 0 },
  });
  m.vertexShader =
    oceanModule +
    waves +
    `
 uniform mat4 textureMatrix;
 void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  mirror=textureMatrix*vec4(position,1.);
  float offset=0.;
  float dist=length(P.xz-cameraPosition.xz);
  float ocean=step(.99,seaScale)*smoothstep(87.,209.,length(P.xz));
  restPos=P.xz;rim=0.;
  WaveSample w=sampleOcean(P.xz,.194+.00116*dist*dist);
  float edge=1.-smoothstep(31.,107.,dist);
  P.xz+=w.displacement.xz*edge*seaScale;
  offset+=w.height*edge;
  compression=clamp((1.-w.fold)*edge,0.,.87);
  slopes=vec2(0.);
  for(int i=6;i<9;i++){
   vec4 b=bands[i];
   float phase=dot(b.xy,P.xz)-b.z*time;
   float lod=i<4?1.-smoothstep(12.,26.,dist):(i<6?1.-smoothstep(31.,85.,dist):ocean*(1.-smoothstep(105.,390.,dist)));
   offset+=sin(phase)*b.w*lod;
  }
  for(int i=0;i<8;i++){
   vec2 delta=P.xz-fleet[i].xy;
   float s=max(.01,travel[i].x);
   if(dot(delta,delta)>103.*s*s)continue;
   vec2 axis=fleet[i].zw,side=vec2(axis.y,-axis.x);
   vec2 local=vec2(dot(delta,side),dot(delta,axis))/s;
   float speed=smoothstep(.14,3.8,travel[i].y);
   float behind=2.08-local.y;
   float cut=abs(local.x)-.28-.355*behind;
   float swell=exp(-abs(cut)*2.5)*smoothstep(-.12,.86,behind)*(1.-smoothstep(2.4,9.,behind))*speed;
   float turn=5.8*cut-.41*sin(time*3.45-1.57*behind);
   float tear=sin(4.5*behind+3.3*time)*.042+.032*sin(11.3*behind-5.82*time);
   float slope=cut+tear;
   float lift=.116*swell*exp(-slope*slope*6.7);
   float detached=exp(-abs(slope-.34)*3.6)*swell;
   P.xz+=side*sign(local.x)*(.13*swell+.092*detached)*min(2.2,s);
   offset+=min(1.82,s)*(.045*detached-.088*swell*exp(-abs(slope+.29)*5.2));
   rim=max(rim,lift*3.1);
   offset+=min(s,2.6)*(lift+swell*.083*cos(turn));
   slopes-=(side*sign(local.x)+axis*.355)*swell*.49*sin(turn);
   vec2 q=local*vec2(1.,.48);
   float r=max(.001,length(q));
   float amp=.02*exp(-2.94*abs(r-.83));
   float phase=10.*(r-.89)-.65*sin(time*2.+float(i));
   offset+=s*amp*cos(phase);
   slopes-=10.*amp*sin(phase)*(side*q.x+.48*axis*q.y)/r;
  }
  float impactR=length(impactZone(P));
  offset+=min(2.,atlasFrame.x)*.132*exp(-impactR*.94)*sin(impactR*11.-time*5.7);
  float since=time-plunge.z;
  if(since>=0.&&since<2.1){
    vec2 q=P.xz-plunge.xy;
    float r=length(q),pulse=r-.49-since*2.78;
    offset+=exp(-abs(pulse)*2.83)*(.23*cos(7.*pulse))*(1.-smoothstep(.01,1.62,since));
  }
  if(seaHit.w>=0. && seaHit.w<4.){
    vec2 hdir=vec2(sin(seaHit.z),-cos(seaHit.z));vec2 uvh=P.xz-seaHit.xy;
    vec2 m=vec2(dot(uvh,vec2(-hdir.y,hdir.x)),dot(uvh,hdir));
    float rim=length(vec2(m.x,max(abs(m.y)-9.,0.)))-3.8-seaHit.w*9.6;
    offset+=.68*exp(-abs(rim)*.61)*cos(rim*1.39)*(1.-smoothstep(.18,3.4,seaHit.w));
   }
   P.y+=offset*seaScale;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`;
  m.fragmentShader =
    noise +
    CAUSTICS +
    waves +
    `
 uniform sampler2D tDiffuse;
 uniform int hullCount,mainType;
 uniform vec4 openHulls[${blocks.length}];
 uniform vec2 hullLevel[${blocks.length}];
 uniform mat4 mainHull;
 bool inBoat(vec3 pos){
   if(mainType>0){
     vec3 q=(mainHull*vec4(pos,1.)).xyz;
     vec2 d=mainType==1?vec2(q.x/2.81,(q.z-1.13)/8.37):vec2(q.x/5.43,(q.z+2.74)/11.84);
     if(q.y> (mainType==1?-1.31:-3.57)&&dot(d,d)<1.)return true;
   }
   for(int i=0;i<hullCount;i++){
     vec4 b=openHulls[i];vec2 delta=pos.xz-b.xy;
     if(dot(delta,delta)>9.)continue;
     vec2 height=hullLevel[i];
     float f=clamp((pos.y-height.x)*height.y+.405,0.,1.);
     float z=(dot(delta,b.zw)-.04)/(1.583+.25*f);
     float width=(.566+.35*sin(f*1.49))*(1.-.14*z);
     float x=abs(dot(delta,vec2(b.w,-b.z)))/max(.3,width);
     if(z*z+pow(x,2.89855)<1.002)return true;
   }
   return false;
 }
 uniform vec4 tracks[64];
 float line(float d,float w,float feather){return 1.-smoothstep(w,w+feather,abs(d));}
 void main(){
  vec2 p=P.xz;
  vec3 eye=cameraPosition-P;
  float dist=max(length(eye),.001);
  vec3 V=eye/dist;
  float t=time;
  float blur=smoothstep(18.,55.,dist);
  // Metres per pixel in world XZ. Filter sub-pixel waves before they perturb the reflection.
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float microFade=1.-smoothstep(.043,.29,footprint);
  float chopFade=1.-smoothstep(.19,1.24,footprint);
  float low=mix(.5,fb(p*vec2(.42,.78)+vec2(.095,-.26)*t),chopFade);
  float bend=mix(.5,n(p*.62+vec2(t*.16,-t*.27)),chopFade);
  vec2 adv=p+vec2(.82,.67)*low+vec2(-.56,.43)*bend;
  float sw=fb(adv*vec2(1.65,5.8)+vec2(-.32,.91)*t)-.5;
  sw*=microFade;
  vec2 surface=vec2(0.);
  for(int i=0;i<9;i++){
    vec4 b=bands[i];
    float gain=i<6?1.:step(.99,seaScale)*smoothstep(87.,209.,length(p));
    surface+=b.xy*cos(dot(b.xy,restPos)-b.z*t)*b.w*gain*(1.-smoothstep(.75,3.1,footprint*length(b.xy)));
  }
  float wave=.48*sin(adv.x*3.71+adv.y*7.28+sw*3.8-3.65*t)+
    .52*sin(adv.x*-5.44+adv.y*5.13+low*4.3+2.92*t);
  wave*=microFade;
  vec2 micro=vec2(.07*sw+.021*wave,.18*sw+.028*wave);
  float crossed=fb(adv.yx*vec2(2.42,4.4)+vec2(.9,-.61)*t)-.5;
  crossed*=microFade;
  // Fine counter-propagating normals survive beyond the dense grid.
  vec2 detail=vec2(.076,.152)*cos(dot(adv,vec2(1.43,2.67))-t*2.81+sw*1.81)
    +vec2(-.093,.041)*sin(dot(adv,vec2(-3.71,1.24))-t*3.57+crossed*1.43);
  float farSea=smoothstep(43.,310.,dist);
  vec2 gradient=slopes*.84+surface*(1.-.9*farSea)+(.27*detail*chopFade+.65*micro+vec2(.083,-.051)*crossed)*(1.-.54*blur-.43*farSea);
  gradient+=vec2(.021,.031)*sin(dot(p,vec2(.93,.41))+2.09*t+3.81*low)*(1.-farSea)*chopFade;
  gradient*=1.+compression*.68;
  if(cameraPosition.y<-.12){
   vec3 norm=normalize(vec3(-gradient.x,1.,-gradient.y));
   vec3 ray=normalize(P-cameraPosition);
   float through=dot(ray,norm);
   float cone=smoothstep(.646,.689,through);
   vec3 refracted=refract(ray,-norm,1.333);
   float beam=pow(max(0.,dot(refracted,normalize(vec3(-.41,1.,-.56)))),22.);
   vec3 blue=mix(vec3(.003,.028,.084),vec3(.013,.32,.413),clamp(.21+.44*through+.44*sw+.46*wave+.34*micro.x,0.,1.));
   vec3 sky=mix(vec3(.083,.57,.87),vec3(.71,1.26,1.43),.47+.49*refracted.y);
   vec3 under=mix(blue,sky*.81+vec3(1.19,1.33,1.48)*beam,cone);
   under+=vec3(.26,.55,.59)*(.33+compression)*smoothstep(.36,.92,sw+.58*wave);
   float glint=pow(max(0.,dot(reflect(-ray,norm),normalize(vec3(.31,1.,.413)))),42.);
   under+=vec3(.37,.67,.74)*glint;
   under*=.91+.18*sin(crossed*6.41+wave*4.27+sw*3.72);
   gl_FragColor=vec4(under,1.);return;
  }
  vec2 jet=impactZone(P);
  float rJet=length(jet);
  float froth=0.;
  if(rJet<5.){
   float flow=fb(jet*4.37+vec2(-2.12*t,.5*low));
   float distJet=rJet+.21*(flow-.5);
   float curl=sin(14.*distJet-5.7*t+2.9*sw);
   float spread=exp(-.77*distJet)*smoothstep(-1.,.04,jet.x);
   gradient+=normalize(p+vec2(.001,atlasFrame.y))*.39*spread*curl;
   froth=clamp(1.-smoothstep(.1,1.76,distJet+.49*(low-.47))+spread*max(0.,curl)*.71,0.,1.)*(.55+.5*flow);
  }
  float since=time-plunge.z;
  float splashRim=0.;
  if(since>=0.&&since<2.1){
    vec2 q=P.xz-plunge.xy;
    float r=length(q),pulse=r-.49-since*2.78+.17*wave;
    float k=exp(-abs(pulse)*2.13)*(1.-smoothstep(.01,1.94,since));
    gradient+=q/max(.04,r)*.46*k*cos(7.*pulse);splashRim=1.3*k;
  }
  float crest=0.;
  float ring=0.;float keelMist=0.;
  if(seaHit.w>=0.&&seaHit.w<4.){
   float age=seaHit.w;vec2 F=vec2(sin(seaHit.z),-cos(seaHit.z));vec2 df=p-seaHit.xy;
   vec2 ab=vec2(dot(df,vec2(-F.y,F.x)),dot(df,F));
   float d=length(vec2(ab.x,max(0.,abs(ab.y)-9.)));
   float edge=d-3.8-age*9.6+(sw-.3)*1.6+wave*.29;
   float fade=1.-smoothstep(.35,3.72,age);
   float crown=exp(-abs(edge)*.70)*fade;
   gradient+=normalize(df+.0001)*.58*crown*sin(1.36*edge);
   float holes=fb(p*1.8+.41*age+sw*3.2);
   float white=exp(-abs(edge)*.21)*(1.-smoothstep(0.,2.8,age));
   keelMist=fade*(crown*(.39+1.9*holes)+white*smoothstep(.31,.68,holes+wave*.11));
  }
  if(blastAge>0. && blastAge<4.5){
    vec2 radial=p-sourceWake;
    float d=length(radial),q=d-13.*blastAge;
    ring=exp(-abs(q)*.46)*smoothstep(0.,.22,blastAge)*(1.-smoothstep(1.2,4.5,blastAge));
    gradient+=radial/max(.1,d)*ring*.29*cos(q*2.);
  }
  float pull=0.,impact=0.,foam=max(splashRim,keelMist),wake=0.,whorl=0.;
  float chop=sw*.113+wave*.014;
  float turbulence=fb(adv*vec2(6.2,7.4)+vec2(.76,-1.41)*t+sw*2.53);
  float cells=smoothstep(.31,.72,turbulence+.073*wave);
  for(int i=0;i<8;i++){
   vec2 r=p-fleet[i].xy;
   float s=max(.01,travel[i].x);
   if(dot(r,r)>302.*s*s) continue;
   vec2 forward=fleet[i].zw;
   vec2 side=vec2(forward.y,-forward.x);
   float x=dot(r,side)/s;
   float z=dot(r,forward)/s;
   float ax=abs(x);
   float nose=length(vec2(x,z-1.97))-.393;
   float edge=length(vec2(x*(1.09+.079*z),z*.515))-.852;
   bool largeShip=s>3.;
   float shape=largeShip?length(vec2(x*(1.23+.09*z*z),z*.407))-.84:min(nose,edge);
   if(largeShip){
    float froth=line(shape+.52*chop,.01,.14)*smoothstep(-.28,.3,sw+.25*wave);
    foam=max(foam,froth*(.26+.42*smoothstep(.05,1.7,travel[i].y)));
    gradient+=side*sign(x)*.16*froth;
   }
   pull=max(pull,1.-smoothstep(-.125,.285,shape+chop));
   impact=max(impact,1.-smoothstep(.035,.82,shape+1.36*chop));
   float curl=ax-.322-.39*(2.12-z)-chop*2.;
   float lip=line(shape+chop,.009,.047)*(1.-smoothstep(.11,.57,sw+.32));
   float shoulder=clamp(travel[i].y*.64,0.,1.8)*line(curl,.016,.063)*smoothstep(-.4,.79,z)*(1.-smoothstep(1.91,2.19,z));
   foam=max(foam,max(.79*lip,.64*shoulder)*smoothstep(-.25,.066,sw+.065*wave));
   // The bow pushes an outward pair of rolling breakers, followed by
   // smaller moving wave crests. Noise breaks the whitecaps into foam.
   float run=2.1-z;
   float thrust=smoothstep(.16,3.5,travel[i].y);
   if(largeShip&&seaHit.w>=0.){
    float behindSplash=-dot(p-seaHit.xy,forward);
    thrust*=1.-smoothstep(9.+2.*seaHit.w,16.+4.*seaHit.w,behindSplash);
   }
   float envelope=(largeShip?.64:1.)*smoothstep(-.2,.69,run)*(1.-smoothstep(2.9,11.3,run))*thrust;
   float lead=ax-.31-.355*run+chop*1.74+.089*sin(4.2*z+low*5.1)+.18*(turbulence-.48);
   float banding=lead*7.21-2.64*t+2.85*low;
   float white=line(lead,.018,.24+.19*low);
   float breaking=white*(.4+.59*smoothstep(-.16,.33,sw+wave*.21))+
      line(lead-.53,.017,.19)*.49*smoothstep(-.11,.19,sw);
   foam=max(foam,envelope*breaking*(.23+1.02*cells));
   float lace=1.-smoothstep(.025,.17,abs(turbulence+.14*sw-.53));
   float streak=1.-smoothstep(.12,.62,abs(lead-.29+sw*.32));
   foam=max(foam,envelope*streak*(.21+.77*lace+.28*cells));
   float bubbletrail=thrust*smoothstep(.73,2.7,run)*(1.-smoothstep(3.7,9.,run));
   foam=max(foam,bubbletrail*line(lead+.31,.06,.97)*(.24+.52*cells+.34*lace));
   float plume=smoothstep(.02,.67,run)*(1.-smoothstep(3.,12.,run))*thrust;
   float roll=.35+.335*run+.16*sin(2.4*run+2.7*t)+.66*(low-.5);
   float lather=line(ax-roll+.29*(cells-.5),.084,.52+.28*thrust);
   float trail=line(ax-roll+.32+.32*sin(.78*run+3.1*t),.17,.72);
   foam=max(foam,plume*max(lather*(.75+.74*cells),trail*.59*cells));
   crest=max(crest,envelope*line(lead,.37,1.04)*(.64+.36*cos(banding)));
   gradient+=envelope*line(lead,.31,1.24)*sin(banding)*.28*(side*sign(x)+.355*forward);
   // Flipper impact follows the same phase as the animated shoulder.
   float beat=travel[i].z,drive=travel[i].w;
   float force=smoothstep(.08,1.24,travel[i].y)*smoothstep(-.08,.72,-beat-.32*drive);
   vec2 local=vec2(abs(x-.14*beat)-.85,(z-1.71-.19*drive)*.76);
   float spray=line(length(local)+chop*1.4-.245-.123*beat,.035,.129);
   foam=max(foam,spray*force*smoothstep(-.27,.22,sw+wave*.22));
   gradient+=side*sign(x)*.13*force*spray;
   // Find the closest segment of the vessel's past stern positions.
   float d2=1000.,age=0.,sg=1.,seconds=0.;
   vec2 tangent=forward;
   vec4 a=tracks[8*i];
   for(int j=1;j<8;j++){
    vec4 b=tracks[8*i+j];
    vec2 e=b.xy-a.xy;
    float ll=max(.0001,dot(e,e));
    float u=clamp(dot(p-a.xy,e)/ll,0.,1.);
    vec2 residual=p-(a.xy+e*u);
    float dd=dot(residual,residual);
    if(dd<d2){
     d2=dd;seconds=mix(a.w,b.w,u);age=mix(a.z,b.z,u);tangent=e*inversesqrt(ll);
     sg=sign(dot(residual,vec2(tangent.y,-tangent.x)));
    }
    a=b;
   }
   float radius=sqrt(d2)/s;
   float fade=smoothstep(.02,.64,age)*(1.-smoothstep(.81,2.58,seconds))*(1.-smoothstep(4.,14.6,age));
   float front=radius-(.67+age*.297+seconds*.21)+chop*2.78;
   float phase=front*12.8+.83*sin(age*2.1+float(i)+sg)-1.74*t;
   float band=fade*line(front,.17,.62);
   float ridge=sin(phase);
   float dark=smoothstep(-.39,.81,ridge)*band;
   wake=max(wake,dark);
   whorl=max(whorl,fade*line(radius,.14,.64)*(.25+.6*low+.28*wave));
   float churn=fade*line(radius,.29,.75+.04*age)*smoothstep(-.19,.34,sw+.08*wave+.64*(low-.48)+.38*(bend-.5));
   float fringe=band*smoothstep(-.31,.21,sw+.22*wave)*(.48+.47*ridge);
   foam=max(foam,(.16+.84*cells)*max(fringe,churn));
   crest=max(crest,fade*line(radius,.46,.63+age*.32)*(.36+.24*wave+.26*low));
   gradient+=vec2(tangent.y,-tangent.x)*sg*band*.239*cos(phase);
  }
`;

  m.fragmentShader += `
  vec3 N=normalize(vec3(-gradient.x,1.,-gradient.y));
  float facing=clamp(dot(N,V),0.,1.);
  float fresnel=.063+.71*pow(1.-facing,3.5);
  // Short, broken reflections move with each local wave normal.
  vec2 uv=mirror.xy/mirror.w;
  float warp=clamp(.66/dist,.006,.081)*(.48+.52*chopFade);
  vec2 off=gradient*vec2(.78,1.78)*warp;
  off+=vec2(crossed,sw)*.0045*(1.-blur);
  vec3 reflectCol=texture2D(tDiffuse,clamp(uv+off,.001,.999)).rgb;
  reflectCol=mix(reflectCol,texture2D(tDiffuse,clamp(uv+off*.71,.001,.999)).rgb,.22);
  float bank=min(length(max(vec2(12.05+p.x,17.01+p.y),vec2(0.))),
                 length(max(vec2(7.69-p.x,26.03+p.y),vec2(0.))));
  float central=(1.-smoothstep(19.,28.,abs(p.x)))*(1.-smoothstep(36.,51.,abs(p.y+43.)));
  float shore=(1.-smoothstep(0.,4.4,bank+chop*3.))*central;
  float nearWater=1.-smoothstep(6.5,19.6,-p.y+1.25*low+.64*sin(p.x*1.2+low));
  nearWater=mix(.54+.28*sin(.125*p.y+.65*low+.079*p.x),nearWater,central);
  float inArch=(1.-smoothstep(1.2,4.7,abs(p.y+20.1-low*1.58)))*central;
  vec3 col=mix(vec3(.012,.143,.307),vec3(.013,.407,.389),nearWater);
  col=mix(col,vec3(.012,.218,.377),blur*.59);
  col=mix(col,vec3(.018,.078,.213),.45*shore+.23*inArch);
  col*=.98+(.48*low-.23)+.11*wave*(.92-blur*.68)+.09*sw;
  // Crossed refracted ripples in the sunlit shallows.
  vec2 bed=p+gradient*.41+vec2(.54*low,.24*sw);
  float lace=sin(2.26*bed.x+2.75*bed.y+t*.86+1.6*sin(bed.y*1.35-t*.49))
       +cos(bed.x*3.26-2.96*bed.y+t*.58+1.27*sin(1.23*bed.x+.64*t));
  col+=vec3(.044,.146,.098)*line(lace,.0,.245)*smoothstep(.26,.71,low)*nearWater;
  col=mix(col,vec3(.011,.073,.204),.67*pull+.24*impact);
  reflectCol=mix(reflectCol*vec3(.74,.92,1.01),vec3(.029,.254,.494),.21);
  float weight=clamp(.13+fresnel*.62+.11*shore+.074*impact+.03*wave,.09,.51);
  col=mix(col,reflectCol,weight*(.71+.29*chopFade));
  col=mix(col,vec3(.084,.328,.523),.43*(1.-chopFade));
  float glint=abs(sw+.68*crossed-.12*wave);
  float caustic=(1.-smoothstep(.006,.046,glint))*smoothstep(.34,.66,low)*(1.-blur);
  col+=vec3(.049,.156,.122)*caustic*nearWater;
  foam=max(foam,ring*max(.0,.57+1.43*sw+.41*wave));
  if(blaze>.001){
    vec2 delta=p-vec2(15.,624.);
    vec2 direction=normalize(cameraPosition.xz-vec2(15.,624.));
    float axial=dot(delta,direction);
    float perp=abs(dot(delta,vec2(direction.y,-direction.x))+sw*2.7);
    float trail=smoothstep(0.,5.,axial)*exp(-.046*axial-perp*.34);
    col+=vec3(1.18,.28,.038)*blaze*trail*smoothstep(-.09,.26,sw+.26*wave);
  }
  if(blaze>.001){
   vec2 toFire=p-vec2(15.,624.);
   float light=exp(-.071*length(toFire))*(.28+1.65*smoothstep(.13,.55,gradient.y+sw*.58));
   col+=blaze*vec3(.88,.13,.011)*(light*.83+(.24+.78*low+.41*wave)*smoothstep(.07,.57,reflectCol.r-reflectCol.b));
  }
  col=mix(col,vec3(.017,.108,.246),.54*wake+.38*pull+.155*impact);
  col+=vec3(.006,.087,.09)*whorl;
  float sparkle=dot(reflect(-V,N),normalize(vec3(-.21,.475,-.86)));
  float flash=smoothstep(.973,.9999,sparkle)*smoothstep(.03,.27,sw+.12);
  float fleck=smoothstep(.18,.24,gradient.y+sw*.32)*smoothstep(.415,.66,low);
  col+=vec3(.49,.57,.54)*(.07*flash+.062*fleck)*microFade*(1.-.76*shore)*(1.-.74*blur);
  col+=vec3(.038,.27,.31)*min(1.,crest)*(.46+.6*cells);
  float cap=smoothstep(.21,.47,compression+.071*(low-.5));
  float torn=smoothstep(.31,.69,turbulence+.23*crossed+.1*wave);
  float ribbon=(1.-smoothstep(.31,.53,compression))*smoothstep(.21,.35,compression);
  foam=max(foam,(.64*cap*torn+.19*ribbon*cells)*chopFade);
  col+=vec3(.009,.088,.082)*(cap+.58*rim);
  foam=max(max(foam,froth),rim*(.51+.64*torn));
  foam=max(foam,whorl*(.48+1.12*cells));
  // Flecked whitewater on the inner curl.
  foam+=.24*smoothstep(.14,.57,foam)*smoothstep(.35,.75,turbulence+.15*bend);
  col+=vec3(.024,.092,.089)*smoothstep(.29,.61,foam)*(.25+.6*cells);
  col=mix(col,vec3(.784,.97,1.),min(.884,foam*(.77+.39*cells)));
  // Filter distant glints by footprint so they break into short strokes, without flashing pixels.
  float spark=dot(N,normalize(V+normalize(vec3(-.34,.65,-.54))));
  float spread=max(.0045,fwidth(spark));
  col+=vec3(.45,.68,.71)*smoothstep(.97-spread,.99+spread,spark)*(1.-blur)*smoothstep(.39,.67,low);
  col+=vec3(.006,.039,.025)*(1.-blur)*(1.-pull);
  float broad=fb(p*.014+vec2(.065,-.038)*t);
  vec3 bay=mix(vec3(.009,.137,.431),vec3(.015,.385,.602),smoothstep(.23,.77,broad));
  float thread=fb(p*vec2(.087,.57)+vec2(.19,-.12)*t);
  bay+=vec3(.174,.214,.241)*smoothstep(.70,.82,thread)*(1.-smoothstep(640.,1590.,dist));
  col=mix(col,bay,smoothstep(104.,521.,dist));
  col=mix(col,vec3(.165,.532,.873),smoothstep(745.,1940.,dist));
  if(inBoat(P))discard;
  col=mix(col,vec3(.68,.873,1.),smoothstep(1460.,2090.,dist));gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`;
  if (boats.data && scale === 1) sea.userData.breakers = breakers(sea, u, level);
  else sprayAtBow(sea, m.uniforms);
  return tracks;
}
