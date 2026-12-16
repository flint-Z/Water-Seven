// World-space ridge elevations. Both the buildings and the camera use these coordinates.
export const roofs = [
  { id: 3, x: -50, z: -90, w: 8.1, d: 13, top: 47.5, wall: 0xffdfaf, accent: 0x34727a },
  { id: 13, x: -50, z: -20, w: 12, d: 15, top: 35.6, wall: 0xc8dfce, accent: 0x284e62 },
  { id: 23, x: -50, z: 36, w: 8.12, d: 13, top: 22.9, wall: 0xffc7ac, accent: 0x813c32 },
];
const { PI, sin, cos, atan2, hypot } = Math;
export function buildHouse(r, api, H, lod) {
  const { at, box, cap, cyl, ball, aperture, balcony, line } = api;
  const { x, z, w, d, top, wall, accent, id } = r,
    clock = id === 13,
    cream = 0xffedd0,
    stone = 0xb59b90,
    iron = 0x374151,
    gold = 0xeaa350;
  const R = w / 2 + 0.31,
    rise = clock ? 3.47 : 2.68,
    Y = top - rise - 0.2,
    stories = id === 3 ? 11 : clock ? 8 : 5,
    pitch = (Y - H) / stories;
  at(x, 0, z);
  // Full-height masonry runs down into the quay even on the map LOD.
  box(0, (Y - 0.65) / 2, 0, w, Y + 0.65, d, wall);
  box(0, H + 0.28, 0, w + 0.34, 0.81, d + 0.34, stone);
  box(0, H + 0.077, 0, w + 0.62, 0.19, d + 0.62, 0x967668);
  for (let j = 1; j <= stories; j++) box(0, H + j * pitch - 0.15, 0, w + 0.22, 0.17, d + 0.22, cream);
  box(0, Y - 0.04, 0, w + 0.68, 0.27, d + 0.73, cream);
  box(0, Y - 0.28, 0, w + 0.42, 0.14, d + 0.43, accent);
  cap(0, Y, 0, R * 2, rise, d + 0.69, 0xa14336);
  if (lod === 0) return;
  for (let f = 0; f < 4; f++) {
    const a = (f * PI) / 2,
      L = f % 2 ? d : w,
      B = (f % 2 ? w : d) / 2,
      N = L > 10 ? 5 : 3;
    at(x + sin(a) * B, 0, z + cos(a) * B, a);
    for (const s of [-1, 1]) {
      box(s * (L / 2 - 0.22), (Y + H) / 2, 0.063, 0.37, Y - H, 0.17, cream);
      cyl(s * (L / 2 - 0.48), (Y + H) / 2, 0.17, 0.062, Y - H, accent, 1, 8);
      for (let j = 0; j < stories; j++)
        box(s * (L / 2 - 0.48), H + j * pitch + 0.66, 0.18, 0.16, 0.103, 0.16, gold);
    }
    for (let j = 0; j < stories; j++) {
      const y = H + j * pitch;
      for (let k = 0; k < N; k++) {
        const u = ((k - (N - 1) / 2) * (L - 0.82)) / N,
          door = !j && !u;
        aperture(
          u,
          y + (door ? 0.07 : 0.53),
          0.05,
          door ? 1.78 : 1.24,
          pitch - (door ? 0.55 : 1.02),
          door ? 'open' : 'pane',
          accent,
        );
        if (door) {
          for (let s of [-1, 1]) box(s * 0.417, y + 1.1, 0.135, 0.81, 2.14, 0.126, 0x814732);
          box(0, y + 0.132, 0.48, 2.38, 0.259, 1.01, cream);
        } else if (lod === 2 && j && j % 2 === 1 && k === (N - 1) / 2) balcony(u, y + 0.52, 0.12, 1.83);
      }
    }
    if (!(f % 2)) {
      cap(0, Y, 0.365, w - 0.3, rise - 0.19, 0.11, cream);
      cap(0, Y, 0.445, w - 1.06, rise - 0.47, 0.11, clock ? accent : 0xc06046);
      if (clock) {
        const cy = Y + 1.45;
        for (let i = 0; i < 3; i++)
          ball(0, cy, 0.51 + 0.05 * i, 1.34 - 0.091 * i, [gold, iron, cream][i], 1.34 - 0.091 * i, 0.07);
        for (let i = 0; i < 12; i++)
          box(
            sin((i * PI) / 6),
            cy + cos((i * PI) / 6),
            0.694,
            0.064,
            0.182,
            0.043,
            iron,
            0,
            0,
            (-i * PI) / 6,
          );
        for (const [dx, dy] of [
          [0.76, 0.43],
          [-0.41, 0.52],
        ])
          line([0, cy, 0.72], [dx, cy + dy, 0.72], 0.094, iron);
        ball(0, cy, 0.735, 0.105, gold);
      } else
        for (let j = -1; j <= 1; j++) aperture(j * 1.39, Y + 0.29, 0.52, 0.75, 1.22, 'louver', iron);
    }
  }
  at(x, 0, z);
  const D = d + 0.69,
    rows = Math.ceil(D / 0.66),
    cols = clock ? 36 : 30;
  const colors = [0xba4933, 0xc85536, 0xcf603f, 0xc04d36, 0xd26846, 0xc85739];
  for (let i = 0; i < cols; i++) {
    const a = ((i + 0.5) / cols - 0.5) * PI,
      dx = R * cos(a),
      dy = -rise * sin(a),
      b = atan2(dy, dx);
    const U = R * sin(a),
      V = Y + rise * cos(a),
      W = (hypot(dx, dy) * PI) / cols;
    if (lod === 2)
      for (let j = 0; j < rows; j++) {
        const Z = D * ((j + 0.5) / rows - 0.5);
        box(
          U,
          V,
          Z,
          W - 0.009,
          0.103,
          D / rows - 0.015,
          colors[(i * 31 + j * 17 + i * j * 3 + id) % 6],
          0,
          0,
          b,
        );
      }
    const v = a + PI / (2 * cols);
    box((R + 0.039) * sin(v), Y + (rise + 0.04) * cos(v), 0, 0.082, 0.087, D + 0.009, 0xdf744b, 0, 0, b);
  }
  for (let i = 0; i < rows; i++)
    cap(
      0,
      top - 0.2,
      D * ((i + 0.5) / rows - 0.5),
      0.41,
      0.2,
      D / rows - 0.012,
      i % 3 ? 0xee8554 : 0xe47646,
    );
  for (let s of [-1, 1]) {
    const u = s * (R - 1.24),
      v = s * (d * 0.5 - 1.85);
    box(u, Y + 1.52, v, 0.71, 3.21, 0.83, wall);
    for (let j = 0; j < 2; j++) box(u, Y + 2.72 + j * 0.37, v, 0.87, 0.15, 0.97, cream);
    box(u, Y + 3.19, v, 0.58, 0.05, 0.66, iron);
  }
}
