// 머슬 1단계 앱: 근육 지도 · 기록 · 달력 · 종목 · 설정
import {REGIONS, MAIN_REGIONS, GROUPS, GOALS, EQUIP, CODES, groupName, regionName, bundleOf} from './data-muscles.js';
import {bonesOf} from './data-bones.js';
import {EXERCISES, TYPES, buildExercise} from './data-exercises.js';
import {DESC} from './data-desc.js';
import {IMG} from './data-img.js';
import {OWN, MOTION, FRONT} from './data-img-own.js';
import {VARIANTS} from './data-variants.js';
OWN.forEach(id => { if (!IMG[id]) IMG[id] = 'own'; });   // 사진·선 그림이 없으면 직접 그린 그림
import * as store from './store.js';
import * as A from './analysis.js';
import * as body from './body.js';
import {POSE_EX} from './pose.js';
import * as sync from './sync.js';
import * as voice from './voice.js';
import * as rest from './rest.js';
import * as prep from './prep.js';
import * as morning from './morning.js';
import {dayKey, parseKey, today, addDays, sameDay, fmtFull, fmtMD, WD, weekStart} from './dates.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STATUS = {none:{label:'미사용', c:body.COLORS.none}, low:{label:'부족', c:body.COLORS.low}, ok:{label:'적정', c:body.COLORS.ok}, high:{label:'많음', c:body.COLORS.high}};
const pill = s => `<span class="pill" style="background:${STATUS[s].c}">${STATUS[s].label}</span>`;
const dot = s => `<i class="dot" style="background:${STATUS[s].c}"></i>`;
const CATS = [...MAIN_REGIONS.map(r => ({id:r.id, name:r.name})), {id:'neck', name:'목·손·발'}, {id:'cardio', name:'유산소'}];
const catOf = ex => ['neck', 'hand', 'foot', 'breath'].includes(ex.cat) ? 'neck' : ex.cat;

const ui = {tab:'home', period:'week', anchor:today(), logDate:today(), calMonth:new Date(today().getFullYear(), today().getMonth(), 1), calSel:today(),
  exQuery:'', exCat:'all', exOwned:false, growEx:null, growMetric:null, growRange:'all', growMode:'ex', growMus:null};

/* ---------- 종목 ---------- */
let exMap = {};
function rebuildEx(){
  exMap = {};
  EXERCISES.forEach(e => exMap[e.id] = e);
  (store.state.custom || []).forEach(c => exMap[c.id] = buildExercise({...c, custom:true}));
}
const exById = id => exMap[id];
const allEx = () => Object.values(exMap);
/* ---------- 변형 묶음 (data-variants.js) ---------- */
const VAR = {};
VARIANTS.forEach(([name, items]) => items.forEach(([id, label]) => VAR[id] = {name, items, label}));
const varOf = id => VAR[id] && exMap[id] ? VAR[id] : null;
const varIds = v => v.items.map(([x]) => x).filter(x => exMap[x]);
// 묶음의 대표: 최근에 한 변형 → 조건에 맞는 첫 변형
function varRep(id, ok = () => true){
  const v = varOf(id); if (!v) return id;
  const ids = varIds(v).filter(x => ok(exMap[x])), recent = store.recentExercises(80);
  return recent.find(x => ids.includes(x)) || ids[0] || id;
}
// 목록용: 같은 묶음은 한 줄로. 검색어가 어떤 변형 이름과 맞으면 그 변형을 대표로
function collapse(list, q = ''){
  const out = [], seen = new Set(), qq = q.trim().toLowerCase();
  list.forEach(e => {
    const v = varOf(e.id); if (!v){ out.push({e}); return; }
    if (seen.has(v.name)) return; seen.add(v.name);
    const mem = list.filter(x => varOf(x.id) && varOf(x.id).name === v.name);
    const hit = qq && mem.find(x => x.name.toLowerCase().includes(qq) || VAR[x.id].label.toLowerCase().includes(qq));
    out.push({e:hit || exMap[varRep(e.id, x => mem.includes(x))], v, n:mem.length});
  });
  return out;
}
// 장비 'a/b'는 둘 중 하나만 있으면 돼요 (예: 'bench/step' = 벤치나 스텝박스)
const owned = ex => ex.equip.every(q => q.split('/').some(x => x === 'bw' || store.state.settings.equip.includes(x)));
const equipText = ex => ex.equip.map(q => q.split('/').map(x => EQUIP[x] || x).join(' 또는 ')).join(' + ');
const muscleText = (list, n = 3) => list.slice(0, n).map(groupName).join(', ') + (list.length > n ? ` 외 ${list.length - n}` : '');

/* ---------- 분석 ---------- */
let stats = null;
function analyze(period = ui.period, anchor = ui.anchor){
  const pr = A.periodRange(period, anchor);
  const res = A.compute(store.state, exById, pr.start, pr.end);
  const S = store.state.settings;
  const range = A.targetRange(S.goal, pr.factor);
  const gr = g => A.groupRange(S, g, pr.factor);
  const st = g => A.statusOf(res.sets[g] || 0, gr(g));
  const rst = r => A.statusOf(A.regionSets(res.sets, r), A.regionRange(S, r, pr.factor));
  return {...res, pr, range, gr, st, rst, period};
}
// 3D 근육 붉은 정도: [세트 수, 목표 최소, 목표 최대]
const heatOf = g => [stats.sets[g] || 0, ...stats.gr(g)];
// 추천 종목 버튼: [+ 이름] [?] — ?는 하는 법 보기
const recBtn = (e, attr = 'data-addex') => `<span class="recbtn"><button class="btn sm" ${attr}="${e.id}">+ ${esc(e.name)}</button><button class="qmini" data-howex="${e.id}" aria-label="${esc(e.name)} 하는 법 보기">?</button></span>`;
const bindHow = root => $$('[data-howex]', root).forEach(b => b.onclick = () => openExDetail(b.dataset.howex, {howFirst:true}));
/* ---------- 운동 장소: 집 / 사무실 ---------- */
// 사무실: 조용하고 숨차지 않는 맨몸·의자 운동만 (점프·바닥에 눕기·밴드 없음)
const OFFICE = new Set(['bw_squat', 'split_squat', 'bulgarian_split', 'wall_sit', 'side_leg_raise', 'standing_calf', 'single_calf',
  'tibialis_raise', 'single_leg_rdl', 'incline_pushup', 'neck_side', 'bent_knee_calf', 'wall_pushup', 'chair_squat']);
const atOffice = () => store.state.settings.place === 'office';
const avail = e => atOffice() ? OFFICE.has(e.id) : owned(e);
const placeSeg = () => `<div class="seg" role="group" aria-label="운동 장소">${[['home', '집'], ['office', '사무실']].map(([v, t]) => `<button data-place="${v}" aria-pressed="${(store.state.settings.place || 'home') === v}">${t}</button>`).join('')}</div>`;
const bindPlace = (root, after) => $$('[data-place]', root).forEach(b => b.onclick = () => { store.state.settings.place = b.dataset.place; store.save(); after(); });
// 제안의 기준 기록: 사무실에서 덤벨 종목을 맨몸으로 하면, 지난 맨몸 기록을 기준으로
function sugLast(ex, k){
  if (!(atOffice() && ex.type === 'wr')) return store.lastFor(ex.id, k);
  for (const d of Object.keys(store.state.workouts).filter(x => x < k).sort().reverse()){
    const e = store.state.workouts[d].entries.find(x => x.ex === ex.id && x.sets.some(s => A.validSet(ex, s)));
    if (e && e.sets.filter(s => A.validSet(ex, s)).every(s => !(+s.w))) return {key:d, sets:e.sets, pain:e.pain || [], feel:e.feel};
  }
  return null;
}
function recommend(group, n = 2){
  const k = dayKey(today());
  return allEx().filter(e => e.type !== 'c' && e.primary.includes(group) && avail(e) && !store.isSkipped(e.id) && !injFor(e, k).length).slice(0, n);
}

function balanceCard(){
  const rows = A.balance(stats.sets, store.state.settings.goal);
  const off = rows.filter(r => r.state === 'off').length;
  return `<section class="card stack"><div class="row between"><h2>밸런스 비교</h2><span class="sub">${off ? `치우친 짝 ${off}개` : '반대 근육끼리 비교'}</span></div>
    <div class="bal">${rows.map(r => {
      const hi = Math.max(r.va, r.vb, 1);
      const recs = r.state === 'off' ? recommend(r.weak.gs.slice().sort((x, y) => (stats.sets[x] || 0) - (stats.sets[y] || 0))[0], 2) : [];
      return `<div class="bpair ${r.state}">
        <div class="bnames"><span>${esc(r.a.name)} <b class="num">${A.fmtSets(r.va)}</b></span>
          <span class="bstate">${r.state === 'none' ? '기록 없음' : r.state === 'ok' ? '균형 좋음' : `${esc(r.weak.name)} 부족`}</span>
          <span><b class="num">${A.fmtSets(r.vb)}</b> ${esc(r.b.name)}</span></div>
        <div class="bbar"><i class="l" style="width:${r.va / hi * 50}%"></i><i class="r" style="width:${r.vb / hi * 50}%"></i></div>
        ${recs.length ? `<div class="recs">${recs.map(e => recBtn(e)).join('')}</div>` : ''}
      </div>`; }).join('')}</div>
    <p class="sub">근육당 평균 세트예요. 약한 쪽이 강한 쪽의 ${store.state.settings.goal === 'balance' ? '80' : '67'}%보다 적으면 치우쳤다고 봐요.</p></section>`;
}

/* ---------- 공통 UI ---------- */
function toast(msg){
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, 2200);
}
function openModal(html, bind){
  $('#mpanel').innerHTML = html; $('#modal').hidden = false;
  bind && bind($('#mpanel'));
  const f = $('#mpanel [autofocus]'); if (f) setTimeout(() => f.focus(), 50);
}
function closeModal(){ $('#modal').hidden = true; $('#mpanel').innerHTML = ''; }
$('#modal').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
// 자세 점검: 버튼은 종목 설명 안에 있어요 (기록 화면·종목 상세 어디서나)
document.addEventListener('click', e => { const b = e.target.closest('[data-posecheck]'); if (!b) return; const x = exById(b.dataset.posecheck); import('./pose.js').then(m => m.openPose(x ? x.name : '스쿼트')); });
document.addEventListener('keydown', e => { if (e.key === 'Escape'){ if (!$('#motion').hidden) closeMotion(); else if (!$('#modal').hidden) closeModal(); else if (!$('#viewer').hidden) closeViewer(); } });
/* ---------- 3D 동작 보기: 누를 때만 motion 폴더를 불러옴 (기록과는 관계없음) ---------- */
const MOTION3D = new Set(['pullup','negative_pullup','chinup','neutral_pullup','scap_pullup','db_shoulder_press','db_lateral_raise','db_curl','hammer_curl','db_overhead_ext','pushup','bw_squat','db_rdl','db_bent_row','hip_bridge','dead_hang','db_rear_delt_fly','knee_pushup','db_floor_press','pike_pushup','db_kickback','goblet_squat','sumo_squat','plank','crunch','reverse_crunch','hanging_knee_raise','superman','db_row','reverse_lunge','bulgarian_split','dead_bug','bird_dog','wide_pushup','diamond_pushup','pushup_plus','incline_pushup','db_squat','standing_calf','bent_knee_calf','db_shrug','db_front_raise','reverse_curl','zottman_curl','cross_body_hammer','db_arnold_press','db_upright_row','db_lunge','split_squat','db_floor_skullcrusher','single_leg_bridge','side_leg_raise','suitcase_carry','db_woodchop','jump_squat','db_row_wide','side_plank','reverse_plank','tibialis_raise','decline_pushup','db_floor_fly','db_squeeze_press','close_grip_db_press','db_floor_pullover','db_serratus_punch','wide_pullup','db_bent_row_wide','overhead_shrug','db_drag_curl','situp','leg_raise','flutter_kick','bicycle_crunch','hollow_hold','hanging_leg_raise','mountain_climber','plank_shoulder_tap','db_front_squat','thruster','farmers_walk','overhead_carry','walking_lunge','curtsy_lunge','lateral_lunge','db_deadlift','db_good_morning','single_leg_rdl','db_swing','single_calf','bridge_march','frog_pump','bear_hold','donkey_kick','fire_hydrant','knee_side_plank','renegade_row','gorilla_row','archer_pushup','clap_pushup','reverse_snow_angel','prone_ytw','v_up','russian_twist','heel_touch','plank_up_down','slider_leg_curl','tate_press','pistol_squat','sissy_squat','cossack_squat','clamshell','side_lying_adduction','single_leg_balance','bear_crawl','svend_press','y_raise','db_halo','db_cuban_press','db_external_rotation','db_side_bend','db_clean_press','db_snatch','towel_hang','toes_to_bar','windshield_wiper','hanging_side_knee_raise','burpee','side_lying_lateral']);
let motionTimer = 0;
function openMotion(id, name){
  $('#mvTitle').textContent = name; $('#motion').hidden = false; $('#mvMsg').hidden = true;
  const f = document.createElement('iframe'); f.title = name + ' 3D 동작'; f.src = 'motion/index.html#app-' + id;
  $('#mvBox').replaceChildren(f); $('#mvClose').focus();
  clearTimeout(motionTimer); motionTimer = setTimeout(() => $('#mvMsg').hidden = false, 20000);
}
function closeMotion(){ clearTimeout(motionTimer); $('#motion').hidden = true; $('#mvBox').replaceChildren(); }
addEventListener('message', e => { if (e.data === 'motion-ready'){ clearTimeout(motionTimer); $('#mvMsg').hidden = true; } });
$('#mvClose').onclick = closeMotion;
document.addEventListener('click', e => { const b = e.target.closest('[data-motion]'); if (!b) return; const x = exById(b.dataset.motion); if (x) openMotion(x.id, x.name); });
function confirmBox(title, text, okLabel, onOk, danger = true){
  openModal(`<div class="mtop"><h2>${esc(title)}</h2></div><p class="sub" style="font-size:14px;line-height:1.6">${text}</p>
    <div class="row"><button class="btn ${danger ? 'danger' : 'primary'}" id="cOk">${esc(okLabel)}</button><button class="btn ghost" data-close>취소</button></div>`,
    p => $('#cOk', p).onclick = () => { closeModal(); onOk(); });
}

