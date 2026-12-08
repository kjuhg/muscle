// 근육·부위·목표·장비 기준 데이터

export const REGIONS = [
  {id:'chest', name:'가슴', side:'front'},
  {id:'back', name:'등', side:'back'},
  {id:'shoulder', name:'어깨', side:'front'},
  {id:'upperarm', name:'윗팔', side:'front'},
  {id:'forearm', name:'아랫팔', side:'front'},
  {id:'abs', name:'복근', side:'front'},
  {id:'glute', name:'엉덩이', side:'back'},
  {id:'thigh', name:'허벅지', side:'front'},
  {id:'calf', name:'종아리', side:'back'},
  {id:'neck', name:'목', side:'front', extra:true},
  {id:'hand', name:'손', side:'front', extra:true},
  {id:'foot', name:'발', side:'front', extra:true},
  {id:'breath', name:'호흡근', side:'front', extra:true},
];
export const MAIN_REGIONS = REGIONS.filter(r => !r.extra);
export const regionName = id => (REGIONS.find(r => r.id === id) || {}).name || id;

// 3D 모형의 근육 묶음. core: 부족한 근육 목록과 부위 상태 계산에 쓰는 주요 근육
export const GROUPS = {
  pec_major_upper:{r:'chest', ko:'대흉근 상부', core:true},
  pec_major_lower:{r:'chest', ko:'대흉근 중·하부', core:true},
  serratus_anterior:{r:'chest', ko:'전거근'},
  anterior_delt:{r:'shoulder', ko:'삼각근 전면', core:true},
  lateral_delt:{r:'shoulder', ko:'삼각근 측면', core:true},
  posterior_delt:{r:'shoulder', ko:'삼각근 후면', core:true},
  rotator_cuff:{r:'shoulder', ko:'회전근개'},
  upper_traps:{r:'back', ko:'승모근 상부', core:true},
  mid_traps:{r:'back', ko:'승모근 중부', core:true},
  lower_traps:{r:'back', ko:'승모근 하부'},
  upper_lats:{r:'back', ko:'광배근 상부', core:true},
  lower_lats:{r:'back', ko:'광배근 하부', core:true},
  rhomboids:{r:'back', ko:'능형근', core:true},
  teres_major:{r:'back', ko:'대원근'},
  erector_spinae:{r:'back', ko:'척추기립근', core:true},
  biceps:{r:'upperarm', ko:'상완이두근', core:true},
  brachialis:{r:'upperarm', ko:'상완근'},
  triceps_long:{r:'upperarm', ko:'삼두 장두', core:true},
  triceps_lateral:{r:'upperarm', ko:'삼두 외측두', core:true},
  triceps_medial:{r:'upperarm', ko:'삼두 내측두'},
  brachioradialis:{r:'forearm', ko:'완요골근'},
  forearm_flexors:{r:'forearm', ko:'전완 굴근', core:true},
  forearm_extensors:{r:'forearm', ko:'전완 신근'},
  rectus_abdominis:{r:'abs', ko:'복직근', core:true},
  obliques:{r:'abs', ko:'복사근', core:true},
  transverse_abdominis:{r:'abs', ko:'복횡근'},
  glute_max:{r:'glute', ko:'대둔근', core:true},
  glute_med:{r:'glute', ko:'중둔근', core:true},
  hip_rotators:{r:'glute', ko:'고관절 회전근'},
  rectus_femoris:{r:'thigh', ko:'대퇴직근', core:true},
  vastus_group:{r:'thigh', ko:'광근(대퇴사두)', core:true},
  adductors:{r:'thigh', ko:'내전근', core:true},
  hip_flexors:{r:'thigh', ko:'고관절 굴곡근'},
  lateral_hamstrings:{r:'thigh', ko:'햄스트링 바깥쪽', core:true},
  medial_hamstrings:{r:'thigh', ko:'햄스트링 안쪽', core:true},
  gastrocnemius:{r:'calf', ko:'비복근', core:true},
  soleus:{r:'calf', ko:'가자미근', core:true},
  tibialis_anterior:{r:'calf', ko:'전경골근'},
  fibularis:{r:'calf', ko:'비골근'},
  neck_flexors:{r:'neck', ko:'목 앞쪽'},
  neck_extensors:{r:'neck', ko:'목 뒤쪽'},
  hand_muscles:{r:'hand', ko:'손 근육'},
  foot_muscles:{r:'foot', ko:'발 근육'},
  breathing:{r:'breath', ko:'호흡근'},
};
export const groupName = g => (GROUPS[g] || {}).ko || g;

