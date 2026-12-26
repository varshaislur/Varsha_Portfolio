import * as THREE from "three";
import { HEX, type Colour } from "../colours";

export { HEX, type Colour };
export const colour = (c: Colour | string) => new THREE.Color(c in HEX ? HEX[c as Colour] : c);

const LAMPS = 10;
const v4 = () => new THREE.Vector4();

/**
 * Values every material shares. Light and dark are both in the shaders all the time, and `uWave` says where the edge
 * between them is, so a change can sweep across the scene.
 */
export const shared = {
  /** Centre x and z, radius, and 1 for "dark inside" or -1 for "light inside". */
  uWave: { value: new THREE.Vector4(0, 0, 1e6, -1) },
  /** The floor before the last landing (A) and after it (B), by day and by night. The world fills these in. */
  uDayA: { value: new THREE.Color() },
  uNightA: { value: new THREE.Color() },
  uDayB: { value: new THREE.Color() },
  uNightB: { value: new THREE.Color() },
  uSkyA: { value: [new THREE.Color(), new THREE.Color()] },
  uSkyB: { value: [new THREE.Color(), new THREE.Color()] },
  /** Where the push landed, and how far its colour has spread. */
  uRing: { value: new THREE.Vector3(0, 0, -5) },
  uEnvN: { value: null as THREE.Texture | null },
  uMir: { value: null as THREE.Texture | null },
  uMirM: { value: new THREE.Matrix4() },
  /** Height of the reflecting floor, and how strong the reflection is. */
  uMirK: { value: new THREE.Vector2(0, 0) },
  /** Light that glowing things throw on the floor: x, z, radius, strength. Then colour and height. */
  uLamp: { value: Array.from({ length: LAMPS }, v4) },
  uLampC: { value: Array.from({ length: LAMPS }, v4) },
  uPool: { value: new THREE.Vector3(0, 0, 60) },
  /** From what the camera looks at towards the camera: reflections fade that way, so words stay readable on them. */
  uFront: { value: new THREE.Vector2(0, 1) },
  uSoft: { value: 0.002 },
  /** How far the floor melts into the colours of the sky towards the back. Nothing on the run, whose floor stays plain. */
  uGrade: { value: 0 },
  /** The reaction clock, for rails that light up behind the ball. */
  uNow: { value: 0 },
};

export const SET = `
uniform vec4 uWave;uniform vec3 uDayA,uDayB,uNightA,uNightB,uRing;
float waveAt(vec2 q){float w=1.5+uWave.z*.03;float e=smoothstep(uWave.z-w,uWave.z+w,length(q-uWave.xy));return uWave.w>0.?1.-e:e;}
vec3 setCol(vec2 q,float w){float k=1.-smoothstep(uRing.z-w,uRing.z+w,length(q-uRing.xy));return mix(mix(uDayA,uDayB,k),mix(uNightA,uNightB,k),waveAt(q));}
`;
/** The colour higher up, mixed the same way as the floor. */
const SKY = `uniform vec3 uSkyA[2],uSkyB[2];uniform float uGrade;
vec3 skyCol(vec2 q){float k=1.-smoothstep(uRing.z-1.2,uRing.z+1.2,length(q-uRing.xy));return mix(mix(uSkyA[0],uSkyB[0],k),mix(uSkyA[1],uSkyB[1],k),waveAt(q));}
`;
const setUniforms = { uWave: shared.uWave, uDayA: shared.uDayA, uDayB: shared.uDayB, uNightA: shared.uNightA, uNightB: shared.uNightB, uRing: shared.uRing };

/** How much of the daylight lamp is left when the lights are off: cold and weak. */
const MOON = "vec3(.074,.109,.267)";
const chunk = THREE.ShaderChunk;
const swap = (text: string, from: string, to: string) => {
  // A new three.js version may word its shaders differently. Better to stop than to draw something subtly wrong.
  if (!text.includes(from)) throw new Error(`Shader text not found: ${from.slice(0, 60)}`);
  return text.replaceAll(from, to);
};

// Things pick up the colour of the floor they stand on, and use the night studio wherever the lights are off.
const env =
  `uniform samplerCube uEnvN;
vec4 studioAt(vec3 d,float l){vec4 c=vec4(0.);if(gD<1.)c=textureLod(envMap,d,l)*(1.-gD);if(gD>0.)c+=textureLod(uEnvN,d,l)*.8*gD;return c;}
vec3 bounce(vec3 d){return mix(vec3(1.),setCol(gW.xz+d.xz*3.,2.)*1.15,smoothstep(.12,-.25,d.y));}\n` +
  swap(
    swap(
      swap(swap(chunk.envmap_physical_pars_fragment, "textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD )", "studioAt( worldNormal, ENVMAP_MAX_LOD )"), "textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) )", "studioAt( reflectVec, roughnessToMip( roughness ) )"),
      "return PI * envMapColor.rgb * envMapIntensity;",
      "return PI * envMapColor.rgb * envMapIntensity * mix(vec3(1.),bounce(worldNormal-vec3(0.,-.16,0.)),.8);",
    ),
    "return envMapColor.rgb * envMapIntensity;",
    "return envMapColor.rgb * envMapIntensity * bounce( reflectVec );",
  );
