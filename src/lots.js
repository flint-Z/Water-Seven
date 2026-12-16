// Stable per-frontage variation. The two owners of each party wall use the
// same boundary. The central arcade and navigable passages stay in place.
const palettes = [
  [0xa54332, 0xc86943, 0x52716a, 0x8f3b34, 0xb95636, 0x305874, 0xca7445],
  [0xc27b43, 0x9e4131, 0x3c716a, 0xb86340, 0x357d80, 0xeb9756, 0x854c44],
  [0x984132, 0x553f55, 0xbd4e36, 0xb46440, 0x956053, 0x30637a, 0xad3735],
  [0x3b6a86, 0x298581, 0xad5637, 0x486580, 0xa63c30, 0x44745f, 0x44657b],
  [0xcc6c37, 0x8f3031, 0x3b6f6a, 0xb94f3c, 0xc1814f, 0x995445, 0x984737],
];
const stucco = [
  0xffeaca, 0xe9ac90, 0xffd189, 0xa4c7ca, 0xffe0b3, 0xe99983, 0xb3cfc0, 0xf3c5a1, 0xe5ced0, 0xfff0d3,
  0xddae86,
];
export function sampleLot(seed, k) {
  let n = Math.imul(seed + 771, 0x9e3779b1) ^ Math.imul(k + 87, 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function paletteFor(seed, k, deck) {
  const roofs = palettes[deck % palettes.length];
  return {
    roof: roofs[Math.floor(sampleLot(seed + 15, k) * roofs.length)],
    tint: stucco[Math.floor(sampleLot(seed + 6, k) * stucco.length)],
  };
}
export function terraceLot(d, j, s, k, grid) {
  const seed = 223 * d + 13 * j + 3 * s,
    num = grid.num,
    cell = grid.cell;
  const arch = s < 0 ? Math.floor(num / 2) : -2;
  const edge = (i) =>
    i === 0 || i === num || i === arch || i === arch + 1 ? 0 : (sampleLot(seed, i) - 0.5) * 0.263;
  const l = edge(k),
    r = edge(k + 1);
  const height = sampleLot(seed + 20, k);
  const landing = j === 7 && s === 1 && k === [3, 2, 2, 1, 0][d - 1];
  const floors = landing
    ? 2 + Number(d === 3)
    : height < 0.23
      ? 1
      : height < 0.63
        ? 2
        : height < 0.91
          ? 3
          : 4;
  const pitch = landing ? 1 : 0.56 + sampleLot(seed + 27, k) * 0.71;
  const inset = landing ? 0 : sampleLot(seed + 9, k) * 0.43 - 0.16;
  const width = cell * (1 + r - l) * (0.84 + 0.093 * sampleLot(seed + 4, k));
  return {
    ...paletteFor(seed, k, d - 1),
    floors,
    pitch,
    inset,
    width,
    landing,
    angle:
      grid.angle(((j + 0.5) * Math.PI) / 4, s, k) +
      (s * (l + r) * 0.5 * cell) / (101.25 - 14.72 * (d - 1)),
    detail: sampleLot(seed + 31, k),
  };
}
