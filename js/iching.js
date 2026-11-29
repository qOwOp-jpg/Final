import { choose, classifyScore } from './fate-logic.js';
import { hexagramImages } from './iching-images.js';

// Earlier Heaven (先天八卦), clockwise from the south-facing top.
const ringTrigrams = ['☰', '☴', '☵', '☶', '☷', '☳', '☲', '☱'];
// Lookup order is 乾、兌、離、震、巽、坎、艮、坤, with bits read bottom to top.
const bits = ['111', '110', '101', '100', '011', '010', '001', '000'];
// Rows are upper trigrams and columns are lower trigrams, in the order above.
const numbers = [
  [1, 10, 13, 25, 44, 6, 33, 12],
  [43, 58, 49, 17, 28, 47, 31, 45],
  [14, 38, 30, 21, 50, 64, 56, 35],
  [34, 54, 55, 51, 32, 40, 62, 16],
  [9, 61, 37, 42, 57, 59, 53, 20],
  [5, 60, 63, 3, 48, 29, 39, 8],
  [26, 41, 22, 27, 18, 4, 52, 23],
  [11, 19, 36, 24, 46, 7, 15, 2],
];
const names = [
  '乾 The Creative', '坤 The Receptive', '屯 Difficulty at the Beginning', '蒙 Youthful Folly',
  '需 Waiting', '訟 Conflict', '師 The Army', '比 Holding Together', '小畜 Small Taming',
  '履 Treading', '泰 Peace', '否 Standstill', '同人 Fellowship', '大有 Great Possession',
  '謙 Modesty', '豫 Enthusiasm', '隨 Following', '蠱 Repairing What Has Spoiled',
  '臨 Approach', '觀 Contemplation', '噬嗑 Biting Through', '賁 Grace', '剝 Splitting Apart',
  '復 Return', '無妄 Innocence', '大畜 Great Taming', '頤 Nourishment', '大過 Great Exceeding',
  '坎 The Abysmal', '離 The Clinging', '咸 Influence', '恆 Duration', '遯 Retreat',
  '大壯 Great Power', '晉 Progress', '明夷 Darkening of the Light', '家人 The Family',
  '睽 Opposition', '蹇 Obstruction', '解 Deliverance', '損 Decrease', '益 Increase',
  '夬 Breakthrough', '姤 Coming to Meet', '萃 Gathering Together', '升 Pushing Upward',
  '困 Oppression', '井 The Well', '革 Revolution', '鼎 The Cauldron', '震 The Arousing',
  '艮 Keeping Still', '漸 Gradual Development', '歸妹 The Marrying Maiden', '豐 Abundance',
  '旅 The Wanderer', '巽 The Gentle', '兌 The Joyous', '渙 Dispersion', '節 Limitation',
  '中孚 Inner Truth', '小過 Small Exceeding', '既濟 After Completion', '未濟 Before Completion',
];

