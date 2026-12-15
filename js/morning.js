// 아침 스트레칭 5분: 거실에서 서서 하는 순서. 기본 8가지는 매일 같고, 마지막 2가지만 그날에 맞춰 바꿔요
// (어제 운동한 부위, 최근 통증 표시한 관절, 없으면 요일마다 돌아가며).
// 아침엔 허리 디스크에 물기가 많아 깊이 숙이는 동작(손끝 발에 대기 등)은 넣지 않아요.
// 시간은 동작마다 정해 두고, 끝나면 소리·진동·목소리로 다음 동작으로 넘어가요.

// sec: 동작 시간(초), sides: 좌우를 나눠서 (sec는 한쪽 시간), img: 그림 id
const M = {
  m_reach:{name:'기지개', dose:'20초', sec:20, how:'양팔을 머리 위로 쭉 뻗고 발뒤꿈치를 들어 몸 전체를 늘려요. 숨을 크게 들이쉬어요.'},
  neck_side:{name:'목 옆 늘리기', dose:'좌우 각 15초', sec:15, sides:true, how:'귀를 어깨 쪽으로 천천히 기울여요. 반대쪽 어깨는 아래로 내려요. 손으로 누르지 않아요.'},
  w_shoulder_roll:{name:'어깨 둥글게 돌리기', dose:'앞뒤 각 8번', sec:25, how:'어깨를 귀 쪽으로 올렸다 뒤로 젖히며 내려요. 반대 방향도 해요.'},
  w_arm_circle:{name:'팔 크게 돌리기', dose:'앞뒤 각 8번', sec:25, how:'팔을 쭉 펴고 작은 원에서 시작해 점점 크게 돌려요.'},
  m_twist:{name:'허리 좌우 비틀기', dose:'10번', sec:25, how:'발은 어깨너비로, 팔에 힘을 빼고 몸통을 좌우로 부드럽게 돌려요. 반동 없이 천천히요.'},
  m_side_bend:{name:'옆구리 늘리기', dose:'좌우 각 15초', sec:15, sides:true, how:'한 팔을 머리 위로 넘기며 반대쪽으로 기울여요. 엉덩이는 가운데에 둬요.'},
  w_hip_circle:{name:'고관절 돌리기', dose:'각 다리 5번', sec:15, sides:true, how:'벽을 가볍게 잡고 무릎을 들어 바깥쪽으로 크게 원을 그려요.'},
  w_slow_squat:{img:'bw_squat', name:'천천히 스쿼트', dose:'6번', sec:40, how:'3초 동안 내려가고 3초 동안 올라와요. 편한 깊이까지만 앉아요.'},
  // 그날 바뀌는 동작
  m_quad_stretch:{name:'허벅지 앞 늘리기', dose:'좌우 각 15초', sec:15, sides:true, how:'벽을 잡고 한 발을 뒤로 접어 발등을 잡아요. 무릎은 아래를 향하게 하고 허리를 젖히지 않아요.'},
  m_calf_stretch:{name:'종아리 늘리기', dose:'좌우 각 15초', sec:15, sides:true, how:'벽을 짚고 한 발을 뒤로 빼서 뒤꿈치를 바닥에 붙인 채 몸을 벽 쪽으로 기대요.'},
  m_chest_door:{name:'가슴 펴기', dose:'좌우 각 15초', sec:15, sides:true, how:'손바닥과 팔뚝을 어깨 높이로 문틀(벽)에 대고 몸을 앞으로 살짝 내밀어요. 어깨가 아프면 손을 낮춰요.'},
  w_wall_slide:{name:'벽 슬라이드', dose:'8번', sec:30, how:'벽에 등과 팔을 붙이고 팔을 W에서 Y 모양으로 천천히 밀어 올렸다 내려요.'},
  w_wrist_circle:{name:'손목 돌리기', dose:'각 방향 10번', sec:20, how:'주먹을 가볍게 쥐고 손목으로 원을 그려요.'},
  w_forearm_turn:{name:'팔뚝 뒤집기', dose:'15번', sec:20, how:'팔꿈치를 옆구리에 붙이고 90도로 굽힌 채 손바닥을 위·아래로 뒤집어요.'},
  w_knee_circle:{name:'무릎 돌리기', dose:'각 방향 10번', sec:25, how:'무릎을 살짝 굽히고 손을 무릎에 얹어 작은 원을 그려요.'},
  w_ankle_circle:{name:'발목 돌리기', dose:'각 발 10번', sec:15, sides:true, how:'한 발씩 들고 발끝으로 크게 원을 그려요. 벽을 잡아도 돼요.'},
  w_leg_swing:{name:'다리 흔들기', dose:'각 다리 10번', sec:20, sides:true, how:'벽을 잡고 한 다리를 힘 빼고 앞뒤로 흔들어요. 점점 크게 해요.'},
};
export const BASE = ['m_reach', 'neck_side', 'w_shoulder_roll', 'w_arm_circle', 'm_twist', 'm_side_bend', 'w_hip_circle', 'w_slow_squat'];
const BY_PAIN = {어깨:'w_wall_slide', 손목:'w_wrist_circle', 팔꿈치:'w_forearm_turn', 무릎:'w_knee_circle', 발목:'w_ankle_circle', 고관절:'w_leg_swing'};
const BY_REGION = {thigh:'m_quad_stretch', glute:'m_quad_stretch', calf:'m_calf_stretch', chest:'m_chest_door', shoulder:'m_chest_door', back:'w_wall_slide', forearm:'w_wrist_circle'};
const ROTATE = ['m_quad_stretch', 'm_calf_stretch', 'm_chest_door', 'w_ankle_circle', 'w_leg_swing', 'w_wrist_circle', 'w_wall_slide'];

