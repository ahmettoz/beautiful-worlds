// ---------- Chapter A: dawn leaf, the drop at its tip ----------
const scene=new THREE.Scene();
const SUN=V3(-0.28,-0.02,-1).normalize();
const L=100;
const leafW=u=>0.30*Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(Math.min(u,1),0.78))),0.8);
function leafPos(u,v,out=V3()){
  const w=leafW(u)*(1+0.025*Math.sin(u*90)*Math.abs(v));
  const z=v*w*L;
  let y=0.24*Math.abs(z)*(1-0.55*u)-20*Math.pow(u,2.3)+1.0*Math.sin(u*8+v*1.5)*Math.abs(v);
  // slight curl of the margin
  y+=2.0*Math.pow(Math.abs(v),3)*(1-u);
  return out.set(u*L+ (Math.abs(v)**2)*w*L*0.12,y,z);}
const ENV_A=`
uniform vec3 uSun;
vec3 envA(vec3 d){
  float y=d.y;
  vec3 sky=mix(vec3(.85,.52,.24),vec3(.22,.34,.48),smoothstep(-.05,.7,y));
  float f=fbm3l(d*2.6+vec3(3.,1.,7.));
  float canopy=smoothstep(.36,.56,f+(.30-y)*.6);
  vec3 lc=mix(vec3(.035,.09,.02),vec3(.22,.30,.05),fbm3l(d*5.3));
  float sv=max(dot(d,uSun),0.);
  lc+=vec3(.9,.65,.22)*pow(sv,3.)*1.2*smoothstep(.45,.7,fbm3l(d*9.));
  vec3 col=mix(sky,lc,canopy);
  col=mix(col,vec3(.03,.06,.015)+vec3(.1,.08,.03)*pow(sv,3.),smoothstep(-.02,-.45,y));
  col+=vec3(1.,.82,.55)*(pow(sv,5.)*.9+pow(sv,40.)*2.5)*(1.-canopy*.6);
  col+=vec3(1.,.9,.75)*pow(sv,900.)*60.;
  return col;}
`;
const U={uT:{value:0},uSun:{value:SUN}};
// sky dome
{const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,
  vertexShader:`varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`${NOISE}${ENV_A}varying vec3 vW;void main(){gl_FragColor=vec4(envA(normalize(vW-cameraPosition)),1.);}`});
 const s=new THREE.Mesh(new THREE.SphereGeometry(4000,64,32),m);s.renderOrder=-10;s.frustumCulled=false;scene.add(s);
 s.onBeforeRender=(r,sc,c)=>s.position.copy(c.position);}
// leaf geometry
function leafGeo(nu=220,nv=90){
  const g=new THREE.BufferGeometry();const pos=[],uv=[],idx=[];const p=V3();
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv*2-1;leafPos(u,v,p);pos.push(p.x,p.y,p.z);uv.push(u,v);}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}
const LG=leafGeo();
const leafMat=(defocus,tint)=>new THREE.ShaderMaterial({uniforms:{...U,uDef:{value:defocus},uTint:{value:tint}},side:THREE.DoubleSide,
  vertexShader:`varying vec2 vUv;varying vec3 vW,vN;void main(){vUv=uv;vW=(modelMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`${NOISE}${ENV_A}uniform float uDef;uniform vec3 uTint;varying vec2 vUv;varying vec3 vW,vN;
  void main(){
    float u=vUv.x,av=abs(vUv.y);
    vec3 V=normalize(cameraPosition-vW);vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
    // veins
    float mid=1.-smoothstep(.010,.032,av*(1.+u));
    float ph=u*13.-av*1.7-.15*sin(av*6.);float fd=min(fract(ph),1.-fract(ph));
    float lat=(1.-smoothstep(.012,.05,fd/(1.15-av)))*smoothstep(.98,.6,av)*smoothstep(.03,.1,u);
    float ter=1.-smoothstep(.0,.07,vor3(vec3(u*95.,vUv.y*42.,1.3)));
    float cells=vor3(vec3(u*260.,vUv.y*120.,4.1));
    float vein=max(mid,max(lat*.85,ter*.35));
    // micro bumps for the waxy sheen
    vec3 bp=vW*1.6;float e=.05;float b0=fbm3l(bp);vec3 gb=vec3(fbm3l(bp+vec3(e,0,0))-b0,fbm3l(bp+vec3(0,e,0))-b0,fbm3l(bp+vec3(0,0,e))-b0)/e;
    vec3 Nb=normalize(N-gb*.06-N*0.);
    float nn=fbm3(vec3(u*7.,vUv.y*5.,2.));
    vec3 base=mix(vec3(.025,.10,.012),vec3(.09,.22,.025),nn)*uTint;
    base=mix(base,vec3(.20,.32,.06),vein*.5);
    base*=.85+.3*smoothstep(.0,.25,cells);
    base=mix(base,vec3(.32,.30,.05),smoothstep(.9,1.,av)*.6);
    float dif=max(dot(Nb,uSun),0.);
    float tr=max(dot(-N,uSun),0.)*.65+.35*pow(max(dot(-V,uSun),0.),3.);
    vec3 trc=vec3(.55,.85,.10)*(1.-vein*.45)*(.75+.5*nn);
    vec3 sunc=vec3(1.3,1.0,.7)*2.4;
    vec3 col=base*(vec3(.16,.2,.25)*.9+sunc*dif*.7)+trc*sunc*tr*.22;
    vec3 R=reflect(-V,Nb);
    float F=.04+.96*pow(1.-max(dot(N,V),0.),5.);
    col+=envA(R)*F*.5;
    col+=sunc*pow(max(dot(R,uSun),0.),120.)*1.5*(.5+nn);
    col*=.82+.18*smoothstep(0.,.3,cells);
    vec3 dir=normalize(vW-cameraPosition);
    col=mix(col,envA(dir)*.65+col*.15,uDef);
    gl_FragColor=vec4(col,1.);}`});
const leaf=new THREE.Mesh(LG,leafMat(0,V3(1,1,1)));scene.add(leaf);
// background leaves (pre-defocused: low contrast, atmospheric)
{const r=rng(11);[[-40,30,-160,0.5],[160,-60,-210,0.62],[60,40,-330,0.74],[-120,-30,-260,0.7],[260,30,-300,0.7],[10,-90,-200,0.62],[-180,60,-90,0.6],[120,70,-420,0.8],[260,-20,-520,0.86]].forEach(([x,y,z,d],i)=>{
  const m=new THREE.Mesh(LG,leafMat(d,V3(.8+r()*.4,.9+r()*.3,.7)));m.position.set(x,y,z);m.rotation.set((r()-.5)*1.2,r()*6.28,(r()-.5)*.8);m.scale.setScalar(0.9+r()*1.3);scene.add(m);});}
// stem
{const c=new THREE.CatmullRomCurve3([V3(-40,10,8),V3(-18,4,3),V3(0,0.5,0)]);const g=new THREE.TubeGeometry(c,40,1.3,12);
 const m=new THREE.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 vW,vN;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`uniform vec3 uSun;varying vec3 vW,vN;void main(){float d=max(dot(normalize(vN),uSun),0.);gl_FragColor=vec4(vec3(.08,.16,.03)*(.4+d*2.)+vec3(.3,.4,.1)*pow(1.-abs(dot(normalize(vN),normalize(cameraPosition-vW))),3.),1.);}`});
 scene.add(new THREE.Mesh(g,m));}
