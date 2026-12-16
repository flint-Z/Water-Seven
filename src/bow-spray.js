import * as T from 'three';
// Coordinates are world XZ, like the lagoon displacement shader. The points
// inherit only the water elevation. Boat pose, flipper phase and speed are live.
export function sprayAtBow(sea, uniforms) {
  const n = 8 * 550,
    g = new T.BufferGeometry();
  let seed = 81;
  const coords = Float32Array.from(
    { length: n * 3 },
    () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  );
  g.setAttribute('position', new T.BufferAttribute(coords, 3));
  const { fleet, travel, time } = uniforms;
  const m = new T.ShaderMaterial({
    uniforms: { fleet, travel, time },
    transparent: true,
    depthWrite: false,
    vertexShader: `
   uniform vec4 fleet[8],travel[8];uniform float time;
   varying float alpha;
   void main(){
    int i=gl_VertexID/550;
    vec4 boat=fleet[i],motion=travel[i];
    float s=motion.x;
    vec3 r=position;
    float side=r.x>.5?1.:-1.;
    float power=smoothstep(.28,3.8,motion.y);
    float age=fract(r.y+time*(1.53+.65*r.x)/sqrt(max(.25,s)));
    float pulse=.62-.32*motion.z-.18*motion.w;
    float height=4.*age*(1.-age)*(.21+.82*r.z*r.z)*power*(.5+.87*pulse);
    float stern=fract(r.x*4.1);
    float z=1.91-stern*1.23-age*(.66+.37*min(motion.y,6.));
    float x=.33+.52*stern+age*(.88+.68*r.z);
    if(s>3.){x=.31+.42*stern+age*.43;z=1.7-.87*stern-age*.66;height*=.41;}
    vec2 p=boat.xy+(boat.zw*z+vec2(boat.w,-boat.z)*side*x)*s;
    vec3 world=vec3(p.x,modelMatrix[3].y+s*(height+.104),p.y);
    vec4 eye=viewMatrix*vec4(world,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp((17.+69.*pow(fract(r.x*29.),3.))*s/max(.3,-eye.z),1.,18.);
    alpha=power*(1.-smoothstep(.49,.99,age))*(.36+.42*pulse);
    if(alpha<.002||eye.z>-.28)gl_Position=vec4(2.,2.,2.,1.);
   }`,
    fragmentShader: `varying float alpha;
   void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;
    gl_FragColor=vec4(.81,.97,1.,alpha*(1.-smoothstep(.16,1.,d)));
    #include <colorspace_fragment>
   }`,
  });
  const drops = new T.Points(g, m);
  drops.name = 'Bow spray';
  drops.frustumCulled = false;
  drops.renderOrder = 1;
  sea.add(drops);
}
