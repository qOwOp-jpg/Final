import { compatibleResult, choose, hash, seededRandom } from './fate-logic.js';
import { fates } from './fates.js';

// Load the saved browser profile
const key = 'oracle-fate-anchor-v2';
let profile = {};
try {
  profile = JSON.parse(localStorage.getItem(key) ?? localStorage.getItem('oracle-prototype-v1')) ?? {};
} catch {
  // The ritual can still run when storage is unavailable.
}
profile.userId ||= profile.id || (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2));
delete profile.id;
profile.sound ??= false;
profile.soundVolume ??= .55;
profile.hasWitnessedTruth ??= Boolean(profile.day?.endingStatus);

// Get the local calendar date
function localDate(now = new Date()) {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
}

// Clear progress while keeping locked results
export function resetDay(day) {
  // Keep the first result from any method already played, including older saved days.
  day.methodLocks ??= {};
  for (const reading of day.readings ?? []) {
    if (compatibleResult(reading, day)) day.methodLocks[reading.method] ??= reading;
  }
  Object.assign(day, { readings: [], readingCount: 0, methodHistory: [], corruptionLevel: 0, endingStatus: null, flags: {} });
  return day;
}

// Generate a deterministic daily fortune
export function freshDay(date, override, userId = profile.userId) {
  const dailySeed = hash(`${userId}:${date}`);
  const random = seededRandom(dailySeed);
  const score = Math.floor(random() * 7) - 3;
  const fate = override ?? choose(fates.filter(item => item.score === score), random);
  return resetDay({
    localDate: date, dailySeed, fateId: fate.id,
    fateScore: fate.score, fateTheme: fate.theme, fateStatement: fate.meaning,
  });
}

// Save the profile and roll over expired days
export function save() {
  try {
    localStorage.setItem(key, JSON.stringify(profile));
  } catch {
    // Keep the current session usable without storage.
  }
}

export function getDay(date = localDate()) {
  if (profile.day?.localDate !== date) {
    profile.day = freshDay(date);
    save();
  }
  return profile.day;
}

// Count each reading once and advance corruption
const thresholds = [1, 2, 3, 4, 5, 6];

export function recordReading(day, result) {
  if (!compatibleResult(result, day) || result.readingIndex !== day.readingCount + 1) return false;
  day.readings.push({ ...result, timestamp: new Date().toISOString() });
  day.methodHistory.push(result.method);
  day.readingCount++;
  const stage = thresholds.filter(count => count <= day.readingCount).length;
  day.corruptionLevel = Math.max(day.corruptionLevel, stage);
  return true;
}

export { profile };
