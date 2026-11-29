// Seeded randomness and deterministic selection
export function hash(text) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

export function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(value ^ (value >>> 15), value | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function choose(items, random) {
  return items[Math.floor(random() * items.length)];
}

// Inputs are integer tenths so values at half-point thresholds are exact.
export function classifyScore(tenths) {
  if (!Number.isInteger(tenths) || tenths < -30 || tenths > 30) {
    throw new RangeError(`Invalid fortune score: ${tenths}`);
  }
  return Math.floor((tenths + 5) / 10);
}

// Check that a reading matches the daily anchor
export function compatibleResult(result, day) {
  return result.fateScore === day.fateScore && result.fateTheme === day.fateTheme;
}
