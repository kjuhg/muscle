// 기록 저장 (1단계: 이 브라우저에 저장)
import {HOME_EQUIP} from './data-muscles.js';
import {dayKey} from './dates.js';

const KEY = 'muscle.v1';
const fresh = () => ({v:1, workouts:{}, custom:[], routines:[], injuries:[], skip:[], settings:{goal:'hypertrophy', equip:[...HOME_EQUIP], targets:{}}});

function load(){
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.workouts) return {...fresh(), ...s, settings:{...fresh().settings, ...(s.settings || {})}};
  } catch(e){}
  return fresh();
}
export let state = load();
export let canSave = true;

// ---- 동기화용 변경 시각 기록: 날짜별 기록, 지운 날짜, 설정·루틴·직접 추가 종목
// state._m = {d:{날짜:시각}, del:{날짜:시각}, s, r, c}
const emptyMeta = () => ({d:{}, del:{}, s:0, r:0, c:0});
function snapOf(s){
  const o = {d:{}, s:JSON.stringify(s.settings), r:JSON.stringify(s.routines), c:JSON.stringify(s.custom)};
  for (const k in s.workouts) o.d[k] = JSON.stringify(s.workouts[k]);
  return o;
}
let snap = snapOf(state);
function stamp(){
  const m = state._m = Object.assign(emptyMeta(), state._m || {});
  const now = Date.now(), cur = snapOf(state);
  for (const k in cur.d) if (cur.d[k] !== snap.d[k]){ m.d[k] = now; delete m.del[k]; }
  for (const k in snap.d) if (!(k in cur.d)){ m.del[k] = now; delete m.d[k]; }
  if (cur.s !== snap.s) m.s = now;
  if (cur.r !== snap.r) m.r = now;
  if (cur.c !== snap.c) m.c = now;
  snap = cur;
}
const listeners = [];
export function onSave(fn){ listeners.push(fn); }

export function save(){
  stamp();
  try { localStorage.setItem(KEY, JSON.stringify(state)); canSave = true; }
  catch(e){ canSave = false; }
  listeners.forEach(fn => fn());
}

