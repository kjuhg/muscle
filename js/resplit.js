// 승모근 상부·중부·하부를 근육결 방향으로 다시 나눠요 (광배근은 lats.js).
// 원래 모형은 가로로 잘라서, 하부가 어깨뼈 봉우리(견봉)까지 올라가고 중부는 어깨 위 가는 띠만 남았어요.
// 실제 결: 상부 = 뒤통수~6번 목뼈 → 쇄골 바깥 1/3 (어깨 위를 감아 앞으로)
//          중부 = 7번 목뼈~4번 등뼈 → 견봉·어깨뼈 가시 (거의 가로)
//          하부 = 5~12번 등뼈 → 어깨뼈 가시 안쪽 끝 (비스듬히 위로)
// 경계 = 그 사이 결의 선. 뼈 위치(뼈 모형을 근육 모형에 맞춘 좌표)로 정했어요. 경계에 걸친 삼각형은 잘라서 매끈하게.

// 경계 1 (상부/중부): 6~7번 목뼈 사이 → 견봉. 어깨 앞쪽(쇄골 위)으로 감긴 부분은 상부
const B1 = [[0, .627], [.18, .575]];
// 경계 2 (중부/하부): 4~5번 등뼈 사이 → 어깨뼈 가시 안쪽 끝 → 가시 능선을 따라 견봉.
// 중부는 가시 위쪽 띠, 하부는 그 아래 삼각형 (뼈 모형에서 잰 가시 능선 높이)
const B2 = [[0, .515], [.075, .535], [.13, .56], [.18, .575]];
const lineY = (pts, x) => {
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0] || i === pts.length - 1){
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], t = (x - x0) / (x1 - x0);
    return y0 + (y1 - y0) * t;
  }
};
const F1 = p => p.y - lineY(B1, Math.abs(p.x)) + .6 * Math.max(0, p.z + .06); // >= 0 이면 상부
const F2 = p => p.y - lineY(B2, Math.abs(p.x)); // >= 0 이면 중부

// parts: 위에서 아래 순서의 근육 항목들, fields: 차례로 "앞 부분" 판정 함수 (>= 0)
function resplit(THREE, parts, fields){
  if (parts.some(m => !m || m.meshes.length !== 1)) return false;
  const meshes = parts.map(m => m.meshes[0]);
  meshes.forEach(o => o.updateWorldMatrix(true, false));
  if (meshes.some(o => !o.matrixWorld.equals(meshes[0].matrixWorld) || !o.geometry.attributes.normal)) return false;
  const V = (g, i) => ({p:new THREE.Vector3().fromBufferAttribute(g.attributes.position, i), n:new THREE.Vector3().fromBufferAttribute(g.attributes.normal, i)});
  const mix = (a, b, t) => ({p:a.p.clone().lerp(b.p, t), n:a.n.clone().lerp(b.n, t).normalize()});
  const clip = (poly, F, keep) => {
    const out = [], f = poly.map(v => F(v.p));
    for (let i = 0; i < poly.length; i++){
      const j = (i + 1) % poly.length, ia = (f[i] >= 0) === keep, ib = (f[j] >= 0) === keep;
      if (ia) out.push(poly[i]);
      if (ia !== ib) out.push(mix(poly[i], poly[j], f[i] / (f[i] - f[j])));
    }
    return out;
  };
  const buckets = parts.map(() => []);
  meshes.forEach(o => {
    const g = o.geometry, idx = g.index ? g.index.array : null, n = idx ? idx.length : g.attributes.position.count;
    for (let i = 0; i < n; i += 3){
      let rest = [0, 1, 2].map(j => V(g, idx ? idx[i + j] : i + j));
      for (let k = 0; k < parts.length && rest.length >= 3; k++){
        const piece = k < fields.length ? clip(rest, fields[k], true) : rest;
        if (k < fields.length) rest = clip(rest, fields[k], false);
        for (let j = 1; j + 1 < piece.length; j++) buckets[k].push([piece[0], piece[j], piece[j + 1]]);
      }
    }
  });
  if (buckets.some(b => !b.length)) return false;
  meshes.forEach((o, k) => {
    const list = buckets[k], P = new Float32Array(list.length * 9), N = new Float32Array(list.length * 9);
    list.forEach((t, i) => t.forEach((x, j) => { x.p.toArray(P, i * 9 + j * 3); x.n.toArray(N, i * 9 + j * 3); }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.computeBoundingBox(); g.computeBoundingSphere();
    o.geometry = g;
  });
  return true;
}

export function resplitTraps(THREE, byId){
  return resplit(THREE, [byId.upper_traps, byId.mid_traps, byId.lower_traps], [F1, F2]);
}