// 한 이름 아래 여러 근육을 묶어서 세는 것들 (모형의 세부 근육 기준, 한 근육의 여러 갈래는 하나로 셈).
// 세트는 묶음 전체에 한꺼번에 세요. 이름에 없는 근육이 들어 있는 경우도 있어요 (예: 상완이두근 묶음의 오훼완근)
export const BUNDLES = {
  pec_major_upper:['대흉근 상부', '쇄골하근'],
  pec_major_lower:['대흉근 중·하부', '소흉근'],
  rotator_cuff:['극상근', '극하근', '소원근', '견갑하근'],
  rhomboids:['대능형근', '소능형근'],
  erector_spinae:['장늑근', '최장근', '극근', '흉반극근', '다열근', '회선근', '극간근', '횡돌간근', '요방형근'],
  biceps:['상완이두근(장두·단두)', '오훼완근'],
  forearm_flexors:['요측수근굴근', '장장근', '척측수근굴근', '원회내근', '천지굴근', '심지굴근', '장무지굴근', '방형회내근'],
  forearm_extensors:['장요측수근신근', '단요측수근신근', '총지신근', '소지신근', '척측수근신근', '장무지외전근', '단무지신근', '장무지신근', '시지신근', '회외근', '주근'],
  rectus_abdominis:['복직근', '추체근'],
  obliques:['외복사근', '내복사근'],
  transverse_abdominis:['복횡근', '골반저근'],
  glute_med:['중둔근', '소둔근'],
  hip_rotators:['이상근', '내폐쇄근', '쌍둥이근', '외폐쇄근', '대퇴방형근'],
  vastus_group:['외측광근', '내측광근', '중간광근'],
  adductors:['장내전근', '단내전근', '대내전근', '박근', '치골근'],
  hip_flexors:['대요근', '장골근', '봉공근', '대퇴근막장근'],
  medial_hamstrings:['반건양근', '반막양근'],
  gastrocnemius:['비복근(내측두·외측두)', '족척근'],
  soleus:['가자미근', '후경골근', '장지굴근', '장무지굴근', '슬와근'],
  tibialis_anterior:['전경골근', '장지신근', '장무지신근', '제3비골근'],
  fibularis:['장비골근', '단비골근'],
  neck_flexors:['흉쇄유돌근', '전사각근', '중사각근', '후사각근', '흉골설골근', '흉골갑상근', '견갑설골근', '갑상설골근', '이복근', '악설골근', '이설골근', '경돌설골근', '경장근', '두장근', '전·외측두직근'],
  neck_extensors:['두판상근', '경판상근', '경반극근', '두극근', '두최장근', '견갑거근', '후두하근'],
  hand_muscles:['단무지외전근', '무지대립근', '단무지굴근', '무지내전근', '소지외전근', '단소지굴근', '소지대립근', '배측골간근', '장측골간근', '충양근'],
  foot_muscles:['단지신근', '단무지신근', '무지외전근', '단지굴근', '소지외전근', '족저방형근', '충양근', '단무지굴근', '무지내전근', '단소지굴근', '배측골간근', '저측골간근'],
  breathing:['외늑간근', '내늑간근', '최내늑간근', '횡격막', '흉횡근', '상후거근', '하후거근', '늑골거근'],
};
export const bundleOf = g => BUNDLES[g] && BUNDLES[g].length > 1 ? BUNDLES[g] : null;

