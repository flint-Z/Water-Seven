import { Vector3, BufferAttribute } from 'three';

// Only the uploaded LuffyD atlas. Keep the original UVs and rig. The exporter
// split normals at almost every triangle. Average corners in rest space before
// Three transforms the normals with the animated skeleton and normal matrix.
export function skinFinish(mesh, heroView) {
  const geo = mesh.geometry,
    mat = mesh.material;
  const { position: P, normal: N, uv } = geo.attributes,
    index = geo.index;
  const skin = new Float32Array(P.count * 4);
  const point = (i) => new Vector3().fromBufferAttribute(P, i);
  const vertices = new Map(),
    map = [],
    frac = (x) => x - Math.floor(x);
  // Skin islands in the source 1024 x 1024 atlas, which wraps on both axes.
  for (let f = 0; f < index.count; f += 3) {
    const ids = [index.getX(f), index.getX(f + 1), index.getX(f + 2)];
    const u = frac(ids.reduce((sum, i) => sum + uv.getX(i), 0) / 3);
    const v = frac(ids.reduce((sum, i) => sum + uv.getY(i), 0) / 3);
    if (
      !(
        (u >= 0.5 && u < 0.625 && v > 0.124 && v <= 0.25) ||
        (u >= 0.5 && v >= 0.5) ||
        (u >= 0.25 && u < 0.5 && v >= 0.75)
      )
    )
      continue;
    const p = ids.map(point);
    for (let j = 0; j < 3; j++) {
      const i = ids[j],
        a = p[j],
        key = [a.x, a.y, a.z].map((t) => Math.round(t * 1000)).join('/');
      if (!vertices.has(key)) vertices.set(key, { n: new Vector3(), lap: new Vector3(), count: 0 });
      const group = (map[i] = vertices.get(key));
      const e1 = p[(j + 1) % 3].clone().sub(a).normalize(),
        e2 = p[(j + 2) % 3].clone().sub(a).normalize();
      const wt = e1.angleTo(e2);
      group.n.addScaledVector(new Vector3().fromBufferAttribute(N, i), wt);
      group.lap.add(e1).add(e2);
      group.count += 2;
    }
  }
  for (const g of vertices.values()) {
    g.n.normalize();
    g.cavity = Math.max(0, Math.min(1, (g.lap.dot(g.n) / g.count - 0.012) * 3.6));
  }
  const normal = new Vector3(),
    band = (d, r) => Math.exp((-d * d) / (r * r));
  for (let i = 0; i < P.count; i++) {
    const group = map[i];
    if (!group) continue;
    const p = point(i),
      x = Math.abs(p.x),
      hand = x > 63 && p.y > 130 && p.y < 153;
    normal.fromBufferAttribute(N, i);
    if (normal.dot(group.n) > 0.02) {
      normal.lerp(group.n, hand || x > 40 ? 0.995 : 0.94).normalize();
      N.setXYZ(i, normal.x, normal.y, normal.z);
    }
    // Bone-space lengths in the source mesh are in centimetres. Colour remains
    // bound to the skin, including when the player rolls a wrist.
    const warmth = hand
      ? Math.min(1, band(x - 76.8, 2.6) + 0.52 * band(x - 82, 1.7) + 0.3 * band(x - 66, 2.8))
      : 0;
    const hollow = hand
      ? Math.max(group.cavity, 0.56 * band(x - 66, 1.44) + 0.27 * band(x - 80, 1.6))
      : group.cavity;
    skin.set([1, warmth, hollow, hand ? 1 : 0], 4 * i);
  }
  N.needsUpdate = true;
  geo.setAttribute('dermis', new BufferAttribute(skin, 4));
  mat.customProgramCacheKey = () => 'luffy-skin-30-c';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.heroView = heroView;
    shader.vertexShader =
      'attribute float limbs; attribute vec4 dermis; varying float coverage; varying vec4 tissue; varying vec3 restCm;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n coverage=limbs; tissue=dermis; restCm=position;',
      );
    shader.fragmentShader =
      'uniform float heroView; varying float coverage; varying vec4 tissue; varying vec3 restCm;\n' +
      skinGrain +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
       if(heroView>2.5){if(restCm.y>145.&&coverage<.51)discard;}else if(heroView>.5&&coverage<.51)discard;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
       // Linear RGB in the scene target. Preserve the atlas linework, ambient
       // light and shadow map. Give flesh a softer terminator than the jacket.
       float px=length(fwidth(restCm));
       if(tissue.x>.001){
         float area=smoothstep(.12,.94,tissue.x);
         vec3 albedo=diffuseColor.rgb;
         vec3 lum=vec3(.30,.57,.13);
         float level=dot(totalDiffuse,lum)/max(.06,dot(albedo,lum));
         float sun=smoothstep(.27,1.29,level);
         float back=1.-clamp(dot(normal,geometryViewDir),0.,1.);
         float blush=clamp(tissue.y+.16*tissue.w,0.,1.);
         float shade=tissue.z;
         vec3 base=albedo*vec3(.863,.652,.523);
         base*=1.-vec3(.042,.173,.161)*blush;
         vec3 wrap=vec3(.115,.057,.045)*(1.-sun*.78);
         vec3 irradiance=totalDiffuse/max(vec3(.075),albedo);
         vec3 flesh=base*(mix(irradiance,vec3(level),.28)*.86+wrap+.061);
         flesh+=vec3(.043,.012,.007)*back*back*(.32+.68*sun);
         flesh+=totalSpecular*.23;
         flesh*=1.-vec3(.19,.29,.29)*shade;
         // Skin texture is in undeformed centimetres and fades below one
         // pixel. No screen-space grain on the sleeve or the environment.
         if(coverage>.35 && px<.82){
           vec3 p=vec3(abs(restCm.x),restCm.yz);
           float detail=(1.-smoothstep(.27,.82,px))*smoothstep(.35,.92,coverage);
           float grain=(skinField(p*6.7)-.5)*(1.-smoothstep(.035,.23,px));
           float warm=skinField(p*.61)-.5;
           float dorsal=smoothstep(141.7,144.7,p.y)*tissue.w;
           float z=p.z+.95;
           float track=z/(2.1+.48*smoothstep(68.,77.,p.x));
           float spot=cos(track*6.2831853);
           float tendon=pow(max(0.,cos((track-.09)*6.2831853)),3.)*bell((p.x-73.)*.26);
           float joint=bell((p.x-76.2+.047*z*z)*.75);
           float crease=joint*pow(max(-spot,0.),2.);
           float cap=joint*max(spot,0.);
           flesh*=1.+detail*(vec3(.024,.064,.073)*warm+.054*grain);
           flesh*=1.-detail*dorsal*(vec3(.056,.24,.21)*cap+.23*crease);
           flesh+=detail*dorsal*(.42+sun*.58)*vec3(.076,.048,.033)*(tendon+cap*.72);
           flesh*=1.-detail*vec3(.054,.127,.12)*bell((p.x-65.82-.09*z)*2.4);
         }
         vec3 peak=max(flesh-.63,vec3(0.));
         flesh=min(flesh,vec3(.63))+peak/(1.+peak*2.65);
         outgoingLight=mix(outgoingLight,flesh,area);
       }
       #include <opaque_fragment>`,
        );
  };
}

const skinGrain = `
float bell(float x){return exp(-x*x);}
float skinHash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.zyx+31.32);
  return fract((p.x+p.y)*p.z);
}
float skinField(vec3 p){
  vec3 cell=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec3 x=vec3(1.,0.,0.),y=x.yxz,z=x.yzx;
  return mix(mix(mix(skinHash(cell),skinHash(cell+x),f.x),mix(skinHash(cell+y),skinHash(cell+x+y),f.x),f.y),
             mix(mix(skinHash(cell+z),skinHash(cell+z+x),f.x),mix(skinHash(cell+y+z),skinHash(cell+x+y+z),f.x),f.y),f.z);
}
`;
