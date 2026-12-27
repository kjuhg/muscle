// 관절 추가 장치: 움직이지 않는 근육 모형에 어깨·팔꿈치·손목·손가락·무릎 관절을 계산으로 넣는다.
// 좌표는 미터 단위, 오른쪽 몸(x<0) 기준으로 계산하고 왼쪽은 거울처럼 뒤집는다. +y 위, +z 앞.
(() => {
const V = (x, y, z) => [x, y, z];
const add = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]], sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const mul = (a, s) => [a[0]*s, a[1]*s, a[2]*s], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1/(len(a)||1));
const mix = (a, b, t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];
const num = (a, b, t) => a+(b-a)*t;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
const rad = d => d*Math.PI/180;
// 3x3 행렬 (행 우선)
const M = {
  aa(ax, t){ const [x,y,z]=ax, c=Math.cos(t), s=Math.sin(t), k=1-c;
    return [c+x*x*k, x*y*k-z*s, x*z*k+y*s, y*x*k+z*s, c+y*y*k, y*z*k-x*s, z*x*k-y*s, z*y*k+x*s, c+z*z*k]; },
  v:(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2], m[3]*p[0]+m[4]*p[1]+m[5]*p[2], m[6]*p[0]+m[7]*p[1]+m[8]*p[2]],
  m(a,b){ const o=[]; for(let r=0;r<3;r++)for(let c=0;c<3;c++)o.push(a[r*3]*b[c]+a[r*3+1]*b[c+3]+a[r*3+2]*b[c+6]); return o; },
  t:a=>[a[0],a[3],a[6],a[1],a[4],a[7],a[2],a[5],a[8]],
  cols:(a,b,c)=>[a[0],b[0],c[0],a[1],b[1],c[1],a[2],b[2],c[2]],
};
const orth = (v, a) => norm(sub(v, mul(a, dot(v, a))));   // a에 수직인 성분
const signed = (a, b, ax) => Math.atan2(dot(cross(a, b), ax), dot(a, b));

// ── 원래 자세의 관절 위치
const SC = V(-.02,.57,.02), J = V(-.172,.548,-.032), EL = V(-.237,.265,-.042), WR = V(-.281,0,.018);
const KN = V(-.298,-.078,.040), PIP = V(-.298,-.112,.052), GRIP = V(-0.28139,-0.08329,0.0706);
const HIP = V(-.095,-.005,-.012), KNEE = V(-.088,-.455,-.025), ANK = V(-.098,-.845,-.045);
const L1 = len(sub(EL,J)), L2 = len(sub(WR,EL));
const u0 = norm(sub(EL,J)), f0 = norm(sub(WR,EL)), Z = V(0,0,1), X = V(1,0,0);
const hU = orth(cross(u0,Z),u0), hF = orth(cross(u0,Z),f0);
const MU0 = M.t(M.cols(u0,hU,cross(u0,hU))), MF0 = M.t(M.cols(f0,hF,cross(f0,hF)));
const d0 = norm(V(0.03184,-0.96559,0.25813)), n0 = orth(V(-0.03667,0.25696,0.96573),d0),   // 손바닥 방향(손가락 관절선이 봉과 나란하도록)
  MH0 = M.t(M.cols(d0,n0,cross(d0,n0)));

const FB = cross(d0,n0);                       // 손이 쥔 봉의 방향
const T1 = len(sub(KNEE,HIP)), T2 = len(sub(ANK,KNEE)), q0 = norm(sub(KNEE,HIP)), s0 = norm(sub(ANK,KNEE));
const kX = orth(X,q0), MQ0 = M.t(M.cols(q0,kX,cross(q0,kX))), k0 = signed(q0,s0,kX);
const clampA = x => Math.acos(Math.max(-1,Math.min(1,x)));
// 회전 행렬 → 축·각도
const logm = m => { const a = clampA((m[0]+m[4]+m[8]-1)/2); if (a<1e-6) return [X,0]; return [norm([m[7]-m[5],m[2]-m[6],m[3]-m[1]]),a]; };

