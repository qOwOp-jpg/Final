import { arcana } from './tarot-data.js';
import { choose, classifyScore } from './fate-logic.js';

// Card art and spread positions
const backImage = 'assets/img/card-back.png';
const positions = ['Past', 'Present', 'Future'];
const positionReadings = [
  theme => `Look back for signs of ${theme}. That experience may be shaping how you approach things now.`,
  theme => `Pay attention to ${theme} in your current situation. Consider how it affects the choice in front of you.`,
  theme => `Watch for ${theme} as events unfold. Recognizing it early can help you decide how to respond.`,
];
const tarotWeights = [2, 3, 5];
const deck = arcana.map(([name, upright, reversed, uprightScore, reversedScore], number) => {
  const slug = name.toLowerCase().replaceAll(' ', '-');
  return {
    number, name, upright, reversed, uprightScore, reversedScore,
    image: `assets/img/${String(number).padStart(2, '0')}-${slug}.png`,
  };
});

// Build and score possible card spreads
const orientations = deck.flatMap(card => [
  { ...card, flipped: false, score: card.uprightScore },
  { ...card, flipped: true, score: card.reversedScore },
]);
const spreadsByScore = Array.from({ length: 7 }, () => []);

export function tarotTenths(cards) {
  return cards.reduce((sum, card, index) => sum + card.score * tarotWeights[index], 0);
}

for (const past of orientations) {
  for (const present of orientations) {
    if (past.number === present.number) continue;
    for (const future of orientations) {
      if (future.number === past.number || future.number === present.number) continue;
      const cards = [past, present, future];
      spreadsByScore[classifyScore(tarotTenths(cards)) + 3].push(cards);
    }
  }
}

// Choose a spread that matches the daily fate
const thematicSpreads = new Map();
export function prepareTarot(fate, random) {
  if (!thematicSpreads.has(fate.id)) {
    const ranked = spreadsByScore[fate.score + 3].map(cards => ({
      cards,
      rank: cards.reduce((sum, card, index) => sum + (fate.tarotMotifs.includes(card.number) ? index + 1 : 0), 0),
    }));
    const best = ranked.reduce((max, { rank }) => Math.max(max, rank), 0);
    if (!best) throw new Error(`No thematic Tarot spread for ${fate.theme}`);
    thematicSpreads.set(fate.id, ranked
      .filter(({ rank }) => rank >= Math.max(1, best - 1)).map(({ cards }) => cards));
  }
  const candidates = thematicSpreads.get(fate.id);
  const spread = choose(candidates, random) ?? candidates[0];
  const tenths = tarotTenths(spread);
  return {
    fateScore: classifyScore(tenths), fateTheme: fate.theme,
    symbolicResult: { weightedScore: tenths / 10, cards: spread },
  };
}

// Track the deck and drawn cards
export function createTarot(result) {
  return { backs: deck.map(({ number }) => number), cards: [], result };
}

export function drawTarot(ritual, back) {
  const position = ritual.backs.indexOf(back);
  if (position < 0 || ritual.cards.length === positions.length) return null;
  ritual.backs.splice(position, 1);
  const drawn = ritual.result.symbolicResult.cards[ritual.cards.length];
  ritual.cards.push(drawn);
  return drawn;
}

