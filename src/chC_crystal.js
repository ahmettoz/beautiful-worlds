// ---------- Chapter C: crystal caves inside the seed ----------
const scene=new THREE.Scene();
const T0=18.2,T1=27.65;
const camK=K([[17.4,0,4,40],[18.2,0,0,0],[19.6,0,-6,-62],[21,17,-14,-130],[22.5,6,-28,-200],[24,-20,-34,-268],[25.4,-10,-50,-336],[26.6,5,-72,-398],[27.7,10,-98,-450],[28.5,12,-118,-490]]);
const camAt=t=>evalKnots(camK,t);
const NL=4;
const U={uT:{value:0},uLP:{value:Array.from({length:NL},()=>V3())},uLC:{value:[V3(0.2,0.9,1.4),V3(1.4,0.3,1.2),V3(1.5,1.0,0.35),V3(0.5,0.5,1.6)]},uOpen:{value:0}};
const FOGC='vec3(.012,.008,.03)';
// path samples with frames
const S=[];{const N=1400;for(let i=0;i<=N;i++){const t=T0-0.6+i/N*(T1+0.4-(T0-0.6));const p=camAt(t);const q=camAt(t+0.02);const T=q.sub(p).normalize();const n1=V3().crossVectors(T,V3(0,1,0)).normalize();const n2=V3().crossVectors(n1,T).normalize();S.push({t,p,T,n1,n2});}}
const radAt=t=>16+44*ss(26.0,27.8,t);
// crystal geometry: hex prism + pyramid tip, unit height along +y (0..1)
function crystalGeo(){const body=new THREE.CylinderGeometry(1,0.92,0.78,6,1,true);body.translate(0,0.39,0);const tip=new THREE.ConeGeometry(1,0.22,6,1,true);tip.translate(0,0.78+0.11,0);
  const g=mergeGeometries([body.toNonIndexed(),tip.toNonIndexed()]);return g;}
{const r=rng(41);const mats=[],tints=[];const g=crystalGeo();
 const pal=[V3(0.55,0.2,1.0),V3(0.15,0.75,1.0),V3(0.9,0.25,0.8),V3(0.3,0.4,1.0),V3(1.0,0.7,0.3)];
 for(const s of S){const R=radAt(s.t);const n=Math.round(14*(1-0.7*ss(26,27.6,s.t)));
   for(let k=0;k<n;k++){if(r()<0.35)continue;const a=r()*6.2832;const rad=V3().addScaledVector(s.n1,Math.cos(a)).addScaledVector(s.n2,Math.sin(a));
     const Rw=R*(0.95+0.25*r());const base=s.p.clone().addScaledVector(rad,Rw).addScaledVector(s.T,(r()-.5)*1.5);
     const dir=rad.clone().negate().addScaledVector(s.T,(r()-.5)*1.2).add(V3(r()-.5,r()-.5,r()-.5).multiplyScalar(0.9)).normalize();
     let Lc=2+Math.pow(r(),2.2)*13;const reach=Rw-7;const inward=-dir.dot(rad)*-1;const cosi=Math.max(0.2,dir.dot(rad.clone().negate()));Lc=Math.min(Lc,reach/cosi);if(Lc<1.2)continue;
     const w=Lc*(0.09+r()*0.1);
     const q=new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),dir);const twist=new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),r()*6.28);q.multiply(twist);
     mats.push(new THREE.Matrix4().compose(base.addScaledVector(dir,-Lc*0.15),q,V3(w,Lc,w)));
     const c=pal[Math.floor(Math.pow(r(),1.4)*pal.length)].clone();tints.push(c);}}
 const mat=new THREE.ShaderMaterial({uniforms:U,
  vertexShader:`attribute float aRnd;attribute vec3 aTint;varying vec3 vW,vL,vTint;varying float vR,vH;void main(){vL=position;vH=position.y;vR=aRnd;vTint=aTint;vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`${NOISE}uniform vec3 uLP[${NL}];uniform vec3 uLC[${NL}];uniform float uT;varying vec3 vW,vL,vTint;varying float vR,vH;
   void main(){vec3 cN=cross(dFdx(vW),dFdy(vW));vec3 N=length(cN)>1e-12?normalize(cN):vec3(0,1,0);vec3 V=normalize(cameraPosition-vW);if(dot(N,V)<0.)N=-N;float nv=max(dot(N,V),0.);float F=.04+.96*pow(1.-nv,5.);
     vec3 ip=vL*vec3(3.,.6,3.)+vR*17.;vec3 pv=ip-normalize(V)*.35;float inner=fbm3(pv*2.2);float inc=smoothstep(.55,.75,fbm3(ip*4.+V*.6));
     float h=vH;float deep=pow(inner,3.);float rr=length(vL.xz-(-V.xz)*.25);float core=exp(-rr*rr*6.);float fid=floor(fract(atan(vL.x,vL.z)/6.2832)*6.)+(vH>.78?7.:0.);float fr=hash12(vec2(fid*1.37,vR*91.7));vec3 col=vTint*(.006+.07*deep*(1.-nv*.6)+.32*core*(.15+h*h)*(.5+inner)+.4*pow(h,24.)+.30*pow(fr,7.)*(.4+inner))+vTint*inc*.03;
     float bands=smoothstep(.45,.5,abs(fract(vH*7.+inner*.6)-.5));col+=vTint*bands*.015;
     for(int i=0;i<${NL};i++){vec3 lv=uLP[i]-vW;float d=length(lv);lv/=d;float at=1./(1.+d*d*.03);
       vec3 Rf=reflect(-V,N);col+=uLC[i]*(pow(max(dot(Rf,lv),0.),120.)*1.2+pow(max(dot(Rf,lv),0.),16.)*.04)*at*1.5;
       col+=uLC[i]*vTint*max(dot(N,lv),0.)*at*.04;
       col+=uLC[i]*vTint*pow(max(dot(-V,lv),0.),30.)*at*.3*(1.-nv)*(.3+inner);}
     col+=vTint*F*.08;col=min(col,vec3(2.5));
     float d=length(cameraPosition-vW);col=mix(${FOGC},col,exp(-d*.016));
     gl_FragColor=vec4(col,1.);}`});
 scene.add(instMesh(g,mats,mat,tints));}
// cave wall (rock with mineral glints)
{const pts=S.filter((s,i)=>i%10===0).map(s=>s.p);const curve=new THREE.CatmullRomCurve3(pts);const g=new THREE.TubeGeometry(curve,700,1,40,false);
 // scale radius per segment
 const p=g.attributes.position;const tmp=V3();
 for(let i=0;i<p.count;i++){const seg=Math.floor(i/41);const u=seg/700;const c=curve.getPointAt(Math.min(1,u));tmp.set(p.getX(i),p.getY(i),p.getZ(i)).sub(c);const t=T0-0.6+u*(T1+0.4-(T0-0.6));const R=radAt(t)*1.12+3*Math.sin(i*0.37)*0;tmp.multiplyScalar(R);p.setXYZ(i,c.x+tmp.x,c.y+tmp.y,c.z+tmp.z);}
 g.computeVertexNormals();
 const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,vertexShader:`${NOISE}varying vec3 vW;void main(){vec3 p=position;vW=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`${NOISE}uniform vec3 uLP[${NL}];uniform vec3 uLC[${NL}];uniform float uOpen;varying vec3 vW;void main(){vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));vec3 V=normalize(cameraPosition-vW);if(dot(N,V)<0.)N=-N;
   float n=fbm3(vW*.12);float g=pow(hash13(floor(vW*2.)),40.);vec3 col=vec3(.05,.03,.08)*(.4+n)+vec3(.5,.4,1.)*g*.6;
   for(int i=0;i<${NL};i++){vec3 lv=uLP[i]-vW;float d=length(lv);col+=uLC[i]*vec3(.06,.04,.08)*max(dot(N,lv/d),0.)/(1.+d*d*.006)*3.;}
   float d=length(cameraPosition-vW);col=mix(${FOGC},col,exp(-d*.016));gl_FragColor=vec4(col*(1.-uOpen),1.);}`});
 const w=new THREE.Mesh(g,m);w.frustumCulled=false;scene.add(w);}