// ── 등뼈: 골반(L5 아래)에서 목 아래(T1)까지 마디마다 조금씩 움직인다
// sp 허리 굽힘(+말림, -젖힘), th 등 위쪽 굽힘, lat 옆으로 굽힘(+오른쪽), tw 비틀기(+왼쪽). 모두 도(°)
// [원반 높이, 앞뒤 위치, 허리 굽힘 몫, 등 굽힘 몫, 옆 굽힘 몫, 비틀기 몫]
const DISC=[[.125,-.015,.20,0,.07,.03],[.151,0,.21,0,.09,.03],[.181,.005,.18,0,.10,.03],[.211,.005,.14,0,.10,.03],[.242,0,.10,0,.10,.04],[.275,-.010,.08,.02,.10,.06],[.311,-.020,.05,.06,.10,.12],[.347,-.030,.04,.10,.09,.14],
  [.381,-.036,0,.12,.07,.13],[.414,-.040,0,.13,.06,.12],[.445,-.044,0,.13,.04,.10],[.474,-.046,0,.12,.03,.08],[.502,-.047,0,.11,.02,.05],[.528,-.046,0,.09,.02,.03],[.553,-.044,0,.06,.01,.01],[.578,-.040,0,.04,0,0],[.601,-.034,0,.02,0,0]];
const SP0=.085, SPN=100, SPH=.0055, GIR=.54;      // GIR: 어깨·가슴뼈가 따라가는 등뼈 높이(T4)
const TV=['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth'], TY=[.615,.590,.5655,.5405,.515,.488,.4595,.4295,.3975,.364,.329,.293];
const VERT={'Fifth lumbar vertebra':.138,'Fourth lumbar vertebra':.166,'Third lumbar vertebra':.196,'Second lumbar vertebra':.226,'First lumbar vertebra':.258}, RIB={};
TV.forEach((n,i)=>{ VERT[n+' thoracic vertebra']=TY[i]; for(const s of ['Left ','Right ']){ const r=s+n.toLowerCase()+' rib'; if(i>9) VERT[r]=TY[i]; else RIB[r]=TY[i]; } });
const DW=(()=>{ const W=[],tot=[0,0,0,0]; for(let i=1;i<=SPN;i++){ const y=SP0+(i-.5)*SPH, d=[0,0,0,0]; let z=0,w=0; for(const D of DISC){ const g=Math.exp(-(((y-D[0])/.012)**2)); for(let k=0;k<4;k++) d[k]+=g*D[2+k]; z+=D[1]*g; w+=g; } d.forEach((x,k)=>tot[k]+=x); W.push([y,w>1e-6?z/w:-.03,d]); } return W.map(([y,z,d])=>[V(0,y,z),d.map((x,k)=>x/tot[k])]); })();
function curve(q){ const A=[q.sp||0,q.th||0,q.lat||0,q.tw||0].map(rad); if(!A.some(x=>Math.abs(x)>1e-5)) return null;
  let R=[1,0,0,0,1,0,0,0,1],T=V(0,0,0); const out=[[R,T]];
  for(const [c,w] of DW){ const v=V(A[0]*w[0]+A[1]*w[1],A[3]*w[3],A[2]*w[2]),a=len(v),r=a>1e-9?M.aa(mul(v,1/a),a):[1,0,0,0,1,0,0,0,1]; T=add(M.v(R,sub(c,M.v(r,c))),T); R=M.m(R,r); out.push([R,T]); } return out; }
const frame=(C,y)=>{ if(!C) return [[1,0,0,0,1,0,0,0,1],V(0,0,0)]; const x=Math.min(SPN,Math.max(0,(y-SP0)/SPH)),i=Math.min(SPN-1,x|0),k=x-i,a=C[i],b=C[i+1]; return [a[0].map((v,q)=>v+(b[0][q]-v)*k),mix(a[1],b[1],k)]; };
// 원래 높이 y의 마디를 따라 옮긴다
function lift(P,p,y){ if(!P.cv) return p; const [R,T]=frame(P.cv,y); return add(M.v(R,p),T); }
const top=(P,p)=>lift(P,p,GIR);
// 갈비뼈: 뒤쪽 끝(a)은 등뼈 마디를, 앞쪽 끝(b)은 가슴뼈를 따라가는 단단한 뼈
function rib(P,p,lv,a,b){ if(!P.cv) return p; const A=lift(P,a,lv),B=top(P,b),u=norm(sub(b,a)),v=norm(sub(B,A)),h=orth(V(0,1,0),u),hh=orth(M.v(frame(P.cv,(lv+GIR)/2)[0],h),v);
  return add(mix(A,B,.5),M.v(M.m(M.cols(v,hh,cross(v,hh)),M.t(M.cols(u,h,cross(u,h)))),sub(p,mix(a,b,.5)))); }
