(() => {
const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)];
const msg = t => { $('msg').textContent = t; $('msg').hidden = !t; };
if (!window.THREE || !THREE.OrbitControls) { msg('3D 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주십시오.'); return; }
// 근육 목록: 키 → {역할, 이름, 설명, 색, 보이는 쪽}. 역할 1 주로 씀, 2 도와줌, 3 버텨줌
const INFO = {
  lats:{n:'광배근',t:'등 옆 큰 근육. 허리와 등뼈에서 위팔뼈까지 이어져, 팔을 아래로 끌어내려 몸을 올립니다.',c:'#e5392b',v:'back',m:['upper_lats','lower_lats']},
  teres_major:{n:'대원근',t:'겨드랑이 뒤쪽. 날개뼈 아래에서 위팔뼈로 이어져 광배근을 돕습니다.',c:'#ff7fb0',v:'back'},
  lower_traps:{n:'승모근 하부',t:'날개뼈를 아래로 끌어내립니다. 당기기 시작할 때부터 일합니다.',c:'#b5651d',v:'back'},
  mid_traps:{n:'승모근 중부',t:'날개뼈를 등 가운데로 모읍니다. 올라갈수록 짧아집니다.',c:'#ff9a1f',v:'back'},
  upper_traps:{n:'승모근 상부',t:'어깨를 위로 으쓱하는 근육. 어깨가 귀 쪽으로 솟지 않게 주의합니다.',c:'#ffe066',v:'back',q:1},
  rhomboids:{n:'능형근',t:'승모근 아래에 숨은 근육. 날개뼈를 등 가운데로 모읍니다.',c:'#c9b6ff',v:'back',deep:1},
  posterior_delt:{n:'어깨 뒤쪽',t:'삼각근 뒷부분. 팔을 뒤로 당기는 것을 돕습니다.',c:'#8e5bff',v:'back'},
  rotator_cuff:{n:'극하근 등 회전근개',s:'회전근개',t:'날개뼈 위 근육. 팔을 뒤로 당기고 어깨 관절을 잡아 줍니다.',c:'#1fc7b6',v:'back'},
  pec_major_lower:{n:'가슴 근육 (중·하부)',s:'가슴',t:'머리 위로 든 팔을 아래로 끌어내리는 것을 돕습니다.',c:'#3f8cff',v:'front'},
  biceps:{n:'이두근',t:'팔 앞쪽. 팔꿈치를 굽힙니다.',c:'#45c23c',v:'front'},
  brachialis:{n:'상완근',t:'이두근 아래 근육. 팔꿈치를 굽히는 힘이 큽니다.',c:'#0f7a45',v:'front'},
  brachioradialis:{n:'상완요골근',t:'아래팔 바깥쪽. 손등이 보이게 잡을 때 팔 굽히기를 돕습니다.',c:'#c3e62e',v:'front'},
  hamstrings:{n:'햄스트링',t:'허벅지 뒤쪽. 엉덩이를 펴고 무릎을 굽힙니다.',c:'#ff9a1f',v:'back',m:['lateral_hamstrings','medial_hamstrings']},
  glute_max:{n:'큰엉덩이근',s:'엉덩이',t:'엉덩이를 펴서 몸을 일으킵니다.',c:'#e5392b',v:'back'},
  rectus_femoris:{n:'대퇴직근',s:'허벅지 앞(가운데)',t:'허벅지 앞 가운데. 무릎을 폅니다.',c:'#3f8cff',v:'front'},
  vastus_group:{n:'광근',s:'허벅지 앞(옆)',t:'허벅지 앞 양옆과 안쪽. 무릎을 펴는 힘이 가장 큽니다.',c:'#35d0ff',v:'front'},
  adductors:{n:'내전근',s:'허벅지 안쪽',t:'허벅지 안쪽. 무릎이 흔들리지 않게 잡고 일어서기를 돕습니다.',c:'#8e5bff',v:'front'},
  pec_major_upper:{n:'가슴 근육 (상부)',s:'가슴 상부',t:'빗장뼈 아래. 팔을 앞과 위로 모읍니다.',c:'#8fc1ff',v:'front'},
  anterior_delt:{n:'어깨 앞쪽',t:'삼각근 앞부분. 팔을 앞과 위로 듭니다.',c:'#ef4fc8',v:'front'},
  lateral_delt:{n:'어깨 옆쪽',t:'삼각근 옆부분. 팔을 옆으로 듭니다.',c:'#35d0ff',v:'front'},
  triceps_long:{n:'삼두근 긴갈래',s:'삼두 긴갈래',t:'팔 뒤 안쪽. 날개뼈에서 시작해 팔을 머리 위로 들면 더 늘어납니다.',c:'#ff5a3c',v:'back'},
  triceps_lateral:{n:'삼두근 바깥갈래',s:'삼두 바깥',t:'팔 뒤 바깥쪽. 팔꿈치를 폅니다.',c:'#ffc04d',v:'back'},
  triceps_medial:{n:'삼두근 안쪽갈래',s:'삼두 안쪽',t:'긴갈래 아래에 숨은 부분. 팔꿈치를 폅니다.',c:'#b5651d',v:'back'},
  serratus_anterior:{n:'전거근',t:'옆구리 갈비뼈 근육. 날개뼈를 앞으로 밀어 줍니다.',c:'#45c23c',v:'front'},
  forearm_flexors:{n:'아래팔 안쪽',t:'바나 덤벨을 쥐는 힘을 냅니다.',c:'#8fb4d9',v:'front'},
  rectus_abdominis:{n:'복직근',t:'배 앞쪽. 갈비뼈와 골반을 가까이 당겨 몸을 말고, 허리가 꺾이지 않게 버팁니다.',c:'#ff6a3c',v:'front'},
  obliques:{n:'복사근',t:'옆구리. 몸을 말거나 비트는 것을 돕고, 몸통이 틀어지지 않게 버팁니다.',c:'#c3e62e',v:'front'},
  erector_spinae:{n:'척추기립근',t:'등뼈 옆 세로 근육. 허리를 펴고, 굽지 않게 버팁니다.',c:'#35d0ff',v:'back',deep:1},
  glute_med:{n:'중둔근',t:'엉덩이 옆 근육. 다리를 옆으로 들고, 한 발로 설 때 골반이 기울지 않게 잡아 줍니다.',c:'#c27bff',v:'back'},
  gastrocnemius:{n:'비복근',t:'종아리 위쪽 불룩한 근육. 무릎을 편 채 발끝으로 설 때 가장 많이 일합니다.',c:'#ff7a45',v:'back'},
  soleus:{n:'가자미근',t:'비복근 아래 넓은 종아리 근육. 무릎을 굽히고 발끝으로 설 때 주로 일합니다.',c:'#e8b04a',v:'back'},
  tibialis_anterior:{n:'전경골근',t:'정강이 앞 근육. 발끝을 몸 쪽으로 들어 올립니다. 걸을 때 발이 걸리지 않게 해 줍니다.',c:'#4fd18b',v:'front'},
  fibularis:{n:'비골근',t:'종아리 바깥 근육. 발목이 바깥으로 꺾이지 않게 잡아 줍니다.',c:'#7aa7ff',v:'front'},
};
const KEYS = Object.keys(INFO), KEYOF={}; KEYS.forEach(k=>(INFO[k].m||[k]).forEach(m=>KEYOF[m]=k));
const ROLE=['','주로 씀','도와줌','버텨줌'];
let MO=null, roleOf={};   // 지금 보는 운동과 그 운동에서의 근육 역할
// 부채꼴 근육은 붙는 점으로 결이 모인다
const FAN = {upper_lats:[-.19,.49,-.03],lower_lats:[-.19,.49,-.03],pec_major_lower:[-.21,.47,-.01],pec_major_upper:[-.21,.47,-.01],mid_traps:[-.24,.58,-.05],lower_traps:[-.11,.60,-.1],anterior_delt:[-.225,.41,-.03],lateral_delt:[-.235,.41,-.035],posterior_delt:[-.225,.40,-.04],glute_max:[-.17,-.14,-.03],glute_med:[-.15,-.05,-.01]};

