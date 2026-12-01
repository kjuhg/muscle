// 근육 분석: 기간별 근육 세트 수 계산과 상태 판단
import {GOALS, GROUPS, REGIONS} from './data-muscles.js';
import {dayKey, addDays, weekStart, fmtMD, fmtFull, sameDay, today} from './dates.js';

// 1일 = 주간 권장 ÷ 2 (주 2회 기준), 1주 = 주간 권장, 1달 = 주간 권장 × (그 달 일수 ÷ 7)
export function periodRange(period, anchor){
  const a = new Date(anchor); a.setHours(0, 0, 0, 0);
  if (period === 'day'){
    return {start:a, end:a, factor:.5, label:sameDay(a, today()) ? `오늘 · ${fmtFull(a)}` : fmtFull(a)};
  }
  if (period === 'week'){
    const s = weekStart(a), e = addDays(s, 6);
    return {start:s, end:e, factor:1, label:`${fmtMD(s)} – ${fmtMD(e)}`};
  }
  const s = new Date(a.getFullYear(), a.getMonth(), 1), e = new Date(a.getFullYear(), a.getMonth() + 1, 0);
  return {start:s, end:e, factor:e.getDate() / 7, label:`${a.getFullYear()}년 ${a.getMonth() + 1}월`};
}

export function targetRange(goal, factor){
  const [mn, mx] = (GOALS[goal] || GOALS.hypertrophy).range;
  return [Math.max(1, Math.round(mn * factor)), Math.max(1, Math.round(mx * factor))];
}

export function statusOf(n, [mn, mx]){
  if (!n) return 'none';
  if (n < mn) return 'low';
  if (n <= mx) return 'ok';
  return 'high';
}

export function validSet(ex, s){
  if (!s || s.wu) return false; // 워밍업 세트는 계산에서 뺌
  if (ex.type === 'wr' || ex.type === 'r') return +s.r > 0;
  if (ex.type === 't') return +s.t > 0;
  return +s.t > 0 || +s.d > 0;
}

// 주동근 1세트, 보조근 0.5세트
export function compute(state, exById, start, end){
  const sk = dayKey(start), ek = dayKey(end);
  const sets = {}, contrib = {};
  let days = 0, cardioMin = 0, cardioKm = 0, total = 0;
  Object.entries(state.workouts).forEach(([k, d]) => {
    if (k < sk || k > ek) return;
    let any = false;
    d.entries.forEach(en => {
      const ex = exById(en.ex); if (!ex) return;
      const valid = en.sets.filter(s => validSet(ex, s));
      if (!valid.length) return;
      any = true;
      if (ex.type === 'c'){ valid.forEach(s => { cardioMin += +s.t || 0; cardioKm += +s.d || 0; }); return; }
      const n = valid.length; total += n;
      const add = (g, w) => {
        sets[g] = (sets[g] || 0) + n * w;
        (contrib[g] = contrib[g] || {})[ex.id] = (contrib[g][ex.id] || 0) + n * w;
      };
      ex.primary.forEach(g => add(g, 1));
      ex.secondary.forEach(g => add(g, .5));
    });
    if (any) days++;
  });
  return {sets, contrib, days, cardioMin, cardioKm, total};
}

// 부위 상태: 그 부위 주요 근육의 평균 세트
export function regionSets(sets, regionId){
  let keys = Object.keys(GROUPS).filter(g => GROUPS[g].r === regionId && GROUPS[g].core);
  if (!keys.length) keys = Object.keys(GROUPS).filter(g => GROUPS[g].r === regionId);
  return keys.reduce((a, g) => a + (sets[g] || 0), 0) / keys.length;
}

export const fmtSets = n => (Math.round(n * 10) / 10).toString();
export {REGIONS};

// 근육별 목표: 설정에 직접 정한 값이 있으면 그것, 없으면 운동 목표 기본값 (주간 기준)
export function weeklyRange(settings, g){
  const t = settings.targets && settings.targets[g];
  return t || (GOALS[settings.goal] || GOALS.hypertrophy).range;
}
export function groupRange(settings, g, factor){
  const [mn, mx] = weeklyRange(settings, g);
  return [Math.max(1, Math.round(mn * factor)), Math.max(1, Math.round(mx * factor))];
}
export function regionRange(settings, regionId, factor){
  let keys = Object.keys(GROUPS).filter(g => GROUPS[g].r === regionId && GROUPS[g].core);
  if (!keys.length) keys = Object.keys(GROUPS).filter(g => GROUPS[g].r === regionId);
  const rs = keys.map(g => weeklyRange(settings, g));
  const avg = i => rs.reduce((a, r) => a + r[i], 0) / rs.length;
  return [Math.max(1, Math.round(avg(0) * factor)), Math.max(1, Math.round(avg(1) * factor))];
}

// 밸런스 비교: 서로 반대로 움직이는 근육 짝
export const PAIRS = [
  {a:{name:'가슴', gs:['pec_major_upper', 'pec_major_lower']}, b:{name:'등', gs:['upper_lats', 'lower_lats', 'rhomboids', 'mid_traps']}},
  {a:{name:'삼각근 전면', gs:['anterior_delt']}, b:{name:'삼각근 후면', gs:['posterior_delt']}},
  {a:{name:'이두', gs:['biceps']}, b:{name:'삼두', gs:['triceps_long', 'triceps_lateral']}},
  {a:{name:'대퇴사두', gs:['rectus_femoris', 'vastus_group']}, b:{name:'햄스트링', gs:['lateral_hamstrings', 'medial_hamstrings']}},
  {a:{name:'복근', gs:['rectus_abdominis', 'obliques']}, b:{name:'척추기립근', gs:['erector_spinae']}},
];
export function balance(sets, goal){
  const thr = goal === 'balance' ? .8 : .67;
  const avg = gs => gs.reduce((a, g) => a + (sets[g] || 0), 0) / gs.length;
  return PAIRS.map(p => {
    const va = avg(p.a.gs), vb = avg(p.b.gs), hi = Math.max(va, vb), lo = Math.min(va, vb);
    const ratio = hi ? lo / hi : 1;
    const state = hi < 1 ? 'none' : ratio >= thr ? 'ok' : 'off';
    const weak = va < vb ? p.a : p.b;
    return {...p, va, vb, ratio, state, weak};
  });
}
