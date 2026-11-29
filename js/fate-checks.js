import { compatibleResult, classifyScore } from './fate-logic.js';
import { categories, fates } from './fates.js';
import { coinFaces, hexagrams, hexagramTenths, identifyHexagram } from './iching.js';
import { generators, prepareReading } from './readings.js';
import { freshDay, recordReading, resetDay } from './state.js';
import { tarotTenths } from './tarot.js';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// Validate the symbolic result for each ritual
function validate(result, day, fate) {
  const { method, symbolicResult: symbol } = result;
  const context = `${method} / ${day.fateTheme}`;
  assert(compatibleResult(result, day) && result.interpretation === day.fateStatement, context);
  if (method === 'tarot') {
    assert(new Set(symbol.cards.map(card => card.number)).size === 3, `Duplicate cards: ${context}`);
    assert(symbol.cards.some(card => fate.tarotMotifs.includes(card.number)), `Missing card motif: ${context}`);
    assert(symbol.cards.every(card => card.score === (card.flipped ? card.reversedScore : card.uprightScore)), context);
    const tenths = tarotTenths(symbol.cards);
    assert(tenths / 10 === symbol.weightedScore && classifyScore(tenths) === day.fateScore, context);
  } else if (method === 'iching') {
    const { original, transformed, lines } = symbol;
    assert(lines.length === 6 && identifyHexagram(lines) === original.id, context);
    const changed = lines.some(line => line === 6 || line === 9);
    assert(changed === Boolean(transformed), context);
    if (changed) assert(identifyHexagram(lines, true) === transformed.id, context);
    assert([original, transformed].filter(Boolean).every(item => item.compatibleThemes.includes(day.fateTheme)), context);
    const tenths = hexagramTenths(original, transformed);
    assert(tenths / 10 === symbol.weightedScore && classifyScore(tenths) === day.fateScore, context);
    for (const line of lines) {
      for (let offset = 0; offset < 3; offset++) {
        assert(coinFaces(line, offset).reduce((total, value) => total + value, 0) === line, context);
      }
    }
  } else {
    assert(symbol.category[0] === categories[day.fateScore + 3][0] && symbol.text.includes(day.fateStatement), context);
  }
}

// Check score boundaries, repeatability, and reset
export function runConsistencyChecks() {
  const boundaries = [[-30, -3], [-26, -3], [-25, -2], [-15, -1], [-5, 0], [5, 1], [15, 2], [25, 3], [30, 3]];
  for (const [tenths, score] of boundaries) assert(classifyScore(tenths) === score, `Threshold ${tenths}`);
  assert(hexagrams.length === 64 && hexagrams.every(item => item.interpretation), 'Incomplete hexagram catalog');
  const methods = Object.keys(generators);
  const reachable = new Set();
  for (let index = 0; index < 120; index++) {
    const date = '2026-11-28';
    const user = `oracle-test-${index}`;
    const anchor = freshDay(date, undefined, user);
    assert(JSON.stringify(anchor) === JSON.stringify(freshDay(date, undefined, user)), 'Seed is not deterministic');
    reachable.add(anchor.fateScore);
  }
  assert(reachable.size === 7, 'Some fortune scores are unreachable');
  const date = '2026-11-28';
  let checked = 0;
  for (const fate of fates) {
    const day = freshDay(date, fate, 'oracle-check');
    const anchor = [day.fateScore, day.fateTheme, day.fateStatement, day.dailySeed].join('|');
    const firstResults = new Map(methods.map(method => [method, JSON.stringify(prepareReading(day, method).symbolicResult)]));
    for (const [method, generate] of Object.entries(generators)) {
      validate({ ...generate(fate, () => 0), method, interpretation: day.fateStatement }, day, fate);
      checked++;
    }
    for (let index = 0; index < 48; index++) {
      const reading = prepareReading(day, methods[index % methods.length]);
      validate(reading, day, fate);
      assert(JSON.stringify(reading.symbolicResult) === firstResults.get(reading.method), 'Ritual result changed during the day');
      assert(JSON.stringify(reading) === JSON.stringify(prepareReading(day, reading.method)), 'Reading is not deterministic');
      assert(recordReading(day, reading) && !recordReading(day, reading), 'Reading counted more than once');
      checked++;
    }
    assert(day.readingCount === 48 && day.methodHistory.length === 48 && day.corruptionLevel === 6, 'Progress mismatch');
    resetDay(day);
    assert(day.readingCount === 0 && anchor === [day.fateScore, day.fateTheme, day.fateStatement, day.dailySeed].join('|'), 'Anchor changed');
    assert(day.corruptionLevel === 0 && day.endingStatus === null && day.readings.length === 0, 'Progress did not reset');
    for (const method of methods) {
      assert(JSON.stringify(prepareReading(day, method).symbolicResult) === firstResults.get(method), 'Reset changed a locked result');
    }
  }
  return { scores: reachable.size, themes: fates.length, resultsChecked: checked };
}
