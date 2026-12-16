import { shorelineDetail } from './distance.js';
import { streets } from './finishes.js';
import { immersion, refraction } from './optics.js';
import { finish, contact } from './look.js';
import * as T from 'three';
import { yard } from './yard.js';
import { waterfront } from './district.js';
import { north, market, floorAt, scale as ratio } from './plan.js';
import { lagoon } from './lagoon.js';
import { harbor } from './boats.js';
import { town, V } from './town.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
export const noise = `
 float grainHash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(grainHash(i),grainHash(i+vec2(1,0)),u.x),mix(grainHash(i+vec2(0,1)),grainHash(i+1.),u.x),u.y);}
 float fb(vec2 p){return .54*n(p)+.27*n(2.13*p)+.13*n(4.26*p)+.06*n(8.6*p);}
`;
import { avatar } from './player.js';
export function init(canvas) {
  const player = avatar();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(47.2, 16 / 9, 0.19, 3100);
  scene.background = new T.Color(0x91d9f5);
  scene.fog = new T.FogExp2(0xd3ebff, 0.00323);
  const time = { value: 0 },
    sun = new T.DirectionalLight(0xfff1cb, 3.23);
  sun.position.set(-26, 51, -19);
  sun.target.position.set(2, 0, -43);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -64, right: 64, top: 72, bottom: -72, near: 0.1, far: 178 });
  sun.shadow.normalBias = 0.039;
  sun.shadow.bias = -0.00022;
  sun.shadow.radius = 1.29;
  scene.add(sun, sun.target, new T.HemisphereLight(0xdee6ff, 0x869ace, 1.75));
  const boats = harbor(scene);
  const { mass, mat, look } = town();
  const low = waterfront(mat),
    quarter = new T.Group();
  const shop = yard();
  quarter.add(mass, low.root, shop.root);
  scene.add(quarter);
  scene.userData.wards = low;
  const coastDetail = shorelineDetail(low.root.children.filter((o) => o.name.startsWith('Outer/')));
  const core = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const proxy = mass.children
    .filter((m) => /stone|barrel|post1-32/.test(m.name))
    .map((m) => {
      const n = m.clone();
      n.material = core;
      return n;
    });
  const mini = new T.Group();
  mini.add(...proxy);
  mini.visible = false;
  quarter.add(mini);
  function districts(parent, x, z, t, overview, flight = false, shot = null) {
    if (quarter.parent !== parent) {
      parent.add(quarter);
      quarter.position.z = overview ? north / ratio : 0;
      quarter.scale.setScalar(overview ? 1 / ratio : 1);
      renderer.shadowMap.needsUpdate = true;
    }
    // Only use the panorama version for an entire distant shot.
    coastDetail(camera, overview || flight || camera.position.y > 45);
    mass.visible = !overview && (!shot || flight || [3, 4, 5, 7, 11, 12].includes(shot.id));
    shop.root.visible = true;
    if (shop.root.visible) shop.update(t);
    mini.visible = !mass.visible;
    low.update(x, z, t, overview, flight, shot);
  }
  mat.onBeforeCompile = (s) => {
    s.uniforms.tide = time;
    s.vertexShader =
      'varying vec3 wp;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;',
      );
    s.fragmentShader =
      'uniform float tide; varying vec3 wp;\n' +
      finish +
      noise +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 vec2 v=vec2(wp.x+wp.z,wp.y);
 float blot=fb(v*1.04)+.4*n(v*5.)+.21*n(v*17.);
 diffuseColor.rgb=masonry(diffuseColor.rgb,wp)*(.64+.51*blot);
 float stain=smoothstep(.12,.82,wp.y+.13*blot+.058*sin(v.x*2.5));
 diffuseColor.rgb*=mix(vec3(.21,.46,.48),vec3(.89,.95,.99),stain);
 diffuseColor.rgb*=mix(vec3(.54,.71,.91),vec3(1.),smoothstep(.0,2.66,wp.y));
 float reflected=sin(v.x*4.3+1.15*tide+fb(v*2.-tide*.54)*4.7+wp.y*4.56);
 diffuseColor.rgb+=vec3(.05,.154,.14)*smoothstep(.59,1.,reflected)*(1.-smoothstep(.23,2.13,wp.y));
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `float patches=smoothstep(.21,.88,fb(wp.xy*.42)+.13*n(wp.yz*.53));
 // Direct warm patches on the quays and cool, reflected light under the bridge.
 float arch=(1.-smoothstep(2.46,2.69,abs(wp.z+20.75)))*smoothstep(5.,7.,wp.y);
 float light=smoothstep(-.65,.42,wp.y-5.5+wp.x*.53+patches*.52);
 float west=1.-smoothstep(-13.,-11.93,wp.x+.13*wp.y-.35*patches);
 float sun=max(west*smoothstep(-21.,-18.,wp.z),smoothstep(37.,43.,-wp.z)*.65);
 sun=max(sun,light*smoothstep(6.,11.,wp.x));
 float shade=smoothstep(1.,3.8,wp.y);
 outgoingLight*=vec3(.93,1.045,1.154)+sun*vec3(.532,.425,.224)*(.87+patches*.39);
 outgoingLight+=vec3(.206,.187,.129)*sun*smoothstep(.26,.94,diffuseColor.r)*(.83+patches*.32);
 outgoingLight*=1.-arch*.37*(1.-west);
 float waterline=1.-smoothstep(.04,.38,wp.y+blot*.12);
 float caustic=sin(v.x*4.1+v.y*5.+1.6*sin(v.y*2.-tide*1.36+v.x)+tide*1.43)
            +cos(v.x*2.18-v.y*8.97+.85*tide+1.2*sin(v.x*3.+tide));
 float reflectance=.68+.19*sin(v.x*1.6+tide)+.1*cos(v.x*2.96-v.y*3.+tide*2.);
 outgoingLight+=vec3(.019,.097,.131)*(1.-shade)*(.59*reflectance+.38*(1.-smoothstep(.02,.48,abs(caustic))))*smoothstep(.07,.53,diffuseColor.g);
 outgoingLight*=1.-.39*waterline;
 // Compress highlights on the lime plaster, preserving its mottled surface.
 vec3 bright=max(outgoingLight-vec3(.54),vec3(0.));
 outgoingLight=min(outgoingLight,vec3(.54))+bright/(1.+bright*1.87);
 outgoingLight+=vec3(.007,.005,.016)*smoothstep(0.,.29,diffuseColor.r);
 #include <opaque_fragment>`,
        );
    streets(s);
  };
  const sea = new Reflector(new T.PlaneGeometry(3400, 3400, 322, 322).applyMatrix4(new T.Matrix4()), {
    textureWidth: 864,
    textureHeight: 486,
    multisample: 0,
    clipBias: 0.0001,
  });
  // Nonuniform grid keeps sub-metre vertices near the boat and extends to the horizon.
  const attr = sea.geometry.attributes.position;
  const spread = (v) => {
    let u = Math.abs(v) / 1700;
    return Math.sign(v) * (u * 31 + Math.pow(u, 8) * 1669 + Math.pow(u, 48) * 1940);
  };
  for (let i = 0; i < attr.count; i++) attr.setXY(i, spread(attr.getX(i)), spread(attr.getY(i)));
  sea.position.z = -43;
  sea.rotation.x = -Math.PI / 2;
  scene.add(sea);
  const tracks = lagoon(sea, time, boats, noise);
  const farCoast = low.root.children.filter((o) => o.name.startsWith('Outer/'));
  const omitted = [];
  const skip = (o) => {
    if (o.visible) {
      omitted.push(o);
      o.visible = false;
    }
  };
  const reflect = sea.onBeforeRender;
  sea.onBeforeRender = function (rr, sc, eye, ...rest) {
    // The underside shader refracts the sky directly. There is no reflected scene below it.
    if (eye.position.y < -0.12) return;
    const pos = eye.position;
    if (sc !== scene || pos.y > 5.5 || Math.abs(pos.x) > 66 || pos.z < -124 || pos.z > 8)
      return reflect.call(this, rr, sc, eye, ...rest);
    for (const o of farCoast) skip(o);
    for (const o of scene.userData.distantTrim || []) skip(o);
    const towers = scene.userData.markets?.[1];
    if (towers)
      for (const house of towers.children)
        if (house.position.distanceToSquared(pos) > 76 * 76) skip(house);
    try {
      reflect.call(this, rr, sc, eye, ...rest);
    } finally {
      for (const o of omitted) o.visible = true;
      omitted.length = 0;
    }
  };
  sea.material.uniforms.atlasFrame.value = [ratio, north];
  const rt = new T.WebGLRenderTarget(1, 1, {
    samples: 4,
    depthTexture: new T.DepthTexture(1, 1),
    type: T.HalfFloatType,
  });
  const final = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pixel = { value: new T.Vector2() },
    range = { value: new T.Vector2(0.19, 278) };
  const dissolve = { value: 0 },
    grade = { value: 0 },
    winter = { value: 0 };
  const depthBelow = { value: 0 },
    viewToWorld = { value: new T.Matrix4() },
    eyeWorld = { value: new T.Vector3() };
  const refract = refraction(renderer);
  const airScene = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType });
  const marketLook = { value: 0 };
  const waterline = { value: 2 };
  const post = new T.ShaderMaterial({
    uniforms: {
      marketLook,
      aboveSurface: { value: airScene.texture },
      waterline,
      sunMap: { value: refract.tex },
      depthBelow,
      viewToWorld,
      eyeWorld,
      diveTime: time,
      dissolve,
      grade,
      winter,
      paint: { value: rt.texture },
      depth: { value: rt.depthTexture },
      pixel,
      range,
    },
    vertexShader: `varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:
      noise +
      immersion +
      `
 uniform float marketLook;uniform sampler2D aboveSurface;uniform float waterline;uniform float dissolve,grade,winter;varying vec2 U;uniform vec2 range,pixel;uniform sampler2D paint,depth;
 float Z(vec2 p){return range.x/(1.-texture2D(depth,p).r*(1.-range.x/range.y));}
 ${contact}
 void main(){
 vec2 uv=U;
 vec3 col=texture2D(paint,uv).rgb;
 float pen=1.;vec2 dx=vec2(pixel.x,0.)*pen,dy=vec2(0.,pixel.y)*pen;
 float z=Z(uv);
 // Screen-space inverse depth is affine on planes, including grazing sea and paving.
 vec2 xz=vec2(Z(uv+dx),Z(uv-dx)), yz=vec2(Z(uv+dy),Z(uv-dy));
 vec2 ax=z/xz-1.,ay=z/yz-1.;
 float edges=max(abs(ax.x+ax.y),abs(ay.x+ay.y));
 float ink=smoothstep(.014,.068,edges)*(1.-smoothstep(16.,78.,z));
 col=mix(col,vec3(.012,.008,.035),ink*.23*(1.-.93*smoothstep(.24,.52,min(col.r,col.b))));
 float r=floor(clamp(48./max(z,1.),2.,6.)+.5);
 float scale=.34+.021*z;
 float ao=cavity(uv,r*dx,z,scale)+cavity(uv,r*dy,z,scale)
          +cavity(uv,ceil(.5*r)*(dx+dy),z,scale)+cavity(uv,ceil(.5*r)*(dy-dx),z,scale);
 col*=1.-vec3(.072,.062,.048)*min(ao,2.5)*(1.-smoothstep(11.,34.,z));
 col=pow(max(vec3(0.),col),vec3(1.075,1.066,1.048))*vec3(1.071,1.046,1.029);
 col*=1.-.159*smoothstep(.21,.74,length(U-.5));
 if(depthBelow>.05)col=immerse(col,uv,z);
 if(waterline<1.){
   // Ray bundle across the meniscus. Sample independently rendered wet and dry views.
   float x=uv.x;
   float k=.041*sin(9.1*x+diveTime*6.1)+.026*cos(19.*x-diveTime*8.1)+.014*sin(47.*x+diveTime*2.1);
   float sdf=uv.y-.5+waterline*.92-k;
   float meniscus=exp(-abs(sdf)*39.);
   vec2 offset=vec2(k*.13,.041+.12*k)*meniscus;
   vec3 above=texture2D(aboveSurface,clamp(uv-offset,.001,.999)).rgb;
   above=pow(max(above,vec3(0.)),vec3(1.075,1.066,1.048))*vec3(1.071,1.046,1.029);
   above*=1.-.159*smoothstep(.21,.74,length(U-.5));
   col=mix(col,above,smoothstep(-.022,.021,sdf));
   col=mix(col,vec3(.018,.15,.21),meniscus*.77);
   col+=vec3(.13,.25,.24)*exp(-abs(sdf-.011)*240.);
 }
 if(marketLook>0.){
   vec3 mc=eyeWorld+(viewToWorld*vec4(uv*2.-1.,1.,1.)).xyz*z;
   float loom=smoothstep(.26,1.,marketLook);
   if(z<25.){
    float occl=cavity(uv,vec2(11.*pixel.x,4.*pixel.y),z,.7)+cavity(uv,vec2(-5.*pixel.x,13.*pixel.y),z,.7);
    col*=1.-min(.21,.086*occl);
    // Broad shadows from moving leaves, anchored to the receiving surfaces.
    vec2 tree=mc.xz+vec2(.54,-.48)*mc.y;
    float canopy=fb(tree*.79+vec2(.06,-.038)*diveTime)+.24*n(tree*2.8+.117*diveTime);
    float patches=smoothstep(.63,.84,canopy)*smoothstep(.14,.53,dot(col,vec3(.23,.64,.13)));
    col*=1.-vec3(.34,.245,.135)*patches;
   }
   // Keep daylight and shadows separate. Gentle halation only around very bright edges.
   float lum=dot(col,vec3(.2126,.7152,.0722));
   float sky=smoothstep(14.,42.,z);
   vec3 spill=vec3(0.);
   for(int j=0;j<8;j++){
    float angle=float(j)*2.4;
    vec2 q=uv+vec2(cos(angle),sin(angle))*pixel*(3.+1.8*float(j));
    vec3 b=texture2D(paint,q).rgb;
    spill+=max(b-vec3(.728),vec3(.0));
   }
   col+=min(spill*.014,vec3(.041))*vec3(1.,.89,.77);
   // Reduce high-frequency photographic grain inside a surface only. Preserve painted edges.
   vec3 raw=col;
   vec3 centre=texture2D(paint,uv).rgb;
   vec3 delta=vec3(0.);
   for(int i=0;i<6;i++){
     vec2 tap=vec2(cos(float(i)*2.4),sin(float(i)*2.4))*pixel*(1.2+.32*float(i));
     vec3 diff=texture2D(paint,uv+tap).rgb-centre;
     delta+=diff*(1.-smoothstep(.035,.174,length(diff)));
   }
   col+=delta*.061;
   lum=dot(col,vec3(.2126,.7152,.0722));
   col=mix(vec3(lum),col,1.16);
   col=max(vec3(0.),col);
   float shade=1.-smoothstep(.047,.36,lum);
   col=pow(col,vec3(.991))*1.135;
   col+=vec3(.002,.007,.013)*shade;
   col+=vec3(.073,.049,.022)*smoothstep(.30,.7,lum);
   col=mix(col,vec3(.59,.77,.96),.088*smoothstep(14.,41.,z));
   col*=mix(vec3(.879,.96,1.105),vec3(1.083,1.008,.91),smoothstep(.025,.58,lum));
   col+=vec3(.001,.003,.004)+sky*.018*vec3(1.,.88,.7);
   col=col/(1.+max(vec3(0.),col-.5)*.32);
   col=mix(raw,col,loom);
 }
 if(grade>0.){
  float y=dot(col,vec3(.2126,.7152,.0722));
  vec3 dusk=mix(col,vec3(y),.42)*vec3(.21,.31,.49)+vec3(.012,.021,.048);
  float warmth=smoothstep(.18,.62,col.r-col.b);
  col=mix(col,mix(dusk,col,warmth),grade);
  if(winter>.5){
    vec3 bloom=vec3(0.);
    for(int j=0;j<16;j++){
      float a=float(j)*2.4;
      vec2 d=vec2(cos(a),sin(a))*sqrt(float(j)+.6)*.0104;
      vec3 v=texture2D(paint,uv+d*vec2(.56,1.)).rgb;
      bloom+=max(v.r-v.b*1.5-.33,0.)*vec3(.041,.012,.002);
    }
    float light=smoothstep(.07,.64,col.r-col.b);
    col=mix(col*vec3(.95,.92,1.03),col,light)+bloom*.30;
    col*=1.-.21*smoothstep(.2,.78,distance(uv,vec2(.5)));
  }
 }
 gl_FragColor=vec4(mix(col,vec3(.51,.66,.79),dissolve),1.);
 #include <colorspace_fragment>
 }`,
  });
  final.add(new T.Mesh(new T.PlaneGeometry(2, 2), post));
  function size(w, h) {
    renderer.setSize(w, h, false);
    rt.setSize(w, h);
    pixel.value.set(1 / w, 1 / h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  let shadowFlight = false;
  function paint(game, shot = null) {
    const flight = shot?.flight,
      t = shot ? shot.clock : game.time;
    const dive = !shot && game.diver;
    const p = shot ? camera.position : dive || game.foot || game.player;
    const center = shot?.ship?.position || p;
    sea.position.set(center.x, 0, center.z);
    districts(scene, p.x, p.z, t, false, flight, shot);
    scene.userData.updateTiers?.(camera, flight || camera.position.y > 45);
    // Lock static shadow coverage throughout a continuous take.
    const quay = shot && [3, 4, 5, 17].includes(shot.id),
      yardShot = shot && [8, 9, 10].includes(shot.id);
    const X = shot ? 0 : game.foot && game.foot.x < -80 ? -104 : 4;
    const Z = shot ? -43 : X === -104 ? -21 : -56;
    const closeStreet = !!(!shot && game.foot && X === -104 && Math.abs(game.foot.z + 20) < 26);
    marketLook.value = closeStreet
      ? Math.min(1, Math.max(0, (26 - Math.abs(game.foot.z + 20)) * 0.25))
      : 0;
    if (closeStreet !== sun.userData.street) {
      sun.userData.street = closeStreet;
      if (!flight) {
        const lens = sun.shadow.camera,
          r = closeStreet ? 22 : 64;
        Object.assign(lens, { left: -r, right: r, top: r + 8, bottom: -r - 8 });
        lens.updateProjectionMatrix();
        sun.shadow.normalBias = closeStreet ? 0.016 : 0.039;
        renderer.shadowMap.needsUpdate = true;
      }
    }
    if (flight !== shadowFlight) {
      shadowFlight = flight;
      const lens = sun.shadow.camera;
      Object.assign(
        lens,
        flight
          ? { left: -239, right: 239, top: 252, bottom: -252, far: 760 }
          : { left: -64, right: 64, top: 72, bottom: -72, far: 178 },
      );
      lens.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate = true;
      if (flight) {
        sun.position.set(-208, 374, 12);
        sun.target.position.set(-40, 68, -132);
      }
    }
    if (!flight && (X !== sun.target.position.x || Z !== sun.target.position.z)) {
      sun.position.set(X - 28, 51, Z + 24);
      sun.target.position.set(X, 0, Z);
      renderer.shadowMap.needsUpdate = true;
    }
    time.value = t;
    look(t);
    if (!shot) boats.update(t, tracks, game.fleet, game.traffic);
    boats.data[0].person.visible = false;
    for (const strap of boats.data[0].vessel.children.slice(-2)) strap.visible = !game.foot;
    shop.open(shot ? shot.door : 1);

    if (shot) {
      for (const v of boats.data) v.vessel.visible = false;
      for (const v of boats.extra.values()) v.vessel.visible = false;
      for (const v of boats.vectors) v.set(1e4, 1e4, 0, 1);
      if (shot.ship || shot.skiff) shot.wake(boats, tracks);
    }
    if (!shot) {
      const f = game.foot;
      if (f) {
        const o = f.o,
          row = o && market(o);
        player.state.clear = o
          ? (x, z) => {
              if (floorAt(x, z) > f.y + 0.9) return false;
              if (x < o.l + 3.1 || x > o.r - 3.1 || z < o.n + 3.1 || z > o.s - 3.1) return true;
              return (
                !!row &&
                Math.abs(x - o.x - row.offset) < (Math.abs(z - o.z) > o.d / 2 - 11.85 ? 1.42 : 3.6)
              );
            }
          : null;
        player.walk(scene, camera, t, f.v, 1, false, null, 0, 0, f.y);
      } else {
        const mount = boats.data[0].vessel;
        if (dive || scene.userData.firstRide) {
          player.hide();
        } else {
          mount.updateMatrixWorld(true);
          const hips = new T.Vector3(0, 1.005, 0.022).applyMatrix4(mount.matrixWorld);
          player.move(scene, hips, mount.rotation.y, mount.scale.x, 0, 0, 0, true, 0.032, 0);
          player.actor.quaternion.copy(mount.quaternion);
          player.gesture('ride');
        }
      }
    }
    quarter.traverse((o) => {
      if (o.name.startsWith('People/')) o.visible = false;
    });
    sea.userData.seal(shot?.ship, shot?.ship === shot?.fleet?.()[1]);
    scene.userData.realTime?.(shot, t);

    if (dive) {
      if (!dive.plunged && dive.y < 0.35) {
        sea.material.uniforms.plunge.value.set(dive.x, dive.z, t, 1);
        dive.plunged = 1;
      }
      if (dive.y > 0 && dive.plunged && dive.entry >= 1) {
        sea.material.uniforms.plunge.value.set(dive.x, dive.z, t, 1);
        dive.plunged = 0;
      }
      camera.position.set(dive.x, dive.y, dive.z);
      camera.rotation.set(dive.pitch - 0.36 * (1 - dive.entry) * (1 - dive.entry), -dive.h, 0, 'YXZ');
      camera.fov = dive.fov ?? (camera.aspect < 1.35 ? 79 : 59);
      camera.updateProjectionMatrix();
      if (dive.depart && dive.entry < 0.53) {
        const src = dive.depart,
          u = dive.entry / 0.53,
          s = u * u * (3 - 2 * u);
        camera.position.x += (src.x - dive.x) * (1 - s);
        camera.position.z += (src.z - dive.z) * (1 - s);
        const angle = src.h - dive.h;
        camera.rotation.y -= Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - s);
        camera.rotation.x += (src.pitch + 0.432) * (1 - s);
        camera.fov += (src.fov - camera.fov) * (1 - s);
        camera.updateProjectionMatrix();
      }
      boats.data[0].vessel.children.slice(-2).forEach((m) => (m.visible = dive.call?.mount > 1.58));
    }
    const cross = dive && Math.abs(dive.y) < 0.69;
    waterline.value = cross ? dive.y : 2;
    if (cross) {
      airScene.setSize(rt.width, rt.height);
      camera.position.y = 0.69;
      scene.userData.reef.update(camera, t, false);
      sea.userData.breakers?.(t, false);
      renderer.setRenderTarget(airScene);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      camera.position.y = -0.69;
    }
    depthBelow.value = cross ? 0.69 : dive && dive.y < 0 ? -dive.y : 0;
    scene.userData.reef?.update(camera, t, depthBelow.value > 0);
    if (!cross) sea.userData.breakers?.(t, depthBelow.value > 0);
    if (depthBelow.value > 0) refract.draw(t);
    composite(scene, camera);
    if (cross) camera.position.y = dive.y;
  }
  function composite(subject, lens) {
    range.value.set(lens.near, lens.far);
    renderer.setRenderTarget(rt);
    renderer.render(subject, lens);
    if (depthBelow.value > 0 || marketLook.value > 0) {
      eyeWorld.value.copy(lens.position);
      viewToWorld.value
        .copy(lens.matrixWorld)
        .setPosition(0, 0, 0)
        .multiply(lens.projectionMatrixInverse);
    }
    renderer.setRenderTarget(null);
    renderer.render(final, ortho);
  }
  return {
    player,
    dissolve,
    winter,
    grade,
    masonry: mat,
    shop,
    scene,
    camera,
    renderer,
    size,
    paint,
    composite,
    boats,
    sea,
    districts,
  };
}