/* ---------- 탭 ---------- */
$$('#tabs button').forEach(b => b.onclick = () => go(b.dataset.tab));
function go(tab){ ui.tab = tab; render(); window.scrollTo(0, 0); }
function render(){
  $$('#tabs button').forEach(b => b.dataset.tab === ui.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  ({home:renderHome, log:renderLog, cal:renderCal, grow:renderGrow, ex:renderEx, set:renderSet})[ui.tab]();
}

/* ================= 홈: 근육 지도 ================= */
const PERIOD_TITLE = {day:'근육 지도', week:'이번 주 근육 지도', month:'이번 달 근육 지도'};
/* ================= 지난주 정리 (새 주 첫 화면) ================= */
function bestSet(ex, sets){
  let b = null;
  sets.filter(x => A.validSet(ex, x)).forEach(x => {
    const w = +x.w || 0, r = +x.r || 0, t = +x.t || 0;
    if (!b || w > b.w || (w === b.w && (r > b.r || t > b.t))) b = {w, r, t};
  });
  return b;
}
function weekSummary(){
  const S = store.state.settings, wk = weekStart(today()), wkKey = dayKey(wk);
  if (S.weekSum === wkKey) return '';
  const ps = addDays(wk, -7), pe = addDays(wk, -1), psk = dayKey(ps), pek = dayKey(pe);
  const R = A.compute(store.state, exById, ps, pe);
  if (!R.days) return '';
  const before = [2, 3, 4, 5].map(i => { const st = addDays(wk, -7 * i); return A.compute(store.state, exById, st, addDays(st, 6)).total; }).filter(x => x);
  const avg = before.length ? before.reduce((a, b) => a + b, 0) / before.length : 0;
  const f = deloadOn(psk) ? .5 : 1;
  const core = Object.keys(GROUPS).filter(g => GROUPS[g].core);
  const met = core.filter(g => (R.sets[g] || 0) >= A.groupRange(S, g, 1)[0] * f).length;
  const lackR = MAIN_REGIONS.map(r => ({r, v:A.regionSets(R.sets, r.id), mn:A.regionRange(S, r.id, 1)[0] * f}))
    .filter(x => x.v < x.mn).sort((a, b) => a.v / a.mn - b.v / b.mn).slice(0, 3);
  // 지난주에 기록이 오른 종목, 통증 표시
  const ups = [], pains = [], seen = new Set();
  Object.keys(store.state.workouts).filter(k => k >= psk && k <= pek).sort().forEach(k => store.state.workouts[k].entries.forEach(en => {
    const ex = exById(en.ex); if (!ex || ex.type === 'c') return;
    if (en.pain && en.pain.length) pains.push(`${painText(en, '·')} (${ex.name})`);
    if (seen.has(ex.id)) return; seen.add(ex.id);
    const week = Object.keys(store.state.workouts).filter(d => d >= psk && d <= pek).flatMap(d => store.state.workouts[d].entries.filter(e => e.ex === ex.id).flatMap(e => e.sets));
    const cur = bestSet(ex, week), last = store.lastFor(ex.id, psk), prev = last && bestSet(ex, last.sets);
    if (!cur || !prev) return;
    if (cur.w > prev.w) ups.push(`${ex.name} ${prev.w}→${cur.w}kg`);
    else if (cur.w === prev.w && ex.type === 't' && cur.t > prev.t) ups.push(`${ex.name} ${prev.t}→${cur.t}초`);
    else if (cur.w === prev.w && cur.r > prev.r) ups.push(`${ex.name} ${prev.r}→${cur.r}회`);
  }));
  const trend = avg ? (R.total >= avg * 1.1 ? ` <span class="sub">(최근 평균 ${Math.round(avg)}세트보다 많아요)</span>` : R.total <= avg * .9 ? ` <span class="sub">(최근 평균 ${Math.round(avg)}세트보다 적어요)</span>` : ` <span class="sub">(최근 평균과 비슷해요)</span>`) : '';
  const tip = pains.length ? `통증 표시가 있던 종목은 이번 주에 무게를 올리지 말고 자세부터 확인해요. 같은 곳이 또 아프면 앱이 무게를 낮추자고 할게요.`
    : lackR.length ? `이번 주는 ${lackR.map(x => x.r.name).slice(0, 2).join('·')} 위주로 채워 보세요. "오늘 추천 운동"이 알아서 골라줘요.`
    : '모든 부위를 고르게 했어요. 이번 주도 이대로 가요!';
  return `<section class="card stack weeksum"><div class="row between"><h2>지난주 정리</h2><span class="sub">${esc(fmtMD(ps))} – ${esc(fmtMD(pe))}</span></div>
    <div class="lack">
      <div class="item"><span>운동한 날</span><span class="num">${R.days}일</span></div>
      <div class="item"><span>근력 운동 ${R.total}세트${trend}</span><span class="num"></span></div>
      <div class="item"><span>권장량 채운 근육</span><span class="num">${met} / ${core.length}</span></div>
      ${lackR.length ? `<div class="item"><span>부족했던 부위</span><span>${esc(lackR.map(x => x.r.name).join(', '))}</span></div>` : ''}
      ${R.cardioMin ? `<div class="item"><span>유산소</span><span class="num">${R.cardioMin}분</span></div>` : ''}
    </div>
    ${ups.length ? `<div><div class="label">기록이 오른 종목</div><div class="sub" style="line-height:1.7">${ups.slice(0, 5).map(esc).join('<br>')}${ups.length > 5 ? `<br>외 ${ups.length - 5}개` : ''}</div></div>` : ''}
    ${pains.length ? `<div><div class="label">통증 표시</div><div class="sub" style="line-height:1.7">${pains.slice(0, 4).map(esc).join('<br>')}</div></div>` : ''}
    <p style="margin:0;font-size:14px;line-height:1.6">${esc(tip)}</p>
    <div class="row"><button class="btn sm" id="wsOk">확인했어요</button></div></section>`;
}
function renderHome(){
  stats = analyze();
  const isNow = ui.period === 'day' ? sameDay(ui.anchor, today()) : ui.period === 'week' ? sameDay(weekStart(ui.anchor), weekStart(today())) : ui.anchor.getMonth() === today().getMonth() && ui.anchor.getFullYear() === today().getFullYear();
  const title = ui.period === 'day' ? (isNow ? '오늘 근육 지도' : '이 날 근육 지도') : isNow ? PERIOD_TITLE[ui.period] : (ui.period === 'week' ? '그 주 근육 지도' : '그 달 근육 지도');
  const hasAny = Object.keys(store.state.workouts).length > 0;
  const [mn, mx] = stats.range;

  const core = Object.keys(GROUPS).filter(g => GROUPS[g].core);
  const lacking = core.filter(g => ['none', 'low'].includes(stats.st(g))).sort((a, b) => (stats.sets[a] || 0) - (stats.sets[b] || 0)).slice(0, 5);
  const worked = Object.keys(stats.sets).filter(g => GROUPS[g]).sort((a, b) => stats.sets[b] - stats.sets[a]).slice(0, 6);

  $('#view').innerHTML = `
    <div class="row between">
      <h1>${title}</h1>
      <div class="seg" role="group" aria-label="기간">${['day', 'week', 'month'].map(p => `<button data-period="${p}" aria-pressed="${ui.period === p}">${{day:'1일', week:'1주', month:'1달'}[p]}</button>`).join('')}</div>
    </div>
    <div class="row between">
      <span class="sub">${esc(stats.pr.label)}</span>
      ${isNow ? '' : `<span class="anchor">${esc(fmtMD(ui.anchor))} 기준<button class="btn sm ghost" id="toNow">오늘로</button></span>`}
    </div>
    ${morningCard()}
    ${inboxCard()}
    ${injuryCard()}
    ${hasAny ? todayCard() : ''}
    <div class="map" id="map">
      <figure><div class="ph" id="mapFront">모형 불러오는 중…</div><figcaption>앞</figcaption></figure>
      <figure><div class="ph" id="mapBack">　</div><figcaption>뒤</figcaption></figure>
    </div>
    <div class="legend">
      <span>${dot('none')}미사용</span><span>${dot('low')}부족 1–${mn - 1 || 0}</span><span>${dot('ok')}적정 ${mn}–${mx}</span><span>${dot('high')}많음 ${mx + 1}+</span>
      <span>· 근육당 세트, ${esc(GOALS[store.state.settings.goal].name)} 기준</span>
    </div>
    <div class="chips" aria-label="부위 상세 보기">${MAIN_REGIONS.map(r => `<button class="chip" data-region="${r.id}">${dot(stats.rst(r.id))}${r.name}</button>`).join('')}</div>
    <div class="statline"><span>운동한 날 <b>${stats.days}</b>일</span><span>근력 운동 <b>${stats.total}</b>세트</span>${stats.cardioMin ? `<span>유산소 <b>${stats.cardioMin}</b>분${stats.cardioKm ? ` · <b>${A.fmtSets(stats.cardioKm)}</b>km` : ''}</span>` : ''}</div>
    ${hasAny ? weekSummary() + deloadCard() + plateauCard() : ''}
    ${!hasAny ? `<div class="card empty">아직 기록이 없어요. 운동을 기록하면 쓴 근육이 색으로 칠해져요.<br><br>
        <button class="btn primary" id="startLog">첫 운동 기록하기</button><br><br><button class="btn sm ghost" id="seed">예시 기록으로 둘러보기</button></div>`
      : ui.period === 'day' ? `
      <section class="card stack"><h2>이 날 쓴 근육</h2>${worked.length ? `<div class="lack">${worked.map(g => `<div class="item"><span>${dot(stats.st(g))} ${esc(groupName(g))}</span><span class="num">${A.fmtSets(stats.sets[g])}세트</span></div>`).join('')}</div>` : '<p class="sub">이 날은 근력 운동 기록이 없어요.</p>'}</section>`
      : `<section class="card stack"><div class="row between"><h2>부족한 근육</h2><span class="sub">권장 ${mn}세트 이상</span></div>
        ${lacking.length ? `<div class="lack">${lacking.map(g => `<div class="item">
          <span>${dot(stats.st(g))} <b style="font-weight:500">${esc(groupName(g))}</b> <span class="sub">${esc(regionName(GROUPS[g].r))}</span></span>
          <span class="num">${A.fmtSets(stats.sets[g] || 0)} / ${stats.gr(g)[0]}</span>
          <div class="recs">${recommend(g).map(e => recBtn(e)).join('') || `<span class="sub">${atOffice() ? '사무실에서 할 만한 종목이 없어요. 집에서 채워요' : '가진 장비로 할 수 있는 종목이 없어요'}</span>`}</div></div>`).join('')}</div>`
        : '<p class="sub">주요 근육이 모두 권장량을 채웠어요. 잘하고 있어요!</p>'}</section>
      ${balanceCard()}`}
    ${hasAny ? '' : `<div class="row between"><span class="sub">운동 장소 · 추천 종목이 바뀌어요</span>${placeSeg()}</div>`}
    <div class="row two"><button class="btn primary" id="goLog">운동 기록하기</button><button class="btn" id="goRec">추천 운동 다시 보기</button></div>`;

  $$('[data-period]').forEach(b => b.onclick = () => { ui.period = b.dataset.period; renderHome(); });
  { const w = $('#wsOk'); if (w) w.onclick = () => { store.state.settings.weekSum = dayKey(weekStart(today())); store.save(); renderHome(); }; }
  { const wk = dayKey(weekStart(today())), S = store.state.settings;
    const on = $('#dlOn'); if (on) on.onclick = () => { S.deload = [...(S.deload || []), wk]; store.save(); renderHome(); toast('이번 주는 쉬어가는 주예요'); };
    const off = $('#dlOff'); if (off) off.onclick = () => { S.deload = (S.deload || []).filter(x => x !== wk); store.save(); renderHome(); toast('쉬어가는 주를 취소했어요'); };
    const sk = $('#dlSkip'); if (sk) sk.onclick = () => { S.deloadSkip = wk; store.save(); renderHome(); }; }
  $$('[data-region]').forEach(b => b.onclick = () => openViewer(b.dataset.region));
  bindHow($('#view'));
  $$('[data-addex]').forEach(b => b.onclick = () => { ui.logDate = today(); addEntry(b.dataset.addex); go('log'); toast(`오늘 기록에 ${exById(b.dataset.addex).name}을(를) 추가했어요`); });
  const toNow = $('#toNow'); if (toNow) toNow.onclick = () => { ui.anchor = today(); renderHome(); };
  const sl = $('#startLog'); if (sl) sl.onclick = () => go('log');
  const sd = $('#seed'); if (sd) sd.onclick = () => { store.seedSample(); toast('예시 기록을 넣었어요. 설정에서 지울 수 있어요'); renderHome(); };
  $('#goLog').onclick = () => { ui.logDate = ui.period === 'day' ? ui.anchor : today(); go('log'); };
  $('#goRec').onclick = () => { ui.logDate = today(); openRecommend(); };
  bindPlace($('#view'), renderHome);
  bindToday($('#view'));
  const ms = $('#mStart'); if (ms) ms.onclick = startMorning;
  bindInbox($('#view'));
  bindInjury($('#view'));
  drawMap();
}

let modelState = 'idle';
function drawMap(){
  const f = $('#mapFront'), b = $('#mapBack'); if (!f) return;
  if (modelState === 'error'){ f.textContent = '3D 모형을 불러오지 못했어요'; return; }
  if (modelState !== 'ready') return;
  body.applyStatus(stats.st, heatOf);
  const mk = (side, el) => {
    const img = new Image(); img.src = body.snapshot(side); img.alt = side === 'front' ? '앞면 근육 지도' : '뒷면 근육 지도';
    img.onclick = e => {
      const rc = img.getBoundingClientRect();
      const m = body.pick(side, (e.clientX - rc.left) / rc.width, (e.clientY - rc.top) / rc.height);
      if (m) openViewer(m.r, m); else openViewer('all');
    };
    el.replaceWith(img);
  };
  mk('front', f); mk('back', b);
}

/* ================= 3D 상세 보기 ================= */
let viewer = null;
function openViewer(region, muscle){
  if (modelState !== 'ready'){ toast(modelState === 'error' ? '3D 모형을 불러오지 못했어요' : '모형을 불러오는 중이에요'); return; }
  $('#viewer').hidden = false;
  document.body.style.overflow = 'hidden';
  if (!viewer) viewer = body.createViewer($('#vCanvas'), $('#vStage'), {onSelect:() => renderVSheet(true)});
  $('#vPeriod').textContent = `${stats.pr.label} · 기본 권장 ${stats.range[0]}–${stats.range[1]}세트`;
  body.applyStatus(stats.st, heatOf);
  renderVRail();
  viewer.open(region, muscle);
  syncVTools(); renderVSheet();
}
function closeViewer(){
  $('#viewer').hidden = true; document.body.style.overflow = '';
  if (viewer) viewer.close();
  if (ui.tab === 'home') drawMap();
}
$('#vClose').onclick = closeViewer;
$$('[data-vside]').forEach(b => b.onclick = () => { viewer.setSide(b.dataset.vside); syncVTools(); });
$$('[data-vhalf]').forEach(b => b.onclick = () => { viewer.setHalf(b.dataset.vhalf === '1'); syncVTools(); });
function syncVTools(){
  const v = viewer.state;
  $$('[data-vside]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vside === v.side));
  $$('[data-vhalf]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.vhalf === '1') === v.half));
  $$('#vRail .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.r === v.region));
  $('#vTitle').textContent = v.region === 'all' ? '전신 근육' : regionName(v.region);
}
function renderVRail(){
  $('#vRail').innerHTML = [{id:'all', name:'전체'}, ...REGIONS].map(r =>
    `<button class="chip" data-r="${r.id}">${r.id === 'all' ? '' : dot(stats.rst(r.id))}${r.name}</button>`).join('');
  $$('#vRail .chip').forEach(c => c.onclick = () => {
    const r = REGIONS.find(x => x.id === c.dataset.r);
    viewer.state.side = r ? r.side : 'front';
    viewer.focus(c.dataset.r); syncVTools(); renderVSheet(); $('#vSheet').scrollTop = 0;
  });
}
function muscleList(regionId, selected){
  const list = body.muscles.filter(m => m.r === regionId).sort((a, b) => a.deep - b.deep);
  const groups = Object.keys(GROUPS).filter(k => list.some(m => m.group === k));
  return groups.map(g => `<div class="grp">${esc(groupName(g))}${bundleOf(g) ? ` · ${bundleOf(g).length}개 묶음` : ''} · ${A.fmtSets(stats.sets[g] || 0)}세트</div><div class="mlist">${
    list.filter(m => m.group === g).map(m => `<button class="mrow${m.deep ? ' deep' : ''}" data-mid="${esc(m.id)}" aria-pressed="${m === selected}"><span>${esc(m.name)}${m.deep ? ' (안쪽)' : ''}</span><span class="n">${dot(stats.st(g))}${A.fmtSets(stats.sets[g] || 0)}</span></button>`).join('')}</div>`).join('');
}
// 이 근육을 쓰는 종목 (접기 목록). 주로 쓰는 것 / 함께 쓰는 것, 내 장비로 되는 것 먼저
function usesList(g){
  const pick = f => collapse(allEx().filter(e => e.type !== 'c' && f(e)))
    .sort((a, b) => avail(b.e) - avail(a.e));
  const main = pick(e => e.primary.includes(g)), side = pick(e => !e.primary.includes(g) && e.secondary.includes(g));
  if (!main.length && !side.length) return '';
  const row = x => `<button class="urow${avail(x.e) ? '' : ' off'}" data-uex="${x.e.id}"><span>${esc(x.v ? x.v.name : x.e.name)}${x.n > 1 ? `<i> · 변형 ${x.n}개</i>` : ''}</span><span>${avail(x.e) ? '' : atOffice() ? '사무실 X' : '장비 없음'}</span></button>`;
  return `<details class="how uses"${ui.usesOpen ? ' open' : ''}><summary>이 근육을 쓰는 운동 ${main.length + side.length}개</summary>
    ${main.length ? `<div class="grp">주로 쓰는 운동 ${main.length}</div><div class="ulist">${main.map(row).join('')}</div>` : ''}
    ${side.length ? `<div class="grp">함께 쓰는 운동 ${side.length}</div><div class="ulist">${side.map(row).join('')}</div>` : ''}</details>`;
}
function renderVSheet(keepScroll){
  const v = viewer.state, sh = $('#vSheet'), sel = v.selected;
  const view = v.region !== 'all' ? v.region : sel ? sel.r : null;
  let html = '';
  if (sel){
    const g = sel.group, n = stats.sets[g] || 0, s = stats.st(g);
    const [mn, mx] = stats.gr(g), MAXB = Math.max(Math.round(mx * 1.3), Math.ceil(n));
    const custom = !!(store.state.settings.targets || {})[g], wk = A.weeklyRange(store.state.settings, g);
    const contrib = Object.entries(stats.contrib[g] || {}).sort((a, b) => b[1] - a[1]);
    const recs = ['none', 'low'].includes(s) ? recommend(g, 3) : [];
    html += `<h2 class="row">${esc(sel.name)} ${pill(s)}</h2>
      <div class="sub">${esc(regionName(sel.r))} › ${esc(sel.groupKo)}${sel.deep ? ' · 안쪽 근육' : ''} · <b style="color:var(--fg)">${A.fmtSets(n)}세트</b> · 권장 ${mn}–${mx}</div>
      ${bundleOf(g) ? `<div class="battach bund"><b>${bundleOf(g).length}개 묶음</b> ${esc(sel.groupKo)} = ${bundleOf(g).map(x => x === sel.name ? `<u>${esc(x)}</u>` : esc(x)).join(' · ')}<br>세트는 묶음 전체로 함께 세요</div>` : ''}
      ${bonesOf(sel) ? `<div class="battach"><b>붙는 뼈</b> ${esc(bonesOf(sel).t)}</div>` : ''}
      <div class="bar"><i style="width:${Math.min(n / MAXB, 1) * 100}%;background:${STATUS[s].c}"></i><span class="rec" style="left:${mn / MAXB * 100}%;width:${(mx - mn) / MAXB * 100}%"></span></div>
      <div class="scale"><span>0</span><span>${mn}</span><span>${mx}</span><span>${MAXB}</span></div>
      ${contrib.length ? `<div class="grp">이 기간에 이 근육을 쓴 종목</div><div class="contrib">${contrib.map(([id, k]) => `<div><span>${esc(exById(id) ? exById(id).name : id)}</span><span>${A.fmtSets(k)}세트</span></div>`).join('')}</div>` : '<div class="grp">이 기간에 이 근육을 쓴 기록이 없어요</div>'}
      ${usesList(g)}
      ${plateauLine(g)}
      ${recs.length ? `<div class="grp">추천 종목</div><div class="row" style="margin-top:6px">${recs.map(e => recBtn(e, 'data-vadd')).join('')}</div>` : ''}
      <div class="grp">${esc(sel.groupKo)} 주간 목표 ${custom ? '(직접 정함)' : `(${esc(GOALS[store.state.settings.goal].name)} 기본값)`}</div>
      <div class="tgt" data-tg="${g}">
        <span>최소</span><button class="btn sm" data-tstep="0:-1" aria-label="최소 줄이기">−</button><b class="num">${wk[0]}</b><button class="btn sm" data-tstep="0:1" aria-label="최소 늘리기">+</button>
        <span>최대</span><button class="btn sm" data-tstep="1:-1" aria-label="최대 줄이기">−</button><b class="num">${wk[1]}</b><button class="btn sm" data-tstep="1:1" aria-label="최대 늘리기">+</button>
        ${custom ? '<button class="btn sm ghost" data-treset>기본값</button>' : ''}
      </div>
      <div class="grp" style="margin-top:18px;color:var(--fg)">${esc(regionName(view))}의 다른 근육</div>`;
  } else if (!view){
    const lows = Object.keys(GROUPS).filter(g => GROUPS[g].core && ['none', 'low'].includes(stats.st(g))).slice(0, 6);
    html = `<h2>전신</h2><div class="sub">드래그로 돌리고 두 손가락으로 확대해요. 부위를 누르면 그 부위만 크게 보여요.</div>
      ${lows.length ? `<div class="grp">부족한 근육</div><div class="row" style="margin-top:6px">${lows.map(g => `<span class="chip">${dot(stats.st(g))}${esc(groupName(g))}</span>`).join('')}</div>` : ''}`;
  } else {
    html = `<h2 class="row">${esc(regionName(view))} ${pill(stats.rst(view))}</h2>
      <div class="sub">세부 근육 ${body.muscles.filter(m => m.r === view).length}개 · 모형이나 목록에서 근육을 누르면 자세히 보여요</div>`;
  }
  if (view) html += muscleList(view, sel);
  const top = sh.scrollTop;
  sh.innerHTML = html;
  sh.scrollTop = keepScroll && sel ? top : 0;
  $$('[data-mid]', sh).forEach(b => b.onclick = () => viewer.select(body.byId[b.dataset.mid]));
  const tg = $('[data-tg]', sh);
  if (tg){
    const g = tg.dataset.tg, S = store.state.settings;
    const refresh = () => { store.save(); stats = analyze(); body.applyStatus(stats.st, heatOf); renderVRail(); syncVTools(); renderVSheet(true); };
    $$('[data-tstep]', tg).forEach(b => b.onclick = () => {
      const [i, d] = b.dataset.tstep.split(':').map(Number), r = [...A.weeklyRange(S, g)];
      r[i] = Math.max(0, r[i] + d); if (r[0] > r[1]) r[i ? 0 : 1] = r[i];
      if (r[1] < 1) return;
      S.targets = S.targets || {}; S.targets[g] = r; refresh();
    });
    const rs = $('[data-treset]', tg); if (rs) rs.onclick = () => { delete S.targets[g]; refresh(); };
  }
  bindHow(sh);
  const us = $('details.uses', sh); if (us) us.ontoggle = () => { ui.usesOpen = us.open; };
  $$('[data-uex]', sh).forEach(b => b.onclick = () => openExDetail(b.dataset.uex));
  $$('[data-vadd]', sh).forEach(b => b.onclick = () => { ui.logDate = today(); addEntry(b.dataset.vadd); closeViewer(); go('log'); toast(`오늘 기록에 ${exById(b.dataset.vadd).name}을(를) 추가했어요`); });
}

/* ================= 기록 ================= */
// 기록 화면의 변형 버튼 (가진 장비로 할 수 있는 변형만, 지금 것은 항상)
function varChips(ex, ei){
  const v = varOf(ex.id); if (!v) return '';
  const ids = varIds(v).filter(x => x === ex.id || avail(exMap[x]) || owned(exMap[x]));
  if (ids.length < 2) return '';
  return `<div class="vars" role="group" aria-label="${esc(v.name)} 변형">${ids.map(x => `<button class="chip" data-var="${ei}:${x}" aria-pressed="${x === ex.id}">${esc(VAR[x].label)}</button>`).join('')}</div>`;
}
function addEntry(exId){
  const k = dayKey(ui.logDate), d = store.day(k, true), ex = exById(exId);
  delete d.sample;
  d.entries.push(newEntry(ex, k));
  store.save();
}
// 기록에 넣는 새 종목: 세트는 0개에서 시작하고, 목표(몇 세트·무게·횟수)만 기억해 둬요.
// '+ 세트 추가'를 누를 때마다 목표 값으로 한 세트씩 생겨요
function newEntry(ex, k, plan){
  if (!ex || ex.type === 'c') return {ex:ex ? ex.id : '', sets:plan && plan.length ? store.clone(plan).map(({done, wu, ...x}) => x) : [{}]};
  const main = (plan || []).filter(x => !x.wu && (+x.w || +x.r || +x.t));
  let goal = null;
  const mk = ss => { const all = ss.map(({done, wu, ...x}) => x); return {n:all.length, s:all[0], all}; };
  if (main.length) goal = mk(main);
  else { const sg = suggestNext(ex, sugLast(ex, k)); if (sg) goal = mk(sg.sets); }
  return goal ? {ex:ex.id, sets:[], goal} : {ex:ex.id, sets:[]};
}
// '+ 세트 추가'의 값: 오늘 한 본 세트 → 목표 → 오늘 제안 → 지난 기록
function nextSetOf(ex, en, k){
  const main = en.sets.filter(x => !x.wu), mine = main[main.length - 1], G = en.goal && (en.goal.all || [en.goal.s]);
  // 목표 값을 그대로 쓰고 있으면 목표의 다음 세트 값, 직접 고쳤으면 고친 값을 이어서
  if (mine) return G && G[main.length] && main.every((x, i) => G[i] && setText0(exById(en.ex), x) === setText0(exById(en.ex), G[i])) ? G[main.length] : mine;
  if (G) return G[0];
  const sg = suggestNext(ex, sugLast(ex, k)); if (sg) return sg.sets[0];
  const last = store.lastFor(ex.id, k);
  return last ? ([...last.sets].reverse().find(x => !x.wu && A.validSet(ex, x)) || {}) : {};
}
const goalText = (ex, g) => `${setText0(ex, g.s)} · ${g.n}세트`;
// 이 종목의 최근 60일 최고 무게 (워밍업 제외, 오늘 전까지)
function topWeight(exId, k){
  const from = dayKey(addDays(parseKey(k), -60)); let top = 0;
  Object.keys(store.state.workouts).forEach(d => { if (d < from || d >= k) return;
    store.state.workouts[d].entries.forEach(e => { if (e.ex === exId) e.sets.forEach(x => { if (!x.wu && +x.w > top) top = +x.w; }); }); });
  return top;
}
function restOf(ex, s, k){
  const S = store.state.settings;
  return rest.restFor(ex, s, {GROUPS, prog:S.prog || 'slow', top:topWeight(ex.id, k), adj:(S.rest || {})[ex.id] || 0, short:!!S.restShort});
}
rest.setAdjHandler((exId, d) => {
  const S = store.state.settings; S.rest = {...(S.rest || {})};
  S.rest[exId] = Math.max(-120, Math.min(120, (S.rest[exId] || 0) + d)); if (!S.rest[exId]) delete S.rest[exId];
  store.save();
});
// 운동 전 관절 준비운동 카드 (오늘 기록에만)
function recentPain(k, days = 14){
  const from = dayKey(addDays(parseKey(k), -days)), out = {};
  Object.keys(store.state.workouts).forEach(d => { if (d < from || d > k) return;
    store.state.workouts[d].entries.forEach(e => (e.pain || []).forEach(j => out[j] = (out[j] || 0) + 1)); });
  return out;
}
function prepCard(k, d){
  if (d.prep === 'skip' || d.sample) return '';
  if (d.prep === 1) return '<div class="prepdone sub">✓ 준비운동 했어요</div>';
  if (d.entries.some(e => e.sets.some(x => x.done))) return '';
  const exs = d.entries.map(e => exById(e.ex)).filter(e => e && e.type !== 'c'); if (!exs.length) return '';
  const P = prep.pickPrep(exs, GROUPS, recentPain(k), parseKey(k).getDate());
  if (!P.drills.length) return '';
  return `<section class="card stack prep"><div class="row between"><h2>준비운동 <span class="sub">약 ${P.drills.length + 1}분</span></h2></div>
    <p class="sub">오늘 쓸 관절: ${esc(P.joints.join(', '))}. 근육보다 힘줄·관절이 늦게 데워져서, 무게를 들기 전에 가볍게 풀어 주세요.${P.painJoints.length ? `<br><b style="color:var(--fg);font-weight:500">최근 ${esc(P.painJoints.join(', '))} 통증 표시가 있어서 하나 더 넣었어요.</b>` : ''}</p>
    <div class="stack" style="gap:6px">${P.drills.map(x => { const e = {id:x.img || x.id, name:x.name};
      return `<details class="how prepitem"><summary><b>${esc(x.name)}</b> <span class="sub">${esc(x.dose)} · ${esc(x.j)}</span></summary><div class="exdesc">${exAnim(e)}<p>${esc(x.how)}</p>${IMG[e.id] === 'own' ? `<div class="credit">${IMG_CREDIT.own}</div>` : ''}</div></details>`; }).join('')}</div>
    <div class="row"><button class="btn sm primary" id="prepDone">다 했어요</button><button class="btn sm ghost" id="prepSkip">오늘은 건너뛰기</button></div></section>`;
}
function setText(ex, s){ const t = setText0(ex, s); return s && s.wu ? `W ${t}` : t; }
function setText0(ex, s){
  if (ex.type === 'wr') return `${+s.w ? `${s.w}kg` : '맨몸'}×${s.r || 0}`;
  if (ex.type === 'r') return s.w ? `+${s.w}kg×${s.r || 0}` : `${s.r || 0}회`;
  if (ex.type === 't') return `${s.t || 0}초`;
  return `${s.t || 0}분${s.d ? ` ${s.d}km` : ''}`;
}
function setRow(ex, s, ei, si, no = si + 1, ck = false){
  const inp = (f, ph, mode = 'decimal') => `<input inputmode="${mode}" data-e="${ei}" data-s="${si}" data-f="${f}" value="${s[f] ?? ''}" placeholder="${ph}" aria-label="${si + 1}세트 ${ph}">`;
  ck = ck && ex.type !== 'c';
  const x = (ck ? `<button class="ok" data-ok="${ei}:${si}" aria-pressed="${!!s.done}" aria-label="${si + 1}세트 ${s.done ? '끝냄 취소' : '끝냄, 쉬는 시간 시작'}">✓</button>` : '') + `<button class="x" data-del="${ei}:${si}" aria-label="${si + 1}세트 지우기">×</button>`;
  const cls = ck ? ' ck' : '';
  const n = ex.type === 'c' ? `<span class="n">${si + 1}</span>`
    : `<button class="n${s.wu ? ' wu' : ''}" data-wu="${ei}:${si}" aria-label="${si + 1}세트 워밍업 ${s.wu ? '해제' : '표시'}" title="눌러서 워밍업 세트로 표시">${s.wu ? 'W' : no}</button>`;
  if (ex.type === 'wr') return `<div class="set${cls}">${n}${inp('w', '무게')}<span class="u">kg ×</span>${inp('r', '횟수', 'numeric')}<span class="u">회</span>${x}</div>`;
  if (ex.type === 'r') return `<div class="set${cls}">${n}${inp('r', '횟수', 'numeric')}<span class="u">회 +</span>${inp('w', '추가 무게')}<span class="u">kg</span>${x}</div>`;
  if (ex.type === 't') return `<div class="set one${cls}">${n}${inp('t', '시간', 'numeric')}<span class="u">초</span>${x}</div>`;
  return `<div class="set">${n}${inp('t', '시간', 'numeric')}<span class="u">분</span>${inp('d', '거리')}<span class="u">km</span>${x}</div>`;
}
function renderLog(){
  const k = dayKey(ui.logDate), d = store.day(k), isToday = sameDay(ui.logDate, today());
  const ckOn = isToday && store.state.settings.restAuto !== false;
  $('#view').innerHTML = `
    <div class="datebar">
      <button class="icon" id="dPrev" aria-label="전날"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" stroke-width="2.4" stroke-linecap="round"/></svg></button>
      <div class="d"><h1 style="font-size:18px">${esc(fmtFull(ui.logDate))}</h1><div class="sub">${isToday ? '오늘' : `<button class="btn sm ghost" id="dToday">오늘로</button>`}</div></div>
      <button class="icon" id="dNext" aria-label="다음 날"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" stroke-width="2.4" stroke-linecap="round"/></svg></button>
    </div>
    <div class="row">
      <button class="btn sm" id="rLoad">루틴 불러오기</button>
      <button class="btn sm" id="rRec">추천 운동</button>
      ${d.entries.length ? '<button class="btn sm ghost" id="rSave">이 기록을 루틴으로 저장</button>' : ''}
      ${d.routine && store.routineById(d.routine.id) ? `<span class="sub">루틴: ${esc(store.routineById(d.routine.id).name)}</span>` : ''}
    </div>
    ${d.sample ? '<p class="sub">예시 기록이에요. 고치면 내 기록이 돼요.</p>' : ''}
    ${inboxCard()}
    ${isToday ? prepCard(k, d) : ''}
    ${d.entries.length ? d.entries.map((en, ei) => {
      const ex = exById(en.ex);
      if (!ex) return `<article class="card entry"><header><h3>알 수 없는 종목 (${esc(en.ex)})</h3><button class="btn sm danger" data-rm="${ei}">삭제</button></header></article>`;
      const last = store.lastFor(ex.id, k), sl = sugLast(ex, k);
      return `<article class="card entry">
        <header><div><h3><button class="exname" data-info="${ex.id}" aria-label="${esc(ex.name)} 하는 법 보기">${esc(ex.name)} <span class="q">?</span></button></h3><div class="muscles">${ex.type === 'c' ? '유산소' : `주동근 ${esc(muscleText(ex.primary))}${ex.secondary.length ? ` · 보조 ${esc(muscleText(ex.secondary, 2))}` : ''}`}</div></div>
          <div class="eact"><button class="icon sm" data-mv="${ei}:-1" aria-label="${esc(ex.name)} 위로" ${ei ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6" stroke-width="2.4" stroke-linecap="round"/></svg></button><button class="icon sm" data-mv="${ei}:1" aria-label="${esc(ex.name)} 아래로" ${ei < d.entries.length - 1 ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" stroke-width="2.4" stroke-linecap="round"/></svg></button><button class="btn sm ghost" data-rm="${ei}" aria-label="${esc(ex.name)} 삭제">삭제</button></div></header>
        ${varChips(ex, ei)}
        ${injWarn(ex, k)}
        ${last ? `<div class="prev">지난 기록 ${esc(fmtMD(parseKey(last.key)))} · ${last.sets.map(s => esc(setText(ex, s))).join(' · ')}</div>` : ''}
        ${suggestBox(ex, sl, k, ei, en.sets.filter(s => !s.wu).length, en, d.entries.slice(0, ei))}
        ${ex.type !== 'c' && (en.goal || !en.sets.length) ? (() => { const nm = en.sets.filter(s => !s.wu).length, nx = nextSetOf(ex, en, k), has = +nx.w || +nx.r || +nx.t;
          return `<div class="goal">${en.goal ? `<b>목표</b> <span class="num">${esc(goalText(ex, en.goal))}</span> <span class="sub">· 지금 ${nm}세트${nm >= en.goal.n ? ' ✓' : ''}</span>` : '<b>0세트</b>'}${en.sets.length ? '' : `<div class="sub">‘+ 세트 추가’를 누를 때마다 ${has ? `<span class="num">${esc(setText0(ex, nx))}</span> 값으로 ` : ''}한 세트씩 생겨요. 먼저 ‘+ 워밍업’을 넣어도 돼요</div>`}</div>`; })() : ''}
        <div class="sets">${(() => { let c = 0; return en.sets.map((s, si) => setRow(ex, s, ei, si, s.wu ? 0 : ++c, ckOn)).join(''); })()}</div>
        ${ex.type !== 'c' && en.sets.some(x => !x.wu && A.validSet(ex, x)) ? `<div class="feel" role="group" aria-label="${esc(ex.name)} 오늘 느낌"><span class="sub">오늘 느낌</span>${[['easy', '쉬웠어요'], ['ok', '적당'], ['hard', '힘들었어요']].map(([v, t]) => `<button class="chip" data-feel="${ei}:${v}" aria-pressed="${en.feel === v}">${t}</button>`).join('')}</div>` : ''}
        <div class="row"><button class="btn sm" data-addset="${ei}">+ 세트 추가</button>${ex.type === 'c' ? '' : `<button class="btn sm ghost" data-wuone="${ei}">+ 워밍업</button><button class="btn sm ${en.pain && en.pain.length ? 'painon' : 'ghost'}" data-pain="${ei}">${en.pain && en.pain.length ? `통증: ${esc(painText(en))}` : '통증 표시'}</button>`}</div>
      </article>`;
    }).join('') : `<div class="card empty">${isToday ? '오늘' : '이 날'} 기록이 없어요.<br>아래 버튼으로 종목을 추가하세요.</div>`}
    <button class="btn primary wide" id="addEx">+ 종목 추가</button>
    ${d.entries.length ? '<p class="sub" style="text-align:center">입력하면 바로 저장돼요. 횟수(시간)를 적은 세트만 계산해요.<br>‘+ 워밍업’이나 세트 번호를 누르면 워밍업(W) 세트가 되고, 계산에서 빠져요.<br>세트는 마지막에 2–3회 더 할 수 있을 때 멈추면 충분해요(‘적당’). 끝까지 갈 필요는 없어요.</p>' : ''}
    <div id="rDiff"></div>
    <button class="fab" id="fabAdd" aria-label="종목 추가" title="종목 추가"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke-width="2.6" stroke-linecap="round"/></svg></button>`;
  drawDiff(k);

  $('#dPrev').onclick = () => { ui.logDate = addDays(ui.logDate, -1); renderLog(); };
  $('#dNext').onclick = () => { ui.logDate = addDays(ui.logDate, 1); renderLog(); };
  const dt = $('#dToday'); if (dt) dt.onclick = () => { ui.logDate = today(); renderLog(); };
  $('#addEx').onclick = () => openPicker();
  // 떠 있는 + 버튼: 스크롤해도 오른쪽 아래에 있고, 원래 버튼이 화면에 보이면 숨김
  $('#fabAdd').onclick = () => openPicker();
  if (window.IntersectionObserver){ const fab = $('#fabAdd'), tabH = ($('#tabs') || {}).offsetHeight || 0; // 아래 메뉴에 가려진 부분은 안 보이는 걸로
    new IntersectionObserver(([x]) => fab.classList.toggle('hide', x.isIntersecting), {rootMargin:`0px 0px -${tabH}px 0px`, threshold:.6}).observe($('#addEx')); }
  $('#rLoad').onclick = openRoutines;
  bindInbox($('#view'));
  $('#rRec').onclick = openRecommend;
  $$('[data-sug]').forEach(b => b.onclick = () => {
    const ei = +b.dataset.sug, en = store.day(k).entries[ei], ex = exById(en.ex), wus = en.sets.filter(s => s.wu);
    const sg = suggestNext(ex, sugLast(ex, k), en.sets.length - wus.length);
    if (!sg) return;
    en.sets = [...wus, ...store.clone(sg.sets)]; delete store.state.workouts[k].sample; store.save(); renderLog(); toast('제안대로 채웠어요');
  });
  $$('[data-var]').forEach(b => b.onclick = () => {
    const [ei, id] = b.dataset.var.split(':'), en = store.day(k).entries[+ei], from = exById(en.ex), to = exById(id);
    if (!to || en.ex === id) return;
    const empty = en.sets.every(s => !(+s.w || +s.r || +s.t || +s.d));
    en.ex = id;
    if (empty || !from || from.type !== to.type){ const ne = newEntry(to, k); en.sets = ne.sets; if (ne.goal) en.goal = ne.goal; else delete en.goal; }
    delete store.state.workouts[k].sample; store.save(); renderLog();
  });
  $$('[data-sugalt]').forEach(b => b.onclick = () => {
    const ei = +b.dataset.sugalt, en = store.day(k).entries[ei], ex = exById(en.ex), wus = en.sets.filter(s => s.wu);
    const sg = suggestNext(ex, sugLast(ex, k), en.sets.length - wus.length);
    if (!sg || !sg.alt) return;
    en.sets = [...wus, ...store.clone(sg.alt.sets)]; delete store.state.workouts[k].sample; store.save(); renderLog(); toast('올린 무게로 채웠어요. 무거우면 ‘힘들었어요’를 골라 주세요');
  });
  $$('[data-swap]').forEach(b => b.onclick = () => {
    const en = store.day(k).entries[+b.dataset.swap], ex = exById(en.ex), sg = suggestNext(ex, sugLast(ex, k), en.sets.filter(s => !s.wu).length);
    if (!sg || !sg.swap) return;
    en.ex = sg.swap; en.sets = store.clone(sg.sets); delete en.pain; delete en.painSide; delete en.goal; delete store.state.workouts[k].sample;
    store.save(); renderLog(); toast(`${exById(sg.swap).name}(으)로 바꿨어요`);
  });
  $$('[data-wuadd]').forEach(b => b.onclick = () => {
    const ei = +b.dataset.wuadd, d0 = store.day(k), en = d0.entries[ei], ex = exById(en.ex);
    const wu = warmupFor(ex, suggestNext(ex, sugLast(ex, k), en.sets.filter(s => !s.wu).length), en, d0.entries.slice(0, ei));
    if (!wu) return;
    en.sets.unshift(...store.clone(wu.sets)); delete store.state.workouts[k].sample; store.save(); renderLog(); toast('워밍업 세트를 넣었어요. 근육 계산에는 안 들어가요');
  });
  // 가벼운 워밍업 세트 1개 넣기 (본 세트의 절반 정도). 하루에 나눠 할 때도 매번 넣을 수 있게
  $$('[data-wuone]').forEach(b => b.onclick = () => {
    const en = store.day(k).entries[+b.dataset.wuone], ex = exById(en.ex), filled = x => +x.w || +x.r || +x.t;
    const sg = suggestNext(ex, sugLast(ex, k)), ref = [...en.sets].reverse().find(x => !x.wu && filled(x)) || (en.goal && en.goal.s) || (sg && sg.sets[0]) || {};
    const st = stepOf(ex), w = {wu:true};
    if (ex.type === 'wr'){ const kg = +ref.w || 0; if (kg) w.w = Math.max(Math.min(st, kg), Math.round(Math.floor(kg * .5 / st + 1e-9) * st * 10) / 10); w.r = 10; }
    else if (ex.type === 'r') w.r = Math.max(3, Math.round((+ref.r || 10) * .5));
    else w.t = Math.max(10, Math.round((+ref.t || 30) * .5));
    // 넣는 자리: 끝낸(✓) 세트가 있으면 다음 할 세트 앞, 아니면 빈 세트 앞, 둘 다 없으면 맨 앞
    const anyDone = en.sets.some(x => x.done);
    let at = en.sets.findIndex(x => !x.wu && !x.done && (anyDone || !filled(x)));
    if (at < 0) at = anyDone ? en.sets.length : 0;
    en.sets.splice(at, 0, w); delete store.state.workouts[k].sample; store.save(); renderLog(); toast('가벼운 워밍업 세트를 넣었어요. 계산에서 빠져요');
  });
  $$('[data-wu]').forEach(b => b.onclick = () => {
    const [ei, si] = b.dataset.wu.split(':').map(Number), s = store.day(k).entries[ei].sets[si];
    if (s.wu) delete s.wu; else s.wu = true;
    delete store.state.workouts[k].sample; store.save(); renderLog(); toast(s.wu ? '워밍업 세트로 표시했어요. 계산에서 빠져요' : '본 세트로 바꿨어요');
  });
  $$('[data-pain]').forEach(b => b.onclick = () => openPain(k, +b.dataset.pain));
  // 오늘 느낌: 다음번 제안에 써요 (쉬웠어요 → 횟수 먼저 늘리고 무게는 물어봄, 힘들었어요 → 그대로). 다시 누르면 지워요
  $$('[data-feel]').forEach(b => b.onclick = () => {
    const [ei, v] = b.dataset.feel.split(':'), en = store.day(k).entries[+ei];
    if (en.feel === v) delete en.feel; else en.feel = v;
    store.save(); renderLog();
    if (en.feel) toast({easy:'다음번에 횟수를 먼저 늘리고, 무게는 올려 볼지 물어볼게요', ok:'지금 속도대로 해요', hard:'다음번엔 올리지 않고 그대로 제안할게요'}[en.feel]);
  });
  const rsv = $('#rSave'); if (rsv) rsv.onclick = () => saveDayAsRoutine(k);
  $$('[data-info]').forEach(b => b.onclick = () => openExDetail(b.dataset.info, {inLog:true}));
  $$('[data-mv]').forEach(b => b.onclick = () => {
    const [ei, dir] = b.dataset.mv.split(':').map(Number), es = store.day(k).entries, j = ei + dir;
    if (j < 0 || j >= es.length) return;
    [es[ei], es[j]] = [es[j], es[ei]]; store.save(); renderLog();
  });
  $$('[data-e]').forEach(inp => {
    inp.addEventListener('focus', () => { inp.dataset.was = inp.value; });
    inp.addEventListener('change', () => {
      const en = store.day(k).entries[+inp.dataset.e], ex = en && exById(en.ex), f = inp.dataset.f;
      if (!ex || !isToday || store.state.settings.restAuto === false || ex.type === 'c') return;
      if (f !== (ex.type === 't' ? 't' : 'r') || (inp.dataset.was || '') !== '' || !(+inp.value > 0)) return;
      inp.dataset.was = inp.value;
      const st = en.sets[+inp.dataset.s]; st.done = true; store.save();
      const ok = $(`[data-ok="${inp.dataset.e}:${inp.dataset.s}"]`); if (ok) ok.setAttribute('aria-pressed', 'true');
      startRest(ex, st);
    });
  });
  const startRest = (ex, st) => {
    const res = rest.trigger({sec:restOf(ex, st, k).sec, name:esc(ex.name), exId:ex.id});
    if (res === 'backfill-start') toast('세트를 빠르게 적고 있어서 쉬는 시간 타이머는 꺼둘게요');
  };
  { const pd = $('#prepDone'), ps = $('#prepSkip');
    if (pd) pd.onclick = () => { store.day(k).prep = 1; store.save(); renderLog(); toast('준비운동 완료! 이제 첫 세트를 시작해요'); };
    if (ps) ps.onclick = () => { store.day(k).prep = 'skip'; store.save(); renderLog(); }; }
  $$('[data-ok]').forEach(b => b.onclick = () => {
    rest.unlockAudio();
    const [ei, si] = b.dataset.ok.split(':').map(Number), en = store.day(k).entries[ei], ex = en && exById(en.ex), st = en && en.sets[si];
    if (!st) return;
    st.done = !st.done; if (!st.done) delete st.done; store.save();
    b.setAttribute('aria-pressed', String(!!st.done));
    if (st.done) startRest(ex, st);
  });
  $$('[data-e]').forEach(inp => inp.addEventListener('input', () => {
    rest.unlockAudio();
    const en = store.day(k).entries[+inp.dataset.e]; if (!en) return;
    const s = en.sets[+inp.dataset.s], v = inp.value.replace(',', '.').trim();
    if (v === '' || isNaN(+v)) delete s[inp.dataset.f]; else s[inp.dataset.f] = +v;
    delete store.state.workouts[k].sample;
    store.save(); drawDiff(k);
  }));
  $$('[data-addset]').forEach(b => b.onclick = () => {
    const en = store.day(k).entries[+b.dataset.addset], ex = exById(en.ex);
    const c = {...(ex ? nextSetOf(ex, en, k) : {})}; delete c.wu; delete c.done; en.sets.push(c); delete store.state.workouts[k].sample; store.save(); renderLog();
    const rows = $$(`[data-e="${b.dataset.addset}"]`); if (rows.length) rows[rows.length - 1].focus();
  });
  $$('[data-del]').forEach(b => b.onclick = () => {
    const [ei, si] = b.dataset.del.split(':').map(Number);
    const en = store.day(k).entries[ei]; en.sets.splice(si, 1);
    store.save(); renderLog();
  });
  $$('[data-rm]').forEach(b => b.onclick = () => {
    const ei = +b.dataset.rm, ex = exById(store.day(k).entries[ei].ex);
    confirmBox('종목 삭제', `${esc(ex ? ex.name : '이 종목')} 기록을 이 날에서 지울까요?`, '지우기', () => {
      store.day(k).entries.splice(ei, 1); store.cleanDay(k); store.save(); renderLog();
    });
  });
}

/* ---------- 종목 고르기 ---------- */
const pick = {q:'', cat:'all', own:true};
function filterEx(q, cat, own){
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return allEx().filter(e => (cat === 'all' || catOf(e) === cat) && (!own || owned(e)) &&
    words.every(w => (e.name + ' ' + (VAR[e.id] ? VAR[e.id].name : '') + ' ' + e.primary.map(groupName).join(' ') + ' ' + regionName(e.cat)).toLowerCase().includes(w)));
}
function exItem(e, attr, v, n){
  if (v) return `<button class="exitem" ${attr}="${e.id}"><span class="t"><b>${esc(v.name)}</b><span>${esc(VAR[e.id].label)}${n > 1 ? ` 외 변형 ${n - 1}개` : ''} · ${esc(muscleText(e.primary, 2))}</span></span></button>`;
  return `<button class="exitem" ${attr}="${e.id}"><span class="t"><b>${esc(e.name)}</b><span>${e.type === 'c' ? '유산소' : esc(muscleText(e.primary, 2))} · ${esc(equipText(e))}</span></span>${store.isSkipped(e.id) ? '<span class="tag">추천 뺌</span>' : ''}${e.custom ? '<span class="tag">직접 추가</span>' : ''}</button>`;
}
function openPicker(opt = {}){
  const onPick = opt.onPick || (id => { addEntry(id); closeModal(); renderLog(); toast(`${exById(id).name} 추가`); });
  openModal(`<div class="mtop"><h2>종목 추가</h2>${opt.onBack ? '<button class="btn sm ghost" id="pBack">돌아가기</button>' : '<button class="btn sm ghost" data-close>닫기</button>'}</div>
    <input type="search" id="pQ" placeholder="종목이나 근육 이름으로 찾기" value="${esc(pick.q)}" autofocus>
    <div class="chips" id="pCats">${[{id:'all', name:'전체'}, ...CATS].map(c => `<button class="chip" data-c="${c.id}" aria-pressed="${pick.cat === c.id}">${c.name}</button>`).join('')}</div>
    <label class="check"><input type="checkbox" id="pOwn" ${pick.own ? 'checked' : ''}> 내 장비로 할 수 있는 종목만</label>
    <div id="pList" class="exlist"></div>`, p => {
    const list = () => {
      const recent = !pick.q && pick.cat === 'all' ? collapse(store.recentExercises(12).map(exById).filter(Boolean)).slice(0, 8) : [];
      const res = collapse(filterEx(pick.q, pick.cat, pick.own), pick.q);
      $('#pList', p).innerHTML = (recent.length ? `<div class="label">최근 한 종목</div>${recent.map(x => exItem(x.e, 'data-pick', x.v, 1)).join('')}<div class="label" style="margin-top:8px">전체 ${res.length}개 · 변형은 기록할 때 골라요</div>` : `<div class="label">${res.length}개 · 변형은 기록할 때 골라요</div>`) +
        res.map(x => exItem(x.e, 'data-pick', x.v, x.n)).join('') +
        `<button class="btn" id="pNew">+ 목록에 없는 종목 직접 추가</button>`;
      $$('[data-pick]', p).forEach(b => b.onclick = () => onPick(b.dataset.pick));
      $('#pNew', p).onclick = () => openCustomForm(pick.q, id => onPick(id));
    };
    $('#pQ', p).addEventListener('input', e => { pick.q = e.target.value; list(); });
    $$('#pCats .chip', p).forEach(c => c.onclick = () => { pick.cat = c.dataset.c; $$('#pCats .chip', p).forEach(x => x.setAttribute('aria-pressed', x === c)); list(); });
    $('#pOwn', p).onchange = e => { pick.own = e.target.checked; list(); };
    if (opt.onBack) $('#pBack', p).onclick = opt.onBack;
    list();
  });
}

/* ================= 제안 · 추천 ================= */
// 목표별 횟수 범위 (이중 진행법: 범위 위쪽을 모든 세트에서 채우면 무게를 올리고, 아니면 횟수를 늘림)
const REPS = {starter:[8, 12], hypertrophy:[8, 12], strength:[4, 6], balance:[8, 12], diet:[12, 15]};
// 관절 아끼기(가볍게 많이): 가벼운 무게로 15~20회. 충분히 힘들게 하면 근육 효과는 무거운 무게와 비슷해요 (ACSM 2026)
const lightOn = () => !!store.state.settings.light && store.state.settings.goal !== 'strength';
const repRange = () => lightOn() ? [15, 20] : REPS[store.state.settings.goal] || REPS.hypertrophy;
const stepOf = ex => ex.equip.includes('db') || ex.equip.includes('kb') ? 2 : ex.equip.includes('bb') ? 2.5 : 5;
const MAXW = {db:30};
// 세트 한 줄 글자
function sugText(ex, s, n){
  if (ex.type === 'wr') return `${s.w}kg × ${s.r}회 · ${n}세트`;
  if (ex.type === 'r') return `${s.w ? `+${s.w}kg × ` : ''}${s.r}회 · ${n}세트`;
  return `${s.t}초 · ${n}세트`;
}
// 통증: key까지(포함) 이 종목을 한 기록 중 최근부터 연속으로 통증 표시한 횟수
const PAIN = ['어깨', '팔꿈치', '손목', '허리', '무릎', '발목', '목', '기타'];
// 통증 부위 글자: 좌우를 고른 곳은 ‘오른쪽 어깨’처럼 (entry.painSide = {어깨:'R'})
function painText(en, sep = ', '){
  const S = en.painSide || {};
  return (en.pain || []).map(j => SIDE[S[j]] ? `${SIDE[S[j]]} ${j}` : j).join(sep);
}
function painRun(exId, key){
  let n = 0, where = '';
  for (const k of Object.keys(store.state.workouts).filter(x => x <= key).sort().reverse()){
    const e = store.state.workouts[k].entries.find(x => x.ex === exId && x.sets.length);
    if (!e) continue;
    if (e.pain && e.pain.length){ n++; if (!where) where = painText(e, '·'); } else break;
  }
  return {n, where};
}
function openPain(k, ei){
  const en = store.day(k).entries[ei], ex = exById(en.ex), sel = new Set(en.pain || []), side = {...(en.painSide || {})};
  const sided = j => !NOSIDE.has(j) && j !== '기타';
  const draw = () => openModal(`<div class="mtop"><h2>통증 표시</h2><button class="btn sm ghost" data-close>닫기</button></div>
    <p class="sub" style="line-height:1.6"><b>${esc(ex.name)}</b>을(를) 하면서 아프거나 찌릿했던 곳을 골라 주세요. 표시하면 다음번엔 무게를 올리지 않고, 2번 이어지면 무게를 낮추자고 제안해요.<br>근육이 뻐근한 건 괜찮지만, 관절이나 힘줄이 아프면 꼭 표시해 주세요.</p>
    <div class="chips wrap">${PAIN.map(x => `<button class="chip" data-p="${x}" aria-pressed="${sel.has(x)}">${x}</button>`).join('')}</div>
    ${[...sel].filter(sided).length ? `<div class="stack" style="gap:6px"><span class="label">어느 쪽 (선택)</span>${PAIN.filter(j => sel.has(j) && sided(j)).map(j => `<div class="row"><span style="min-width:48px">${j}</span><div class="seg">${['L', 'R', 'B'].map(v => `<button data-ps="${j}:${v}" aria-pressed="${side[j] === v}">${SIDE[v]}</button>`).join('')}</div></div>`).join('')}</div>` : ''}
    <div class="row"><button class="btn primary" id="pnOk">저장</button>${(en.pain || []).length ? '<button class="btn" id="pnClr">통증 없음</button>' : ''}</div>`, p => {
    $$('[data-p]', p).forEach(c => c.onclick = () => { const v = c.dataset.p; if (sel.has(v)) sel.delete(v); else sel.add(v); draw(); });
    $$('[data-ps]', p).forEach(c => c.onclick = () => { const [j, v] = c.dataset.ps.split(':'); side[j] = side[j] === v ? '' : v; draw(); });
    const save = () => {
      if (sel.size){
        en.pain = PAIN.filter(x => sel.has(x));
        const ps = {}; en.pain.forEach(j => { if (sided(j) && SIDE[side[j]]) ps[j] = side[j]; });
        if (Object.keys(ps).length) en.painSide = ps; else delete en.painSide;
      } else { delete en.pain; delete en.painSide; }
      delete store.state.workouts[k].sample; store.save(); closeModal(); renderLog(); toast(sel.size ? `통증을 표시했어요 (${painText(en)})` : '통증 표시를 지웠어요');
    };
    $('#pnOk', p).onclick = save;
    const c = $('#pnClr', p); if (c) c.onclick = () => { sel.clear(); save(); };
  });
  draw();
}

/* ---------- 부상: 운동과 따로 남기는 다친 곳 (일상에서 다친 것도) ---------- */
// 진행 중이면 그 부위를 쓰는 종목에 경고, 무게·횟수 올리기 제안을 멈추고, 추천 운동에서 빼요
const INJ_PARTS = ['어깨', '팔꿈치', '손목', '허리', '고관절', '무릎', '발목', '목', '기타'];
const NOSIDE = new Set(['허리', '목']);
const SIDE = {L:'왼쪽', R:'오른쪽', B:'양쪽'};
const CAUSE = {ex:'운동 중', daily:'일상'};
const NECK = ['neck_flexors', 'neck_extensors'];
const sideOk = (part, side) => NOSIDE.has(part) || !SIDE[side] ? '' : side;
const injName = x => x.part === '기타' ? `기타${x.note ? ` (${x.note.slice(0, 14)})` : ''}` : `${SIDE[x.side] ? SIDE[x.side] + ' ' : ''}${x.part}`;
const injId = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const isKey = v => /^\d{4}-\d\d-\d\d$/.test(v || '');
// k 날짜에 진행 중이던 부상 (회복일 당일부터는 빠짐)
function injAt(k){ return store.injuries().filter(x => isKey(x.start) && x.start <= k && (x.status !== 'healed' || (x.end && x.end > k))); }
// 종목이 쓰는 관절(+목). 주로 쓰면 1, 보조로 쓰면 0.5
function jointsUse(ex){
  const J = prep.jointsOf(ex, GROUPS);
  if (ex.primary.some(g => NECK.includes(g))) J['목'] = 1;
  else if (ex.secondary.some(g => NECK.includes(g)) || ex.primary.includes('upper_traps')) J['목'] = Math.max(J['목'] || 0, .5);
  return J;
}
// 이 종목이 쓰는 부위에 k 날짜 기준 진행 중인 부상 (기타는 빼요)
function injFor(ex, k){
  if (!ex) return [];
  const L = injAt(k).filter(x => x.part !== '기타'); if (!L.length) return [];
  const J = jointsUse(ex);
  return L.filter(x => (J[x.part] || 0) >= .5);
}
function injWarn(ex, k){
  const L = injFor(ex, k); if (!L.length) return '';
  return `<div class="injw">⚠ ${esc(L.map(injName).join(', '))} 부상 중이에요. ${ex.type === 'c' ? '아프면 쉬어도 돼요' : '이 종목은 무게·횟수를 올리지 않아요. 아프면 쉬어도 돼요'}</div>`;
}
function injEffect(x){
  if (x.part === '기타') return '기타 부위는 종목 경고 없이 기록만 남아요';
  const n = allEx().filter(e => e.type !== 'c' && (jointsUse(e)[x.part] || 0) >= .5).length;
  return `이 부위를 쓰는 종목 ${n}개는 무게를 올리지 않고, 추천 운동에서 빠져요`;
}
function injuryCard(){
  const k = dayKey(today()), all = store.injuries();
  const on = all.filter(x => x.status !== 'healed'), past = all.filter(x => x.status === 'healed').sort((a, b) => (b.end || '') < (a.end || '') ? -1 : 1);
  if (!all.length) return `<section class="card injc row between"><span class="sub" style="flex:1;min-width:160px">다친 곳이 있으면 남겨 두세요. 그 부위를 쓰는 종목은 무게를 올리지 않아요.</span><button class="btn sm" id="injAdd">+ 부상 추가</button></section>`;
  const meta = x => [isKey(x.start) ? `${fmtMD(parseKey(x.start))}부터` : '', CAUSE[x.cause] || '', isKey(x.start) && x.start <= k ? `${Math.round((parseKey(k) - parseKey(x.start)) / 864e5) + 1}일째` : ''].filter(Boolean).join(' · ');
  return `<section class="card stack injc"><div class="row between"><h2>부상</h2><button class="btn sm" id="injAdd">+ 부상 추가</button></div>
    ${on.length ? on.map(x => `<div class="injrow"><div><b>⚠ ${esc(injName(x))}</b> <span class="sub">${esc(meta(x))}</span>${x.note && x.part !== '기타' ? `<div class="sub">${esc(x.note)}</div>` : ''}<div class="sub">${esc(injEffect(x))}</div></div>
      <div class="row"><button class="btn sm" data-injheal="${x.id}">회복했어요</button><button class="btn sm ghost" data-injedit="${x.id}">고치기</button></div></div>`).join('') : '<p class="sub">지금 진행 중인 부상은 없어요.</p>'}
    ${past.length ? `<details class="injpast"><summary>지난 부상 ${past.length}건</summary>${past.map(x => `<div class="row between"><span>${esc(injName(x))} <span class="sub">${isKey(x.start) ? esc(fmtMD(parseKey(x.start))) : ''}–${isKey(x.end) ? esc(fmtMD(parseKey(x.end))) : ''} · ${esc(CAUSE[x.cause] || '')}</span></span><button class="btn sm ghost" data-injedit="${x.id}">고치기</button></div>`).join('')}</details>` : ''}
  </section>`;
}
function bindInjury(root){
  const a = $('#injAdd', root); if (a) a.onclick = () => openInjury();
  $$('[data-injedit]', root).forEach(b => b.onclick = () => openInjury(b.dataset.injedit));
  $$('[data-injheal]', root).forEach(b => b.onclick = () => {
    const x = store.injuries().find(y => y.id === b.dataset.injheal); if (!x) return;
    const k = dayKey(today());
    store.putInjury({...x, status:'healed', end:isKey(x.start) && x.start > k ? x.start : k}); render(); toast(`${injName(x)} 부상을 회복으로 바꿨어요`);
  });
}
// 부상 추가·고치기. preset: 음성 기록에서 미리 채운 값, onSaved: 저장한 뒤 할 일
function openInjury(id, preset = {}, onSaved){
  const old = id ? store.injuries().find(x => x.id === id) : null, k0 = dayKey(today());
  const D = {part:'어깨', side:'', start:k0, cause:'daily', note:'', status:'on', end:'', ...(old || preset)};
  const draw = () => openModal(`<div class="mtop"><h2>${old ? '부상 고치기' : '부상 추가'}</h2><button class="btn sm ghost" data-close>닫기</button></div>
    <div class="field"><span class="label">부위</span><div class="chips wrap">${INJ_PARTS.map(x => `<button class="chip" data-ip="${x}" aria-pressed="${D.part === x}">${x}</button>`).join('')}</div></div>
    ${NOSIDE.has(D.part) ? '' : `<div class="field"><span class="label">어느 쪽</span><div class="seg">${['L', 'R', 'B'].map(v => `<button data-is="${v}" aria-pressed="${D.side === v}">${SIDE[v]}</button>`).join('')}</div></div>`}
    <div class="field"><label for="iStart">시작일</label><input type="date" id="iStart" value="${esc(D.start)}" max="${k0}"></div>
    <div class="field"><span class="label">원인</span><div class="seg">${Object.entries(CAUSE).map(([v, t]) => `<button data-ic="${v}" aria-pressed="${D.cause === v}">${t}</button>`).join('')}</div></div>
    <div class="field"><label for="iNote">메모 ${D.part === '기타' ? '(어디인지 적어 주세요)' : '(선택)'}</label><input id="iNote" maxlength="60" value="${esc(D.note)}" placeholder="${D.part === '기타' ? '예: 오른쪽 엄지' : '예: 팔을 머리 위로 올릴 때 아파요'}"></div>
    ${old ? `<div class="field"><span class="label">상태</span><div class="seg">${[['on', '진행 중'], ['healed', '회복']].map(([v, t]) => `<button data-ist="${v}" aria-pressed="${(D.status === 'healed' ? 'healed' : 'on') === v}">${t}</button>`).join('')}</div></div>
      ${D.status === 'healed' ? `<div class="field"><label for="iEnd">회복일</label><input type="date" id="iEnd" value="${esc(D.end || k0)}" max="${k0}"></div>` : ''}` : ''}
    <p class="sub" style="line-height:1.6">${D.part === '기타' ? '기타 부위는 종목 경고 없이 기록만 남아요.' : '진행 중이면 이 부위를 쓰는 종목에 경고가 뜨고, 무게·횟수를 올리자고 하지 않아요. 추천 운동에서도 빠져요.'}</p>
    <div class="row"><button class="btn primary" id="iOk">저장</button>${old ? '<button class="btn danger" id="iDel">지우기</button>' : ''}</div>`, p => {
    const keep = () => { const st = $('#iStart', p).value; if (st) D.start = st; D.note = $('#iNote', p).value.trim(); const e = $('#iEnd', p); if (e) D.end = e.value; };
    $$('[data-ip]', p).forEach(b => b.onclick = () => { keep(); D.part = b.dataset.ip; if (NOSIDE.has(D.part)) D.side = ''; draw(); });
    $$('[data-is]', p).forEach(b => b.onclick = () => { keep(); D.side = D.side === b.dataset.is ? '' : b.dataset.is; draw(); });
    $$('[data-ic]', p).forEach(b => b.onclick = () => { keep(); D.cause = b.dataset.ic; draw(); });
    $$('[data-ist]', p).forEach(b => b.onclick = () => { keep(); D.status = b.dataset.ist; if (D.status === 'healed' && !D.end) D.end = k0; draw(); });
    $('#iOk', p).onclick = () => {
      keep();
      if (!isKey(D.start)){ toast('시작일을 골라 주세요'); return; }
      if (D.part === '기타' && !D.note){ toast('기타 부위는 메모에 어디인지 적어 주세요'); return; }
      const x = {id:old ? old.id : injId(), part:INJ_PARTS.includes(D.part) ? D.part : '기타', side:sideOk(D.part, D.side), start:D.start, cause:D.cause === 'ex' ? 'ex' : 'daily', note:D.note, status:D.status === 'healed' ? 'healed' : 'on'};
      if (x.status === 'healed'){
        x.end = isKey(D.end) ? D.end : k0;
        if (x.end < x.start){ toast('회복일이 시작일보다 앞이에요'); return; }
      }
      store.putInjury(x); closeModal();
      if (onSaved) onSaved(x);
      render(); toast(old ? '부상 기록을 고쳤어요' : `${injName(x)} 부상을 남겼어요`);
    };
    const del = $('#iDel', p); if (del) del.onclick = () => confirmBox('부상 기록 지우기', `${esc(injName(old))} 기록을 지워요. 회복한 거라면 지우지 말고 ‘회복’으로 바꿔 두면 기록이 남아요.`, '지우기', () => { store.removeInjury(old.id); render(); toast('부상 기록을 지웠어요'); });
  });
  draw();
}
// 워밍업: 오늘 이 근육을 처음 쓰는 무게 종목이고 본 무게가 8kg 이상이면 가볍게 1~2세트
function warmupFor(ex, sg, en, before = []){
  if (ex.type !== 'wr' || !en || atOffice() || en.sets.some(s => s.wu)) return null;
  const w = sg ? Math.max(...sg.sets.map(s => +s.w || 0)) : Math.max(0, ...en.sets.map(s => +s.w || 0));
  if (w < 8) return null;
  if (before.some(b => { const e2 = exById(b.ex); return e2 && e2.type !== 'c' && e2.primary.some(g => ex.primary.includes(g)); })) return null;
  const st = stepOf(ex), rd = x => Math.max(st, Math.round(Math.floor(x / st + 1e-9) * st * 10) / 10);
  const sets = [{w:rd(w * .5), r:10, wu:true}];
  if (w >= 16 && rd(w * .75) > sets[0].w && rd(w * .75) < w) sets.push({w:rd(w * .75), r:5, wu:true});
  return {sets, text:sets.map(s => `${s.w}kg × ${s.r}회`).join(' → ')};
}
// 쉬어가는 주
function deloadOn(k){ return (store.state.settings.deload || []).includes(dayKey(weekStart(parseKey(k)))); }
function deloadCheck(){
  const cur = weekStart(today()), tot = [];
  for (let i = 1; i <= 12; i++){ const st = addDays(cur, -7 * i); tot.push({k:dayKey(st), n:A.compute(store.state, exById, st, addDays(st, 6)).total}); }
  const act = tot.filter(x => x.n >= 10).map(x => x.n).sort((a, b) => a - b), med = act.length ? act[Math.floor(act.length / 2)] : 0;
  let run = 0;
  for (const x of tot){ if (x.n >= 10 && x.n >= med * .5 && !deloadOn(x.k)) run++; else break; }
  return {run, on:deloadOn(dayKey(cur)), skip:store.state.settings.deloadSkip === dayKey(cur)};
}
function deloadCard(){
  const D = deloadCheck();
  if (D.on) return `<section class="card stack deload"><div class="row between"><h2>이번 주는 쉬어가는 주</h2><button class="btn sm ghost" id="dlOff">취소</button></div>
    <p class="sub" style="line-height:1.6">“오늘 제안”이 무게·횟수는 그대로, 세트만 절반으로 바뀌었어요. 추천 운동도 가볍게 골라요. 다음 주부터 원래대로 돌아가요.</p></section>`;
  if (D.run < 6 || D.skip) return '';
  return `<section class="card stack deload"><h2>${D.run}주 연속 꾸준히 했어요</h2>
    <p class="sub" style="line-height:1.6">이번 주는 <b>쉬어가는 주</b>로 해 볼까요? 무게와 횟수는 그대로, 세트만 절반으로 줄여요. 힘줄과 관절이 회복할 시간을 주면 다음 주에 더 잘 들어요.</p>
    <div class="row"><button class="btn primary" id="dlOn">이번 주 쉬어가기</button><button class="btn" id="dlSkip">이번 주는 그냥 할게요</button></div></section>`;
}
// 운동 단계: [종목, 다음 단계로 넘어가는 횟수(버티기는 초)]
// 맨몸이면 모든 세트를 그만큼 하면, 덤벨을 들면 가장 무거운 덤벨로 목표 횟수를 채우면 다음 단계
const LADDERS = [
  [['wall_pushup', 25], ['knee_pushup', 20], ['incline_pushup', 20], ['pushup', 20], ['decline_pushup', 20], ['archer_pushup', 12]],
  [['pike_pushup', 15], ['handstand_pushup', 10]],
  [['inverted_row', 15], ['negative_pullup', 8], ['band_pullup', 12], ['pullup', 12]],
  [['bench_dips', 20], ['dips_tri', 12]],
  [['hip_bridge', 25], ['bridge_march', 20], ['elevated_bridge', 20], ['single_leg_bridge', 15]],
  [['chair_squat', 20], ['bw_squat', 25], ['split_squat', 15], ['bulgarian_split', 12]],
  [['knee_side_plank', 45], ['side_plank', 60]],
  [['standing_calf', 25], ['single_calf', 15]],
  [['db_rdl', 12], ['single_leg_rdl', 12]],
  [['reverse_lunge', 12], ['deficit_reverse_lunge', 12]],
  [['plank', 60], ['hollow_hold', 40], ['l_sit', 20]],
  [['slider_leg_curl', 15], ['nordic_curl', 8]],
  [['reverse_crunch', 20], ['leg_raise', 20], ['hanging_knee_raise', 15], ['hanging_leg_raise', 12], ['toes_to_bar', 10]],
];
// 추천에서 조심할 종목: 힘줄·관절 부담이 큰 어려운 동작은 해 본 적이 있을 때만 추천해요 (직접 고르는 건 돼요).
// 운동 단계(LADDERS)는 해 본 가장 높은 단계까지만 추천하고, 다음 단계는 "다음 단계로 바꾸기" 제안으로만 올라가요.
const HARD = new Set(['archer_pushup', 'clap_pushup', 'handstand_pushup', 'l_sit', 'toes_to_bar', 'jump_squat', 'pistol_squat', 'sissy_squat', 'nordic_curl', 'box_jump', 'db_snatch', 'power_clean', 'copenhagen_plank', 'cossack_squat']);
function safeToRec(e, done){
  if (done.has(e.id)) return true;
  if (HARD.has(e.id)) return false;
  for (const L of LADDERS){
    const i = L.findIndex(([x]) => x === e.id);
    if (i > 0) return i <= Math.max(0, ...L.map(([x], j) => done.has(x) ? j : 0));
  }
  return true;
}
function ladderOf(id){
  for (const L of LADDERS){
    const steps = L.filter(([x]) => x === id || (exById(x) && owned(exById(x))));
    const pos = steps.findIndex(([x]) => x === id);
    if (pos >= 0) return {pos, len:steps.length, up:steps[pos][1], next:steps[pos + 1], prev:steps[pos - 1], steps};
  }
  return null;
}

/* ---------- 정체 알림 ---------- */
// 근육 보기: 최근 4주에 이 근육을 주로 쓴 종목 중 몇 개가 정체인지
function plateauLine(g){
  const k = dayKey(today()), from = dayKey(addDays(today(), -27)), fams = new Set();
  Object.keys(store.state.workouts).filter(d => d >= from && d <= k).forEach(d => store.state.workouts[d].entries.forEach(en => {
    const ex = exById(en.ex); if (ex && ex.type !== 'c' && ex.primary.includes(g)) fams.add(famOf(ex.id).key);
  }));
  if (!fams.size) return '';
  const pl = plateaus().filter(p => fams.has(p.key));
  return `<div class="grp">최근 4주 발전</div><div class="sub" style="margin-top:4px;line-height:1.6">이 근육 운동 ${fams.size}개 중 ${pl.length ? `<span class="platx">${pl.length}개 정체</span> (${pl.map(p => `${esc(plateauName(p))} ${p.weeks}주째`).join(', ')})` : '정체 없음, 잘 늘고 있어요'}</div>`;
}
// 최고 기록(무게 → 횟수/시간 순으로 비교)이 4주 넘게 안 오른 종목.
// 맨몸 단계 종목(LADDERS)은 한 묶음: 다음 단계로 넘어가면 발전으로 봄.
// 빼는 경우: 최근 2주 안 한 종목, 최고 기록 뒤로 4번 미만 한 종목, 최근 4주에 통증 표시, 쉬어가는 주 기록
const PLATEAU_WEEKS = 4;
function famOf(id){
  const L = LADDERS.find(L => L.some(([x]) => x === id));
  return L ? {key:'L:' + L[0][0], L} : {key:id, L:null};
}
const cmpSc = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
function plateaus(k = dayKey(today())){
  // 기록 화면은 종목마다 부르므로 같은 순간의 같은 날짜는 한 번만 계산
  const m = plateaus.memo, t = performance.now();
  if (m && m.k === k && t - m.t < 50) return m.v;
  const fams = new Map();
  Object.keys(store.state.workouts).filter(d => d <= k).sort().forEach(d => store.state.workouts[d].entries.forEach(en => {
    const ex = exById(en.ex); if (!ex || ex.type === 'c') return;
    const b = bestSet(ex, en.sets); if (!b) return;
    const f = famOf(ex.id), sc = [f.L ? f.L.findIndex(([x]) => x === ex.id) : 0, b.w, ex.type === 't' ? b.t : b.r];
    if (!fams.has(f.key)) fams.set(f.key, {f, list:[]});
    const list = fams.get(f.key).list, last = list[list.length - 1], pain = !!(en.pain && en.pain.length);
    if (last && last.k === d){ last.pain = last.pain || pain; if (cmpSc(sc, last.sc) > 0) Object.assign(last, {ex, b, sc}); }
    else list.push({k:d, ex, b, sc, pain});
  }));
  const now = parseKey(k), ago = x => Math.round((now - parseKey(x)) / 864e5), out = [];
  fams.forEach(({f, list}) => {
    const use = list.filter(x => !deloadOn(x.k));
    if (!use.length || ago(use[use.length - 1].k) > 14) return;
    if (list.some(x => x.pain && ago(x.k) <= 28)) return;
    let best = use[0];
    use.forEach(x => { if (cmpSc(x.sc, best.sc) > 0) best = x; });
    const after = use.filter(x => x.k > best.k), days = ago(best.k);
    if (days < PLATEAU_WEEKS * 7 || after.length < 4) return;
    out.push({key:f.key, L:f.L, ex:use[use.length - 1].ex, best, weeks:Math.floor(days / 7), n:after.length});
  });
  out.sort((a, b) => b.weeks - a.weeks);
  plateaus.memo = {k, t, v:out};
  return out;
}
function plateauName(p){
  if (!p.L) return p.ex.name;
  const steps = p.L.filter(([x]) => exById(x)), pos = steps.findIndex(([x]) => x === p.best.ex.id);
  return `${p.best.ex.name} · 맨몸 단계 ${pos + 1}/${steps.length}`;
}
function plateauBest(p){
  const {ex, b} = p.best;
  if (ex.type === 't') return `최고 ${b.t}초`;
  if (ex.type === 'wr') return `최고 ${b.w}kg × ${b.r}회`;
  return `최고 ${b.w ? `+${b.w}kg × ` : ''}${b.r}회`;
}
function plateauTip(p){
  const g = p.ex.primary[0], wn = weekNeed(dayKey(today())), mx = A.groupRange(store.state.settings, g, 1)[1];
  if ((wn.sets[g] || 0) > mx) return `${groupName(g)} 세트가 권장보다 많아요. 세트를 조금 줄이면 회복이 잘 돼서 오히려 늘 수 있어요`;
  if (p.weeks >= 6) return p.L ? '쉬운 단계로 횟수를 넉넉히 채운 뒤 다시 올라오거나, 쉬어가는 주를 가져 보세요' : '비슷한 다른 종목으로 바꿔 보거나, 쉬어가는 주를 가져 보세요';
  return '“오늘 제안”대로 1회씩 더 해 보세요';
}
function plateauAlts(p){
  if (p.weeks < 6 || p.L) return [];
  const g = p.ex.primary[0];
  return allEx().filter(e => e.type !== 'c' && e.id !== p.ex.id && avail(e) && !store.isSkipped(e.id) && e.primary[0] === g && !famOf(e.id).L).slice(0, 2);
}
function plateauCard(){
  const ps = plateaus(); if (!ps.length) return '';
  return `<section class="card stack"><div class="row between"><h2>발전이 멈춘 종목</h2><span class="sub">${PLATEAU_WEEKS}주 넘게 최고 기록 그대로</span></div>
    <div class="lack">${ps.slice(0, 3).map(p => { const alts = plateauAlts(p); return `<div class="item">
      <span><b style="font-weight:500">${esc(plateauName(p))}</b> <span class="sub">${esc(plateauBest(p))}</span></span><span class="num">${p.weeks}주째</span>
      <div class="recs"><span class="sub" style="line-height:1.5">${esc(plateauTip(p))}</span>${alts.map(e => recBtn(e)).join('')}</div></div>`; }).join('')}</div>
    ${ps.length > 3 ? `<p class="sub">외 ${ps.length - 3}개</p>` : ''}</section>`;
}

// 이 종목의 기록들 (최근부터), 각 기록은 그날 유효 세트 목록
function sessionsUpTo(ex, key){
  return Object.keys(store.state.workouts).filter(k => k <= key).sort().reverse()
    .map(k => Object.assign(store.state.workouts[k].entries.filter(e => e.ex === ex.id).flatMap(e => e.sets).filter(x => A.validSet(ex, x)), {k}))
    .filter(x => x.length);
}
function suggestNext(ex, last, nOver){
  if (!last || ex.type === 'c') return null;
  const ss = last.sets.filter(x => A.validSet(ex, x));
  if (!ss.length) return null;
  const n = nOver || ss.length, [lo, hi] = repRange();
  // 1) 통증 표시가 있으면 올리지 않음, 2번 이어지면 낮춤
  const pr = painRun(ex.id, last.key);
  if (pr.n){
    const down = pr.n >= 2, where = pr.where;
    const head = `${down ? `${pr.n}번 연속` : '지난번'} ${where} 통증을 표시했어요.`;
    const tail = down ? ' 계속 아프면 이 종목은 쉬고 다른 종목으로 바꾸거나 진료를 받아 보세요' : ' 아프지 않으면 다음번부터 다시 올려요';
    let s1, act;
    if (ex.type === 'wr'){
      const w = Math.max(...ss.map(x => +x.w || 0)), r = Math.min(...ss.filter(x => (+x.w || 0) === w).map(x => +x.r || 0)), st = stepOf(ex);
      const nw = down ? Math.max(0, Math.round((w - st) * 10) / 10) : w;
      s1 = {w:nw, r}; act = down ? ` 무게를 ${st}kg 내려요.` : ' 무게와 횟수를 올리지 않아요.';
    } else if (ex.type === 'r'){
      const r0 = Math.min(...ss.map(x => +x.r || 0)), w = Math.max(...ss.map(x => +x.w || 0));
      s1 = {r:down ? Math.max(1, Math.round(r0 * .7)) : r0}; if (w) s1.w = w; act = down ? ' 횟수를 30% 줄여요.' : ' 횟수를 올리지 않아요.';
    } else {
      const t0 = Math.min(...ss.map(x => +x.t || 0)); s1 = {t:down ? Math.max(5, Math.round(t0 * .7)) : t0}; act = down ? ' 시간을 30% 줄여요.' : ' 시간을 늘리지 않아요.';
    }
    return {sets:Array.from({length:n}, () => ({...s1})), text:sugText(ex, s1, n), why:head + act + tail, pain:true};
  }
  // 2) 쉬어가는 주: 무게·횟수 그대로, 세트 절반
  if (deloadOn(dayKey(ui.logDate))){
    const m = Math.max(1, Math.ceil(ss.length / 2));
    let s1;
    if (ex.type === 'wr'){ const w = Math.max(...ss.map(x => +x.w || 0)); s1 = {w, r:Math.min(...ss.filter(x => (+x.w || 0) === w).map(x => +x.r || 0))}; }
    else if (ex.type === 'r'){ const w = Math.max(...ss.map(x => +x.w || 0)); s1 = {r:Math.min(...ss.map(x => +x.r || 0))}; if (w) s1.w = w; }
    else s1 = {t:Math.min(...ss.map(x => +x.t || 0))};
    return {sets:Array.from({length:m}, () => ({...s1})), text:sugText(ex, s1, m), why:`쉬어가는 주예요. 무게와 횟수는 지난번 그대로, 세트만 ${ss.length}세트 → ${m}세트로 줄여요`};
  }
  // 3) 오래 쉬었으면: 7일 넘으면 올리지 않고 그대로, 14일 넘으면 한 단계 낮춰서 다시 시작
  const gap = Math.round((parseKey(dayKey(ui.logDate)) - parseKey(last.key)) / 864e5);
  if (gap > 7){
    const down = gap > 14;
    let s1;
    if (ex.type === 'wr'){
      const w = Math.max(...ss.map(x => +x.w || 0)), st = stepOf(ex), r = Math.min(...ss.filter(x => (+x.w || 0) === w).map(x => +x.r || 0));
      // 가벼운 무게는 한 단계가 너무 커서(25% 넘게) 무게 대신 횟수를 20% 줄여요
      const lw = down && w > st && st / w <= .25;
      s1 = {w:lw ? Math.round((w - st) * 10) / 10 : w, r:down && !lw ? Math.max(1, Math.round(r * .8)) : r};
    } else if (ex.type === 'r'){ const w = Math.max(...ss.map(x => +x.w || 0)), r0 = Math.min(...ss.map(x => +x.r || 0)); s1 = {r:down ? Math.max(1, Math.round(r0 * .8)) : r0}; if (w) s1.w = w; }
    else { const t0 = Math.min(...ss.map(x => +x.t || 0)); s1 = {t:down ? Math.max(5, Math.round(t0 * .8)) : t0}; }
    return {sets:Array.from({length:n}, () => ({...s1})), text:sugText(ex, s1, n),
      why:down ? `마지막으로 한 지 ${gap}일 지났어요. 몸이 다시 익숙해지도록 한 단계 낮춰서 시작해요` : `${gap}일 만이에요. 이번엔 올리지 않고 지난번 그대로 해요`};
  }
  // 3.5) 진행 중인 부상 부위를 쓰는 종목: 올리지 않고 지난번 그대로
  const inj = injFor(ex, dayKey(ui.logDate));
  if (inj.length){
    let s1;
    if (ex.type === 'wr'){ const w = Math.max(...ss.map(x => +x.w || 0)); s1 = {w, r:Math.min(...ss.filter(x => (+x.w || 0) === w).map(x => +x.r || 0))}; }
    else if (ex.type === 'r'){ const w = Math.max(...ss.map(x => +x.w || 0)); s1 = {r:Math.min(...ss.map(x => +x.r || 0))}; if (w) s1.w = w; }
    else s1 = {t:Math.min(...ss.map(x => +x.t || 0))};
    return {sets:Array.from({length:n}, () => ({...s1})), text:sugText(ex, s1, n), inj:true,
      why:`${inj.map(injName).join('·')} 부상 중이에요. 무게와 횟수를 올리지 않고 지난번 그대로 해요. 아프면 이 종목은 쉬어도 돼요`};
  }
  // 4) 지난번 '힘들었어요': 올리지 않고 그대로 (편해질 때까지)
  if (last.feel === 'hard'){
    let s1;
    if (ex.type === 'wr'){ const w = Math.max(...ss.map(x => +x.w || 0)); s1 = {w, r:Math.min(...ss.filter(x => (+x.w || 0) === w).map(x => +x.r || 0))}; }
    else if (ex.type === 'r'){ const w = Math.max(...ss.map(x => +x.w || 0)); s1 = {r:Math.min(...ss.map(x => +x.r || 0))}; if (w) s1.w = w; }
    else s1 = {t:Math.min(...ss.map(x => +x.t || 0))};
    return {sets:Array.from({length:n}, () => ({...s1})), text:sugText(ex, s1, n), why:'지난번 ‘힘들었어요’를 골랐어요. 올리지 않고 그대로 해요. 편하게 되면 ‘적당’이나 ‘쉬웠어요’를 골라 주세요'};
  }
  if (ex.type === 'wr' && !Math.max(...ss.map(x => +x.w || 0))) return repSuggest(ex, ss, n, last.feel);
  if (ex.type === 'wr'){
    const topW = x => Math.max(...x.map(z => +z.w || 0));
    const minAt = (x, w) => Math.min(...x.filter(z => (+z.w || 0) === w).map(z => +z.r || 0));
    const w = topW(ss), minR = minAt(ss, w), step = stepOf(ex);
    const nw = Math.round((w + step) * 10) / 10, cap = ex.equip.includes('db') ? MAXW.db : Infinity;
    // 가벼운 무게는 한 단계가 크게 느껴져요(15% 넘게 늘어남) → 횟수를 3회 더 채운 뒤에 올림
    const big = !lightOn() && w > 0 && step / w > .15, target = big ? hi + 3 : hi;
    // 여유있게(기본): 같은 무게로 2번 연속 + 그 무게를 2주 이상 써야 올림
    // 보통: 2번 연속 (종목 처음 4번은 1번) / 빠르게: 1번
    const hist = sessionsUpTo(ex, last.key), mode = store.state.settings.prog || 'slow';
    const need = mode === 'fast' || (mode === 'safe' && hist.length <= 4) ? 1 : 2;
    let streak = 0, since = last.key;
    for (const x of hist){ if (topW(x) === w && minAt(x, w) >= target) streak++; else break; }
    for (const x of hist){ if (topW(x) === w) since = x.k; else break; }
    const days = Math.round((parseKey(dayKey(ui.logDate)) - parseKey(since)) / 864e5), minDays = mode === 'slow' ? 14 : 0;
    // 무게 찾기: 모든 세트를 목표보다 3회 넘게 했다면 지금 무게가 가볍다는 뜻 → 기다리지 않고 바로 올림
    const easyR = hi + 3, easyTip = ` 쉬우면 ‘쉬웠어요’를 골라 주세요. 다음번에 횟수를 먼저 늘려요`;
    // 무게 올리기는 직접 고르게: 기본은 지금 무게 그대로, ‘올려 보기’ 버튼으로 올린 값
    const offer = why => ({sets:Array.from({length:n}, () => ({w, r:minR})), text:`${w}kg × ${minR}회 · ${n}세트`, why:`${why} 올려 볼까요? 자신 없으면 그대로 해도 돼요`,
      alt:{sets:Array.from({length:n}, () => ({w:nw, r:lo})), text:`${nw}kg × ${lo}회`}});
    // 가볍게 많이로 바꾼 직후: 지난 무게로는 15회가 안 되니 무게를 낮춰서 시작
    if (lightOn() && w > 0 && minR < lo - 3){
      const lw = Math.max(step, Math.floor(w * (1 + minR / 30) / (1 + lo / 30) / step) * step);
      const lr = Math.round(lw * 10) / 10;
      return {sets:Array.from({length:n}, () => ({w:lr, r:lo})), text:`${lr}kg × ${lo}회 · ${n}세트`,
        why:`‘관절 아끼기’를 켜서 ${w}kg × ${minR}회 대신 가벼운 무게로 ${lo}–${hi}회를 해요. 마지막에 2–3회 더 할 수 있을 정도면 근육 효과는 비슷해요`};
    }
    // 지난번 '쉬웠어요': 무게보다 횟수 먼저. 목표 위쪽까지 채웠으면 무게를 올려 볼지 물어봄 (통증 표시가 없을 때만, 위에서 걸러짐)
    if (last.feel === 'easy' && w > 0 && minR < hi){
      const r = Math.min(Math.max(minR + 2, lo), hi), sg = {sets:Array.from({length:n}, () => ({w, r})), text:`${w}kg × ${r}회 · ${n}세트`,
        why:`지난번 ${w}kg × ${minR}회가 ‘쉬웠어요’라서 같은 무게로 횟수를 먼저 늘려요.${nw <= cap && minR >= lo ? ' 무게를 올려 보고 싶으면 ‘올려 보기’를 누르세요' : ''}`};
      if (nw <= cap && minR >= lo) sg.alt = {sets:Array.from({length:n}, () => ({w:nw, r:lo})), text:`${nw}kg × ${lo}회`};
      return sg;
    }
    if (last.feel === 'easy' && w > 0 && nw <= cap)
      return offer(`지난번 ${w}kg × ${minR}회가 ‘쉬웠어요’였어요. ${step}kg 올려도 되는 때예요.`);
    if (w > 0 && nw <= cap && minR >= easyR)
      return offer(`${w}kg로 모든 세트 ${minR}회를 했어요. 아직 가벼운 무게일 수 있어요.`);
    if (streak >= need && w > 0 && nw <= cap && days < minDays)
      return {sets:Array.from({length:n}, () => ({w, r:target})), text:`${w}kg × ${target}회 · ${n}세트`,
        why:`목표는 채웠지만 ${w}kg를 쓴 지 ${days}일째예요. 힘줄이 적응하도록 2주(${minDays - days}일 더)를 채운 뒤 올려 볼지 물어볼게요.${big ? '' : easyTip}`};
    if (streak >= need && w > 0 && nw <= cap)
      return offer(`${w}kg로 ${streak > 1 ? `${streak}번 연속 ` : ''}모든 세트 ${target}회를 채웠어요. ${step}kg 올리고 ${lo}회부터 다시 쌓을 때예요.`);
    const L = ladderOf(ex.id);
    if (nw > cap && minR >= target && L && L.next){
      const nx = exById(L.next[0]), w0 = Math.max(step, Math.round(Math.floor(w * .5 / step) * step * 10) / 10);
      const s1 = nx.type === 'wr' ? {w:w0, r:lo} : {r:Math.max(3, Math.round(L.next[1] * .4))};
      return {sets:Array.from({length:n}, () => ({...s1})), text:`${nx.name} ${sugText(nx, s1, n)}`, swap:nx.id,
        why:`가장 무거운 덤벨(${cap}kg)로 목표를 채웠어요. 더 무거운 덤벨이 없으니 다음 단계인 ${nx.name}(으)로 넘어가요. 무게는 낮춰서 시작해요`};
    }
    if (streak >= 1 && nw > cap)
      return {sets:Array.from({length:n}, () => ({w, r:minR + 1})), text:`${w}kg × ${minR + 1}회 · ${n}세트`, why:'덤벨 최대 무게예요. 횟수를 늘리거나 천천히 내려 보세요'};
    if (streak >= 1)
      return {sets:Array.from({length:n}, () => ({w, r:target})), text:`${w}kg × ${target}회 · ${n}세트`,
        why:`목표를 한 번 채웠어요. 힘줄이 적응하도록 같은 무게로 한 번 더 채우면 무게를 올려 볼지 물어볼게요.${big ? '' : easyTip}`};
    const r = Math.min(Math.max(minR + 1, lo), target);
    return {sets:Array.from({length:n}, () => ({w, r})), text:`${w}kg × ${r}회 · ${n}세트`,
      why:big ? `가벼운 무게라 모든 세트 ${target}회를 한 번 채우면 무게를 올려 볼지 물어볼게요` : `같은 무게로 모든 세트 ${target}회를 ${need > 1 ? '2번 연속 ' : ''}채우면 무게를 올려 볼지 물어볼게요.${easyTip}`};
  }
  if (ex.type === 'r') return repSuggest(ex, ss, n, last.feel);
  return timeSuggest(ex, ss, n, last.feel);
}
function repSuggest(ex, ss, n, feel){
  const [lo] = repRange();
  {
    const minR = Math.min(...ss.map(x => +x.r || 0)), w = ex.type === 'wr' ? 0 : Math.max(...ss.map(x => +x.w || 0));
    const L = ladderOf(ex.id);
    if (L && !w){
      if (minR >= L.up && L.next){
        const nx = exById(L.next[0]), r0 = Math.max(3, Math.round(L.next[1] * .4));
        const s0 = nx.type === 't' ? {t:Math.max(10, Math.round(L.next[1] * .4))} : {r:r0};
        return {sets:Array.from({length:n}, () => ({...s0})), text:`${nx.name} ${s0.t ? `${s0.t}초` : `${r0}회`} · ${n}세트`, swap:nx.id,
          why:`모든 세트 ${L.up}회 이상 했어요. 다음 단계(${L.pos + 2}/${L.len})인 ${nx.name}(으)로 바꿔 보세요. 그대로 하고 싶으면 직접 입력해도 돼요`};
      }
      if (minR >= L.up)
        return ex.type === 'wr' ? {sets:Array.from({length:n}, () => ({w:2, r:lo})), text:`2kg × ${lo}회 · ${n}세트`,
          why:`마지막 단계까지 왔어요. 집에서는 덤벨(2kg)을 들고 ${lo}회부터, 사무실에서는 내려갈 때 3초로 천천히 해 보세요`}
        : {sets:Array.from({length:n}, () => ({r:lo, w:2})), text:`+2kg × ${lo}회 · ${n}세트`,
          why:`마지막 단계까지 왔어요. 가방에 덤벨(2kg)을 넣고 ${lo}회부터 해 보세요`};
      const r = Math.min(minR + (feel === 'easy' ? 3 : minR >= 15 ? 2 : 1), L.up);
      const easier = minR <= 2 && L.prev ? ` 아직 어렵다면 쉬운 단계인 ${exById(L.prev[0]).name}을(를) 섞어 보세요.` : '';
      return {sets:Array.from({length:n}, () => ({r})), text:`${r}회 · ${n}세트`,
        why:`모든 세트 ${L.up}회를 채우면 ${L.next ? `다음 단계 ${exById(L.next[0]).name}(으)로 넘어가요` : '무게를 더해요'} (${L.pos + 1}/${L.len}단계).${easier}`};
    }
    const r = minR + (feel === 'easy' ? 3 : minR >= 15 ? 2 : 1);
    return {sets:Array.from({length:n}, () => w ? {r, w} : {r}), text:`${w ? `+${w}kg × ` : ''}${r}회 · ${n}세트`,
      why:feel === 'easy' ? '지난번이 ‘쉬웠어요’라서 3회씩 더 해요' : minR >= 20 ? '20회를 넘었어요. 맨 위에서 2초 멈추고 3초에 걸쳐 내려오면 같은 횟수도 훨씬 힘들어요. 집에서는 무게를 더해도 좋아요' : '모든 세트를 지난번보다 1회씩 더 해요'};
  }
}
function timeSuggest(ex, ss, n, feel){
  const minT = Math.min(...ss.map(x => +x.t || 0)), L = ladderOf(ex.id);
  if (L && L.next && minT >= L.up){
    const nx = exById(L.next[0]), t0 = Math.max(10, Math.round(L.next[1] * .4));
    return {sets:Array.from({length:n}, () => ({t:t0})), text:`${nx.name} ${t0}초 · ${n}세트`, swap:nx.id,
      why:`모든 세트 ${L.up}초 이상 버텼어요. 다음 단계(${L.pos + 2}/${L.len})인 ${nx.name}(으)로 바꿔 보세요`};
  }
  const t = minT + (feel === 'easy' ? 10 : 5);
  return {sets:Array.from({length:n}, () => ({t})), text:`${t}초 · ${n}세트`, why:feel === 'easy' ? '지난번이 ‘쉬웠어요’라서 10초 늘려요' : '버티는 시간을 5초씩 늘려요'};
}
function weekNeed(k){
  const d = parseKey(k), st = weekStart(d), res = A.compute(store.state, exById, st, addDays(st, 6));
  const f = deloadOn(k) ? .5 : 1;
  return {sets:res.sets, need:g => Math.max(0, A.groupRange(store.state.settings, g, 1)[0] * f - (res.sets[g] || 0))};
}
// 제안의 근거: 지난 기록 날짜·내용·느낌·통증
function basisLine(ex, last, k){
  if (!last) return '';
  const ss = last.sets.filter(x => !x.wu && A.validSet(ex, x)); if (!ss.length) return '';
  const gap = Math.round((parseKey(k) - parseKey(last.key)) / 864e5);
  const v = ex.type === 't' ? `${ss.map(x => +x.t).join(', ')}초` : ex.type === 'wr' || ss.some(x => +x.w)
    ? (new Set(ss.map(x => +x.w || 0)).size === 1 ? `${+ss[0].w || 0}kg × ${ss.map(x => +x.r).join(', ')}회` : ss.map(x => `${+x.w || 0}×${+x.r}`).join(', '))
    : `${ss.map(x => +x.r).join(', ')}회`;
  const feel = {easy:'쉬웠어요', ok:'적당', hard:'힘들었어요'}[last.feel] || '안 고름';
  return `<div class="sub basis">근거: ${esc(fmtMD(parseKey(last.key)))}${gap > 0 ? ` (${gap}일 전)` : ''} · ${esc(v)} · 느낌 ${feel} · 통증 ${(last.pain || []).length ? '있음' : '없음'}</div>`;
}
function suggestBox(ex, last, k, ei, n, en, before){
  if (ex.type === 'c') return '';
  const sg = suggestNext(ex, last, n), wn = weekNeed(k);
  const g = ex.primary.slice().sort((a, b) => wn.need(b) - wn.need(a))[0];
  const [mn] = A.groupRange(store.state.settings, g, 1), now = wn.sets[g] || 0, need = wn.need(g);
  const week = `이번 주 ${esc(groupName(g))} ${A.fmtSets(now)}/${mn}세트${need ? ` · ${Math.ceil(need)}세트 더 하면 권장량` : ' · 권장량 채움'}`;
  const wu = warmupFor(ex, sg, en, before);
  const pl = plateaus(k).find(p => p.key === famOf(ex.id).key);
  const btns = sg && (sg.swap ? `<button class="btn sm" data-swap="${ei}">다음 단계로 바꾸기</button>`
    : sg.alt ? `<span class="row" style="gap:6px"><button class="btn sm" data-sug="${ei}">그대로 채우기</button><button class="btn sm ghost" data-sugalt="${ei}">올려 보기 ${esc(sg.alt.text)}</button></span>`
    : `<button class="btn sm" data-sug="${ei}">제안대로 채우기</button>`);
  return `<div class="sug">${sg ? `<div class="row between"><span><b>오늘 제안</b> <span class="num">${esc(sg.text)}</span></span>${btns}</div><div class="sub">${esc(sg.why)}</div>${basisLine(ex, last, k)}` : ''}${wu ? `<div class="row between"><span class="sub">워밍업 먼저 <span class="num">${esc(wu.text)}</span></span><button class="btn sm ghost" data-wuadd="${ei}">워밍업 넣기</button></div>` : ''}${pl ? `<div class="plat">${pl.weeks}주째 최고 기록 그대로예요 (${esc(plateauBest(pl))}). ${esc(plateauTip(pl))}</div>` : ''}<div class="sub">${week}</div></div>`;
}

// 오늘 추천 운동: 최근 2일 쓴 근육은 쉬고, 이번 주(→ 다 채웠으면 이번 달) 모자란 근육 위주로, 목표 시간 안에 들어가게 고르기
let recSeed = 0;
// "다른 조합"을 누르면 바로 앞 두 조합에 나온 종목은 덜 고르게 (같은 날·같은 장소 안에서).
// 두 조합만 피해서, 계속 누르면 부족한 근육에 잘 맞는 종목으로 다시 돌아와요
let recAvoid = {key:'', hist:[], ids:new Set()};
const recKey = k => `${k}|${atOffice() ? 'o' : 'h'}`;
// 다른 조합: 지금 종목을 피해서 다시 고르고, 바꿀 종목이 없으면 그렇다고 알려 줘요
function nextCombo(k, after){
  const before = buildRecommend(k).picks.map(p => p.ex.id);
  if (recAvoid.key !== recKey(k)) recAvoid = {key:recKey(k), hist:[], ids:new Set()};
  recAvoid.hist = [...recAvoid.hist, before].slice(-2);
  recAvoid.ids = new Set(recAvoid.hist.flat());
  recSeed++;
  const now = buildRecommend(k).picks.map(p => p.ex.id);
  after();
  const same = now.filter(id => before.includes(id)).length;
  if (same === now.length) toast('지금 장소·장비로 고를 수 있는 다른 종목이 없어요. 쉬어야 할 근육은 뺐어요');
  else if (same) toast(`${now.length - same}종목을 바꿨어요. 나머지는 대신할 종목이 없어요`);
}
// 한쪽씩 하는 종목은 한 세트가 두 배 걸려요
const UNI = /^(db_row|db_row_wide|single_|split_squat|bulgarian|step_up|bw_step_up|band_step_up|lateral_step|db_lunge|reverse_lunge|walking_lunge|lateral_lunge|curtsy|deficit_reverse|bb_lunge|side_leg|side_plank|archer|concentration|db_lean_lateral|side_lying_lateral|neck_side|cross_body)/;
// 걸리는 시간(초): 세트 동작 + 세트 사이 쉬는 시간(타이머와 같은 값) + 종목 바꾸고 준비 1분
function estSec(ex, sets, k, wu = []){
  const all = [...wu, ...sets];
  let sec = 60;
  all.forEach((x, i) => {
    let w = ex.type === 't' ? (+x.t || 30) : Math.max(20, (+x.r || 10) * (ex.type === 'wr' ? 3 : 2.5));
    if (UNI.test(ex.id)) w = w * 2 + 10;
    sec += w + (i < all.length - 1 ? restOf(ex, x, k).sec : 0);
  });
  return sec;
}
const fmtMin = sec => `${Math.max(1, Math.round(sec / 60))}분`;
// 최근 4주: 주 평균이 권장량에 얼마나 모자란지
function monthNeed(k){
  const end = parseKey(k), res = A.compute(store.state, exById, addDays(end, -28), addDays(end, -1));
  const first = Object.keys(store.state.workouts).filter(x => !store.state.workouts[x].sample).sort()[0];
  return {sets:res.sets, long:!!first && first <= dayKey(addDays(end, -21)),
    need:g => Math.max(0, A.groupRange(store.state.settings, g, 1)[0] * 4 - (res.sets[g] || 0)) / 4};
}
// 집에서 운동한 날: 사무실 종목만 있는 날(점심 보충)은 빼고 세요
// 이번 주 권장 세트(목표의 최소)를 못 채운 부위 이름들 (주요 근육 기준)
function weekLack(k){
  const wn = weekNeed(k), out = [];
  Object.keys(GROUPS).filter(g => GROUPS[g].core && wn.need(g) > 0).forEach(g => { const r = regionName(GROUPS[g].r); if (!out.includes(r)) out.push(r); });
  return out;
}
function homeDays(k){
  const st = dayKey(weekStart(parseKey(k)));
  return Object.keys(store.state.workouts).filter(d => d >= st && d < k && !store.state.workouts[d].sample &&
    store.state.workouts[d].entries.some(e => { const ex = exById(e.ex); return ex && ex.type !== 'c' && !OFFICE.has(ex.id) && e.sets.some(x => A.validSet(ex, x)); })).sort();
}
function buildRecommend(k){
  const S = store.state.settings, core = Object.keys(GROUPS).filter(g => GROUPS[g].core);
  const wn = weekNeed(k), mo = monthNeed(k), need = {};
  core.forEach(g => need[g] = wn.need(g));
  let mode = 'week';
  if (!core.some(g => need[g] > 0)){
    mode = 'month'; core.forEach(g => need[g] = mo.long ? mo.need(g) : 0);
    if (!core.some(g => need[g] > 0)){ mode = 'light'; core.forEach(g => need[g] = (wn.sets[g] || 0) < A.groupRange(S, g, 1)[1] ? 1 : 0); }
  }
  const budget = (mode === 'light' ? Math.min(15, S.recMin || 20) : S.recMin || 20) * 60;
  // 가중치: 이번 주 안 한 근육 ×2, 한 달 평균이 권장의 절반도 안 되는 근육 ×1.5
  const unused = g => mode === 'week' && need[g] > 0 && !(wn.sets[g] > 0);
  const thin = g => mo.long && mo.need(g) >= A.groupRange(S, g, 1)[0] * .5;
  // 근육마다 주 2번 이상 (ACSM 2026): 이번 주 한 번만 쓴 근육을 조금 더 먼저
  const hits = weekHits(k), once = g => mode === 'week' && need[g] > 0 && hits[g] === 1;
  const wt = g => (unused(g) ? 2 : 1) * (thin(g) ? 1.5 : 1) * (once(g) ? 1.3 : 1);
  const tired = new Set();
  [1, 2].forEach(i => {
    const d = store.state.workouts[dayKey(addDays(parseKey(k), -i))]; if (!d) return;
    const res = A.compute(store.state, exById, addDays(parseKey(k), -i), addDays(parseKey(k), -i));
    Object.entries(res.sets).forEach(([g, n]) => { if (n >= 3) tired.add(g); });
  });
  const today_ = store.state.workouts[k];
  const already = new Set(today_ ? today_.entries.map(e => e.ex) : []);
  const done = new Set(store.recentExercises(60));
  const pool = allEx().filter(e => e.type !== 'c' && avail(e) && !store.isSkipped(e.id) && !already.has(e.id) && e.primary.length && safeToRec(e, done) && !e.primary.some(g => tired.has(g)) && !painRun(e.id, dayKey(addDays(parseKey(k), -1))).n && !injFor(e, k).length);
  const base = atOffice() || deloadOn(k) || mode === 'light' ? 2 : 3;
  const picks = [], usedPrimary = new Set(), skip = new Set();
  let total = 0, rnd = recSeed * 9301 + 49297;
  const avoid = recAvoid.key === recKey(k) ? recAvoid.ids : new Set();
  const jitter = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; };
  const plan = (e, n, before) => {
    const sg = suggestNext(e, sugLast(e, k));
    const sets = sg ? sg.sets.slice(0, 1) : [e.type === 't' ? {t:20} : {r:10}];
    while (sets.length < n) sets.push({...sets[0]});
    sets.length = n;
    const wu = warmupFor(e, sg, {sets}, before.map(p => ({ex:p.ex.id})));
    return {sets, wu, sec:estSec(e, sets, k, wu ? wu.sets : []), plan:sg ? sg.text.replace(/ · \d+세트$/, '') : '처음 하는 종목'};
  };
  while (picks.length < 6){
    let best = null, bs = 0;
    pool.forEach(e => {
      if (skip.has(e) || picks.some(p => p.ex === e || (varOf(e.id) && varOf(p.ex.id) && varOf(e.id).name === varOf(p.ex.id).name)) || e.primary.some(g => usedPrimary.has(g))) return;
      let sc = e.primary.reduce((a, g) => a + (need[g] || 0) * wt(g), 0) + e.secondary.reduce((a, g) => a + (need[g] || 0) * .5 * wt(g), 0);
      if (sc <= 0) return;
      sc = sc / Math.sqrt(e.primary.length) * (done.has(e.id) ? 1.25 : 1) * (1 + (recSeed ? jitter() * .6 : 0)) * (avoid.has(e.id) ? .3 : 1);
      if (sc > bs){ bs = sc; best = e; }
    });
    if (!best) break;
    let n = base, P = plan(best, n, picks);
    while (n > 2 && total + P.sec > budget * 1.1){ n--; P = plan(best, n, picks); }
    if (picks.length && total + P.sec > budget * 1.1){ skip.add(best); continue; }
    const lack = best.primary.filter(g => need[g] > 0).sort((a, b) => need[b] * wt(b) - need[a] * wt(a));
    const why = mode === 'light' ? '가볍게 유지' : lack.slice(0, 2).map(g => mode === 'month' ? `${groupName(g)} 이번 달 부족`
      : thin(g) ? `${groupName(g)} 이번 달 거의 안 함` : wn.sets[g] > 0 ? `${groupName(g)} ${A.fmtSets(wn.sets[g])}/${A.groupRange(S, g, 1)[0]}${hits[g] === 1 ? ' · 이번 주 1번' : ''}` : `${groupName(g)} 이번 주 안 함`).join(', ');
    picks.push({ex:best, ...P, why, lack});
    total += P.sec;
    best.primary.forEach(g => usedPrimary.add(g));
    best.primary.forEach(g => need[g] = Math.max(0, (need[g] || 0) - n));
    best.secondary.forEach(g => need[g] = Math.max(0, (need[g] || 0) - n * .5));
  }
  picks.sort((a, b) => (b.ex.primary.length + b.ex.secondary.length) - (a.ex.primary.length + a.ex.secondary.length));
  const lackG = [...new Set(picks.flatMap(p => p.lack))];
  return {picks, total, budget, mode, lackG, tired:[...tired].filter(g => GROUPS[g].core), once:[...new Set(picks.flatMap(p => p.lack))].filter(once)};
}
// 추천 이유 한 줄
// 이번 주(오늘 전까지) 근육마다 운동한 날 수
function weekHits(k){
  const st = dayKey(weekStart(parseKey(k))), out = {};
  Object.keys(store.state.workouts).filter(d => d >= st && d < k).forEach(d => {
    const gs = new Set();
    store.state.workouts[d].entries.forEach(e => { const ex = exById(e.ex); if (ex && ex.type !== 'c' && e.sets.some(x => !x.wu && A.validSet(ex, x))) ex.primary.forEach(g => gs.add(g)); });
    gs.forEach(g => out[g] = (out[g] || 0) + 1);
  });
  return out;
}
function recReason(R){
  const tr = [...new Set(R.tired.map(g => regionName(GROUPS[g].r)))];
  const lr = [...new Set(R.lackG.map(g => regionName(GROUPS[g].r)))].filter(x => !tr.includes(x)).slice(0, 3);
  const head = R.mode === 'light' ? '이번 주·이번 달 권장량을 다 채워서, 과하지 않게 가볍게 골랐어요.'
    : R.mode === 'month' ? `이번 주는 다 채웠어요. 최근 한 달 동안 덜 한 ${lr.join('·')} 쪽 위주로 골랐어요.`
    : lr.length ? `이번 주에 ${lr.join('·')} 쪽이 부족해요.` : '';
  const on = [...new Set((R.once || []).map(g => regionName(GROUPS[g].r)))].filter(x => !tr.includes(x)).slice(0, 2);
  return `${head}${on.length ? ` ${on.join('·')} 쪽은 이번 주 1번 했어요. 근육마다 주 2번 나눠 하면 좋아요.` : ''}${tr.length ? ` 최근 2일 많이 쓴 ${tr.join('·')} 쪽은 쉬게 했어요.` : ''}${atOffice() ? ' 의자는 바퀴 없는 것을 벽에 붙여서 써요.' : ''}`;
}
const minSeg = () => `<div class="seg" role="group" aria-label="운동 시간">${[15, 20, 30].map(m => `<button data-rmin="${m}" aria-pressed="${(store.state.settings.recMin || 20) === m}">${m}분</button>`).join('')}</div>`;
function bindMin(root, after){
  $$('[data-rmin]', root).forEach(b => b.onclick = () => { store.state.settings.recMin = +b.dataset.rmin; store.save(); after(); });
}
function recList(R){
  return `<ol class="rlist">${R.picks.map(p => `<li class="ritem">
      <div class="row between"><label class="rpick"><input type="checkbox" data-rpick="${p.ex.id}" checked><b>${esc(p.ex.name)}</b></label><span class="num sub">${p.sets.length}세트 · ${fmtMin(p.sec)}</span></div>
      <div class="row between rsub"><span class="sub">${esc(p.plan)}${p.wu ? ' · 워밍업 포함' : ''}${p.why ? ` · ${esc(p.why)}` : ''}</span><button class="btn sm ghost rskip" data-rskip="${p.ex.id}" aria-label="${esc(p.ex.name)} 추천에서 빼기">추천에서 빼기</button></div>
      <details class="how"><summary>어떻게 하나요?</summary>${howBlock(p.ex)}</details></li>`).join('')}</ol>`;
}
function recEmpty(){
  return atOffice() ? '사무실에서 채울 수 있는 근육은 다 채웠거나 쉬어야 해요. 나머지는 집에서 채워요.' : '쉬어야 할 근육만 남았어요. 오늘은 쉬거나 가볍게 걸어요.';
}
// 추천에서 빼기: 다음부터 추천에 안 나오고, 설정의 "추천에서 뺀 종목"에서 다시 넣을 수 있어요
function bindSkip(root, again){
  $$('[data-rskip]', root).forEach(b => b.onclick = () => {
    const e = exById(b.dataset.rskip); store.setSkip(b.dataset.rskip, true); again();
    toast(`${e ? e.name : '이 종목'}은(는) 추천에서 뺐어요. 설정에서 다시 넣을 수 있어요`);
  });
}
// 루틴 중 고른 종목만 (체크 해제한 건 빼요)
const picked = (root, R) => R.picks.filter(p => { const c = $(`[data-rpick="${p.ex.id}"]`, root); return !c || c.checked; });
function bindPick(root, R, k){
  const btn = $('[data-radd]', root); if (!btn) return;
  const upd = () => {
    const on = picked(root, R), sec = on.reduce((a, p) => a + p.sec, 0);
    $$('.rtime', root).forEach(x => x.textContent = on.length ? ` · 약 ${fmtMin(sec)}` : '');
    btn.disabled = !on.length;
    btn.textContent = !on.length ? '종목을 골라 주세요' : on.length === R.picks.length ? btn.dataset.all : `${on.length}종목만 기록에 넣기`;
  };
  $$('[data-rpick]', root).forEach(c => c.onchange = upd);
  btn.onclick = () => { const on = picked(root, R); if (on.length) addRecommend(k, {...R, picks:on, total:on.reduce((a, p) => a + p.sec, 0)}); };
}
function addRecommend(k, R){
  const d = store.day(k, true); delete d.sample;
  R.picks.forEach(x => d.entries.push(newEntry(x.ex, k, x.sets)));
  ui.recMore = null; store.save(); closeModal(); ui.logDate = parseKey(k); go('log'); toast(`추천 ${R.picks.length}종목을 넣었어요 · 약 ${fmtMin(R.total)}`);
}
// 홈 화면 "오늘의 루틴" 카드
// 아침 스트레칭: 오후 2시 전까지 홈 위쪽에. 어제 운동한 부위·최근 통증 관절에 맞춰 마지막 2가지가 바뀜
function morningRoutine(){
  const k = dayKey(today()), y = store.state.workouts[dayKey(addDays(today(), -1))], regions = [], pains = [];
  if (y && !y.sample) y.entries.forEach(e => { const ex = exById(e.ex); if (ex && ex.type !== 'c' && e.sets.some(x => A.validSet(ex, x))) ex.primary.forEach(g => { const r = (GROUPS[g] || {}).r; if (r && !regions.includes(r)) regions.push(r); }); });
  const from = dayKey(addDays(today(), -14));
  Object.keys(store.state.workouts).filter(d => d >= from && d < k).sort().reverse().forEach(d => store.state.workouts[d].entries.forEach(e => (e.pain || []).forEach(j => { if (!pains.includes(j)) pains.push(j); })));
  return morning.build({regions, pains, dow:today().getDay()});
}
function morningCard(){
  const h = new Date().getHours(), d = store.state.workouts[dayKey(today())];
  if (d && d.morning) return h < 14 ? `<section class="card row between mcard"><span>✓ 오늘 아침 스트레칭 했어요</span><button class="btn sm ghost" id="mStart">한 번 더</button></section>` : '';
  if (h >= 14) return '';
  const R = morningRoutine(), ex = R.steps.slice(morning.BASE.length);
  return `<section class="card stack mcard"><div class="row between"><h2>아침 스트레칭<span class="rtime"> · 약 ${fmtMin(R.total)}</span></h2><button class="btn primary sm" id="mStart">시작</button></div>
    <p class="sub" style="line-height:1.6">거실에서 서서 하는 ${R.steps.length}가지예요. 시간이 끝나면 소리로 다음 동작을 알려줘요. 오늘 바뀌는 동작: ${ex.map(s => esc(s.name)).join('·')}</p></section>`;
}
function startMorning(){
  const R = morningRoutine();
  morning.play(R, s => exAnim({id:s.img, name:s.name}), () => {
    const k = dayKey(today()); store.day(k, true).morning = 1; store.save();
    if (ui.tab === 'home' || $('#mStart')) renderHome();
  });
}
// ---------- 음성 기록 받은편지함 ----------
// 비서(듀엣)가 GitHub inbox/ 폴더에 남긴 기록을 확인받고 넣어요. 처리한 파일 이름은 지울 때까지 기억해서 두 번 넣지 않아요
const VDONE = 'muscle.inboxDone';
const vDone = () => { try { return JSON.parse(localStorage.getItem(VDONE)) || []; } catch (e) { return []; } };
const vMark = (name, on) => { const L = vDone().filter(x => x !== name); if (on) L.push(name); localStorage.setItem(VDONE, JSON.stringify(L.slice(-200))); };
ui.inbox = [];
// 음성 부상 기록: {"injury":{part, side, cause, note, start}} 또는 {"heal":{part, side, end}}
const SIDE_IN = {L:'L', R:'R', B:'B', '왼쪽':'L', '오른쪽':'R', '양쪽':'B'};
function vInj(o, date){
  const raw = String(o.part || '').trim(), part = INJ_PARTS.includes(raw) ? raw : '기타';
  const note = String(o.note || '').trim() || (part === '기타' && raw && raw !== '기타' ? raw : '');
  return {part, side:sideOk(part, SIDE_IN[o.side] || ''), note:note.slice(0, 60), cause:['ex', '운동', '운동 중'].includes(o.cause) ? 'ex' : 'daily',
    start:isKey(o.start) ? o.start : date, end:isKey(o.end) ? o.end : date};
}
function healMatches(h){ return store.injuries().filter(x => x.status !== 'healed' && x.part === h.part && (!h.side || !x.side || x.side === h.side)); }
function vPrep(f){
  if (f.err) return {...f};
  const D = f.data || {}, m = /^(\d{4})(\d\d)(\d\d)/.exec(f.name);
  const date = /^\d{4}-\d\d-\d\d$/.test(D.date || '') ? D.date : m ? `${m[1]}-${m[2]}-${m[3]}` : dayKey(today());
  if (D.injury && typeof D.injury === 'object') return {...f, date, said:D.said || '', kind:'inj', inj:vInj(D.injury, date), items:[]};
  if (D.heal && typeof D.heal === 'object') return {...f, date, said:D.said || '', kind:'heal', heal:vInj(D.heal, date), items:[]};
  const recent = store.recentExercises(80);
  const items = (Array.isArray(D.items) ? D.items : []).map(it => { const r = voice.match(it.name, allEx(), recent, VAR); return {name:String(it.name || ''), id:r.id || null, cands:r.cands || [], sets:it.sets}; });
  return {...f, date, said:D.said || '', items};
}
let vBusy = false;
async function checkInbox(){
  if (!sync.config() || vBusy) return;
  vBusy = true;
  try {
    const L = await sync.inboxList(), done = vDone();
    L.filter(f => done.includes(f.name)).forEach(f => sync.inboxDelete(f.name, f.sha).then(ok => ok && vMark(f.name, false), () => {}));
    const keep = new Map(ui.inbox.map(f => [f.name, f]));   // 이미 고른 종목은 유지
    const next = L.filter(f => !done.includes(f.name)).map(f => keep.get(f.name) || vPrep(f));
    const changed = next.map(f => f.name).join() !== ui.inbox.map(f => f.name).join();
    ui.inbox = next;
    if (changed){ const a = document.activeElement; if (!(a && a.matches('input, textarea'))) render(); if (next.length) toast(`🎙 음성 기록 ${next.length}건이 와 있어요`); }
  } catch (e) { console.warn('inbox', e); }
  vBusy = false;
}
function inboxCard(){
  if (!ui.inbox.length) return '';
  return `<section class="card stack voice"><div class="row between"><h2>🎙 음성 기록 ${ui.inbox.length}건</h2>${ui.inbox.filter(vReady).length > 1 ? `<button class="btn sm primary" id="vAll">모두 기록하기 (${ui.inbox.filter(vReady).length}건)</button>` : ''}</div>${ui.inbox.map((f, fi) => {
    if (f.err) return `<div class="vfile"><div class="sub">${esc(f.name)}: ${esc(f.err)}</div><div class="row"><button class="btn sm ghost" data-vdrop="${fi}">버리기</button></div></div>`;
    if (f.kind) return vInjHtml(f, fi);
    let ready = f.items.length > 0, nsets = 0;
    const rows = f.items.map((it, ii) => {
      const at = `${fi}:${ii}`;
      if (it.id && exById(it.id)){
        const ex = exById(it.id), ss = voice.toSets(ex, it.sets); nsets += ss.length;
        return `<div class="vit"><span>✓ <b>${esc(ex.name)}</b> <span class="num">${ss.length ? ss.map(x => esc(setText(ex, x))).join(' · ') : ''}</span>${ss.length ? '' : ' <span class="warn">세트 값을 못 알아들었어요 (기록하지 않아요)</span>'}</span>
          ${norm2(it.name) !== norm2(ex.name) ? `<span class="sub">말한 이름: ‘${esc(it.name)}’</span>` : ''}<button class="btn sm ghost" data-vchg="${at}">종목 바꾸기</button></div>`;
      }
      ready = false;
      return `<div class="vit bad"><span>⚠ ‘${esc(it.name)}’${it.cands.length ? '이(가) 정확하지 않아요. 맞는 종목을 골라 주세요' : '은(는) 목록에 없는 운동이에요. 종목을 다시 골라 주세요'}</span>
        <div class="row">${it.cands.map(id => `<button class="btn sm" data-vset="${at}:${id}">${esc(exById(id).name)}</button>`).join('')}<button class="btn sm ghost" data-vchg="${at}">${it.cands.length ? '다른 종목 찾기' : '종목 고르기'}</button></div></div>`;
    }).join('');
    return `<div class="vfile"><div class="row between"><b>${esc(fmtFull(parseKey(f.date)))}</b>${f.said ? `<span class="sub">“${esc(f.said)}”</span>` : ''}</div>${rows || '<div class="sub">종목이 없어요</div>'}
      <div class="row"><button class="btn sm primary" data-vok="${fi}" ${ready && nsets ? '' : 'disabled'}>기록하기</button><button class="btn sm ghost" data-vdrop="${fi}">버리기</button></div></div>`;
  }).join('')}<p class="sub">같은 날 같은 종목이 이미 있으면 그 종목에 세트를 더해요. 넣은 뒤 기록 화면에서 고칠 수 있어요.</p></section>`;
}
const norm2 = x => voice.norm(x);
function vInjHtml(f, fi){
  const head = `<div class="row between"><b>${esc(fmtFull(parseKey(f.date)))}</b>${f.said ? `<span class="sub">“${esc(f.said)}”</span>` : ''}</div>`;
  if (f.kind === 'inj'){
    const x = f.inj, dup = store.injuries().some(y => y.status !== 'healed' && y.part === x.part && (y.side || '') === (x.side || ''));
    return `<div class="vfile">${head}<div class="vit"><span>🩹 <b>부상 추가</b> ${esc(injName(x))} · ${esc(fmtMD(parseKey(x.start)))}부터 · ${esc(CAUSE[x.cause])}${x.note && x.part !== '기타' ? ` · ${esc(x.note)}` : ''}</span></div>
      ${dup ? '<div class="warn">이미 진행 중인 같은 부상이 있어요</div>' : ''}${!NOSIDE.has(x.part) && x.part !== '기타' && !x.side ? '<div class="warn">어느 쪽인지 정해지지 않았어요. ‘고쳐서 넣기’로 고를 수 있어요</div>' : ''}
      <div class="row"><button class="btn sm primary" data-viadd="${fi}">부상 추가하기</button><button class="btn sm" data-viedit="${fi}">고쳐서 넣기</button><button class="btn sm ghost" data-vdrop="${fi}">버리기</button></div></div>`;
  }
  const h = f.heal, M = healMatches(h);
  return `<div class="vfile">${head}<div class="vit"><span>🩹 <b>회복</b> ${esc(injName(h))} · 회복일 ${esc(fmtMD(parseKey(h.end)))}</span></div>
    ${M.length ? `<div class="row">${M.map(x => `<button class="btn sm primary" data-viheal="${fi}:${x.id}">${M.length > 1 ? `${esc(injName(x))}(${isKey(x.start) ? esc(fmtMD(parseKey(x.start))) : ''}부터) ` : ''}회복으로 바꾸기</button>`).join('')}<button class="btn sm ghost" data-vdrop="${fi}">버리기</button></div>`
      : `<div class="warn">진행 중인 ${esc(injName(h))} 부상이 없어요</div><div class="row"><button class="btn sm ghost" data-vdrop="${fi}">버리기</button></div>`}</div>`;
}
// 처리한 음성 기록 파일: 다시 안 넣게 기억하고 저장소에서 지움
function vFinish(f){
  vMark(f.name, true); ui.inbox = ui.inbox.filter(x => x !== f);
  sync.inboxDelete(f.name, f.sha).then(ok => ok && vMark(f.name, false), () => {});
}
// 종목이 모두 정해지고 넣을 세트가 1개 이상이면 넣을 수 있음
function vReady(f){
  if (f.err || f.kind || !f.items.length) return false;
  let n = 0;
  for (const it of f.items){ const ex = it.id && exById(it.id); if (!ex) return false; n += voice.toSets(ex, it.sets).length; }
  return n > 0;
}
// 음성 기록 1건을 그날 기록에 넣음 (같은 종목이 있으면 세트를 더함). 저장·화면 갱신은 부른 쪽에서
function vRecord(f){
  const d = store.day(f.date, true); delete d.sample;
  let n = 0;
  f.items.forEach(x => {
    const ex = exById(x.id); if (!ex) return;
    const ss = voice.toSets(ex, x.sets); if (!ss.length) return;
    const en = d.entries.find(e => e.ex === ex.id);
    if (en) en.sets.push(...ss); else d.entries.push({ex:ex.id, sets:ss});
    n += ss.length;
  });
  vMark(f.name, true); ui.inbox = ui.inbox.filter(x => x !== f);
  sync.inboxDelete(f.name, f.sha).then(ok => ok && vMark(f.name, false), () => {});
  return n;
}
function bindInbox(root){
  const it = at => { const [fi, ii] = at.split(':').map(Number); return ui.inbox[fi] && ui.inbox[fi].items[ii]; };
  $$('[data-vset]', root).forEach(b => b.onclick = () => { const [fi, ii, id] = b.dataset.vset.split(':'); const x = it(`${fi}:${ii}`); if (x){ x.id = id; render(); } });
  $$('[data-vchg]', root).forEach(b => b.onclick = () => { const x = it(b.dataset.vchg); if (!x) return; pick.q = x.name; openPicker({onPick:id => { x.id = id; pick.q = ''; closeModal(); render(); }, onBack:() => { pick.q = ''; closeModal(); }}); });
  $$('[data-vok]', root).forEach(b => b.onclick = () => {
    const f = ui.inbox[+b.dataset.vok]; if (!f) return;
    const n = vRecord(f); store.save(); render();
    toast(`${fmtMD(parseKey(f.date))} 기록에 ${n}세트를 넣었어요`);
  });
  $$('[data-viadd]', root).forEach(b => b.onclick = () => {
    const f = ui.inbox[+b.dataset.viadd]; if (!f || f.kind !== 'inj') return;
    const x = {...f.inj, id:injId(), status:'on'}; delete x.end;
    store.putInjury(x); vFinish(f); render(); toast(`${injName(x)} 부상을 남겼어요`);
  });
  $$('[data-viedit]', root).forEach(b => b.onclick = () => {
    const f = ui.inbox[+b.dataset.viedit]; if (!f || f.kind !== 'inj') return;
    const pre = {...f.inj}; delete pre.end;
    openInjury(null, pre, () => vFinish(f));
  });
  $$('[data-viheal]', root).forEach(b => b.onclick = () => {
    const [fi, id] = b.dataset.viheal.split(':'), f = ui.inbox[+fi], x = store.injuries().find(y => y.id === id); if (!f || !x) return;
    const end = isKey(x.start) && f.heal.end < x.start ? x.start : f.heal.end;
    store.putInjury({...x, status:'healed', end}); vFinish(f); render(); toast(`${injName(x)} 부상을 회복으로 바꿨어요`);
  });
  const all = $('#vAll', root);
  if (all) all.onclick = () => {
    const L = ui.inbox.filter(vReady);
    let n = 0; L.forEach(f => { n += vRecord(f); });
    store.save(); render();
    const left = ui.inbox.length;
    toast(`음성 기록 ${L.length}건, ${n}세트를 넣었어요${left ? ` · 확인이 필요한 ${left}건은 남겨 뒀어요` : ''}`);
  };
  $$('[data-vdrop]', root).forEach(b => b.onclick = () => {
    const f = ui.inbox[+b.dataset.vdrop]; if (!f) return;
    confirmBox('음성 기록 버리기', `${f.said ? `“${esc(f.said)}” ` : ''}기록을 넣지 않고 지워요.`, '버리기', () => {
      vMark(f.name, true); ui.inbox = ui.inbox.filter(x => x !== f); render();
      sync.inboxDelete(f.name, f.sha).then(ok => ok && vMark(f.name, false), () => {});
    });
  });
}
function todayCard(){
  const k = dayKey(today()), S = store.state.settings, goal = S.perWeek || 2;
  const d = store.state.workouts[k];
  const did = d && !d.sample ? d.entries.filter(e => { const ex = exById(e.ex); return ex && e.sets.some(x => A.validSet(ex, x)); }) : [];
  const top = `<div class="row between"><span class="sub">장소</span>${placeSeg()}</div>`;
  if (did.length && ui.recMore !== k) return `<section class="card stack today">${top}<h2>오늘 기록</h2>
    <p class="sub">${did.length}종목 · ${did.reduce((a, e) => a + e.sets.filter(x => A.validSet(exById(e.ex), x)).length, 0)}세트가 적혀 있어요.</p>
    <div class="row"><button class="btn sm" id="tdLog">기록 보기</button><button class="btn sm ghost" id="tdMore">더 할래요</button></div></section>`;
  const hd = homeDays(k), lack = weekLack(k);
  if (!atOffice() && hd.length >= goal && !lack.length && ui.recMore !== k && !did.length) return `<section class="card stack today">${top}<h2>오늘은 쉬어도 돼요</h2>
    <p class="sub" style="line-height:1.6">이번 주 목표 ${goal}번을 채웠고 (${hd.map(x => esc(fmtMD(parseKey(x)))).join(', ')}), 근육마다 권장 세트도 채웠어요. 쉬는 날에 근육이 자라요.</p>
    <div class="row"><button class="btn sm" id="tdMore">그래도 할래요</button></div></section>`;
  const R = buildRecommend(k);
  const short = !atOffice() && !did.length && hd.length >= goal && lack.length
    ? `<p class="sub" style="line-height:1.6">이번 주 ${hd.length}번 했어요. 그런데 ${esc(lack.slice(0, 4).join('·'))}${lack.length > 4 ? ' 등' : ''} 쪽은 아직 권장 세트가 모자라요. 날 수보다 근육마다 채운 양이 중요해서, 오늘 짧게 채워 보면 좋아요.</p>` : '';
  return `<section class="card stack today">${top}
    <div class="row between"><h2>${did.length ? '더 한다면' : '오늘의 루틴'}<span class="rtime">${R.picks.length ? ` · 약 ${fmtMin(R.total)}` : ''}</span></h2>${minSeg()}</div>${short}
    ${R.picks.length ? `<p class="sub" style="line-height:1.6">${esc(recReason(R))}</p>${recList(R)}
      <div class="row"><button class="btn primary" data-radd data-all="기록에 넣고 시작">기록에 넣고 시작</button><button class="btn" id="tdAgain">다른 조합</button></div>
      <p class="sub">시간이 없으면 할 종목만 체크해 두세요. 시간은 세트 동작 + 쉬는 시간 타이머 + 종목 바꾸는 1분으로 어림했어요.</p>`
    : `<p class="sub">${recEmpty()}</p>`}</section>`;
}
function bindToday(root){
  const k = dayKey(today());
  const lg = $('#tdLog', root); if (lg) lg.onclick = () => { ui.logDate = today(); go('log'); };
  const mr = $('#tdMore', root); if (mr) mr.onclick = () => { ui.recMore = k; renderHome(); };
  if ($('[data-radd]', root)) bindPick(root, buildRecommend(k), k);
  bindSkip(root, renderHome);
  const ag = $('#tdAgain', root); if (ag) ag.onclick = () => nextCombo(k, renderHome);
  bindMin(root, renderHome);
}
function openRecommend(){
  const k = dayKey(ui.logDate), R = buildRecommend(k);
  openModal(`<div class="mtop"><h2>${sameDay(ui.logDate, today()) ? '오늘' : esc(fmtMD(ui.logDate))} 추천 운동<span class="rtime">${R.picks.length ? ` · 약 ${fmtMin(R.total)}` : ''}</span></h2><button class="btn sm ghost" data-close>닫기</button></div>
    <div class="row between"><span class="sub">운동 장소</span>${placeSeg()}</div>
    <div class="row between"><span class="sub">운동 시간</span>${minSeg()}</div>
    ${R.picks.length ? `<p class="sub" style="line-height:1.6">${esc(recReason(R))}</p>${recList(R)}
      <div class="row"><button class="btn primary" data-radd data-all="기록에 넣기">기록에 넣기</button><button class="btn" id="recAgain">다른 조합</button></div>`
    : `<div class="card empty">${recEmpty()}</div>`}`, p => {
    bindPick(p, R, k); bindSkip(p, openRecommend);
    const ag = $('#recAgain', p); if (ag) ag.onclick = () => nextCombo(k, openRecommend);
    bindPlace(p, openRecommend); bindMin(p, openRecommend);
  });
}

/* ================= 루틴 ================= */
const setsSig = (ex, sets) => sets.map(s => setText(ex, s)).join(',');
// 루틴에 남길 세트: 한 세트가 있으면 그대로, 0세트면 목표 세트
const planOf = e => { const ss = e.sets.map(({done, ...x}) => x);
  return !ss.some(x => !x.wu) && e.goal ? [...ss, ...store.clone(e.goal.all || Array.from({length:e.goal.n}, () => e.goal.s))] : ss; };
function routineDiff(k){
  const d = store.state.workouts[k];
  if (!d || !d.routine || d.routine.ack) return null;
  const r = store.routineById(d.routine.id); if (!r) return null;
  const dIds = d.entries.map(e => e.ex), rIds = r.items.map(i => i.ex);
  const added = dIds.filter(x => !rIds.includes(x)), removed = rIds.filter(x => !dIds.includes(x));
  const common = dIds.filter(x => rIds.includes(x)), rCommon = rIds.filter(x => dIds.includes(x));
  const reordered = common.join() !== rCommon.join();
  const changed = common.filter(id => { const ex = exById(id); return ex && setsSig(ex, planOf(d.entries.find(e => e.ex === id))) !== setsSig(ex, r.items.find(i => i.ex === id).sets); });
  if (!added.length && !removed.length && !reordered && !changed.length) return null;
  return {r, d, added, removed, reordered, changed};
}
function drawDiff(k){
  const box = $('#rDiff'); if (!box) return;
  const df = routineDiff(k);
  if (!df){ box.innerHTML = ''; return; }
  const nm = ids => ids.map(id => esc(exById(id) ? exById(id).name : id)).join(', ');
  box.innerHTML = `<section class="card stack rdiff">
    <h2>오늘 바뀐 내용을 ‘${esc(df.r.name)}’ 루틴에 반영할까요?</h2>
    <ul>${df.added.length ? `<li><b>추가</b> ${nm(df.added)}</li>` : ''}${df.removed.length ? `<li><b>빠짐</b> ${nm(df.removed)}</li>` : ''}${df.reordered ? '<li><b>순서</b> 바뀜</li>' : ''}${df.changed.length ? `<li><b>세트·무게</b> ${nm(df.changed)}</li>` : ''}</ul>
    <p class="sub">운동을 마친 뒤에 골라도 돼요. 반영하면 다음에 이 루틴을 불러올 때 오늘 내용으로 채워져요.</p>
    <div class="row"><button class="btn primary sm" id="rApply">루틴에 반영</button><button class="btn ghost sm" id="rKeep">이번만 바꾼 거예요</button></div></section>`;
  $('#rApply').onclick = () => {
    df.r.items = df.d.entries.map(e => ({ex:e.ex, sets:planOf(e)})); delete df.r.sample;
    df.d.routine.ack = true; store.save(); toast(`‘${df.r.name}’ 루틴을 고쳤어요`); renderLog();
  };
  $('#rKeep').onclick = () => { df.d.routine.ack = true; store.save(); box.innerHTML = ''; };
}
function openRoutines(){
  const R = store.state.routines;
  openModal(`<div class="mtop"><h2>루틴</h2><button class="btn sm ghost" data-close>닫기</button></div>
    ${R.length ? R.map(r => `<div class="card stack rcard">
      <div class="row between"><b>${esc(r.name)}</b><span class="sub">${r.items.length}종목</span></div>
      <div class="sub">${r.items.map(i => esc(exById(i.ex) ? exById(i.ex).name : i.ex)).join(' · ')}</div>
      <div class="row"><button class="btn sm primary" data-rload="${r.id}">불러오기</button><button class="btn sm" data-redit="${r.id}">고치기</button></div></div>`).join('')
      : '<p class="sub" style="line-height:1.7">저장한 루틴이 없어요. 새로 만들거나, 기록 화면에서 “이 기록을 루틴으로 저장”을 누르세요.</p>'}
    <button class="btn wide" id="rNew">+ 새 루틴 만들기</button>`, p => {
    $$('[data-rload]', p).forEach(b => b.onclick = () => loadRoutine(b.dataset.rload));
    $$('[data-redit]', p).forEach(b => b.onclick = () => openRoutineEditor(b.dataset.redit));
    $('#rNew', p).onclick = () => openRoutineEditor(null);
  });
}
function loadRoutine(id){
  const r = store.routineById(id), k = dayKey(ui.logDate), d = store.day(k, true);
  delete d.sample;
  let n = 0;
  r.items.forEach(i => { if (exById(i.ex) && !d.entries.some(e => e.ex === i.ex)){ d.entries.push(newEntry(exById(i.ex), k, i.sets)); n++; } });
  if (!d.routine) d.routine = {id};
  store.cleanDay(k); store.save(); closeModal(); go('log');
  toast(n ? `‘${r.name}’ ${n}종목을 불러왔어요` : '이미 모두 들어 있어요');
}
function saveDayAsRoutine(k){
  const d = store.day(k);
  openModal(`<div class="mtop"><h2>루틴으로 저장</h2><button class="btn sm ghost" data-close>취소</button></div>
    <div class="field"><label for="rsName">루틴 이름</label><input id="rsName" placeholder="예: 월요일 상체" autofocus></div>
    <p class="sub">${d.entries.map(e => esc(exById(e.ex) ? exById(e.ex).name : e.ex)).join(' · ')}</p>
    <button class="btn primary wide" id="rsGo">저장</button>`, p => {
    $('#rsGo', p).onclick = () => {
      const name = $('#rsName', p).value.trim() || `루틴 ${store.state.routines.length + 1}`;
      const id = 'r_' + Date.now().toString(36);
      store.state.routines.push({id, name, items:d.entries.map(e => ({ex:e.ex, sets:planOf(e)}))});
      d.routine = {id, ack:true}; store.save(); closeModal(); toast(`‘${name}’ 루틴을 저장했어요`); renderLog();
    };
  });
}
let draft = null;
function openRoutineEditor(id){
  draft = id ? store.clone(store.routineById(id)) : {id:null, name:'', items:[]};
  renderEditor();
}
function tplInputs(ex, s, ii){
  const inp = (f, ph, mode = 'decimal') => `<input inputmode="${mode}" data-ti="${ii}" data-f="${f}" value="${s[f] ?? ''}" placeholder="${ph}" aria-label="${ph}">`;
  if (ex.type === 'wr') return `${inp('w', '무게')}<span class="u">kg ×</span>${inp('r', '횟수', 'numeric')}<span class="u">회</span>`;
  if (ex.type === 'r') return `${inp('r', '횟수', 'numeric')}<span class="u">회 +</span>${inp('w', '무게')}<span class="u">kg</span>`;
  if (ex.type === 't') return `${inp('t', '시간', 'numeric')}<span class="u">초</span>`;
  return `${inp('t', '시간', 'numeric')}<span class="u">분</span>${inp('d', '거리')}<span class="u">km</span>`;
}
function renderEditor(){
  const D = draft;
  openModal(`<div class="mtop"><h2>${D.id ? '루틴 고치기' : '새 루틴'}</h2><button class="btn sm ghost" data-close>닫기</button></div>
    <div class="field"><label for="reName">루틴 이름</label><input id="reName" value="${esc(D.name)}" placeholder="예: 월요일 상체"></div>
    <div class="stack">${D.items.map((it, ii) => {
      const ex = exById(it.ex); if (!ex) return '';
      const same = new Set(it.sets.map(x => setText(ex, x))).size <= 1;
      return `<div class="ritem">
        <div class="row between"><b>${esc(ex.name)}</b><span class="eact">
          <button class="icon sm" data-rmv="${ii}:-1" aria-label="위로" ${ii ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6" stroke-width="2.4" stroke-linecap="round"/></svg></button>
          <button class="icon sm" data-rmv="${ii}:1" aria-label="아래로" ${ii < D.items.length - 1 ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" stroke-width="2.4" stroke-linecap="round"/></svg></button>
          <button class="btn sm ghost" data-rdel="${ii}">빼기</button></span></div>
        <div class="rset"><span class="u">세트</span><button class="btn sm" data-rcnt="${ii}:-1" aria-label="세트 줄이기">−</button><b class="num">${it.sets.length}</b><button class="btn sm" data-rcnt="${ii}:1" aria-label="세트 늘리기">+</button>
          <span class="tpl">${tplInputs(ex, it.sets[0] || {}, ii)}</span></div>
        ${same ? '' : `<div class="sub">세트마다 달라요: ${it.sets.map(x => esc(setText(ex, x))).join(' · ')} (고치면 모든 세트가 같아져요)</div>`}
      </div>`; }).join('') || '<p class="sub">아직 종목이 없어요.</p>'}</div>
    <button class="btn" id="reAdd">+ 종목 추가</button>
    <p class="sub" id="reErr" role="alert"></p>
    <div class="row"><button class="btn primary" id="reSave">저장</button>${D.id ? '<button class="btn danger" id="reDel">루틴 삭제</button>' : ''}</div>`, p => {
    $('#reName', p).addEventListener('input', e => D.name = e.target.value);
    $$('[data-rmv]', p).forEach(b => b.onclick = () => { const [i, d] = b.dataset.rmv.split(':').map(Number); [D.items[i], D.items[i + d]] = [D.items[i + d], D.items[i]]; renderEditor(); });
    $$('[data-rdel]', p).forEach(b => b.onclick = () => { D.items.splice(+b.dataset.rdel, 1); renderEditor(); });
    $$('[data-rcnt]', p).forEach(b => b.onclick = () => {
      const [i, d] = b.dataset.rcnt.split(':').map(Number), ss = D.items[i].sets;
      if (d > 0) ss.push({...(ss[ss.length - 1] || {})}); else if (ss.length > 1) ss.pop();
      renderEditor();
    });
    $$('[data-ti]', p).forEach(inp => inp.addEventListener('input', () => {
      const it = D.items[+inp.dataset.ti], v = inp.value.replace(',', '.').trim(), f = inp.dataset.f;
      if (!it.sets.length) it.sets.push({});
      it.sets.forEach(x => { if (v === '' || isNaN(+v)) delete x[f]; else x[f] = +v; });
    }));
    $('#reAdd', p).onclick = () => openPicker({onBack:renderEditor, onPick:id => {
      const last = store.lastFor(id, '9999');
      D.items.push({ex:id, sets:last ? store.clone(last.sets) : [{}, {}, {}]}); renderEditor();
    }});
    $('#reSave', p).onclick = () => {
      if (!D.items.length) return $('#reErr', p).textContent = '종목을 1개 이상 넣어주세요.';
      D.name = D.name.trim() || `루틴 ${store.state.routines.length + 1}`; delete D.sample;
      if (D.id){ const i = store.state.routines.findIndex(r => r.id === D.id); store.state.routines[i] = D; }
      else { D.id = 'r_' + Date.now().toString(36); store.state.routines.push(D); }
      store.save(); toast(`‘${D.name}’ 루틴을 저장했어요`); openRoutines();
    };
    const del = $('#reDel', p); if (del) del.onclick = () => confirmBox('루틴 삭제', `‘${esc(D.name)}’ 루틴을 지울까요? 이미 한 운동 기록은 남아요.`, '지우기', () => {
      store.state.routines = store.state.routines.filter(r => r.id !== D.id); store.save(); toast('루틴을 지웠어요'); if (ui.tab === 'log') renderLog(); else if (ui.tab === 'set') renderSet();
    });
  });
}

/* ================= 성장 ================= */
const mx_ = (ss, f) => Math.max(0, ...ss.map(x => +x[f] || 0));
const sum_ = (ss, f) => ss.reduce((a, x) => a + (+x[f] || 0), 0);
const METRICS = {
  wr:[{id:'maxw', name:'최고 무게', u:'kg', f:ss => mx_(ss, 'w')}, {id:'vol', name:'총 볼륨', u:'kg', f:ss => ss.reduce((a, x) => a + (+x.w || 0) * (+x.r || 0), 0)}, {id:'maxr', name:'최고 횟수', u:'회', f:ss => mx_(ss, 'r')}],
  r:[{id:'maxr', name:'최고 횟수', u:'회', f:ss => mx_(ss, 'r')}, {id:'sumr', name:'총 횟수', u:'회', f:ss => sum_(ss, 'r')}, {id:'maxw', name:'추가 무게', u:'kg', f:ss => mx_(ss, 'w')}],
  t:[{id:'maxt', name:'최고 시간', u:'초', f:ss => mx_(ss, 't')}, {id:'sumt', name:'총 시간', u:'초', f:ss => sum_(ss, 't')}],
  c:[{id:'dist', name:'거리', u:'km', f:ss => sum_(ss, 'd')}, {id:'time', name:'시간', u:'분', f:ss => sum_(ss, 't')}],
};
const GROW_RANGE = {m1:['1달', 31], m3:['3달', 92], m6:['6달', 183], all:['전체', 0]};
function recordedExercises(){
  const info = {};
  Object.keys(store.state.workouts).sort().forEach(k => store.state.workouts[k].entries.forEach(e => {
    const ex = exById(e.ex); if (!ex || !e.sets.some(x => A.validSet(ex, x))) return;
    const o = info[e.ex] = info[e.ex] || {ex, n:0, last:k}; o.n++; o.last = k;
  }));
  return Object.values(info).sort((a, b) => b.last.localeCompare(a.last) || b.n - a.n);
}
function growthSeries(ex, metric, rangeId){
  const days = GROW_RANGE[rangeId][1], from = days ? dayKey(addDays(today(), -days)) : '';
  const out = [];
  Object.keys(store.state.workouts).sort().forEach(k => {
    if (k < from) return;
    const ss = store.state.workouts[k].entries.filter(e => e.ex === ex.id).flatMap(e => e.sets).filter(x => A.validSet(ex, x));
    if (!ss.length) return;
    out.push({k, v:Math.round(metric.f(ss) * 10) / 10, ss});
  });
  return out;
}
const fmtV = v => (Math.round(v * 10) / 10).toLocaleString('ko-KR');
function renderGrow(){
  if (ui.growMode === 'mus') return renderGrowMuscle();
  const recs = recordedExercises();
  if (!recs.length){
    $('#view').innerHTML = `${growHead()}<div class="card empty">아직 기록이 없어요.<br>같은 종목을 두 번 이상 기록하면 무게·횟수 변화가 그래프로 그려져요.</div>`;
    return;
  }
  if (!ui.growEx || !recs.some(r => r.ex.id === ui.growEx)) ui.growEx = (recs.find(r => r.ex.type !== 'c') || recs[0]).ex.id;
  const ex = exById(ui.growEx), mets = METRICS[ex.type];
  if (!mets.some(m => m.id === ui.growMetric)) ui.growMetric = mets[0].id;
  const met = mets.find(m => m.id === ui.growMetric);
  const ser = growthSeries(ex, met, ui.growRange);
  const best = ser.reduce((b, x) => !b || x.v > b.v ? x : b, null);
  const first = ser[0], last = ser[ser.length - 1], diff = ser.length > 1 ? last.v - first.v : 0;
  $('#view').innerHTML = `
    ${growHead()}
    <div class="field"><label for="gEx">종목</label><select id="gEx">${recs.map(r => `<option value="${r.ex.id}" ${r.ex.id === ex.id ? 'selected' : ''}>${esc(r.ex.name)} · ${r.n}번</option>`).join('')}</select></div>
    <div class="row between">
      <div class="seg" role="group" aria-label="보는 값">${mets.map(m => `<button data-gm="${m.id}" aria-pressed="${m.id === met.id}">${m.name}</button>`).join('')}</div>
      <div class="seg" role="group" aria-label="기간">${Object.entries(GROW_RANGE).map(([k, [n]]) => `<button data-gr="${k}" aria-pressed="${k === ui.growRange}">${n}</button>`).join('')}</div>
    </div>
    <section class="card stack">
      <div class="row between"><h2>${esc(ex.name)} · ${esc(met.name)}</h2><span class="sub">${ser.length}번 기록</span></div>
      ${ser.length ? `<div class="tiles">
        <div><span class="sub">처음</span><b class="num">${fmtV(first.v)}<small>${met.u}</small></b><span class="sub">${esc(fmtMD(parseKey(first.k)))}</span></div>
        <div><span class="sub">최근</span><b class="num">${fmtV(last.v)}<small>${met.u}</small></b><span class="sub">${esc(fmtMD(parseKey(last.k)))}</span></div>
        <div><span class="sub">최고</span><b class="num">${fmtV(best.v)}<small>${met.u}</small></b><span class="sub">${esc(fmtMD(parseKey(best.k)))}</span></div>
        <div><span class="sub">변화</span><b class="num ${diff > 0 ? 'up' : ''}">${diff > 0 ? '+' : ''}${fmtV(diff)}<small>${met.u}</small></b><span class="sub">처음 대비</span></div>
      </div>
      <div class="chart" id="gChart"></div>` : '<p class="sub">이 기간에는 기록이 없어요.</p>'}
    </section>
    ${ser.length ? `<section class="card stack"><h2>지난 기록</h2><div class="contrib">${ser.slice().reverse().slice(0, 12).map(x => `<div><span>${esc(fmtMD(parseKey(x.k)))} <span class="sub">${esc(WD[parseKey(x.k).getDay()])}</span></span><span>${x.ss.map(z => esc(setText(ex, z))).join(' · ')}</span></div>`).join('')}</div></section>` : ''}`;
  bindGrowHead();
  $('#gEx').onchange = e => { ui.growEx = e.target.value; ui.growMetric = null; renderGrow(); };
  $$('[data-gm]').forEach(b => b.onclick = () => { ui.growMetric = b.dataset.gm; renderGrow(); });
  $$('[data-gr]').forEach(b => b.onclick = () => { ui.growRange = b.dataset.gr; renderGrow(); });
  if (ser.length) drawChart($('#gChart'), ser, met, ex);
}
function niceTicks(lo, hi, n = 4){
  if (lo === hi){ lo = Math.max(0, lo - 1); hi = hi + 1; }
  const raw = (hi - lo) / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= raw);
  const a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, t = [];
  for (let v = a; v <= b + st / 2; v += st) t.push(Math.round(v * 100) / 100);
  return t;
}
function drawChart(el, ser, met, ex){
  const W = Math.max(260, el.clientWidth), H = 190, L = 40, R = 14, T = 14, B = 26;
  const vals = ser.map(x => x.v), ticks = niceTicks(Math.min(...vals), Math.max(...vals));
  const y0 = ticks[0], y1 = ticks[ticks.length - 1];
  const t0 = parseKey(ser[0].k).getTime(), t1 = parseKey(ser[ser.length - 1].k).getTime();
  const X = k => ser.length === 1 ? (L + W - R) / 2 : L + (parseKey(k).getTime() - t0) / (t1 - t0 || 1) * (W - L - R);
  const Y = v => T + (1 - (v - y0) / (y1 - y0 || 1)) * (H - T - B);
  const pts = ser.map(x => [X(x.k), Y(x.v)]);
  const best = ser.reduce((b, x, i) => x.v > ser[b].v ? i : b, 0);
  const xl = ser.length > 2 ? [0, Math.floor((ser.length - 1) / 2), ser.length - 1] : ser.length === 2 ? [0, 1] : [0];
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ex.name)} ${esc(met.name)} 변화 그래프">
    ${ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" class="gl"/><text x="${L - 6}" y="${Y(t) + 3.5}" text-anchor="end" class="ax">${fmtV(t)}</text>`).join('')}
    ${xl.map(i => `<text x="${pts[i][0]}" y="${H - 8}" text-anchor="${i === 0 && ser.length > 1 ? 'start' : i === ser.length - 1 && ser.length > 1 ? 'end' : 'middle'}" class="ax">${esc(fmtMD(parseKey(ser[i].k)))}</text>`).join('')}
    <polyline points="${pts.map(p => p.join(',')).join(' ')}" class="ln"/>
    ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="4" class="pt${i === best ? ' best' : ''}"/>`).join('')}
    <text x="${Math.min(Math.max(pts[best][0], L + 20), W - R - 20)}" y="${Math.max(pts[best][1] - 10, 10)}" text-anchor="middle" class="bl">최고 ${fmtV(ser[best].v)}</text>
    <line class="cx" id="gCx" y1="${T}" y2="${H - B}" x1="-10" x2="-10"/>
    <rect x="0" y="0" width="${W}" height="${H}" fill="transparent" id="gHit"/>
  </svg><div class="tip" id="gTip" hidden></div>`;
  const hit = $('#gHit', el), tip = $('#gTip', el), cx = $('#gCx', el);
  const show = e => {
    const rc = hit.getBoundingClientRect(), x = (e.clientX - rc.left) * W / rc.width;
    let i = 0; pts.forEach((p, j) => { if (Math.abs(p[0] - x) < Math.abs(pts[i][0] - x)) i = j; });
    cx.setAttribute('x1', pts[i][0]); cx.setAttribute('x2', pts[i][0]);
    $$('.pt', el).forEach((c, j) => c.classList.toggle('on', j === i));
    tip.hidden = false;
    tip.innerHTML = `<b>${esc(fmtFull(parseKey(ser[i].k)))}</b><span class="num">${fmtV(ser[i].v)}${met.u}</span><span class="sub">${ser[i].ss.map(z => esc(setText(ex, z))).join(' · ')}</span>`;
    const left = Math.min(Math.max(pts[i][0] / W * rc.width - tip.offsetWidth / 2, 0), rc.width - tip.offsetWidth);
    tip.style.left = left + 'px';
  };
  hit.addEventListener('pointerdown', show); hit.addEventListener('pointermove', show);
  hit.addEventListener('pointerleave', () => { tip.hidden = true; cx.setAttribute('x1', -10); cx.setAttribute('x2', -10); $$('.pt', el).forEach(c => c.classList.remove('on')); });
}

function growHead(){
  return `<div class="row between"><h1>성장</h1><div class="seg" role="group" aria-label="보기">${[['ex', '종목별'], ['mus', '근육별']].map(([k, n]) => `<button data-gmode="${k}" aria-pressed="${ui.growMode === k}">${n}</button>`).join('')}</div></div>`;
}
function bindGrowHead(){ $$('[data-gmode]').forEach(b => b.onclick = () => { ui.growMode = b.dataset.gmode; renderGrow(); }); }

// 근육별 성장: 주간 세트(자극량) 추이 + 그 근육을 주로 쓰는 종목들의 힘 변화
const WEEKS = 12;
function weeklyAll(){
  const end = weekStart(today()), out = [];
  for (let i = WEEKS - 1; i >= 0; i--){ const st = addDays(end, -7 * i); out.push({start:st, sets:A.compute(store.state, exById, st, addDays(st, 6)).sets}); }
  return out;
}
function strengthScore(ex, ss){
  if (ex.type === 'wr') return Math.max(...ss.map(x => (+x.w || 0) * (1 + (+x.r || 0) / 30)));
  if (ex.type === 'r') return Math.max(...ss.map(x => (+x.r || 0) * (1 + (+x.w || 0) / 70)));
  if (ex.type === 't') return Math.max(...ss.map(x => +x.t || 0));
  return 0;
}
function strengthChanges(g){
  const out = [];
  recordedExercises().forEach(({ex}) => {
    if (ex.type === 'c' || !ex.primary.includes(g)) return;
    const pts = [];
    Object.keys(store.state.workouts).sort().forEach(k => {
      const ss = store.state.workouts[k].entries.filter(e => e.ex === ex.id).flatMap(e => e.sets).filter(x => A.validSet(ex, x));
      if (ss.length) pts.push({k, v:strengthScore(ex, ss)});
    });
    if (pts.length < 2 || !pts[0].v) return;
    const a = pts[0], b = pts[pts.length - 1];
    out.push({ex, pct:(b.v - a.v) / a.v * 100, from:a.k, to:b.k, n:pts.length});
  });
  return out;
}
const pctText = v => `${v > 0 ? '+' : ''}${Math.round(v)}%`;
function renderGrowMuscle(){
  const W = weeklyAll(), S = store.state.settings;
  const core = Object.keys(GROUPS).filter(g => GROUPS[g].core);
  const avg4 = g => W.slice(-4).reduce((a, w) => a + (w.sets[g] || 0), 0) / 4;
  const rows = core.map(g => { const ch = strengthChanges(g); return {g, a4:avg4(g), ch, pct:ch.length ? ch.reduce((a, c) => a + c.pct, 0) / ch.length : null}; });
  if (!ui.growMus || !GROUPS[ui.growMus]) ui.growMus = (rows.slice().sort((a, b) => b.a4 - a.a4)[0] || {g:core[0]}).g;
  const g = ui.growMus, row = rows.find(r => r.g === g) || {ch:[], pct:null, a4:avg4(g)};
  const [mn, mx] = A.groupRange(S, g, 1);
  const series = W.map(w => ({start:w.start, v:w.sets[g] || 0}));
  const fi = Math.max(0, Math.min(series.findIndex(x => x.v > 0), series.length - 4));
  const first4 = series.slice(fi, fi + 4).reduce((a, x) => a + x.v, 0) / 4;
  $('#view').innerHTML = `
    ${growHead()}
    <p class="sub" style="line-height:1.6">실제 근육 크기는 줄자로 재야 알 수 있어요. 여기서는 <b>운동량(주간 세트)</b>과 <b>힘의 변화</b>로 근육 성장을 가늠해요.</p>
    <div class="field"><label for="gMus">근육</label><select id="gMus">${MAIN_REGIONS.map(r => `<optgroup label="${r.name}">${Object.keys(GROUPS).filter(k => GROUPS[k].r === r.id).map(k => `<option value="${k}" ${k === g ? 'selected' : ''}>${esc(groupName(k))}</option>`).join('')}</optgroup>`).join('')}</select></div>
    <section class="card stack">
      <div class="row between"><h2>${esc(groupName(g))}</h2><span class="sub">${esc(regionName(GROUPS[g].r))}</span></div>
      <div class="tiles">
        <div><span class="sub">최근 4주 평균</span><b class="num">${A.fmtSets(row.a4)}<small>세트/주</small></b><span class="sub">목표 ${mn}–${mx}</span></div>
        <div><span class="sub">처음 4주 평균</span><b class="num">${A.fmtSets(first4)}<small>세트/주</small></b><span class="sub">${esc(fmtMD(series[fi].start))}부터</span></div>
        <div><span class="sub">힘 변화</span><b class="num ${row.pct > 0 ? 'up' : ''}">${row.pct == null ? '–' : pctText(row.pct)}</b><span class="sub">${row.ch.length ? `종목 ${row.ch.length}개 평균` : '기록이 더 필요해요'}</span></div>
        <div><span class="sub">상태</span><b>${pill(A.statusOf(row.a4, [mn, mx]))}</b><span class="sub">최근 4주 기준</span></div>
      </div>
      <div class="label">주간 세트 (최근 ${WEEKS}주) · 점선 칸이 목표 범위</div>
      <div class="chart" id="gBars"></div>
      <div class="label">이 근육을 주로 쓰는 종목의 힘 변화</div>
      ${row.ch.length ? `<div class="contrib">${row.ch.map(c => `<div><span>${esc(c.ex.name)} <span class="sub">${esc(fmtMD(parseKey(c.from)))}→${esc(fmtMD(parseKey(c.to)))}</span></span><span class="${c.pct > 0 ? 'up' : ''}">${pctText(c.pct)}</span></div>`).join('')}</div>
        <p class="sub">무게 운동은 무게와 횟수로 추정한 1회 최대 무게, 맨몸 운동은 횟수, 버티기는 시간으로 비교해요.</p>`
        : '<p class="sub">이 근육이 주동근인 종목을 두 번 이상 기록하면 보여요.</p>'}
    </section>
    <section class="card stack"><h2>전체 근육 한눈에</h2>
      <div class="mgrid"><span class="sub">근육</span><span class="sub">4주 평균</span><span class="sub">힘 변화</span>
      ${rows.map(r => { const st = A.statusOf(r.a4, A.groupRange(S, r.g, 1)); return `<button data-gmus="${r.g}" aria-pressed="${r.g === g}"><span>${dot(st)}${esc(groupName(r.g))}</span><span class="num">${A.fmtSets(r.a4)}</span><span class="num ${r.pct > 0 ? 'up' : ''}">${r.pct == null ? '–' : pctText(r.pct)}</span></button>`; }).join('')}</div>
    </section>`;
  bindGrowHead();
  $('#gMus').onchange = e => { ui.growMus = e.target.value; renderGrowMuscle(); };
  $$('[data-gmus]').forEach(b => b.onclick = () => { ui.growMus = b.dataset.gmus; renderGrowMuscle(); window.scrollTo({top:0, behavior:'smooth'}); });
  drawBars($('#gBars'), series, [mn, mx]);
}
function drawBars(el, ser, [mn, mx]){
  const Wd = Math.max(260, el.clientWidth), H = 170, L = 30, R = 8, T = 10, B = 24;
  const top = Math.max(mx * 1.15, ...ser.map(x => x.v), 1), ticks = niceTicks(0, top, 4), y1 = ticks[ticks.length - 1];
  const Y = v => T + (1 - v / y1) * (H - T - B), bw = (Wd - L - R) / ser.length;
  el.innerHTML = `<svg width="${Wd}" height="${H}" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="주간 세트 막대 그래프">
    <rect x="${L}" y="${Y(mx)}" width="${Wd - L - R}" height="${Y(mn) - Y(mx)}" class="band"/>
    ${ticks.map(t => `<line x1="${L}" x2="${Wd - R}" y1="${Y(t)}" y2="${Y(t)}" class="gl"/><text x="${L - 6}" y="${Y(t) + 3.5}" text-anchor="end" class="ax">${fmtV(t)}</text>`).join('')}
    ${ser.map((x, i) => { const h = Y(0) - Y(x.v), st = A.statusOf(x.v, [mn, mx]); return `<rect x="${L + i * bw + 2}" y="${Y(x.v)}" width="${bw - 4}" height="${Math.max(h, 0)}" rx="3" fill="${STATUS[st].c}" class="bar_" data-i="${i}"/>`; }).join('')}
    ${ser.map((x, i) => i % 3 === (ser.length - 1) % 3 ? `<text x="${i === ser.length - 1 ? Wd - R : L + i * bw + bw / 2}" y="${H - 8}" text-anchor="${i === ser.length - 1 ? 'end' : 'middle'}" class="ax">${esc(fmtMD(x.start))}</text>` : '').join('')}
    <rect x="0" y="0" width="${Wd}" height="${H}" fill="transparent" id="bHit"/>
  </svg><div class="tip" id="bTip" hidden></div>`;
  const hit = $('#bHit', el), tip = $('#bTip', el);
  const show = e => {
    const rc = hit.getBoundingClientRect(), x = (e.clientX - rc.left) * Wd / rc.width;
    const i = Math.min(ser.length - 1, Math.max(0, Math.floor((x - L) / bw)));
    $$('.bar_', el).forEach((b, j) => b.classList.toggle('on', j === i));
    tip.hidden = false;
    tip.innerHTML = `<b>${esc(fmtMD(ser[i].start))} 주</b><span class="num">${A.fmtSets(ser[i].v)}세트</span>`;
    tip.style.left = Math.min(Math.max((L + i * bw + bw / 2) / Wd * rc.width - tip.offsetWidth / 2, 0), rc.width - tip.offsetWidth) + 'px';
  };
  hit.addEventListener('pointerdown', show); hit.addEventListener('pointermove', show);
  hit.addEventListener('pointerleave', () => { tip.hidden = true; $$('.bar_', el).forEach(b => b.classList.remove('on')); });
}

/* ================= 달력 ================= */
function renderCal(){
  const m = ui.calMonth, first = new Date(m.getFullYear(), m.getMonth(), 1), start = weekStart(first);
  const end = new Date(m.getFullYear(), m.getMonth() + 1, 0);
  const cells = []; for (let d = start; d <= end || cells.length % 7; d = addDays(d, 1)) cells.push(d);
  const W = store.state.workouts;
  const monthDays = Object.keys(W).filter(k => k.startsWith(dayKey(first).slice(0, 7)) && W[k].entries.length).length;
  const sk = dayKey(ui.calSel), sd = W[sk];
  $('#view').innerHTML = `
    <div class="datebar">
      <button class="icon" id="mPrev" aria-label="이전 달"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" stroke-width="2.4" stroke-linecap="round"/></svg></button>
      <div class="d"><h1 style="font-size:19px">${m.getFullYear()}년 ${m.getMonth() + 1}월</h1><div class="sub">운동한 날 ${monthDays}일</div></div>
      <button class="icon" id="mNext" aria-label="다음 달"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" stroke-width="2.4" stroke-linecap="round"/></svg></button>
    </div>
    <div class="cal">${['월', '화', '수', '목', '금', '토', '일'].map(w => `<div class="wd">${w}</div>`).join('')}
      ${cells.map(d => {
        const k = dayKey(d), w = W[k], ents = w ? w.entries : [];
        const str = ents.some(e => exById(e.ex) && exById(e.ex).type !== 'c'), car = ents.some(e => exById(e.ex) && exById(e.ex).type === 'c'), mo = w && w.morning;
        return `<button data-day="${k}" class="${d.getMonth() !== m.getMonth() ? 'out' : ''} ${sameDay(d, today()) ? 'today' : ''}" aria-pressed="${k === sk}" aria-label="${esc(fmtFull(d))}${ents.length ? `, ${ents.length}종목` : ''}">${d.getDate()}<span class="marks">${str ? '<i></i>' : ''}${car ? '<i class="c"></i>' : ''}${mo ? '<i class="m"></i>' : ''}</span></button>`;
      }).join('')}
    </div>
    <div class="legend"><span><i class="dot" style="background:var(--accent)"></i>근력 운동</span><span><i class="dot" style="background:#7fb3d5"></i>스트레칭</span><span><i class="dot" style="background:#e8b84a"></i>유산소</span></div>
    <section class="card stack">
      <div class="row between"><h2>${esc(fmtFull(ui.calSel))}</h2>${sd && sd.sample ? '<span class="sub">예시 기록</span>' : ''}</div>
      ${sd && sd.entries.length ? `<div class="contrib">${sd.entries.map(en => { const ex = exById(en.ex); const n = ex ? en.sets.filter(s => A.validSet(ex, s)).length : 0;
          return `<div><span>${esc(ex ? ex.name : en.ex)}</span><span>${ex && ex.type === 'c' ? esc(en.sets.map(s => setText(ex, s)).join(', ')) : `${n}세트`}</span></div>`; }).join('')}</div>
        <div class="row"><button class="btn sm" id="cEdit">기록 보기·고치기</button><button class="btn sm" id="cMap">이 날 근육 지도</button></div>`
      : `<p class="sub">${sd && sd.morning ? '✓ 아침 스트레칭만 했어요.' : '기록이 없어요.'}</p><div class="row"><button class="btn sm" id="cEdit">이 날 기록하기</button></div>`}
    </section>`;
  $('#mPrev').onclick = () => { ui.calMonth = new Date(m.getFullYear(), m.getMonth() - 1, 1); renderCal(); };
  $('#mNext').onclick = () => { ui.calMonth = new Date(m.getFullYear(), m.getMonth() + 1, 1); renderCal(); };
  $$('[data-day]').forEach(b => b.onclick = () => { ui.calSel = parseKey(b.dataset.day); if (ui.calSel.getMonth() !== m.getMonth()) ui.calMonth = new Date(ui.calSel.getFullYear(), ui.calSel.getMonth(), 1); renderCal(); });
  $('#cEdit').onclick = () => { ui.logDate = ui.calSel; go('log'); };
  const cm = $('#cMap'); if (cm) cm.onclick = () => { ui.period = 'day'; ui.anchor = ui.calSel; go('home'); };
}

/* ================= 종목 ================= */
function renderEx(){
  $('#view').innerHTML = `
    <div class="row between"><h1>종목</h1><button class="btn sm" id="newEx">+ 직접 추가</button></div>
    <input type="search" id="eQ" placeholder="종목이나 근육 이름으로 찾기" value="${esc(ui.exQuery)}">
    <div class="chips">${[{id:'all', name:'전체'}, ...CATS].map(c => `<button class="chip" data-c="${c.id}" aria-pressed="${ui.exCat === c.id}">${c.name}</button>`).join('')}</div>
    <label class="check"><input type="checkbox" id="eOwn" ${ui.exOwned ? 'checked' : ''}> 내 장비로 할 수 있는 종목만</label>
    <div id="eList" class="stack"></div>`;
  const list = () => {
    const res = collapse(filterEx(ui.exQuery, ui.exCat, ui.exOwned), ui.exQuery);
    $('#eList').innerHTML = `<div class="sub">${collapse(allEx()).length}개 중 ${res.length}개 · 묶음은 안에서 변형을 골라요</div>
      <div class="exlist">${res.map(x => exItem(x.e, 'data-ex', x.v, x.n)).join('') || '<div class="empty">찾는 종목이 없어요. 직접 추가해 보세요.</div>'}</div>`;
    $$('[data-ex]').forEach(b => b.onclick = () => openExDetail(b.dataset.ex));
  };
  $('#eQ').addEventListener('input', e => { ui.exQuery = e.target.value; list(); });
  $$('[data-c]').forEach(c => c.onclick = () => { ui.exCat = c.dataset.c; $$('[data-c]').forEach(x => x.setAttribute('aria-pressed', x === c)); list(); });
  $('#eOwn').onchange = e => { ui.exOwned = e.target.checked; list(); };
  $('#newEx').onclick = () => openCustomForm('', () => renderEx());
  list();
}
// 하는 법 + 영상 검색 링크 (유튜브 검색 결과를 새 창으로)
const videoUrl = e => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(e.name.replace(/\s*\(.*?\)/g, '') + ' 운동 자세');
const videoLink = e => `<a class="btn sm" href="${videoUrl(e)}" target="_blank" rel="noopener">▶ 영상으로 보기</a>`;
// 동작 그림: 직접 그린 종목은 팔다리가 실제로 움직이는 그림(-m.svg), 사진은 시작·끝 자세를 부드럽게 겹쳐 바꾸기
const MOVE = new Set(MOTION);
const SIDE2 = FRONT;   // 다른 면에서 본 작은 그림이 있는 종목: id -> 글자(뒤에서·앞에서·위에서·옆에서)
const IMG_CREDIT = {ek:'그림: Everkinetic (CC BY-SA 4.0)', fe:'사진: free-exercise-db (퍼블릭 도메인)', own:'그림: 머슬 (빨간색 = 힘이 들어가는 곳)'};
function exAnim(e){
  const src = IMG[e.id]; if (!src) return '';
  const x = src === 'own' ? 'svg' : 'jpg';
  const side = SIDE2[e.id];
  const back = side ? `<img class="fr" src="img/ex/${e.id}-f.svg" alt="" loading="lazy"><span class="st ft">${side}</span>` : '';
  if (src === 'own' && MOVE.has(e.id)) return `<div class="exanim${back ? ' two' : ''}" role="img" aria-label="${esc(e.name)} 동작 시연: 시작 자세에서 끝 자세까지 천천히 오가요${back ? `. 오른쪽 작은 그림은 ${side} 본 모습` : ''}">
    <img src="img/ex/${e.id}-m.svg" alt="" loading="lazy">${back}<span class="st">동작 시연 · 천천히 따라 해요</span></div>`;
  return `<div class="exanim${back ? ' two' : ''}" role="img" aria-label="${esc(e.name)} 시작 자세와 끝 자세${back ? `. 오른쪽 작은 그림은 ${side} 본 모습` : ''}">
    <img src="img/ex/${e.id}-a.${x}" alt="" loading="lazy"><img class="b" src="img/ex/${e.id}-b.${x}" alt="" loading="lazy">${back}
    <span class="st s1">① 시작</span><span class="st s2">② 끝</span></div>`;
}
function howBlock(e){
  const D = DESC[e.id];
  return `<div class="exdesc">${exAnim(e)}${D ? `<div class="label">하는 법</div><p>${esc(D.how)}</p><div class="label">요령</div><p>${esc(D.tip)}</p>` : '<p class="sub">이 종목은 설명이 없어요. 영상으로 확인해 보세요.</p>'}<div class="row">${videoLink(e)}${MOTION3D.has(e.id) ? `<button class="btn sm" data-motion="${e.id}">3D 동작 보기</button>` : ''}${POSE_EX.has(e.id) ? `<button class="btn sm" data-posecheck="${e.id}">자세 점검 (시험판)</button>` : ''}</div>${IMG[e.id] ? `<div class="credit">${IMG_CREDIT[IMG[e.id]]}</div>` : ''}</div>`;
}
function openExDetail(id, opt = {}){
  const e = exById(id), last = store.lastFor(id, '9999');
  const chips = list => list.map(g => `<span class="chip">${esc(groupName(g))}${bundleOf(g) ? `<span class="bn" title="${esc(bundleOf(g).join(', '))}">${bundleOf(g).length}개 묶음</span>` : ''}<span class="sub">${esc(regionName(GROUPS[g].r))}</span></span>`).join('');
  const v = varOf(id);
  openModal(`<div class="mtop"><h2>${esc(e.name)}</h2><button class="btn sm ghost" data-close>닫기</button></div>
    ${v ? `<div class="vars" role="group" aria-label="${esc(v.name)} 변형">${varIds(v).map(x => `<button class="chip" data-dvar="${x}" aria-pressed="${x === id}">${esc(VAR[x].label)}${owned(exMap[x]) ? '' : ' <span class="sub">장비 없음</span>'}</button>`).join('')}</div>` : ''}
    <div class="sub">${esc(TYPES[e.type])} · ${esc(equipText(e))}${owned(e) ? '' : ' · 지금 장비로는 어려워요'}</div>
    ${opt.inLog || opt.howFirst ? howBlock(e) : ''}
    ${e.type === 'c' ? '<p class="sub">유산소 종목은 시간과 거리만 기록하고 근육 분석에는 넣지 않아요.</p>' : `
    <div class="exfig" id="xFig">${modelState === 'ready' ? '' : '<span class="sub">근육 그림을 불러오는 중…</span>'}</div>
    <div class="legend"><span><i class="dot" style="background:${HL.p}"></i>주동근</span><span><i class="dot" style="background:${HL.s}"></i>보조근</span></div>
    <div class="label">주동근 (1세트로 계산)</div><div class="musclepick">${chips(e.primary)}</div>
    ${e.secondary.length ? `<div class="label">보조근 (0.5세트로 계산)</div><div class="musclepick">${chips(e.secondary)}</div>` : ''}
    ${(() => { const bs = [...new Set([...e.primary, ...e.secondary])].filter(bundleOf); return bs.length ? `<div class="battach bund">${bs.map(g => `<b>${esc(groupName(g))}</b>${esc(bundleOf(g).join(' · '))}`).join('<br>')}</div>` : ''; })()}`}
    ${opt.inLog || opt.howFirst ? '' : howBlock(e)}
    ${(() => { const L = ladderOf(id); return L ? `<div class="label">운동 단계 (${L.pos + 1}/${L.len})</div><div class="ladder">${L.steps.map(([x, up], i) => `<span class="chip"${i === L.pos ? ' aria-pressed="true"' : ''}>${esc(exById(x).name)} <span class="sub">${up}${exById(x).type === 't' ? '초' : '회'}</span></span>`).join('<span class="sub">→</span>')}</div><p class="sub">맨몸으로 하면 모든 세트를 적힌 만큼 했을 때, 덤벨을 들면 가장 무거운 덤벨(${MAXW.db}kg)로 목표 횟수를 채웠을 때 다음 단계를 제안해요. 다음 단계로 넘어가면 무게가 내려가도 발전으로 쳐요.</p>` : ''; })()}
    ${last ? `<div class="label">최근 기록</div><div class="prev" style="font-size:13px">${esc(fmtMD(parseKey(last.key)))} · ${last.sets.map(s => esc(setText(e, s))).join(' · ')}</div>` : ''}
    <div class="row">${opt.inLog ? '' : '<button class="btn primary" id="xAdd">오늘 기록에 추가</button>'}${last ? '<button class="btn" id="xGrow">성장 그래프</button>' : ''}${e.type === 'c' ? '' : `<button class="btn" id="xSkip">${store.isSkipped(id) ? '추천에 다시 넣기' : '추천에서 빼기'}</button>`}${e.custom ? '<button class="btn danger" id="xDel">이 종목 삭제</button>' : ''}</div>`, p => {
    drawExFig(e, $('#xFig', p));
    $$('[data-dvar]', p).forEach(b => b.onclick = () => openExDetail(b.dataset.dvar, opt));
    const xs = $('#xSkip', p); if (xs) xs.onclick = () => { const off = !store.isSkipped(id); store.setSkip(id, off); render(); openExDetail(id, opt);
      toast(off ? `${e.name}은(는) 추천에서 뺐어요. 직접 골라 기록하는 건 돼요` : `${e.name}을(를) 추천에 다시 넣었어요`); };
    const gb = $('#xGrow', p); if (gb) gb.onclick = () => { ui.growEx = id; ui.growMetric = null; closeModal(); go('grow'); };
    const xa = $('#xAdd', p); if (xa) xa.onclick = () => { ui.logDate = today(); addEntry(id); closeModal(); go('log'); toast(`오늘 기록에 ${e.name} 추가`); };
    const del = $('#xDel', p); if (del) del.onclick = () => confirmBox('종목 삭제', `${esc(e.name)}을(를) 목록에서 지울까요? 이미 한 기록은 남지만 근육 분석에서는 빠져요.`, '지우기', () => {
      store.state.custom = store.state.custom.filter(c => c.id !== id); store.save(); rebuildEx(); renderEx();
    });
  });
}
const HL = {p:'#f08a4b', s:'#f3d27a'};
function drawExFig(e, box){
  if (!box || e.type === 'c' || modelState !== 'ready') return;
  body.paint(g => e.primary.includes(g) ? HL.p : e.secondary.includes(g) ? HL.s : null);
  const back = ['back', 'glute', 'calf'].includes(GROUPS[e.primary[0]] && GROUPS[e.primary[0]].r);
  box.innerHTML = (back ? ['back', 'front'] : ['front', 'back']).map(side =>
    `<figure><img src="${body.snapshot(side)}" alt="${side === 'front' ? '앞' : '뒤'}에서 본 ${esc(e.name)} 사용 근육"><figcaption>${side === 'front' ? '앞' : '뒤'}</figcaption></figure>`).join('');
  // 같은 3D 모형을 쓰므로, 그림을 뽑은 뒤 근육지도 색과 3D 보기 상태를 원래대로 되돌림
  if (stats) body.applyStatus(stats.st, heatOf);
  if (viewer && !$('#viewer').hidden) viewer.restyle();
}

function openCustomForm(name, done){
  const sel = {p:new Set(), s:new Set()};
  const groupsByRegion = REGIONS.map(r => ({r, gs:Object.keys(GROUPS).filter(g => GROUPS[g].r === r.id)})).filter(x => x.gs.length);
  const picker = which => groupsByRegion.map(({r, gs}) => `<div class="grp">${r.name}</div><div class="musclepick">${gs.map(g => `<button type="button" class="chip" data-${which}="${g}" aria-pressed="false">${esc(groupName(g))}</button>`).join('')}</div>`).join('');
  openModal(`<div class="mtop"><h2>종목 직접 추가</h2><button class="btn sm ghost" data-close>닫기</button></div>
    <form id="cf" class="stack">
      <div class="field"><label for="cfName">이름</label><input id="cfName" required value="${esc(name)}" placeholder="예: 덤벨 쓰러스터" autofocus></div>
      <div class="field"><label for="cfType">기록 방식</label><select id="cfType">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
      <div class="field"><span class="label">필요한 장비</span><div class="musclepick">${Object.entries(EQUIP).map(([k, v]) => `<label class="check" style="padding:2px 8px 2px 0"><input type="checkbox" name="eq" value="${k}" ${k === 'bw' ? 'checked' : ''}> ${v}</label>`).join('')}</div></div>
      <div id="cfMus"><div class="field"><span class="label">주동근 (가장 많이 쓰는 근육, 1개 이상)</span>${picker('p')}</div>
      <div class="field" style="margin-top:12px"><span class="label">보조근 (선택)</span>${picker('s')}</div></div>
      <p class="sub" id="cfErr" role="alert"></p>
      <button class="btn primary wide" type="submit">저장</button>
    </form>`, p => {
    $$('[data-p],[data-s]', p).forEach(b => b.onclick = () => {
      const w = b.dataset.p ? 'p' : 's', g = b.dataset.p || b.dataset.s, on = !sel[w].has(g);
      on ? sel[w].add(g) : sel[w].delete(g); b.setAttribute('aria-pressed', on);
    });
    $('#cfType', p).onchange = e => $('#cfMus', p).hidden = e.target.value === 'c';
    $('#cf', p).onsubmit = ev => {
      ev.preventDefault();
      const nm = $('#cfName', p).value.trim(), type = $('#cfType', p).value;
      const equip = $$('input[name=eq]:checked', p).map(x => x.value);
      if (!nm) return $('#cfErr', p).textContent = '이름을 적어주세요.';
      if (type !== 'c' && !sel.p.size) return $('#cfErr', p).textContent = '주동근을 1개 이상 골라주세요.';
      const id = 'custom_' + Date.now().toString(36);
      store.state.custom = store.state.custom || [];
      store.state.custom.push({id, name:nm, type, equip:equip.length ? equip : ['bw'], primary:type === 'c' ? [] : [...sel.p], secondary:type === 'c' ? [] : [...sel.s]});
      store.save(); rebuildEx(); closeModal(); toast(`${nm}을(를) 추가했어요`); done && done(id);
      if (ui.tab === 'log' && $('#modal').hidden) renderLog();
    };
  });
}

/* ================= 설정 ================= */
function renderSet(){
  const s = store.state.settings, W = store.state.workouts;
  $('#view').innerHTML = `
    <h1>설정</h1>
    <section class="card stack"><h2>운동 목표</h2><p class="sub">목표에 따라 근육당 주간 권장 세트가 달라져요.</p>
      ${Object.entries(GOALS).map(([k, g]) => `<label class="check"><input type="radio" name="goal" value="${k}" ${s.goal === k ? 'checked' : ''}><span><b style="font-weight:500">${g.name}</b> <span class="num sub">주 ${g.range[0]}–${g.range[1]}세트</span><br><span class="sub">${g.note}</span></span></label>`).join('')}
    </section>
    <section class="card stack"><h2>집 운동 횟수</h2><p class="sub">이번 주에 이만큼 했고 근육마다 권장 세트도 채웠으면 홈 화면이 “오늘은 쉬어도 돼요”라고 알려줘요. 날 수를 채워도 모자란 근육이 있으면 짧게 채우자고 해요. 사무실 보충은 세지 않아요.</p>
      <div class="seg" role="group" aria-label="주 운동 횟수">${[1, 2, 3, 4, 5].map(n => `<button data-pw="${n}" aria-pressed="${(s.perWeek || 2) === n}">주 ${n}번</button>`).join('')}</div></section>
    <section class="card stack"><h2>무게 올리는 속도</h2><p class="sub">기록 화면의 “오늘 제안”에 써요.</p>
      ${[['slow', '여유있게 (기본)', '같은 무게로 2번 연속 목표 횟수를 채우고, 그 무게를 2주 이상 썼을 때 올려요. 힘줄과 관절에 가장 안전해요.'],
         ['safe', '보통', '같은 무게로 2번 연속 목표 횟수를 채우면 올려요. 종목을 처음 4번 할 때는 1번만 채워도 올려요.'],
         ['fast', '빠르게', '목표 횟수를 1번 채우면 바로 올려요. 운동을 막 시작해 금방 느는 시기에 맞아요.']].map(([k, n, d]) => `<label class="check"><input type="radio" name="prog" value="${k}" ${(s.prog || 'slow') === k ? 'checked' : ''}><span><b style="font-weight:500">${n}</b><br><span class="sub">${d}</span></span></label>`).join('')}
      <p class="sub">무게는 앱이 마음대로 올리지 않아요. 올릴 때가 되면 “오늘 제안”에 ‘올려 보기’ 버튼이 나오고, 누를지는 직접 정해요. 기본은 지금 무게 그대로예요.</p>
      <p class="sub">내 무게를 아직 모를 때: 모든 세트를 목표보다 3회 더 할 수 있으면 가벼운 무게일 수 있어서, 속도 설정과 상관없이 ‘올려 보기’를 보여 줘요.</p>
      <p class="sub">‘쉬웠어요’를 고르면 다음번에 같은 무게로 횟수를 먼저 늘리고, 목표 횟수 위쪽까지 채웠으면 올려 볼지 물어봐요. ‘힘들었어요’는 그대로예요. 통증 표시가 있으면 느낌과 상관없이 올리지 않아요.</p>
      <p class="sub">오래 쉬었을 때: 그 종목을 7일 넘게 안 했으면 그대로, 14일 넘게 안 했으면 한 단계 낮춰서 다시 시작해요.</p>
    </section>
    <section class="card stack"><h2>관절 아끼기</h2>
      <label class="check"><input type="checkbox" id="sLight" ${s.light ? 'checked' : ''}><span><b style="font-weight:500">가볍게 많이</b> <span class="num sub">15–20회</span><br><span class="sub">무거운 무게 대신 가벼운 무게로 횟수를 늘려요. 마지막에 2–3회 더 할 수 있을 정도로 힘들게 하면 근육이 크는 효과는 비슷해요(무게 30~100% 모두). 힘줄·관절이 예민하거나 덤벨이 최대 무게일 때 좋아요. ‘근력 향상’ 목표에는 쓰지 않아요.</span></span></label>
    </section>
    <section class="card stack"><h2>쉬는 시간 타이머</h2>
      <label class="check"><input type="checkbox" id="sRest" ${s.restAuto === false ? '' : 'checked'}><span>오늘 기록에서 세트의 횟수(시간)를 적으면 자동으로 시작</span></label>
      <label class="check"><input type="checkbox" id="sRestShort" ${s.restShort ? 'checked' : ''}><span><b style="font-weight:500">짧게 쉬기</b><br><span class="sub">시간이 없는 날용. 쉬는 시간을 약 1/3 줄이고(최소 30초) 추천 운동 시간도 그만큼 짧게 잡아요. 근력은 1분 미만·이상 쉬어도 효과 차이가 없었어요. 다음 세트 횟수가 많이 떨어지면 꺼 주세요.</span></span></label>
      <p class="sub" style="line-height:1.6">기본 쉬는 시간: 여러 관절을 쓰는 큰 운동(스쿼트·벤치·로우·풀업 등) 2분 · 한 관절 작은 운동(컬·레이즈 등) 1분 15초 · 코어·버티기 45초 · 워밍업 세트 45초.<br>
      여기에 횟수 6회 이하 +30초, 7~9회 +15초, 15회 이상 −15초, 최근 최고 무게 근처 +15초, “여유있게” 모드 +15초를 더해요.<br>
      타이머의 −15 / +15를 누르면 그 종목은 다음부터 그만큼 바꿔서 기억해요. 세트를 연달아 빠르게 적으면(운동 후에 몰아서 적을 때) 타이머는 켜지지 않아요.</p>
      ${Object.keys(s.rest || {}).length ? `<div class="sub">직접 바꾼 종목: ${Object.entries(s.rest).map(([id, v]) => `${esc((exById(id) || {name:id}).name)} ${v > 0 ? '+' : ''}${v}초`).join(', ')}</div><button class="btn sm ghost" id="sRestReset">바꾼 시간 모두 되돌리기</button>` : ''}
    </section>
    <section class="card stack"><h2>쉬어가는 주</h2><p class="sub">6주 연속 꾸준히 운동하면 홈 화면에서 알려줘요. 그 주는 무게와 횟수는 그대로, 세트만 절반으로 제안해요. 언제든 직접 시작할 수도 있어요.</p>
      <button class="btn sm" id="sDeload">${deloadOn(dayKey(today())) ? '이번 주 쉬어가기 취소' : '이번 주를 쉬어가는 주로 하기'}</button></section>
    <section class="card stack"><h2>가진 장비</h2><p class="sub">추천 종목과 "내 장비만" 거르기에 써요. 맨몸 운동은 항상 포함돼요.</p>
      <div class="musclepick">${Object.entries(EQUIP).filter(([k]) => k !== 'bw').map(([k, v]) => `<label class="check" style="padding:4px 10px 4px 0"><input type="checkbox" name="eq" value="${k}" ${s.equip.includes(k) ? 'checked' : ''}> ${v}</label>`).join('')}</div>
    </section>
    <section class="card stack"><h2>추천에서 뺀 종목</h2><p class="sub">오늘의 루틴·추천 운동·부위별 추천에 나오지 않아요. 직접 골라 기록하는 건 그대로 돼요. 추천 목록이나 종목 설명의 “추천에서 빼기”로 뺄 수 있어요.</p>
      ${(() => { const L = (store.state.skip || []).filter(x => x && x.off); return L.length ? `<div class="contrib">${L.map(x => `<div><span>${esc((exById(x.id) || {name:x.id}).name)}${x.at ? ` <span class="num sub">${esc(fmtMD(parseKey(x.at)))}부터</span>` : ''}</span><button class="btn sm ghost" data-skipback="${esc(x.id)}">다시 넣기</button></div>`).join('')}</div>` : '<p class="sub">뺀 종목이 없어요.</p>'; })()}
    </section>
    <section class="card stack"><h2>루틴</h2><p class="sub">저장한 루틴 ${store.state.routines.length}개. 기록 화면의 “루틴 불러오기”로도 열 수 있어요.</p>
      <div class="row"><button class="btn sm" id="sRout">루틴 관리</button></div></section>
    <section class="card stack"><h2>근육별 목표</h2>
      <p class="sub">근육 지도에서 근육을 누르면 그 근육의 주간 목표 세트를 바꿀 수 있어요. 바꾸지 않은 근육은 운동 목표의 기본값을 써요.</p>
      ${Object.keys(s.targets || {}).length ? `<div class="contrib">${Object.entries(s.targets).map(([g, [a, b]]) => `<div><span>${esc(groupName(g))} <span class="num sub">주 ${a}–${b}세트</span></span><button class="btn sm ghost" data-tdel="${g}">기본값으로</button></div>`).join('')}</div>` : '<p class="sub">직접 정한 근육이 없어요.</p>'}
    </section>
    <section class="card stack" id="syncSec">${syncSection()}</section>
    <section class="card stack"><h2>기록 백업</h2>
      <p class="sub">${sync.config() ? '동기화 중이라도 가끔 백업해 두면 더 안전해요.' : '기록은 이 브라우저에만 저장돼요. 휴대폰과 PC는 따로예요. 가끔 백업해 두세요.'}</p>
      <div class="statline"><span>기록한 날 <b>${Object.keys(W).length}</b>일</span><span>직접 추가한 종목 <b>${(store.state.custom || []).length}</b>개</span></div>
      ${store.canSave ? '' : '<p class="sub" style="color:var(--danger)">이 브라우저에서는 저장이 막혀 있어요. 백업 텍스트로 옮겨 두세요.</p>'}
      <div class="row"><button class="btn sm" id="bExp">백업 텍스트 만들기</button><button class="btn sm" id="bImp">백업 가져오기</button></div>
      <div id="bArea"></div>
    </section>
    <section class="card stack"><h2>기록 지우기</h2>
      <div class="row">${store.state.sample ? '<button class="btn sm" id="rSample">예시 기록 지우기</button>' : ''}<button class="btn sm danger" id="rAll">모든 기록 지우기</button></div>
    </section>
    <p class="sub">근육 모형: <a href="https://github.com/kalibismail/gymmetry-muscle-model" target="_blank" rel="noopener" style="color:var(--mute)">Gymmetry muscle model</a> (Z-Anatomy · BodyParts3D 기반), <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener" style="color:var(--mute)">CC BY-SA 4.0</a><br>뼈 모형: BodyParts3D, © The Database Center for Life Science, <a href="https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en" target="_blank" rel="noopener" style="color:var(--mute)">CC BY-SA 2.1 JP</a> (<a href="https://github.com/organui/skeleton-3d" target="_blank" rel="noopener" style="color:var(--mute)">OrganUI</a> 간소화본, 크기·위치 맞춤)</p>
    <p class="sub">자세 점검 관절 찾기: <a href="https://github.com/google-ai-edge/mediapipe" target="_blank" rel="noopener" style="color:var(--mute)">MediaPipe</a> (Google), <a href="lib/mediapipe/LICENSE" target="_blank" rel="noopener" style="color:var(--mute)">Apache 2.0</a></p>`;
  $$('input[name=goal]').forEach(r => r.onchange = () => { s.goal = r.value; store.save(); toast(`목표: ${GOALS[r.value].name}`); });
  $$('input[name=eq]').forEach(c => c.onchange = () => { s.equip = $$('input[name=eq]:checked').map(x => x.value); store.save(); });
  $('#sRout').onclick = openRoutines;
  $$('[data-skipback]').forEach(b => b.onclick = () => { const x = exById(b.dataset.skipback); store.setSkip(b.dataset.skipback, false); renderSet(); toast(`${x ? x.name : '그 종목'}을(를) 추천에 다시 넣었어요`); });
  $$('[data-pw]').forEach(b => b.onclick = () => { s.perWeek = +b.dataset.pw; store.save(); renderSet(); toast(`집 운동 목표: 주 ${b.dataset.pw}번`); });
  $('#sDeload').onclick = () => { const wk = dayKey(weekStart(today())), on = deloadOn(wk);
    s.deload = on ? (s.deload || []).filter(x => x !== wk) : [...(s.deload || []), wk]; store.save(); renderSet(); toast(on ? '쉬어가는 주를 취소했어요' : '이번 주는 쉬어가는 주예요'); };
  $('#sLight').onchange = e => { s.light = e.target.checked; store.save(); toast(e.target.checked ? '가벼운 무게로 15–20회를 제안할게요' : '원래 횟수 범위로 제안할게요'); };
  $('#sRestShort').onchange = e => { s.restShort = e.target.checked; store.save(); toast(e.target.checked ? '쉬는 시간을 짧게 잡을게요' : '쉬는 시간을 원래대로 잡을게요'); };
  $('#sRest').onchange = e => { s.restAuto = e.target.checked; store.save(); toast(e.target.checked ? '쉬는 시간 타이머를 켰어요' : '쉬는 시간 타이머를 껐어요'); };
  { const rr = $('#sRestReset'); if (rr) rr.onclick = () => { delete s.rest; store.save(); renderSet(); toast('쉬는 시간을 기본값으로 되돌렸어요'); }; }
  $$('input[name=prog]').forEach(r => r.onchange = () => { s.prog = r.value; store.save(); toast({slow:'무게를 여유있게 올려요', safe:'무게를 보통 속도로 올려요', fast:'무게를 빠르게 올려요'}[r.value]); });
  $$('[data-tdel]').forEach(b => b.onclick = () => { delete s.targets[b.dataset.tdel]; store.save(); renderSet(); });
  $('#bExp').onclick = () => {
    $('#bArea').innerHTML = `<textarea id="bTxt" readonly aria-label="백업 텍스트"></textarea><button class="btn sm" id="bCopy">복사하기</button><p class="sub">복사해서 메모장이나 카톡 "나와의 채팅"에 붙여 두세요.</p>`;
    $('#bTxt').value = store.exportText();
    $('#bCopy').onclick = () => {
      const t = $('#bTxt');
      Promise.resolve().then(() => navigator.clipboard.writeText(t.value)).then(() => toast('복사했어요'))
        .catch(() => { t.focus(); t.select(); toast('글자가 선택됐어요. 길게 눌러 복사하세요'); });
    };
  };
  $('#bImp').onclick = () => {
    $('#bArea').innerHTML = `<textarea id="bIn" placeholder="백업 텍스트를 붙여넣으세요" aria-label="가져올 백업 텍스트"></textarea>
      <div class="row"><label class="btn sm">파일에서 열기<input type="file" id="bFile" accept=".txt,.json,text/plain,application/json" hidden></label><button class="btn sm primary" id="bGo">가져오기</button></div><p class="sub" id="bErr" role="alert"></p>`;
    $('#bFile').onchange = e => { const f = e.target.files[0]; if (f) f.text().then(t => $('#bIn').value = t); };
    $('#bGo').onclick = () => {
      const t = $('#bIn').value.trim(); if (!t) return $('#bErr').textContent = '백업 텍스트를 붙여넣어 주세요.';
      try { JSON.parse(t); } catch(e){ return $('#bErr').textContent = '백업 텍스트가 아니에요. 처음부터 끝까지 다 복사했는지 확인해 주세요.'; }
      confirmBox('백업 가져오기', '지금 이 브라우저의 기록을 백업 내용으로 바꿔요. 지금 기록은 사라져요.', '바꾸기', () => {
        try { store.importText(t); rebuildEx(); toast('백업을 가져왔어요'); renderSet(); }
        catch(e){ toast(e.message || '가져오지 못했어요'); }
      });
    };
  };
  bindSync();
  const rs = $('#rSample'); if (rs) rs.onclick = () => confirmBox('예시 기록 지우기', '예시로 넣은 기록만 지워요. 직접 입력하거나 고친 기록은 남아요.', '지우기', () => { store.removeSample(); toast('예시 기록을 지웠어요'); renderSet(); });
  $('#rAll').onclick = () => confirmBox('모든 기록 지우기', '모든 운동 기록과 직접 추가한 종목을 지워요. 되돌릴 수 없어요. 먼저 백업해 두세요.', '모두 지우기', () => { store.resetAll(); rebuildEx(); toast('모든 기록을 지웠어요'); renderSet(); });
}

/* ---------- 동기화 설정 ---------- */
function syncLine(){
  const S = sync.status, t = S.at ? new Date(S.at) : null;
  const when = t ? `${sameDay(t, today()) ? '오늘' : fmtMD(t)} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}` : '';
  if (S.state === 'busy') return '동기화하는 중…';
  if (S.state === 'wait') return '바뀐 내용을 곧 올려요…';
  if (S.state === 'err') return `<span style="color:var(--danger)">${esc(S.msg)}</span>${when ? ` · 마지막 성공 ${when}` : ''}`;
  return when ? `마지막 동기화 ${when}` : '';
}
function syncSection(){
  const c = sync.config();
  if (c) return `<h2>휴대폰·PC 동기화</h2>
    <p class="sub">GitHub 저장소 <b>${esc(c.owner)}/${esc(c.repo)}</b>에 저장하고 있어요. 고치면 3초 뒤 자동으로 올리고, 앱을 다시 열 때 받아 와요.</p>
    <p class="sub" id="syncSt" role="status">${syncLine()}</p>
    <div class="row"><button class="btn sm primary" id="syNow">지금 동기화</button><button class="btn sm ghost" id="syOff">연결 끊기</button></div>
    <p class="sub" style="line-height:1.6">🎙 음성 기록: 듀엣 같은 비서가 이 저장소의 <b>inbox</b> 폴더에 기록 파일을 만들어 두면, 앱을 열 때 확인 카드로 보여 주고 ‘기록하기’를 누르면 넣어요. 만드는 방법은 저장소의 <b>VOICE.md</b>에 있어요. 비서에게 줄 토큰은 이 저장소의 Contents 쓰기만 되게 따로 만들어 주세요.</p>`;
  return `<h2>휴대폰·PC 동기화</h2>
    <p class="sub" style="line-height:1.6">내 GitHub의 <b>비공개 저장소</b>에 기록을 저장해서 휴대폰과 PC에서 같이 봐요. 기기마다 한 번씩 아래 세 칸을 채우면 돼요.</p>
    <label class="stack" style="gap:4px"><span class="sub">GitHub 아이디</span><input id="syOwner" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="예: myname"></label>
    <label class="stack" style="gap:4px"><span class="sub">기록 저장소 이름</span><input id="syRepo" autocapitalize="off" spellcheck="false" value="muscle-data"></label>
    <label class="stack" style="gap:4px"><span class="sub">열쇠 (토큰, github_pat_로 시작)</span><input id="syTok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label>
    <p class="sub" id="syErr" role="alert" style="color:var(--danger)"></p>
    <button class="btn primary" id="syGo">연결하기</button>
    <p class="sub">열쇠는 이 기기에만 저장되고 기록 저장소 하나만 열 수 있어요.</p>`;
}
function bindSync(){
  const now = $('#syNow'); if (now) now.onclick = () => sync.syncNow();
  const off = $('#syOff'); if (off) off.onclick = () => confirmBox('연결 끊기', '이 기기에서 동기화를 멈춰요. 기록은 이 기기와 GitHub 양쪽에 그대로 남아요.', '끊기', () => { sync.disconnect(); renderSet(); toast('동기화를 껐어요'); }, false);
  const go = $('#syGo'); if (go) go.onclick = async () => {
    const c = {owner:$('#syOwner').value.trim().replace(/^@/, ''), repo:$('#syRepo').value.trim(), token:$('#syTok').value.trim()};
    const err = $('#syErr');
    if (!c.owner || !c.repo || !c.token) return err.textContent = '세 칸을 모두 채워 주세요.';
    go.disabled = true; go.textContent = '확인하는 중…'; err.textContent = '';
    try {
      const r = await sync.test(c);
      if (!r.private) throw new Error('이 저장소는 공개 상태예요. 기록이 다른 사람에게 보일 수 있어서, 비공개(Private) 저장소로 해 주세요.');
      sync.setConfig(c); await sync.syncNow(); renderSet();
      toast(sync.status.state === 'ok' ? '연결했어요. 이제 자동으로 맞춰져요' : '연결은 됐지만 동기화에 실패했어요');
    } catch(e){ err.textContent = e.message; go.disabled = false; go.textContent = '연결하기'; }
  };
}

/* ---------- 시작 ---------- */
rebuildEx();
render();
modelState = 'loading';
body.load().then(() => { modelState = 'ready'; if (ui.tab === 'home') drawMap(); })
  .catch(err => { console.error(err); modelState = 'error'; if (ui.tab === 'home') drawMap(); });
sync.init({
  onChange:() => { rebuildEx(); const a = document.activeElement; if (!(a && a.matches('input, textarea') && ui.tab === 'log')) render(); },
  onStatus:() => { const el = $('#syncSt'); if (el) el.innerHTML = syncLine(); },
});
window.muscleApp = {store, exMap:() => exMap, ui, sync, checkInbox};
// 음성 기록: 앱을 열 때, 다시 볼 때, 열어 둔 동안 1분마다 확인
setTimeout(checkInbox, 1500);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkInbox(); });
setInterval(() => { if (document.visibilityState === 'visible') checkInbox(); }, 60000);
