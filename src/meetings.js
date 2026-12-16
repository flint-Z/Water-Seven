// Placement and proximity refer to the same floor-space coordinates.
export const repair = { y: 1.72, benchX: 2.59, benchZ: 10.49 };
export const cabinFloor = -0.9738;
export const carPitch = 20.7;
export const coachGap = (carPitch + 2 * 0.952) / 0.89;
export const changeCar = coachGap / 2;
export function roomAt(distance) {
  const back = distance > changeCar;
  const localZ = back ? coachGap - distance : distance;
  return {
    back,
    localZ,
    number: back ? '二号车厢' : '一号车厢',
    bench: localZ > -5.14 && localZ < 10.38,
  };
}
// Local centers of the twelve window-side cushions on Object_25, cabin.glb.
export function seatAt(distance) {
  const { back, localZ } = roomAt(distance);
  const row = Math.max(0, Math.min(11, Math.round((localZ + 4.876) / 1.34)));
  return { back, row, x: 1.064, z: -4.876 + 1.34 * row };
}
export const onPier = (f) => f?.berth?.id === '拆船码头';