// info: {regions:[어제 쓴 부위 id], pains:[최근 통증 관절], dow:요일 0~6}
export function build(info){
  const why = {}, extra = [];
  const add = (id, w) => { if (extra.length < 2 && !extra.includes(id) && !BASE.includes(id)){ extra.push(id); why[id] = w; } };
  (info.pains || []).forEach(j => BY_PAIN[j] && add(BY_PAIN[j], `최근 ${j} 통증 표시`));
  (info.regions || []).forEach(r => BY_REGION[r] && add(BY_REGION[r], '어제 운동한 부위'));
  for (let i = 0; extra.length < 2 && i < ROTATE.length; i++) add(ROTATE[(info.dow + i) % ROTATE.length], '오늘의 동작');
  const steps = [...BASE, ...extra].map(id => ({id, ...M[id], img:M[id].img || id, why:why[id]}));
  return {steps, total:steps.reduce((a, s) => a + s.sec * (s.sides ? 2 : 1) + GAP, 0)};
}
const GAP = 3;   // 동작 사이 준비 시간(초)

// 소리: 짧은 삐 소리 (WebAudio), 진동, 목소리
let ac = null;
function beep(f = 880, ms = 160){
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = f; g.gain.value = .15; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + ms / 1000); } catch (e) {}
}
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
function say(t, on){ if (!on) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.rate = 1.05; speechSynthesis.speak(u); } catch (e) {} }
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));

// 따라 하기 화면. anim(step) → 그림 html, onDone() → 다 했을 때
export function play(R, anim, onDone){
  const box = document.createElement('div');
  box.className = 'pose morning'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '아침 스트레칭');
  document.body.appendChild(box);
  let i = 0, phase = 'prep', left = GAP, side = 0, paused = false, voice = true, timer = 0, lock = null;
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => lock = l, () => {}); } catch (e) {}
  const S = () => R.steps[i];
  function render(){
    const s = S(), n = R.steps.length;
    const lab = phase === 'prep' ? '준비' : s.sides ? (side ? '오른쪽' : '왼쪽') : '';
    box.innerHTML = `<div class="ptop"><b>아침 스트레칭 <span class="sub">${i + 1}/${n}</span></b><button class="btn sm ghost" data-mx>그만하기</button></div>
      <div class="mbar"><i style="width:${Math.round(i / n * 100)}%"></i></div>
      <h2 class="mname">${esc(s.name)} <span class="sub">${esc(s.dose)}</span></h2>
      ${s.why ? `<div class="sub">${esc(s.why)}에 맞춘 동작이에요</div>` : ''}
      ${anim(s)}
      <div class="mclock${phase === 'prep' ? ' prep' : ''}"><span class="num">${left}</span>${lab ? `<span class="sub">${lab}</span>` : ''}</div>
      <p class="mhow">${esc(s.how)}</p>
      <div class="row"><button class="btn" data-mprev ${i ? '' : 'disabled'}>이전</button><button class="btn primary" data-mpause>${paused ? '계속' : '잠깐 멈춤'}</button><button class="btn" data-mnext>다음</button></div>
      <label class="check"><input type="checkbox" data-mvoice ${voice ? 'checked' : ''}><span>목소리로 알려주기</span></label>`;
    box.querySelector('[data-mx]').onclick = () => finish(false);
    box.querySelector('[data-mprev]').onclick = () => go(i - 1);
    box.querySelector('[data-mnext]').onclick = () => go(i + 1);
    box.querySelector('[data-mpause]').onclick = () => { paused = !paused; render(); };
    box.querySelector('[data-mvoice]').onchange = e => voice = e.target.checked;
  }
  const tick = () => { const c = box.querySelector('.mclock .num'); if (c) c.textContent = left; };
  function go(j){
    if (j < 0) return;
    if (j >= R.steps.length) return finish(true);
    i = j; phase = 'prep'; left = GAP; side = 0; render(); say(`${S().name}. ${S().dose}`, voice);
  }
  function step(){
    if (paused) return;
    left--;
    if (left > 0){ if (phase === 'go' && left <= 3) beep(660, 80); tick(); return; }
    const s = S();
    if (phase === 'prep'){ phase = 'go'; left = s.sec; beep(); buzz(120); render(); if (s.sides) say('왼쪽', voice); return; }
    if (s.sides && !side){ side = 1; left = s.sec; beep(); buzz(120); render(); say('반대쪽', voice); return; }
    beep(990, 220); buzz([80, 60, 80]); go(i + 1);
  }
  function finish(done){
    clearInterval(timer); try { speechSynthesis.cancel(); } catch (e) {} try { lock && lock.release(); } catch (e) {}
    if (done){
      box.innerHTML = `<div class="mend"><h2>잘했어요!</h2><p>아침 스트레칭 ${R.steps.length}가지를 마쳤어요. 달력에 표시해 둘게요.</p><button class="btn primary" data-mx>닫기</button></div>`;
      say('끝났어요. 잘했어요', voice); beep(1180, 300);
      onDone && onDone();
      box.querySelector('[data-mx]').onclick = () => box.remove();
    } else box.remove();
  }
  render(); say(`아침 스트레칭을 시작해요. ${S().name}`, voice);
  timer = setInterval(step, 1000);
}
