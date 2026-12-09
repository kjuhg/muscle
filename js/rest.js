// 쉬는 시간 타이머
// - 세트의 횟수(시간)를 적으면 자동으로 시작
// - 쉬는 시간은 운동 종류 · 횟수 · 무게(내 최근 최고 무게 대비) · 무게 올리는 속도 설정으로 정함
// - 세트를 연달아 빠르게 적으면(운동 끝나고 몰아서 적는 중) 타이머를 켜지 않음
// - 끝나면 소리 + (되는 기기는) 진동. 화면을 벗어났다 돌아와도 남은 시간은 실제 시간 기준

const BIG_REGIONS = ['chest', 'back', 'thigh', 'glute'];

// 운동 종류: 'big' 여러 관절 큰 운동 / 'small' 한 관절 작은 운동 / 'core' 코어·버티기
// 근육만으로 나누면 틀리는 종목은 직접 정함
const KIND_FIX = {};
'db_floor_fly db_fly db_upright_row band_upright_row band_step_fly band_front_raise db_incline_fly band_fly pec_deck cable_crossover low_cable_fly svend_press db_pullover y_raise reverse_snow_angel superman straight_arm_pulldown band_pull_apart hip_bridge single_leg_bridge elevated_bridge donkey_kick slider_leg_curl db_leg_curl band_kickback lying_leg_curl seated_leg_curl cable_kickback dead_hang towel_hang farmers_walk'
  .split(' ').forEach(id => KIND_FIX[id] = 'small');
'situp leg_raise flutter_kick v_up mountain_climber hanging_knee_raise hanging_leg_raise toes_to_bar bird_dog'
  .split(' ').forEach(id => KIND_FIX[id] = 'core');
'db_arnold_press machine_shoulder_press kb_press band_shoulder_press'
  .split(' ').forEach(id => KIND_FIX[id] = 'big');

export function restKind(ex, GROUPS){
  if (KIND_FIX[ex.id]) return KIND_FIX[ex.id];
  const reg = g => (GROUPS[g] || {}).r;
  const pr = new Set(ex.primary.map(reg)), all = new Set([...ex.primary, ...ex.secondary].map(reg));
  ['forearm', 'hand', 'neck', 'breath'].forEach(r => all.delete(r));
  if (pr.size && [...pr].every(r => r === 'abs')) return 'core';
  if (ex.type === 't') return 'core';
  if ([...pr].some(r => BIG_REGIONS.includes(r)) && all.size >= 2) return 'big';
  if (all.size >= 3) return 'big';
  return 'small';
}
export const KIND_BASE = {big:120, small:75, core:45};
export const KIND_NAME = {big:'여러 관절을 쓰는 큰 운동', small:'한 관절 작은 운동', core:'코어·버티기 운동'};

// 쉬는 시간(초)과 그렇게 정한 이유
// top: 이 종목의 최근 최고 무게 (없으면 0)
export function restFor(ex, s, {GROUPS, prog = 'slow', top = 0, adj = 0, short = false}){
  if (s.wu) return {sec: 45, why: ['워밍업 세트']};
  const kind = restKind(ex, GROUPS), why = [KIND_NAME[kind]];
  let sec = KIND_BASE[kind];
  const r = +s.r || 0;
  if (ex.type !== 't' && r){
    if (r <= 6){ sec += 30; why.push('횟수 적음(무거움)'); }
    else if (r <= 9){ sec += 15; why.push('횟수 조금 적음'); }
    else if (r >= 15){ sec -= 15; why.push('횟수 많음(가벼움)'); }
  }
  const w = +s.w || 0;
  if (w && top && w >= top * 0.95){ sec += 15; why.push('내 최고 무게 근처'); }
  if (prog === 'slow'){ sec += 15; why.push('여유있게 모드'); }
  if (short){ sec = sec * 2 / 3; why.push('짧게 쉬기'); }
  if (adj){ sec += adj; why.push(`직접 ${adj > 0 ? '+' : ''}${adj}초`); }
  sec = Math.max(30, Math.min(300, Math.round(sec / 15) * 15));
  return {sec, why};
}

/* ---------- 타이머 화면 ---------- */
let T = null, tick = null, bar = null, audio = null, lastTrigger = 0, backfillUntil = 0, onAdj = null;
const fmt = s => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

export function unlockAudio(){
  // 소리는 사용자가 화면을 만진 뒤에만 낼 수 있어서, 입력할 때 미리 준비
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch (e) {}
}
function beep(){
  try {
    unlockAudio(); if (!audio) return;
    [0, .28, .56].forEach((t, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + t;
      o.frequency.value = i === 2 ? 1175 : 880; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.25, at + .02); g.gain.exponentialRampToValueAtTime(0.0001, at + .22);
      o.connect(g).connect(audio.destination); o.start(at); o.stop(at + .24);
    });
  } catch (e) {}
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
}

function ensureBar(){
  if (bar) return bar;
  bar = document.createElement('div'); bar.id = 'restbar'; bar.setAttribute('role', 'timer'); bar.hidden = true;
  document.body.appendChild(bar);
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !T) return;
    if (b.dataset.r === 'skip'){ stop(); return; }
    const d = +b.dataset.r;
    T.end += d * 1000; T.total += d; T.adj += d;
    if (onAdj) onAdj(T.exId, d);
    if (T.done && T.end > Date.now()) T.done = false;
    draw();
  });
  return bar;
}
function draw(){
  if (!T) return;
  const left = Math.ceil((T.end - Date.now()) / 1000);
  if (left <= 0 && !T.done){ T.done = true; T.doneAt = Date.now(); beep(); }
  if (T.done && Date.now() - T.doneAt > 15000){ stop(); return; }
  const pct = T.done ? 100 : Math.min(100, 100 * (1 - left / T.total));
  bar.className = T.done ? 'done' : '';
  bar.innerHTML = `<div class="rb-fill" style="width:${pct}%"></div>
    <div class="rb-row">
      <div class="rb-txt">${T.done ? '<b>쉬는 시간 끝!</b> 다음 세트 하세요' : `<span class="sub">쉬는 중 · ${T.name}</span><b class="num">${fmt(left)}</b>`}</div>
      ${T.done ? '<button class="btn sm" data-r="skip">닫기</button>' : `<button class="btn sm ghost" data-r="-15" aria-label="15초 줄이기">−15</button><button class="btn sm ghost" data-r="15" aria-label="15초 늘리기">+15</button><button class="btn sm" data-r="skip">건너뛰기</button>`}
    </div>`;
}
function stop(){ T = null; clearInterval(tick); tick = null; if (bar) bar.hidden = true; document.body.classList.remove('resting'); }

export function setAdjHandler(fn){ onAdj = fn; }

// 세트 입력이 끝났을 때 부르기. 몰아서 적는 중이면 시작하지 않고 false를 돌려줌
export function trigger({sec, name, exId}){
  const now = Date.now(), gap = now - lastTrigger;
  lastTrigger = now;
  if (now < backfillUntil){ backfillUntil = now + 90000; return 'backfill'; }
  // 직전 세트를 적은 지 25초도 안 됐으면 운동 중이 아니라 기록만 하는 중
  if (gap < 25000 && T && !T.done){ stop(); backfillUntil = now + 90000; return 'backfill-start'; }
  ensureBar(); T = {end: now + sec * 1000, total: sec, name, exId, adj: 0, done: false};
  bar.hidden = false; document.body.classList.add('resting');
  clearInterval(tick); tick = setInterval(draw, 250); draw();
  return 'started';
}
export function running(){ return !!T; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && T) draw(); });
