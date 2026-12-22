// Many small shapes drawn as one (22 December 2026). A house is some fifty boxes, a flower seven balls, a car a hundred parts, and every one of
// them was a draw call of its own, twice with the shadows: 450 to 620 for a place, before the shadows. Here the shapes that sit side by side in
// the same group are welded into one mesh, their colours moved into the corners of the triangles.
//
// Nothing else in the game has to know. A group still moves, turns and bounces as before, for the welded mesh hangs in that same group, and a
// tap still finds the group it hit. The single shapes are only taken out of the drawing, not thrown away: each is watched, and as soon as
// something moves one, hides it or gives it another paint, it is cut out of the weld and drawn by itself again, from then on.
//
// Left alone: see-through things, pictures and signs (their own texture), what can be tapped by itself (userData.pick), shapes with something
// hanging on them, and any group marked userData.live (its children are counted and moved one by one, like a pair of sliding doors).

const FIELDS = 10;
const snap = (o, a, i) => { const p = o.position, q = o.quaternion, s = o.scale; a[i] = p.x; a[i + 1] = p.y; a[i + 2] = p.z; a[i + 3] = q.x; a[i + 4] = q.y; a[i + 5] = q.z; a[i + 6] = q.w; a[i + 7] = s.x; a[i + 8] = s.y; a[i + 9] = s.z; };
const moved = (o, a, i) => { const p = o.position, q = o.quaternion, s = o.scale; return a[i] !== p.x || a[i + 1] !== p.y || a[i + 2] !== p.z || a[i + 3] !== q.x || a[i + 4] !== q.y || a[i + 5] !== q.z || a[i + 6] !== q.w || a[i + 7] !== s.x || a[i + 8] !== s.y || a[i + 9] !== s.z; };

const weldMats = new Map();
function weldMat(T, m) {
  const rough = m.roughness >= .75 ? .9 : Math.round(m.roughness * 10) / 10, key = [rough, m.metalness, m.side].join('|');
  if (!weldMats.has(key)) weldMats.set(key, new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: m.metalness, side: m.side }));
  return weldMats.get(key);
}
export const isWeldMat = m => { for (const w of weldMats.values()) if (w === m) return true; return false; };