// light wisps travelling with us
const wispU={...U};
const wisp=billboards(new Array(NL*3).fill(0),[0.2,0.9,1.4,1.4,0.3,1.2,1.5,1.0,0.35,0.5,0.5,1.6],[3.5,3.5,3.5,3.5],wispU,{fs:`float r=length(vUv);float a=exp(-r*r*18.)*.6+exp(-r*r*3.)*.05;gl_FragColor=vec4(vC*a,1.);`});
scene.add(wisp);
const wispPos=t=>[0,1,2,3].map(i=>{const tt=t+0.9+i*0.55+0.25*Math.sin(t*0.7+i);const s=camAt(tt+1.2);const ph=t*0.9+i*1.7;return s.add(V3(Math.cos(ph)*4,Math.sin(ph*1.3)*3,0));});
// floating sparkle dust
{const r=rng(43);const pos=[],col=[],sz=[];for(let i=0;i<30000;i++){const s=S[Math.floor(r()*S.length)];const a=r()*6.28,rr=Math.sqrt(r())*radAt(s.t);const p=s.p.clone().addScaledVector(s.n1,Math.cos(a)*rr).addScaledVector(s.n2,Math.sin(a)*rr);pos.push(p.x,p.y,p.z);
  const k=r();const c=k<.5?[.6,.5,1.2]:k<.8?[.3,.9,1.2]:[1.2,.8,.4];const b=.15+Math.pow(r(),6)*2.5;col.push(c[0]*b,c[1]*b,c[2]*b);sz.push(0.05+r()*0.08);}
 scene.add(softPoints(pos,col,sz,U,{fog:0.022,motion:'vec3(sin(uT*.5+aPh*30.)*.6,cos(uT*.4+aPh*20.)*.6,0.)',boost:'(.5+.5*sin(uT*3.+aPh*60.))'}));}