// Render the orbit and spread slots
export function renderTarotTable(table, spread, ritual, stage = 0) {
  const ring = table.querySelector('#tarot-ring');
  ring.innerHTML = ritual.backs.map((back, index, backs) => {
    const degrees = index * 360 / backs.length;
    const angle = degrees * Math.PI / 180;
    const radius = stage >= 5 ? 43.5 - (index % 4) * 1.8 : 43.5;
    const x = 50 + radius * Math.sin(angle);
    const y = 50 - radius * Math.cos(angle);
    const lunarFace = stage >= 5 && index % 7 === 0 ? 'assets/img/18-the-moon.png' : backImage;
    return `<button type="button" data-pick="${back}" aria-label="Draw card ${index + 1} of ${backs.length}"
      style="--card-x:${x}%; --card-y:${y}%; --card-bearing:${degrees}deg; --card-delay:${-(index % 9) * .43}s"
      ${ritual.cards.length === positions.length ? 'disabled' : ''}>
      <img src="${lunarFace}" alt="" draggable="false"></button>`;
  }).join('');
  spread.querySelector('#tarot-draw').hidden = ritual.cards.length === positions.length;
  spread.querySelector('#tarot-slots').innerHTML = positions.map((position, index) => {
    const card = ritual.cards[index];
    return `<div role="group" aria-label="${position}"><span class="tarot-position" aria-hidden="true">${stage >= 5 ? 'FATE' : position}</span><div class="tarot-slot" data-slot="${index}">
      ${card ? `<img src="${card.image}" class="${card.flipped ? 'reversed' : ''}"
        alt="${card.name}, ${card.flipped ? 'reversed' : 'upright'}">` : ''}
      </div></div>`;
  }).join('');
}

// Animate a card from the orbit to its slot
export function captureTarotCard(button) {
  const bounds = button.getBoundingClientRect();
  const style = getComputedStyle(button);
  const angle = value => Number.parseFloat(value) || 0;
  const image = button.querySelector('img');
  const rotation = angle(style.getPropertyValue('--orbit-angle')) + angle(style.rotate)
    + (image ? angle(getComputedStyle(image).rotate) : 0);
  const scale = angle(style.scale) || 1;
  return {
    x: bounds.left + bounds.width / 2,
    y: bounds.top + bounds.height / 2,
    width: button.offsetWidth * scale,
    height: button.offsetHeight * scale,
    rotation: ((rotation % 360 + 540) % 360) - 180,
    image: image?.src ?? backImage,
  };
}

export function animateTarotDraw(source, slot, signal) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !slot.animate) return;
  const destination = slot.getBoundingClientRect();
  if (!destination.width || !source.width) return;
  const traveler = document.createElement('div');
  const back = document.createElement('img');
  back.src = source.image;
  back.alt = '';
  traveler.append(back);
  traveler.className = 'tarot-traveler';
  Object.assign(traveler.style, {
    left: `${destination.left}px`, top: `${destination.top}px`,
    width: `${destination.width}px`, height: `${destination.height}px`,
  });
  document.body.append(traveler);
  const reveal = slot.querySelector('img')?.animate([{ transform: 'perspective(500px) rotateY(-90deg)' },
  { transform: 'perspective(500px) rotateY(0deg)' }], {
    delay: 440, duration: 170, fill: 'backwards',
  });
  const flip = back.animate([
    { transform: `rotate(${source.rotation}deg)` },
    { transform: 'rotate(0deg)', offset: .7 },
    { transform: 'rotateY(90deg)' },
  ], { duration: 440, fill: 'forwards', easing: 'ease-out' });
  const travel = traveler.animate([
    {
      transform: `translate(${source.x - destination.left - destination.width / 2}px, ${source.y - destination.top - destination.height / 2}px)
        scale(${source.width / destination.width}, ${source.height / destination.height})`
    },
    { transform: 'translate(0, 0) scale(1)', offset: .72 },
    { transform: 'translate(0, 0) scale(1)', opacity: 0 },
  ], { duration: 610, easing: 'ease-out' });
  function cancel() {
    reveal?.cancel();
    flip.cancel();
    travel.cancel();
    traveler.remove();
  }
  function cleanup() {
    signal?.removeEventListener('abort', cancel);
    traveler.remove();
  }
  signal?.addEventListener('abort', cancel, { once: true });
  return travel.finished.then(cleanup, cleanup);
}

// Write the interpretation for each card
export function tarotReading(cards, interpretation) {
  return `<p>${interpretation}</p>
    <dl class="tarot-meanings">${cards.map((card, index) => {
    const theme = card.flipped ? card.reversed : card.upright;
    return `<dt>${positions[index]} · ${card.name} (${card.flipped ? 'Reversed' : 'Upright'})</dt>
        <dd>${positionReadings[index](theme)}</dd>`;
  }).join('')}</dl>`;
}
