import * as T from 'three';

// Only static masonry. Preserve the source transforms and material colours, and
// upload a new list only when the visible subset changes. The reflection uses
// the same list as the main view to keep both shorelines in agreement.
export function shorelineDetail(meshes) {
  const entries = [],
    size = new T.Vector3(),
    M = new T.Matrix4();
  for (const o of meshes) {
    if (!o.isInstancedMesh || o.count < 32 || !o.instanceColor || o.name.includes(':water')) continue;
    if (!o.boundingSphere) o.computeBoundingSphere();
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    o.geometry.boundingBox.getSize(size);
    const n = o.count,
      coords = new Float32Array(4 * n);
    const outer = o.name.startsWith('Outer/'),
      track = o.name.startsWith('Sea Railway:');
    for (let i = 0; i < n; i++) {
      o.getMatrixAt(i, M);
      const a = M.elements;
      const x = size.x * Math.hypot(a[0], a[1], a[2]),
        y = size.y * Math.hypot(a[4], a[5], a[6]),
        z = size.z * Math.hypot(a[8], a[9], a[10]);
      const extent = Math.sqrt(Math.max(x * y, y * z, x * z));
      const reach = outer
        ? Math.max(105, extent * 54)
        : track
          ? Math.max(58, extent * 56)
          : Math.max(27, extent * 134);
      coords[i * 4] = a[12];
      coords[i * 4 + 1] = a[13];
      coords[i * 4 + 2] = a[14];
      coords[i * 4 + 3] = reach * reach;
    }
    const matrix = o.instanceMatrix,
      color = o.instanceColor;
    matrix.setUsage(T.DynamicDrawUsage);
    color.setUsage(T.DynamicDrawUsage);
    entries.push({
      o,
      n,
      coords,
      mat: matrix.array.slice(),
      rgb: color.array.slice(),
      ids: Int32Array.from({ length: n }, (_, k) => k),
    });
  }
  let lastX = Infinity,
    lastY = Infinity,
    lastZ = Infinity,
    lastFull = true;
  const pos = new T.Vector3(),
    inv = new T.Matrix4();
  return (camera, full = false) => {
    if (!entries.length || (full && lastFull)) return;
    const parent = entries[0].o.parent;
    parent.updateWorldMatrix(true, false);
    inv.copy(parent.matrixWorld).invert();
    pos.copy(camera.position).applyMatrix4(inv);
    const x = pos.x,
      y = pos.y,
      z = pos.z;
    if (!full && !lastFull && (x - lastX) ** 2 + (y - lastY) ** 2 + (z - lastZ) ** 2 < 36) return;
    lastX = x;
    lastY = y;
    lastZ = z;
    lastFull = full;
    for (const { o, n, coords: c, ids, mat, rgb } of entries) {
      let count = 0,
        dirty = false;
      const m = o.instanceMatrix.array,
        col = o.instanceColor.array;
      for (let i = 0, k = 0; i < n; i++, k += 4) {
        if (!full && (c[k] - x) ** 2 + (c[k + 1] - y) ** 2 + (c[k + 2] - z) ** 2 > c[k + 3]) continue;
        if (ids[count] !== i) {
          ids[count] = i;
          dirty = true;
          for (let u = 0; u < 16; u++) m[count * 16 + u] = mat[16 * i + u];
          for (let u = 0; u < 3; u++) col[count * 3 + u] = rgb[3 * i + u];
        }
        count++;
      }
      o.count = count;
      o.visible = count > 0;
      if (dirty) {
        o.instanceMatrix.needsUpdate = true;
        o.instanceColor.needsUpdate = true;
      }
    }
  };
}
