// 운동 종목 목록
// 형식: id|이름|입력 방식|장비(쉼표)|주동근|보조근
// 입력 방식: wr=무게×횟수, r=횟수(맨몸, 무게 선택), t=시간(초), c=유산소(분·km)
// 근육 코드는 data-muscles.js의 CODES / MACROS 참고
import {CODES, MACROS, GROUPS} from './data-muscles.js';

const RAW = `
pushup|푸시업|r|bw|PEC|df TRI sa
knee_pushup|무릎 푸시업|r|bw|PEC|df TRI
wall_pushup|벽 푸시업|r|bw|PEC|df TRI
pushup_plus|푸시업 플러스|r|bw|sa|PEC df
incline_pushup|인클라인 푸시업|r|bw|pl|df TRI
decline_pushup|디클라인 푸시업|r|bw|pu|df TRI
wide_pushup|와이드 푸시업|r|bw|PEC|df tlt
diamond_pushup|다이아몬드 푸시업|r|bw|TRI pl|df
archer_pushup|아처 푸시업|r|bw|PEC|df TRI
clap_pushup|클랩 푸시업|r|bw|PEC|df TRI
db_floor_press|덤벨 플로어 프레스|wr|db|PEC|df TRI
db_floor_fly|덤벨 플로어 플라이|wr|db|PEC|df
db_squeeze_press|덤벨 스퀴즈 프레스|wr|db|PEC|TRI df
svend_press|스벤드 프레스|wr|db|PEC|df
db_serratus_punch|누워서 덤벨 펀치|wr|db|sa|df
db_bench|덤벨 벤치프레스|wr|db,bench|PEC|df TRI
db_incline_press|인클라인 덤벨 프레스|wr|db,bench|pu|df TRI
db_decline_press|디클라인 덤벨 프레스|wr|db,bench|pl|TRI
db_fly|덤벨 플라이|wr|db,bench|PEC|df
db_incline_fly|인클라인 덤벨 플라이|wr|db,bench|pu|df
db_pullover|덤벨 풀오버|wr|db,bench|pl LAT|tlg sa
db_floor_pullover|덤벨 바닥 풀오버|wr|db|pl LAT|tlg sa
band_chest_press|밴드 체스트 프레스|r|band|PEC|df TRI
band_fly|밴드 플라이|r|band|PEC|df
band_serratus_punch|밴드 펀치|r|band|sa|df PEC
bb_bench|바벨 벤치프레스|wr|bb,bench|PEC|df TRI
bb_incline_bench|인클라인 바벨 벤치프레스|wr|bb,bench|pu|df TRI
bb_decline_bench|디클라인 바벨 벤치프레스|wr|bb,bench|pl|TRI
smith_bench|스미스 머신 벤치프레스|wr|mc|PEC|df TRI
chest_press_machine|체스트 프레스 머신|wr|mc|PEC|df TRI
pec_deck|펙덱 플라이|wr|mc|PEC|df
cable_crossover|케이블 크로스오버|wr|cb|PEC|df
low_cable_fly|로우 케이블 플라이|wr|cb|pu|df
dips_chest|딥스 (가슴)|r|dip|pl|TRI df
pullup|풀업|r|pb|LAT|bi br tmj rh tl ff
chinup|친업|r|pb|LAT bi|br tmj rh
wide_pullup|와이드 풀업|r|pb|LAT tmj|bi rh
neutral_pullup|뉴트럴 그립 풀업|r|pb|LAT|bi brr br
negative_pullup|네거티브 풀업|r|pb|LAT|bi rh
band_pullup|밴드 보조 풀업|r|pb,band|LAT|bi rh
inverted_row|인버티드 로우|r|pb|tm rh LAT|bi dr
scap_pullup|스캐퓰러 풀업|r|pb|tl LAT|rh
dead_hang|매달리기|t|pb|ff hand|LAT
towel_hang|타월 매달리기|t|pb|ff hand|LAT
db_row|원암 덤벨 로우|wr|db|LAT|tm rh bi dr
db_bent_row|덤벨 벤트오버 로우|wr|db|LAT tm rh|bi dr es
db_row_wide|원암 덤벨 로우 (팔꿈치 벌려서)|wr|db|tm rh dr|LAT bi
db_bent_row_wide|덤벨 벤트오버 로우 (팔꿈치 벌려서)|wr|db|tm rh dr|LAT bi es
gorilla_row|고릴라 로우|wr|db|LAT tm rh|bi dr es ob
db_chest_supported_row|체스트 서포티드 덤벨 로우|wr|db,bench|tm rh LAT|dr bi
renegade_row|레니게이드 로우|wr|db|LAT|ra ob bi
db_seal_row|덤벨 실 로우|wr|db,bench|tm rh LAT|dr bi
y_raise|Y 레이즈|wr|db|tl|dr tm
reverse_snow_angel|리버스 스노우 엔젤|r|bw|tl rh dr|tm
superman|슈퍼맨|r|bw|es|gx
bird_dog|버드독|r|bw|es ta|gx
table_row|테이블 로우|r|bw|LAT rh tm|bi br dr
prone_ytw|엎드려 Y·T·W 레이즈|r|bw|tl tm rh|dr rc es
band_row|밴드 로우|r|band|tm rh LAT|bi
band_pulldown|밴드 랫풀다운|r|band|LAT|bi
bb_row|바벨 로우|wr|bb|LAT tm rh|bi dr es
pendlay_row|펜들레이 로우|wr|bb|tm rh LAT|bi es
tbar_row|티바 로우|wr|bb|tm rh LAT|bi dr
deadlift|바벨 데드리프트|wr|bb|es gx HAM|LAT tu ff vg
rack_pull|랙 풀|wr|bb|es tu gx|HAM ff
good_morning|굿모닝|wr|bb|HAM es|gx
lat_pulldown|랫풀다운|wr|cb|LAT|bi tmj rh
close_pulldown|클로즈그립 랫풀다운|wr|cb|LAT|bi br
seated_row|시티드 케이블 로우|wr|cb|tm rh LAT|bi dr
straight_arm_pulldown|스트레이트 암 풀다운|wr|cb|LAT|tmj tlg
machine_row|머신 로우|wr|mc|tm rh LAT|bi
assisted_pullup|어시스트 풀업 머신|wr|mc|LAT|bi
back_extension|백 익스텐션|r|mc|es|gx HAM
db_shoulder_press|덤벨 숄더프레스|wr|db|df ds|TRI tu
db_arnold_press|아놀드 프레스|wr|db|df ds|TRI
db_z_press|덤벨 Z 프레스|wr|db|df ds|TRI tu ra ta
db_halo|덤벨 헤일로|wr|db|df ds dr|tlg tu ob ta
db_lateral_raise|사이드 레터럴 레이즈|wr|db|ds|tu df
db_lean_lateral|린어웨이 레터럴 레이즈|wr|db|ds|
side_lying_lateral|사이드라잉 레터럴 레이즈|wr|db|ds|df
db_front_raise|프론트 레이즈|wr|db|df|pu ds
db_rear_delt_fly|리어 델트 플라이|wr|db|dr|rh tm
db_upright_row|덤벨 업라이트 로우|wr|db|ds tu|df bi
db_cuban_press|쿠반 프레스|wr|db|rc dr|ds
db_external_rotation|덤벨 외회전|wr|db|rc|dr
db_shrug|덤벨 슈러그|wr|db|tu|ff ne
overhead_shrug|오버헤드 슈러그|wr|db|tu sa|tl ds
pike_pushup|파이크 푸시업|r|bw|df ds|TRI pu
handstand_pushup|핸드스탠드 푸시업|r|bw|df ds|TRI tu
band_pull_apart|밴드 풀 어파트|r|band|dr rh|tm rc
band_face_pull|밴드 페이스 풀|r|band|dr rc|tm
band_lateral|밴드 레터럴 레이즈|r|band|ds|
band_shoulder_press|밴드 숄더프레스|r|band|df ds|TRI
bb_ohp|바벨 오버헤드 프레스|wr|bb|df ds|TRI tu ra
push_press|푸시 프레스|wr|bb|df ds|TRI QUAD
bb_shrug|바벨 슈러그|wr|bb|tu|ff ne
machine_shoulder_press|머신 숄더프레스|wr|mc|df ds|TRI
reverse_pec_deck|리버스 펙덱|wr|mc|dr|rh tm
cable_lateral|케이블 레터럴 레이즈|wr|cb|ds|
face_pull|페이스 풀|wr|cb|dr rc|tm rh
kb_press|케틀벨 프레스|wr|kb|df ds|TRI
db_curl|덤벨 컬|wr|db|bi|br brr
db_drag_curl|드래그 컬|wr|db|bi|br brr dr
hammer_curl|해머 컬|wr|db|br brr|bi
concentration_curl|컨센트레이션 컬|wr|db|bi|br
zottman_curl|조트맨 컬|wr|db|bi brr|fe
cross_body_hammer|크로스바디 해머 컬|wr|db|br brr|bi
incline_db_curl|인클라인 덤벨 컬|wr|db,bench|bi|br
spider_curl|스파이더 컬|wr|db,bench|bi|br
db_overhead_ext|덤벨 오버헤드 익스텐션|wr|db|tlg|tlt tmd
db_kickback|덤벨 킥백|wr|db|tlt tmd|tlg
tate_press|테이트 프레스|wr|db|tlt tmd|pl
close_grip_db_press|클로즈그립 덤벨 프레스|wr|db|TRI|pl df
db_skullcrusher|덤벨 스컬크러셔|wr|db,bench|tlg tlt|tmd
db_floor_skullcrusher|덤벨 바닥 스컬크러셔|wr|db|tlg tlt|tmd
bench_dips|벤치 딥스|r|bw|TRI|df pl
band_curl|밴드 컬|r|band|bi|br
band_pushdown|밴드 푸시다운|r|band|tlt tmd|
bb_curl|바벨 컬|wr|bb|bi|br brr
ez_curl|이지바 컬|wr|bb|bi|br brr
preacher_curl|프리처 컬|wr|bb,bench|bi br|
bb_skullcrusher|바벨 스컬크러셔|wr|bb,bench|tlg tlt|tmd
close_grip_bench|클로즈그립 벤치프레스|wr|bb,bench|TRI|pl df
cable_curl|케이블 컬|wr|cb|bi|br
tri_pushdown|케이블 푸시다운|wr|cb|tlt tmd|tlg
rope_pushdown|로프 푸시다운|wr|cb|tlt tmd|tlg
cable_overhead_ext|케이블 오버헤드 익스텐션|wr|cb|tlg|tlt
dips_tri|딥스 (삼두)|r|dip|TRI|pl df
wrist_curl|리스트 컬|wr|db|ff|
reverse_wrist_curl|리버스 리스트 컬|wr|db|fe|
reverse_curl|리버스 컬|wr|db|brr br|fe
farmers_walk|파머스 워크|t|db|ff hand tu|ra ob gx
suitcase_carry|수트케이스 캐리|t|db|ob ff|ta gm tu hand
overhead_carry|오버헤드 캐리|t|db|df ds tu|sa tl ob ta
gripper|악력기|r|grip|hand ff|
crunch|크런치|r|bw|ra|ob
reverse_crunch|리버스 크런치|r|bw|ra|hf ob
situp|싯업|r|bw|ra hf|ob
leg_raise|레그 레이즈|r|bw|ra hf|ob
flutter_kick|플러터 킥|r|bw|hf ra|
v_up|V업|r|bw|ra hf|ob
bicycle_crunch|바이시클 크런치|r|bw|ob ra|hf
russian_twist|러시안 트위스트|r|bw|ob|ra hf
heel_touch|힐 터치|r|bw|ob|ra
mountain_climber|마운틴 클라이머|r|bw|ra hf|df QUAD
dead_bug|데드버그|r|bw|ta ra|hf
plank|플랭크|t|bw|ta ra|ob df
side_plank|사이드 플랭크|t|bw|ob|ta gm
knee_side_plank|무릎 사이드 플랭크|t|bw|ob|ta gm
reverse_plank|리버스 플랭크|t|bw|gx HAM es|dr TRI ta
bear_hold|베어 플랭크|t|bw|ta ra|df QUAD
plank_shoulder_tap|플랭크 숄더 탭|r|bw|ta ob|df ra sa
plank_up_down|업다운 플랭크|r|bw|TRI ta|df PEC ra
hollow_hold|할로우 홀드|t|bw|ra ta|hf
l_sit|L싯|t|bw|ra hf|TRI
hanging_knee_raise|행잉 니 레이즈|r|pb|ra hf|ff
hanging_leg_raise|행잉 레그 레이즈|r|pb|ra hf|ob ff
toes_to_bar|토투바|r|pb|ra hf|LAT ob ff
windshield_wiper|윈드실드 와이퍼|r|pb|ob ra|hf
hanging_side_knee_raise|행잉 사이드 니 레이즈|r|pb|ob|ra hf ff
db_side_bend|덤벨 사이드 벤드|wr|db|ob|es
db_woodchop|덤벨 우드찹|wr|db|ob|df ra
pallof_press|팰로프 프레스|r|band|ob ta|
ab_rollout|앱 롤아웃|r|wheel|ra ta|LAT df
cable_crunch|케이블 크런치|wr|cb|ra|ob
cable_woodchop|케이블 우드찹|wr|cb|ob|ra df
bw_squat|맨몸 스쿼트|r|bw|QUAD gx|ad HAM
jump_squat|점프 스쿼트|r|bw|QUAD gx|CALF
pistol_squat|피스톨 스쿼트|r|bw|QUAD gx|ad CALF
sissy_squat|시시 스쿼트|r|bw|QUAD|ra
wall_sit|월싯|t|bw|QUAD|gx
chair_squat|의자 스쿼트|r|bw|QUAD gx|ad HAM
cossack_squat|코사크 스쿼트|r|bw|ad QUAD gx|hm
goblet_squat|고블릿 스쿼트|wr|db|QUAD gx|ad ra
db_front_squat|덤벨 프론트 스쿼트|wr|db|QUAD gx|ad ra es
db_squat|덤벨 스쿼트|wr|db|QUAD gx|ad HAM
sumo_squat|덤벨 스모 스쿼트|wr|db|ad gx|QUAD
bulgarian_split|불가리안 스플릿 스쿼트|wr|db,bench/step|QUAD gx|ad HAM gm
split_squat|스플릿 스쿼트|wr|db|QUAD gx|ad
db_lunge|덤벨 런지|wr|db|QUAD gx|ad HAM
reverse_lunge|리버스 런지|wr|db|gx QUAD|HAM ad
walking_lunge|워킹 런지|wr|db|QUAD gx|ad CALF
lateral_lunge|사이드 런지|wr|db|ad QUAD|gx gm
curtsy_lunge|커트시 런지|wr|db|gx gm|QUAD ad
step_up|스텝업|wr|db,bench/step|QUAD gx|HAM
bw_step_up|맨몸 스텝업|r|step|QUAD gx|HAM gm
lateral_step_up|사이드 스텝업|r|step|QUAD gm|gx ad
step_down|스텝다운|r|step|QUAD|gm gx
deficit_reverse_lunge|디피싯 리버스 런지|wr|db,step|QUAD gx|ad HAM
elevated_bridge|발 올린 힙 브릿지|r|step|gx HAM|
deficit_calf|스텝 카프 레이즈|r|step|CALF|fib
db_rdl|덤벨 루마니안 데드리프트|wr|db|HAM gx|es ff
db_good_morning|덤벨 굿모닝|wr|db|HAM es|gx
db_swing|덤벨 스윙|wr|db|gx HAM|es df ra ff
single_leg_rdl|싱글 레그 루마니안 데드리프트|wr|db|HAM gx|gm es
db_deadlift|덤벨 데드리프트|wr|db|gx HAM es|vg ff tu
hip_bridge|힙 브릿지|r|bw|gx|HAM
single_leg_bridge|싱글 레그 힙 브릿지|r|bw|gx|HAM gm
bridge_march|브릿지 마치|r|bw|gx HAM|ta hf
frog_pump|프로그 펌프|r|bw|gx|gm ad
db_hip_thrust|덤벨 힙 쓰러스트|wr|db,bench/step|gx|HAM ad
donkey_kick|덩키 킥|r|bw|gx|HAM
fire_hydrant|파이어 하이드런트|r|bw|gm hr|gx
clamshell|클램쉘|r|bw|gm hr|
side_leg_raise|사이드 레그 레이즈|r|bw|gm|hr
side_lying_adduction|옆으로 누워 안쪽 다리 들기|r|bw|ad|
copenhagen_plank|코펜하겐 플랭크|t|bw,bench/step|ad ob|
nordic_curl|노르딕 컬|r|bw|HAM|ga
slider_leg_curl|슬라이더 레그 컬|r|bw|HAM|gx ga
db_leg_curl|덤벨 레그 컬|wr|db,bench|HAM|ga
band_walk|밴드 사이드 워크|r|band|gm|gx hr
band_kickback|밴드 킥백|r|band|gx|HAM
band_step_press|밴드 스텝 체스트 프레스|r|band,step|PEC|df TRI
band_step_fly|밴드 스텝 플라이|r|band,step|PEC|df
band_step_row|밴드 시티드 로우|r|band,step|tm rh LAT|bi dr
band_step_up|밴드 스텝업|r|band,step|QUAD gx|HAM gm
band_squat|밴드 스쿼트|r|band|QUAD gx|ad
band_good_morning|밴드 굿모닝|r|band|HAM gx|es
band_upright_row|밴드 업라이트 로우|r|band|ds tu|df
band_front_raise|밴드 프론트 레이즈|r|band|df|ds pu
band_overhead_ext|밴드 오버헤드 익스텐션|r|band|tlg|tlt tmd
standing_calf|스탠딩 카프 레이즈|wr|db|ga|so fib
single_calf|싱글 레그 카프 레이즈|wr|db|ga|so fib
seated_calf|시티드 카프 레이즈|wr|db|so|ga
bent_knee_calf|무릎 굽힌 카프 레이즈|r|bw|so|ga
tibialis_raise|티비알리스 레이즈|r|bw|tib|
band_eversion|밴드 발목 바깥 돌리기|r|band|fib|
single_leg_balance|한 발 서기|t|bw|fib|foot so gm
box_jump|박스 점프|r|step|QUAD gx|CALF
bb_squat|바벨 백스쿼트|wr|bb|QUAD gx|ad HAM es
bb_front_squat|바벨 프론트 스쿼트|wr|bb|QUAD|gx ra es
bb_rdl|바벨 루마니안 데드리프트|wr|bb|HAM gx|es ff
sumo_deadlift|스모 데드리프트|wr|bb|gx ad QUAD|HAM es
bb_lunge|바벨 런지|wr|bb|QUAD gx|ad
bb_hip_thrust|바벨 힙 쓰러스트|wr|bb,bench|gx|HAM ad
leg_press|레그 프레스|wr|mc|QUAD gx|ad
hack_squat|핵 스쿼트|wr|mc|QUAD|gx
smith_squat|스미스 머신 스쿼트|wr|mc|QUAD gx|ad
leg_extension|레그 익스텐션|wr|mc|QUAD|
lying_leg_curl|라잉 레그 컬|wr|mc|HAM|ga
seated_leg_curl|시티드 레그 컬|wr|mc|HAM|ga
hip_abduction|힙 어브덕션 머신|wr|mc|gm hr|gx
hip_adduction|힙 어덕션 머신|wr|mc|ad|
calf_machine|카프 레이즈 머신|wr|mc|ga|so
cable_kickback|케이블 킥백|wr|cb|gx|HAM
cable_pull_through|케이블 풀스루|wr|cb|gx HAM|es
kb_swing|케틀벨 스윙|wr|kb|gx HAM|es df ra ff
kb_goblet_squat|케틀벨 고블릿 스쿼트|wr|kb|QUAD gx|ad
turkish_getup|터키시 겟업|r|kb|df ob|gx ra rc
burpee|버피|r|bw|QUAD PEC|df TRI ra gx
bear_crawl|베어 크롤|t|bw|df ra|QUAD ta
thruster|덤벨 쓰러스터|wr|db|QUAD df|gx TRI
db_clean_press|덤벨 클린 앤 프레스|wr|db|df gx|QUAD tu TRI
db_snatch|덤벨 스내치|wr|db|gx HAM ds|tu QUAD
power_clean|파워 클린|wr|bb|gx HAM tu|QUAD es df
neck_flexion|넥 플렉션|r|bw|nf|
neck_extension|넥 익스텐션|r|bw|ne|tu
neck_side|넥 사이드 플렉션|r|bw|nf ne|
toe_curl|타월 발가락 컬|r|bw|foot|
running|러닝|c|bw||
treadmill|트레드밀|c|mc||
walking|걷기|c|bw||
hiking|등산|c|bw||
cycling|자전거|c|bw||
stationary_bike|실내 자전거|c|mc||
jump_rope|줄넘기|c|bw||
jumping_jack|팔벌려뛰기|c|bw||
rowing_machine|로잉 머신|c|mc||
elliptical|일립티컬|c|mc||
stair_climber|천국의 계단|c|mc||
swimming|수영|c|bw||
hiit|HIIT 서킷|c|bw||
`;

export const TYPES = {wr:'무게 × 횟수', r:'횟수', t:'시간', c:'유산소'};

function expand(list){
  const out = [];
  list.trim().split(/\s+/).filter(Boolean).forEach(code => {
    (MACROS[code] || [code]).forEach(c => {
      const g = CODES[c] || (GROUPS[c] ? c : null);
      if (g && !out.includes(g)) out.push(g);
      else if (!g) console.warn('알 수 없는 근육 코드', c);
    });
  });
  return out;
}

export function buildExercise({id, name, type, equip, primary, secondary, custom}){
  const p = primary, s = secondary.filter(g => !p.includes(g));
  const cat = type === 'c' ? 'cardio' : (GROUPS[p[0]] || {}).r || 'etc';
  return {id, name, type, equip, primary:p, secondary:s, cat, custom:!!custom};
}

export const EXERCISES = RAW.trim().split('\n').map(line => {
  const [id, name, type, equip, pri, sec] = line.split('|');
  return buildExercise({id, name, type, equip:equip.split(','), primary:expand(pri || ''), secondary:expand(sec || '')});
});
