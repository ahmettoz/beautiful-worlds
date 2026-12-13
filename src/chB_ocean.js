// ---------- Chapter B: the microscopic ocean inside the drop ----------
const scene=new THREE.Scene();
const LDIR=V3(0.25,1,-0.35).normalize();
const U={uT:{value:0},uL:{value:LDIR}};
const ENV_B=`
uniform vec3 uL;
float caus(vec2 p,float t){float c=0.;for(int i=0;i<3;i++){vec2 q=p*(1.+float(i)*.7)+vec2(t*.15*(float(i)+1.),-t*.1);float n=n3(vec3(q,t*.2+float(i)));c+=pow(1.-abs(n*2.-1.),7.);}return c;}
vec3 envB(vec3 d,float t){
  vec3 col=mix(vec3(.0,.012,.03),vec3(.01,.13,.19),smoothstep(-.7,.35,d.y));
  col=mix(col,vec3(.05,.32,.40),smoothstep(.2,.8,d.y));
  float w=smoothstep(.5,.85,dot(d,uL));
  vec2 sp=d.xz/max(d.y,.08);
  float c=caus(sp*2.2,t);
  col+=vec3(.35,.75,.8)*smoothstep(.1,.9,d.y)*(.25+c*.6);
  col+=vec3(.9,1.,.95)*w*(1.2+c*1.8);
  col+=vec3(1.,1.,.9)*pow(max(dot(d,uL),0.),300.)*8.;
  return col;}
`;
const FOG=0.0042;
{const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,
  vertexShader:`varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`${NOISE}${ENV_B}uniform float uT;varying vec3 vW;void main(){gl_FragColor=vec4(envB(normalize(vW-cameraPosition),uT),1.);}`});
 const s=new THREE.Mesh(new THREE.SphereGeometry(4000,64,32),m);s.renderOrder=-10;s.frustumCulled=false;scene.add(s);s.onBeforeRender=(r,sc,c)=>s.position.copy(c.position);}

const camK=K([[8.15,0,46,58],[9.6,4,30,-8],[11.2,-8,12,-112],[13.2,10,-18,-232],[15.2,-4,-62,-360],[16.9,-14,-140,-515],[18.0,-20,-222,-650],[18.75,-20,-258,-707]]);
const SEED=V3(-20,-268,-724);
const camAt=t=>evalKnots(camK,t);
// sample path for placement
const PATH=[];for(let i=0;i<=400;i++){const t=8.15+i/400*(18.75-8.15);PATH.push(camAt(t));}
const nearPath=(p)=>{let m=1e9;for(const q of PATH){const d=q.distanceToSquared(p);if(d<m)m=d;}return Math.sqrt(m);};

// light shafts (cylindrical billboards hanging from the surface)
{const r=rng(3);const N=46;const g=new THREE.PlaneGeometry(1,1,1,16);const ig=new THREE.InstancedBufferGeometry();ig.index=g.index;ig.setAttribute('position',g.attributes.position);ig.setAttribute('uv',g.attributes.uv);
 const c=[],w=[],rn=[];for(let i=0;i<N;i++){const s=PATH[Math.floor(r()*300)];c.push(s.x+(r()-.5)*420,90,s.z+(r()-.5)*300);w.push(6+r()*34);rn.push(r());}
 ig.setAttribute('aC',new THREE.InstancedBufferAttribute(new Float32Array(c),3));ig.setAttribute('aW',new THREE.InstancedBufferAttribute(new Float32Array(w),1));ig.setAttribute('aR',new THREE.InstancedBufferAttribute(new Float32Array(rn),1));ig.instanceCount=N;
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:U,
  vertexShader:`uniform vec3 uL;uniform float uT;attribute vec3 aC;attribute float aW,aR;varying vec2 vUv;varying float vF,vR;void main(){vUv=uv;vR=aR;
    vec3 A=-uL;float len=520.;vec3 to=cameraPosition-aC;vec3 side=normalize(cross(A,to));
    vec3 p=aC+A*(.5-position.y)*len+side*position.x*aW*(1.+.6*(.5-position.y));vec4 mv=viewMatrix*vec4(p,1.);vF=exp(-(-mv.z)*.0028);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`${NOISE}uniform float uT;varying vec2 vUv;varying float vF,vR;void main(){float x=abs(vUv.x-.5)*2.;float a=(1.-smoothstep(.0,1.,x))*smoothstep(0.,.25,vUv.y)*pow(vUv.y,1.3);
    a*=.45+.55*n3(vec3(vUv.x*3.+vR*9.,vUv.y*2.-uT*.15,uT*.1));gl_FragColor=vec4(vec3(.35,.8,.85)*a*vF*.22,1.);}`});
 const b=new THREE.Mesh(ig,m);b.frustumCulled=false;b.renderOrder=-3;scene.add(b);}