// ---- drops: shared refractive water shader ----
const DROP_FS=`${NOISE}${ENV_A}uniform vec3 uC;uniform float uR,uInner;varying vec3 vW,vN;
  void main(){
    vec3 V=normalize(vW-cameraPosition);vec3 N=normalize(vN);
    float c=max(dot(-V,N),0.);float F=.02+.98*pow(1.-c,5.);
    vec3 d2=refract(V,N,1./1.333);
    // second interface on the (approximate) sphere
    vec3 P=vW-uC;float tt=-2.*dot(P,d2);vec3 Q=P+d2*tt;vec3 nQ=normalize(Q);
    vec3 d3=refract(d2,-nQ,1.333);if(dot(d3,d3)<.01)d3=reflect(d2,-nQ);
    vec3 col=envA(d3)*vec3(.62,.78,.80);
    // world inside: a tiny galaxy swirl waiting at the centre
    vec3 m=P+d2*clamp(-dot(P,d2),0.,tt);float rr=length(m)/uR;
    vec3 ax=normalize(vec3(.3,1.,.2));vec3 pr=m-ax*dot(m,ax);float ang=atan(pr.z,pr.x);
    float sp=.5+.5*sin(ang*2.+log(max(length(pr)/uR,.01))*7.-uInner*2.);
    float gal=exp(-rr*rr*14.)*(.6+.8*sp)+exp(-rr*rr*120.)*2.;
    col=mix(col,col*.35,smoothstep(.9,.2,rr)*uInner*.35);col+=vec3(.45,.75,1.5)*gal*uInner;
    col+=envA(reflect(V,N))*F;
    vec3 Rf=reflect(V,N);col+=vec3(1.,.9,.8)*pow(max(dot(Rf,uSun),0.),1600.)*200.;
    col+=vec3(1.,.85,.6)*pow(max(dot(d3,uSun),0.),60.)*3.;
    gl_FragColor=vec4(col,1.);}`;
