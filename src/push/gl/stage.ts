import * as THREE from "three";
import { clamp } from "./maths";

/** What a device is asked to do. The director steps down through these when frames take too long. */
export interface Quality {
  /** Pictures drawn per screen pixel. */
  scale: number;
  samples: number;
  shadow: number;
  ao: boolean;
  dof: boolean;
  blur: boolean;
}

const VS = "precision highp float;out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}";
const HEAD = "precision highp float;precision highp int;precision highp sampler2D;in vec2 uv;out vec4 o;\n";
type Uniforms = Record<string, unknown>;
const pass = (fs: string, u: Uniforms) =>
  new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VS,
    fragmentShader: HEAD + fs,
    uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])),
    depthTest: false,
    depthWrite: false,
  });

// vz: distance in front of the camera. vp: the point itself, in camera space.
const DEPTH = `uniform sampler2D dep;uniform mat4 ip;uniform vec2 nf;
float vz(vec2 q){float d=textureLod(dep,q,0.).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
vec3 vp(vec2 q){float z=vz(q);vec4 r=ip*vec4(q*2.-1.,0.,1.);vec3 v=r.xyz/r.w;return v*(z/-v.z);}\n`;
const NOISE = "float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n";

const AO = `${DEPTH}${NOISE}uniform float rad,pw;uniform vec2 px,foc;
void main(){float z0=vz(uv);if(z0>nf.y*.98){o=vec4(1.);return;}vec3 c=vp(uv);vec2 e=px;
 vec3 r=vp(uv+vec2(e.x,0.))-c,l=c-vp(uv-vec2(e.x,0.)),u=vp(uv+vec2(0.,e.y))-c,d=c-vp(uv-vec2(0.,e.y));
 vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
 float a=ign(gl_FragCoord.xy)*6.2832,s=0.,rr=rad*foc.y*.5/z0;
 float seen=smoothstep(1.5,5.,rr/px.y*.5)*smoothstep(.02,.12,dot(n,-normalize(c)))*smoothstep(1.,5.,min(min(uv.x,1.-uv.x)/px.x,min(uv.y,1.-uv.y)/px.y));
 if(seen<=0.){o=vec4(1.);return;}rr=min(rr,.22);
 for(int i=0;i<12;i++){float k=(float(i)+.5+.5*ign(gl_FragCoord.yx+7.))/12.5;float g=a+float(i)*2.39996;vec2 q=uv+vec2(cos(g)*foc.x/foc.y,sin(g))*rr*k;vec3 v=vp(clamp(q,.001,.999))-c;float dd=length(v);s+=max(0.,dot(v/dd,n)-.06)*smoothstep(1.,0.,dd/(rad*1.6));}
 o=vec4(mix(1.,pow(clamp(1.-s/12.*2.6,0.,1.),pw),seen));}`;
const AO_BLUR = `${DEPTH}uniform sampler2D t;uniform vec2 dir;void main(){float z=vz(uv),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 q=uv+dir*float(i);float k=exp(-float(i*i)*.13)*max(0.,1.-abs(vz(q)-z)/(z*.02+.02));s+=texture(t,q).r*k;w+=k;}o=vec4(s/max(w,1e-4));}`;
// Contact shading and the smear from a moving camera.
const MIX = `${DEPTH}${NOISE}uniform sampler2D t,ao;uniform float str,shut;uniform vec3 tint;uniform mat4 re;
void main(){vec2 vel=vec2(0.);if(shut>0.){float d=texture(dep,uv).r;vec4 q=re*vec4(vec3(uv,d)*2.-1.,1.);vel=(uv-(q.xy/q.w*.5+.5))*shut;float l=length(vel);vel*=min(1.,.07/max(l,1e-5));}
 vec3 c=vec3(0.);float n=1.;
 if(dot(vel,vel)>2e-6){n=0.;float j=ign(gl_FragCoord.xy);for(int i=0;i<8;i++){vec2 q=uv+vel*((float(i)+j)/8.-.5);vec3 s=min(textureLod(t,q,0.).rgb,vec3(80.));float a=mix(1.,textureLod(ao,q,0.).r,str);c+=s*mix(tint,vec3(1.),a);n+=1.;}}
 else{float a=mix(1.,texture(ao,uv).r,str);c=min(texture(t,uv).rgb,vec3(80.))*mix(tint,vec3(1.),a);}
 o=vec4(max(c/n,0.),1.);}`;
