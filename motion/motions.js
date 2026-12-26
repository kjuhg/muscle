// 운동별 동작. at(t): t=0 시작 자세, t=1 힘을 다 준 자세. 좌표는 미터(+y 위, +z 앞), 오른쪽 몸(x<0) 기준.
// main 주로 씀, sub 도와줌, hold 버텨줌. plan: [걸리는 초, 시작 t, 끝 t, 제목, 설명]
(() => {
const {M,V,num,ss,rad,norm,mix,GRIP,HIP} = Rig, X=V(1,0,0), Y=V(0,1,0), Z=V(0,0,1), I=[1,0,0,0,1,0,0,0,1], O=V(0,0,0);
const lean = d => M.aa(X, rad(d));                       // +면 앞으로 숙임
const HANG = {flex:7,knee:78,ank:26}, PRE=.12;
// 매달려 당기기 공통: 어깨가 먼저 내려가고 그다음 팔꿈치가 굽는다
function pull(o){ return e => {
  const tilt = num(3,o.tilt??15,e), lift = q => num(num(17,8,ss(0,PRE,q)),-6,ss(PRE,.95,q)), R = lean(-tilt), Ri = M.t(R);
  const Jy = q => Rig.add(V(-.02,.57,.02), M.v(M.aa(Z,-rad(lift(q))), Rig.sub(Rig.J,V(-.02,.57,.02))))[1];
  const reach = o.reach, by = e<=PRE ? Jy(e)+reach : num(Jy(PRE)+reach, o.top, (e-PRE)/(1-PRE)), bar = V(-o.x, by, num(.015,o.z??.125,ss(PRE*.5,1,e)));
  return {root:{R,l:V(0,bar[1],bar[2]),w:O}, nk:num(2,7,e), leg:{...HANG,flex:num(4,10,e)},
    sc:{lift:lift(e),back:num(7,-13,ss(.03,.95,e)),tip:num(12,-3,ss(.03,.9,e)),spin:num(26,0,ss(.02,.9,e)),gl:[num(.004,0,ss(0,.5,e)),0,num(num(.003,-.002,ss(0,.12,e)),-.005,ss(.25,1,e))]},
    arm:{grip:bar, d:M.v(Ri,o.d(e)), n:M.v(Ri,o.n), pole:o.pole(e)}};
}; }
const over = {x:.30,reach:.650,top:.622,d:e=>V(0,1,num(.10,.25,e)),n:Z,pole:e=>mix(V(-1,0,.35),V(-.45,-1,-.05),ss(0,.8,e))};
// 서서 하는 운동 공통
// 무릎은 잠그지 않고 살짝 굽힌다. L: 엉덩이를 뒤로 빼며 상체를 기울인 각도
const soft = (L=0,y=.8885,z=-.022) => ({root:{R:lean(L),l:V(0,HIP[1],HIP[2]),w:V(0,y,z)}, nk:-L*.5, leg:{ankle:V(-.112,.055,-.040),pole:V(-.14,.1,1),yaw:-8}});
const stand = soft();
const PULLPLAN=[[1.0,0,0,'매달리기','어깨가 귀에 붙지 않게 가볍게 힘을 줍니다.'],[1.0,0,.12,'날개뼈 먼저','팔은 편 채 어깨만 아래로 내립니다.'],[1.8,.12,1,'당겨 올라가기','내쉬며 팔꿈치를 옆구리 쪽으로 끌어내립니다. 다리는 흔들지 않습니다.'],[.8,1,1,'맨 위에서 멈춤','턱이 바를 넘습니다. 목만 빼지 않습니다.'],[3.0,1,0,'천천히 내려오기','들이쉬며 팔이 다 펴질 때까지 버팁니다.']];
const lift3=(a,b,c,d)=>[[.8,0,0,...a],[1.6,0,1,...b],[.7,1,1,...c],[2.4,1,0,...d]];

window.MOTIONS = {
pullup:{name:'풀업',side:'back',gear:'bar',at:pull(over),range:[.33,-1.95],main:['lats','teres_major'],sub:['lower_traps','mid_traps','upper_traps','rhomboids','posterior_delt','rotator_cuff','pec_major_lower','biceps','brachialis','brachioradialis'],hold:['forearm_flexors','rectus_abdominis','obliques','erector_spinae'],plan:PULLPLAN},
negative_pullup:{name:'네거티브 풀업',like:'pullup',plan:[[1.2,1,1,'맨 위에서 시작','의자를 딛거나 점프해 올라온 자세입니다.'],[6,1,0,'5초 이상 버티며 내려오기','팔이 다 펴질 때까지 같은 속도로 내려옵니다.'],[1,0,0,'발 딛고 다시 준비','다시 의자나 점프로 올라갑니다.']]},
chinup:{name:'친업',side:'back',gear:'bar',range:[.33,-1.95],at:pull({x:.20,reach:.667,top:.615,z:.135,tilt:14,d:e=>V(0,1,num(.05,-.12,e)),n:V(0,0,-1),pole:e=>mix(V(-.35,0,1),V(-.12,-1,.35),ss(0,.6,e))}),
  main:['lats','biceps'],sub:['brachialis','teres_major','rhomboids','lower_traps','pec_major_lower'],hold:['forearm_flexors','rectus_abdominis'],
  plan:[[1.0,0,0,'매달리기','손바닥이 얼굴을 보게, 어깨너비로 잡습니다.'],[1.0,0,.12,'날개뼈 먼저','팔은 편 채 어깨만 아래로 내립니다.'],[1.8,.12,1,'당겨 올라가기','내쉬며 팔꿈치를 앞에서 옆구리로 끌어내립니다.'],[.8,1,1,'맨 위에서 멈춤','가슴을 펴고 턱이 바를 넘습니다.'],[3.0,1,0,'천천히 내려오기','들이쉬며 팔이 다 펴질 때까지 버팁니다.']]},
neutral_pullup:{name:'뉴트럴 그립 풀업',side:'back',gear:'neutral',range:[.33,-1.95],at:pull({x:.22,reach:.662,top:.625,z:.12,tilt:13,d:e=>V(0,1,num(.05,.10,e)),n:X,pole:e=>mix(V(-.6,0,.8),V(-.22,-1,.15),ss(0,.65,e))}),
  main:['lats'],sub:['biceps','brachioradialis','brachialis','teres_major','rhomboids','lower_traps'],hold:['forearm_flexors','rectus_abdominis'],
  plan:[[1.0,0,0,'매달리기','손바닥이 서로 마주 보게 잡습니다.'],...PULLPLAN.slice(1)]},
scap_pullup:{name:'스캐퓰러 풀업',side:'back',gear:'bar',range:[.1,-1.95],
  at:t=>{ const lift=num(17,3,t),R=lean(-num(3,7,t)),Ri=M.t(R),jy=.57+(-.152*-Math.sin(rad(lift)))*1+(-.022*Math.cos(rad(lift))),b=V(-.30,jy+.650,num(.015,.03,t));
    return {root:{R,l:V(0,b[1],b[2]),w:O},nk:num(2,5,t),leg:{...HANG,flex:5},sc:{lift,back:num(7,-6,t),tip:num(12,8,t),spin:num(26,20,t),gl:[num(.004,.001,t),0,num(.003,-.003,t)]},arm:{grip:b,d:M.v(Ri,V(0,1,.1)),n:M.v(Ri,Z),pole:V(-1,0,.35)}}; },
  main:['lower_traps','lats'],sub:['rhomboids'],hold:['forearm_flexors'],
  plan:lift3(['매달리기','팔을 펴고 어깨를 귀 쪽으로 풀어 줍니다.'],['어깨만 내리기','팔꿈치는 굽히지 않고 날개뼈를 끌어내립니다.'],['잠깐 멈춤','목이 길어진 느낌으로 1초 버팁니다.'],['천천히 풀기','어깨가 다시 올라가게 천천히 놓습니다.'])},
db_shoulder_press:{name:'덤벨 숄더프레스',side:'front',gear:'db',range:[2.25,0],
  at:t=>{ const y=num(.665,1.272,t); return {...stand,sc:{lift:num(1,15,t),back:num(-3,3,t),tip:num(1,18,t),spin:num(5,33,t),gl:[0,0,num(-.002,.004,t)]},arm:{grip:V(-num(.365,.225,ss(.35,1,t)),y,num(.050,.005,t)),d:V(num(0,.05,t),1,-.05),n:Z,pole:V(-1,-.75,.62)}}; },
  main:['anterior_delt','lateral_delt'],sub:['triceps_long','triceps_lateral','triceps_medial','upper_traps'],
  plan:lift3(['준비','덤벨은 귀 옆, 팔꿈치는 손목 아래이면서 몸보다 살짝 앞에 둡니다.'],['밀어 올리기','내쉬며 밉니다. 배에 힘을 주어 허리가 젖혀지지 않게 합니다.'],['맨 위에서 멈춤','팔꿈치를 세게 잠그지 않습니다.'],['천천히 내리기','들이쉬며 귀 높이까지 내립니다. 아래팔은 세운 채 둡니다.'])},
db_lateral_raise:{name:'사이드 레터럴 레이즈',side:'front',gear:'db',range:[1.95,0],
  at:t=>{ const a=rad(num(11,82,t)),b=rad(20),u=V(-Math.sin(a)*Math.cos(b),-Math.cos(a),Math.sin(a)*Math.sin(b)-num(.20,0,t)); return {...soft(10,.886,-.060),sc:{lift:num(0,6,t),back:-1,tip:num(0,8,t),spin:num(0,19,t)},arm:{world:true,u,h:Rig.cross(u,V(.12,num(-.1,.02,t),1)),bend:27,tw:-90}}; },
  main:['lateral_delt'],sub:['upper_traps','anterior_delt'],
  plan:lift3(['준비','무릎과 팔꿈치를 살짝 굽힙니다. 허리는 편 채 엉덩이만 조금 뒤로 뺍니다.'],['옆으로 들기','내쉬며 팔꿈치부터 올립니다. 몸보다 살짝 앞쪽 길입니다.'],['잠깐 멈춤','어깨 높이까지만. 손이 팔꿈치보다 높지 않게 합니다.'],['천천히 내리기','들이쉬며 내립니다. 팔꿈치와 상체 각도는 그대로 둡니다.'])},
db_curl:{name:'덤벨 컬',side:'front',gear:'db',range:[1.95,0],
  at:t=>({...stand,sc:{back:-2},arm:{u:V(-.12,-1,num(-.02,.16,ss(.5,1,t))),h:V(-1,-.10,-.20),bend:num(9,138,t),tw:0,wext:0}}),
  main:['biceps'],sub:['brachialis','brachioradialis'],
  plan:lift3(['준비','무릎을 살짝 풀고 손바닥이 앞을 보게, 팔꿈치는 옆구리에 둡니다.'],['굽혀 올리기','내쉬며 아래팔만 올립니다. 상체를 뒤로 젖히지 않습니다.'],['맨 위에서 멈춤','손목을 편 채 1초 조입니다.'],['천천히 내리기','들이쉬며 팔이 거의 펴질 때까지 버팁니다.'])},
hammer_curl:{name:'해머 컬',side:'front',gear:'db',range:[1.95,0],
  at:t=>({...stand,sc:{back:-2},arm:{u:V(-.12,-1,num(-.02,.12,ss(.5,1,t))),h:V(-1,-.06,-.14),bend:num(9,132,t),tw:-90}}),
  main:['brachialis','brachioradialis'],sub:['biceps'],
  plan:lift3(['준비','무릎을 살짝 풀고 손바닥이 서로 마주 보게 듭니다.'],['굽혀 올리기','내쉬며 엄지가 위로 가게 올립니다. 팔꿈치는 옆구리에 둡니다.'],['맨 위에서 멈춤','손목이 꺾이지 않게 합니다.'],['천천히 내리기','들이쉬며 팔이 거의 펴질 때까지 버팁니다.'])},
db_overhead_ext:{name:'덤벨 오버헤드 익스텐션',side:'back',gear:'db',range:[2.30,0],
  at:t=>({...stand,nk:3,sc:{lift:14,back:4,tip:16,spin:32,gl:[0,0,.004]},arm:{u:V(-.10,1,num(.26,.10,t)),h:V(-1,-.1,.12),bend:num(122,9,t),tw:-90}}),
  main:['triceps_long'],sub:['triceps_lateral','triceps_medial'],
  plan:lift3(['준비','팔꿈치를 귀 옆에 세웁니다. 배에 힘을 주어 허리가 젖혀지지 않게 합니다.'],['펴 올리기','내쉬며 아래팔만 폅니다. 팔꿈치가 옆으로 벌어지지 않게 합니다.'],['맨 위에서 멈춤','팔 뒤쪽을 조입니다.'],['천천히 내리기','들이쉬며 머리 뒤로 깊게 내려 늘려 줍니다.'])},
pushup:{name:'푸시업',ends:['바닥 가까이','팔 편 자세'],side:'side',gear:'floor',hand:'open',range:[1.0,-.02],wide:2.1,zoom:[0,.36,.50,.95,1.0],
  at:s=>{ const t=1-s, ph=num(20.9,5.5,t), R=lean(90-ph), foot=V(0,-.885,.055);     // t: 0 위, 1 바닥
    return {root:{R,l:foot,w:V(0,.018,-.90)},nk:-8,leg:{flex:0,knee:3,ank:-3},
      sc:{lift:num(3,3,t),back:num(8,-9,t),tip:num(11,5,t),spin:num(20,16,t),gl:[0,0,num(.002,-.004,t)]},
      arm:{world:true,grip:V(-.275,.032,.415),at:V(-.293,-.062,.040),d:V(.10,0,1),n:V(0,-1,0),pole:mix(V(-.6,.4,-1),V(-.75,.9,-.75),t)}}; },
  main:['pec_major_upper','pec_major_lower'],sub:['anterior_delt','triceps_long','triceps_lateral','triceps_medial','serratus_anterior'],
  plan:[[.8,1,1,'준비','손은 어깨보다 조금 넓게, 머리부터 발끝까지 일직선으로 버팁니다.'],[2.2,1,0,'천천히 내려가기','들이쉬며 내려갑니다. 팔꿈치는 몸에서 45도쯤 벌립니다.'],[.5,0,0,'바닥 가까이에서 멈춤','배와 엉덩이에 힘을 주어 허리가 꺼지지 않게 합니다.'],[1.4,0,1,'밀어 올리기','내쉬며 팔꿈치가 거의 펴질 때까지 밀어냅니다.']]},
bw_squat:{name:'맨몸 스쿼트',side:'side',zoom:[0,.62,-.05,1.15,.95],gear:'floor',hand:'open',range:[1.85,0],
  at:s=>{ const t=1-s, L=num(2,38,t); return {sp:num(0,6,ss(.5,1,t)),root:{R:lean(L-num(0,6,ss(.5,1,t))),l:V(0,HIP[1],HIP[2]),w:V(0,num(.889,.440,t),num(-.016,-.238,t))},nk:-num(0,20,t),sc:{lift:num(0,4,t),back:num(0,5,t),spin:num(0,5,t)},
    leg:{ankle:V(-.165,.055,-.040),pole:V(-.38,.1,1),yaw:-18},arm:{world:true,u:V(-.12,-num(1,.05,ss(0,.8,t)),num(.05,1,ss(0,.8,t))),h:V(-1,0,0),bend:10,tw:-90}}; },
  main:['rectus_femoris','vastus_group','glute_max'],sub:['adductors','hamstrings'],
  plan:[[.8,1,1,'준비','발은 어깨너비, 발끝은 살짝 바깥으로 둡니다.'],[2.2,1,0,'앉기','들이쉬며 엉덩이를 뒤로 뺍니다. 무릎은 발끝과 같은 방향입니다.'],[.6,0,0,'맨 아래에서 멈춤','허벅지가 바닥과 나란할 즈음. 뒤꿈치가 뜨지 않게 합니다.'],[1.5,0,1,'일어서기','내쉬며 일어납니다. 무릎이 안으로 모이지 않게 합니다.']]},
db_rdl:{name:'덤벨 루마니안 데드리프트',side:'side',gear:'db',range:[1.85,0],zoom:[0,.75,-.02,1.2,1.0],
  at:s=>{ const t=1-s, L=num(1,65,t); return {root:{R:lean(L),l:V(0,HIP[1],HIP[2]),w:V(0,num(.886,.850,t),num(-.018,-.195,t))},nk:-num(0,10,t),sc:{lift:-1,back:-4},
    leg:{ankle:V(-.105,.055,-.040),pole:V(-.05,.1,1),yaw:-4},arm:{world:true,grip:mix(V(-.225,.735,.075),V(-.205,.432,.070),t),d:V(0,-1,.05),n:V(.25,0,-1),pole:V(-1,0,-.3)}}; },
  main:['hamstrings','glute_max'],sub:['erector_spinae','forearm_flexors'],
  plan:[[.8,1,1,'준비','무릎을 살짝 풀고 덤벨을 허벅지 앞에 둡니다.'],[2.4,1,0,'엉덩이를 뒤로','들이쉬며 숙입니다. 허리는 펴고 덤벨은 다리에 붙여 내립니다.'],[.5,0,0,'맨 아래에서 멈춤','허벅지 뒤가 당기는 곳까지만. 무릎은 더 굽히지 않습니다.'],[1.5,0,1,'일어서기','내쉬며 엉덩이를 앞으로 밉니다. 허리를 뒤로 젖히지 않습니다.']]},
db_bent_row:{name:'덤벨 벤트오버 로우',side:'back',gear:'db',range:[1.55,0],zoom:[0,1.0,.10,1.0,1.0],
  at:t=>({root:{R:lean(58),l:V(0,HIP[1],HIP[2]),w:V(0,.848,-.185)},nk:-9,sc:{lift:num(2,-3,t),back:num(9,-12,t),tip:num(1,-2,t),spin:num(3,0,t),gl:[0,0,num(.002,-.005,t)]},
    leg:{ankle:V(-.115,.055,-.040),pole:V(-.08,.1,1),yaw:-6},arm:{world:true,grip:mix(V(-.215,.463,.300),V(-.275,.915,.050),t),d:V(0,-1,0),n:mix(V(.45,0,-1),V(1,0,-.15),t),pole:V(-.28,.9,-.8)}}),
  main:['lats','mid_traps','rhomboids'],sub:['biceps','posterior_delt','erector_spinae','lower_traps','teres_major'],
  plan:lift3(['준비','무릎을 살짝 굽히고 허리를 편 채 엉덩이를 뒤로 빼 숙입니다.'],['당겨 올리기','내쉬며 덤벨을 골반 쪽으로, 팔꿈치를 뒤로 끌어올립니다.'],['맨 위에서 멈춤','날개뼈를 모읍니다. 어깨가 귀로 솟지 않게 합니다.'],['천천히 내리기','들이쉬며 팔이 펴질 때까지 내립니다. 상체는 들썩이지 않습니다.'])},
hip_bridge:{name:'힙 브릿지',side:'side',gear:'floor',hand:'open',range:[.85,-.02],wide:1.75,zoom:[0,.28,.10,.8,1.0],
  at:t=>{ const a=num(0,21,t),R=lean(-90-a); return {root:{R,l:V(0,.50,-.135),w:V(0,.012,-.42)},nk:num(2,20,t),sc:{lift:0,back:-3},
    leg:{ankle:V(-.115,.055,.420),pole:V(-.02,1,.15),yaw:-4},arm:{world:true,u:V(-.25,-.075,1),h:V(-1,0,-.25),bend:6,tw:180}}; },
  main:['glute_max'],sub:['hamstrings'],
  plan:lift3(['준비','누워서 무릎을 세우고 발은 엉덩이 가까이 둡니다.'],['엉덩이 들기','내쉬며 발뒤꿈치로 밉니다. 허리가 아니라 엉덩이 힘으로 듭니다.'],['맨 위에서 멈춤','어깨부터 무릎까지 일직선. 정강이는 세우고 허리는 젖히지 않습니다.'],['천천히 내리기','들이쉬며 등부터 차례로 내려놓습니다.'])},
// ── 두 번째 묶음
dead_hang:{name:'매달리기',side:'front',gear:'bar',range:[.1,-1.95],ends:['어깨 힘 푼 자세','어깨 살짝 내린 자세'],
  at:t=>{ const lift=num(17,11,t),R=lean(-num(3,4,t)),Ri=M.t(R),jy=.57+.152*Math.sin(rad(lift))-.022*Math.cos(rad(lift)),b=V(-.27,jy+.655,num(.015,.02,t));
    return {root:{R,l:V(0,b[1],b[2]),w:O},nk:2,leg:{...HANG,flex:5},sc:{lift,back:num(7,2,t),tip:num(12,9,t),spin:num(26,22,t),gl:[num(.004,.001,t),0,.001]},arm:{grip:b,d:M.v(Ri,V(0,1,.1)),n:M.v(Ri,Z),pole:V(-1,0,.35)}}; },
  main:['forearm_flexors'],sub:['lats','lower_traps'],
  plan:[[1,0,0,'매달리기','손가락 전체로 바를 감아쥡니다. 엄지도 바를 감습니다.'],[1.2,0,1,'어깨 살짝 내리기','어깨가 귀에 붙지 않게 조금만 끌어내립니다.'],[5,1,1,'버티기','숨을 참지 말고 고르게 쉽니다. 풀업 준비로 좋습니다.'],[1.5,1,0,'힘 풀기','발이 닿으면 천천히 내려옵니다. 뛰어내리지 않습니다.']]},
db_rear_delt_fly:{name:'리어 델트 플라이',side:'back',gear:'db',range:[1.6,0],zoom:[0,1.05,.15,1.0,1.35],
  at:t=>{ const a=rad(num(8,80,t)),u=V(-Math.sin(a),-Math.cos(a),.16*Math.sin(a)-num(.05,0,t)); return {root:{R:lean(62),l:V(0,HIP[1],HIP[2]),w:V(0,.850,-.185)},nk:-10,sc:{lift:num(2,0,t),back:num(9,-13,t),tip:num(1,3,t),spin:num(3,14,t),gl:[0,0,num(.002,-.004,t)]},
    leg:{ankle:V(-.115,.055,-.040),pole:V(-.08,.1,1),yaw:-6},arm:{world:true,u,h:Rig.cross(u,V(.55,-.55,.25)),bend:20,tw:-90}}; },
  main:['posterior_delt'],sub:['mid_traps','rhomboids'],
  plan:lift3(['준비','무릎을 살짝 굽히고 엉덩이를 뒤로 빼 상체를 숙입니다.'],['옆으로 벌리기','내쉬며 팔꿈치를 살짝 굽힌 채 옆으로 들어 올립니다.'],['맨 위에서 멈춤','어깨 높이까지만. 어깨가 귀로 솟지 않게 합니다.'],['천천히 내리기','들이쉬며 내립니다. 가벼운 무게로 반동 없이 합니다.'])},
knee_pushup:{name:'무릎 푸시업',ends:['바닥 가까이','팔 편 자세'],side:'side',gear:'floor',hand:'open',range:[.95,-.02],wide:1.75,zoom:[0,.36,.40,.95,1.0],
  at:s=>{ const t=1-s,R=lean(90-num(33.2,13.2,t)); return {root:{R,l:V(0,-.470,.020),w:V(0,.012,num(-.455,-.445,t))},nk:-8,leg:{flex:0,knee:78,ank:30},
      sc:{lift:3,back:num(8,-9,t),tip:num(11,5,t),spin:num(20,16,t),gl:[0,0,num(.002,-.004,t)]},
      arm:{world:true,grip:V(-.275,.032,.415),at:V(-.293,-.062,.040),d:V(.10,0,1),n:V(0,-1,0),pole:mix(V(-.6,.4,-1),V(-.75,.9,-.75),t)}}; },
  main:['pec_major_upper','pec_major_lower'],sub:['anterior_delt','triceps_long','triceps_lateral','triceps_medial'],
  plan:[[.8,1,1,'준비','무릎을 대고 머리부터 무릎까지 일직선을 만듭니다.'],[2.2,1,0,'천천히 내려가기','들이쉬며 내려갑니다. 엉덩이만 뒤로 빠지지 않게 합니다.'],[.5,0,0,'바닥 가까이에서 멈춤','배와 엉덩이에 힘을 주어 허리가 꺼지지 않게 합니다.'],[1.4,0,1,'밀어 올리기','내쉬며 밀어냅니다. 12번이 쉬워지면 푸시업으로 넘어갑니다.']]},
db_floor_press:{name:'덤벨 플로어 프레스',side:'side',gear:'db',range:[1.0,-.02],wide:1.75,zoom:[0,.42,-.25,.95,1.0],
  at:t=>({root:{R:lean(-90),l:V(0,.50,-.135),w:V(0,.012,-.42)},nk:2,sc:{lift:0,back:num(-8,2,t),tip:2,spin:num(6,10,t)},leg:{ankle:V(-.115,.055,.420),pole:V(-.02,1,.15),yaw:-4},
    arm:{world:true,grip:mix(V(-.375,.405,-.300),V(-.215,.780,-.430),t),d:V(num(0,.04,t),1,0),n:V(0,0,1),pole:mix(V(-1,-1.2,.75),V(-1,-.4,.7),t)}}),
  main:['pec_major_upper','pec_major_lower'],sub:['anterior_delt','triceps_long','triceps_lateral','triceps_medial'],
  plan:lift3(['준비','바닥에 누워 무릎을 세우고, 팔꿈치를 몸에서 45도쯤 벌립니다.'],['밀어 올리기','내쉬며 가슴 위로 밉니다. 손목은 팔꿈치 위에 둡니다.'],['맨 위에서 멈춤','어깨가 바닥에서 뜨지 않게 합니다.'],['천천히 내리기','들이쉬며 내립니다. 팔꿈치를 바닥에 쿵 찍지 않습니다.'])},
pike_pushup:{name:'파이크 푸시업',ends:['머리 바닥 가까이','팔 편 자세'],side:'side',gear:'floor',hand:'open',range:[1.05,-.02],wide:2.1,zoom:[0,.45,.42,.95,.95],
  at:s=>{ const t=1-s; return {root:{R:lean(num(137,145,t)),l:V(0,HIP[1],HIP[2]),w:V(0,num(.893,.732,t),num(-.045,.235,t))},nk:num(0,-14,t),leg:{ankle:V(-.10,.12,-.30),pole:V(0,-.3,1),yaw:-2,pitch:42},
      sc:{lift:num(15,7,t),back:num(3,0,t),tip:num(16,8,t),spin:num(31,20,t)},arm:{world:true,grip:V(-.235,.032,.775),at:V(-.293,-.062,.040),d:V(.10,0,1),n:V(0,-1,0),pole:mix(V(-1,.5,-.5),V(-1,.75,-.35),t)}}; },
  main:['anterior_delt','lateral_delt'],sub:['triceps_long','triceps_lateral','triceps_medial','pec_major_upper'],
  plan:[[.8,1,1,'준비','엉덩이를 높이 들어 몸을 산 모양으로 만듭니다.'],[2.2,1,0,'천천히 내려가기','들이쉬며 정수리를 손보다 조금 앞쪽 바닥으로 내립니다.'],[.5,0,0,'맨 아래에서 멈춤','머리로 바닥을 짚지 않습니다. 목에 무게를 싣지 않습니다.'],[1.4,0,1,'밀어 올리기','내쉬며 어깨 힘으로 밀어냅니다.']]},
db_kickback:{name:'덤벨 킥백',side:'side',gear:'db',range:[1.55,0],zoom:[0,1.05,.0,.95,.95],
  at:t=>({root:{R:lean(58),l:V(0,HIP[1],HIP[2]),w:V(0,.848,-.185)},nk:-10,sc:{lift:0,back:-9,tip:0,spin:0},leg:{ankle:V(-.115,.055,-.040),pole:V(-.08,.1,1),yaw:-6},
    arm:{world:true,u:V(-.10,-.36,-1),h:V(-1,0,0),bend:num(88,7,t),tw:-90}}),
  main:['triceps_lateral','triceps_medial'],sub:['triceps_long'],
  plan:lift3(['준비','상체를 숙이고 위팔을 몸통과 나란하게 옆구리에 붙입니다.'],['뒤로 펴기','내쉬며 팔꿈치 위치는 그대로, 아래팔만 뒤로 폅니다.'],['편 채로 멈춤','팔 뒤쪽을 1초 조입니다.'],['천천히 굽히기','들이쉬며 돌아옵니다. 팔을 흔들어 올리지 않습니다.'])},
goblet_squat:{name:'고블릿 스쿼트',side:'side',gear:'gob',hand:'open',range:[1.85,0],zoom:[0,.72,-.02,1.3,1.0],
  at:s=>{ const t=1-s,L=num(1,30,t); return {root:{R:lean(L),l:V(0,HIP[1],HIP[2]),w:V(0,num(.889,.430,t),num(-.016,-.205,t))},nk:-num(0,14,t),sc:{lift:0,back:2,tip:0,spin:0},leg:{ankle:V(-.170,.055,-.040),pole:V(-.42,.1,1),yaw:-20},
    arm:{grip:V(-.062,.515,.180),at:V(-.293,-.062,.040),d:V(0,1,.12),n:X,pole:V(-.45,-1,.10)}}; },
  main:['rectus_femoris','vastus_group','glute_max'],sub:['adductors','rectus_abdominis'],
  plan:[[.8,1,1,'준비','덤벨을 세워 두 손으로 받치고 가슴에 붙입니다.'],[2.2,1,0,'앉기','들이쉬며 앉습니다. 덤벨이 가슴에서 떨어지지 않게 합니다.'],[.6,0,0,'맨 아래에서 멈춤','팔꿈치가 무릎 안쪽에 오고, 가슴은 세웁니다.'],[1.5,0,1,'일어서기','내쉬며 발바닥 전체로 밀어 일어납니다.']]},
sumo_squat:{name:'덤벨 스모 스쿼트',side:'front',gear:'gob',hand:'open',range:[1.85,0],zoom:[0,.60,0,1.2,1.1],
  at:s=>{ const t=1-s,L=num(1,20,t); return {root:{R:lean(L),l:V(0,HIP[1],HIP[2]),w:V(0,num(.848,.480,t),num(-.016,-.150,t))},nk:-num(0,10,t),sc:{lift:-1,back:3},leg:{ankle:V(-.300,.055,-.040),pole:V(-.85,.1,1),yaw:-40},
    arm:{world:true,grip:V(-.062,num(.790,.385,t),num(.075,.045,t)),at:V(-.293,-.062,.040),d:V(0,-1,0),n:X,pole:V(-1,0,-.3)}}; },
  main:['adductors','glute_max'],sub:['rectus_femoris','vastus_group'],
  plan:[[.8,1,1,'준비','발을 어깨보다 넓게, 발끝을 바깥으로 벌립니다.'],[2.2,1,0,'앉기','들이쉬며 상체를 세운 채 내려갑니다. 무릎은 발끝 방향으로 벌립니다.'],[.6,0,0,'맨 아래에서 멈춤','무릎이 안쪽으로 모이지 않게 합니다.'],[1.5,0,1,'일어서기','내쉬며 허벅지 안쪽과 엉덩이 힘으로 일어납니다.']]},
plank:{name:'플랭크',ends:['무릎 댄 자세','버티는 자세'],side:'side',gear:'floor',hand:'open',range:[.80,-.02],wide:2.1,zoom:[0,.25,.25,.75,1.0],
  at:t=>{ const z=num(.440,.503,t); return {root:{R:lean(num(72,81.2,t)),l:V(0,.548,-.032),w:V(0,.330,z)},nk:-6,sc:{lift:2,back:9,tip:6,spin:16},leg:{ankle:V(-.098,.123,-.877),pole:V(0,-1,.2),pitch:78},
      arm:{world:true,u:V(-.02,-.283,.503-z+.0),h:V(-1,0,0),bend:90,tw:-90}}; },
  main:['rectus_abdominis'],sub:['obliques','anterior_delt'],
  plan:[[1,0,0,'준비','팔꿈치를 어깨 바로 아래에 두고 무릎을 댑니다.'],[1.2,0,1,'무릎 들기','머리부터 발끝까지 일직선으로 듭니다.'],[6,1,1,'버티기','배와 엉덩이를 조입니다. 숨은 고르게 쉽니다.'],[1.2,1,0,'내리기','허리가 꺼지기 시작하면 무릎을 내리고 쉽니다.']]},
crunch:{name:'크런치',side:'side',gear:'floor',hand:'open',range:[.85,-.02],wide:1.75,zoom:[0,.25,-.15,.75,1.0],
  at:t=>({sp:15*t,th:27*t,nk:num(4,14,t),root:{R:lean(-90),l:V(0,.03,-.10),w:V(0,.047,.05)},sc:{lift:8,back:-6,tip:8,spin:22},leg:{ankle:V(-.115,.055,.420),pole:V(-.02,1,.15),yaw:-4},
    arm:{grip:V(-.110,.745,num(.012,.026,t)),at:V(-.293,-.062,.040),d:V(.35,1,-.45),n:V(1,0,.2),pole:V(-1,.15,num(.05,.25,t))}}),
  main:['rectus_abdominis'],sub:['obliques'],
  plan:lift3(['준비','무릎을 세우고 눕습니다. 손은 머리 옆에 가볍게 댑니다.'],['말아 올리기','내쉬며 갈비뼈를 골반 쪽으로 당깁니다. 등 위쪽만 뜹니다.'],['맨 위에서 멈춤','허리는 바닥에 붙인 채 배를 1초 조입니다.'],['천천히 내리기','들이쉬며 내립니다. 손으로 목을 당기지 않습니다.'])},
reverse_crunch:{name:'리버스 크런치',side:'side',gear:'floor',hand:'open',range:[1.05,-.02],wide:1.6,zoom:[0,.35,-.05,.9,1.0],
  at:t=>({sp:42*t,th:6*t,nk:2,root:{top:true,R:lean(-90),l:V(0,.50,-.135),w:V(0,.012,-.42)},sc:{lift:0,back:-3},leg:{flex:num(88,104,t),knee:num(92,100,t),ank:10},
    arm:{world:true,u:V(-.25,-.075,1),h:V(-1,0,-.25),bend:6,tw:180}}),
  main:['rectus_abdominis'],sub:['obliques','rectus_femoris'],
  plan:lift3(['준비','누워서 다리를 들고 무릎을 90도로 굽힙니다.'],['골반 말아 올리기','내쉬며 무릎을 가슴 쪽으로, 엉덩이가 바닥에서 뜨게 맙니다.'],['맨 위에서 멈춤','다리를 차지 말고 배 힘으로 버팁니다.'],['천천히 내리기','들이쉬며 허리부터 내립니다. 허리가 뜨기 전에 멈춥니다.'])},
hanging_knee_raise:{name:'행잉 니 레이즈',side:'side',gear:'bar',range:[.1,-1.95],ends:['매달리기','무릎 올린 자세'],zoom:[0,-.85,.1,1.0,.95],
  at:t=>{ const lift=num(14,10,t),R=lean(-num(3,9,t)),Ri=M.t(R),jy=.57+.152*Math.sin(rad(lift))-.022*Math.cos(rad(lift)),b=V(-.27,jy+.652,num(.015,.05,t));
    return {sp:34*ss(.25,1,t),th:8*t,nk:num(2,8,t),root:{top:true,R,l:V(0,b[1],b[2]),w:O},leg:{flex:num(4,92,t),knee:num(12,104,t),ank:20},sc:{lift,back:num(6,2,t),tip:num(12,9,t),spin:num(26,21,t),gl:[.002,0,.001]},arm:{grip:b,d:M.v(Ri,V(0,1,.1)),n:M.v(Ri,Z),pole:V(-1,0,.35)}}; },
  main:['rectus_abdominis'],sub:['rectus_femoris','obliques'],hold:['forearm_flexors'],
  plan:[[1,0,0,'매달리기','어깨를 살짝 내려 몸이 흔들리지 않게 합니다.'],[1.6,0,1,'무릎 올리기','내쉬며 무릎을 가슴 쪽으로 당깁니다.'],[.7,1,1,'맨 위에서 멈춤','골반까지 말아 올려야 배가 제대로 일합니다.'],[2.4,1,0,'천천히 내리기','들이쉬며 버티면서 내립니다. 흔들림을 쓰지 않습니다.']]},
superman:{name:'슈퍼맨',side:'side',gear:'floor',hand:'open',range:[.75,-.02],wide:2.35,zoom:[0,.2,.0,.8,1.2],
  at:t=>({sp:-14*t,th:-13*t,nk:num(-2,-12,t),root:{R:lean(90),l:V(0,.02,.055),w:V(0,.020,0)},leg:{flex:num(0,-13,t),knee:num(2,5,t),ank:48},sc:{lift:14,back:num(4,-2,t),tip:15,spin:30},
    arm:{u:V(-.28,1,num(-.02,.06,t)),h:V(-1,-.28,0),bend:8,tw:0}}),
  main:['erector_spinae'],sub:['glute_max','hamstrings'],
  plan:lift3(['준비','엎드려 팔을 머리 위로 뻗습니다. 눈은 바닥을 봅니다.'],['팔다리 들기','내쉬며 팔과 다리를 함께 조금만 듭니다.'],['맨 위에서 멈춤','엉덩이를 조이고 2초쯤 버팁니다. 고개를 젖히지 않습니다.'],['천천히 내리기','들이쉬며 내립니다. 허리가 아프면 높이를 줄입니다.'])},
// ── 좌우가 다른 운동 (L: 왼쪽 몸, 화면에서 가까운 쪽)
db_row:{name:'원암 덤벨 로우',side:'side',gear:'dbL',hands:['open','grip'],chair:.50,range:[1.45,0],zoom:[0,.95,.1,.95,.95],one:'왼쪽',
  at:t=>({tw:num(-5,7,t),nk:-14,root:{R:lean(68),l:V(0,HIP[1],HIP[2]),w:V(0,.812,-.150)},sc:{lift:4,back:6,tip:4,spin:12},leg:{ankle:V(-.115,.055,.060),pole:V(-.08,.1,1),yaw:-6},
    arm:{world:true,grip:V(-.150,.470,.430),at:V(-.293,-.062,.040),d:V(.05,0,1),n:V(0,-1,0),pole:V(-.6,0,-1)},
    L:{leg:{ankle:V(-.130,.055,-.170),pole:V(-.08,.1,1),yaw:-10},sc:{lift:num(2,-3,t),back:num(9,-13,t),tip:num(1,-2,t),spin:num(4,0,t),gl:[0,0,num(.002,-.005,t)]},
      arm:{world:true,grip:mix(V(-.200,.385,.330),V(-.245,.835,.060),t),d:V(0,-1,0),n:V(1,0,-.10),pole:V(-.20,.9,-.8)}}}),
  main:['lats'],sub:['mid_traps','rhomboids','biceps','posterior_delt'],
  plan:lift3(['준비','한 손으로 의자를 짚고, 허리를 편 채 상체를 숙입니다.'],['당겨 올리기','내쉬며 팔꿈치를 골반 쪽 뒤로 끌어올립니다.'],['맨 위에서 멈춤','날개뼈를 모읍니다. 몸통을 크게 비틀지 않습니다.'],['천천히 내리기','들이쉬며 팔을 폅니다. 끝나면 반대쪽도 합니다.'])},
reverse_lunge:{name:'리버스 런지',side:'side',gear:'db',range:[1.85,0],wide:1.3,zoom:[0,.62,-.25,1.25,1.1],one:'왼쪽',
  at:s=>{ const t=1-s,k=ss(0,.62,t),arc=Math.sin(Math.PI*k)*.09; return {nk:-num(0,6,t),root:{R:lean(num(2,13,t)),l:V(0,HIP[1],HIP[2]),w:V(0,num(.889,.500,ss(.12,1,t)),num(-.022,-.375,t))},sc:{lift:0,back:-3},
    leg:{ankle:V(-.110,num(.055,.135,k)+arc,num(-.040,-.835,k)),pole:mix(V(-.14,.1,1),V(0,-1,.45),ss(.0,.6,t)),yaw:-4,pitch:num(0,62,k)},arm:{world:true,u:V(-.13,-1,0),h:V(-1,0,-.2),bend:8,tw:-90},
    L:{leg:{ankle:V(-.110,.055,-.040),pole:V(-.12,.1,1),yaw:-5}}}; },
  main:['glute_max','rectus_femoris','vastus_group'],sub:['hamstrings','adductors'],
  plan:[[.8,1,1,'준비','덤벨을 들고 발을 골반 너비로 섭니다.'],[2.0,1,0,'뒤로 딛고 앉기','들이쉬며 한 발을 다리 길이만큼 뒤로 딛고 내려갑니다.'],[.5,0,0,'맨 아래에서 멈춤','뒤 무릎은 바닥에 닿기 직전. 앞 무릎은 90도쯤입니다.'],[1.6,0,1,'일어서기','내쉬며 앞발로 밀어 돌아옵니다. 반대쪽도 합니다.']]},
bulgarian_split:{name:'불가리안 스플릿 스쿼트',side:'side',gear:'db',chair:-.86,range:[1.85,0],wide:1.4,zoom:[0,.62,-.25,1.25,1.15],one:'왼쪽',
  at:s=>{ const t=1-s; return {nk:-num(3,10,t),root:{R:lean(num(8,22,t)),l:V(0,HIP[1],HIP[2]),w:V(0,num(.850,.505,t),num(-.110,-.330,t))},sc:{lift:0,back:-3},
    leg:{ankle:V(-.110,.500,-.790),pole:V(0,-1,.35),yaw:0,pitch:num(120,150,t)},arm:{world:true,u:V(-.13,-1,0),h:V(-1,0,-.2),bend:8,tw:-90},
    L:{leg:{ankle:V(-.115,.055,.060),pole:V(-.12,.1,1),yaw:-5}}}; },
  main:['rectus_femoris','vastus_group','glute_max'],sub:['adductors','hamstrings'],
  plan:[[.8,1,1,'준비','뒷발등을 의자에 올리고 앞발을 충분히 앞에 둡니다.'],[2.2,1,0,'내려가기','들이쉬며 상체를 살짝 숙이고 똑바로 아래로 내려갑니다.'],[.5,0,0,'맨 아래에서 멈춤','무게는 앞발에 싣습니다. 앞 무릎이 안으로 모이지 않게 합니다.'],[1.5,0,1,'일어서기','내쉬며 앞발 전체로 밀어 일어납니다. 반대쪽도 합니다.']]},
dead_bug:{name:'데드버그',side:'side',gear:'floor',hand:'open',range:[.95,-.02],wide:2.0,zoom:[0,.35,.0,.9,1.1],one:'왼쪽 다리',
  at:t=>({nk:3,sp:4,root:{top:true,R:lean(-90),l:V(0,.50,-.135),w:V(0,.012,-.42)},sc:{lift:num(2,13,t),back:4,tip:num(3,15,t),spin:num(12,30,t)},leg:{flex:88,knee:88,ank:5},
    arm:{world:true,u:norm(V(-.10,num(1,.13,t),-t)),h:V(-1,0,0),bend:6,tw:-90},
    L:{leg:{flex:num(88,14,t),knee:num(88,10,t),ank:5},sc:{lift:2,back:4,tip:3,spin:12},arm:{world:true,u:V(-.10,1,0),h:V(-1,0,0),bend:6,tw:-90}}}),
  main:['rectus_abdominis'],sub:['obliques','rectus_femoris'],
  plan:lift3(['준비','누워서 두 팔을 세우고 무릎을 90도로 듭니다.'],['엇갈려 뻗기','내쉬며 한쪽 팔과 반대쪽 다리를 바닥 가까이 뻗습니다.'],['뻗은 채 멈춤','허리와 바닥 사이가 뜨지 않게 배를 조입니다.'],['돌아오기','들이쉬며 돌아온 뒤 반대쪽을 합니다. 천천히 할수록 좋습니다.'])},
bird_dog:{name:'버드독',side:'side',gear:'floor',hand:'open',range:[.95,-.02],wide:2.1,zoom:[0,.45,.1,.9,1.1],one:'왼쪽 다리',
  at:t=>{ const k=ss(0,1,t); return {nk:num(-10,-12,t),root:{R:lean(81),l:V(0,HIP[1],HIP[2]),w:V(0,.514,-.150)},sc:{lift:num(3,12,k),back:num(8,3,k),tip:num(8,15,k),spin:num(16,30,k)},leg:{ankle:V(-.100,.062,-.545),pole:V(0,-1,.35),yaw:0,pitch:160},
    arm:{world:true,grip:mix(V(-.185,.032,.375),V(-.200,.735,1.065),k),at:V(-.293,-.062,.040),d:norm(mix(V(.05,0,1),V(0,.08,1),k)),n:norm(mix(V(0,-1,0),V(.5,-1,0),k)),pole:V(-.7,-.3,-.6)},
    L:{leg:{ankle:mix(V(-.100,.062,-.545),V(-.100,.545,-.975),k),pole:V(0,-1,.35),yaw:0,pitch:num(160,105,k)},sc:{lift:3,back:8,tip:8,spin:16},arm:{world:true,grip:V(-.185,.032,.375),at:V(-.293,-.062,.040),d:V(.05,0,1),n:V(0,-1,0),pole:V(-.7,-.3,-.6)}}}; },
  main:['erector_spinae'],sub:['glute_max','obliques','hamstrings'],
  plan:lift3(['준비','손은 어깨 아래, 무릎은 골반 아래에 두고 엎드립니다.'],['엇갈려 뻗기','내쉬며 한쪽 팔과 반대쪽 다리를 몸통 높이까지 뻗습니다.'],['뻗은 채 멈춤','골반이 한쪽으로 기울거나 허리가 꺾이지 않게 합니다.'],['돌아오기','들이쉬며 돌아온 뒤 반대쪽을 합니다.'])},
};
// ── 잘못된 자세: 같은 박자로 허리만 무너진 모습. sp>0 허리 말림, sp<0 허리 꺾임
const later=t=>ss(.15,1,t), sub=Rig.sub, add=Rig.add;
// 손 위치를 바른 자세와 똑같이 어깨에서 떨어진 곳에 둔다
const carry=(good,q)=>{ const d=sub(Rig.shoulder(q),Rig.shoulder(good)); return {...q,arm:{...q.arm,grip:add(q.arm.grip,d)}}; };
const B=(id,o)=>{ const m=MOTIONS[id], at=m.at; m.bad={...o,at:t=>o.at(at(t),t),plan:m.plan.map((p,i)=>[p[0],p[1],p[2],...o.say[i]])}; };
B('bw_squat',{name:'허리가 둥글게 말림',at:(g,s)=>{ const k=later(1-s); return {...g,sp:46*k,th:22*k,root:{...g.root,R:lean(num(2,4,k))},nk:-num(0,36,k)}; },
  say:[['준비','선 자세는 같습니다. 허리(빨간 부분)를 봐 주십시오.'],['엉덩이가 말려 들어감','골반이 뒤로 말리며 허리가 둥글어집니다.'],['맨 아래','허리에 부담이 몰립니다. 말리기 직전까지만 앉습니다.'],['고치는 법','배에 힘을 주고 가슴을 편 채 덜 깊게 앉습니다.']]});
B('db_rdl',{name:'허리가 둥글게 말림',at:(g,s)=>{ const k=ss(0,1,1-s); return carry(g,{...g,sp:46*k,th:24*k,root:{...g.root,R:lean(num(1,28,k)),w:mix(g.root.w,V(0,.872,-.120),k)},nk:-num(0,6,k),sc:{lift:num(0,3,k),back:num(-2,9,k)}}); },
  say:[['준비','선 자세는 같습니다. 허리(빨간 부분)를 봐 주십시오.'],['등으로 숙임','엉덩이를 뒤로 빼지 않고 허리를 굽혀 내려갑니다.'],['맨 아래','덤벨 무게가 굽은 허리에 걸립니다.'],['고치는 법','엉덩이를 뒤로 빼고, 허리가 말리기 전에 멈춥니다.']]});
B('db_bent_row',{name:'허리가 둥글게 말림',at:g=>carry(g,{...g,sp:44,th:24,root:{...g.root,R:lean(12),w:V(0,.862,-.135)},nk:-14}),
  say:[['준비','허리를 편 채 숙이지 않고 등을 둥글게 말았습니다.'],['굽은 채로 당김','허리가 버티지 못해 부담이 몰립니다.'],['맨 위','날개뼈도 충분히 모으기 어렵습니다.'],['고치는 법','무릎을 살짝 굽히고 엉덩이를 뒤로 빼 허리를 폅니다.']]});
B('pushup',{name:'허리가 아래로 꺼짐',at:(g,s)=>{ const ph=num(1.8,13.5,s), y=Rig.shoulder(g)[1], mk=sp=>({...g,root:{...g.root,R:lean(90-ph)},sp:-sp}); let a=0,b=50; for(let i=0;i<14;i++){ const m=(a+b)/2; Rig.shoulder(mk(m))[1]<y?a=m:b=m; } const q=mk((a+b)/2), dz=Rig.shoulder(g)[2]-Rig.shoulder(q)[2]; return {...q,nk:-8+((a+b)/2)*.4-num(4,16,s),root:{...q.root,w:add(q.root.w,V(0,0,dz))}}; },
  say:[['준비','배에 힘이 풀려 골반이 아래로 처졌습니다.'],['처진 채 내려감','허리가 먼저 바닥에 가까워집니다.'],['맨 아래','허리가 꺾여 부담이 몰립니다.'],['고치는 법','배와 엉덩이를 조입니다. 어려우면 무릎을 대고 합니다.']]});
B('db_shoulder_press',{name:'허리가 뒤로 꺾임',at:(g,t)=>{ const k=ss(0,.8,t); return carry2(g,{...g,sp:-num(8,34,k),root:{...g.root,R:lean(num(3,12,k)),w:add(g.root.w,V(0,-.002*k,.035*k))},nk:num(0,8,k)}); },
  say:[['준비','배에 힘이 풀려 허리가 조금 젖혀져 있습니다.'],['허리를 젖히며 밈','어깨 대신 몸을 뒤로 젖혀 올립니다.'],['맨 위','허리가 꺾여 부담이 몰립니다.'],['고치는 법','배와 엉덩이를 조입니다. 그래도 젖혀지면 무게를 줄입니다.']]});
B('hip_bridge',{name:'허리가 꺾임',at:(g,t)=>{ const k=ss(0,1,t); return {...g,sp:-44*k,root:{...g.root,R:lean(-90-41*k),top:true},nk:num(2,41,k)}; },
  say:[['준비','누운 자세는 같습니다. 허리(빨간 부분)를 봐 주십시오.'],['허리로 들어 올림','엉덩이 대신 허리를 젖혀 배를 높이 올립니다.'],['맨 위','엉덩이는 덜 펴지고 허리에 부담이 몰립니다.'],['고치는 법','갈비뼈를 내리고 엉덩이를 조여, 어깨부터 무릎까지 일직선에서 멈춥니다.']]});
function carry2(g,q){ // 숄더프레스: 손을 세계 좌표의 어깨 위에 그대로 둔다
  const Pg=Rig.pose(g), w=p=>add(Rig.world(Pg,p),sub(Rig.shoulder(q),Rig.shoulder(g))); return {...q,arm:{...g.arm,world:true,grip:w(g.arm.grip)}}; }
for (const k in MOTIONS){ const m=MOTIONS[k]; if (m.like) MOTIONS[k]={...MOTIONS[m.like],...m}; }
})();