const tip=leafPos(1,0);const DR=4.4;const DC=tip.clone().add(V3(0.6,-DR*0.92,0));
const dropU={...U,uC:{value:DC},uR:{value:DR},uInner:{value:0.2}};
{const g=new THREE.SphereGeometry(DR,160,120);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const k=y/DR;// pull the top towards the leaf tip (neck), sag the bottom
   const neck=ss(0.35,1,k);x*=1-0.55*neck;z*=1-0.55*neck;y=y*(1+0.18*neck)+(k<0?-0.06*DR*k*k:0);p.setXYZ(i,x,y,z);}
 g.computeVertexNormals();
 const m=new THREE.ShaderMaterial({uniforms:dropU,vertexShader:`varying vec3 vW,vN;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,fragmentShader:DROP_FS});
 const d=new THREE.Mesh(g,m);d.position.copy(DC);scene.add(d);}
// dew beads on the leaf (instanced, flattened)
{const r=rng(5);const N=240;const g=new THREE.SphereGeometry(1,24,16);
 const mats=[];const pos=V3(),pn=V3();
 const pts=[];for(let k=0;k<N*3&&pts.length<N;k++){const u=0.05+r()*0.9,v=(r()*2-1)*0.92;leafPos(u,v,pos);const s=(0.2+Math.pow(r(),3)*1.2);pts.push([pos.clone(),s]);}
 const mesh=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({uniforms:{...U},
   vertexShader:`varying vec3 vW,vN,vC;varying float vR;void main(){vec4 c=modelMatrix*instanceMatrix*vec4(0,0,0,1);vC=c.xyz;vR=length(instanceMatrix[0].xyz);vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix*instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
   fragmentShader:`${NOISE}${ENV_A}varying vec3 vW,vN,vC;varying float vR;void main(){vec3 V=normalize(vW-cameraPosition);vec3 N=normalize(vN);float c=max(dot(-V,N),0.);float F=.02+.98*pow(1.-c,5.);
     vec3 d2=refract(V,N,.75);vec3 col=envA(normalize(vec3(-d2.x,abs(d2.y)+.35,-d2.z)))*.35*vec3(.8,.95,.75);col+=envA(reflect(V,N))*F;col+=vec3(1.,.9,.8)*pow(max(dot(reflect(V,N),uSun),0.),900.)*120.;
     col+=vec3(1.,.85,.5)*pow(max(dot(d2,uSun),0.),30.)*1.5;gl_FragColor=vec4(col,1.);}`}),pts.length);
 const M=new THREE.Matrix4(),q=new THREE.Quaternion();
 pts.forEach(([p,s],i)=>{M.compose(p.clone().add(V3(0,s*0.15,0)),q,V3(s,s*0.55,s));mesh.setMatrixAt(i,M);});scene.add(mesh);}