const COC = `${DEPTH}uniform sampler2D t;uniform float fd,ap,mx;void main(){float z=vz(uv);o=vec4(texture(t,uv).rgb,clamp((1./fd-1./z)*ap,-mx,mx));}`;
const DOF = `${NOISE}uniform sampler2D t;uniform vec2 px;uniform float mx;
void main(){vec4 c=texture(t,uv);float cs=abs(c.a);vec3 s=c.rgb;float w=1.,a=ign(gl_FragCoord.xy)*6.2832,cm=cs;
 for(int i=1;i<40;i++){float r=sqrt(float(i)/40.)*mx;float g=a+float(i)*2.39996;vec4 q=textureLod(t,uv+vec2(cos(g),sin(g))*px*r,0.);float qs=abs(q.a);if(q.a>c.a)qs=clamp(qs,0.,cs*2.);float m=smoothstep(r-.7,r+.7,qs);s+=mix(s/w,q.rgb,m);w+=1.;cm=max(cm,m*qs);}
 o=vec4(s/w,cm);}`;
const DOF_MIX = `uniform sampler2D t,b;uniform vec2 px;void main(){vec4 s=texture(t,uv),h=vec4(0.);for(int i=0;i<4;i++)h+=texture(b,uv+vec2(i&1,i>>1)*px-px*.5)*.25;o=vec4(mix(s.rgb,h.rgb,smoothstep(.35,1.4,h.a)),1.);}`;
const DOWN = `uniform sampler2D t;uniform vec2 px;uniform int first;
vec3 S(vec2 d){vec3 c=texture(t,uv+d*px).rgb;if(first==1)c/=1.+max(c.r,max(c.g,c.b))*.04;return c;}
void main(){vec3 a=S(vec2(0.))*.125+(S(vec2(-1.,-1.))+S(vec2(1.,-1.))+S(vec2(-1.,1.))+S(vec2(1.,1.)))*.125+(S(vec2(-2.,0.))+S(vec2(2.,0.))+S(vec2(0.,-2.))+S(vec2(0.,2.)))*.0625+(S(vec2(-2.,-2.))+S(vec2(2.,-2.))+S(vec2(-2.,2.))+S(vec2(2.,2.)))*.03125;o=vec4(a,1.);}`;
const UP = `uniform sampler2D t,b;uniform vec2 px;uniform float r;void main(){vec3 s=texture(t,uv).rgb*4.;s+=(texture(t,uv+vec2(px.x,0.)).rgb+texture(t,uv-vec2(px.x,0.)).rgb+texture(t,uv+vec2(0.,px.y)).rgb+texture(t,uv-vec2(0.,px.y)).rgb)*2.;s+=texture(t,uv+px).rgb+texture(t,uv-px).rgb+texture(t,uv+vec2(px.x,-px.y)).rgb+texture(t,uv+vec2(-px.x,px.y)).rgb;o=vec4(mix(texture(b,uv).rgb,s/16.,r),1.);}`;
const OUT = `uniform sampler2D t,b;uniform float bl,ex,con,sa,vig,gr,time,asp;uniform vec3 lift,gain;
vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b)),f=x<.08?x-6.25*x*x:.04;c-=f;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24,np=1.-d*d/(p+d-.76);c*=np/p;float g=1.-1./(.15*(p-np)+1.);return mix(c,vec3(np),g);}
float h(uvec2 q){uint n=q.x*1597334673u^q.y*3812015801u;n=(n^(n>>15))*2246822519u;n^=n>>13;n*=3266489917u;return float(n^(n>>16))/4294967295.;}
void main(){vec3 a=mix(texture(t,uv).rgb,texture(b,uv).rgb,bl)*ex;vec2 e=(uv-.5)*vec2(mix(1.,asp,.5),1.);a*=mix(1.,smoothstep(.95,.2,length(e)),vig);
 a=neutral(a);a=a*gain+lift*(1.-a);float l=dot(a,vec3(.2126,.7152,.0722));a=max(mix(vec3(l),a,sa),0.);
 a=mix(a*12.92,1.055*pow(max(a,1e-6),vec3(1./2.4))-.055,step(.0031308,a));a=(a-.5)*con+.5;
 uvec2 q=uvec2(gl_FragCoord.xy);uint f=uint(fract(time)*60.)*7919u;a+=(h(q+f)+h(q+f+91u)-1.)*gr*(1.-.6*l);o=vec4(a,1.);}`;

export type Stage = ReturnType<typeof stage>;