// 근육 각 점이 따라갈 등뼈 높이
function level(g,p){ const x=p[0],y=p[1];
  if(g==='upper_traps') return num(y,GIR,ss(-.015,-.11,x)); if(g==='mid_traps'||g==='rhomboids') return num(y,GIR,ss(-.01,-.08,x)); if(g==='lower_traps') return num(y,GIR,ss(-.01,-.09,x)*ss(.33,.5,y));
  if(g==='upper_lats'||g==='lower_lats') return num(y,GIR,ss(-.05,-.14,x)*ss(.30,.42,y)); if(g==='rectus_abdominis') return num(y,GIR,ss(.20,.40,y)); if(g==='obliques') return num(y,GIR,ss(.15,.29,y)); if(g==='erector_spinae') return y; return GIR; }

// 자세 하나를 계산한다. q는 motions.js의 운동별 설명값
// root:{R 몸통 회전, l 몸 안의 점, w 그 점의 세계 위치}, sc 날개뼈, arm 팔, leg 다리, nk 목 각도
function pose(q){
  const cv = curve(q), C = {cv}, [RX,toT] = frame(cv,GIR);
  // root.top: 몸통 회전과 기준점이 골반이 아니라 가슴통 기준
  const Rt = q.root.top ? M.m(q.root.R, M.t(RX)) : q.root.R, Ri = M.t(Rt), T = sub(q.root.w, M.v(Rt, q.root.top ? top(C,q.root.l) : q.root.l)), inP = p => M.v(Ri, sub(p,T)), inD = d => M.v(Ri,d);
  const aP = p => cv ? M.v(M.t(RX), sub(inP(p),toT)) : inP(p), aD = d => cv ? M.v(M.t(RX), inD(d)) : inD(d);   // 세계 → 가슴통
  const S = Object.assign({lift:0,back:0,tip:0,spin:0,gl:[0,0,0]}, q.sc);
  const Rsc = M.m(M.aa(V(0,1,0), rad(S.back)), M.aa(Z, -rad(S.lift))), AC = V(-.165,.578,-.045), Rsp = M.m(M.aa(X, -rad(S.tip)), M.aa(Z, -rad(S.spin)));
  const girdle = p => add(SC, M.v(Rsc, sub(p,SC)));
  const scap = p => { const w = ss(-.03,-.075,p[2])*ss(-.02,-.07,p[0]); return girdle(w>0 ? mix(p, add(S.gl, add(AC, M.v(Rsp, sub(p,AC)))), w) : p); };
  const blade = p => girdle(add(S.gl, add(AC, M.v(Rsp, sub(p,AC))))), Jp = blade(J);
  const A = q.arm; let u,f,h,el,wr,RH;
  if (A.grip){                                   // 손 위치로 팔꿈치를 구한다
    const gp = A.world?aP(A.grip):A.grip, dT = norm(A.world?aD(A.d):A.d), nT = orth(A.world?aD(A.n):A.n, dT);
    RH = M.m(M.cols(dT,nT,cross(dT,nT)), MH0); wr = sub(gp, M.v(RH, sub(A.at||GRIP,WR)));
    const D = sub(wr,Jp), dir = norm(D), Lm = Math.min(len(D), (L1+L2)*.9985), a = (L1*L1-L2*L2+Lm*Lm)/(2*Lm), rr = Math.sqrt(Math.max(0,L1*L1-a*a));
    const pole = orth(A.world?aD(A.pole):A.pole, dir);
    el = add(Jp, add(mul(dir,a), mul(pole,rr))); u = norm(sub(el,Jp)); f = norm(sub(wr,el)); h = norm(cross(u,f));
    if (len(D)>(L1+L2)*.9985) wr = add(el, mul(f,L2));
  } else {                                       // 위팔 방향과 팔꿈치 각도로 정한다
    u = norm(A.world?aD(A.u):A.u); h = orth(A.world?aD(A.h):A.h, u); f = M.v(M.aa(h,rad(A.bend)), u); el = add(Jp, mul(u,L1)); wr = add(el, mul(f,L2));
  }
  const RU = M.m(M.cols(u,h,cross(u,h)), MU0), RF = M.m(M.cols(f,h,cross(f,h)), MF0);
  if (!RH){ RH = M.m(M.aa(f, rad(A.tw||0)), RF); if (A.wext) RH = M.m(M.aa(norm(M.v(RH,FB)), rad(A.wext)), RH); }
  const ax = norm(cross(u0,u)), al = clampA(dot(u0,u)), sw = M.aa(ax,al), tw = signed(M.v(sw,hU), h, u);
  const partU = w => M.m(M.aa(ax,al*w), M.aa(u0,tw*w));
  const bend = clampA(dot(u,f)), bend0 = signed(u0,orth(f0,hU),hU), partE = w => M.m(M.aa(h,(bend-bend0)*w), RU);
  const th = signed(orth(M.v(RF,FB),f), orth(M.v(RH,FB),f), f), partF = w => M.m(M.aa(f,th*w), RF);
  // 다리: 각도로 주거나, 발목 위치로 무릎을 구한다
  const G = q.leg; let Rh, kn, Ra;
  if (G.ankle){
    const a1 = inP(G.ankle), D = sub(a1,HIP), dir = norm(D), Lm = Math.min(len(D),(T1+T2)*.9995), a = (T1*T1-T2*T2+Lm*Lm)/(2*Lm), rr = Math.sqrt(Math.max(0,T1*T1-a*a)), po = orth(inD(G.pole),dir);
    const k = add(HIP, add(mul(dir,a), mul(po,rr))), tq = norm(sub(k,HIP)), ts = norm(sub(a1,k)); let hh = cross(tq,ts); hh = len(hh)<.02 ? orth(cross(po,dir),tq) : norm(hh);
    Rh = M.m(M.cols(tq,hh,cross(tq,hh)), MQ0); kn = signed(tq,ts,hh)-k0;
    const Rs = M.m(Rh, M.aa(kX,kn)), Rf = M.m(Ri, M.m(M.aa(V(0,1,0), rad(G.yaw||0)), M.aa(X, rad(G.pitch||0)))); Ra = M.m(M.t(Rs), Rf);
  } else { Rh = M.m(M.aa(X,-rad(G.flex||0)), M.aa(Z,-rad(G.abd||0))); kn = rad(G.knee||0); Ra = M.aa(X,rad(G.ank||0)); }
  const [hA,hW] = logm(Rh), [aA,aW] = logm(Ra);
  return {cv,Rt,T,scap,girdle,blade,Jp,el,wr,u,f,h,RU,RF,RH,partU,partE,partF,th,tw,al,bend,nk:q.nk||0,hA,hW,aA,aW,kn,Rh};
}
// 허리를 편 채 손·다리만 쓰는 좌표 도우미
const world = (P,p) => add(P.T, M.v(P.Rt,p));

