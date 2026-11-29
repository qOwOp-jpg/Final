const phaseNames = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous',
  'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];

let cachedRequest;
let renderRevision = 0;

// Fetch and cache daily moon data
function fetchMoon(date) {
  if (cachedRequest?.date === date) return cachedRequest.result;
  // Use fixed campus-area coordinates and evaluate the phase at noon in the browser's timezone.
  const params = new URLSearchParams({
    lat: '43.55', lng: '-79.66', date,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  });
  const result = fetch(`https://api.sunrise-sunset.org/v2?${params}`, {
    signal: AbortSignal.timeout(6000),
  }).then(async response => {
    if (!response.ok) return null;
    const { moon_phase: name, moon_illumination: illumination } = await response.json();
    if (!phaseNames.includes(name) || !Number.isFinite(illumination)
      || illumination < 0 || illumination > 100) return null;
    return { name, illumination };
  }).catch(() => null);
  cachedRequest = { date, result };
  return result;
}

// Show a local estimate and refresh it with API data
export function renderMoon(date, stage, preview) {
  const revision = ++renderRevision;
  const time = new Date(`${date}T12:00:00`).getTime();
  const cycles = (time - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.53059;
  const estimate = cycles - Math.floor(cycles);
  const phase = preview ?? estimate;
  const label = new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(time);
  document.querySelector('#moon').disabled = stage !== 5;
  const name = phaseNames[Math.round(phase * 8) % 8];
  paintMoon(label, stage, phase, preview === undefined ? `${name} (estimate)` : name);
  if (preview !== undefined || stage >= 6) return;

  void fetchMoon(date).then(moon => {
    if (!moon || revision !== renderRevision) return;
    const fraction = Math.acos(1 - 2 * moon.illumination / 100) / (2 * Math.PI);
    const waning = moon.name.startsWith('Waning') || moon.name === 'Last Quarter'
      || (['New Moon', 'Full Moon'].includes(moon.name) && estimate >= .5);
    paintMoon(label, stage, waning ? 1 - fraction : fraction, moon.name, moon.illumination);
  });
}

// Draw the lunar shadow and date label
function paintMoon(label, stage, phase, name, illumination) {
  const displayed = stage >= 6 ? 0 : stage >= 3 ? (1.22 - phase) % 1 : phase;
  const width = Math.max(.01, Math.abs(Math.cos(displayed * 2 * Math.PI)) * 100);
  const waxing = displayed < .5;
  const crescent = displayed < .25 || displayed > .75;
  document.querySelector('#shadow').setAttribute('d',
    `M 100 0 A 100 100 0 0 ${Number(!waxing)} 100 200 A ${width} 100 0 0 ${Number(waxing !== crescent)} 100 0 Z`);
  const percentage = stage < 3 && illumination !== undefined ? ` · ${Math.round(illumination)}% lit` : '';
  document.querySelector('#lunar-date').textContent = `${label} · ${stage >= 6 ? 'Eclipse' : name}${percentage}`;
}