const cv = $('cv'), stage = $('stage'); let renderer;
try { renderer = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true}); } catch(e){ msg('이 기기나 브라우저에서 3D를 표시할 수 없습니다.'); return; }
renderer.setPixelRatio(Math.min(devicePixelRatio||1, 2)); renderer.outputEncoding = THREE.sRGBEncoding;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32,1,.05,40), ctl = new THREE.OrbitControls(camera,cv);
ctl.enableDamping = true; ctl.enablePan = true; ctl.screenSpacePanning = true; ctl.minDistance = .35; ctl.maxDistance = 8;
scene.add(new THREE.HemisphereLight(0xdfe9f2,0x2a211d,.62));
const light = (c,i,x,y,z) => { const l = new THREE.DirectionalLight(c,i); l.position.set(x,y,z); scene.add(l); };
light(0xfff1e4,.95,2,3,3); light(0xcfe2ff,.75,-2.5,2.5,-3); light(0xffffff,.3,-3,0,2);

const barMat = new THREE.MeshStandardMaterial({color:0xaab4bb,roughness:.35,metalness:.7});
const rod = new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,1.0,24),barMat); rod.rotation.z = Math.PI/2;
const capMat=new THREE.MeshStandardMaterial({color:0x2b343b,roughness:.8}), caps=[]; for (const s of [-1,1]){ const m = new THREE.Mesh(new THREE.CylinderGeometry(.034,.034,.03,24),new THREE.MeshStandardMaterial({color:0x2b343b,roughness:.8})); m.rotation.z=Math.PI/2; m.position.x=s*.5; caps.push(m); }

const world=new THREE.Group(),body=new THREE.Group(); scene.add(world); world.add(rod,...caps,body); let follow=.45;
// 도구: 뉴트럴 손잡이, 바닥, 덤벨
const mk=(r,h,x,y,z,ax,m=barMat)=>{ const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,28),m); q.position.set(x,y,z); if(ax==='x')q.rotation.z=Math.PI/2; if(ax==='z')q.rotation.x=Math.PI/2; return q; };
const neutral=new THREE.Group(); for(const s of [-1,1]) neutral.add(mk(.016,.26,s*.22,0,-.0,'z')); neutral.add(mk(.016,1,0,0,-.13,'x'),mk(.034,.03,-.5,0,-.13,'x',capMat),mk(.034,.03,.5,0,-.13,'x',capMat));
const floor=new THREE.Group(),disc=new THREE.Mesh(new THREE.CircleGeometry(1.25,64),new THREE.MeshBasicMaterial({color:0x070b0e,transparent:true,opacity:.9})); disc.rotation.x=-Math.PI/2; disc.position.y=-.004; floor.add(disc); for(const r of [.5,.875,1.25]){ const g=new THREE.Mesh(new THREE.RingGeometry(r-.004,r,72),new THREE.MeshBasicMaterial({color:0x101a21})); g.rotation.x=-Math.PI/2; g.position.y=-.002; floor.add(g); }
world.add(neutral,floor);
// 의자(앉는 면 높이 45cm)
const chair=new THREE.Group(); { const m=new THREE.MeshStandardMaterial({color:0x4a5862,roughness:.85}),b=(w,h,d,x,y,z)=>{ const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); q.position.set(x,y,z); chair.add(q); }; b(.46,.035,.36,0,.4325,0); for(const x of [-.205,.205]) for(const z of [-.155,.155]) b(.035,.415,.035,x,.2075,z); } world.add(chair); chair.visible=false;
const U = {uSide:{value:0},uSel:{value:-9},uEff:{value:0}};   // uEff: 지금 동작 위치(0 시작, 1 힘을 다 준 자세)
// 만화 명암: 빛을 3단계로 끊는다. 쓰는 근육은 결이 살도록 부드러운 명암을 섞음
const TOON=`{ vec3 N=normalize(normal),L=normalize(vec3(-.42,.62,.66)); float nl=dot(N,L); float s1=smoothstep(.02,.07,nl),s2=smoothstep(.62,.68,nl);
 float cel=.50+.36*s1+.16*s2*(1.-.6*mCl); float soft=.42+.62*clamp(nl*.62+.38,0.,1.); float k=mix(cel,soft,.62*mMus); k=mix(k,.98,mSoft);
 vec3 tint=mix(vec3(.86,.80,1.06),vec3(1.),s1); float rim=smoothstep(.70,.80,1.-abs(N.z))*smoothstep(-.1,.5,N.y+.3*abs(N.x));
 vec3 o=diffuseColor.rgb*k*1.12*mix(tint,vec3(1.),mSoft)+vec3(.10,.13,.17)*rim*(1.-mSoft); float hl=smoothstep(.90,.93,nl)*.10*(1.-mSoft)*(1.-mCl); o+=hl*mix(vec3(1.),vec3(1.,.8,.6),mMus);
 gl_FragColor=vec4(o,1.); }`;