export function stage(canvas: HTMLCanvasElement, quality: Quality) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = false;
  // Asking for the shader log makes the page wait for the graphics driver, so only do it while developing.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.3, 900);
  /** The lens. Change anything at any time; an effect set to 0 costs nothing. */
  const look = {
    ao: 0.85, aoRadius: 0.6, aoPower: 1.35, aoTint: new THREE.Color("#1a1440"),
    focus: 10, aperture: 0, maxBlur: 22, shutter: 0.32,
    bloom: 0.035, bloomRadius: 0.8, exposure: 1, contrast: 1, saturation: 1, vignette: 0.12, grain: 0.012,
    lift: new THREE.Color(0, 0, 0), gain: new THREE.Color(1.09, 1.09, 1.09),
  };

  const rt = (w: number, h: number, o: THREE.RenderTargetOptions = {}) =>
    new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o });
  interface Targets { main: THREE.WebGLRenderTarget; a: THREE.WebGLRenderTarget; b: THREE.WebGLRenderTarget; ao1: THREE.WebGLRenderTarget; ao2: THREE.WebGLRenderTarget; h1: THREE.WebGLRenderTarget; h2: THREE.WebGLRenderTarget; mirror: THREE.WebGLRenderTarget; dn: THREE.WebGLRenderTarget[]; up: THREE.WebGLRenderTarget[] }
  let R: Targets | undefined, W = 0, H = 0, S = 0;

  const tri = new THREE.Mesh(new THREE.BufferGeometry());
  tri.geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  tri.frustumCulled = false;
  const flat = new THREE.Scene(), flatCam = new THREE.Camera();
  flat.add(tri);
  const draw = (m: THREE.RawShaderMaterial, to: THREE.WebGLRenderTarget | null) => {
    tri.material = m as unknown as THREE.MeshBasicMaterial;
    renderer.setRenderTarget(to);
    renderer.render(flat, flatCam);
  };
  const v2 = () => new THREE.Vector2(), m4 = () => new THREE.Matrix4();
  const cam = { dep: null, ip: m4(), nf: v2() };
  const P = {
    ao: pass(AO, { ...cam, rad: 0.5, pw: 1.5, px: v2(), foc: v2() }),
    aob: pass(AO_BLUR, { ...cam, t: null, dir: v2() }),
    mix: pass(MIX, { ...cam, t: null, ao: null, str: 1, shut: 0, tint: null, re: m4() }),
    coc: pass(COC, { ...cam, t: null, fd: 10, ap: 0, mx: 12 }),
    dof: pass(DOF, { t: null, px: v2(), mx: 12 }),
    dofm: pass(DOF_MIX, { t: null, b: null, px: v2() }),
    down: pass(DOWN, { t: null, px: v2(), first: 0 }),
    up: pass(UP, { t: null, b: null, px: v2(), r: 0.7 }),
    out: pass(OUT, { t: null, b: null, bl: 0, ex: 1, con: 1, sa: 1, vig: 0, gr: 0, time: 0, asp: 1, lift: null, gain: null }),
  };
  const set = (m: THREE.RawShaderMaterial, o: Uniforms) => {
    for (const k in o) m.uniforms[k].value = o[k];
    return m;
  };

  const free = () => {
    if (!R) return;
    for (const x of Object.values(R)) for (const y of Array.isArray(x) ? x : [x]) y.dispose();
  };
  function resize() {
    const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight;
    const w = Math.max(2, Math.round(cw * quality.scale)), h = Math.max(2, Math.round(ch * quality.scale));
    if (w === W && h === H && S === quality.samples) return false;
    W = w;
    H = h;
    S = quality.samples;
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    camera.aspect = cw / ch;
    camera.updateProjectionMatrix();
    free();
    const hw = w >> 1, hh = h >> 1;
    const next: Targets = {
      main: rt(w, h, { samples: S, depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }),
      a: rt(w, h), b: rt(w, h), ao1: rt(hw, hh), ao2: rt(hw, hh), h1: rt(hw, hh), h2: rt(hw, hh),
      mirror: rt(hw, hh, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }),
      dn: [], up: [],
    };
    for (let i = 0, x = hw, y = hh; i < 6 && Math.min(x, y) > 6; i++, x >>= 1, y >>= 1) {
      next.dn.push(rt(x, y));
      next.up.push(rt(x, y));
    }
    R = next;
    has = false;
    return true;
  }

  // ---------- the floor's reflection: the same scene seen from under the floor ----------
  const twin = new THREE.PerspectiveCamera(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q4 = new THREE.Vector4();
  const mirrorMatrix = m4();
  const mirror = { on: false, y: 0, hide: [] as THREE.Object3D[], matrix: mirrorMatrix, get texture() { return R?.mirror.texture ?? null; } };
  const eye = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3();
  function reflect() {
    if (!mirror.on || !R) return;
    camera.getWorldDirection(dir);
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    eye.copy(camera.position);
    if (eye.y <= mirror.y + 0.02) return;
    twin.position.set(eye.x, 2 * mirror.y - eye.y, eye.z);
    twin.up.set(-up.x, up.y, -up.z);
    twin.lookAt(eye.x + dir.x, 2 * mirror.y - eye.y - dir.y, eye.z + dir.z);
    twin.updateMatrixWorld();
    twin.projectionMatrix.copy(camera.projectionMatrix);
    mirrorMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(twin.projectionMatrix).multiply(twin.matrixWorldInverse);
    // Move the near edge of the picture on to the floor, so nothing under it can show.
    plane.set(dir.set(0, 1, 0), -mirror.y).applyMatrix4(twin.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = twin.projectionMatrix.elements;
    q4.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q4));
    e[2] = clip.x;
    e[6] = clip.y;
    e[10] = clip.z + 1 - 0.003;
    e[14] = clip.w;
    twin.projectionMatrixInverse.copy(twin.projectionMatrix).invert();
    const was = mirror.hide.map((o) => o.visible);
    mirror.hide.forEach((o) => (o.visible = false));
    renderer.setRenderTarget(R.mirror);
    renderer.render(scene, twin);
    mirror.hide.forEach((o, i) => (o.visible = was[i]));
  }

  const prev = m4(), now = m4(), inv = m4(), re = m4(), nf = v2();
  let has = false;
  function render(time: number, dt: number) {
    resize();
    if (!R) return;
    renderer.info.reset();
    camera.updateMatrixWorld();
    reflect();
    renderer.setRenderTarget(R.main);
    renderer.render(scene, camera);
    const lens = { dep: R.main.depthTexture, ip: camera.projectionMatrixInverse, nf: nf.set(camera.near, camera.far) };
    now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    inv.copy(now).invert();
    re.multiplyMatrices(has ? prev : now, inv);
    prev.copy(now);
    has = true;

    const useAo = quality.ao && look.ao > 0;
    if (useAo) {
      const f = camera.projectionMatrix.elements;
      P.ao.uniforms.px.value.set(1 / W, 1 / H);
      P.ao.uniforms.foc.value.set(f[0], f[5]);
      draw(set(P.ao, { ...lens, rad: look.aoRadius, pw: look.aoPower }), R.ao1);
      P.aob.uniforms.dir.value.set(2 / W, 0);
      draw(set(P.aob, { ...lens, t: R.ao1.texture }), R.ao2);
      P.aob.uniforms.dir.value.set(0, 2 / H);
      draw(set(P.aob, { ...lens, t: R.ao2.texture }), R.ao1);
    }
    draw(set(P.mix, { ...lens, t: R.main.texture, ao: R.ao1.texture, str: useAo ? look.ao : 0, shut: quality.blur ? look.shutter * clamp(1 / 60 / Math.max(dt, 1e-3), 0.2, 1) : 0, tint: look.aoTint, re }), R.a);
    let src = R.a;
    if (quality.dof && look.aperture > 0.01) {
      const mx = (look.maxBlur * H) / 1080 / 2;
      draw(set(P.coc, { ...lens, t: src.texture, fd: look.focus, ap: ((look.aperture * H) / 1080) * 50, mx }), R.h1);
      P.dof.uniforms.px.value.set(2 / W, 2 / H);
      draw(set(P.dof, { t: R.h1.texture, mx }), R.h2);
      P.dofm.uniforms.px.value.set(2 / W, 2 / H);
      draw(set(P.dofm, { t: src.texture, b: R.h2.texture }), R.b);
      src = R.b;
    }
    let s = src;
    R.dn.forEach((d, i) => {
      P.down.uniforms.px.value.set(1 / s.width, 1 / s.height);
      draw(set(P.down, { t: s.texture, first: i ? 0 : 1 }), d);
      s = d;
    });
    let glow = R.dn[R.dn.length - 1];
    for (let i = R.dn.length - 2; i >= 0; i--) {
      P.up.uniforms.px.value.set(1 / glow.width, 1 / glow.height);
      draw(set(P.up, { t: glow.texture, b: R.dn[i].texture, r: look.bloomRadius }), R.up[i]);
      glow = R.up[i];
    }
    draw(set(P.out, { t: src.texture, b: glow.texture, bl: look.bloom, ex: look.exposure, con: look.contrast, sa: look.saturation, vig: look.vignette, gr: look.grain, time, asp: W / H, lift: look.lift, gain: look.gain }), null);
  }

  return {
    renderer, scene, camera, look, render, resize, mirror, quality,
    /** Forget the last camera, so a cut does not smear. */
    cut() {
      has = false;
    },
    dispose() {
      free();
      Object.values(P).forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