// glass organisms: diatoms (centric discs, pennate boats) and radiolarians
const GLASS_FS=(pattern)=>`${NOISE}uniform float uT;uniform vec3 uL;varying vec3 vW,vN,vL;varying float vR;varying vec3 vTint;
  void main(){vec3 V=normalize(cameraPosition-vW);vec3 N=normalize(vN);float nv=abs(dot(N,V));float F=pow(1.-nv,2.2);
    vec3 lp=vL;float pat=0.;${pattern}
    vec3 irid=pal(F*1.4+nv*.6+vR,vec3(.55),vec3(.45),vec3(1.),vec3(.0,.33,.67));
    float F2=pow(1.-nv,4.);vec3 col=mix(vec3(.55,.95,1.),irid,.6)*(F2*.75+pat*.3+.015)*vTint;
    col+=vec3(.55,.42,.12)*(1.-F)*smoothstep(.45,.75,fbm3l(lp*3.+vR*10.))*.35;
    col+=vec3(1.,1.,.95)*pow(max(dot(reflect(-V,N),uL),0.),60.)*.9;
    float d=length(cameraPosition-vW);col*=exp(-d*${FOG})*smoothstep(1.,6.,d);
    gl_FragColor=vec4(col,1.);}`;
const GLASS_VS=`attribute float aRnd;attribute vec3 aTint;uniform float uT;varying vec3 vW,vN,vL;varying float vR;varying vec3 vTint;
  void main(){vL=position;vR=aRnd;vTint=aTint;
    float a=uT*(.08+.12*aRnd)*(aRnd>.5?1.:-1.);mat3 R=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));
    vec3 p=R*position;vec3 n=R*normal;
    vW=(modelMatrix*instanceMatrix*vec4(p,1.)).xyz;vN=normalize(mat3(modelMatrix*instanceMatrix)*n);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const glassMat=pat=>new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:GLASS_VS,fragmentShader:GLASS_FS(pat)});
const PAT_CENTRIC=`float r=length(lp.xz);float a=atan(lp.z,lp.x);
  float ribs=pow(abs(cos(a*22.)),18.)*smoothstep(.18,.4,r);
  vec2 g=vec2(r*15.,a*(floor(r*15.)*2.+6.)/6.2832);float pores=1.-smoothstep(.18,.3,length(fract(g)-.5));
  float rim=smoothstep(.86,.97,r);float core=exp(-r*r*60.);
  pat=ribs*.8+pores*.55*smoothstep(.25,.35,r)+rim*1.2+core*.8+.3*(1.-smoothstep(.0,.04,abs(fract(r*5.)-.5)-.44));`;
const PAT_PENNATE=`float s=pow(abs(sin(lp.x*15.)),10.);float raphe=exp(-lp.z*lp.z*260.)*(1.-exp(-lp.x*lp.x*8.));float nod=exp(-lp.x*lp.x*40.-lp.z*lp.z*60.);
  pat=s*.7*(1.-raphe)+raphe*1.4+nod*1.3;`;
const PAT_RADIO=`float v=vor3(normalize(lp)*5.5+vR*3.);float web=1.-smoothstep(.02,.09,v);float spk=step(1.08,length(lp));
  pat=web*1.1+spk*1.2+.1;`;
function placeGlass(n,seed,minD,maxD,sz0,sz1,hero){const r=rng(seed);const mats=[],tints=[];
  hero.forEach(([p,s,e])=>{mats.push(TRS(p,e,V3(s,s,s)));tints.push(V3(1,1,1));});
  let g=0;while(mats.length<n&&g++<n*40){const s=PATH[Math.floor(r()*PATH.length)];const p=s.clone().add(V3((r()-.5)*2,(r()-.5)*2,(r()-.5)*2).normalize().multiplyScalar(minD+r()*(maxD-minD)));
    if(nearPath(p)<minD)continue;const sc=sz0*Math.pow(sz1/sz0,Math.pow(r(),2));mats.push(TRS(p,V3(r()*6.28,r()*6.28,r()*6.28),V3(sc,sc,sc)));
    const k=r();tints.push(k<.6?V3(1,1,1):k<.85?V3(.7,1.,.85):V3(1.1,.85,1.1));}
  return [mats,tints];}
{ // centric discs
  const g=new THREE.SphereGeometry(1,96,48);g.scale(1,0.22,1);
  const [m,t]=placeGlass(150,7,16,190,1.5,9,[[V3(-14,24,-40),9,V3(1.1,0.2,0.3)],[V3(26,-6,-250),12,V3(0.4,0,1.2)],[V3(-24,-92,-418),10,V3(1.3,.5,0)]]);
  scene.add(instMesh(g,m,glassMat(PAT_CENTRIC),t));}
{ // pennate boats
  const g=new THREE.SphereGeometry(1,96,32);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setXYZ(i,x*2.8,p.getY(i)*0.42*(1-0.3*x*x),p.getZ(i)*0.62*(1-0.45*x*x));}g.computeVertexNormals();
  const [m,t]=placeGlass(140,8,14,190,1.2,6,[[V3(18,18,-80),6,V3(0.3,1.0,0.6)],[V3(-20,-40,-300),7,V3(0.9,.3,.2)]]);
  scene.add(instMesh(g,m,glassMat(PAT_PENNATE),t));}
{ // radiolarians: lattice sphere + spines
  const parts=[new THREE.IcosahedronGeometry(1,5)];const r=rng(9);
  for(let i=0;i<26;i++){const d=V3(r()-.5,r()-.5,r()-.5).normalize();const c=new THREE.ConeGeometry(0.045,1.4+r()*0.9,6,1);c.translate(0,0.7+0.95,0);
    const q=new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d);c.applyQuaternion(q);parts.push(c);}
  parts.forEach(p=>{if(p.index)p.toNonIndexed;});const g=mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p),false);
  const [m,t]=placeGlass(45,10,22,190,2,7,[[V3(10,6,-150),6.5,V3(0,0,0)],[V3(-30,-130,-480),8,V3(0,1,0)]]);
  scene.add(instMesh(g,m,glassMat(PAT_RADIO),t));}
// green algae chains (beads)
{const r=rng(12);const mats=[];const tints=[];
 for(let c=0;c<70;c++){const s=PATH[Math.floor(r()*PATH.length)];const o=s.clone().add(V3((r()-.5),(r()-.5),(r()-.5)).normalize().multiplyScalar(18+r()*150));if(nearPath(o)<30)continue;
   const dir=V3(r()-.5,r()-.5,r()-.5).normalize();const n=8+Math.floor(r()*22);const rad=0.6+r()*1.4;const curl=r()*0.3;
   for(let k=0;k<n;k++){dir.applyAxisAngle(V3(0,1,0),curl).applyAxisAngle(V3(1,0,0),curl*0.6);o.addScaledVector(dir,rad*1.85);mats.push(TRS(o.clone(),V3(r()*6,r()*6,0),V3(rad,rad*0.92,rad)));tints.push(V3(0.6+r()*0.3,1,0.35+r()*0.2));}}
 const mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:GLASS_VS,fragmentShader:`${NOISE}uniform vec3 uL;varying vec3 vW,vN,vL;varying float vR;varying vec3 vTint;void main(){vec3 V=normalize(cameraPosition-vW);vec3 N=normalize(vN);float nv=abs(dot(N,V));
   float F=pow(1.-nv,2.);float dots=smoothstep(.55,.8,n3(vL*5.+vR*20.));vec3 col=vec3(.25,.85,.3)*vTint*(F*.7+.05+dots*.3)+vec3(.8,1.,.6)*pow(max(dot(reflect(-V,N),uL),0.),50.)*.6;
   float d=length(cameraPosition-vW);gl_FragColor=vec4(col*exp(-d*${FOG})*smoothstep(1.,5.,d),1.);}`});
 scene.add(instMesh(new THREE.SphereGeometry(1,32,20),mats,mat,tints));}
// rising bubbles
{const r=rng(14);const mats=[];for(let i=0;i<380;i++){const s=PATH[Math.floor(r()*PATH.length)];const p=s.clone().add(V3((r()-.5)*260,(r()-.5)*160,(r()-.5)*200));if(nearPath(p)<6)continue;const sc=0.3+Math.pow(r(),3)*5;mats.push(TRS(p,V3(0,0,0),V3(sc,sc,sc)));}
 const mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`attribute float aRnd;uniform float uT;varying vec3 vW,vN;void main(){vec3 o=vec3(sin(uT*1.3+aRnd*30.)*.6,uT*(6.+aRnd*10.),0.);vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz+o;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`uniform vec3 uL;varying vec3 vW,vN;void main(){vec3 V=normalize(cameraPosition-vW);vec3 N=normalize(vN);float F=pow(1.-abs(dot(N,V)),3.);vec3 col=vec3(.75,.95,1.)*F*1.3+vec3(1.)*pow(max(dot(reflect(-V,N),uL),0.),200.)*6.;float d=length(cameraPosition-vW);gl_FragColor=vec4(col*exp(-d*${FOG}),1.);}`});
 scene.add(instMesh(new THREE.SphereGeometry(1,32,20),mats,mat));}
