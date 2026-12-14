// 자세 점검 (시험판): 휴대폰 카메라로 관절 위치를 찾아 스쿼트 자세를 바로 알려줘요.
// 영상은 휴대폰 안에서만 처리하고 어디에도 보내거나 저장하지 않아요.
// 관절 찾기: MediaPipe Pose Landmarker (Apache-2.0), 파일은 lib/mediapipe 에 같이 넣어 둠
const LIB = new URL('../lib/mediapipe/', import.meta.url).href;
export const POSE_EX = new Set(['bw_squat', 'chair_squat', 'goblet_squat', 'db_squat', 'sumo_squat', 'band_squat', 'kb_goblet_squat']);

// 관절 번호 (MediaPipe Pose)
const J = {sh:[11, 12], hip:[23, 24], knee:[25, 26], ank:[27, 28], heel:[29, 30], toe:[31, 32]};
const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [11, 13], [13, 15], [12, 14], [14, 16]];

let landmarker = null, loading = null;
async function load(){
  if (landmarker) return landmarker;
  if (!loading) loading = (async () => {
    const {FilesetResolver, PoseLandmarker} = await import(LIB + 'vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(LIB + 'wasm');
    const make = delegate => PoseLandmarker.createFromOptions(fs, {
      baseOptions:{modelAssetPath:LIB + 'pose_landmarker_lite.task', delegate}, runningMode:'VIDEO', numPoses:1});
    try { landmarker = await make('GPU'); } catch (e) { landmarker = await make('CPU'); }
    return landmarker;
  })();
  try { return await loading; } catch (e) { loading = null; throw e; }
}

const deg = r => r * 180 / Math.PI;
function angle(a, b, c){   // b에서 a·c 사이 각도
  const v1 = [a.x - b.x, a.y - b.y], v2 = [c.x - b.x, c.y - b.y];
  const d = Math.hypot(...v1) * Math.hypot(...v2); if (!d) return 180;
  return deg(Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / d))));
}
const lean = (sh, hip) => deg(Math.atan2(Math.abs(sh.x - hip.x), hip.y - sh.y));   // 상체가 수직에서 기운 각도
const vis = p => p && (p.visibility == null ? 1 : p.visibility);

