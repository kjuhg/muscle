// 3D 근육 모형: 불러오기, 상태 색칠, 2D 앞·뒤 그림 찍기, 상세 보기(돌리기·확대·선택)
import {GROUPS, KO} from './data-muscles.js';
import {bonesOf} from './data-bones.js';
import {resplitLats} from './lats.js';
import {resplitTraps} from './resplit.js';

const THREE = window.THREE;
// 상태 색: 근육처럼 붉은 그라데이션 (미사용 회갈색 → 부족 연분홍 → 적정 빨강 → 많이 검붉게), 과다만 보라
export const COLORS = {none:'#5b5755', low:'#a8615a', ok:'#c0453a', high:'#9b4dff'};
const HEAT = {zero:'#5b5755', half:'#9a6c66', min:'#c0453a', max:'#a3191a', over:'#6a2bb8', glow:'#9b4dff'};
export const available = !!(THREE && THREE.GLTFLoader && THREE.OrbitControls);

let scene, model, mannequin, key, fill, hemi, fiber = null, egg = null, bounds = null;
// 뼈 (상세 보기에서만): 또렷한 뼈 / 흐린 뼈
let skel = null, skelLoading = null, boneMat = null, boneGhost = null;
const bones = [];
export const muscles = [];
const meshes = [];
export const byId = {};