const lights = swap(chunk.lights_fragment_begin, "getDirectionalLightInfo( directionalLight, directLight );", `getDirectionalLightInfo( directionalLight, directLight );directLight.color*=mix(vec3(1.),${MOON},gD);`);

/** White hot under the ball, then yellow, then a pink that stays. */
const TRAIL = "float hot=exp(-max(vAgo,0.)*4.5);totalEmissiveRadiance+=mix(vec3(1.,.16,.34),vec3(1.,.72,.3),hot)*(.55+2.4*hot)*smoothstep(-.02,.05,vAgo)*gD;";

type Shader = THREE.WebGLProgramParametersWithUniforms;
export interface Finish {
  /**
   * How strongly it shines in the dark: a number for the whole thing, "each" to read it per copy from the `aGlow`
   * attribute, or "trail" for a rail that lights up behind the ball, from its `aWhen` attribute.
   */
  glow?: THREE.IUniform<number> | "each" | "trail";
  /** More shader changes. Give a key that is different for each kind. */
  hook?: (s: Shader) => void;
  key?: string;
}

export function dress<M extends THREE.Material>(m: M, { glow, hook, key = "" }: Finish = {}): M {
  const each = glow === "each", trail = glow === "trail";
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, setUniforms, { uEnvN: shared.uEnvN });
    if (glow && !each && !trail) s.uniforms.uGlow = glow;
    if (each) {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aGlow;varying float vGlow;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow=aGlow;");
    }
    if (trail) {
      s.uniforms.uNow = shared.uNow;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aWhen;uniform float uNow;varying float vAgo;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAgo=uNow-aWhen;");
    }
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${SET}vec3 gW;float gD;${each ? "varying float vGlow;" : trail ? "varying float vAgo;" : glow ? "uniform float uGlow;" : ""}`)
      .replace("#include <envmap_physical_pars_fragment>", env)
      .replace("void main() {", "void main() {gW=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;gD=waveAt(gW.xz);")
      .replace("#include <lights_fragment_begin>", lights)
      .replace("#include <emissivemap_fragment>", each ? "totalEmissiveRadiance+=diffuseColor.rgb*gD*vGlow;" : trail ? TRAIL : glow ? "totalEmissiveRadiance+=diffuseColor.rgb*gD*uGlow;" : "");
    hook?.(s);
  };
  m.customProgramCacheKey = () => `set${each ? "e" : trail ? "t" : glow ? "g" : ""}${key}`;
  return m;
}

export const lacquer = (c: Colour | string, o: THREE.MeshPhysicalMaterialParameters = {}, finish?: Finish) =>
  dress(new THREE.MeshPhysicalMaterial({ color: colour(c), roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.07, ...o }), finish);
export const steel = (o: THREE.MeshStandardMaterialParameters = {}, finish?: Finish) => dress(new THREE.MeshStandardMaterial({ color: "#e9ebf0", metalness: 1, roughness: 0.14, ...o }), finish);

/** Reflections from a made-up photo studio: soft panels in a plain sky. */
export function studio(renderer: THREE.WebGLRenderer, night: boolean) {
  const s = new THREE.Scene(), sky = (night ? ["#1a2350", "#2a3570", "#0a0e25"] : ["#aeb7cc", "#e8ebf2", "#ffffff"]).map((x) => new THREE.Color(x));
  s.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(50, 48, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { a: { value: sky[0] }, b: { value: sky[1] }, d: { value: sky[2] } },
        vertexShader: "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: "varying vec3 v;uniform vec3 a,b,d;void main(){float y=normalize(v).y;gl_FragColor=vec4(y>0.?mix(b,a,pow(y,.6)):mix(b,d,pow(-y,.5)),1.);}",
      }),
    ),
  );
  const panels: [number[], [number, number], number][] = [
    [[-3, 14, 3], [16, 10], night ? 1.5 : 5],
    [[-15, 6, 5], [5, 11], night ? 3 : 5],
    [[12, 7, 11], [9, 5], 2.6],
  ];
  for (const [pos, size, power] of panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff").multiplyScalar(power), side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0, 0.1, 100).texture;
  s.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    o.material.dispose();
  });
  return t;
}

/** The floor and the table top. Its colour is repainted by every landing, and in the dark it is a black mirror. */
export function floorMaterial(sun: THREE.DirectionalLight) {
  const k = { value: 1 };
  const m = new THREE.MeshLambertMaterial({ color: "#fff" });
  m.onBeforeCompile = (s) => {
    const { uMir, uMirM, uMirK, uLamp, uLampC, uPool, uFront, uSoft, uSkyA, uSkyB, uGrade } = shared;
    Object.assign(s.uniforms, setUniforms, { uK: k, uSkyA, uSkyB, uGrade, uMir, uMirM, uMirK, uLamp, uLampC, uPool, uFront, uSoft });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <project_vertex>", "#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${SET}${SKY}varying vec3 vW;uniform float uK,uSoft;uniform vec3 uPool;uniform vec2 uMirK,uFront;uniform mat4 uMirM;uniform sampler2D uMir;uniform vec4 uLamp[${LAMPS}],uLampC[${LAMPS}];`)
      // A wide, soft shadow: 16 lookups over a disc whose size follows the lamp.
      .replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>\n#ifdef USE_SHADOWMAP\nfloat softShadow(sampler2DShadow m,vec2 size,float k,float bias,float rad,vec4 c){vec3 p=c.xyz/c.w;p.z+=bias;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;float a=interleavedGradientNoise(gl_FragCoord.xy)*PI2,s=0.;for(int i=0;i<16;i++)s+=texture(m,vec3(p.xy+vogelDiskSample(i,16,a)*uSoft,p.z));return mix(1.,s/16.,k);}\n#endif")
      .replace("#include <lights_fragment_begin>", swap(chunk.lights_fragment_begin, "getShadow( directionalShadowMap", "softShadow( directionalShadowMap"))
      .replace(
        "#include <opaque_fragment>",
        `float lit=clamp(reflectedLight.directDiffuse.r/uK,0.,1.),gD=waveAt(vW.xz);
        float e=max(fwidth(vW.x),fwidth(vW.z));vec2 cw=vW.xz-cameraPosition.xz;
        vec2 at=cameraPosition.xz+cw*min(1.,90./length(cw));vec3 b=setCol(at,min(.05+e*.8,1.2));
        if(uGrade>0.){float back=-dot(vW.xz-uPool.xy,uFront)/uPool.z;b=mix(b,skyCol(at),uGrade*smoothstep(-.12,1.5,back));}
        vec3 sh=b*(.34+.3*b);float d=length(vW.xz-uPool.xy);float far=smoothstep(uPool.z*1.6,uPool.z*5.,length(vW-cameraPosition));b=mix(mix(sh,b,lit),b,far);
        b*=mix(1.02-.12*smoothstep(0.,uPool.z*2.6,d),.9,far);
        if(gD>0.){
          vec3 l=vec3(0.);for(int i=0;i<${LAMPS};i++){vec4 p=uLamp[i];if(p.w<=0.||abs(vW.y-uLampC[i].w)>.6)continue;l+=uLampC[i].rgb*p.w*pow(max(0.,1.-length(vW.xz-p.xy)/p.z),2.2);}
          vec3 v=normalize(cameraPosition-vW);
          if(uMirK.y>0.&&abs(vW.y-uMirK.x)<.05&&normalize(vNormal).y>-2.){
            vec4 p=uMirM*vec4(vW,1.);vec2 q=p.xy/p.w;float s=.0035;
            vec3 m=(textureLod(uMir,q,1.).rgb*2.+textureLod(uMir,q+vec2(0.,s),1.6).rgb+textureLod(uMir,q-vec2(0.,s),1.6).rgb+textureLod(uMir,q+vec2(s,0.),1.6).rgb+textureLod(uMir,q-vec2(s,0.),1.6).rgb)/6.;
            float f=(.2+.55*pow(1.-max(v.y,0.),4.))*uMirK.y*gD*(1.-far)*mix(.1,1.25,smoothstep(.27,.02,dot(vW.xz-uPool.xy,uFront)/uPool.z));b=mix(b,m,min(f,1.));
          }
          b+=l*gD;
        }
        float rim=length(vW.xz-uWave.xy)-uWave.z;b+=vec3(1.,.86,.6)*.55*exp(-rim*rim/(2.+uWave.z*.05))*step(uWave.z,900.);
        outgoingLight=b;\n#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => "floor";
  const d = new THREE.Vector3();
  return { material: m, sync: () => (k.value = (sun.intensity * d.copy(sun.position).sub(sun.target.position).normalize().y) / Math.PI) };
}

/** Everything past the floor. Same colour as the floor at the horizon, so there is no seam. */
export function backdrop() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { ...setUniforms, uSkyA: shared.uSkyA, uSkyB: shared.uSkyB, uGrade: shared.uGrade },
    vertexShader: "varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}",
    fragmentShader: `${SET}${SKY}varying vec3 v;void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec2 h=normalize(d.xz+1e-5);vec3 c=setCol(cameraPosition.xz+h*(90.+y*150.),1.2);vec2 at=cameraPosition.xz+h*(90.+y*150.);float n=waveAt(at);vec3 t=skyCol(at);c=mix(c,t,uGrade);float up=smoothstep(.0,.55,y);c=mix(c*.9,t*mix(.92,1.,n),up*mix(.62,.8,n));gl_FragColor=vec4(c,1.);}`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m);
  s.frustumCulled = false;
  s.renderOrder = -10;
  return s;
}