// These project-specific scores and themes are narrative interpretations.
const groups = [
  [-3, 'Collapse', [23, 28, 51]], [-3, 'Confinement', [29, 33, 60]],
  [-3, 'Unavoidable Loss', [41, 43, 56]], [-2, 'Obstruction', [12, 39, 47]],
  [-2, 'Uncertainty', [4, 59, 64]], [-2, 'Conflict', [6, 38, 44]],
  [-1, 'Delay', [3, 5, 9]], [-1, 'Disappointment', [7, 36, 54]],
  [-1, 'Instability', [21, 25, 49]], [0, 'Balance', [15, 61, 63]],
  [0, 'Reflection', [20, 22, 27]], [0, 'Stillness', [26, 32, 52]],
  [1, 'Recovery', [18, 24, 40]], [1, 'Gradual Progress', [10, 48, 57]],
  [1, 'Patience', [16, 19, 62]], [2, 'Opportunity', [14, 17, 34]],
  [2, 'Harmony', [8, 11, 13, 37]], [2, 'Growth', [31, 42, 53]],
  [3, 'Fulfillment', [2, 45, 55, 58]], [3, 'Achievement', [1, 46, 50]],
  [3, 'Transformation', [30, 35]],
];
const relatedThemes = {
  12: ['Confinement'], 14: ['Fulfillment'], 19: ['Opportunity'],
  42: ['Achievement'], 47: ['Collapse'], 52: ['Patience'],
  53: ['Gradual Progress'], 59: ['Instability'],
};
const meanings = [
  'Bring the work into form.', 'Make room for what is ready to arrive.', 'The start resists a hurried step.',
  'An incomplete picture invites mistakes.', 'Prepare while the moment is still forming.',
  'A dispute draws the sides further apart.', 'The outcome depends on discipline under strain.',
  'Support grows through mutual reliance.', 'Small restraints hold back a larger movement.',
  'Careful steps make a difficult crossing possible.', 'Different forces can work in accord.',
  'Movement narrows as cooperation fails.', 'Common purpose can bridge differences.',
  'Resources make a larger undertaking possible.', 'Moderation gives each side room.',
  'Give enthusiasm time to become action.', 'An opening appears when you adapt.',
  'Careful repair can restore what was lost.', 'Advance in stages as the opening approaches.',
  'A wider view makes patterns visible.', 'Pressure can expose a hidden fault.',
  'Look beneath the surface before judging.', 'The outer layers are coming apart.',
  'A small return can begin a recovery.', 'An unexpected turn unsettles plans.',
  'Strength can be held in reserve.', 'Notice what you take in and what sustains you.',
  'A burden strains the structure that carries it.', 'The way through feels tightly bounded.',
  'Clarity alters how the next step can be taken.', 'Small influences gather strength.',
  'A steady practice holds its shape over time.', 'Retreat exposes the limits of your options.',
  'Strength creates an opening when used carefully.', 'A broader view changes what is possible.',
  'Visible progress falls short of what was hoped.', 'Shared roles can support each other.',
  'Opposing views pull the situation apart.', 'Direct movement meets resistance.',
  'An old constraint begins to loosen.', 'What has diminished cannot be held as before.',
  'Support amplifies a small beginning.', 'A decisive break demands that something be left behind.',
  'An encounter brings incompatible intentions together.', 'Separate efforts come together.',
  'Steady ascent brings work to completion.', 'Pressure constrains movement.',
  'Return to a reliable source and build gradually.', 'Old conditions shift before new ones settle.',
  'A vessel gives finished work a lasting form.', 'A shock exposes what cannot hold.',
  'Quiet makes a stable point visible.', 'Growth comes through gradual development.',
  'An arrangement may give less than it promised.', 'Abundance makes the result visible.',
  'The traveler cannot carry everything forward.', 'Repeated gentle effort makes progress.',
  'Joy can be shared and acknowledged.', 'A familiar pattern disperses before it is understood.',
  'A boundary defines how far you can move.', 'A steady center helps competing demands settle.',
  'Small steps are enough for now.', 'Completion calls for care to keep things steady.',
  'The crossing is close, but its outcome remains uncertain.',
];
// Build the hexagram catalog
export const hexagrams = names.map((name, index) => {
  const id = index + 1;
  const upper = numbers.findIndex(row => row.includes(id));
  const lower = numbers[upper].indexOf(id);
  const [baseScore, theme] = groups.find(([, , ids]) => ids.includes(id));
  const [chineseName, ...english] = name.split(' ');
  return {
    id, chineseName, englishName: english.join(' '), lines: [...(bits[lower] + bits[upper])].map(Number),
    baseScore, compatibleThemes: [theme, ...(relatedThemes[id] ?? [])], interpretation: meanings[index],
    image: hexagramImages[index],
  };
});

export function hexagramName(number) {
  const { chineseName, englishName } = hexagrams[number - 1];
  return `${number} · <span lang="zh-Hant">${chineseName}</span> ${englishName}`;
}

// Identify and score original and changing lines
export function identifyHexagram(lines, transformed = false) {
  const pattern = lines.map(line => Number(line === 7 || (transformed ? line === 6 : line === 9))).join('');
  return numbers[bits.indexOf(pattern.slice(3))][bits.indexOf(pattern.slice(0, 3))];
}

