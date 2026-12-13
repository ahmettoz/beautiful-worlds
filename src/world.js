// "Damla" — a continuous dive into a water drop. 100% code, three.js.
// Original world. Techniques (shutter-accumulated motion blur, pure frame->picture page)
// learned from github.com/crossps/world-turtle-3js (MIT); no code copied from it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const DURATION = 48;

// ---------- small helpers ----------
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const mix=(a,b,k)=>a+(b-a)*k;
const ss=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
// Catmull-Rom style hermite over timed knots [[t, Vector3], ...]
function evalKnots(K,t){if(t<=K[0][0])return K[0][1].clone();const n=K.length;if(t>=K[n-1][0])return K[n-1][1].clone();
  let i=0;while(i<n-2&&K[i+1][0]<t)i++;const[t0,p0]=K[i],[t1,p1]=K[i+1];const pm=K[Math.max(0,i-1)],pp=K[Math.min(n-1,i+2)];
  const m0=p1.clone().sub(pm[1]).divideScalar(t1-pm[0]||1),m1=pp[1].clone().sub(p0).divideScalar(pp[0]-t0||1);
  if(i===0)m0.copy(p1).sub(p0).divideScalar(t1-t0).multiplyScalar(0.5);
  if(i+1===n-1)m1.copy(p1).sub(p0).divideScalar(t1-t0).multiplyScalar(0.5);
  const h=t1-t0,u=(t-t0)/h,u2=u*u,u3=u2*u;
  return p0.clone().multiplyScalar(2*u3-3*u2+1).add(m0.clone().multiplyScalar((u3-2*u2+u)*h)).add(p1.clone().multiplyScalar(-2*u3+3*u2)).add(m1.clone().multiplyScalar((u3-u2)*h));}
const K=(arr)=>arr.map(([t,x,y,z])=>[t,V3(x,y,z)]);

const NOISE=`
float hash11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float hash13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 hash33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);w*=.5;}return a;}
float fbm3l(vec3 p){float a=0.,w=.5;for(int i=0;i<3;i++){a+=w*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);w*=.5;}return a;}
float vor3(vec3 p){vec3 i=floor(p),f=fract(p);float d1=9.,d2=9.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z);vec3 o=hash33(i+g);float d=length(g+o-f);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return d2-d1;}
vec3 pal(float t,vec3 a,vec3 b,vec3 c,vec3 d){return a+b*cos(6.28318*(c*t+d));}
`;
const FS_VERT=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