const TAB = 24;
function tables(P){ P.TU=[];P.TE=[];P.TF=[]; for(let i=0;i<=TAB;i++){ const w=i/TAB; P.TU.push(P.partU(w));P.TE.push(P.partE(w));P.TF.push(P.partF(w)); } return P; }
const look = (T,w) => { const x=w*TAB, i=Math.min(TAB-1,x|0), k=x-i, a=T[i], b=T[i+1]; return a.map((v,q)=>v+(b[q]-v)*k); };

// 팔 전체(위팔→아래팔→손) 변형
function arm(P,p,wS){
  const dE = dot(sub(p,EL), norm(add(u0,f0)));
  const wE = ss(-.045,.045,dE);
  let o;
  if (wE<=0) o = add(P.Jp, M.v(look(P.TU,wS), sub(p,J)));
  else if (wE<1) o = add(P.el, M.v(look(P.TE,wE), sub(p,EL)));
  else {
    const s = Math.min(1,Math.max(0,dot(sub(p,EL),f0)/L2));
    o = add(P.el, M.v(look(P.TF, s*s*(3-2*s)), sub(p,EL)));
    const dW = dot(sub(p,WR), f0), wH = ss(-.022,.022,dW);
    if (wH>0) o = mix(o, hand0(P,p), wH);
  }
  if (wE>0 && wE<1 && wS<1) o = mix(add(P.Jp, M.v(look(P.TU,wS), sub(p,J))), o, wE);
  return o;
}
// 손: 손가락은 봉을 감은 모양으로 미리 풀어 두었으므로 통째로 움직인다
function hand0(P,p){ return add(P.wr, M.v(P.RH, sub(p,WR))); }
function leg(P,p,wHip){
  let q = p;
  const wA = ss(.035,-.035,p[1]-ANK[1]); if (wA>0) q = add(ANK, M.v(M.aa(P.aA,P.aW*wA), sub(q,ANK)));
  const wK = ss(.055,-.055,p[1]-KNEE[1]); if (wK>0) q = add(KNEE, M.v(M.aa(kX,P.kn*wK), sub(q,KNEE)));
  if (wHip>0) q = add(HIP, M.v(M.aa(P.hA,P.hW*wHip), sub(q,HIP)));
  return q;
}
// 골반에 붙은 쪽은 골반을, 넓적다리 쪽은 넓적다리를 따라가는 정도
const hipW = (g,n,p) => g==='lateral_hamstrings'||g==='medial_hamstrings' ? (n==='biceps_femoris_short_head'?1:ss(-.055,-.17,p[1]))
  : g==='adductors' ? ss(.045,.15,len(sub(p,V(-.025,-.035,.005)))) : g==='vastus_group' ? 1
  : g==='glute_max' ? ss(.12,.95,(.10-p[1])/.25*.55+(-p[0]-.03)/.12*.45) : g==='rectus_femoris' ? ss(.045,-.09,p[1]) : ss(.06,-.09,p[1]);

