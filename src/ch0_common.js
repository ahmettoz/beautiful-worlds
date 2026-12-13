// ---------- shared builders (not block-scoped) ----------
const PXS=PH/1080;
function softPoints(pos,col,size,U,{fog=0.003,motion='vec3(0.)',boost='1.',maxPx=48,shape='exp(-dot(c,c)*3.)',order=0}={}){
  const N=pos.length/3;const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));
  g.setAttribute('aCol',new THREE.BufferAttribute(new Float32Array(col),3));
  g.setAttribute('aSz',new THREE.BufferAttribute(new Float32Array(size),1));
  const ph=new Float32Array(N);const r=rng(N*7+3);for(let i=0;i<N;i++)ph[i]=r();g.setAttribute('aPh',new THREE.BufferAttribute(ph,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:U,
    vertexShader:`${NOISE}uniform float uT;attribute vec3 aCol;attribute float aSz,aPh;varying vec3 vC;varying float vA;
      void main(){vec3 p=position+${motion};vec4 mv=viewMatrix*vec4(p,1.);float d=-mv.z;
        float px=aSz*${(PH*0.5).toFixed(1)}/(d*0.466);float a=1.;if(px<1.2){a=max(px/1.2,0.);px=1.2;}
        vA=a*exp(-d*${fog.toFixed(5)})*(${boost});vC=aCol;gl_PointSize=min(px,${maxPx.toFixed(1)}*${PXS.toFixed(3)});if(d<0.2)vA=0.;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec3 vC;varying float vA;void main(){vec2 c=gl_PointCoord*2.-1.;float a=${shape};gl_FragColor=vec4(vC*vA*a,1.);}`});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=order;return p;}
function billboards(off,col,sz,U,{fs=null,fog=0.0,blending=THREE.AdditiveBlending,order=0,transparent=true,rot=false}={}){
  const N=sz.length;const g=new THREE.PlaneGeometry(1,1);const ig=new THREE.InstancedBufferGeometry();ig.index=g.index;ig.setAttribute('position',g.attributes.position);ig.setAttribute('uv',g.attributes.uv);
  const rn=new Float32Array(N);const r=rng(N*13+1);for(let i=0;i<N;i++)rn[i]=r();
  ig.setAttribute('aOff',new THREE.InstancedBufferAttribute(new Float32Array(off),3));ig.setAttribute('aCol',new THREE.InstancedBufferAttribute(new Float32Array(col),3));
  ig.setAttribute('aSz',new THREE.InstancedBufferAttribute(new Float32Array(sz),1));ig.setAttribute('aRnd',new THREE.InstancedBufferAttribute(rn,1));ig.instanceCount=N;
  const m=new THREE.ShaderMaterial({transparent,depthWrite:false,blending,uniforms:U,
    vertexShader:`uniform float uT;attribute vec3 aOff,aCol;attribute float aSz,aRnd;varying vec2 vUv;varying vec3 vC;varying float vF,vR;
      void main(){vUv=uv*2.-1.;vC=aCol;vR=aRnd;vec4 mv=viewMatrix*vec4(aOff,1.);float an=${rot?'aRnd*6.28+uT*.05*(aRnd-.5)':'0.'};
        vec2 q=mat2(cos(an),-sin(an),sin(an),cos(an))*position.xy;mv.xy+=q*aSz;vF=exp(-max(-mv.z,0.)*${fog.toFixed(5)});gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`${NOISE}uniform float uT;varying vec2 vUv;varying vec3 vC;varying float vF,vR;void main(){${fs||'float a=exp(-dot(vUv,vUv)*4.);gl_FragColor=vec4(vC*a*vF,1.);'}}`});
  const b=new THREE.Mesh(ig,m);b.frustumCulled=false;b.renderOrder=order;return b;}
// instanced mesh with per-instance random + colour
function instMesh(geo,mats,material,cols){const m=new THREE.InstancedMesh(geo,material,mats.length);
  const rn=new Float32Array(mats.length);const r=rng(mats.length*5+9);
  mats.forEach((M,i)=>{m.setMatrixAt(i,M);rn[i]=r();});geo.setAttribute('aRnd',new THREE.InstancedBufferAttribute(rn,1));
  if(cols){const c=new Float32Array(mats.length*3);cols.forEach((v,i)=>{c[i*3]=v.x;c[i*3+1]=v.y;c[i*3+2]=v.z;});geo.setAttribute('aTint',new THREE.InstancedBufferAttribute(c,3));}
  m.frustumCulled=false;return m;}
const _M=new THREE.Matrix4(),_Q=new THREE.Quaternion(),_E=new THREE.Euler();
const TRS=(p,e,s)=>new THREE.Matrix4().compose(p,_Q.setFromEuler(_E.set(e.x,e.y,e.z)),s);
