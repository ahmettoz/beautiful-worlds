// ---------- Chapter D: the abyss of living light ----------
const scene=new THREE.Scene();
const T0=27.1,T1=37.75;
const camK=K([[26.4,0,8,40],[27.1,0,0,0],[29,2,-10,-72],[31,16,-28,-150],[33,0,-58,-222],[34.8,-12,-104,-272],[36.4,-6,-168,-294],[37.8,0,-236,-302],[38.6,0,-290,-305]]);
const camAt=t=>evalKnots(camK,t);
const SW=V3(0,-430,-308);
const U={uT:{value:0},uTrail:{value:Array.from({length:8},()=>V3())}};
const FOG=0.0062;
const PATH=[];for(let i=0;i<=300;i++)PATH.push(camAt(T0+i/300*(T1-T0)));
const nearPath=p=>{let m=1e9;for(const q of PATH){const d=q.distanceToSquared(p);if(d<m)m=d;}return Math.sqrt(m);};
// backdrop
{const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`${NOISE}varying vec3 vW;void main(){vec3 d=normalize(vW-cameraPosition);vec3 c=mix(vec3(.0,.0,.006),vec3(.0,.025,.06),smoothstep(-.2,1.,d.y));c+=vec3(.0,.012,.03)*fbm3l(d*4.);gl_FragColor=vec4(c,1.);}`});
 const s=new THREE.Mesh(new THREE.SphereGeometry(3000,32,16),m);s.renderOrder=-10;s.frustumCulled=false;s.onBeforeRender=(r,sc,c)=>s.position.copy(c.position);scene.add(s);}
// --- jellyfish ---
const jel=[];{const r=rng(51);
  const hero=[[V3(18,-22,-118),9,0.0],[V3(-30,-62,-205),30,0.5],[V3(20,-112,-262),7,0.3],[V3(-14,-40,-160),5,0.8]];
  hero.forEach(h=>jel.push(h));
  let g=0;while(jel.length<90&&g++<5000){const s=PATH[Math.floor(r()*PATH.length)];const p=s.clone().add(V3((r()-.5)*2,(r()-.5)*1.4,(r()-.5)*2).normalize().multiplyScalar(14+r()*150));
    const sc=1.5+Math.pow(r(),2.5)*9;if(nearPath(p)<sc*2.2+6)continue;jel.push([p,sc,r()]);}}