// 근육 묶음별 변형 규칙. wT: 팔쪽을 따라가는 정도
const ARM = new Set(['biceps','brachialis','triceps_long','triceps_lateral','triceps_medial','brachioradialis','forearm_extensors','forearm_flexors','hand_muscles']);
const LEG = new Set(['adductors','lateral_hamstrings','medial_hamstrings','rectus_femoris','vastus_group','gastrocnemius','soleus','tibialis_anterior','fibularis','foot_muscles','context_tendon','glute_max','glute_med','hip_rotators','hip_flexors']);
function deform(P,p,g,m){
  const alongU = dot(sub(p,J),u0);
  if (ARM.has(g)) return arm(P,p, g==='triceps_lateral'||g==='triceps_medial'||g==='brachialis' ? 1 : ss(-.03,.09,alongU));
  if (LEG.has(g)){
    // 종아리·정강이 근육: 아킬레스건이 없어 발목만 돌면 근육 길이가 그대로이므로, 발끝을 내리면(뒤꿈치 듦) 종아리를, 발끝을 들면 정강이 앞을 위쪽으로 줄인다
    if (g==='gastrocnemius'||g==='soleus'||g==='tibialis_anterior'){ const a=P.aA[0]*P.aW, ta=g==='tibialis_anterior', c=Math.max(-.4,Math.min(1,ta?-a/.5:a/.55)), top=g==='gastrocnemius'?-.372:g==='soleus'?-.475:-.473, w=ta?ss(-.84,-.74,p[1]):1;
      p = V(p[0], p[1]+(top-p[1])*.12*c*w, p[2]); }
    return leg(P,p, hipW(g,m,p));
  }
  if (g==='context_skin') return p[1]<-.4 ? leg(P,p,1) : arm(P,p,1);
  if (g==='context_bone'){
    if (p[1]<-.3) return leg(P,p,1);
    if (p[1]<.2) return arm(P,p,1);
    if (p[1]<.605 && p[0]<-.022 && p[1]>.53) return P.scap(p);
    return neck(P,p);
  }
  if (/delt/.test(g)){
    const w = ss(-.045,.085,alongU);
    const s = add(P.Jp, M.v(look(P.TU,w), sub(p,J)));
    // 쇄골·견갑극에 붙은 안쪽 끝은 날개뼈를 따라감
    return mix(P.scap(p), s, ss(-.10,-.165,p[0])*.6+.4*ss(-.03,.03,alongU));
  }
  if (g==='rotator_cuff') return mix(P.scap(p), arm(P,p,1), ss(-.165,-.205,p[0])*.6);
  if (g==='teres_major'){ const w = ss(-.115,-.19,p[0]); return mix(P.scap(p), add(P.Jp,M.v(look(P.TU,1),sub(p,J))), w); }
  if (g==='upper_lats'||g==='lower_lats'){
    const w = ss(-.115,-.195,p[0])*ss(.30,.44,p[1]);
    let q = mix(p, P.scap(p), Math.max(.8*ss(.36,.5,p[1]), .95*ss(.35,.43,p[1])*ss(-.05,-.09,p[2]))*ss(-.03,-.095,p[0]));
    return mix(q, add(P.Jp,M.v(look(P.TU,1),sub(p,J))), w);
  }
  if (g==='pec_major_lower'||g==='pec_major_upper'){
    const w = ss(-.085,-.205,p[0]);
    const q = mix(p, P.scap(p), ss(-.05,-.15,p[0])*(g==='pec_major_upper'?.9:.6)*ss(.36,.5,p[1]));
    return mix(q, add(P.Jp,M.v(look(P.TU,w),sub(p,J))), w);
  }
  if (g==='upper_traps') return mix(neck(P,p), P.scap(p), ss(-.015,-.11,p[0]));
  if (g==='mid_traps'||g==='lower_traps'||g==='rhomboids') return mix(p, P.scap(p), ss(-.01,-.09,p[0])*(g==='lower_traps'?ss(.33,.5,p[1]):1));
  if (g==='serratus_anterior') return mix(p, P.scap(p), ss(-.02,-.1,p[2])*.85);
  if (m==='pec_minor'||m==='subclavius') return mix(p, P.scap(p), ss(-.06,-.13,p[0]));
  if (m==='levator_scapulae') return mix(neck(P,p), P.scap(p), ss(.66,.58,p[1]));
  if (/^neck|body_context|erector/.test(g)) return neck(P,p);
  return p;
}
const NK = V(0,.63,-.03);
function neck(P,p){ const w = ss(.60,.72,p[1]); return w>0 ? add(NK, M.v(M.aa(X,rad(P.nk)*w), sub(p,NK))) : p; }

