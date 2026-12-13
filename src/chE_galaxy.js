// ---------- Chapter E: the galaxy at the bottom of everything ----------
const scene=new THREE.Scene();
const T0=37.2,T1=48.01;
const camK=K([[36.6,0,880,40],[37.2,0,760,40],[39,90,520,150],[41,250,230,260],[42.8,330,46,120],[44.3,210,14,-60],[45.4,80,6,-38],[46.5,6,1.5,-4],[47.2,0,0,0]]);
const camAt=t=>evalKnots(camK,t);
const U={uT:{value:0},uCore:{value:0}};
const r=rng(71);
// background sky
{const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`${NOISE}varying vec3 vW;void main(){vec3 d=normalize(vW-cameraPosition);vec3 c=vec3(.002,.002,.006)+vec3(.02,.01,.04)*pow(fbm3(d*2.5),3.)*2.+vec3(.0,.015,.03)*pow(fbm3(d*4.+5.),4.)*3.;
   vec3 g=floor(d*420.);float s=pow(hash13(g),300.)*3.;c+=vec3(.9,.95,1.)*s;gl_FragColor=vec4(c,1.);}`});
 const s=new THREE.Mesh(new THREE.SphereGeometry(5000,64,32),m);s.renderOrder=-10;s.frustumCulled=false;s.onBeforeRender=(rr,sc,c)=>s.position.copy(c.position);scene.add(s);}
// stars of the disc
const ARMS=4;const armAng=(rr,k)=>k*Math.PI*2/ARMS+Math.log(1+rr/40)*2.1;
const ROT='uT*.02';
function spin(vs){return vs.replace(/vec3 p=position\+([^;]*);/,`vec3 p=position+$1;{float an=-${ROT}*(1.2-0.5*smoothstep(0.,800.,length(position.xz)));p.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*p.xz;}`);}
{const pos=[],col=[],sz=[];const N=320000;
 for(let i=0;i<N;i++){const inArm=r()<0.72;let rr=-Math.log(1-r()*0.995)*260;if(rr>1100)rr=r()*1100;const k=Math.floor(r()*ARMS);
   let a=inArm?armAng(rr,k)+(r()-.5)*(0.25+0.25*Math.exp(-rr/200))+(r()-.5)*0.25*r():r()*6.2832;
   const th=(r()-.5)*2*(6+30*Math.exp(-rr/120))*(inArm?0.6:1);const p=[Math.cos(a)*rr,th,Math.sin(a)*rr];pos.push(...p);
   const warm=Math.exp(-rr/180);const b=(0.05+Math.pow(r(),6)*1.6)*(inArm?1:0.5);
   let c=inArm&&r()<0.6?[0.55,0.75,1.25]:[1.1,0.92,0.7];c=c.map((v,j)=>v*(1-warm)+[1.4,1.0,0.6][j]*warm);col.push(c[0]*b,c[1]*b,c[2]*b);sz.push(0.35+Math.pow(r(),3)*1.4);}
 const p=softPoints(pos,col,sz,U,{fog:0.0,maxPx:16,shape:'exp(-dot(c,c)*4.)+exp(-dot(c,c)*40.)*2.'});p.material.vertexShader=spin(p.material.vertexShader);scene.add(p);}
// glowing star-forming knots and arm haze
{const off=[],col=[],sz=[];for(let i=0;i<1400;i++){const rr=120+r()*900;const k=Math.floor(r()*ARMS);const a=armAng(rr,k)+(r()-.5)*0.18;off.push(Math.cos(a)*rr,(r()-.5)*8,Math.sin(a)*rr);
   const pink=r()<0.45;const c=pink?[1.3,0.35,0.6]:[0.35,0.55,1.2];const b=0.015+r()*0.05;col.push(c[0]*b,c[1]*b,c[2]*b);sz.push(pink?8+r()*26:30+r()*90);}
 const b=billboards(off,col,sz,U,{rot:true,fs:`float a=exp(-dot(vUv,vUv)*3.5)*(.5+.8*fbm3l(vec3(vUv*2.,vR*20.)));gl_FragColor=vec4(vC*a,1.);`});
 b.material.vertexShader=b.material.vertexShader.replace('vec4 mv=viewMatrix*vec4(aOff,1.);',`vec3 P=aOff;{float an=-${ROT}*(1.2-0.5*smoothstep(0.,800.,length(P.xz)));P.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*P.xz;}vec4 mv=viewMatrix*vec4(P,1.);`);scene.add(b);}
// dust lanes (darken what is behind them)
{const off=[],col=[],sz=[];for(let i=0;i<1800;i++){const rr=80+r()*850;const k=Math.floor(r()*ARMS);const a=armAng(rr,k)-0.16-(r())*0.1;off.push(Math.cos(a)*rr,(r()-.5)*5,Math.sin(a)*rr);col.push(0.06,0.04,0.03);sz.push(20+r()*55);}
 const b=billboards(off,col,sz,U,{blending:THREE.NormalBlending,order:2,rot:true,fs:`float a=exp(-dot(vUv,vUv)*3.)*smoothstep(.35,.75,fbm3l(vec3(vUv*2.5,vR*30.)))*.55;gl_FragColor=vec4(vC,a);`});
 b.material.vertexShader=b.material.vertexShader.replace('vec4 mv=viewMatrix*vec4(aOff,1.);',`vec3 P=aOff;{float an=-${ROT}*(1.2-0.5*smoothstep(0.,800.,length(P.xz)));P.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*P.xz;}vec4 mv=viewMatrix*vec4(P,1.);`);scene.add(b);}
// the core
const core=billboards([0,0,0,0,0,0],[0.35,0.26,0.16,1.0,0.9,0.75],[300,60],U,{order:3,fs:`float r2=dot(vUv,vUv);float a=exp(-r2*5.)*.55+exp(-r2*40.)*1.2;gl_FragColor=vec4(vC*a,1.);`});scene.add(core);
const flash=billboards([0,0,0],[1,0.95,0.9],[30],U,{order:4,fs:`uniform float uCore;float a=exp(-dot(vUv,vUv)*3.);gl_FragColor=vec4(vC*a*uCore*30.,1.);`});
flash.material.fragmentShader=flash.material.fragmentShader.replace('uniform float uT;','uniform float uT;uniform float uCore;').replace('uniform float uCore;float a','float a');scene.add(flash);

chapters.push({name:'galaxy',t0:T0,t1:T1,scene,style:1,
  cam:t=>{const pos=camAt(t);const look=V3(0,0,0).lerp(camAt(t+0.9).multiplyScalar(1),0.35*ss(40,43,t)*(1-ss(44.5,45.8,t)));
    const up=V3(0,0,-1).lerp(V3(0,1,0),ss(38.5,42,t)).normalize();
    const a=camAt(t-0.4),b=camAt(t+0.4);const lat=(b.x-2*pos.x+a.x);
    return {pos,look,up,fov:mix(52,64,ss(43,46.5,t)),roll:clamp(-lat*0.004,-0.3,0.3),near:0.5,far:9000,ca:mix(0.2,1.2,ss(44,46.4,t))};},
  update:t=>{U.uT.value=t;U.uCore.value=ss(45.6,46.6,t);},
  look:t=>({exp:1.05,bloom:mix(0.8,1.3,ss(44,46.5,t)),rad:0.65,thr:0.5,sat:1.15,g:[1.02,1.0,1.04]})});