// Weld what is inside root. mix(material): whether its colour stays as it is, so it may go into one mesh with others; any other material is only
// welded with its own kind, so a car's paint can still change colour. Returns { step(): watch the shapes, stats }.
export function weld(T, root, { mix: mayMix = () => false, min = 2 } = {}) {
  const welds = [], v = new T.Vector3(), nm = new T.Matrix3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const free = o => o.type === 'Mesh' && o.isMesh && !o.isInstancedMesh && !o.children.length && o.visible && !o.renderOrder && !o.userData.pick && !o.userData.live && !Array.isArray(o.material) && !o.material.transparent && !o.material.map
    && o.geometry.attributes.position && !o.geometry.attributes.color && !o.geometry.morphAttributes.position && o.geometry.attributes.position.count < 6000 && !o.customDepthMaterial;
  const mixes = m => m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.emissive.getHex() && !m.vertexColors && !m.emissiveMap && !m.normalMap && mayMix(m);
  const kind = o => (mixes(o.material) ? 'k' + weldMat(T, o.material).uuid : 'm' + o.material.uuid) + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);

  function make(parent, list) {
    const mix = mixes(list[0].material); let nv = 0, ni = 0;
    for (const o of list) { const g = o.geometry, n = g.index ? g.index.count : g.attributes.position.count; nv += o.material.flatShading && mix ? n : g.attributes.position.count; ni += n; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = mix ? new Float32Array(nv * 3) : null, idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const range = []; let at = 0, it = 0;
    for (const o of list) {
      o.updateMatrix(); const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index, from = at, flip = o.matrix.determinant() < 0; nm.getNormalMatrix(o.matrix);
      if (o.material.flatShading && mix) { // flat faces: every triangle gets corners of its own, pointing the way the face does
        const n = I ? I.count : P.count;
        for (let i = 0; i < n; i += 3) {
          const k = [0, flip ? 2 : 1, flip ? 1 : 2].map(j => I ? I.getX(i + j) : i + j);
          a.fromBufferAttribute(P, k[0]).applyMatrix4(o.matrix); b.fromBufferAttribute(P, k[1]).applyMatrix4(o.matrix); c.fromBufferAttribute(P, k[2]).applyMatrix4(o.matrix);
          pos.set([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z], at * 3); b.sub(a); c.sub(a); b.cross(c).normalize();
          for (let j = 0; j < 3; j++) { nor[(at + j) * 3] = b.x; nor[(at + j) * 3 + 1] = b.y; nor[(at + j) * 3 + 2] = b.z; idx[it++] = at + j; }
          at += 3;
        }
      } else {
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(o.matrix); pos[(at + i) * 3] = v.x; pos[(at + i) * 3 + 1] = v.y; pos[(at + i) * 3 + 2] = v.z;
          if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(at + i) * 3] = v.x; nor[(at + i) * 3 + 1] = v.y; nor[(at + i) * 3 + 2] = v.z; }
        }
        const n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const j0 = I ? I.getX(i) : i, j1 = I ? I.getX(i + 1) : i + 1, j2 = I ? I.getX(i + 2) : i + 2; idx[it++] = from + j0; idx[it++] = from + (flip ? j2 : j1); idx[it++] = from + (flip ? j1 : j2); }
        at += P.count;
      }
      if (col) { const k = o.material.color; for (let i = from; i < at; i++) { col[i * 3] = k.r; col[i * 3 + 1] = k.g; col[i * 3 + 2] = k.b; } }
      range.push([from, at]);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (col) geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.setIndex(new T.BufferAttribute(idx, 1));
    const mesh = new T.Mesh(geo, mix ? weldMat(T, list[0].material) : list[0].material); mesh.name = 'weld'; mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow; mesh.matrixAutoUpdate = false; mesh.userData.weld = true;
    const w = { mesh, parent, list, range, left: list.length, was: new Float64Array(list.length * FIELDS), mats: list.map(o => o.material) };
    list.forEach((o, i) => snap(o, w.was, i * FIELDS));
    // the single shapes leave the group's list of children but still know their parent
    const out = new Set(list); let k = 0; for (const o of parent.children) if (!out.has(o)) parent.children[k++] = o; parent.children.length = k;
    parent.add(mesh); for (const o of list) o.userData.welded = w; welds.push(w);
    if (!parent.userData.weldRemove) { parent.userData.weldRemove = true; const plain = parent.remove; parent.remove = function (...os) { for (const o of os) if (o?.userData.welded) cut(o.userData.welded, o.userData.welded.list.indexOf(o)); return plain.apply(this, os); }; }
  }
  // Cut one shape out of its weld: its triangles shrink to nothing, and it is drawn by itself.
  function cut(w, i) {
    const o = w.list[i]; if (!o) return; w.list[i] = null; w.left--; o.userData.welded = null; o.userData.live = true; w.parent.children.push(o);
    if (!w.left) { w.mesh.geometry.dispose(); const at = w.parent.children.indexOf(w.mesh); if (at >= 0) w.parent.children.splice(at, 1); w.mesh.parent = null; const k = welds.indexOf(w); if (k >= 0) welds.splice(k, 1); return; }
    const p = w.mesh.geometry.attributes.position, [f, t] = w.range[i]; p.array.fill(0, f * 3, t * 3); p.addUpdateRange(f * 3, (t - f) * 3); p.needsUpdate = true;
  }
  const visit = g => {
    if (g.userData.live) return;
    for (const ch of [...g.children]) if (ch.children.length) visit(ch);
    const sets = new Map(); for (const o of g.children) { if (!free(o)) continue; const k = kind(o); (sets.get(k) || sets.set(k, []).get(k)).push(o); }
    for (const list of sets.values()) if (list.length >= min) make(g, list);
  };
  visit(root);
  let turn = 0;
  return {
    // A quarter of the welds are looked over each frame.
    step() {
      turn = (turn + 1) % 4;
      for (let k = welds.length - 1; k >= 0; k--) { if (k % 4 !== turn) continue; const w = welds[k]; for (let i = 0; i < w.list.length; i++) { const o = w.list[i]; if (o && (!o.visible || o.material !== w.mats[i] || moved(o, w.was, i * FIELDS))) cut(w, i); } }
    },
    get stats() { return { welds: welds.length, shapes: welds.reduce((n, w) => n + w.left, 0) }; },
  };
}