// 종목 데이터에서 쓰는 짧은 근육 코드
export const CODES = {
  pu:'pec_major_upper', pl:'pec_major_lower', sa:'serratus_anterior',
  df:'anterior_delt', ds:'lateral_delt', dr:'posterior_delt', rc:'rotator_cuff',
  tu:'upper_traps', tm:'mid_traps', tl:'lower_traps', lu:'upper_lats', ll:'lower_lats', rh:'rhomboids', tmj:'teres_major', es:'erector_spinae',
  bi:'biceps', br:'brachialis', tlg:'triceps_long', tlt:'triceps_lateral', tmd:'triceps_medial',
  brr:'brachioradialis', ff:'forearm_flexors', fe:'forearm_extensors',
  ra:'rectus_abdominis', ob:'obliques', ta:'transverse_abdominis',
  gx:'glute_max', gm:'glute_med', hr:'hip_rotators',
  rf:'rectus_femoris', vg:'vastus_group', ad:'adductors', hf:'hip_flexors', hl:'lateral_hamstrings', hm:'medial_hamstrings',
  ga:'gastrocnemius', so:'soleus', tib:'tibialis_anterior', fib:'fibularis',
  nf:'neck_flexors', ne:'neck_extensors', hand:'hand_muscles', foot:'foot_muscles',
};
export const MACROS = {
  PEC:['pu','pl'], TRI:['tlg','tlt','tmd'], LAT:['lu','ll'], QUAD:['rf','vg'], HAM:['hl','hm'], CALF:['ga','so'], TRAP:['tu','tm','tl'],
};

