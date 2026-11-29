import { compatibleResult, hash, seededRandom } from './fate-logic.js';
import { fates } from './fates.js';
import { prepareIChing } from './iching.js';
import { prepareTarot } from './tarot.js';

// Choose a fortune slip for the daily result
function prepareOmikuji(fate, random) {
  const variations = [
    fate.meaning,
    `${fate.poem} ${fate.meaning}`,
    `${fate.meaning} Let this image guide your reflection today: ${fate.poem}`,
  ];
  const variant = Math.floor(random() * variations.length);
  const number = (Number(fate.id.slice(2)) - 1) * variations.length + variant + 1;
  return {
    fateScore: fate.score, fateTheme: fate.theme,
    symbolicResult: { number, category: fate.category, verse: fate.verse, text: variations[variant] },
  };
}

// Reuse or generate the locked ritual result
export const generators = { tarot: prepareTarot, iching: prepareIChing, omikuji: prepareOmikuji };

export function prepareReading(day, method) {
  const readingIndex = day.readingCount + 1;
  let reading = day.methodLocks?.[method] ?? day.readings.find(result => result.method === method && compatibleResult(result, day));
  if (!reading || !compatibleResult(reading, day)) {
    const data = fates.find(fate => fate.id === day.fateId);
    const fate = { ...data, meaning: day.fateStatement };
    const generate = generators[method];
    const random = seededRandom(hash(`${day.dailySeed}:${method}`));
    reading = generate(fate, random);
    if (!compatibleResult(reading, day)) reading = generate(fate, () => 0);
  }
  if (!compatibleResult(reading, day)) throw new Error(`Unable to match ${method} to the daily fate`);
  return { ...reading, method, interpretation: day.fateStatement, readingIndex, timestamp: null };
}