function setupScene(){
  scene = new THREE.Scene();
  hemi = new THREE.HemisphereLight(0xfff1ea, 0x251a18, .45);
  key = new THREE.DirectionalLight(0xfff4ec, 1.25); fill = new THREE.DirectionalLight(0xbfd8ff, .5);
  scene.add(hemi, key, fill);
  model = new THREE.Group(); scene.add(model);
  mannequin = new THREE.MeshStandardMaterial({color:new THREE.Color('#8d969c').convertSRGBToLinear(), roughness:.75, transparent:true, side:THREE.DoubleSide});
  fiber = fiberTex();
  boneMat = new THREE.MeshStandardMaterial({color:new THREE.Color('#ddd4c2').convertSRGBToLinear(), roughness:.7});
  boneGhost = new THREE.MeshStandardMaterial({color:new THREE.Color('#ddd4c2').convertSRGBToLinear(), roughness:.7, transparent:true, opacity:.05, depthWrite:false});
}
// 전신 뼈 모형 (BodyParts3D). 근육 모형과 같은 원본이라 크기·위치만 맞추면 겹쳐요
function loadBones(){
  if (skelLoading) return skelLoading;
  skelLoading = fetch('models/skeleton.glb').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(buf => new Promise((res, rej) => new THREE.GLTFLoader().parse(buf, '', res, rej)))
    .then(g => {
      skel = g.scene; skel.scale.setScalar(.43664); skel.position.set(0, -.0004, .0085); skel.visible = false;
      skel.traverse(o => { if (o.isMesh){ o.userData.bone = o.name || o.parent.name; o.material = boneMat; o.renderOrder = 1; bones.push(o); } });
      scene.add(skel); skel.updateMatrixWorld(true);
    }).catch(() => { skelLoading = null; });
  return skelLoading;
}
function lights(sign){ key.position.set(1.5, 3, 3 * sign); fill.position.set(-2, 1.5, -3 * sign); }
const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
// 세트 수 → 근육 색 [색, 빛남 색, 빛남 세기]. 기준은 그 근육의 목표 범위(mn~mx)
function heatColor(n, mn, mx){
  if (!(n > 0)) return [lin(HEAT.zero), null, 0];
  if (n > mx) return [lin(HEAT.over), lin(HEAT.glow), .6];
  if (n < mn){ const t = n / mn; return [t < .5 ? lin(HEAT.zero).lerp(lin(HEAT.half), .3 + t * 1.4) : lin(HEAT.half).lerp(lin(HEAT.min), (t - .5) * 2), null, 0]; }
  return [lin(HEAT.min).lerp(lin(HEAT.max), mx > mn ? (n - mn) / (mx - mn) : 0), null, 0];
}
// 근육결: 가는 줄무늬 질감 (모형에 UV가 없어서 세계 좌표로 입혀요)
function fiberTex(){
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 2){ const v = 110 + Math.random() * 60 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + Math.random(), 0, 1.3, 256); }
  for (let i = 0; i < 900; i++){ const v = 100 + Math.random() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(Math.random() * 256, Math.random() * 256, 1, 6 + Math.random() * 18); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function muscleMat(){
  const m = new THREE.MeshStandardMaterial({color:lin(HEAT.zero), roughness:.5, transparent:true});
  m.onBeforeCompile = sh => {
    sh.uniforms.fTex = {value:fiber};
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D fTex; varying vec3 vWP; varying vec3 vWN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 fw = abs(vWN); fw /= (fw.x + fw.y + fw.z);
        float fh = texture2D(fTex, vWP.zy * 9.0).r * fw.x + texture2D(fTex, vWP.xz * 9.0).r * fw.y + texture2D(fTex, vWP.xy * 9.0).r * fw.z;
        diffuseColor.rgb *= 0.82 + 0.36 * fh;`);
  };
  m.customProgramCacheKey = () => 'muscle-fiber';
  return m;
}
function setLook(m, [c, glow, gi]){ m.mat.color.copy(c); m.glow = glow; m.glowI = gi; m.mat.emissive.copy(glow || new THREE.Color(0)); m.mat.emissiveIntensity = gi; }

function groupOf(obj){
  for (let o = obj; o && o !== model; o = o.parent){
    const raw = (o.userData && o.userData.name) || o.name || '';
    const deep = /\.?detail$/.test(raw), k = raw.replace(/\.?detail$/, '');
    if (GROUPS[k]) return {key:k, deep};
  }
  return null;
}
function rawName(o){ let s = ''; for (let p = o; p && p !== model; p = p.parent) s += ' ' + ((p.userData && p.userData.name) || p.name || ''); return s; }

let face = null;
function addModel(root, deepFile){
  root.traverse(o => {
    if (!o.isMesh) return;
    const g = groupOf(o);
    if (!g){
      const raw = rawName(o);
      if (/bone|tendon/i.test(raw)) { o.visible = false; return; }
      if (/body_context/i.test(raw)) { face = o; o.visible = false; return; }
      o.material = mannequin; return;
    }
    const childId = (o.material && o.material.name) || g.key;
    const uid = childId + (g.deep ? '#d' : '');
    let m = byId[uid];
    if (!m){
      const grp = GROUPS[g.key];
      m = byId[uid] = {id:uid, name:KO[childId] || grp.ko, group:g.key, groupKo:grp.ko, r:grp.r, deep:g.deep || deepFile, status:'none', meshes:[]};
      m.mat = muscleMat(); m.glow = null; m.glowI = 0;
      muscles.push(m);
    }
    o.material = m.mat; o.userData.m = m;
    m.meshes.push(o); meshes.push(o);
  });
  model.add(root);
}

function decode(url){
  return fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(b64 => {
    const bin = atob(b64.trim()), buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return new Promise((res, rej) => new THREE.GLTFLoader().parse(buf.buffer, '', res, rej));
  });
}

let loading = null;
export function load(){
  if (!available) return Promise.reject(new Error('3D 라이브러리를 불러오지 못했어요'));
  if (loading) return loading;
  setupScene();
  loading = Promise.all([decode('models/muscles.glb.b64.txt'), decode('models/muscles-detail.glb.b64.txt').catch(() => null)])
    .then(([main, detail]) => {
      addModel(main.scene, false);
      if (detail) addModel(detail.scene, true);
      resplitLats(THREE, byId.upper_lats, byId.lower_lats); // 광배근 상부·하부를 결 방향으로
      resplitTraps(THREE, byId); // 승모근 상부·중부·하부도 결 방향으로
      if (face){
        const b = new THREE.Box3().setFromObject(face), sz = b.getSize(new THREE.Vector3());
        egg = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 30), mannequin);
        egg.scale.set(sz.x * .46, sz.y * .52, sz.z * .5);
        egg.position.copy(b.getCenter(new THREE.Vector3()));
        model.add(egg);
      }
      bounds = new THREE.Box3().setFromObject(model);
    });
  return loading;
}

// statusOfGroup: 상태 이름, heatOfGroup: [세트 수, 목표 최소, 목표 최대] → 붉은 정도
export function applyStatus(statusOfGroup, heatOfGroup){
  muscles.forEach(m => {
    m.status = statusOfGroup(m.group);
    const h = heatOfGroup ? heatOfGroup(m.group) : null;
    setLook(m, h ? heatColor(...h) : [lin(COLORS[m.status] || COLORS.none), null, 0]);
  });
}

// 임의 색칠 (종목 상세의 주동근·보조근 그림용). colorOfGroup이 null이면 미사용 색
export function paint(colorOfGroup){
  muscles.forEach(m => { const c = colorOfGroup(m.group); setLook(m, [c ? lin(c) : lin(HEAT.zero), null, 0]); });
}

function resetLook(){
  muscles.forEach(m => { m.mat.opacity = 1; m.mat.depthWrite = true; m.mat.emissive.copy(m.glow || new THREE.Color(0)); m.mat.emissiveIntensity = m.glowI || 0; });
  mannequin.opacity = 1; mannequin.depthWrite = true;
}

/* ---------- 2D 앞·뒤 그림 ---------- */
const SW = 200, SH = 420;
let snapR = null, ortho = null, snapCenter = null;
function ensureSnap(){
  if (snapR) return;
  snapR = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
  snapR.setPixelRatio(2); snapR.setSize(SW, SH, false);
  snapR.setClearColor(0x000000, 0); snapR.outputEncoding = THREE.sRGBEncoding; snapR.toneMapping = THREE.ACESFilmicToneMapping; snapR.toneMappingExposure = .9;
  snapCenter = bounds.getCenter(new THREE.Vector3());
  const hh = bounds.getSize(new THREE.Vector3()).y * .53, hw = hh * SW / SH;
  ortho = new THREE.OrthographicCamera(-hw, hw, hh, -hh, .1, 20);
}
function placeOrtho(side){
  const z = side === 'front' ? 5 : -5;
  ortho.position.set(snapCenter.x, snapCenter.y, snapCenter.z + z);
  ortho.lookAt(snapCenter); ortho.updateMatrixWorld();
}
export function snapshot(side){
  ensureSnap(); resetLook(); placeOrtho(side); lights(side === 'front' ? 1 : -1);
  const sv = skel && skel.visible; if (skel) skel.visible = false;
  snapR.render(scene, ortho);
  if (skel) skel.visible = sv;
  return snapR.domElement.toDataURL('image/png');
}
const ray = available ? new THREE.Raycaster() : null;
export function pick(side, u, v){
  ensureSnap(); placeOrtho(side);
  ray.setFromCamera(new THREE.Vector2(u * 2 - 1, -(v * 2 - 1)), ortho);
  const hit = ray.intersectObjects(meshes.filter(x => !x.userData.m.deep), false)[0];
  return hit ? hit.object.userData.m : null;
}

/* ---------- 상세 보기 ---------- */
export function createViewer(canvas, stage, {onSelect}){
  const r = new THREE.WebGLRenderer({canvas, antialias:true});
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  r.setClearColor(0x0c1013); r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .9; r.localClippingEnabled = true;
  const cam = new THREE.PerspectiveCamera(35, 1, .05, 50);
  const ctl = new THREE.OrbitControls(cam, canvas);
  ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = .35; ctl.maxDistance = 6;
  const plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), .002);
  const v = {region:'all', selected:null, side:'front', half:false};
  let raf = 0, tween = null, lastHalf = null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function look(){
    const halfChanged = lastHalf !== v.half; lastHalf = v.half;
    const mats = muscles.map(m => m.mat).concat(mannequin, boneMat, boneGhost), sel = v.selected;
    muscles.forEach(m => {
      const on = sel ? m === sel : v.region === 'all' || m.r === v.region;
      m.mat.opacity = on ? 1 : sel ? .04 : .07; m.mat.depthWrite = on;
      // 고르면 나머지가 흐려지니 하얗게 빛낼 필요 없음 (뼈와 헷갈리지 않게 근육 색 그대로)
      m.mat.emissive.copy(m.glow || new THREE.Color(0)); m.mat.emissiveIntensity = m.glowI || 0;
    });
    mannequin.opacity = sel ? .06 : v.region === 'all' ? 1 : .18; mannequin.depthWrite = !sel && v.region === 'all';
    // 뼈: 전체 보기면 근육 뒤에 그대로(근육이 안 덮은 곳만 보임), 근육을 고르면 붙는 뼈만 또렷하게
    const att = bonesOf(sel) ? bonesOf(sel).b : null;
    bones.forEach(o => { o.material = att ? (att.some(([re]) => re.test(o.userData.bone)) ? boneMat : boneGhost) : !sel && v.region === 'all' ? boneMat : boneGhost; });
    labelsFor(sel);
    if (halfChanged) mats.forEach(mt => {
      mt.clippingPlanes = v.half ? [plane] : [];
      mt.side = v.half || mt === mannequin ? THREE.DoubleSide : THREE.FrontSide;
      mt.needsUpdate = true;
    });
  }
  function viewFor(){
    const box = new THREE.Box3();
    let list = v.region === 'all' ? [model] : meshes.filter(x => x.userData.m.r === v.region && !x.userData.m.deep);
    if (!list.length) list = meshes.filter(x => x.userData.m.r === v.region);
    list.forEach(x => box.expandByObject(x));
    if (v.half && v.region !== 'all') box.max.x = Math.max(Math.min(box.max.x, 0), box.min.x);
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const dist = v.region === 'all' ? s.y * 1.95 : Math.max(s.x, s.y, s.z) * 2.2 + .35;
    const a = v.side === 'front' ? .3 : Math.PI - .3;
    return [c, new THREE.Vector3(c.x + Math.sin(a) * dist, c.y + dist * .1, c.z + Math.cos(a) * dist)];
  }
  function fly(){
    const [t, p] = viewFor();
    if (reduce || !raf){ ctl.target.copy(t); cam.position.copy(p); tween = null; return; }
    tween = {t0:performance.now(), d:600, fT:ctl.target.clone(), fP:cam.position.clone(), tT:t, tP:p};
  }
  // 붙는 뼈 이름표: 뼈에서 근육과 가장 가까운 곳에 점을 찍어요 (카메라 쪽 팔다리)
  const tags = document.createElement('div'); tags.className = 'btags'; stage.appendChild(tags);
  let anchors = [];
  function labelsFor(sel){
    anchors = []; tags.innerHTML = '';
    const att = bonesOf(sel) ? bonesOf(sel).b : null;
    if (!att || !bones.length) return;
    const side = v.half ? -1 : Math.sign(cam.position.x - ctl.target.x) || 1;
    const mv = [], p = new THREE.Vector3(), cs = .012, cell = new Map(), key = (a, b, c) => a + ',' + b + ',' + c;
    sel.meshes.forEach(o => { o.updateWorldMatrix(true, false); const pos = o.geometry.attributes.position; for (let i = 0; i < pos.count; i += 2){ p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); mv.push(p.clone()); } });
    mv.forEach(q => { const k = key(Math.floor(q.x / cs), Math.floor(q.y / cs), Math.floor(q.z / cs)); (cell.get(k) || cell.set(k, []).get(k)).push(q); });
    const near = q => { let d = Infinity; const x = Math.floor(q.x / cs), y = Math.floor(q.y / cs), z = Math.floor(q.z / cs); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++){ const l = cell.get(key(x + a, y + b, z + c)); if (l) for (const w of l){ const dd = q.distanceToSquared(w); if (dd < d) d = dd; } } return d; };
    att.forEach(([re, name]) => {
      const pts = [];
      bones.filter(o => re.test(o.userData.bone)).forEach(o => {
        o.updateWorldMatrix(true, false); const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 3){ p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); if (p.x * side > -.03) pts.push([near(p), p.clone()]); }
      });
      if (!pts.length) return;
      pts.sort((a, b) => a[0] - b[0]);
      const top = pts.slice(0, Math.max(5, pts.length * .03 | 0)), c = new THREE.Vector3();
      top.forEach(([, q]) => c.add(q)); c.divideScalar(top.length);
      const el = document.createElement('span'); el.className = 'btag'; el.textContent = name; tags.appendChild(el);
      anchors.push({p:c, el});
    });
  }
  const tmp = new THREE.Vector3();
  function placeTags(){
    if (!anchors.length) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    anchors.forEach(a => {
      tmp.copy(a.p); if (v.half && tmp.x > .03){ a.el.hidden = true; return; }
      tmp.project(cam);
      a.el.hidden = tmp.z > 1;
      a.el.style.transform = `translate(${(tmp.x + 1) / 2 * w}px, ${(1 - tmp.y) / 2 * h}px)`;
    });
  }
  const ease = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2) / 2;
  function tick(now){
    raf = requestAnimationFrame(tick);
    if (tween){
      const k = Math.min((now - tween.t0) / tween.d, 1), e = ease(k);
      ctl.target.lerpVectors(tween.fT, tween.tT, e); cam.position.lerpVectors(tween.fP, tween.tP, e);
      if (k === 1) tween = null;
    }
    ctl.update(); lights(1); r.render(scene, cam); placeTags();
  }
  function resize(){
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);

  let down = null;
  canvas.addEventListener('pointerdown', e => { down = {x:e.clientX, y:e.clientY}; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6){ down = null; return; }
    down = null;
    const rc = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1), cam);
    const pool = meshes.filter(x => v.region === 'all' || x.userData.m.r === v.region);
    const hit = ray.intersectObjects(pool, false).find(h => !v.half || plane.distanceToPoint(h.point) >= 0);
    api.select(hit ? hit.object.userData.m : null);
  });

  const api = {
    state:v,
    open(region, muscle){
      resize();
      v.region = region || 'all'; v.selected = muscle || null; v.half = v.region !== 'all';
      v.side = 'front';
      look(); fly();
      if (!raf) raf = requestAnimationFrame(tick);
      loadBones().then(() => { if (skel && raf){ skel.visible = true; look(); } });
    },
    close(){ cancelAnimationFrame(raf); raf = 0; v.half = false; v.selected = null; look(); resetLook(); if (skel) skel.visible = false; },
    focus(region){ v.region = region; v.selected = null; v.half = region !== 'all'; look(); fly(); },
    select(m){ v.selected = m || null; look(); onSelect && onSelect(v.selected); },
    setSide(s){ v.side = s; fly(); if (tween) setTimeout(() => labelsFor(v.selected), tween.d + 30); },
    setHalf(b){ v.half = b; look(); fly(); },
    restyle(){ look(); },
  };
  return api;
}
