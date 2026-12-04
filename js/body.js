// 3D 근육 모형: 불러오기, 상태 색칠, 2D 앞·뒤 그림 찍기, 상세 보기(돌리기·확대·선택)
import {GROUPS, KO} from './data-muscles.js';

const THREE = window.THREE;
export const COLORS = {none:'#56626c', low:'#4f8df0', ok:'#3dbb7c', high:'#ef6a4e'};
export const available = !!(THREE && THREE.GLTFLoader && THREE.OrbitControls);

let scene, model, mannequin, grad, key, fill, egg = null, bounds = null;
export const muscles = [];
const meshes = [];
export const byId = {};

function setupScene(){
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe6eef3, 0x1a2228, .8));
  key = new THREE.DirectionalLight(0xffffff, .85); fill = new THREE.DirectionalLight(0xffffff, .45);
  scene.add(key, fill);
  model = new THREE.Group(); scene.add(model);
  grad = new THREE.DataTexture(new Uint8Array([80,80,80,255, 150,150,150,255, 205,205,205,255]), 3, 1, THREE.RGBAFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
  mannequin = new THREE.MeshToonMaterial({color:0x7d8891, gradientMap:grad, transparent:true, side:THREE.DoubleSide});
}
const toonColor = s => new THREE.Color(COLORS[s] || COLORS.none).multiplyScalar(s === 'none' || !s ? .22 : .82);
function lights(sign){ key.position.set(1.5, 3, 3 * sign); fill.position.set(-1.5, 1.5, -3 * sign); }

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
      m.mat = new THREE.MeshToonMaterial({color:toonColor('none'), gradientMap:grad, transparent:true});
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

export function applyStatus(statusOfGroup){
  muscles.forEach(m => { m.status = statusOfGroup(m.group); m.mat.color.copy(toonColor(m.status)); });
}

// 임의 색칠 (종목 상세의 주동근·보조근 그림용). colorOfGroup이 null이면 미사용 색
export function paint(colorOfGroup){
  muscles.forEach(m => { const c = colorOfGroup(m.group); m.mat.color.copy(c ? new THREE.Color(c).multiplyScalar(.82) : toonColor('none')); });
}

function resetLook(){
  muscles.forEach(m => { m.mat.opacity = 1; m.mat.depthWrite = true; m.mat.emissive.set(0); m.mat.emissiveIntensity = 0; });
  mannequin.opacity = 1; mannequin.depthWrite = true;
}

/* ---------- 2D 앞·뒤 그림 ---------- */
const SW = 200, SH = 420;
let snapR = null, ortho = null, snapCenter = null;
function ensureSnap(){
  if (snapR) return;
  snapR = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
  snapR.setPixelRatio(2); snapR.setSize(SW, SH, false);
  snapR.setClearColor(0x000000, 0); snapR.outputEncoding = THREE.sRGBEncoding;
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
  snapR.render(scene, ortho);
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
  r.setClearColor(0x0c1013); r.outputEncoding = THREE.sRGBEncoding; r.localClippingEnabled = true;
  const cam = new THREE.PerspectiveCamera(35, 1, .05, 50);
  const ctl = new THREE.OrbitControls(cam, canvas);
  ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = .35; ctl.maxDistance = 6;
  const plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), .002);
  const v = {region:'all', selected:null, side:'front', half:false};
  let raf = 0, tween = null, lastHalf = null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function look(){
    const halfChanged = lastHalf !== v.half; lastHalf = v.half;
    const mats = muscles.map(m => m.mat).concat(mannequin);
    muscles.forEach(m => {
      const inR = v.region === 'all' || m.r === v.region;
      m.mat.opacity = inR ? 1 : .07; m.mat.depthWrite = inR;
      m.mat.emissive.set(m === v.selected ? 0xffffff : 0); m.mat.emissiveIntensity = m === v.selected ? .4 : 0;
    });
    mannequin.opacity = v.region === 'all' ? 1 : .18; mannequin.depthWrite = v.region === 'all';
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
  const ease = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2) / 2;
  function tick(now){
    raf = requestAnimationFrame(tick);
    if (tween){
      const k = Math.min((now - tween.t0) / tween.d, 1), e = ease(k);
      ctl.target.lerpVectors(tween.fT, tween.tT, e); cam.position.lerpVectors(tween.fP, tween.tP, e);
      if (k === 1) tween = null;
    }
    ctl.update(); lights(1); r.render(scene, cam);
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
    },
    close(){ cancelAnimationFrame(raf); raf = 0; v.half = false; look(); resetLook(); },
    focus(region){ v.region = region; v.selected = null; v.half = region !== 'all'; look(); fly(); },
    select(m){ v.selected = m || null; look(); onSelect && onSelect(v.selected); },
    setSide(s){ v.side = s; fly(); },
    setHalf(b){ v.half = b; look(); fly(); },
    restyle(){ look(); },
  };
  return api;
}
