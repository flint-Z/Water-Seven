// World-locked surfaces across instanced, independently streamed blocks.
export const finish = `
float tileHash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
vec3 masonry(vec3 c,vec3 p){
 vec3 N=normalize(cross(dFdx(p),dFdy(p)));
 float up=abs(N.y);
 vec2 face=abs(N.x)>abs(N.z)?p.zy:p.xy;
 bool roof=c.r>1.56*c.g && c.r>.17 && up>.22;
 bool path=up>.94 && c.r>.16 && c.b<1.21*c.r && !roof;
 vec2 uv=path?p.xz/vec2(.85,.49):face/vec2(1.08,.51);
 if(roof)uv=(up>.94?p.xz:face)/vec2(.31,.19);
 vec2 fw=fwidth(uv);
 float detail=1.-smoothstep(.035,.38,max(fw.x,fw.y));
 float amount=path?.84:roof?.96:.138+.29*(1.-smoothstep(2.,5.5,p.y));
 uv.x+=.5*mod(floor(uv.y),2.);
 float shade=tileHash(floor(uv));
 vec2 uv0=fract(uv);
 float d=min(min(uv0.x,1.-uv0.x),min(uv0.y,1.-uv0.y));
 float aa=clamp(max(fw.x,fw.y),.004,.17);
 float seam=1.-smoothstep(.011-aa,.027+aa,d);
 float rim=(1.-smoothstep(.04,.09,d))*(1.-seam);
 float lip=uv0.x+uv0.y<1.?-.14:.19;
 float variation=(shade-.5)*.19-.37*seam+rim*lip;
 if(roof)variation+=.103*cos(6.283*uv0.x)-.16*smoothstep(.7,1.,uv0.y);
 c*=1.+detail*amount*variation;
 if(path)c*=mix(vec3(.84,.89,.99),vec3(1.06,1.01,.94),shade*.43*detail+.32);
 return c;
}
`;
export const contact = `
float nearShade(float dz,float scale){
 return smoothstep(.005,.09,dz/scale)*(1.-smoothstep(.16,1.,dz/scale));
}
float cavity(vec2 uv,vec2 d,float z,float scale){
 float a=z-Z(uv+d),b=z-Z(uv-d);
 return (nearShade(a,scale)+nearShade(b,scale))*smoothstep(.02,.23,abs(a+b)/scale);
}
`;