const jelCol=[V3(0.25,0.85,1.3),V3(1.2,0.35,1.1),V3(0.6,0.4,1.4),V3(1.3,0.7,0.3),V3(0.3,1.2,0.8)];
{ // bells
  const prof=[];for(let i=0;i<=40;i++){const a=i/40;const ang=a*Math.PI*0.56;prof.push(new THREE.Vector2(Math.sin(ang)*(1+0.12*Math.pow(a,4)),Math.cos(ang)*0.85-0.08*Math.pow(a,6)));}
  const g=new THREE.LatheGeometry(prof,96);
  const mats=[],tints=[];jel.forEach(([p,s,k],i)=>{const tilt=V3((rng(i)()-.5)*0.5,0,(rng(i+99)()-.5)*0.5);mats.push(TRS(p,tilt,V3(s,s,s)));tints.push(jelCol[i%jelCol.length]);});
  const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
   vertexShader:`attribute float aRnd;attribute vec3 aTint;uniform float uT;varying vec3 vW,vN,vL,vTint;varying float vR,vP,vS;
    void main(){vS=length(instanceMatrix[0].xyz);vR=aRnd;vTint=aTint;float ph=uT*(1.1+aRnd*.6)+aRnd*6.28;float pu=pow(.5+.5*sin(ph),3.);vP=pu;
      vec3 p=position;float a=1.-p.y/.85;p.xz*=1.-.16*pu*smoothstep(.2,1.,a);p.y*=1.+.12*pu;vL=position;
      vW=(modelMatrix*instanceMatrix*vec4(p,1.)).xyz;vN=normalize(mat3(modelMatrix*instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
   fragmentShader:`${NOISE}varying vec3 vW,vN,vL,vTint;varying float vR,vP,vS;void main(){vec3 V=normalize(cameraPosition-vW);vec3 N=normalize(vN);float nv=abs(dot(N,V));float F=pow(1.-nv,2.5);
     float ang=atan(vL.z,vL.x);float a=1.-vL.y/.85;
     float canals=pow(abs(cos(ang*8.)),40.)*smoothstep(.1,.5,a);
     float gon=exp(-pow((length(vL.xz)-.35)*9.,2.))*pow(abs(cos(ang*2.)),6.)*smoothstep(.0,.3,vL.y);
     float rim=smoothstep(.9,1.,a);float dots=rim*smoothstep(.7,.9,abs(cos(ang*48.)));
     float tex=fbm3l(vL*6.+vR*9.);
     vec3 col=vTint*(F*.9+canals*.5+gon*1.6+dots*2.+rim*.3+.03+tex*.05)*(1.+vP*.5);
     float d=length(cameraPosition-vW);col*=exp(-d*${FOG})*smoothstep(.5,4.,d)*mix(1.,.3,smoothstep(8.,30.,vS));gl_FragColor=vec4(col,1.);}`});
  scene.add(instMesh(g,mats,m,tints));}
{ // tentacles + oral arms: thin ribbons hanging below the bell rim
  const nT=18,seg=48;const pos=[],uv=[],idx=[];let base=0;
  for(let k=0;k<nT+4;k++){const oral=k>=nT;const a=(oral?(k-nT)/4:k/nT)*6.2832+(oral?0.4:0);const rr=oral?0.12:0.98;const len=oral?2.6:4.5+(k%3)*1.5;const w=oral?0.16:0.022;
    for(const rot of [0,Math.PI/2]){for(let i=0;i<=seg;i++){const v=i/seg;const y=-v*len;const cx=Math.cos(a)*rr,cz=Math.sin(a)*rr;const ox=Math.cos(a+rot)*w,oz=Math.sin(a+rot)*w;
        pos.push(cx-ox,y,cz-oz, cx+ox,y,cz+oz);uv.push(0,v,1,v);}
      for(let i=0;i<seg;i++){const q=base+i*2;idx.push(q,q+1,q+2,q+1,q+3,q+2);}base+=(seg+1)*2;}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const mats=[],tints=[];jel.forEach(([p,s,k],i)=>{mats.push(TRS(p.clone().add(V3(0,-0.02*s,0)),V3(0,0,0),V3(s,s,s)));tints.push(jelCol[i%jelCol.length]);});
  const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
   vertexShader:`attribute float aRnd;attribute vec3 aTint;uniform float uT;varying vec2 vUv;varying vec3 vTint;varying float vF,vR;
    void main(){vUv=uv;vTint=aTint;vR=aRnd;vec3 p=position;float v=uv.y;float ph=uT*(1.1+aRnd*.6)+aRnd*6.28;
      p.x+=sin(v*7.-uT*1.6+aRnd*9.+p.z*3.)*.35*v;p.z+=cos(v*6.-uT*1.3+aRnd*5.+p.x*3.)*.35*v;p.y*=1.-.1*pow(.5+.5*sin(ph-1.),3.);
      vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vec4 mv=viewMatrix*w;vF=exp(-(-mv.z)*${FOG})*smoothstep(.5,4.,-mv.z);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`${NOISE}uniform float uT;varying vec2 vUv;varying vec3 vTint;varying float vF,vR;void main(){float x=abs(vUv.x-.5)*2.;float a=(1.-x*x)*(1.-vUv.y)*(.6+.4*sin(vUv.y*60.-uT*4.+vR*20.));
     float sp=pow(hash12(floor(vec2(vUv.y*40.,vR*99.))),30.)*.8*smoothstep(.3,.0,x);gl_FragColor=vec4(vTint*(a*.35+sp*(1.-vUv.y))*vF,1.);}`});
  scene.add(instMesh(g,mats,m,tints));}
{ // comb jellies with travelling rainbow rows
  const r=rng(53);const mats=[];let g0=0;while(mats.length<40&&g0++<3000){const s=PATH[Math.floor(r()*PATH.length)];const p=s.clone().add(V3((r()-.5),(r()-.5),(r()-.5)).normalize().multiplyScalar(10+r()*110));const sc=1+r()*3;if(nearPath(p)<sc*2+5)continue;mats.push(TRS(p,V3(r()*0.8,r()*6,r()*0.8),V3(sc,sc*1.7,sc)));}
  const g=new THREE.SphereGeometry(1,64,48);
  const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
   vertexShader:`attribute float aRnd;varying vec3 vW,vN,vL;varying float vR;void main(){vL=position;vR=aRnd;vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix*instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
   fragmentShader:`${NOISE}uniform float uT;varying vec3 vW,vN,vL;varying float vR;void main(){vec3 V=normalize(cameraPosition-vW);vec3 N=normalize(vN);float F=pow(1.-abs(dot(N,V)),2.5);
     float ang=atan(vL.z,vL.x);float row=pow(abs(cos(ang*4.)),60.)*smoothstep(.95,.5,abs(vL.y));
     vec3 rb=pal(vL.y*2.5-uT*1.8+ang*.3+vR*5.,vec3(.5),vec3(.5),vec3(1.),vec3(.0,.33,.67));
     float comb=smoothstep(.3,.9,sin(vL.y*40.-uT*9.));vec3 col=vec3(.3,.5,.9)*F*.35+rb*row*(.4+1.4*comb);
     float d=length(cameraPosition-vW);col*=exp(-d*${FOG})*smoothstep(.5,3.,d);gl_FragColor=vec4(col,1.);}`});
  scene.add(instMesh(g,mats,m));}
{ // siphonophore chains: long glowing spirals of beads
  const mats=[],tints=[];[[V3(-26,20,-60),V3(0.15,-1,-0.4),260],[V3(40,-10,-170),V3(-0.3,-1,0.2),300],[V3(-40,-90,-240),V3(0.4,-1,0.1),240]].forEach(([o,d,n],c)=>{d.normalize();const s1=V3().crossVectors(d,V3(1,0,0)).normalize(),s2=V3().crossVectors(d,s1);
    for(let i=0;i<n;i++){const a=i*0.42;const p=o.clone().addScaledVector(d,i*0.55).addScaledVector(s1,Math.cos(a)*1.4*(1+i/n)).addScaledVector(s2,Math.sin(a)*1.4*(1+i/n));const s=0.32+0.25*Math.sin(i*0.7)**2;mats.push(TRS(p,V3(0,0,0),V3(s,s,s)));tints.push(c===1?V3(1.3,0.5,0.9):V3(0.3,0.9,1.4));}});
  const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   vertexShader:`attribute float aRnd;attribute vec3 aTint;uniform float uT;varying vec3 vW,vN,vTint;varying float vB;void main(){vTint=aTint;vB=.5+.5*sin(uT*3.-float(gl_InstanceID)*.15);vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
   fragmentShader:`varying vec3 vW,vN,vTint;varying float vB;void main(){vec3 V=normalize(cameraPosition-vW);float F=pow(1.-abs(dot(normalize(vN),V)),2.);float d=length(cameraPosition-vW);gl_FragColor=vec4(vTint*(F*.8+.15+vB*.6)*exp(-d*${FOG}),1.);}`});
  scene.add(instMesh(new THREE.SphereGeometry(1,20,14),mats,m,tints));}