// 스쿼트 분석기: 프레임마다 관절점을 받아 횟수·깊이·상체 기울기·무릎 방향을 셈
export function squatTracker(view){
  const S = {reps:[], cur:null, baseHip:null, legLen:null, ema:{}};
  const sm = (k, v, a = .4) => (S.ema[k] = S.ema[k] == null ? v : S.ema[k] + (v - S.ema[k]) * a);
  function frame(lm, snap){
    if (view === 'side'){
      // 카메라 쪽 다리: 더 잘 보이는 쪽
      const i = (vis(lm[25]) + vis(lm[27]) >= vis(lm[26]) + vis(lm[28])) ? 0 : 1;
      const sh = lm[J.sh[i]], hip = lm[J.hip[i]], kn = lm[J.knee[i]], an = lm[J.ank[i]];
      if ([sh, hip, kn, an].some(p => vis(p) < .5)) return {msg:'어깨·엉덩이·무릎·발목이 다 보이게 옆에서 비춰 주세요', ok:false};
      const k = sm('knee', angle(hip, kn, an)), l = sm('lean', lean(sh, hip));
      return step(k, {knee:k, lean:l}, snap);
    }
    const [hl, hr] = J.hip.map(n => lm[n]), [kl, kr] = J.knee.map(n => lm[n]), [al, ar] = J.ank.map(n => lm[n]);
    if ([hl, hr, kl, kr, al, ar].some(p => vis(p) < .5)) return {msg:'엉덩이부터 발목까지 다 보이게 앞에서 비춰 주세요', ok:false};
    const hipY = (hl.y + hr.y) / 2, leg = ((al.y - hl.y) + (ar.y - hr.y)) / 2;
    if (S.baseHip == null || hipY < S.baseHip) S.baseHip = hipY;   // 가장 높이 선 자세
    S.legLen = S.legLen ? Math.max(S.legLen, leg) : leg;
    const drop = sm('drop', (hipY - S.baseHip) / S.legLen);
    const knees = Math.abs(kl.x - kr.x), ankles = Math.abs(al.x - ar.x) || 1e-3;
    const valg = sm('valg', knees / ankles), tilt = sm('tilt', Math.abs(hl.y - hr.y) / (Math.abs(hl.x - hr.x) || 1e-3));
    // 앞에서는 엉덩이가 내려간 정도를 무릎 각도처럼 바꿔서 같은 규칙으로 셈 (0 → 180°, 0.35 → 100° 정도)
    const k = 180 - Math.min(1, drop / .35) * 80;
    return step(k, {knee:k, valg, tilt}, snap);
  }
  function step(k, m, snap){
    let ev = null;
    if (!S.cur && k < 150) S.cur = {min:180, maxLean:0, minValg:9, maxTilt:0, shot:null};
    if (S.cur){
      const c = S.cur;
      if (m.knee < c.min){ c.min = m.knee; c.shot = snap(); }
      if (m.lean != null) c.maxLean = Math.max(c.maxLean, m.lean);
      if (m.valg != null && m.knee < 140) c.minValg = Math.min(c.minValg, m.valg);
      if (m.tilt != null && m.knee < 150) c.maxTilt = Math.max(c.maxTilt, m.tilt);
      if (k > 162){
        if (c.min < 140){ c.tips = tipsFor(view, c); S.reps.push(c); ev = c; }
        S.cur = null;
      }
    }
    return {ok:true, m, ev, n:S.reps.length};
  }
  return {frame, S};
}
// 한 번 끝날 때마다 알려 줄 말 (깊이는 무릎이 편한 만큼만 권해요)
function tipsFor(view, c){
  const t = [];
  if (view === 'side'){
    if (c.min > 120) t.push('조금 더 앉아도 돼요. 무릎이 편한 만큼만요');
    if (c.maxLean > 55) t.push('가슴을 조금 더 세워요');
  } else {
    if (c.minValg < .75) t.push('무릎이 안으로 모여요. 무릎을 발끝 방향으로 밀어요');
    if (c.maxTilt > .18) t.push('한쪽으로 기울어요. 양발에 똑같이 체중을 실어요');
  }
  return t;
}
function say(txt){
  try { if (!window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'ko-KR'; u.rate = 1.05; speechSynthesis.speak(u); } catch (e) {}
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
export function openPose(exName){
  const box = document.createElement('div');
  box.className = 'pose'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '자세 점검');
  box.innerHTML = `<div class="ptop"><b>자세 점검 <span class="sub">시험판 · ${esc(exName)}</span></b><button class="btn sm ghost" data-pclose>닫기</button></div>
    <div class="pset">
      <div class="seg" role="group" aria-label="찍는 방향"><button data-pv="side" aria-pressed="true">옆에서</button><button data-pv="front" aria-pressed="false">앞에서</button></div>
      <div class="seg" role="group" aria-label="카메라"><button data-pc="user" aria-pressed="true">앞 카메라</button><button data-pc="environment" aria-pressed="false">뒤 카메라</button></div>
      <label class="check"><input type="checkbox" data-pvoice checked><span>소리로 알려주기</span></label>
    </div>
    <div class="pstage"><video playsinline muted></video><canvas></canvas><div class="pcount" aria-live="polite"></div><div class="pmsg" aria-live="polite"></div></div>
    <div class="row"><button class="btn primary" data-pgo>시작</button></div>
    <p class="sub pguide">옆에서: 휴대폰을 몸 옆 1.5–2m에 세우고, 엉덩이~발목이 다 보이게 해요 (0.5배 광각이 있으면 좋아요). 깊이와 상체 기울기를 봐요.<br>앞에서: 정면에 세우고 무릎 방향과 좌우 기울기를 봐요.<br>영상은 이 휴대폰 안에서만 쓰고 저장하거나 보내지 않아요. 측정은 대략이라 참고만 하세요.</p>
    <div class="psum"></div>`;
  document.body.appendChild(box);
  const $ = s => box.querySelector(s);
  const video = $('video'), cv = $('canvas'), ctx = cv.getContext('2d'), msg = $('.pmsg'), cnt = $('.pcount');
  let view = 'side', facing = 'user', stream = null, run = false, raf = 0, trk = null, lastT = -1;
  const shotCv = document.createElement('canvas');
  const snap = () => () => { shotCv.width = 240; shotCv.height = Math.round(240 * video.videoHeight / (video.videoWidth || 1)); const c = shotCv.getContext('2d'); c.drawImage(video, 0, 0, shotCv.width, shotCv.height); c.drawImage(cv, 0, 0, shotCv.width, shotCv.height); return shotCv.toDataURL('image/jpeg', .7); };
  const seg = (attr, set) => box.querySelectorAll(`[${attr}]`).forEach(b => b.onclick = () => { if (run) return; box.querySelectorAll(`[${attr}]`).forEach(x => x.setAttribute('aria-pressed', x === b)); set(b.getAttribute(attr)); });
  seg('data-pv', v => view = v); seg('data-pc', v => facing = v);

  function stopCam(){ run = false; cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; }
  function close(){ stopCam(); try { speechSynthesis.cancel(); } catch (e) {} box.remove(); }
  $('[data-pclose]').onclick = close;

  function draw(lm){
    cv.width = video.videoWidth; cv.height = video.videoHeight;
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!lm) return;
    ctx.lineWidth = Math.max(3, cv.width / 160); ctx.strokeStyle = 'rgba(42,157,143,.9)'; ctx.fillStyle = '#f08a4b';
    BONES.forEach(([a, b]) => { if (vis(lm[a]) < .4 || vis(lm[b]) < .4) return; ctx.beginPath(); ctx.moveTo(lm[a].x * cv.width, lm[a].y * cv.height); ctx.lineTo(lm[b].x * cv.width, lm[b].y * cv.height); ctx.stroke(); });
    [11, 12, 23, 24, 25, 26, 27, 28].forEach(i => { if (vis(lm[i]) < .4) return; ctx.beginPath(); ctx.arc(lm[i].x * cv.width, lm[i].y * cv.height, ctx.lineWidth * 1.4, 0, 7); ctx.fill(); });
  }
  function loop(){
    if (!run) return;
    raf = requestAnimationFrame(loop);
    if (video.readyState < 2 || video.currentTime === lastT) return;
    lastT = video.currentTime;
    const res = landmarker.detectForVideo(video, performance.now()), lm = res.landmarks && res.landmarks[0];
    draw(lm);
    if (!lm){ msg.textContent = '사람이 안 보여요. 몸 전체가 화면에 들어오게 해 주세요'; return; }
    const r = trk.frame(lm, snap());
    if (!r.ok){ msg.textContent = r.msg; return; }
    cnt.textContent = `${r.n}회`;
    const m = r.m;
    if (r.ev){
      const t = r.ev.tips.length ? r.ev.tips[0] : '좋아요';
      msg.textContent = `${r.n}회: ${r.ev.tips.length ? r.ev.tips.join(' · ') : '좋아요'}`;
      if ($('[data-pvoice]').checked) say(r.ev.tips.length ? t : `${r.n}`);
    } else if (!trk.S.cur) msg.textContent = view === 'side' ? `무릎 ${Math.round(m.knee)}° · 상체 ${Math.round(m.lean)}°` : '천천히 앉았다 일어나요';
  }
  function summary(){
    const R = trk ? trk.S.reps : [];
    if (!R.length){ $('.psum').innerHTML = '<p class="sub">아직 센 횟수가 없어요. 천천히 끝까지 앉았다 일어나면 셀 수 있어요.</p>'; return; }
    const worst = R.reduce((a, c) => c.tips.length > a.tips.length ? c : a, R[0]);
    const cnt2 = {}; R.forEach(c => c.tips.forEach(t => cnt2[t] = (cnt2[t] || 0) + 1));
    const tips = Object.entries(cnt2).sort((a, b) => b[1] - a[1]);
    $('.psum').innerHTML = `<h3>${R.length}회 정리</h3>
      ${tips.length ? `<ul>${tips.map(([t, n]) => `<li>${esc(t)} <span class="sub">${n}/${R.length}회</span></li>`).join('')}</ul>` : '<p>모든 횟수에서 크게 눈에 띄는 점이 없었어요.</p>'}
      ${view === 'side' ? `<p class="sub">가장 깊이 앉았을 때 무릎 각도: ${R.map(c => Math.round(c.min) + '°').join(', ')} (90–100°면 허벅지가 바닥과 거의 나란해요) · 상체 최대 기울기: ${R.map(c => Math.round(c.maxLean) + '°').join(', ')}</p>` : ''}
      ${worst.shot ? `<figure><img src="${worst.shot}" alt="가장 깊이 앉았을 때 장면"><figcaption class="sub">${worst.tips.length ? '가장 고칠 점이 많았던 회의 가장 깊은 순간' : '가장 깊이 앉은 순간'}</figcaption></figure>` : ''}
      <p class="sub">통증이 있으면 깊이를 줄이고 쉬어요. 측정은 카메라 각도·옷·조명에 따라 틀릴 수 있어요.</p>`;
  }
  $('[data-pgo]').onclick = async e => {
    const b = e.currentTarget;
    if (run){ stopCam(); b.textContent = '다시 시작'; msg.textContent = ''; summary(); return; }
    b.disabled = true; $('.psum').innerHTML = ''; msg.textContent = '자세 인식 준비 중… (처음 한 번은 20MB 정도 받아요)';
    try {
      await load();
      stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:facing, width:{ideal:640}, height:{ideal:480}}, audio:false});
      video.srcObject = stream; video.classList.toggle('mirror', facing === 'user'); cv.classList.toggle('mirror', facing === 'user');
      await video.play();
      trk = squatTracker(view); run = true; lastT = -1; cnt.textContent = '0회';
      msg.textContent = view === 'side' ? '옆으로 서서 천천히 앉았다 일어나요' : '정면으로 서서 천천히 앉았다 일어나요';
      b.textContent = '멈추고 정리 보기'; loop();
    } catch (err){
      stopCam();
      msg.textContent = err && err.name === 'NotAllowedError' ? '카메라를 허용해야 쓸 수 있어요. 브라우저 설정에서 카메라 권한을 켜 주세요'
        : err && /NotFound|Overconstrained/.test(err.name) ? '카메라를 찾지 못했어요' : '자세 인식을 시작하지 못했어요. 인터넷이 되는 곳에서 한 번 열어 주세요';
      console.warn(err);
    }
    b.disabled = false;
  };
}