// marine snow / plankton
{const r=rng(15);const pos=[],col=[],sz=[];for(let i=0;i<60000;i++){const s=PATH[Math.floor(r()*PATH.length)];pos.push(s.x+(r()-.5)*300,s.y+(r()-.5)*220,s.z+(r()-.5)*260);
  const k=r();const c=k<.7?[.6,.85,.9]:k<.9?[.7,.9,.5]:[1.,.85,.6];const b=0.25+Math.pow(r(),4)*1.6;col.push(c[0]*b,c[1]*b,c[2]*b);sz.push(0.08+Math.pow(r(),5)*0.5);}
 scene.add(softPoints(pos,col,sz,U,{fog:FOG,motion:'vec3(sin(uT*.4+aPh*50.)*1.5,sin(uT*.3+aPh*20.)*1.2-uT*.8*aPh,cos(uT*.35+aPh*40.)*1.5)'}));}
// the crystal seed below: where we dive next
const seedU={...U,uI:{value:0}};
{const parts=[];const r=rng(16);for(let i=0;i<9;i++){const h=4+r()*10;const c=new THREE.CylinderGeometry(0.9+r()*1.2,0.9+r()*1.2,h,6,1);const tip=new THREE.ConeGeometry(1,2.4,6);tip.translate(0,h/2+1.2,0);c.translate(0,0,0);
  let g=mergeGeometries([c.toNonIndexed(),tip.toNonIndexed()]);const d=V3(r()-.5,r()*0.8+0.2,r()-.5).normalize();g.translate(0,h/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d));parts.push(g);}
 const g=mergeGeometries(parts);g.computeVertexNormals();
 const m=new THREE.ShaderMaterial({uniforms:seedU,vertexShader:`varying vec3 vW,vN,vL;void main(){vL=position;vW=(modelMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`${NOISE}uniform float uI;varying vec3 vW,vN,vL;void main(){vec3 V=normalize(cameraPosition-vW);vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));float F=pow(1.-abs(dot(N,V)),2.);
   float inner=fbm3(vL*.6-V*2.);vec3 c=mix(vec3(.35,.12,.9),vec3(.1,.9,1.),inner)*(.4+F*2.+inner*1.5)*(1.+uI*2.);float d=length(cameraPosition-vW);gl_FragColor=vec4(c*exp(-d*.002),1.);}`});
 const s=new THREE.Mesh(g,m);s.position.copy(SEED);scene.add(s);
 // its glow
 scene.add(billboards([SEED.x,SEED.y+4,SEED.z],[1,0.6,1.6],[70],seedU,{fs:`float a=exp(-dot(vUv,vUv)*5.);gl_FragColor=vec4(vC*a*.6,1.);`}));}

chapters.push({name:'ocean',t0:8.15,t1:18.75,scene,style:0,
  cam:t=>{const pos=camAt(t);let look=camAt(t+0.7);look.y-=4;
    if(t<9.5){look.lerp(V3(0,40,-60),1-ss(8.15,9.5,t));}
    look.lerp(SEED,ss(16.6,17.8,t));
    const a=camAt(t-0.4),b=camAt(t+0.4);const lat=(b.x-2*pos.x+a.x);
    return {pos,look,fov:mix(52,mix(56,44,ss(17,18.7,t)),ss(8.15,9.2,t)),roll:clamp(-lat*0.03,-0.3,0.3)+0.06*Math.sin(t*0.7),near:0.3,far:6000,ca:0.25};},
  update:t=>{U.uT.value=t;seedU.uI.value=ss(16,18.7,t);},
  look:t=>({exp:0.95,bloom:0.5,rad:0.5,thr:0.85,sat:1.15,g:[0.92,1.02,1.06]})});
