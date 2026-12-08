// 광배근 상부·하부를 근육결 방향으로 다시 나눠요.
// 원래 모형은 등 가운데(12번 등뼈 높이)에서 가로로 잘려 있어서, 하부가 위팔뼈까지 이어지지 않았어요.
// 광배근 결은 위팔뼈에 붙는 힘줄에서 부채꼴로 퍼지니까, 붙는 곳에서 본 각도로 나눠요:
//   붙는 곳 → 12번 등뼈·1번 허리뼈 사이(가운데 선)를 잇는 선보다 위쪽 결 = 상부 (등뼈·어깨뼈 아래 끝에서 시작)
//   그보다 아래로 가파른 결 = 하부 (허리뼈·엉치뼈·골반에서 시작. 근육 바깥 가장자리를 이뤄요)
// 경계에 걸친 삼각형은 경계선에서 잘라 매끈하게 나눠요.
const SPLIT_Y = .28; // 12번 등뼈와 1번 허리뼈 사이 높이 (뼈 모형 기준)

export function resplitLats(THREE, upper, lower){
  if (!upper || !lower || upper.meshes.length !== 1 || lower.meshes.length !== 1) return false;
  const A = upper.meshes[0], B = lower.meshes[0];
  A.updateWorldMatrix(true, false); B.updateWorldMatrix(true, false);
  if (!A.matrixWorld.equals(B.matrixWorld) || !A.geometry.attributes.normal || !B.geometry.attributes.normal) return false;
  // 붙는 곳(위팔뼈 쪽 끝): 상부에서 가장 바깥쪽 꼭짓점들의 평균 (좌우 따로)
  const pa = A.geometry.attributes.position, ins = {};
  [1, -1].forEach(s => {
    let mx = 0; for (let i = 0; i < pa.count; i++) mx = Math.max(mx, pa.getX(i) * s);
    const c = new THREE.Vector3(); let k = 0;
    for (let i = 0; i < pa.count; i++) if (pa.getX(i) * s > mx - .02){ c.x += pa.getX(i); c.y += pa.getY(i); c.z += pa.getZ(i); k++; }
    ins[s] = c.divideScalar(k || 1);
  });
  // 결 각도 - 경계 각도 (양수 = 하부)
  const f = (p, s) => { const I = ins[s]; return Math.atan2(I.y - p.y, Math.abs(I.x) - Math.abs(p.x)) - Math.atan2(I.y - SPLIT_Y, Math.abs(I.x)); };
  const up = [], lo = [];
  const V = (g, i) => ({p:new THREE.Vector3().fromBufferAttribute(g.attributes.position, i), n:new THREE.Vector3().fromBufferAttribute(g.attributes.normal, i)});
  const mix = (a, b, t) => ({p:a.p.clone().lerp(b.p, t), n:a.n.clone().lerp(b.n, t).normalize()});
  [A.geometry, B.geometry].forEach(g => {
    const idx = g.index ? g.index.array : null, n = idx ? idx.length : g.attributes.position.count;
    for (let i = 0; i < n; i += 3){
      const v = [0, 1, 2].map(j => V(g, idx ? idx[i + j] : i + j));
      const s = (v[0].p.x + v[1].p.x + v[2].p.x) >= 0 ? 1 : -1, d = v.map(x => f(x.p, s));
      const pos = d.filter(x => x > 0).length;
      if (pos === 0){ up.push(v); continue; }
      if (pos === 3){ lo.push(v); continue; }
      // 경계에 걸침: 혼자 다른 쪽 꼭짓점 k를 기준으로 잘라요 (삼각형 1개 + 사각형 1개)
      const k = d.findIndex(x => (x > 0) === (pos === 1)), a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3];
      const da = d[k], db = d[(k + 1) % 3], dc = d[(k + 2) % 3];
      const ab = mix(a, b, da / (da - db)), ac = mix(a, c, da / (da - dc));
      const one = [a, ab, ac], quad = [[ab, b, c], [ab, c, ac]];
      if (pos === 1){ lo.push(one); quad.forEach(q => up.push(q)); } else { up.push(one); quad.forEach(q => lo.push(q)); }
    }
  });
  if (!up.length || !lo.length) return false;
  const build = list => {
    const P = new Float32Array(list.length * 9), N = new Float32Array(list.length * 9);
    list.forEach((t, i) => t.forEach((x, j) => { x.p.toArray(P, i * 9 + j * 3); x.n.toArray(N, i * 9 + j * 3); }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  };
  A.geometry = build(up); B.geometry = build(lo);
  return true;
}
