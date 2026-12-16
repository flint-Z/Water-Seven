import * as T from 'three';
// Scan images stay linear except for the source colour photos.
const sets = {};
export const loaded = Promise.all(
  Object.entries(SURFACES).map(async ([key, src]) => {
    const tex = await new T.TextureLoader().loadAsync('data:image/jpeg;base64,' + src);
    tex.colorSpace = key.endsWith('C') ? T.SRGBColorSpace : T.NoColorSpace;
    tex.anisotropy = 6;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    sets[key] = tex;
  }),
);
// For existing furniture preserve its UVs and assign a side-specific metre scale
// for the second UV set. The longest edge follows the wood grain.
export function grain(root) {
  root.updateWorldMatrix(true, true);
  const inv = new T.Matrix4().copy(root.matrixWorld).invert();
  root.traverse((m) => {
    if (!m.isMesh) return;
    const g = (m.geometry = m.geometry.clone()),
      p = g.attributes.position,
      n = g.attributes.normal;
    const uv = new Float32Array(p.count * 2);
    const basis = inv.clone().multiply(m.matrixWorld),
      v = new T.Vector3(),
      normal = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(basis).multiply(root.scale);
      normal.fromBufferAttribute(n, i).transformDirection(basis);
      const top = Math.abs(normal.y) > 0.67,
        side = Math.abs(normal.x) > 0.67;
      uv[i * 2] = (side ? v.z : v.x) * 0.68;
      uv[i * 2 + 1] = (top ? v.z : v.y) * 0.92;
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.deleteAttribute('tangent');
    m.material = new T.MeshStandardMaterial({
      map: sets.oakC,
      color: new T.Color().setRGB(1.33, 1.56, 1.81),
      normalMap: sets.oakN,
      normalScale: new T.Vector2(0.74, 0.74),
      roughnessMap: sets.oakR,
      roughness: 0.83,
    });
  });
}
export function woven(m) {
  m.normalMap = sets.clothN;
  m.normalScale = new T.Vector2(0.61, 0.61);
  m.roughnessMap = sets.clothR;
  m.roughness = 1;
  m.side = T.DoubleSide;
}
// p is in world space. The normal is in camera space in Three's lighting chunks.
const common = `
vec3 projectedNormal(vec3 p,vec2 uv,vec3 normal,vec3 detail,float amount){
 vec3 a=mat3(viewMatrix)*dFdx(p),b=mat3(viewMatrix)*dFdy(p);
 vec2 u=dFdx(uv),v=dFdy(uv);
 vec3 A=cross(b,normal),B=cross(normal,a);
 vec3 T=A*u.x+B*v.x,L=A*u.y+B*v.y;
 float k=inversesqrt(max(1.e-14,max(dot(T,T),dot(L,L))));
 return normalize(normal*max(detail.z,.32)+(T*detail.x+L*detail.y)*k*amount);
}
`;
function use(shader, k) {
  for (const ch of 'CNR') shader.uniforms[k + ch] = { value: sets[k + ch] };
}
export function streets(shader) {
  use(shader, 'stone');
  use(shader, 'lime');
  shader.fragmentShader =
    `uniform sampler2D stoneC,stoneN,stoneR,limeC,limeN,limeR;\n` +
    common +
    shader.fragmentShader
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
 vec3 axis=abs(inverseTransformDirection(normal,viewMatrix));
 bool paving=axis.y>.91 && wp.y>1.87 && wp.y<2.053 && abs(wp.x+104.025)<4.42 && wp.z< -8.7 && wp.z> -34.5;
 float local=(1.-smoothstep(32.,65.,distance(cameraPosition,wp)))*(1.-smoothstep(18.,42.,abs(wp.x+104.)));
 vec2 stoneUV=wp.xz*.325;
 vec2 limeUV=(axis.z>axis.x?wp.xy:wp.zy)*.298;
 
 float rgh=.92;
 if(paving){
   vec3 surface=texture2D(stoneC,stoneUV).rgb;
   float patchiness=fb(wp.xz*.59+vec2(.14,1.98));
   rgh=texture2D(stoneR,stoneUV).g;
   float damp=smoothstep(.43,.79,patchiness)*.66;
   surface=mix(surface,vec3(dot(surface,vec3(.26,.65,.09))),.38)*vec3(.96,.943,.945);
   diffuseColor.rgb=surface*(1.19-.53*damp);
   rgh*=1.-.73*damp;
   normal=projectedNormal(wp,stoneUV,normal,texture2D(stoneN,stoneUV).rgb*2.-1.,.94);
 }else if(local>.01&&axis.y<.26&&wp.y>1.42&&diffuseColor.r>.29&&diffuseColor.g>.14){
   vec3 lime=texture2D(limeC,limeUV).rgb;
   float rough=texture2D(limeR,limeUV).g;
   float pale=1.-smoothstep(6.,12.,abs(wp.x+104.));
   float wash=dot(lime,vec3(.26,.6,.14));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.868+.475*wash),local);
   if(pale>.5&&abs(wp.z+31.5)<.06&&wp.y<5.64){
     vec2 q=vec2(wp.x+104.,wp.y-1.97)/vec2(.826,.388);
     float aa=max(fwidth(q.y),.015);q.x+=.5*mod(floor(q.y),2.);
     vec2 rim=min(fract(q),1.-fract(q));
     float joint=smoothstep(.006,.016+aa,min(rim.x*1.9,rim.y));
     diffuseColor.rgb=mix(vec3(.29,.204,.17),vec3(.77,.567,.389)*(.69+.51*wash+.18*tileHash(floor(q))),joint);
   }
   normal=projectedNormal(wp,limeUV,normal,texture2D(limeN,limeUV).rgb*2.-1.,local*(.12+.09*rough));
 }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
 if(paving){
   float side=abs(wp.x+104.025);
   vec3 nw=inverseTransformDirection(normal,viewMatrix);
   vec3 toEye=normalize(cameraPosition-wp);
   vec3 direct=normalize(vec3(-.31,.81,.45));
   vec3 lamp=normalize(vec3(-101.35,3.58,-14.07)-wp);
   float falloff=max(.0,1.-distance(wp.xz,vec2(-101.35,-14.07))*.285);
   float fres=pow(1.-max(dot(toEye,nw),.0),4.);
   float highlight=pow(max(dot(nw,normalize(toEye+direct)),.0),mix(92.,14.,rgh));
   float lantern=pow(max(dot(nw,normalize(toEye+lamp)),.0),38.);
   float shelter=smoothstep(1.1,3.49,side);
   float cool=smoothstep(.1,.9,shelter);
   outgoingLight*=mix(vec3(.81,.84,.87),vec3(.39,.43,.54),cool);
   outgoingLight+=vec3(.59,.75,.97)*(.072+fres)*.155*(1.-rgh);
   outgoingLight+=vec3(1.,.84,.64)*highlight*.43*(1.-rgh)*(1.-shelter);
   // Dapple follows the same gust as the signs. Slow variation keeps the highlights stable.
   vec2 branch=wp.xz+vec2(.08*sin(.93*tide+wp.z),.054*cos(.77*tide+wp.x));
   float leaves=fb(branch*2.31);
   float canopy=1.-smoothstep(1.,3.8,distance(wp.xz,vec2(-104.66,-14.71)));
   outgoingLight*=1.-.36*canopy*smoothstep(.44,.62,leaves);
   outgoingLight+=vec3(1.,.43,.14)*falloff*falloff*(.064+lantern*.48);
 }
 #include <opaque_fragment>`,
      );
}
export function facade(m, key) {
  if (!m.isMeshStandardMaterial || m.transparent) return;
  const block = key === 35 && m.name === '01_-_Default';
  const satin = key === 35 && m.name === '03_-_Default';
  const stucco = ['Estructura', 'Wall_1', 'walls', 'Wall_House_2'].includes(m.name);
  if (m.map) m.map.anisotropy = 8;
  if (satin) {
    m.roughness = 0.33;
    m.emissive.setRGB(0.018, 0.021, 0.03);
  }
  if (!block && !stucco && !satin) return;
  m.customProgramCacheKey = () => 'limone-30-' + m.name;
  m.onBeforeCompile = (sh) => {
    use(sh, 'lime');
    sh.vertexShader =
      'varying vec3 wallPos;\n' +
      sh.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nwallPos=(modelMatrix*vec4(transformed,1.)).xyz;',
      );
    sh.fragmentShader =
      'uniform sampler2D limeC,limeN,limeR;varying vec3 wallPos;\n' +
      common +
      sh.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
    vec3 axis=abs(inverseTransformDirection(normal,viewMatrix));
    vec2 coords=axis.y>.86?wallPos.xz:(axis.x>axis.z?wallPos.zy:wallPos.xy);
    vec2 limeUV=coords*.22;
    float w=1.-smoothstep(19.,39.,distance(cameraPosition,wallPos));
    vec3 plaster=texture2D(limeC,limeUV).rgb;
    float grain=dot(plaster,vec3(.26,.56,.18));
    vec3 detail=texture2D(limeN,limeUV).rgb*2.-1.;
    float matR=texture2D(limeR,limeUV).g;
    if(${block}&&axis.y<.52){
      vec2 tile=(coords-vec2(0.,1.98))/vec2(.786,.341);
      vec2 aa=max(fwidth(tile),vec2(.003));
      tile.x+=mod(floor(tile.y),2.)*.5;
      vec2 f=fract(tile);
      vec2 seam=min(f,1.-f);
      float joint=min(smoothstep(.002,.013+aa.x,seam.x),smoothstep(.001,.027+aa.y,seam.y));
      float row=fract(52.982*fract(dot(floor(tile),vec2(.06711,.00584))));
      vec3 limestone=mix(vec3(.45,.278,.145),vec3(.73,.55,.362),.23+row*.43);
      float lip=smoothstep(.92,.99,f.y)-smoothstep(.92,.99,1.-f.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.224,.15,.097),limestone*(.82+.55*grain+.113*lip),joint),w*.96);
      normal=projectedNormal(wallPos,limeUV,normal,detail,w*.31);
      roughnessFactor=.91;
    }else if(${stucco}){
      float k=dot(diffuseColor.rgb,vec3(.25,.62,.13));
      float stuccoMask=smoothstep(.12,.35,k);
      float foot=smoothstep(1.99,2.92,wallPos.y+grain*.29);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.18,1.068,.97)*(.83+.59*grain),w*stuccoMask);
      diffuseColor.rgb*=mix(vec3(.54,.61,.63),vec3(1.),foot);
      normal=projectedNormal(wallPos,limeUV,normal,detail,w*stuccoMask*.28);
      roughnessFactor=.73+.21*matR;
    }else if(${satin}){
      diffuseColor.rgb*=vec3(.72,.73,.72);
      float reflect=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      diffuseColor.rgb+=vec3(.042,.128,.198)*reflect;
    }
   `,
      );
  };
}