// bioluminescent plankton that lights up where we pass
{const r=rng(55);const pos=[],col=[],sz=[];for(let i=0;i<70000;i++){const s=PATH[Math.floor(r()*PATH.length)];pos.push(s.x+(r()-.5)*120,s.y+(r()-.5)*90,s.z+(r()-.5)*120);const k=r();const c=k<.75?[.2,.7,1.3]:[.3,1.2,.8];col.push(...c);sz.push(0.04+r()*0.06);}
 scene.add(softPoints(pos,col,sz,U,{fog:FOG,motion:'vec3(sin(uT*.3+aPh*40.)*.8,cos(uT*.25+aPh*30.)*.8,0.)',
   boost:'(.05+.25*pow(aPh,20.)+trailGlow(p))',maxPx:24}));}
// the swirl waiting below: plankton arranged like a galaxy
const swU={...U};
{const r=rng(57);const pos=[],col=[],sz=[];for(let i=0;i<26000;i++){const arm=Math.floor(r()*2);const rr=Math.pow(r(),0.7)*190;const a=arm*Math.PI+Math.log(1+rr/18)*2.4+(r()-.5)*0.5*(1+rr/120);
  const h=(r()-.5)*6*Math.exp(-rr/80);pos.push(SW.x+Math.cos(a)*rr,SW.y+h,SW.z+Math.sin(a)*rr);const warm=Math.exp(-rr/35);const c=[0.6+warm*1.0,0.7+warm*0.5,1.1-warm*0.3];const b=0.12+Math.pow(r(),6)*2.5;col.push(c[0]*b,c[1]*b,c[2]*b);sz.push(0.5+r()*0.9);}
 for(let i=0;i<3000;i++){const rr=Math.pow(r(),2)*30;const a=r()*6.28;pos.push(SW.x+Math.cos(a)*rr,SW.y+(r()-.5)*8*Math.exp(-rr/15),SW.z+Math.sin(a)*rr);col.push(2,1.5,0.9);sz.push(0.5);}
 const p=softPoints(pos,col,sz,swU,{fog:0.0015,motion:'vec3(0.)',maxPx:20});
 p.material.vertexShader=p.material.vertexShader.replace('vec3 p=position+vec3(0.);',`vec3 q=position-vec3(${SW.x},${SW.y},${SW.z});float an=-uT*.12;q.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*q.xz;vec3 p=q+vec3(${SW.x},${SW.y},${SW.z});`);
 scene.add(p);
 {const o=[],c=[],z=[];const rr2=rng(58);for(let i=0;i<260;i++){const arm=i%2;const rr=8+rr2()*180;const a=arm*Math.PI+Math.log(1+rr/18)*2.4;o.push(SW.x+Math.cos(a)*rr,SW.y,SW.z+Math.sin(a)*rr);c.push(0.03,0.05,0.12);z.push(25+rr2()*40);}scene.add(billboards(o,c,z,swU,{fs:`float a=exp(-dot(vUv,vUv)*3.5);gl_FragColor=vec4(vC*a,1.);`}));}
 scene.add(billboards([SW.x,SW.y,SW.z],[1.4,1.0,0.7],[140],swU,{fs:`float a=exp(-dot(vUv,vUv)*9.);gl_FragColor=vec4(vC*a*.6,1.);`}));}
