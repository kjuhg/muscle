// 음성 기록: 말한 종목 이름을 앱 종목과 맞추고, 세트 값을 종목 입력 방식에 맞게 바꿔요.
// 정확히 하나로 정해지지 않으면 후보를 보여 주고 직접 고르게 해요 (멋대로 고르지 않음).

// 자주 줄여 부르는 이름 → 후보 종목들
const ALIAS = {
  '로우':['db_row', 'db_row_wide', 'db_bent_row'], '덤벨로우':['db_row', 'db_row_wide', 'db_bent_row'],
  '스쿼트':['bw_squat', 'goblet_squat', 'db_squat'], '팔굽혀펴기':['pushup', 'knee_pushup'], '푸쉬업':['pushup'],
  '레터럴':['db_lateral_raise'], '사레레':['db_lateral_raise'], '사이드레터럴':['db_lateral_raise'], '레터럴레이즈':['db_lateral_raise'], '사이드라잉':['side_lying_lateral'], '누워서레터럴':['side_lying_lateral'],
  '턱걸이':['pullup', 'chinup'], '매달리기':['dead_hang'], '데드행':['dead_hang'], '카프':['standing_calf', 'single_calf'], '카프레이즈':['standing_calf', 'single_calf'],
  '브릿지':['hip_bridge', 'single_leg_bridge'], '힙브릿지':['hip_bridge'], '컬':['db_curl', 'hammer_curl'], '덤벨컬':['db_curl'], '이두컬':['db_curl'],
  '숄더프레스':['db_shoulder_press'], '런지':['reverse_lunge', 'db_lunge'], '윗몸일으키기':['situp', 'crunch'],
};
export const norm = s => String(s || '').toLowerCase().replace(/[\s()·,./\-_]/g, '').replace(/킬로|키로|kg/g, '');
function bigrams(s){ const out = []; for (let i = 0; i < s.length - 1; i++) out.push(s.slice(i, i + 2)); return out; }
function dice(a, b){
  const A = bigrams(a), B = bigrams(b); if (!A.length || !B.length) return a === b ? 1 : 0;
  let hit = 0; const pool = [...B]; A.forEach(x => { const i = pool.indexOf(x); if (i >= 0){ hit++; pool.splice(i, 1); } });
  return 2 * hit / (A.length + B.length);
}
// all: 종목 목록, recent: 최근 한 종목 id(최근 순), VAR: 변형 정보
// 돌려줌: {id} 정해짐 / {cands:[id...]} 골라야 함 / {cands:[]} 없음
export function match(name, all, recent = [], VAR = {}){
  const q = norm(name); if (!q) return {cands:[]};
  const label = e => VAR[e.id] ? norm(VAR[e.id].name + VAR[e.id].label) : '';
  const exact = all.filter(e => norm(e.name) === q || norm(e.id) === q);
  if (exact.length === 1) return {id:exact[0].id};
  const score = {};
  const put = (id, v) => { score[id] = Math.max(score[id] || 0, v); };
  (ALIAS[q] || []).forEach(id => put(id, .9));
  all.forEach(e => {
    const n = norm(e.name), l = label(e);
    // 짧은 이름(‘걷기’)이 긴 말(‘물구나무 걷기’) 안에 들어 있는 것만으로는 후보로 보지 않음
    if (n.includes(q) || (q.includes(n) && n.length >= Math.max(3, q.length / 2))) put(e.id, .7 + .2 * Math.min(q.length, n.length) / Math.max(q.length, n.length));
    if (l && (l.includes(q) || q.includes(l))) put(e.id, .7);
    const d = Math.max(dice(q, n), l ? dice(q, l) : 0); if (d >= .5) put(e.id, d * .8);
  });
  const ids = new Set(all.map(e => e.id));
  const rank = id => score[id] + (recent.includes(id) ? .3 - recent.indexOf(id) * .005 : 0);
  const cands = Object.keys(score).filter(id => ids.has(id)).sort((a, b) => rank(b) - rank(a)).slice(0, 4);
  return {cands};
}
// 말한 세트 → 종목 입력 방식에 맞게 ({w,r} / {r} / {t}). 숫자가 아닌 건 버림
export function toSets(ex, sets){
  const num = v => { const n = parseFloat(v); return isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : null; };
  return (Array.isArray(sets) ? sets : []).map(s => {
    const w = num(s.w), r = num(s.r), t = num(s.t);
    if (ex.type === 't') return t != null ? {t} : r != null ? {t:r} : null;
    if (ex.type === 'wr') return r != null ? (w != null ? {w, r} : {r}) : null;
    if (ex.type === 'r') return r != null ? (w ? {r, w} : {r}) : null;
    if (ex.type === 'c'){ const o = {}; if (t != null) o.t = t; const d = num(s.d); if (d != null) o.d = d; return Object.keys(o).length ? o : null; }
    return null;
  }).filter(Boolean);
}