export function createWorld(canvas,{width,height:H,pixelRatio=1}){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(pixelRatio);renderer.setSize(width,H,false);
  renderer.toneMapping=THREE.NoToneMapping;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
  const PW=Math.round(width*pixelRatio),PH=Math.round(H*pixelRatio);
  const camera=new THREE.PerspectiveCamera(50,width/H,0.05,5000);
  const view={yaw:0,pitch:0};
  const chapters=[];
  const cams=[];

  //__CHAPTERS__

  // ---------- compositor ----------
  const mkRT=()=>new THREE.WebGLRenderTarget(PW,PH,{type:THREE.HalfFloatType,samples:4});
  const rtA=mkRT(),rtB=mkRT();
  const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(PW,PH,{type:THREE.HalfFloatType}));
  composer.setPixelRatio(pixelRatio);composer.setSize(width,H);
  const comb=new ShaderPass({uniforms:{tDiffuse:{value:null},tA:{value:rtA.texture},tB:{value:rtB.texture},uMix:{value:0},uStyle:{value:0},uAsp:{value:width/H},uT:{value:0}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D tA,tB;uniform float uMix,uStyle,uAsp,uT;varying vec2 vUv;
    ${NOISE}
    void main(){
      if(uMix<=0.){gl_FragColor=texture2D(tA,vUv);return;}
      vec2 d=(vUv-.5)*vec2(uAsp,1.);float r=length(d);
      if(uStyle<.5){ // lens dive: new world opens from the centre with a refracting rim
        float R=pow(uMix,1.6)*1.25;float edge=smoothstep(R-.12,R,r)*(1.-smoothstep(R,R+.02,r));
        float inside=1.-smoothstep(R-.015,R+.015,r);
        vec2 warpA=vUv-(vUv-.5)*uMix*.35*smoothstep(R+.4,R,r);
        vec2 warpB=.5+(vUv-.5)*mix(.55,1.,smoothstep(0.,R+.001,r)*.5+.5*uMix);
        vec3 a=texture2D(tA,warpA).rgb, b=texture2D(tB,warpB).rgb;
        vec3 c=mix(a,b,inside);
        c+=edge*vec3(.8,.95,1.2)*1.6*(1.-uMix);
        c+=vec3(.8,.95,1.)*.3*exp(-pow((uMix-.2)/.12,2.));
        gl_FragColor=vec4(c,1.);
      }else{ // bright bloom cross-dissolve
        vec3 a=texture2D(tA,vUv).rgb,b=texture2D(tB,vUv).rgb;
        float k=smoothstep(0.,1.,uMix+ (n3(vec3(d*4.,uT))-.5)*.25*(1.-abs(uMix*2.-1.)));
        vec3 c=mix(a,b,k)+vec3(.6,.75,1.)*.12*sin(3.1416*uMix);
        gl_FragColor=vec4(c,1.);
      }
    }`});
  comb.uniforms.tA.value=rtA.texture;comb.uniforms.tB.value=rtB.texture;composer.addPass(comb);
  const bloom=new UnrealBloomPass(new THREE.Vector2(width,H),0.6,0.55,0.85);composer.addPass(bloom);
  const fin=new ShaderPass({uniforms:{tDiffuse:{value:null},uT:{value:0},uRes:{value:new THREE.Vector2(PW,PH)},uExp:{value:1},uWhite:{value:0},uCA:{value:0},uGrade:{value:new THREE.Vector3(1,1,1)},uSat:{value:1.08}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D tDiffuse;uniform float uT,uExp,uWhite,uCA,uSat;uniform vec2 uRes;uniform vec3 uGrade;varying vec2 vUv;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 aces(vec3 x){const float a=2.51,b=.03,c=2.43,d=.59,e=.14;return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.,1.);}
      vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
      void main(){vec2 d=vUv-.5;float r2=dot(d,d);
        vec2 off=d*uCA*.012;
        vec3 c=vec3(texture2D(tDiffuse,vUv+off).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-off).b);
        c*=uExp*uGrade;
        float lu=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(lu),c,uSat);c=max(c,0.);
        c=aces(c);
        c*=mix(1.,.55,smoothstep(.08,.6,r2*1.6));
        c=srgb(c);
        c=mix(c,vec3(1.,.985,.96),uWhite);
        c+=(h(vUv*uRes+fract(uT*7.31)*91.)-.5)*.014;
        gl_FragColor=vec4(c,1.);}`});
  composer.addPass(fin);

  function chapterAt(t){const act=chapters.filter(c=>t>=c.t0&&t<c.t1);return act;}
  function renderChapter(c,t,rt){
    const st=c.cam(t);camera.position.copy(st.pos);camera.up.copy(st.up||V3(0,1,0));camera.lookAt(st.look);
    if(st.roll)camera.rotateZ(st.roll);
    camera.rotateY(view.yaw);camera.rotateX(view.pitch);
    camera.fov=st.fov||50;camera.near=st.near||0.05;camera.far=st.far||5000;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    c.update(t,camera);
    renderer.setRenderTarget(rt);renderer.setClearColor(0x000000,1);renderer.clear();renderer.render(c.scene,camera);
    return st;}
  function renderAt(t){
    t=clamp(t,0,DURATION);
    // loop tail: after the white-out, the very first frame comes back
    let act=chapterAt(t);
    let mixv=0,style=0,st;
    if(t>=46.9){ // white -> frame 0 of the leaf
      st=renderChapter(chapters[0],0,rtA);mixv=0;
      fin.uniforms.uWhite.value=1-ss(46.9,47.95,t);
      applyLook(chapters[0],0);
    }else{
      fin.uniforms.uWhite.value=ss(45.9,46.75,t);
      if(act.length===1){st=renderChapter(act[0],t,rtA);applyLook(act[0],t);}
      else{const a=act[0],b=act[1];renderChapter(a,t,rtA);st=renderChapter(b,t,rtB);
        mixv=ss(b.t0,a.t1,t);style=b.style||0;applyLook(mixv<.5?a:b,t,mixv<.5?null:null);
        // blend look params
        const la=a.look(t),lb=b.look(t);fin.uniforms.uExp.value=mix(la.exp,lb.exp,mixv);bloom.strength=mix(la.bloom,lb.bloom,mixv);fin.uniforms.uSat.value=mix(la.sat,lb.sat,mixv);
        fin.uniforms.uGrade.value.set(mix(la.g[0],lb.g[0],mixv),mix(la.g[1],lb.g[1],mixv),mix(la.g[2],lb.g[2],mixv));}
    }
    comb.uniforms.uMix.value=mixv;comb.uniforms.uStyle.value=style;comb.uniforms.uT.value=t;
    fin.uniforms.uT.value=t;fin.uniforms.uCA.value=(st&&st.ca)||0.15;
    renderer.setRenderTarget(null);
    composer.render();
  }
  function applyLook(c,t){const l=c.look(t);fin.uniforms.uExp.value=l.exp;bloom.strength=l.bloom;bloom.radius=l.rad??0.55;bloom.threshold=l.thr??0.85;fin.uniforms.uSat.value=l.sat;fin.uniforms.uGrade.value.set(...l.g);}

  // temporal accumulation (motion blur)
  const accRT=new THREE.WebGLRenderTarget(PW,PH,{type:THREE.FloatType});
  const fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const accMat=new THREE.ShaderMaterial({uniforms:{tex:{value:null},w:{value:1}},transparent:true,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,
    vertexShader:FS_VERT,fragmentShader:`uniform sampler2D tex;uniform float w;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(tex,vUv).rgb*w,1.);}`});
  const cpyMat=new THREE.ShaderMaterial({uniforms:{tex:{value:accRT.texture}},depthTest:false,depthWrite:false,
    vertexShader:FS_VERT,fragmentShader:`uniform sampler2D tex;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(tex,vUv).rgb,1.);}`});
  const fsScene=new THREE.Scene();const fsQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),accMat);fsQuad.frustumCulled=false;fsScene.add(fsQuad);
  function renderBlur(t,n,shutter){
    if(n<=1){renderAt(t);return;}
    composer.renderToScreen=false;renderer.setRenderTarget(accRT);renderer.setClearColor(0x000000,1);renderer.clear();
    for(let k=0;k<n;k++){const ts=t+((k+0.5)/n-0.5)*shutter;renderAt(ts);fsQuad.material=accMat;accMat.uniforms.tex.value=composer.readBuffer.texture;accMat.uniforms.w.value=1/n;renderer.setRenderTarget(accRT);renderer.autoClear=false;renderer.render(fsScene,fsCam);renderer.autoClear=true;}
    composer.renderToScreen=true;renderer.setRenderTarget(null);fsQuad.material=cpyMat;renderer.render(fsScene,fsCam);}
  function resize(w,h){renderer.setSize(w,h,false);composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
  return {renderAt,renderBlur,resize,view,renderer};
}