// 세부 근육(모형 재질 이름) 한글 이름
export const KO = {
  pec_clavicular_head:'대흉근 상부', pec_sternocostal_head:'대흉근 중·하부', serratus_anterior:'전거근', pec_minor:'소흉근', subclavius:'쇄골하근',
  anterior_delt:'삼각근 전면', lateral_delt:'삼각근 측면', posterior_delt:'삼각근 후면',
  supraspinatus:'극상근', infraspinatus:'극하근', teres_minor:'소원근', subscapularis:'견갑하근',
  upper_traps:'승모근 상부', mid_traps:'승모근 중부', lower_traps:'승모근 하부', upper_lats:'광배근 상부', lower_lats:'광배근 하부',
  rhomboid_major:'대능형근', rhomboid_minor:'소능형근', teres_major:'대원근',
  iliocostalis:'장늑근', longissimus:'최장근', spinalis:'극근', multifidus:'다열근', rotatores:'회선근', interspinales:'극간근', intertransversarii:'횡돌간근', quadratus_lumborum:'요방형근', semispinalis_thoracis:'흉반극근',
  biceps_long_head:'이두 장두', biceps_short_head:'이두 단두', coracobrachialis:'오훼완근', brachialis:'상완근',
  triceps_long:'삼두 장두', triceps_lateral:'삼두 외측두', triceps_medial:'삼두 내측두', anconeus:'주근',
  brachioradialis:'완요골근', extensor_carpi_radialis_longus:'장요측수근신근', extensor_carpi_radialis_brevis:'단요측수근신근', extensor_digitorum:'총지신근', extensor_digiti_minimi:'소지신근', extensor_carpi_ulnaris:'척측수근신근', abductor_pollicis_longus:'장무지외전근', extensor_pollicis_brevis:'단무지신근', extensor_pollicis_longus:'장무지신근', extensor_indicis:'시지신근',
  flexor_carpi_radialis:'요측수근굴근', palmaris_longus:'장장근', flexor_carpi_ulnaris:'척측수근굴근', pronator_teres:'원회내근', flexor_digitorum_superficialis:'천지굴근', flexor_digitorum_profundus:'심지굴근', flexor_pollicis_longus:'장무지굴근', supinator:'회외근', pronator_quadratus:'방형회내근',
  rectus_abdominis_muscle:'복직근', external_oblique:'외복사근', internal_oblique:'내복사근', transversus_abdominis_muscle:'복횡근', pyramidalis:'추체근',
  glute_max:'대둔근', gluteus_medius:'중둔근', gluteus_minimus:'소둔근', piriformis:'이상근', obturator_internus:'내폐쇄근', obturator_externus:'외폐쇄근', gemelli:'쌍둥이근', quadratus_femoris:'대퇴방형근',
  rectus_femoris:'대퇴직근', vastus_lateralis:'외측광근', vastus_medialis:'내측광근', vastus_intermedius:'중간광근',
  adductor_longus:'장내전근', adductor_brevis:'단내전근', adductor_magnus:'대내전근', gracilis:'박근', pectineus:'치골근',
  psoas_major:'대요근', iliacus:'장골근', sartorius:'봉공근', tensor_fasciae_latae:'대퇴근막장근',
  biceps_femoris_long_head:'대퇴이두 장두', biceps_femoris_short_head:'대퇴이두 단두', semitendinosus:'반건양근', semimembranosus:'반막양근',
  gastrocnemius_medial_head:'비복근 내측두', gastrocnemius_lateral_head:'비복근 외측두', plantaris:'족척근', popliteus:'슬와근',
  soleus_muscle:'가자미근', tibialis_posterior:'후경골근', flexor_digitorum_longus:'장지굴근', flexor_hallucis_longus:'장무지굴근',
  tibialis_anterior_muscle:'전경골근', extensor_digitorum_longus:'장지신근', extensor_hallucis_longus:'장무지신근',
  fibularis_longus:'장비골근', fibularis_brevis:'단비골근', fibularis_tertius:'제3비골근',
  sternocleidomastoid:'흉쇄유돌근', scalenus_anterior:'전사각근', scalenus_medius:'중사각근', scalenus_posterior:'후사각근',
  sternohyoid:'흉골설골근', sternothyroid:'흉골갑상근', omohyoid:'견갑설골근', thyrohyoid:'갑상설골근', digastric:'이복근', mylohyoid:'악설골근',
  longus_colli:'경장근', longus_capitis:'두장근', geniohyoid:'이설골근', stylohyoid:'경돌설골근', rectus_capitis_anterior_lateralis:'전·외측두직근',
  splenius_capitis:'두판상근', splenius_cervicis:'경판상근', semispinalis_cervicis:'경반극근', spinalis_capitis:'두극근', longissimus_capitis:'두최장근',
  levator_scapulae:'견갑거근', suboccipitals:'후두하근',
  abductor_pollicis_brevis:'단무지외전근', opponens_pollicis:'무지대립근', flexor_pollicis_brevis:'단무지굴근', adductor_pollicis:'무지내전근',
  abductor_digiti_minimi_hand:'소지외전근', flexor_digiti_minimi_hand:'단소지굴근', opponens_digiti_minimi_hand:'소지대립근',
  dorsal_interossei_hand:'배측골간근', palmar_interossei:'장측골간근', lumbricals_hand:'충양근',
  extensor_digitorum_brevis:'단지신근', extensor_hallucis_brevis:'단무지신근(발)', abductor_hallucis:'무지외전근', flexor_digitorum_brevis:'단지굴근',
  abductor_digiti_minimi_foot:'소지외전근(발)', quadratus_plantae:'족저방형근', lumbricals_foot:'충양근(발)', flexor_hallucis_brevis:'단무지굴근(발)',
  adductor_hallucis:'무지내전근(발)', flexor_digiti_minimi_foot:'단소지굴근(발)', dorsal_interossei_foot:'배측골간근(발)', plantar_interossei:'저측골간근',
  external_intercostals:'외늑간근', internal_intercostals:'내늑간근', innermost_intercostals:'최내늑간근', diaphragm:'횡격막', transversus_thoracis:'흉횡근',
  serratus_posterior_superior:'상후거근', serratus_posterior_inferior:'하후거근', levatores_costarum:'늑골거근', pelvic_floor:'골반저근',
};

// 운동 목표별 근육당 주간 권장 세트
export const GOALS = {
  starter:{name:'가볍게 꾸준히', range:[4, 8], note:'집에서 주 2번 20분 + 틈틈이 보충할 때. 꾸준히 채우면 나중에 올려요'},
  hypertrophy:{name:'근육 키우기', range:[10, 20], note:'근육을 키우는 데 가장 많이 쓰는 기준'},
  strength:{name:'근력 향상', range:[6, 12], note:'무겁게, 적은 세트로 큰 근육 위주'},
  balance:{name:'체형 밸런스', range:[8, 14], note:'앞뒤·좌우 균형을 고르게'},
  diet:{name:'다이어트', range:[6, 12], note:'근육 유지 + 유산소'},
};

export const EQUIP = {
  bw:'맨몸', db:'덤벨', pb:'풀업바', band:'밴드', bench:'벤치(의자)', step:'스텝박스', kb:'케틀벨', wheel:'앱 휠', grip:'악력기',
  bb:'바벨', mc:'머신', cb:'케이블', dip:'딥스대',
};
export const HOME_EQUIP = ['bw', 'db', 'pb'];