// 뼈: 근육과 달리 휘지 않고 통째로 움직인다
function bone0(P,p,k){
  if (k==='clav') return P.girdle(p);
  if (k==='scap') return P.blade(p);
  if (k==='hum') return add(P.Jp, M.v(P.TU[TAB], sub(p,J)));
  if (k==='fore') return add(P.el, M.v(P.RF, sub(p,EL)));
  if (k==='hand') return hand0(P,p);
  if (k==='neck'||k==='skull'){ const w = k==='skull'?1:ss(.58,.72,p[1]); return add(NK, M.v(M.aa(X,rad(P.nk)*w), sub(p,NK))); }
  if (k==='femur'||k==='pat'||k==='shin'||k==='foot'){
    let q = p; if (k==='foot') q = add(ANK, M.v(M.aa(P.aA,P.aW), sub(q,ANK)));
    if (k!=='femur') q = add(KNEE, M.v(M.aa(kX,P.kn*(k==='pat'?.46:1)), sub(q,KNEE)));
    return add(HIP, M.v(P.Rh, sub(q,HIP)));
  }
  return p;
}
const neckAt0 = (P,p,y) => add(NK, M.v(M.aa(X,rad(P.nk)*ss(.58,.72,y)), sub(p,NK)));
// 자뼈·노뼈: 팔꿈치 끝은 팔꿈치를, 손목 끝은 손을 따라가는 단단한 막대
const FE = {ulna:[[-.226,.259,-.052],[-.258,.016,.004]], radius:[[-.249,.250,-.030],[-.292,.018,.020]]};
function fore0(P,p,k){
  const [a,b] = FE[k], A = add(P.el, M.v(P.RF, sub(a,EL))), B = hand0(P,b);
  const u = norm(sub(b,a)), v = norm(sub(B,A)), h = orth(Z,u), hh = orth(M.v(look(P.TF,.5),h), v);
  return add(mix(A,B,.5), M.v(M.m(M.cols(v,hh,cross(v,hh)), M.t(M.cols(u,h,cross(u,h)))), sub(p,mix(a,b,.5))));
}
// 근육 끝을 뼈에 고정: 붙는 점 둘레(r0 안)는 뼈와 똑같이 움직이고 r1까지 서서히 풀린다
const ATT = {
  biceps_long_head:[['scap',[-.157,.573,-.038],.022,.10]], biceps_short_head:[['scap',[-.150,.566,-.010],.022,.10]], coracobrachialis:[['scap',[-.148,.562,-.010],.020,.09],['hum',[-.197,.438,-.039],.025,.09]],
  brachialis:[['ulna',[-.232,.222,-.033],.022,.075]],
  infraspinatus:[['scap',[-.095,.51,-.105],.05,.09],['hum',[-.196,.558,-.045],.018,.06]], supraspinatus:[['hum',[-.198,.570,-.020],.016,.055]], teres_minor:[['hum',[-.198,.545,-.042],.016,.06]], subscapularis:[['hum',[-.172,.546,-.010],.018,.07]],
};
const PAT=[['pat',[-.088,-.472,.022],.030,.10],['shin',[-.088,-.522,.012],.010,.036]], SHM=[['shin',[-.050,-.510,-.015],.035,.10]], SHL=[['shin',[-.122,-.485,-.030],.030,.09]];
Object.assign(ATT, {
  lateral_delt:[['scap',[-.183,.584,-.038],.026,.075]], glute_max:[['femur',[-.138,-.130,-.015],.045,.12]],
  rectus_femoris:PAT, vastus_lateralis:PAT, vastus_medialis:PAT, vastus_intermedius:PAT, semitendinosus:SHM, semimembranosus:SHM, gracilis:SHM, biceps_femoris_long_head:SHL, biceps_femoris_short_head:SHL,
  triceps_long:[['scap',[-.150,.525,-.050],.022,.10],['ulna',[-.232,.258,-.072],.026,.08]], triceps_lateral:[['ulna',[-.232,.258,-.072],.026,.08]], triceps_medial:[['ulna',[-.232,.252,-.066],.026,.08]],
});
const boneAt = (P,p,k) => k==='ulna'||k==='radius' ? fore0(P,p,k) : bone0(P,p,k);
function muscle0(P,p,g,n){
  let o = deform(P,p,g,n);
  const A = ATT[n]; if (A) for (const [k,c,a,b] of A){ const w = ss(b,a,len(sub(p,c))); if (w>0) o = mix(o, boneAt(P,p,k), w); }
  if (g==='serratus_anterior'){ const w = ss(-.055,-.095,p[2])*ss(-.045,-.07,p[0]); if (w>0) o = mix(o, P.blade(p), w); }
  if (g==='rhomboids'){ const w = ss(-.045,-.074,p[0]); if (w>0) o = mix(o, P.blade(p), w); }
  if (n==='brachioradialis'||n==='biceps_long_head'||n==='pronator_teres'||(g==='forearm_flexors'&&p[1]>.02)){ const w = n==='brachioradialis'?ss(.20,.06,p[1]):n==='biceps_long_head'?ss(.262,.232,p[1]):n==='pronator_teres'?ss(.21,.15,p[1]):ss(.20,.10,p[1])*ss(.02,.05,p[1]); if (w>0) o = mix(o, fore0(P,p,'radius'), w); }
  if (g==='forearm_flexors'){ const w = ss(.225,.262,p[1]); if (w>0) o = mix(o, bone0(P,p,'hum'), w); }
  return o;
}
// 바깥에서 쓰는 함수: 다리는 골반을, 팔·어깨·목은 가슴통을, 허리에 걸친 근육은 높이에 맞는 마디를 따른다
const LEGB = new Set(['femur','pat','shin','foot','pelvis']);
const bone = (P,p,k) => LEGB.has(k) ? bone0(P,p,k) : k==='neck'||k==='skull' ? lift(P, bone0(P,p,k), 9) : top(P, bone0(P,p,k)), fore = (P,p,k) => top(P, fore0(P,p,k)), hand = (P,p) => top(P, hand0(P,p)), neckAt = (P,p,y) => lift(P, neckAt0(P,p,y), 9);
const muscle = (P,p,g,n) => { const o = muscle0(P,p,g,n); return !P.cv||LEG.has(g) ? o : lift(P,o,level(g,p)); };
// 왼쪽 몸: 거울에 비친 자세를 따로 계산한다. q.L에 왼쪽만 다른 값(leg, arm, sc)을 적는다
const SX = m => [m[0],-m[1],-m[2],-m[3],m[4],m[5],-m[6],m[7],m[8]], sx = p => V(-p[0],p[1],p[2]);
const mirror = q => ({...q,...q.L,L:null,lat:-(q.lat||0),tw:-(q.tw||0),root:{...q.root,R:SX(q.root.R),l:sx(q.root.l),w:sx(q.root.w)}});
const pair = q => { const P = tables(pose(q)); P.M = q.L||q.lat||q.tw ? tables(pose(mirror(q))) : P; return P; };
const shoulder = q => { const P = pose(q); return world(P, top(P,P.Jp)); };
window.Rig = { VERT, RIB, GIR, rib, frame, pair, mirror, lift, top, shoulder, muscle, neckAt, fore, bone, world, hand, pose:q=>tables(pose(q)), deform, M, V, add, sub, mul, mix, ss, num, rad, len, norm, orth, cross, dot, GRIP, FB, HIP, KNEE, ANK, WR, J, L1, L2 };
})();