// trailGlow: inject the helper into the plankton shader
scene.traverse(o=>{if(o.isPoints&&o.material.vertexShader.includes('trailGlow')){o.material.vertexShader=o.material.vertexShader.replace('void main(){',
  `uniform vec3 uTrail[8];float trailGlow(vec3 p){float g=0.;for(int i=0;i<8;i++){vec3 d=p-uTrail[i];g+=exp(-dot(d,d)*.02)*(1.-float(i)/8.);}return g*1.4;}\nvoid main(){`);}});

chapters.push({name:'abyss',t0:T0,t1:T1,scene,style:1,
  cam:t=>{const pos=camAt(t);const look=camAt(t+0.8);look.lerp(SW,ss(35.6,37.2,t));const a=camAt(t-0.4),b=camAt(t+0.4);const lat=(b.x-2*pos.x+a.x);
    return {pos,look,up:V3(0,1,0).lerp(V3(0,0,-1),ss(35.8,37.4,t)).normalize(),fov:mix(56,50,ss(35,37.7,t)),roll:clamp(-lat*0.04,-0.35,0.35)+0.05*Math.sin(t*0.5),near:0.2,far:4000,ca:0.3};},
  update:t=>{U.uT.value=t;U.uTrail.value.forEach((v,i)=>v.copy(camAt(t-0.05-i*0.2)).add(V3(0,-1.5,0)));},
  look:t=>({exp:1.15,bloom:0.85,rad:0.6,thr:0.45,sat:1.2,g:[0.98,1.0,1.08]})});
