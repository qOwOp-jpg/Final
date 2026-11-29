// Shake distance and count
export const shakesNeeded = 6;
const strokeDistance = 22;

// Count direction changes while dragging
export function advanceShake(gesture, y) {
  const distance = y - gesture.extreme;
  const direction = Math.sign(distance);
  if (direction === gesture.direction) {
    gesture.extreme = y;
    return false;
  }
  if (Math.abs(distance) < strokeDistance) return false;
  gesture.extreme = y;
  gesture.direction = direction;
  return true;
}

// Render the box and fortune note
export function renderOmikujiTable(table, ritual, stage = 0) {
  const closed = ritual.step === 'shake';
  const image = closed ? 'assets/img/omikuji_box.png' : 'assets/img/omikuji_box-open.png';
  const picture = `<img src="${image}" alt="" draggable="false">`;
  const box = closed ? `<button class="omikuji-box" type="button" data-drag-box data-action="shake"
    aria-label="Fortune box. Drag up and down, tap, or press Enter or Space to shake.">${picture}</button>`
    : ritual.complete ? `<div class="omikuji-box">${picture}</div>`
      : `<button class="omikuji-box omikuji-draw" data-action="unfold" type="button" aria-label="Draw the fortune note">${picture}</button>`;
  const orbit = stage >= 4 ? `<div class="box-relics" aria-hidden="true">${['☽', '✦', '☷', '☽'].map((mark, index) =>
    `<span style="--relic-orbit:${90 * index}deg">${stage === 5 && index % 2 === 0
      ? '<img src="assets/img/18-the-moon.png" alt="">' : mark}</span>`).join('')}</div>` : '';
  table.innerHTML = box + orbit;
}