// bokeh discs far behind
{const r=rng(21);const N=520;const g=new THREE.PlaneGeometry(1,1);const ig=new THREE.InstancedBufferGeometry();ig.index=g.index;ig.setAttribute('position',g.attributes.position);ig.setAttribute('uv',g.attributes.uv);
 const off=[],col=[],sz=[];
 for(let i=0;i<N;i++){const d=V3((r()-.5)*2.4,(r()-.35)*1.3,-1).normalize();d.applyAxisAngle(V3(0,1,0),(r()-.5)*1.2);const dist=500+r()*2600;const p=d.multiplyScalar(dist).add(V3(100,-20,0));
   off.push(p.x,p.y,p.z);const toSun=Math.max(0,d.clone().normalize().dot(SUN));const warm=r();
   const c=warm<0.6?V3(1.0,0.72,0.32):(warm<0.85?V3(0.55,0.85,0.25):V3(0.9,0.95,1.0));c.multiplyScalar((0.18+Math.pow(r(),2)*1.2)*(0.5+2.5*Math.pow(toSun,6)));col.push(c.x,c.y,c.z);sz.push(dist*(0.012+r()*0.05));}
 ig.setAttribute('aOff',new THREE.InstancedBufferAttribute(new Float32Array(off),3));ig.setAttribute('aCol',new THREE.InstancedBufferAttribute(new Float32Array(col),3));ig.setAttribute('aSz',new THREE.InstancedBufferAttribute(new Float32Array(sz),1));ig.instanceCount=N;
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:U,
  vertexShader:`attribute vec3 aOff,aCol;attribute float aSz;varying vec2 vUv;varying vec3 vC;void main(){vUv=uv*2.-1.;vC=aCol;vec4 mv=viewMatrix*vec4(aOff,1.);mv.xy+=position.xy*aSz;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec2 vUv;varying vec3 vC;void main(){float r=length(vUv);float a=1.-smoothstep(.86,1.,r);float rim=smoothstep(.6,.95,r)*.35+.75;gl_FragColor=vec4(vC*a*rim,1.);}`});
 const b=new THREE.Mesh(ig,m);b.frustumCulled=false;b.renderOrder=-5;scene.add(b);}
// pollen / dust motes in the light
const pollenU={...U};
{const r=rng(31);const N=5000;const pos=new Float32Array(N*3),ph=new Float32Array(N);
 for(let i=0;i<N;i++){pos[i*3]=-60+r()*240;pos[i*3+1]=-80+r()*120;pos[i*3+2]=-150+r()*210;ph[i]=r();}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aPh',new THREE.BufferAttribute(ph,1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:pollenU,
  vertexShader:`uniform float uT;uniform vec3 uSun;attribute float aPh;varying float vB;void main(){vec3 p=position+vec3(sin(uT*.3+aPh*40.)*2.,uT*(.8+aPh)*.6,cos(uT*.25+aPh*31.)*2.);
    vec4 mv=viewMatrix*vec4(p,1.);vec3 d=normalize(p-cameraPosition);vB=(.15+3.*pow(max(dot(d,uSun),0.),5.))*(.4+aPh);
    gl_PointSize=clamp(2.6*${(PH/1080).toFixed(3)}*(1.+aPh*2.)*120./-mv.z,0.,64.);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying float vB;void main(){vec2 c=gl_PointCoord*2.-1.;float a=exp(-dot(c,c)*3.5);gl_FragColor=vec4(vec3(1.,.85,.55)*vB*a,1.);}`});
 const pts=new THREE.Points(g,m);pts.frustumCulled=false;scene.add(pts);}

const camK=K([[0,70,8,34],[3,77,0,28],[5.5,86,-10,19],[7.2,96,-20,9],[8.15,DC.x+0.3,DC.y+0.4,DC.z+DR*1.05],[8.8,DC.x+0.2,DC.y+0.3,DC.z-DR*0.2]]);
const lookK=K([[0,DC.x-14,DC.y+6,DC.z],[3,DC.x-8,DC.y+3,DC.z],[6,DC.x-1,DC.y,DC.z],[8.8,DC.x,DC.y-0.3,DC.z-3]]);
chapters.push({name:'leaf',t0:0,t1:8.75,scene,style:0,
  cam:t=>{const pos=evalKnots(camK,t);const look=evalKnots(lookK,t);pos.y+=0.4*Math.sin(t*0.9);return {pos,look,fov:mix(34,46,ss(6.5,8.5,t)),roll:-0.05+0.03*Math.sin(t*0.5),near:0.05,far:6000,ca:mix(0.1,0.8,ss(7.5,8.6,t))};},
  update:t=>{U.uT.value=t;dropU.uInner.value=mix(0.25,1.6,ss(3,8.4,t));},
  look:t=>({exp:1.0,bloom:0.55,rad:0.6,thr:0.8,sat:1.12,g:[1.06,1.0,0.88]})});