// 두 기록 합치기: 날짜마다, 그리고 설정·루틴·종목마다 더 나중에 고친 쪽을 씀
export function merge(L, R){
  const lm = Object.assign(emptyMeta(), L._m || {}), rm = Object.assign(emptyMeta(), R._m || {});
  const out = {...fresh(), ...R, ...L, workouts:{}, _m:emptyMeta()};
  const LW = L.workouts || {}, RW = R.workouts || {};
  const keys = new Set([...Object.keys(LW), ...Object.keys(RW), ...Object.keys(lm.del), ...Object.keys(rm.del)]);
  keys.forEach(k => {
    // 후보: [시각, 종류(2=로컬 기록, 1=원격 기록, 0=지움), 값]
    const c = [];
    if (LW[k]) c.push([lm.d[k] || 0, 2, LW[k]]);
    if (RW[k]) c.push([rm.d[k] || 0, 1, RW[k]]);
    if (lm.del[k]) c.push([lm.del[k], 0]);
    if (rm.del[k]) c.push([rm.del[k], 0]);
    c.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    const [t, kind, v] = c[0];
    if (kind) { out.workouts[k] = v; if (t) out._m.d[k] = t; }
    else out._m.del[k] = t;
  });
  const pick = (f, mk) => { const r = (rm[mk] || 0) > (lm[mk] || 0); out[f] = r ? R[f] : L[f]; out._m[mk] = Math.max(lm[mk] || 0, rm[mk] || 0); };
  pick('settings', 's'); pick('routines', 'r'); pick('custom', 'c');
  out.injuries = mergeInjuries(L.injuries, R.injuries);
  out.skip = mergeSkip(L.skip, R.skip);
  out.settings = {...fresh().settings, ...(out.settings || {})};
  out.routines = out.routines || []; out.custom = out.custom || [];
  return out;
}
// 부상 목록 합치기: 부상마다(id) 더 나중에 고친 쪽(u)을 씀. 지운 부상은 {id, del:true, u}로 남겨서 되살아나지 않게 해요
function mergeInjuries(A, B){
  const m = new Map();
  [...(Array.isArray(A) ? A : []), ...(Array.isArray(B) ? B : [])].forEach(x => {
    if (!x || !x.id) return;
    const o = m.get(x.id); if (!o || (x.u || 0) > (o.u || 0)) m.set(x.id, x);
  });
  const key = x => `${x.start || ''}|${x.id}`;   // 늘 같은 순서로 (기기끼리 순서만 달라서 계속 다시 올리는 일이 없게)
  return [...m.values()].sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
}
// 추천에서 뺀 종목 합치기: 종목마다(id) 더 나중에 바꾼 쪽(u)을 씀. 다시 넣으면 {id, off:false, u}로 남겨서 다른 기기에서 다시 빠지지 않게 해요
function mergeSkip(A, B){
  const m = new Map();
  [...(Array.isArray(A) ? A : []), ...(Array.isArray(B) ? B : [])].forEach(x => {
    if (!x || !x.id) return;
    const o = m.get(x.id); if (!o || (x.u || 0) > (o.u || 0)) m.set(x.id, x);
  });
  return [...m.values()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
// ---- 추천에서 뺀 종목: {id, off:true|false, u, at:'YYYY-MM-DD'} — 직접 고르는 건 그대로 돼요
export const skippedIds = () => (state.skip || []).filter(x => x && x.off).map(x => x.id);
export const isSkipped = id => (state.skip || []).some(x => x && x.id === id && x.off);
export function setSkip(id, off){
  const at = off ? dayKey(new Date()) : undefined;
  state.skip = (state.skip || []).filter(y => y && y.id !== id);
  state.skip.push(off ? {id, off:true, at, u:Date.now()} : {id, off:false, u:Date.now()});
  save();
}

// ---- 부상 (운동 기록과 따로): {id, part, side:'L'|'R'|'B'|'', start, cause:'ex'|'daily', note, status:'on'|'healed', end, u}
export const injuries = () => (state.injuries || []).filter(x => x && !x.del);
export function putInjury(x){
  state.injuries = (state.injuries || []).filter(y => y && y.id !== x.id);
  state.injuries.push({...x, u:Date.now()});
  save();
}
export function removeInjury(id){
  state.injuries = (state.injuries || []).filter(y => y && y.id !== id);
  state.injuries.push({id, del:true, u:Date.now()});
  save();
}

// 합친 결과를 그대로 받아들이기 (변경 시각을 새로 찍지 않음)
export function adopt(s){
  state = s; snap = snapOf(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); canSave = true; } catch(e){ canSave = false; }
}

export function day(key, create){
  if (!state.workouts[key] && create) state.workouts[key] = {entries:[]};
  return state.workouts[key] || {entries:[]};
}
export function cleanDay(key){
  const d = state.workouts[key];
  if (d && !d.entries.length && !d.morning) delete state.workouts[key];   // 아침 스트레칭만 한 날은 남김
}

// 같은 종목의 가장 최근 기록 (오늘 이전)
export function lastFor(exId, beforeKey){
  const keys = Object.keys(state.workouts).filter(k => k < beforeKey).sort().reverse();
  for (const k of keys){
    const e = state.workouts[k].entries.find(x => x.ex === exId);
    if (e && e.sets.length) return {key:k, sets:e.sets, pain:e.pain || [], feel:e.feel};
  }
  return null;
}
export function recentExercises(limit = 10){
  const seen = [];
  Object.keys(state.workouts).sort().reverse().forEach(k => state.workouts[k].entries.forEach(e => {
    if (!seen.includes(e.ex)) seen.push(e.ex);
  }));
  return seen.slice(0, limit);
}

export const routineById = id => state.routines.find(r => r.id === id);
export const clone = o => JSON.parse(JSON.stringify(o));

export function exportText(){ return JSON.stringify(state); }
export function importText(text){
  const s = JSON.parse(text);
  if (!s || typeof s !== 'object' || typeof s.workouts !== 'object') throw new Error('머슬 백업 형식이 아니에요');
  state = {...fresh(), ...s, settings:{...fresh().settings, ...(s.settings || {})}};
  save();
}
export function resetAll(){
  const gone = injuries().map(x => ({id:x.id, del:true, u:Date.now()}));   // 다른 기기에서 되살아나지 않게
  const back = skippedIds().map(id => ({id, off:false, u:Date.now()}));
  state = fresh(); state.injuries = gone; state.skip = back; save();
}
export function removeSample(){
  Object.keys(state.workouts).forEach(k => { if (state.workouts[k].sample) delete state.workouts[k]; });
  state.routines = state.routines.filter(r => !r.sample);
  state.sample = false; save();
}

// 예시 기록: 지난 3주 홈트 루틴
export function seedSample(){
  const A = [['pushup',3,0,15],['db_shoulder_press',3,12,10],['db_row',3,14,10],['db_curl',3,10,12],['db_overhead_ext',3,10,12],['plank',3,0,0,60]];
  const B = [['goblet_squat',4,20,12],['bulgarian_split',3,10,10],['db_rdl',3,16,10],['hip_bridge',3,0,15],['standing_calf',3,16,15]];
  const C = [['pullup',4,0,6],['db_bent_row',3,14,10],['db_lateral_raise',3,6,15],['db_rear_delt_fly',3,6,15],['hammer_curl',3,10,10],['leg_raise',3,0,12]];
  const RUN = [['running',1,0,0,30,5]];
  const plan = {1:A, 2:RUN, 3:B, 5:C, 6:A};
  const mk = list => list.map(([ex, n, w, r, t, dist]) => ({ex, sets:Array.from({length:n}, () => {
    const s = {};
    if (w) s.w = w; if (r) s.r = r; if (t) s.t = t; if (dist) s.d = dist;
    return s;
  })}));
  const rid = {};
  [['A', '상체 A (예시)', A], ['B', '하체 (예시)', B], ['C', '등·어깨 C (예시)', C]].forEach(([k, name, list]) => {
    const old = state.routines.find(r => r.name === name);
    if (old){ rid[k] = old.id; return; }
    rid[k] = 'r_sample_' + k;
    state.routines.push({id:rid[k], name, items:mk(list), sample:true});
  });
  const ridOf = {1:rid.A, 3:rid.B, 5:rid.C, 6:rid.A};
  const today = new Date(); today.setHours(0,0,0,0);
  for (let i = 20; i >= 0; i--){
    const d = new Date(today); d.setDate(d.getDate() - i);
    const p = plan[d.getDay()]; const k = dayKey(d);
    if (!p || state.workouts[k]) continue;
    const wk = Math.floor((20 - i) / 7);
    const entries = mk(p);
    entries.forEach(e => e.sets.forEach(s => { if (s.w >= 10) s.w += wk * 2; else if (s.r && !s.w) s.r += wk * 2; }));
    state.workouts[k] = {sample:true, entries};
    if (ridOf[d.getDay()]) state.workouts[k].routine = {id:ridOf[d.getDay()], ack:true};
  }
  state.sample = true; save();
}
