// Reuse the city house kit and waterfront quays. Keep the central doors
// and both waterfall channels of every dock clear.
export const frontage = [];
for (let j = 0; j < 7; j++) {
  const mid = ((j - 1.5) * 2 * Math.PI) / 7;
  for (const side of [-1, 1]) {
    const near = j === 1 || j === 2;
    frontage.push({ j, side, angle: mid + side * 0.11, rows: near ? 4 : 2, edge: near ? 135 : 121 });
  }
}
export function portHouses({ at, box, home, zone, barrel, cyl, dome }) {
  const stone = 0xd5bdab,
    coping = 0xffebc9;
  for (const { j, side, angle, rows } of frontage) {
    zone('Harbour houses');
    for (let row = 0; row < rows; row++) {
      const r = 111.25 + 6.62 * row;
      const y = 2.36 + (rows - row - 1) * (rows === 4 ? 3.11 : 4.05);
      at(angle, r);
      box(0, y * 0.5 - 0.46, 0, 10.72, y + 0.92, 6.83, stone);
      box(0, y, 0, 10.88, 0.34, 6.97, coping);
      for (const s of [-1, 1]) {
        const variant = (j * 3 + row * 7 + side + 4 + s) % 5;
        const height = (rows - row) * 1.73 + 4.34 + variant * 1.36;
        at(angle, r, y + 0.12, 2.54 * s);
        home(4.49 + 0.11 * (variant % 3), height, 5.36, true);
        if (variant === 4) {
          cyl(0, height + 1.06, 0, 1.31, 2.13, 0xffde9d, 1, 12);
          dome(0, height + 2.13, 0, 1.43, 1.41, 1.43, side === 1 ? 0x377986 : 0xaa4831);
        }
        if (row === rows - 1) {
          at(angle, r, 0, 2.54 * s);
          for (const k of [-1, 1]) {
            box(k * 1.15, 0.52, 3.425, 1.56, 1.48, 0.13, 0x344b61);
            barrel(k * 1.15, 1.24, 3.425, 1.56, 0.745, 0.14, 0x344b61);
          }
        }
      }
    }
  }
}
