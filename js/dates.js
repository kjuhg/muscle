// 날짜 도우미 (모두 기기의 현지 시간 기준)
const pad = n => String(n).padStart(2, '0');
export const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const sameDay = (a, b) => dayKey(a) === dayKey(b);
export const WD = ['일', '월', '화', '수', '목', '금', '토'];
export const fmtMD = d => `${d.getMonth() + 1}월 ${d.getDate()}일`;
export const fmtFull = d => `${fmtMD(d)} (${WD[d.getDay()]})`;
export const weekStart = d => addDays(d, -((d.getDay() + 6) % 7));
