// 운동 전 관절 준비운동
// 오늘 기록에 넣은 종목이 쓰는 관절을 찾고, 최근 통증 표시가 있던 관절을 앞에 두어 3~4가지를 골라요.
// img: 그림 id (data-img.js). 다른 종목 그림을 같이 쓰기도 함

export const JOINTS = ['어깨', '팔꿈치', '손목', '허리', '고관절', '무릎', '발목'];

export const DRILLS = [
  {id:'w_arm_circle', j:'어깨', name:'팔 크게 돌리기', dose:'앞뒤로 각 10번', how:'팔을 쭉 펴고 작은 원에서 시작해 점점 크게, 천천히 돌려요.'},
  {id:'w_shoulder_roll', j:'어깨', name:'어깨 둥글게 돌리기', dose:'앞뒤로 각 10번', how:'어깨를 귀 쪽으로 올렸다가 뒤로 젖히며 내려요. 목에 힘은 빼요.'},
  {id:'w_wall_slide', j:'어깨', name:'벽 슬라이드', dose:'10번', how:'벽에 등과 팔을 붙이고 팔을 W 모양에서 Y 모양까지 천천히 밀어 올렸다 내려요. 아프지 않은 높이까지만 올려요.'},
  {id:'w_scap_pushup', j:'어깨', name:'날개뼈 푸시업', dose:'10번', how:'푸시업 자세(무릎 대도 돼요)에서 팔은 편 채 날개뼈만 모았다 벌려요.'},
  {id:'w_elbow_bend', j:'팔꿈치', name:'팔꿈치 굽혔다 펴기', dose:'15번', how:'빈손으로 팔꿈치를 끝까지 천천히 굽혔다 펴요. 손바닥을 위·아래로 바꿔 가며 해요.'},
  {id:'w_forearm_turn', j:'팔꿈치', name:'팔뚝 뒤집기', dose:'15번', how:'팔꿈치를 옆구리에 붙이고 90도로 굽힌 채 손바닥을 위·아래로 천천히 뒤집어요.'},
  {id:'w_wrist_circle', j:'손목', name:'손목 돌리기', dose:'각 방향 10번', how:'주먹을 가볍게 쥐고 손목으로 원을 그려요.'},
  {id:'w_wrist_load', j:'손목', name:'네발 자세 손목 체중 싣기', dose:'20초', how:'네발 자세로 손바닥을 짚고 몸을 앞뒤로 천천히 옮기며 손목에 체중을 조금씩 실어요.'},
  {id:'w_cat_cow', j:'허리', name:'캣카우', dose:'10번', how:'네발 자세에서 숨을 내쉬며 등을 둥글게 말고, 들이쉬며 천천히 젖혀요.'},
  {id:'w_bird_dog', j:'허리', img:'bird_dog', name:'버드독', dose:'각 5번', how:'네발 자세에서 반대쪽 팔과 다리를 뻗어 2초 버티고 돌아와요. 허리가 꺾이지 않게 배에 힘을 줘요.'},
  {id:'w_hip_circle', j:'고관절', name:'고관절 돌리기', dose:'각 다리 5번씩 양방향', how:'벽을 가볍게 잡고 한쪽 무릎을 들어 올린 뒤, 바깥쪽으로 크게 원을 그리며 내려요.'},
  {id:'w_leg_swing', j:'고관절', name:'다리 흔들기', dose:'각 다리 10번', how:'벽을 잡고 한 다리를 힘 빼고 앞뒤로 흔들어요. 점점 크게 해요.'},
  {id:'w_slow_squat', j:'무릎', img:'bw_squat', name:'천천히 맨몸 스쿼트', dose:'10번', how:'3초 동안 내려가고 3초 동안 올라와요. 무릎이 발끝 방향을 따라가게 해요.'},
  {id:'w_knee_circle', j:'무릎', name:'무릎 돌리기', dose:'각 방향 10번', how:'무릎을 살짝 굽히고 손을 무릎에 얹어 작은 원을 그려요.'},
  {id:'w_ankle_circle', j:'발목', name:'발목 돌리기', dose:'각 방향 10번', how:'한 발씩 들고 발끝으로 크게 원을 그려요.'},
  {id:'w_calf_raise', j:'발목', img:'standing_calf', name:'뒤꿈치 들기', dose:'15번', how:'벽을 가볍게 잡고 뒤꿈치를 천천히 들었다 내려요.'},
];

// 종목 하나가 쓰는 관절과 그 무게(얼마나 많이 쓰는지)
const HAND_ON_FLOOR = /푸시업|플랭크|딥스|버피|마운틴|베어|레니게이드|핸드스탠드|크롤/;
export function jointsOf(ex, GROUPS){
  const out = {}, add = (j, w) => out[j] = Math.max(out[j] || 0, w);
  const each = (list, w) => list.forEach(g => {
    const r = (GROUPS[g] || {}).r;
    if (['chest', 'shoulder'].includes(r) || ['upper_lats', 'lower_lats', 'upper_traps', 'mid_traps', 'lower_traps', 'rhomboids', 'teres_major'].includes(g)) add('어깨', w);
    if (r === 'upperarm') add('팔꿈치', w);
    if (r === 'forearm'){ add('손목', w); add('팔꿈치', w * .5); }
    if (g === 'erector_spinae') add('허리', w);
    if (r === 'glute' || ['hip_flexors', 'adductors', 'lateral_hamstrings', 'medial_hamstrings'].includes(g)) add('고관절', w);
    if (['rectus_femoris', 'vastus_group'].includes(g)){ add('무릎', w); add('발목', w * .5); }
    if (['lateral_hamstrings', 'medial_hamstrings'].includes(g)) add('무릎', w * .5);
    if (r === 'calf') add('발목', w);
  });
  each(ex.primary, 1); each(ex.secondary, .5);
  if (HAND_ON_FLOOR.test(ex.name)) add('손목', 1);
  return out;
}

// exs: 오늘 종목들, pain: {관절: 최근 표시 횟수}, seed: 날마다 다른 동작이 나오게
export function pickPrep(exs, GROUPS, pain = {}, seed = 0){
  const score = {};
  exs.forEach(ex => Object.entries(jointsOf(ex, GROUPS)).forEach(([j, w]) => score[j] = (score[j] || 0) + w));
  Object.keys(pain).forEach(j => { if (JOINTS.includes(j)) score[j] = (score[j] || 0) + 10; });
  const joints = Object.keys(score).filter(j => score[j] >= 1 || pain[j]).sort((a, b) => score[b] - score[a]).slice(0, 3);
  const picks = [];
  joints.forEach((j, i) => {
    const opts = DRILLS.filter(d => d.j === j), n = pain[j] ? 2 : 1;
    for (let k = 0; k < n && k < opts.length; k++) picks.push(opts[(seed + i + k) % opts.length]);
  });
  return {joints, drills:picks.slice(0, 4), painJoints:joints.filter(j => pain[j])};
}