// distant glow beyond the exit (the abyss that waits)
{scene.add(billboards([12,-150,-560, -40,-170,-620, 50,-130,-640],[0.2,0.5,1.2, 0.6,0.2,1.0, 0.1,0.9,0.9],[220,180,160],U,{fs:`uniform float uOpen;float a=exp(-dot(vUv,vUv)*5.);gl_FragColor=vec4(vC*a*.25*uOpen,1.);`}));}
// a faint backdrop
{const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`${NOISE}varying vec3 vW;void main(){vec3 d=normalize(vW-cameraPosition);gl_FragColor=vec4(${FOGC}+vec3(.0,.02,.06)*fbm3l(d*3.),1.);}`});
 const s=new THREE.Mesh(new THREE.SphereGeometry(3000,32,16),m);s.renderOrder=-10;s.frustumCulled=false;s.onBeforeRender=(r,sc,c)=>s.position.copy(c.position);scene.add(s);}

scene.children.forEach(o=>{if(o.material&&o.material.fragmentShader&&o.material.fragmentShader.includes('uniform float uOpen;float a')){o.material.fragmentShader=o.material.fragmentShader.replace('uniform float uT;','uniform float uT;uniform float uOpen;').replace('uniform float uOpen;float a','float a');}});
chapters.push({name:'crystal',t0:T0,t1:T1,scene,style:0,
  cam:t=>{const pos=camAt(t);const look=camAt(t+0.8);const a=camAt(t-0.4),b=camAt(t+0.4);const lat=(b.x-2*pos.x+a.x);
    return {pos,look,fov:mix(62,54,ss(T0,21,t)),roll:clamp(-lat*0.05,-0.45,0.45)+0.1*Math.sin(t*0.6),near:0.2,far:4000,ca:0.3};},
  update:t=>{U.uT.value=t;const W=wispPos(t);const a=wisp.geometry.attributes.aOff;W.forEach((p,i)=>{U.uLP.value[i].copy(p);a.setXYZ(i,p.x,p.y,p.z);});a.needsUpdate=true;U.uOpen.value=ss(25.6,27.6,t)*0.7;},
  look:t=>({exp:1.0,bloom:0.65,rad:0.45,thr:0.65,sat:1.2,g:[1.0,0.96,1.08]})});
