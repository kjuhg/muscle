// 휴대폰·PC 동기화: 내 GitHub 비공개 저장소의 data.json 파일에 기록을 저장
import * as store from './store.js';

const CFG = 'muscle.sync', FILE = 'data.json';
export const status = {state:'off', msg:'', at:0};
let onChange = () => {}, onStatus = () => {}, timer = 0, busy = false, again = false;

export function config(){ try { return JSON.parse(localStorage.getItem(CFG)); } catch(e){ return null; } }
export function setConfig(c){ localStorage.setItem(CFG, JSON.stringify(c)); }
export function disconnect(){ localStorage.removeItem(CFG); set('off', ''); }
export function init(h){
  onChange = h.onChange || onChange; onStatus = h.onStatus || onStatus;
  const c = config(); if (c && c.at) status.at = c.at;
  store.onSave(() => { if (config()){ clearTimeout(timer); timer = setTimeout(syncNow, 3000); set('wait', ''); } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && config()) syncNow(); });
  window.addEventListener('online', () => { if (config()) syncNow(); });
  if (config()) syncNow();
}
function set(state, msg){ status.state = state; status.msg = msg; onStatus(status); }

// 한글이 깨지지 않게 UTF-8 ↔ base64
const enc = t => { const b = new TextEncoder().encode(t); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
const dec = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), ch => ch.charCodeAt(0)));

async function gh(c, path, opt = {}){
  let res;
  try {
    res = await fetch(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}${path}`, {
      ...opt, cache:'no-store',
      headers:{Authorization:`Bearer ${c.token}`, Accept:opt.accept || 'application/vnd.github+json', 'X-GitHub-Api-Version':'2022-11-28', ...(opt.body ? {'Content-Type':'application/json'} : {})},
    });
  } catch(e){ const er = new Error(navigator.onLine === false ? '인터넷에 연결되어 있지 않아요' : 'GitHub에 연결하지 못했어요. 이 주소(또는 회사 네트워크)에서 막혀 있을 수 있어요'); er.net = true; throw er; }
  return res;
}
function why(res){
  if (res.status === 401) return '열쇠(토큰)가 맞지 않거나 기간이 끝났어요. 새로 만들어 넣어 주세요';
  if (res.status === 403) return '열쇠(토큰)에 이 저장소의 쓰기 권한이 없어요. 토큰 설정에서 Contents를 Read and write로 해 주세요';
  if (res.status === 404) return '저장소를 찾지 못했어요. 아이디·저장소 이름, 그리고 토큰에 이 저장소를 골랐는지 확인해 주세요';
  return `GitHub 오류 (${res.status})`;
}

// 연결 확인: 저장소가 보이고 쓸 수 있는지
export async function test(c){
  const res = await gh(c, '');
  if (!res.ok) throw new Error(why(res));
  const j = await res.json();
  if (j.permissions && !j.permissions.push) throw new Error(why({status:403}));
  return {private:j.private};
}

async function pull(c){
  const res = await gh(c, `/contents/${FILE}`);
  if (res.status === 404){
    const r2 = await gh(c, ''); if (!r2.ok) throw new Error(why(r2));
    return {sha:null, data:null};
  }
  if (!res.ok) throw new Error(why(res));
  const j = await res.json();
  let text = j.content ? dec(j.content) : null;
  if (!text){ // 1MB가 넘으면 내용이 비어서 옴 → 원본으로 다시 받기
    const r = await gh(c, `/contents/${FILE}`, {accept:'application/vnd.github.raw+json'});
    if (!r.ok) throw new Error(why(r));
    text = await r.text();
  }
  return {sha:j.sha, data:JSON.parse(text)};
}
async function push(c, data, sha){
  const body = {message:`기록 동기화 ${new Date().toLocaleString('ko-KR')}`, content:enc(JSON.stringify(data))};
  if (sha) body.sha = sha;
  return gh(c, `/contents/${FILE}`, {method:'PUT', body:JSON.stringify(body)});
}

export async function syncNow(){
  const c = config(); if (!c) return;
  if (busy){ again = true; return; }
  busy = true; clearTimeout(timer); set('busy', '');
  try {
    for (let tries = 0; ; tries++){
      const r = await pull(c);
      const before = JSON.stringify(store.state);
      const merged = r.data ? store.merge(store.state, r.data) : store.state;
      if (JSON.stringify(merged) !== before){ store.adopt(merged); onChange(); }
      if (r.data && JSON.stringify(r.data) === JSON.stringify(merged)) break;
      const res = await push(c, merged, r.sha);
      if (res.ok) break;
      if ((res.status === 409 || res.status === 422) && tries < 2) continue; // 그 사이 다른 기기가 올림 → 다시 받아서 합치기
      throw new Error(why(res));
    }
    status.at = Date.now(); setConfig({...c, at:status.at}); set('ok', '');
  } catch(e){
    set('err', e.message || '동기화하지 못했어요');
  } finally {
    busy = false;
    if (again){ again = false; syncNow(); }
  }
}

// ---------- 음성 기록 받은편지함: 듀엣이 inbox/ 폴더에 기록 한 번당 파일 하나를 만들어 둠 ----------
// 앱은 읽어서 확인받고 기록한 뒤 그 파일을 지워요. data.json은 앱만 고치니까 충돌이 없어요.
const INBOX = 'inbox';
export async function inboxList(){
  const c = config(); if (!c) return [];
  const res = await gh(c, `/contents/${INBOX}`);
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(why(res));
  const files = (await res.json()).filter(f => f.type === 'file' && /\.json$/i.test(f.name)).sort((a, b) => a.name < b.name ? -1 : 1);
  const out = [];
  for (const f of files.slice(0, 20)){
    const r = await gh(c, `/contents/${INBOX}/${encodeURIComponent(f.name)}`);
    if (!r.ok){ out.push({name:f.name, sha:f.sha, err:why(r)}); continue; }
    const j = await r.json();
    try { out.push({name:f.name, sha:j.sha, data:JSON.parse(dec(j.content || ''))}); }
    catch (e){ out.push({name:f.name, sha:j.sha, err:'파일 형식이 맞지 않아요'}); }
  }
  return out;
}
export async function inboxDelete(name, sha){
  const c = config(); if (!c) return false;
  const res = await gh(c, `/contents/${INBOX}/${encodeURIComponent(name)}`, {method:'DELETE', body:JSON.stringify({message:`음성 기록 처리 ${name}`, sha})});
  return res.ok || res.status === 404;
}