const hexagramWeights = [4, 6];
export function hexagramTenths(original, transformed) {
  return transformed
    ? original.baseScore * hexagramWeights[0] + transformed.baseScore * hexagramWeights[1]
    : original.baseScore * 10;
}

// Choose hexagrams that match the daily fate
export function prepareIChing(fate, random) {
  const thematic = hexagrams.filter(item => item.compatibleThemes.includes(fate.theme));
  const candidates = thematic.flatMap(original => thematic.map(target => {
    const transformed = original === target ? null : target;
    return { original, transformed, tenths: hexagramTenths(original, transformed) };
  })).filter(candidate => classifyScore(candidate.tenths) === fate.score);
  const fallback = candidates.find(candidate => !candidate.transformed);
  if (!fallback) throw new Error(`No stable hexagram for ${fate.theme}`);
  const { original, transformed, tenths } = choose(candidates, random) ?? fallback;
  const lines = original.lines.map((bit, index) => {
    const changing = transformed && bit !== transformed.lines[index];
    return bit ? (changing ? 9 : 7) : (changing ? 6 : 8);
  });
  return {
    fateScore: classifyScore(tenths), fateTheme: fate.theme,
    symbolicResult: { original, transformed, weightedScore: tenths / 10, lines },
  };
}

// Translate line values into coin faces
export function coinFaces(line, offset) {
  return Array.from({ length: 3 }, (_, index) => ((index + offset) % 3 < line - 6 ? 3 : 2));
}

const flipDuration = 520;
const flipStagger = 55;
export const coinCastDuration = flipDuration + 2 * flipStagger;

// Render the hexagram and animated coins
export function renderIChingTable(table, ritual) {
  const { lines, cast, faces, nextFaces, complete } = ritual;
  const casting = Boolean(nextFaces);
  const marks = lines.map((line, index) => {
    const visible = index < cast;
    const kind = line === 6 || line === 8 ? 'Yin' : 'Yang';
    const changing = visible && (line === 6 || line === 9);
    const label = visible ? `${kind}${changing ? ', changing' : ''}` : 'Empty';
    return `<div class="line ${visible ? kind.toLowerCase() : 'empty'} ${changing ? 'changing' : ''}"
      role="img" aria-label="Line ${index + 1}: ${label}"></div>`;
  }).reverse().join('');
  const symbols = ringTrigrams.map((mark, index) => {
    const angle = index * Math.PI / 4;
    return `<span style="--trigram-x:${50 + 40 * Math.sin(angle)}%; --trigram-y:${50 - 40 * Math.cos(angle)}%">${mark}</span>`;
  }).join('');
  const coins = Array.from({ length: 3 }, (_, index) => {
    const face = faces[index] ?? 3;
    const start = face === 3 ? 0 : 180;
    const end = (nextFaces?.[index] === 2 ? 180 : 0) + 720;
    const label = face === 3 ? 'Yang, 3' : 'Yin, 2';
    return `<button class="iching-coin" type="button" data-action="cast" data-coin="${index}"
      aria-label="Coin ${index + 1}, ${label}${complete ? '' : '. Cast three coins'}" ${casting || complete ? 'disabled' : ''}>
      <span class="coin-disc" style="--coin-start:${start}deg; --coin-end:${end}deg;
        --coin-duration:${flipDuration}ms; --coin-delay:${index * flipStagger}ms">
        <img src="assets/img/coin-front.png" alt="" draggable="false">
        <img class="coin-back" src="assets/img/coin-back.png" alt="" draggable="false">
      </span></button>`;
  }).join('');
  table.innerHTML = `<div class="bagua">
    <div class="trigrams" aria-hidden="true">${symbols}</div>
    <div class="lines" aria-label="Hexagram lines">${marks}</div>
    </div><div class="coins ${casting ? 'casting' : ''}" role="group" aria-label="Three coins" aria-busy="${casting}">${coins}</div>`;
}

