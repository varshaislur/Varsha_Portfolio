import * as THREE from "three";
import { HEX, SET, shared } from "./set";

/** A plain box that the ball can see. Everything near it is described this way. */
export interface Mirrored {
  /** Follows this object, so the reflection moves with it. */
  at: THREE.Object3D;
  /** Centre and half size, in that object's own space. */
  centre: THREE.Vector3;
  half: THREE.Vector3;
  turn?: THREE.Quaternion;
  colour: THREE.Color;
  glow?: THREE.IUniform<number>;
}

const N = 12;
/** How big the steel ball is. */
export const BALL = 0.5;

/**
 * A steel ball that traces its own reflections. Rendering the scene six more times for them took more than half of the
 * frame; a dozen boxes and a floor, traced only where the ball is, cost next to nothing and stay sharp.
 */
export function steelBall(radius = BALL) {
  const list = <T,>(make: () => T) => Array.from({ length: N }, make);
  const u = {
    uC: { value: list(() => new THREE.Vector3()) },
    uH: { value: list(() => new THREE.Vector3()) },
    uQ: { value: list(() => new THREE.Vector4(0, 0, 0, 1)) },
    uCol: { value: list(() => new THREE.Vector4()) },
    uCount: { value: 0 },
    /** Floor height under the ball, and the x where the table ends. */
    uFloor: { value: new THREE.Vector2(0, 1e6) },
    uRed: { value: new THREE.Color(HEX.red) },
    uSun: { value: new THREE.Vector3(-0.44, 0.8, 0.42) },
  };
  const { uWave, uDayA, uDayB, uNightA, uNightB, uRing } = shared;
  const material = new THREE.ShaderMaterial({
    uniforms: { ...u, uWave, uDayA, uDayB, uNightA, uNightB, uRing },
    vertexShader: "varying vec3 vN,vP,vL;void main(){vL=position;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: `${SET}
uniform vec3 uC[${N}],uH[${N}],uRed,uSun;uniform vec4 uQ[${N}],uCol[${N}];uniform int uCount;uniform vec2 uFloor;varying vec3 vN,vP,vL;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 seen(vec3 ro,vec3 rd,float n){
  // sky and lamps
  vec3 day=mix(vec3(.80,.83,.89),vec3(.42,.47,.60),smoothstep(0.,.9,rd.y)),night=mix(vec3(.024,.036,.12),vec3(.01,.014,.06),smoothstep(0.,.9,rd.y));
  vec3 c=mix(day,night,n);float best=1e5;
  if(rd.y>0.){vec2 q=rd.xz/rd.y;float b=smoothstep(.95,.8,abs(q.x+.35))*smoothstep(.75,.62,abs(q.y-.3));c+=b*mix(3.2,1.1,n);}
  c+=smoothstep(.2,.13,abs(atan(rd.z,-rd.x)-.35))*smoothstep(0.,.1,rd.y)*smoothstep(.62,.5,rd.y)*mix(2.4,1.5,n);
  if(rd.y<-.001){float t=(uFloor.x-ro.y)/rd.y;vec3 p=ro+rd*t;if(p.x>uFloor.y)t=-ro.y/rd.y;p=ro+rd*t;best=t;c=setCol(p.xz,1.)*mix(1.,.9,smoothstep(20.,120.,t));float r=length(p.xz-ro.xz);c*=mix(.35,1.,smoothstep(.1,1.3,r));}
  for(int i=0;i<${N};i++){if(i>=uCount)break;vec4 q=uQ[i]*vec4(-1.,-1.,-1.,1.);vec3 o=qr(q,ro-uC[i]),d=qr(q,rd),m=1./d,a=(-uH[i]-o)*m,b=(uH[i]-o)*m,lo=min(a,b),hi=max(a,b);float tn=max(max(lo.x,lo.y),lo.z),tf=min(min(hi.x,hi.y),hi.z);
    if(tn<tf&&tn>0.&&tn<best){best=tn;vec3 k=-sign(d)*step(lo.yzx,lo.xyz)*step(lo.zxy,lo.xyz);k=qr(uQ[i],k);float l=max(dot(k,uSun),0.);c=uCol[i].rgb*(mix(.42+.75*l,.05+.05*l,n)+uCol[i].w*n);}}
  return c;}
void main(){vec3 n=normalize(vN),v=normalize(vP-cameraPosition);float dk=waveAt(vP.xz);vec3 r=reflect(v,n);float f=pow(1.-max(dot(-v,n),0.),5.);
  vec3 c=seen(vP,r,dk)*mix(vec3(.78,.80,.84),vec3(1.),f);
  float band=smoothstep(.034,.026,abs(vL.y/${(radius * 2).toFixed(3)}));vec3 paint=uRed*mix(.45+.6*max(n.y,0.),.9,dk);c=mix(c,paint+f*.3,band);
  gl_FragColor=vec4(c,1.);}`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 56, 36), material);
  mesh.castShadow = true;
  mesh.frustumCulled = false;

  const centre = new THREE.Vector3(), q = new THREE.Quaternion(), scale = new THREE.Vector3(), pos = new THREE.Vector3();
  return {
    mesh,
    floor: u.uFloor.value,
    /** Picks the nearest boxes to reflect. */
    look(things: Mirrored[]) {
      const near = things
        .filter((t) => t.at.visible && t.at.parent?.visible !== false)
        .map((t) => {
          t.at.updateWorldMatrix(true, false);
          centre.copy(t.centre).applyMatrix4(t.at.matrixWorld);
          const reach = Math.max(t.half.x, t.half.y, t.half.z);
          return { t, d: centre.distanceTo(mesh.position) - reach * 0.7 };
        })
        .sort((a, b) => a.d - b.d)
        .slice(0, N);
      u.uCount.value = near.length;
      near.forEach(({ t }, i) => {
        t.at.matrixWorld.decompose(pos, q, scale);
        u.uC.value[i].copy(t.centre).applyMatrix4(t.at.matrixWorld);
        u.uH.value[i].copy(t.half).multiply(scale);
        if (t.turn) q.multiply(t.turn);
        u.uQ.value[i].set(q.x, q.y, q.z, q.w);
        u.uCol.value[i].set(t.colour.r, t.colour.g, t.colour.b, t.glow?.value ?? 0);
      });
    },
  };
}