// 윤곽선: 살짝 부풀린 뒷면을 어둡게 깐다
const inkMat=new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);p.xyz+=n*.00052*-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'void main(){gl_FragColor=vec4(.028,.018,.022,1.);}'});
const inkThin=inkMat.clone(); inkThin.vertexShader=inkMat.vertexShader.replace('.00052','.00030'); inkThin.fragmentShader='void main(){gl_FragColor=vec4(.16,.11,.08,1.);}';
const inkBody=inkMat.clone(); inkBody.vertexShader='attribute float inkw;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);p.xyz+=n*.00052*inkw*-p.z;p.xyz*=1.+.006*(1.-inkw);gl_Position=projectionMatrix*p;}';
function toonMat(color,lines=0){ const m=new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide}); m.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP;float mSoft=0.,mMus=0.,mCl=0.;').replace('#include <color_fragment>',lines?'diffuseColor.rgb*=.75+.9*step(.62,fract(sin(floor(atan(vP.x,vP.z)*'+lines+'.))*43.7));':'').replace('#include <output_fragment>',TOON); }; m.customProgramCacheKey=()=>'toon'+lines; return m; }
// 근육 재질: 부위마다 정해진 색 + 결 + 힘줄 + 가장자리 어둡게(이웃 근육과 떨어져 보이도록)
const muscleMat=ghost=>{ const mat=new THREE.MeshStandardMaterial({side:THREE.DoubleSide}); mat.onBeforeCompile=s=>{ Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 bind,mcol;attribute vec2 fib;attribute float mid,tend,mwork;varying vec3 vB,vC;varying vec2 vF;varying float vM,vTd,vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=bind;vC=mcol;vF=fib;vM=mid;vTd=tend;vW=mwork;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vB,vC;varying vec2 vF;varying float vM,vTd,vW;uniform float uSel,uSide,uEff;float mSoft=0.,mMus=1.,mCl=0.;
float h1(float n){return fract(sin(n*127.1)*43758.5);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}`)
  .replace('#include <color_fragment>',`{ float w=fwidth(vF.x)+fwidth(vF.y); float k=n1(vF.x)*.55+n1(vF.x*2.9+vF.y*1.3)*.45; k=mix(k,.5,smoothstep(.4,1.2,w));
    vec3 c=mix(vC,vec3(.80,.70,.56),.80*vTd); c*=.55+.85*k; c*=mix(1.,mix(.80,1.40,uEff),vW);
    if(uSel>-1.){ bool on=abs(vM-uSel)<.5; if(on) c*=1.12; else c=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.12)*.30+.012; }
    diffuseColor.rgb=c; }`)
  .replace('#include <output_fragment>',TOON.replace('gl_FragColor=vec4(o,1.);','o*=mix(.22,1.,smoothstep(.10,.46,abs(N.z))); gl_FragColor=vec4(o,1.);')); }; return mat; };
const inkMus=inkBody.clone(); inkMus.vertexShader=inkBody.vertexShader.replace('.00052','.00075');
const POSES=17; let roots=[],skel=null,lumbar=null,bad=false;
const b64=(s,T)=>{ const b=atob(s),u=new Uint8Array(b.length); for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i); return new T(u.buffer); };
function fibre(g,ax,p){ const F=FAN[g]; if(F){ const x=p[0]-F[0],y=p[1]-F[1],z=p[2]-F[2]; let a=/delt|glute/.test(g)?Math.atan2(z,y):Math.atan2(y,x); if(a<-1.6)a+=Math.PI*2; return [a*34,z*30]; }
  const d=p.map((v,i)=>v-ax[0][i]); return [1,2].map(k=>(d[0]*ax[k][0]+d[1]*ax[k][1]+d[2]*ax[k][2])*260); }
const bulge=(g,q)=>g==='biceps'||g==='brachialis'?Math.sin(Math.PI*Math.min(1,Math.max(0,(q[1]-.24)/.3))):Math.sin(Math.PI*Math.min(1,Math.max(0,(-q[0]-.02)/.17)));
function normals(p,idx,weld){
  const n=new Float32Array(p.length);
  for(let i=0;i<idx.length;i+=3){ const a=idx[i],b=idx[i+1],c=idx[i+2],A=a*3,B=b*3,C=c*3;
    const ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    for(const q of [weld[a]*3,weld[b]*3,weld[c]*3]){ n[q]+=x;n[q+1]+=y;n[q+2]+=z; } }
  for(let i=0;i<weld.length;i++){ const w=weld[i]*3; if(w!==i*3){ n[i*3]=n[w];n[i*3+1]=n[w+1];n[i*3+2]=n[w+2]; } }
  for(let i=0;i<n.length;i+=3){ const l=Math.hypot(n[i],n[i+1],n[i+2])||1; n[i]/=l;n[i+1]/=l;n[i+2]/=l; }
  return n;
}
function buildSkel(D){
  const R=Rig, G=new THREE.Group(); let layers=[], pp=[];
  const layer=(parts,pos,idx,fn,extra,material,swell)=>{ if(!parts.length) return null;
    const n=pos.length/3,map=new Map(),weld=new Uint32Array(n); let pi=0,end=parts[0][2]; const who=new Uint16Array(n);
    for(let i=0;i<n;i++){ while(i>=end) end+=parts[++pi][2]; who[i]=pi; const k=pi+'_'+Math.round(pos[i*3]*5e3)+'_'+Math.round(pos[i*3+1]*5e3)+'_'+Math.round(pos[i*3+2]*5e3); if(!map.has(k)) map.set(k,i); weld[i]=map.get(k); }
    // 어깨 둘레 근육의 접힘을 편다
    let soften=()=>{}; if(swell){ const cw=new Float32Array(n),cr=[]; for(let i=0;i<n;i++){ cw[i]=Math.max(R.ss(.14,.06,Math.hypot(Math.abs(pos[i*3])-.17,(pos[i*3+1]-.51)*.85,pos[i*3+2]+.02)),R.ss(.15,.06,Math.hypot(Math.abs(pos[i*3])-.06,pos[i*3+1]+.06,pos[i*3+2]))); if(cw[i]>.02&&weld[i]===i) cr.push(i); }
      const nb=new Map(cr.map(i=>[i,new Set()])); for(let i=0;i<idx.length;i+=3) for(let q=0;q<3;q++){ const A=weld[idx[i+q]],B=weld[idx[i+(q+1)%3]]; nb.get(A)?.add(B); nb.get(B)?.add(A); } const lst=cr.map(i=>[...nb.get(i)]),tmp=new Float32Array(cr.length*3);
      soften=o=>{ for(let k=0;k<12;k++){ cr.forEach((i,u)=>{ const L=lst[u]; let x=0,y=0,z=0; for(const w of L){x+=o[w*3];y+=o[w*3+1];z+=o[w*3+2];} const c=L.length||1,w=cw[i]*.55; tmp[u*3]=o[i*3]+(x/c-o[i*3])*w;tmp[u*3+1]=o[i*3+1]+(y/c-o[i*3+1])*w;tmp[u*3+2]=o[i*3+2]+(z/c-o[i*3+2])*w; }); cr.forEach((i,u)=>{o[i*3]=tmp[u*3];o[i*3+1]=tmp[u*3+1];o[i*3+2]=tmp[u*3+2];}); } for(let i=0;i<n;i++) if(weld[i]!==i) for(let c=0;c<3;c++) o[i*3+c]=o[weld[i]*3+c]; }; }
    const g=new THREE.BufferGeometry(),fr=[],rest=swell?normals(pos,idx,weld):null; g.setIndex(new THREE.BufferAttribute(idx,1));
    for(const k of ['position','normal']) g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));
    extra&&extra(g,who);
    for(const P of pp){ const o=new Float32Array(n*3); for(let i=0;i<n;i++){ const l=pos[i*3]>0,q=[l?-pos[i*3]:pos[i*3],pos[i*3+1],pos[i*3+2]]; if(swell){ const mk=parts[who[i]][0],b=swell(mk,q)*P.e+(/_traps/.test(mk)?.0035:0); q[0]+=(l?-1:1)*rest[i*3]*b;q[1]+=rest[i*3+1]*b;q[2]+=rest[i*3+2]*b; } const w=fn(l?P.M:P,q,parts[who[i]]); o[i*3]=l?-w[0]:w[0];o[i*3+1]=w[1];o[i*3+2]=w[2]; } if(swell) soften(o); fr.push({pos:o,nor:normals(o,idx,weld)}); }
    const m=new THREE.Mesh(g,material),k=new THREE.Mesh(g,inkMus); m.frustumCulled=k.frustumCulled=false; const h=new THREE.Group(); h.add(m,k); G.add(h); const L={g,fr,h,m}; layers.push(L); return L;
  };
  const un=s=>Float32Array.from(b64(s,Int16Array),x=>x/3e4);
  // 뼈는 부분마다 통째로 움직이므로 자세별 위치·회전만 구해 둔다(가볍고 세밀하게 그릴 수 있음)
  const bp=un(D.bone.pos),bi=b64(D.bone.idx,Uint16Array),bs=b64(D.bone.sh,Uint8Array),groups=new Map(); let v0=0,t0=0;
  for(const [k0,name,nv,nt] of D.bone.parts){ const cart=k0.startsWith('cart_'),k=k0.replace('cart_',''),left=/left/i.test(name),fix=k==='rib'||k==='spine'||k==='pelvis'; let lv=null,rb=null; if(k==='spine'||k==='rib'){ lv=Rig.VERT[name]??Rig.GIR; if(cart&&k==='spine'){ let y=0; for(let i=v0;i<v0+nv;i++) y+=bp[i*3+1]/nv; lv=y; } if(Rig.RIB[name]){ const q=[]; for(let i=v0;i<v0+nv;i++) q.push([bp[i*3],bp[i*3+1],bp[i*3+2]]); const m=L=>[0,1,2].map(c=>L.reduce((a,p)=>a+p[c],0)/L.length); rb=[Rig.RIB[name],m([...q].sort((a,b)=>Math.abs(a[0])-a[2]*-.3-Math.abs(b[0])+b[2]*-.3).filter(p=>p[2]<.0).slice(0,12)),m([...q].sort((a,b)=>b[2]-a[2]).slice(0,12))]; } }
    const side=fix||k==='skull'||k==='neck'?'':left?'L':'R', key=(k==='neck'?'neck'+name:k==='fore'?(/ulna/i.test(name)?'ulna':'radius'):rb?name:lv!==null?'lv'+lv.toFixed(3):k)+side+(cart?'c':'');
    if(!groups.has(key)) groups.set(key,{k:k==='fore'?(/ulna/i.test(name)?'ulna':'radius'):k,left:side==='L',cart,lv,rb,pos:[],sh:[],idx:[],n:0}); const g=groups.get(key);
    for(let i=v0*3;i<(v0+nv)*3;i++) g.pos.push(bp[i]); for(let i=v0;i<v0+nv;i++){ const s=bs[i]/200; g.sh.push(s,s,s); } for(let i=t0*3;i<(t0+nt)*3;i++) g.idx.push(bi[i]+g.n); g.n+=nv; v0+=nv;t0+=nt; }
  const lm=toonMat(0xc9b388); lm.vertexColors=true; lumbar=lm; const bm=toonMat(0xc9b388),cm=toonMat(0x7f9c9c); bm.vertexColors=cm.vertexColors=true; const rigid=[];
  for(const g of groups.values()){ const q=new THREE.BufferGeometry(); q.setAttribute('position',new THREE.Float32BufferAttribute(g.pos,3)); q.setAttribute('color',new THREE.Float32BufferAttribute(g.sh,3)); q.setIndex(g.idx); q.computeVertexNormals();
    const h=new THREE.Group(),m=new THREE.Mesh(q,g.cart?cm:g.lv>.1&&g.lv<.30&&g.k==='spine'?lm:bm),ik=new THREE.Mesh(q,inkThin); m.frustumCulled=ik.frustumCulled=false; h.add(m,ik); G.add(h);
    const c=[0,0,0]; for(let i=0;i<g.pos.length;i++) c[i%3]+=g.pos[i]/g.n; if(g.k==='pelvis') continue; rigid.push({h,g,c,key:[]}); }
  // 덤벨: 손과 함께 움직인다
  for(const left of [false,true]){ const d=new THREE.Group(),F=new THREE.Vector3(...R.FB).normalize(),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),F),dm=new THREE.MeshStandardMaterial({color:0x59666f,roughness:.55,metalness:.35}); for(const [r,h,y] of [[.0155,.15,0],[.047,.050,.090],[.047,.050,-.090],[.038,.016,.123],[.038,.016,-.123]]){ const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,r>.02?6:20),r>.02?dm:barMat); m.quaternion.copy(q); m.position.set(...R.GRIP).addScaledVector(F,y); if(left){ m.position.x*=-1; m.quaternion.set(q.x,-q.y,-q.z,q.w); } d.add(m); } G.add(d); rigid.push({h:d,g:{k:'hand',left,db:true},c:[R.GRIP[0]*(left?-1:1),R.GRIP[1],R.GRIP[2]],key:[]}); }
  { const d=new THREE.Group(),dm=new THREE.MeshStandardMaterial({color:0x59666f,roughness:.55,metalness:.35}); for(const [r,h,y] of [[.0155,.15,0],[.047,.050,.090],[.047,.050,-.090],[.038,.016,.123],[.038,.016,-.123]]){ const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,r>.02?6:20),r>.02?dm:barMat); m.position.y=y; d.add(m); } G.add(d); rigid.push({h:d,g:{k:'gob',gob:true},c:[0,0,0],key:[]}); }
  const setKeys=()=>{ for(const r of rigid){ const g=r.g,c=r.c; r.key=pp.map(P0=>{ const P=g.left?P0.M:P0; if(g.gob) return gobKey(P); const f=p=>{ const u=g.left?[-p[0],p[1],p[2]]:p,k=g.k==='handO'?'hand':g.k; const w=g.rb?R.rib(P,u,...g.rb):g.lv!=null?R.lift(P,u,g.lv):k==='ulna'||k==='radius'?R.fore(P,u,k):k==='neck'?R.neckAt(P,u,c[1]):R.bone(P,u,k); return g.left?[-w[0],w[1],w[2]]:w; };
      const o=f([0,0,0]),x=R.sub(f([1,0,0]),o),y=R.sub(f([0,1,0]),o),z=R.sub(f([0,0,1]),o),mm=new THREE.Matrix4().set(x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,0,0,0,1); return {q:new THREE.Quaternion().setFromRotationMatrix(mm),p:new THREE.Vector3(...f(c)),c:new THREE.Vector3(...c)}; });
      const op=(MO.hands?MO.hands[g.left?1:0]:MO.hand)==='open'; r.h.visible=g.gob?MO.gear==='gob':g.db?(MO.gear==='db'||MO.gear==='dbL'&&g.left):g.k==='hand'?!op:g.k==='handO'?op:true; } };
  // 두 손으로 세워 드는 덤벨: 두 손바닥 사이 가운데, 늘 세로로
  const gobKey=P=>{ const h=R.hand(P,[-.293,-.062,.040]),Ri=R.M.t(P.Rt),up=R.M.v(Ri,[0,1,0]),o=R.M.v(Ri,[0,-.105,0]),a=Ri; return {q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(a[0],a[1],a[2],0,a[3],a[4],a[5],0,a[6],a[7],a[8],0,0,0,0,1)),p:new THREE.Vector3(0,h[1]+o[1],h[2]+o[2]),c:new THREE.Vector3()}; };
  const setBones=(i,k)=>{ for(const r of rigid){ const A=r.key[i],B=r.key[i+1]; r.h.quaternion.slerpQuaternions(A.q,B.q,k); r.h.position.lerpVectors(A.p,B.p,k).sub(A.c.clone().applyQuaternion(r.h.quaternion)); } };
  // 쓰는 근육과 버텨주는 근육을 따로
  const mp=un(D.muscle.pos),mr=b64(D.muscle.idx,Uint16Array),mi=new Uint32Array(mr.length); let st=0,ti=0; const rng=D.muscle.parts.map(p=>{ for(let i=ti*3;i<(ti+p[3])*3;i++) mi[i]=mr[i]+st; ti+=p[3]; const r=[st,st+=p[2]]; return r; });
  const mm=muscleMat(); const pick=hold=>{ const parts=[],pos=[],idx=[],re=new Map(); D.muscle.parts.forEach((p,i)=>{ const ro=roleOf[KEYOF[p[0]]]; if(!ro||(ro===3)!==hold) return; parts.push(p); for(let v=rng[i][0];v<rng[i][1];v++){ re.set(v,pos.length/3); pos.push(mp[v*3],mp[v*3+1],mp[v*3+2]); } }); for(let i=0;i<mi.length;i+=3) if(re.has(mi[i])&&!(mp[mi[i]*3+1]<-.03&&Math.abs(mp[mi[i]*3])>.2)) idx.push(re.get(mi[i]),re.get(mi[i+1]),re.get(mi[i+2]));
    const P=new Float32Array(pos),n=P.length/3;
    return layer(parts,P,new Uint32Array(idx),(Q,q,p)=>R.muscle(Q,q,p[0],p[1]),(g,who)=>{ const col=new Float32Array(n*3),mid=new Float32Array(n),fib=new Float32Array(n*2),C=new THREE.Color();
      for(let i=0;i<n;i++){ const m=parts[who[i]][0],k=KEYOF[m]; C.set(INFO[k].c).convertSRGBToLinear(); if(m==='lower_lats') C.multiplyScalar(.86); col.set([C.r,C.g,C.b],i*3); mid[i]=KEYS.indexOf(k); fib.set(fibre(m,D.axis[m],[-Math.abs(P[i*3]),P[i*3+1],P[i*3+2]]),i*2); }
      const iw=new Float32Array(n); for(let i=0;i<n;i++) iw[i]=Math.abs(P[i*3])>.18&&P[i*3+1]>.1?Rig.ss(.03,.075,Math.abs(P[i*3+1]-.262)):1, iw[i]*=Rig.ss(.07,.17,Math.hypot((Math.abs(P[i*3])-.15),(P[i*3+1]-.49)*.9,P[i*3+2]*.7)); g.setAttribute('inkw',new THREE.BufferAttribute(iw,1));
      // 힘줄: 근육 양 끝을 희게
      const td=new Float32Array(n),lim={}; for(let i=0;i<n;i++){ const k=who[i]+(P[i*3]>0?'L':'R'),y=P[i*3+1],L=lim[k]||(lim[k]=[9,-9]); L[0]=Math.min(L[0],y);L[1]=Math.max(L[1],y); }
      for(let i=0;i<n;i++){ const k=parts[who[i]][0],L=lim[who[i]+(P[i*3]>0?'L':'R')],s=(P[i*3+1]-L[0])/(L[1]-L[0]),x=Math.abs(P[i*3]),y=P[i*3+1]; td[i]=/^biceps|triceps|brachiorad|forearm|rectus_f|hamstr/.test(k)?Math.max(R.ss(.16,.03,s),k==='biceps'?R.ss(.80,.95,s):0):k==='lower_lats'?R.ss(.075,.02,x+Math.max(0,y-.16)*.45):k==='lower_traps'?R.ss(.030,.006,x+(y-.28)*.6):k==='mid_traps'?R.ss(.030,.012,x+Math.abs(y-.60)*.5):0; } g.setAttribute('tend',new THREE.BufferAttribute(td,1)); const mw=new Float32Array(n); for(let i=0;i<n;i++){ const r=roleOf[KEYOF[parts[who[i]][0]]]; mw[i]=r===1?1:r===2?.55:r===3?.35:0; } g.setAttribute('mwork',new THREE.BufferAttribute(mw,1)); g.setAttribute('bind',new THREE.BufferAttribute(P,3));g.setAttribute('mcol',new THREE.BufferAttribute(col,3));g.setAttribute('mid',new THREE.BufferAttribute(mid,1));g.setAttribute('fib',new THREE.BufferAttribute(fib,2)); },mm,
      (k,q)=>k==='biceps'||k==='brachialis'?.007*bulge(k,q):/triceps|femoris|vastus|hamstr/.test(k)?.005*Math.sin(Math.PI*Math.min(1,Math.max(0,k[0]==='t'?(q[1]-.27)/.26:(q[1]+.48)/.5))):k==='glute_max'?.008*Math.sin(Math.PI*Math.min(1,Math.max(0,(q[1]+.15)/.27))):/delt/.test(k)&&k!=='posterior_delt'?.004:KEYOF[k]==='lats'||k==='teres_major'?.005*bulge(k,q):/_traps/.test(k)?.0075:k==='rhomboids'?-.005:k==='gastrocnemius'?.011*Math.sin(Math.PI*Math.min(1,Math.max(0,(q[1]+.69)/.32))):k==='soleus'?.007*Math.sin(Math.PI*Math.min(1,Math.max(0,(q[1]+.77)/.30))):k==='tibialis_anterior'?.005*Math.sin(Math.PI*Math.min(1,Math.max(0,(q[1]+.78)/.31))):k==='fibularis'?.003*Math.sin(Math.PI*Math.min(1,Math.max(0,(q[1]+.80)/.33))):k==='glute_med'?.006*Math.sin(Math.PI*Math.min(1,Math.max(0,(q[1]+.03)/.18))):0); };
  body.add(G);
  const cover={teres_major:['lats','posterior_delt'],rhomboids:['upper_traps','mid_traps','lower_traps'],erector_spinae:['mid_traps','lower_traps','lats','rhomboids'],brachialis:['biceps'],rotator_cuff:['mid_traps','lower_traps','posterior_delt'],triceps_medial:['triceps_long','triceps_lateral'],vastus_group:['rectus_femoris']};
  const S={G,setBones,use:null,hold:null,layers:[],base:[],
    load(){ for(const L of layers){ G.remove(L.h); L.g.dispose(); } layers=[]; pp=Array.from({length:POSES},(_,s)=>{ const e=s/(POSES-1),P=R.pair(MO.at(e)); P.e=P.M.e=e; return P; }); setKeys(); S.use=pick(false); S.hold=pick(true); S.layers=layers; if(S.hold) S.hold.h.visible=false; S.base=layers.map(L=>L.g.index.array.slice()); roots=pp.map(P=>({m:P.Rt,t:P.T})); },
    peek(k){ const off=new Set((cover[k]||[]).map(x=>KEYS.indexOf(x))); layers.forEach((L,j)=>{ const M=L.g.attributes.mid.array,s=S.base[j]; let n=0; const o=L.g.index.array; for(let i=0;i<s.length;i+=3) if(!off.has(M[s[i]])){ o[n++]=s[i];o[n++]=s[i+1];o[n++]=s[i+2]; } L.g.index.needsUpdate=true; L.g.setDrawRange(0,n); }); }};
  return S;
}
let cur=-1;
function show(t){
  if (Math.abs(t-cur)<1e-5) return; cur=t; U.uEff.value=t;
  const x=t*(POSES-1),i=Math.min(POSES-2,x|0),k=x-i;
  const fill=(g,A,B)=>{ const p=g.attributes.position.array,n=g.attributes.normal.array; for(let q=0;q<p.length;q++){ p[q]=A.pos[q]+(B.pos[q]-A.pos[q])*k; n[q]=A.nor[q]+(B.nor[q]-A.nor[q])*k; } g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true; };
  skel.setBones(i,k); skel.layers.forEach(L=>L.h.visible&&fill(L.g,L.fr[i],L.fr[i+1]));
  const ra=roots[i],rb=roots[i+1],m=ra.m.map((v,q)=>v+(rb.m[q]-v)*k),t3=Rig.mix(ra.t,rb.t,k);
  body.matrixAutoUpdate=false; body.matrix.set(m[0],m[1],m[2],t3[0],m[3],m[4],m[5],t3[1],m[6],m[7],m[8],t3[2],0,0,0,1); body.matrixWorldNeedsUpdate=true;
  bodyY=MO.bar?t3[1]:-.93; world.position.y=-follow*(bodyY+.93);
}

// ── 재생: 단계별 [끝 시각(초), 시작 위치, 끝 위치, 제목, 설명]
let clock=0,playing=!matchMedia('(prefers-reduced-motion:reduce)').matches,speed=1,scrub=null;
const smooth=x=>x*x*(3-2*x);
function at(c){ let s=0; for(const p of MO.plan){ if(c<=s+p[0]) return {t:p[1]+(p[2]-p[1])*(p[1]===p[2]?0:smooth((c-s)/p[0])),p}; s+=p[0]; } const p=MO.plan.at(-1); return {t:p[2],p}; }
const total=()=>MO.plan.reduce((a,p)=>a+p[0],0);
const ICON={play:'<svg viewBox="0 0 24 24"><path d="M7 4l14 8-14 8z"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>'};
function setPlay(on){ playing=on; if(on) scrub=null; $('play').innerHTML=on?ICON.pause:ICON.play; $('play').setAttribute('aria-label',on?'멈춤':'재생'); }
$('play').onclick=()=>{ if(!playing&&scrub!==null) clock=nearest(scrub); setPlay(!playing); };
function nearest(t){ let best=0,bd=9; const end=total(); for(let c=0;c<=end;c+=.02){ const d=Math.abs(at(c).t-t); if(d<bd-1e-4){bd=d;best=c;} } return best; }
$('pos').oninput=e=>{ setPlay(false); scrub=e.target.value/1000; };
function press(sel,b){ all(sel).forEach(x=>x.setAttribute('aria-pressed',x===b)); }
all('[data-speed]').forEach(b=>b.onclick=()=>{ press('[data-speed]',b); speed=+b.dataset.speed; });
const VIEW={front:.35,side:1.45,back:Math.PI-.4}; let fly=null;
const vis=v=>{ const w=stage.clientWidth/stage.clientHeight||1,[hi,lo]=MO.range,W=v==='side'?(MO.wide||1.0):MO.wideF||(MO.gear==='db'?1.35:1.15); return {d:Math.max((hi-lo+.10)/2/Math.tan(rad(16)),W/2/Math.tan(rad(16))/w)*1.05,cy:(hi+lo)/2}; };
function view(v,now){ side=v; press('[data-view]',all('[data-view]').find(b=>b.dataset.view===v)); const {d,cy}=vis(v),a=VIEW[v],up=MO.bar?.10:.32;
  setTrap(false); const T=new THREE.Vector3(0,cy,0),P=new THREE.Vector3(Math.sin(a)*d,cy+up,Math.cos(a)*d); if(now){ctl.target.copy(T);camera.position.copy(P);fly=null;} else fly={T,a0:Math.atan2(camera.position.x-ctl.target.x,camera.position.z-ctl.target.z),a1:a,d0:Math.hypot(camera.position.x-ctl.target.x,camera.position.z-ctl.target.z),d,y0:camera.position.y,y1:cy+up,T0:ctl.target.clone(),k:0}; }
const rad=x=>x*Math.PI/180;
all('[data-view]').forEach(b=>b.onclick=()=>zoomOn?zoom(b.dataset.view):view(b.dataset.view));
// 크게 보기: 윗몸을 따라가며 보이는 근육마다 이름표를 붙인다 (뒤: 승모근은 오른쪽, 나머지는 왼쪽에)
const TAGS=[['upper_traps','승모 상부',[-.030,.690,-.07]],['mid_traps','승모 중부',[-.100,.588,-.10]],['lower_traps','승모 하부',[-.045,.45,-.13]],['lats','광배근',[.105,.28,-.09]],['teres_major','대원근',[.135,.45,-.10]],['posterior_delt','어깨 뒤',[.215,.50,-.08]],['rotator_cuff','회전근개',[.115,.505,-.12]],
  ['anterior_delt','어깨 앞',[.185,.52,.01]],['lateral_delt','어깨 옆',[-.235,.50,-.04]],['triceps_long','삼두 긴갈래',[.195,.42,-.085]],['triceps_lateral','삼두 바깥',[-.235,.40,-.08]],['pec_major_upper','가슴 상부',[-.09,.54,.06]],['serratus_anterior','전거근',[.145,.40,.03]],['glute_max','엉덩이',[.09,.0,-.11]],['hamstrings','햄스트링',[-.08,-.27,-.07]],['rectus_femoris','허벅지 앞',[.11,-.22,.05]],['vastus_group','광근',[-.15,-.30,.01]],['adductors','내전근',[.05,-.17,.02]],['erector_spinae','척추기립근',[-.04,.20,-.09]],
  ['pec_major_lower','가슴',[-.09,.45,.10]],['biceps','이두근',[.200,.42,.0]],['brachialis','상완근',[-.235,.32,-.02]],['brachioradialis','상완요골근',[.285,.24,-.01]]].map(([k,t,p])=>{ const e=document.createElement('span'); e.className='tag'; e.textContent=t; e.style.borderColor=INFO[k].c; e.hidden=true; stage.append(e); return {k,e,p,i:-1}; });
let zoomOn=false,side='back';
function setTrap(on){ zoomOn=on; follow=on?1:MO?.bar?.45:0; cur=-1; $('zoom').setAttribute('aria-pressed',on); $('zoom').textContent=on?'전체':'크게'; if(!on) TAGS.forEach(t=>t.e.hidden=true); }
function zoom(sd){ side=sd; setTrap(true); press('[data-view]',all('[data-view]').find(b=>b.dataset.view===sd)); const zc=MO.zoom||(MO.bar?[0,-.40,0,.90,.74]:[0,1.38,0,.95,.9]),T=new THREE.Vector3(zc[0],zc[1],zc[2]),w=stage.clientWidth/stage.clientHeight||1,d=Math.max(zc[3]/2/Math.tan(rad(16)),zc[4]/2/Math.tan(rad(16))/w),a=sd==='front'?.12:sd==='side'?1.45:Math.PI-.10; fly={T,a0:Math.atan2(camera.position.x-ctl.target.x,camera.position.z-ctl.target.z),a1:a,d0:Math.hypot(camera.position.x-ctl.target.x,camera.position.z-ctl.target.z),d,y0:camera.position.y,y1:zc[1]+.08,T0:ctl.target.clone(),k:0}; }
$('zoom').onclick=()=>zoomOn?view(side):zoom(side);
const tv=new THREE.Vector3();
function placeTags(){ if(!zoomOn||!skel) return; const g=skel.use.g,B=g.attributes.bind.array,M=g.attributes.mid.array,p=g.attributes.position.array,nn=g.attributes.normal.array,put=[]; for(const t of TAGS){ if(!roleOf[t.k]){ t.e.hidden=true; continue; } if(TAGS.g!==g){ TAGS.g=g; TAGS.forEach(q=>q.i=-1); } if(t.i<0){ let bd=9; const id=KEYS.indexOf(t.k); for(let i=0;i<M.length;i++) if(M[i]===id){ const wrong=/traps|lats|pec|rotator|delt/.test(t.k)&&t.k!=='lateral_delt'?false:false,d=Math.hypot(B[i*3]-t.p[0],B[i*3+1]-t.p[1],B[i*3+2]-t.p[2])+(wrong?1:0); if(d<bd){bd=d;t.i=i;} } }
  const i=t.i*3; tv.set(nn[i],nn[i+1],nn[i+2]).transformDirection(body.matrixWorld); const n=tv.clone(); tv.set(p[i],p[i+1],p[i+2]).applyMatrix4(body.matrixWorld); const face=n.dot(camera.position.clone().sub(tv).normalize()); tv.project(camera); const x=(tv.x*.5+.5)*stage.clientWidth,y=(.5-tv.y*.5)*stage.clientHeight,W=t.e.textContent.length*13+14;
  const sel=U.uSel.value>=0&&KEYS[U.uSel.value]!==t.k; const hit=put.some(q=>Math.abs(q[0]-x)<(q[2]+W)/2&&Math.abs(q[1]-y)<25); const v=INFO[t.k].v,cz=camera.position.z, off=MO.gear==='floor'||t.i<0?t.i<0:/traps|lats|rotator|posterior|erector/.test(t.k)?cz>.3:/pec/.test(t.k)?cz<-.1:false, deep=t.k==='teres_major'&&(U.uSel.value<0||KEYS[U.uSel.value]!==t.k); t.e.hidden=off||deep||face<.22||sel||hit||y<14||y>stage.clientHeight-14; if(!t.e.hidden) put.push([x,y,W]); t.e.style.transform=`translate(${Math.min(Math.max(x,W/2+2),stage.clientWidth-W/2-2)}px,${y}px) translate(-50%,-50%)`; } }
ctl.addEventListener('start',()=>{fly=null;});
// 확대 기준점: 두 손가락 사이(또는 마우스 위치)가 제자리에 있도록 시점을 함께 옮긴다
const touch=new Map(); let focus=null,distWas=0,bodyY=-.93; const fv=new THREE.Vector3(),fd=new THREE.Vector3(),fp=new THREE.Plane();
const spot=(x,y)=>{ const r=cv.getBoundingClientRect(); focus=[(x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2]; };
const mid=()=>{ if(touch.size===2){ const [p,q]=[...touch.values()]; spot((p[0]+q[0])/2,(p[1]+q[1])/2); } };
cv.addEventListener('pointerdown',e=>{ if(e.pointerType==='touch'){ touch.set(e.pointerId,[e.clientX,e.clientY]); mid(); } });
addEventListener('pointermove',e=>{ if(touch.has(e.pointerId)){ touch.set(e.pointerId,[e.clientX,e.clientY]); mid(); } });
for(const n of ['pointerup','pointercancel']) addEventListener(n,e=>touch.delete(e.pointerId));
cv.addEventListener('wheel',e=>spot(e.clientX,e.clientY),{passive:true});
function keepFocus(){ const d=camera.position.distanceTo(ctl.target); if(!fly&&focus&&distWas&&Math.abs(d-distWas)>1e-5){
    fd.copy(camera.position).sub(ctl.target).normalize(); fp.setFromNormalAndCoplanarPoint(fd,ctl.target); ray.setFromCamera(new THREE.Vector2(...focus),camera);
    if(ray.ray.intersectPlane(fp,fv)){ fv.sub(ctl.target).multiplyScalar(distWas/d-1); ctl.target.add(fv); camera.position.add(fv); }
    // 확대해서 볼 때는 몸이 제자리에 머물고 바가 움직이게 바꿈(보던 곳이 화면 밖으로 나가지 않도록)
    if(MO.bar&&follow<1&&d<distWas){ const s=-(1-follow)*(bodyY+.93); follow=1; world.position.y+=s; ctl.target.y+=s; camera.position.y+=s; cur=-1; } }
  distWas=d; const T=ctl.target; fv.set(Math.min(.6,Math.max(-.6,T.x)),Math.min(MO.range[0],Math.max(MO.range[1],T.y)),Math.min(1,Math.max(-1,T.z))).sub(T); if(fv.lengthSq()>1e-10){ T.add(fv); camera.position.add(fv); } }

const ray=new THREE.Raycaster(),nd=new THREE.Vector2(); let down=null;
let multi=false; cv.addEventListener('pointerdown',e=>{ multi=!e.isPrimary||(multi&&touch.size>1); down=[e.clientX,e.clientY]; });
cv.addEventListener('pointerup',e=>{ if(!down||!skel||multi||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6) return; const r=cv.getBoundingClientRect(); nd.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2); ray.setFromCamera(nd,camera);
  const T=[skel.use.m]; if(skel.hold&&skel.hold.h.visible) T.push(skel.hold.m); T.forEach(m=>m.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),3)); const hit=ray.intersectObjects(T,false)[0]; if(!hit){ select(null); return; } const G=hit.object.geometry.attributes; select(KEYS[G.mid.getX(hit.face.a)],G.bind.getX(hit.face.a)<0?'오른쪽 ':'왼쪽 '); });
// 근육 하나 고르기: 그 근육만 제 색으로 두고 나머지는 어둡게
let sel=null;
function select(k,sd=''){ sel=k; U.uSel.value=k?KEYS.indexOf(k):bad?99:-9; all('.chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k)); const b=$('pick'); b.hidden=!k; if(k&&skel){ if(roleOf[k]===3) showHold(true); skel.peek(k); b.innerHTML=''; const h=document.createElement('b'); h.textContent=sd+INFO[k].n+' · '+(INFO[k].q&&MO.gear==='bar'?'구분용 표시':ROLE[roleOf[k]]); b.append(h,INFO[k].t); } else if(skel) skel.peek(null); }
function showHold(on){ if(!skel||!skel.hold) return; skel.hold.h.visible=on; $('hold').setAttribute('aria-pressed',on); $('hold').textContent=on?'숨기기':'보기'; $('g3').hidden=!on; cur=-1; }
$('hold').onclick=()=>{ const on=!skel?.hold?.h.visible; if(!on&&sel&&roleOf[sel]===3) select(null); showHold(on); };
function chips(){ for(const n of [1,2,3]) $('g'+n).textContent=''; for(const k of [...MO.main,...MO.sub,...(MO.hold||[])]){ const I=INFO[k],b=document.createElement('button'); b.className='chip'; b.dataset.k=k; b.setAttribute('aria-pressed','false'); const i=document.createElement('i'); i.style.background=I.c; b.append(i,I.s||I.n); b.onclick=()=>{ if(sel===k){ select(null); return; } select(k); if(side!==I.v) zoomOn?zoom(I.v):view(I.v); }; $('g'+roleOf[k]).append(b);  } $('r3').hidden=!MO.hold; }
// 운동 바꾸기
function openEx(id,wrong=false){ const src=MOTIONS[id]||MOTIONS.pullup, m=wrong?{...src,...src.bad,name:src.name}:src, same=MO&&MO.id===id&&bad!==wrong, keep=[clock,scrub]; bad=wrong; MO=m; MO.id=MOTIONS[id]?id:'pullup'; MO.bar=m.gear==='bar'||m.gear==='neutral'; roleOf={}; m.main.forEach(k=>roleOf[k]=1); m.sub.forEach(k=>roleOf[k]=2); (m.hold||[]).forEach(k=>roleOf[k]=3);
  $('ttl').textContent=m.name; if($('exsel').value!==MO.id) $('exsel').value=MO.id; rod.visible=m.gear==='bar'; caps.forEach(c=>c.visible=m.gear==='bar'); neutral.visible=m.gear==='neutral'; floor.visible=!MO.bar; chair.visible=!!m.chair; if(m.chair) chair.position.set(0,0,m.chair); chips(); sel=null; U.uSel.value=bad?99:-9; $('pick').hidden=true; $('g3').hidden=true; $('hold').textContent='보기'; $('hold').setAttribute('aria-pressed','false');
  if(skel){ const t0=performance.now(); skel.load(); window.__ms=performance.now()-t0; } clock=0; cur=-1; scrub=null; const f=m.plan[0][1]===1&&m.plan[0][2]===1; $('e0').textContent=m.ends?m.ends[0]:MO.bar?'매달리기':f?'내려간 자세':'시작'; $('e1').textContent=m.ends?m.ends[1]:MO.bar&&id!=='scap_pullup'?'턱이 바 위':f?'선 자세':'힘 준 자세'; 
  $('form').hidden=!src.bad; $('form').textContent=bad?'바른 자세 보기':'잘못된 자세 보기'; $('form').setAttribute('aria-pressed',bad); document.documentElement.classList.toggle('bad',bad); if(lumbar) lumbar.color.set(bad?0xff3b2a:0xc9b388).convertSRGBToLinear();
  if(same){ [clock,scrub]=keep; if(side!=='side') zoomOn?zoom('side'):view('side'); } else view(m.side,true); }
$('form').onclick=()=>openEx(MO.id,!bad);
let lastW=0;
function size(){ const w=stage.clientWidth,h=stage.clientHeight; if(!w||!h) return; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); if(!lastW&&MO) view(MO.side,true); lastW=w; }
new ResizeObserver(size).observe(stage); size();
const cue=$('cue'),cb=cue.querySelector('b'),cs=cue.querySelector('span'); let last=0;
function paint(t,p){ show(t); if(scrub===null) $('pos').value=Math.round(t*1000); const c=p||{3:'멈춘 자세',4:''}; const h=(bad?'잘못된 자세 · ':'')+c[3], d=c[4]||(bad?MO.bad.name+'. 허리(빨간 부분)를 봐 주십시오.':''); if(cb.textContent!==h||cs.textContent!==d){cb.textContent=h;cs.textContent=d;} renderer.render(scene,camera); placeTags(); }
function tick(now){ requestAnimationFrame(tick); const dt=Math.min(.1,(now-last)/1000); last=now; if(!skel) return;
  if(playing) clock=(clock+dt*speed)%total();
  if(fly){ fly.k=Math.min(1,fly.k+dt*2); const e=smooth(fly.k); let da=((fly.a1-fly.a0+Math.PI*3)%(Math.PI*2))-Math.PI; const a=fly.a0+da*e,d=fly.d0+(fly.d-fly.d0)*e; ctl.target.lerpVectors(fly.T0,fly.T,e); camera.position.set(ctl.target.x+Math.sin(a)*d,fly.y0+(fly.y1-fly.y0)*e,ctl.target.z+Math.cos(a)*d); if(fly.k===1) fly=null; }
  ctl.update(); keepFocus(); if(scrub!==null) paint(scrub); else { const s=at(clock); paint(s.t,s.p); } }


// 처음 열 운동: 주소 뒤의 #운동이름. '머슬' 앱 안에서 열리면 그 운동만 보여 준다
const inApp=window.parent!==window&&/^#app-/.test(location.hash), first=()=>location.hash.replace(/^#(app-)?/,'')||'pullup';
for(const k in MOTIONS){ const o=document.createElement('option'); o.value=k; o.textContent=MOTIONS[k].name; $('exsel').append(o); }
$('exsel').onchange=e=>{ openEx(e.target.value); setPlay(true); }; document.documentElement.classList.toggle('inapp',inApp);
openEx(first()); addEventListener('hashchange',()=>openEx(first()));
fetch('models/bones.json').then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); }).then(D=>new Promise(r=>setTimeout(()=>r(D),30))).then(D=>{
  const t0=performance.now(); skel=buildSkel(D); openEx(MO.id); window.__ms=performance.now()-t0; msg(''); setPlay(playing); if(inApp) parent.postMessage('motion-ready','*');
  window.__test=(t,v,k,x)=>{ if(x){ const w=x[0]==='!',id=x.replace('!',''); if(id!==MO.id||w!==bad) openEx(id,w); } setPlay(false); scrub=t; if(k!==undefined) select(k); if(typeof v==='string') view(v,true); else if(v!=null){ const d=v[1]||3; camera.position.set(Math.sin(v[0])*d+(v[4]||0),v[2]??-.4,Math.cos(v[0])*d); ctl.target.set(v[4]||0,v[2]??-.4,0);} ctl.update(); paint(t); };
  if(!window.__hold) requestAnimationFrame(tick);
}).catch(e=>{ console.error(e); msg('뼈와 근육을 불러오지 못했습니다. 새로고침해 주십시오.'); });
})();
