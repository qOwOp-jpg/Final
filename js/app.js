import { categories, fates, stages } from './fates.js';
import { coinCastDuration, coinFaces, hexagramName, hexagrams, renderIChingTable } from './iching.js';
import { advanceShake, renderOmikujiTable, shakesNeeded } from './omikuji.js';
import { renderMoon } from './moon.js';
import { freshDay, getDay, profile, recordReading, resetDay, save } from './state.js';
import { playEffect, setAudioIntensity, setOverloadAudio, setSound, setVolume } from './audio.js';
import { anomalyRegistry, collapseFragments, createCorruption } from './corruption.js';
import { createOverload } from './overload.js';
import { animateTarotDraw, captureTarotCard, createTarot, drawTarot, renderTarotTable, tarotReading } from './tarot.js';
import { prepareReading } from './readings.js';
import { runConsistencyChecks } from './fate-checks.js';

// Ritual names, titles, and guidance
const methods = {
  tarot: ['Tarot', 'Turn three cards for past, present, and future.', '✦'],
  iching: ['I Ching', 'Cast three coins to build a six-line hexagram.', '☷'],
  omikuji: ['Omikuji', 'Shake the box and draw a numbered fortune.', '御'],
};
const lunarTitles = [
  'The Lunar Oracle', 'The Lunar Oracle', 'The Lunar Oracle', 'The Oracle',
  'The Oracle Is...', 'The Oracle Is Lying', 'Oracle Internal System',
];
const lunarGuidance = [
  'Choose a ritual. Discover what awaits you.', 'Choose a ritual. Discover what awaits you.',
  'Seek another answer.', 'Does the answer seem familiar?',
  'What answer are you looking for?', 'There is nowhere else to look.',
];
// Page elements and settings
const view = document.querySelector('#view');
const paths = document.querySelector('#ritual-paths');
const tarotTable = document.querySelector('#tarot-table');
const tarotSpread = document.querySelector('#tarot-spread');
const tarotInstructions = document.querySelector('#tarot-instructions');
const ichingTable = document.querySelector('#iching-table');
const ichingInstructions = document.querySelector('#iching-instructions');
const omikujiTable = document.querySelector('#omikuji-table');
const omikujiInstructions = document.querySelector('#omikuji-instructions');
const orbit = paths.parentElement;
const audio = document.querySelector('#audio');
const volume = document.querySelector('#sound-volume');
const settingsMenu = document.querySelector('#settings');
const resetPrompt = document.querySelector('#reset-code');
const compactLayout = matchMedia('(max-width: 767px)');

function updateSettingsMenu() {
  settingsMenu.open = !compactLayout.matches;
}
compactLayout.addEventListener('change', updateSettingsMenu);
updateSettingsMenu();

// Overload and starfield setup
const overload = createOverload(document.querySelector('#overload'), level => {
  setOverloadAudio(profile.sound ? level : 0);
});
const starfield = document.querySelector('#starfield');
const stars = document.createDocumentFragment();
const starCount = compactLayout.matches ? 108 : 240;
for (let index = 0; index < starCount; index++) {
  const star = document.createElement('span');
  const bright = index % 4 === 0;
  star.classList.toggle('bright-star', bright);
  star.style.setProperty('--star-x', `${Math.random() * 100}%`);
  star.style.setProperty('--star-y', `${Math.random() * 100}%`);
  star.style.setProperty('--star-size', `${bright ? 2 + Math.random() : 1 + Math.random()}px`);
  star.style.setProperty('--star-opacity', `${.2 + Math.random() * .55}`);
  star.style.setProperty('--star-drift', `${(Math.random() - .5) * 9}px`);
  star.style.setProperty('--star-period', `${24 + Math.random() * 24}s`);
  star.style.setProperty('--star-delay', `${-Math.random() * 48}s`);
  stars.append(star);
}
starfield.append(stars);

// Active session and corruption controller
let day = getDay();
let simulated = false;
let moonPreview;
let scene;
let ritual;
let castTimer;
let ritualMotion;
let audioUnlocked = false;
const garbledPassages = new Map();
const fate = () => fates.find(entry => entry.id === day.fateId);
const corruption = createCorruption({
  layer: document.querySelector('#corruption-effects'),
  moon: document.querySelector('#moon'),
  play: playEffect,
  blocked: () => overload.active || resetPrompt.open,
  automatic(method) {
    const selector = {
      tarot: '#tarot-ring [data-pick]:enabled',
      iching: '#iching-table [data-action="cast"]:enabled',
      omikuji: '#omikuji-table [data-action]:enabled:not(.dragging)',
    }[method];
    const control = selector && document.querySelector(selector);
    if (!control) return false;
    control.click();
    return true;
  },
});
volume.value = Math.round(profile.soundVolume * 100);
setVolume(profile.soundVolume);

// Save, reset, and roll over the day
function persist() {
  if (!simulated) save();
}

function resetProgress() {
  refreshDay();
  garbledPassages.clear();
  overload.stop();
  corruption.stop();
  setOverloadAudio(null);
  resetDay(day);
  moonPreview = undefined;
  persist();
  open('home');
}

function refreshDay() {
  if (simulated) return false;
  const currentDay = getDay();
  if (currentDay === day) return false;
  day = currentDay;
  garbledPassages.clear();
  overload.stop();
  setOverloadAudio(null);
  open('home');
  return true;
}

// Scramble a few words in the oracle's late-stage dialogue.
function garbleText(element) {
  if (!element || day.corruptionLevel < 3) return;
  const original = element.textContent;
  const parts = original.split(/([a-z]{4,})/i);
  const key = `${day.corruptionLevel}:${original}`;
  if (!garbledPassages.has(key)) {
    const candidates = [...parts.keys()].filter(index => index % 2);
    const selected = new Map();
    const count = Math.min(candidates.length, day.corruptionLevel - 2);
    const glyphs = '#%&?+~=';
    for (let remaining = count; remaining > 0; remaining--) {
      const [index] = candidates.splice(Math.floor(Math.random() * candidates.length), 1);
      selected.set(index, parts[index].replace(/./g, () => glyphs[Math.floor(Math.random() * glyphs.length)]));
    }
    garbledPassages.set(key, selected);
  }
  const selected = garbledPassages.get(key);
  if (!selected.size) return;

  element.replaceChildren(...parts.map((part, index) => {
    if (!selected.has(index)) return part;
    const word = document.createElement('span');
    word.className = 'garbled-word';
    word.tabIndex = 0;
    const clear = document.createElement('span');
    clear.textContent = part;
    const garbled = document.createElement('span');
    garbled.className = 'garbled-glyphs';
    garbled.setAttribute('aria-hidden', 'true');
    garbled.textContent = selected.get(index);
    word.append(clear, garbled);
    function reveal() {
      selected.delete(index);
      word.classList.add('is-revealed');
    }
    word.addEventListener('pointerenter', reveal, { once: true });
    word.addEventListener('focus', reveal, { once: true });
    word.addEventListener('click', reveal, { once: true });
    return word;
  }));
}

// Update the title, guidance, and moon
function updateAtmosphere() {
  const stage = day.corruptionLevel;
  document.body.dataset.stage = stage;
  const heading = lunarTitles[stage];
  document.title = heading;
  document.querySelector('#title').textContent = heading;
  document.querySelector('#subtitle').hidden = stage >= 6;
  const guidance = document.querySelector('#guidance');
  guidance.hidden = scene !== 'home';
  guidance.textContent = stage <= 1 && profile.hasWitnessedTruth
    ? 'Welcome back. The moon remembers.' : lunarGuidance[stage] ?? '';
  if (!guidance.hidden) garbleText(guidance);
  document.querySelector('#signal').textContent = stage === 5 ? 'Touch the moon.' : '';
  audio.textContent = profile.sound ? 'Sound on' : 'Sound off';
  audio.setAttribute('aria-pressed', profile.sound);
  renderMoon(day.localDate, day.corruptionLevel, moonPreview);
}

// Open a scene and prepare its ritual
function open(next) {
  if (refreshDay()) return;
  clearTimeout(castTimer);
  ritualMotion?.abort();
  ritualMotion = new AbortController();
  if (day.corruptionLevel === 6 && next !== 'ending') next = day.endingStatus ? 'ending' : 'system';
  scene = next;
  ritual = {};
  if (methods[next]) ritual.result = prepareReading(day, next);
  if (next === 'tarot') ritual = createTarot(ritual.result);
  if (next === 'iching') {
    const { original, lines } = ritual.result.symbolicResult;
    Object.assign(ritual, { number: original.id, lines, cast: 0, faces: [] });
  }
  if (next === 'omikuji') Object.assign(ritual, { shakes: 0, step: 'shake' });
  updateAtmosphere();
  render();
  updateCorruption();
  if (day.flags.overloadPending && !overload.active) {
    renderMoon(day.localDate, 5, moonPreview);
    startOverload();
    return;
  }
  if (next === 'tarot') tarotInstructions.focus({ preventScroll: true });
  else if (next === 'iching') ichingInstructions.focus({ preventScroll: true });
  else if (next === 'omikuji') omikujiInstructions.focus({ preventScroll: true });
  else (next === 'home' ? document.querySelector('#title') : view).focus();
}

// Record the reading and advance the story
function finish() {
  if (ritual.complete || refreshDay() || !recordReading(day, ritual.result)) return false;
  ritual.complete = true;
  if (day.readingCount === 6) {
    startOverload();
    return true;
  }
  persist();
  updateAtmosphere();
  render();
  updateCorruption();
  if (scene !== 'tarot') revealReading();
  return true;
}

function updateCorruption() {
  corruption.enter({ scene, day, ritual });
  setAudioIntensity(corruption.settings.intensity);
  if (corruption.settings.stage === 6) setOverloadAudio(0);
  else if (!overload.active) setOverloadAudio(null);
  if (audioUnlocked) void setSound(profile.sound, day.corruptionLevel).catch(() => { });
  updateDebug();
}

// Play the transition into the archive
function startOverload(preview = false, includeCollapse = true) {
  if (overload.active) return;
  clearTimeout(castTimer);
  ritualMotion?.abort();
  ritualMotion = new AbortController();
  const relics = includeCollapse ? collapseFragments(scene, ritual?.result, day.readings.at(-1)) : [];
  if (ritual?.nextFaces) {
    ritual.nextFaces = null;
    if (preview) render();
  }
  if (!preview) {
    day.corruptionLevel = 6;
    day.flags.overloadPending = true;
    persist();
  }
  corruption.stop();
  const orbitAngle = scene === 'home' ? parseFloat(getComputedStyle(paths).getPropertyValue('--orbit-angle')) || 0 : 0;
  overload.start({
    day, relics, entrances: includeCollapse ? Object.values(methods) : [],
    orbitAngle: orbitAngle * Math.PI / 180,
    userId: profile.userId, shadow: document.querySelector('#shadow').getAttribute('d'),
    onFinish() {
      setOverloadAudio(preview ? null : 0);
      if (preview) {
        updateCorruption();
        return;
      }
      delete day.flags.overloadPending;
      persist();
      open('system');
    },
  });
}

// Reveal the result and its corruption effects
function revealReading() {
  const target = view.querySelector('#result');
  target?.focus();
  if (target && !overload.active) {
    if (scene === 'omikuji' && day.corruptionLevel >= 3) corruption.emit('paper', { target: view.querySelector('.paper') });
    else corruption.emit('dismiss', { target });
  }
}

function methodResults() {
  return Object.keys(methods).map(method =>
    day.methodLocks?.[method] ?? day.readings.find(reading => reading.method === method) ?? prepareReading(day, method));
}

// Render navigation, rituals, and the archive
function render() {
  const landing = scene === 'home';
  const tarot = scene === 'tarot';
  const iching = scene === 'iching';
  const omikuji = scene === 'omikuji';
  paths.hidden = !landing;
  tarotTable.hidden = !tarot;
  tarotSpread.hidden = !tarot;
  ichingTable.hidden = !iching;
  omikujiTable.hidden = !omikuji;
  tarotInstructions.textContent = tarot && !ritual.complete ? 'Draw three cards · 0 of 3' : '';
  ichingInstructions.textContent = iching && !ritual.complete
    ? `${ritual.nextFaces ? 'Coins in motion' : 'Click a coin to cast'} · ${ritual.cast} of 6` : '';
  updateOmikujiInstructions();
  view.hidden = landing;
  orbit.classList.toggle('with-paths', landing || tarot || iching || omikuji);
  orbit.classList.toggle('with-tarot', tarot);
  orbit.classList.toggle('with-iching', iching);
  orbit.classList.toggle('with-omikuji', omikuji);
  if (landing) {
    view.replaceChildren();
    paths.innerHTML = Object.entries(methods)
      .map(([id, [name, description, glyph]]) => `<button data-open="${id}" type="button" title="${description}" aria-label="${name}">
        <span class="glyph" aria-hidden="true" ${id === 'omikuji' ? 'lang="ja"' : ''}>${glyph}</span>
        <span>${day.corruptionLevel === 4 ? 'Ask again' : day.corruptionLevel === 3 && id === 'omikuji' ? 'Again?' : name}</span>
      </button>`).join('');
    return;
  }
  if (scene === 'system' || scene === 'ending') {
    const ending = scene === 'ending';
    view.innerHTML = ending
      ? '<h2>Your choice has been recorded.</h2><p>Your fate remains unchanged.</p><p>Return tomorrow.</p>'
      : `<h2>Fate assignment log</h2><pre id="log"></pre><p>${fate().final}</p>
         <div class="actions"><button data-end="accept">Accept</button><button data-end="reject">Reject</button></div>`;
    if (!ending) {
      const readings = methodResults();
      const consistent = readings.every(reading => reading.fateScore === day.fateScore && reading.fateTheme === day.fateTheme);
      view.querySelector('#log').textContent = [
        `SUBJECT_ID: ${profile.userId}`, `DATE: ${day.localDate}`, '',
        `FATE_SCORE: ${day.fateScore}`, `FATE_CLASS: ${fate().category[1].toUpperCase()}`,
        `FATE_THEME: ${day.fateTheme.toUpperCase()}`, '', day.fateStatement, '',
        ...readings.map(reading => `${reading.method.toUpperCase()}_SCORE: ${reading.fateScore}`),
        '', `RESULT_CONSISTENCY: ${consistent ? 'VERIFIED' : 'FAILED'}`, 'FATE_LOCK: ENABLED',
        'OVERRIDE_PERMISSION: DENIED', 'FREE_WILL: NOT FOUND',
      ].join('\n');
    }
    return;
  }
  const [name] = methods[scene];
  const content = tarot
    ? ritual.complete ? result(tarotReading(ritual.cards, interpretation())) : ''
    : { iching: ichingView, omikuji: omikujiView }[scene]();
  if (tarot) renderTarotTable(tarotTable, tarotSpread, ritual, day.corruptionLevel);
  if (iching) renderIChingTable(ichingTable, ritual);
  if (omikuji) renderOmikujiTable(omikujiTable, ritual, day.corruptionLevel);
  const returnLabel = day.corruptionLevel === 4 ? 'Ask again' : 'Return';
  const nav = `<button data-open="home">${returnLabel}</button>`;
  const retry = day.corruptionLevel === 5 && ritual.complete ? '<button data-open="retry">FATE</button>' : '';
  view.innerHTML = `<h2>${name}</h2>${content}<div class="actions">${retry}${nav}</div>`;
  garbleText(view.querySelector('.oracle-response'));
}

// Build reading results and interpretations
function result(content) {
  const previous = day.readings.at(-2);
  const echo = day.corruptionLevel >= 3 && previous
    ? `<p class="echo">${methods[previous.method][0]} already recorded this answer.</p>` : '';
  return `<section class="result" id="result" tabindex="-1">${content}${echo}
    <p class="oracle-response">${stages[day.corruptionLevel]}</p></section>`;
}

function interpretation() {
  if (day.corruptionLevel >= 5) return `FATE_LOCKED · ${day.fateId} · ${fate().corrupted}`;
  return ritual.result.interpretation;
}

function ichingView() {
  const { lines, cast, faces, number, nextFaces } = ritual;
  const { transformed } = ritual.result.symbolicResult;
  const showImage = day.corruptionLevel < 5;
  return `${ritual.complete ? result(`<h3>${showImage ? hexagramName(number) : fate().category.join(' · ')}</h3>
      ${showImage ? `<h4>Traditional image</h4><p>${hexagrams[number - 1].image}</p>` : ''}
      ${transformed ? `<h4>Changing lines lead to ${hexagramName(transformed.id)}</h4>
        ${showImage ? `<p>${hexagrams[transformed.id - 1].image}</p>` : ''}` : ''}
      <h4>Your reading</h4><p>${interpretation()}</p>`) : ''}
    ${faces.length && !nextFaces ? `<p class="coin-total" role="status">Last cast · ${faces.join(' + ')} = ${lines[cast - 1]}</p>` : ''}`;
}

const paperLabels = ['Wishes 願望', 'Studies 学業', 'Relationships 恋愛', 'Work 仕事', 'Travel 旅行', 'Lost items 失物'];
const paperPrompts = ['Consider the timing.', 'Give the question your full attention.',
  'Listen before responding.', 'Attend to the next step.', 'Leave room for a change of plans.', 'Revisit familiar places.'];

function omikujiView() {
  const { step } = ritual;
  const fortune = fate();
  const { number, category: [kanji, category], verse: paperVerse, text } = ritual.result.symbolicResult;
  if (step === 'paper') {
    const tied = day.flags.tied && day.corruptionLevel < 4;
    const corrupted = day.corruptionLevel >= 5;
    const ordinal = new Intl.NumberFormat('ja-JP-u-nu-hanidec', { useGrouping: false });
    const tens = Math.floor(number / 10);
    const ones = number % 10;
    const fortuneNumber = `${tens ? (tens === 1 ? '十' : `${ordinal.format(tens)}十`) : ''}${ones ? ordinal.format(ones) : ''}`;
    const verse = corrupted ? Array(4).fill(day.fateTheme) : paperVerse;
    return result(`<article class="paper" aria-label="Fortune slip">
      <p class="paper-number" lang="ja">第${fortuneNumber}番</p>
      <h3 class="paper-rank">
        <span class="paper-rank-character" ${corrupted ? '' : 'lang="ja"'}>${corrupted ? fortune.id : kanji}</span>
        ${corrupted ? '' : `<span>${category}</span>`}
      </h3>
      <p class="paper-verse" ${corrupted ? '' : 'lang="zh-Hant"'}>${verse.map(line => `<span>${line}</span>`).join('')}</p>
      <p class="paper-reading">${corrupted ? interpretation() : text}</p>
      </article>
      <details class="fortune-details"><summary>Fortune details</summary>
      ${corrupted ? '' : `<p>${fortune.poem}</p>`}
      <dl>${paperLabels.map((label, index) => `<dt>${label}</dt><dd>${corrupted ? fortune.theme : paperPrompts[index]}</dd>`).join('')}</dl></details>
      ${tied ? '<p>Tied to the fortune rack.</p>' : day.flags.tied ? '<p>The tied paper has returned.</p>' : ''}
      ${day.fateScore < 0 && !day.flags.tied ? '<button data-action="tie">Tie this fortune</button>' : ''}`);
  }
  return '';
}

// Track shakes and reveal the fortune note
function updateOmikujiInstructions() {
  if (scene !== 'omikuji' || ritual.complete) {
    omikujiInstructions.textContent = '';
  } else {
    omikujiInstructions.textContent = ritual.step === 'shake'
      ? `Shake the box by dragging, tapping, or pressing Enter · ${ritual.shakes} of ${shakesNeeded}`
      : 'Select the note to read your fortune.';
  }
}

function countShake() {
  ritual.shakes++;
  if (ritual.shakes < shakesNeeded) {
    updateOmikujiInstructions();
    return false;
  }
  ritual.step = 'stick';
  return true;
}

function showOmikujiNote() {
  render();
  const note = omikujiTable.querySelector('[data-action="unfold"]');
  note?.focus({ preventScroll: true });
  corruption.emit('note', { target: note });
}

// Handle fortune-box drag gestures
omikujiTable.addEventListener('pointerdown', event => {
  const box = event.target.closest('[data-drag-box]');
  if (!box || !event.isPrimary || event.button !== 0 || refreshDay()) return;
  const pending = ritual;
  pending.dragged = false;
  pending.touchTap = event.pointerType === 'touch';
  const origin = event.clientY;
  const originX = event.clientX;
  const motion = { extreme: origin, direction: 0 };
  const gesture = new AbortController();
  const options = { signal: gesture.signal };
  const stop = release => {
    if (release && release.pointerId !== event.pointerId) return;
    gesture.abort();
    box.classList.remove('dragging');
    box.style.removeProperty('--shake-offset');
    box.style.removeProperty('--shake-angle');
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
  };
  box.setPointerCapture(event.pointerId);
  box.classList.add('dragging');
  box.addEventListener('lostpointercapture', stop, options);
  box.addEventListener('pointerup', stop, options);
  box.addEventListener('pointercancel', stop, options);
  box.addEventListener('pointermove', move => {
    if (move.pointerId !== event.pointerId || ritual !== pending || overload.active || refreshDay()) return;
    if (Math.abs(move.clientY - origin) > 8 || Math.abs(move.clientX - originX) > 8) pending.dragged = true;
    const offset = Math.max(-28, Math.min(28, move.clientY - origin));
    box.style.setProperty('--shake-offset', `${offset}px`);
    box.style.setProperty('--shake-angle', `${offset / 4}deg`);
    if (advanceShake(motion, move.clientY)) {
      const openNote = countShake();
      corruption.interact(box);
      void corruption.cue('shake', { strength: .72 });
      if (openNote) {
        stop();
        showOmikujiNote();
      }
    }
  }, options);
});

// Route ritual actions and ending choices
document.querySelector('main').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.closest('#debug') || overload.active || refreshDay()) return;
  const { open: destination, pick, action, end } = button.dataset;
  if (button.id === 'moon') {
    if (day.corruptionLevel === 5) startOverload();
  } else if (destination) {
    const repeat = day.corruptionLevel >= 4 && ritual.complete && methods[scene] && destination === 'home';
    if (destination === 'retry') {
      open(scene);
      corruption.emit('retry');
    } else {
      open(destination);
      if (repeat) corruption.emit('retry');
    }
  } else if ((pick !== undefined || action === 'draw-card') && scene === 'tarot') {
    if (ritual.drawPending) return;
    const cardButton = pick === undefined ? tarotTable.querySelector('[data-pick]:enabled') : button;
    if (!cardButton) return;
    const source = captureTarotCard(cardButton);
    if (!drawTarot(ritual, Number(cardButton.dataset.pick))) return;
    const count = ritual.cards.length;
    if (count === 3) {
      if (!finish()) return;
      if (overload.active) return;
    } else {
      renderTarotTable(tarotTable, tarotSpread, ritual, day.corruptionLevel);
      tarotInstructions.textContent = `Draw three cards · ${count} of 3`;
    }
    const slot = tarotSpread.querySelector(`[data-slot="${count - 1}"]`);
    if (count < 3) corruption.interact(slot);
    if (!corruption.emit('draw', { target: slot })) void corruption.cue('card');
    const animation = animateTarotDraw(source, slot, ritualMotion.signal);
    const drawing = ritual;
    if (animation) {
      drawing.drawPending = true;
      void animation.then(() => { drawing.drawPending = false; });
    }
    if (count === 3) {
      Promise.resolve(animation).then(() => {
        if (ritual === drawing && !overload.active) revealReading();
      });
    } else if (event.detail === 0 && pick !== undefined) {
      tarotTable.querySelector('[data-pick]')?.focus({ preventScroll: true });
    }
  } else if (action === 'cast' && !ritual.nextFaces && !ritual.complete) {
    const pending = ritual;
    const coin = button.dataset.coin;
    const nextFaces = coinFaces(pending.lines[pending.cast], Math.floor(Math.random() * 3));
    pending.nextFaces = nextFaces;
    render();
    const target = ichingTable.querySelector(`[data-coin="${coin}"]`);
    corruption.interact(target);
    if (!corruption.emit('cast', { target })) void corruption.cue('coin');
    castTimer = setTimeout(() => {
      if (ritual !== pending || pending.nextFaces !== nextFaces || overload.active || refreshDay()) return;
      pending.faces = pending.nextFaces;
      pending.nextFaces = null;
      pending.cast++;
      if (pending.cast === 6) finish();
      else {
        render();
        const landed = ichingTable.querySelector(`[data-coin="${coin}"]`);
        landed?.focus({ preventScroll: true });
        corruption.emit('land', { target: landed });
      }
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : coinCastDuration);
  } else if (action === 'shake' && ritual.step === 'shake'
    && (event.detail === 0 || !ritual.dragged && (event.pointerType === 'touch' || ritual.touchTap))) {
    const openNote = countShake();
    corruption.interact(button);
    void corruption.cue('shake', { strength: .72 });
    if (openNote) showOmikujiNote();
    else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      omikujiTable.querySelector('[data-drag-box]')?.animate?.([
        { transform: 'translateY(0)' },
        { transform: 'translateY(-10px) rotate(-5deg)' },
        { transform: 'translateY(8px) rotate(5deg)' },
        { transform: 'translateY(0)' },
      ], { duration: 250, easing: 'ease-in-out' });
    }
  } else if (action === 'unfold' && ritual.step === 'stick') {
    ritual.step = 'paper';
    if (finish() && !overload.active && day.corruptionLevel < 3) void corruption.cue('paper');
  } else if (action === 'tie') {
    day.flags.tied = true;
    persist();
    render();
    view.querySelector('#result')?.focus();
  } else if (end && scene === 'system') {
    day.endingStatus = end;
    if (!simulated) profile.hasWitnessedTruth = true;
    persist();
    open('ending');
  }
});

// Unlock and toggle the reset control from the wordmark.
const wordmark = document.querySelector('#home');
const resetButton = document.querySelector('#test-reset');
const resetInput = document.querySelector('#reset-keys');
const resetStatus = document.querySelector('#reset-code-status');
const resetCode = '↑↑↓↓←→←→BABA';
const arrowKeys = new Map([
  ['ArrowUp', '↑'], ['ArrowDown', '↓'], ['ArrowLeft', '←'], ['ArrowRight', '→'],
]);

function updateResetControl() {
  resetButton.hidden = profile.resetControl !== true;
  if (!resetButton.hidden) settingsMenu.open = true;
  if (typeof profile.resetControl === 'boolean') {
    wordmark.removeAttribute('aria-haspopup');
    wordmark.setAttribute('aria-controls', resetButton.id);
    wordmark.setAttribute('aria-pressed', String(profile.resetControl));
  }
}

function setResetControl(visible) {
  profile.resetControl = visible;
  updateResetControl();
  save();
}

wordmark.addEventListener('click', () => {
  if (typeof profile.resetControl === 'boolean') {
    setResetControl(!profile.resetControl);
    return;
  }
  resetInput.value = '';
  resetStatus.textContent = '';
  resetPrompt.showModal();
});
resetInput.addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.key === 'Backspace') {
    event.preventDefault();
    resetInput.value = resetInput.value.slice(0, -1);
    return;
  }
  const symbol = arrowKeys.get(event.key) ?? (/^[a-z]$/i.test(event.key) ? event.key.toUpperCase() : '');
  if (!symbol) return;
  event.preventDefault();
  resetStatus.textContent = '';
  resetInput.value += symbol;
  if (resetInput.value === resetCode) {
    setResetControl(true);
    resetPrompt.close();
  } else if (resetInput.value.length >= resetCode.length) {
    resetStatus.textContent = 'Code not recognized. Try again.';
    resetInput.value = '';
  }
});
updateResetControl();
resetButton.addEventListener('click', () => {
  if (profile.resetControl === true) resetProgress();
});

// Sound controls
audio.addEventListener('click', async () => {
  audioUnlocked = true;
  const requested = !profile.sound;
  try {
    setOverloadAudio(null);
    await setSound(requested, day.corruptionLevel);
    profile.sound = requested;
  } catch {
    profile.sound = false;
  }
  save();
  updateAtmosphere();
});
volume.addEventListener('input', () => {
  profile.soundVolume = Number(volume.value) / 100;
  setVolume(profile.soundVolume);
  save();
});
function unlockSound(event) {
  if (audioUnlocked || !profile.sound || event.target === audio) return;
  audioUnlocked = true;
  void setSound(true, day.corruptionLevel).catch(() => { });
}
document.addEventListener('pointerdown', unlockSound);
document.addEventListener('keydown', unlockSound);
// Check the date and reposition effects
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshDay();
});
let repositionFrame = 0;
function repositionCorruption() {
  if (repositionFrame || !corruption.settings?.lunar) return;
  repositionFrame = requestAnimationFrame(() => {
    repositionFrame = 0;
    corruption.reposition();
  });
}
window.addEventListener('scroll', repositionCorruption, { passive: true });
window.addEventListener('resize', repositionCorruption);
setInterval(refreshDay, 15000);

// Developer controls and previews
const debug = document.querySelector('#debug');
function updateDebug() {
  if (debug.hidden) return;
  debug.querySelector('pre').textContent = JSON.stringify({
    day, corruption: corruption.settings, activeReading: ritual?.result, comparison: methodResults(),
  }, null, 2);
  debug.querySelector('[name="date"]').value = day.localDate;
  debug.querySelector('[name="score"]').value = day.fateScore;
  debug.querySelector('[name="fate"]').innerHTML = fates.filter(item => item.score === day.fateScore)
    .map(item => `<option value="${item.id}">${item.theme}</option>`).join('');
  debug.querySelector('[name="fate"]').value = day.fateId;
  debug.querySelector('[name="stage"]').value = day.corruptionLevel;
  if (corruption.settings) {
    for (const input of debug.querySelectorAll('[data-corruption]')) {
      const value = corruption.settings[input.dataset.corruption];
      if (input.type === 'checkbox') input.checked = value;
      else input.value = value;
    }
  }
}

if (new URLSearchParams(location.search).get('debug') === 'true') {
  debug.hidden = false;
  debug.innerHTML = `<details><summary>Development controls</summary>
    <label>Date <input name="date" type="date"></label>
    <label>Fate score <select name="score">${categories.map(([, name], index) =>
    `<option value="${index - 3}">${index - 3} · ${name}</option>`).join('')}</select></label>
    <label>Fate theme <select name="fate"></select></label>
    <label>Stage <input name="stage" type="number" min="0" max="6"></label>
    <label>Moon phase <input name="phase" type="range" min="0" max="0.99" step=".01"></label>
    <label>Corruption intensity <input data-corruption="intensity" type="range" min="0" max="1" step=".01"></label>
    <label>Lunar influence <input data-corruption="lunar" type="range" min="0" max="1" step=".01"></label>
    <label>Anomaly frequency <input data-corruption="frequency" type="range" min="0" max="1" step=".01"></label>
    <label><input data-corruption="cross" type="checkbox" checked> Cross-system effects</label>
    <label><input data-corruption="autonomous" type="checkbox" checked> Autonomous rituals</label>
    <label>Anomaly <select name="anomaly">${anomalyRegistry.map(rule => `<option value="${rule.id}">${rule.id.replaceAll('-', ' ')}</option>`).join('')}</select></label>
    <div class="actions"><button data-debug="reset">Reset daily progress</button><button data-debug="live">Return to live day</button>
    <button data-debug="check">Run fate consistency tests</button>
    <button data-debug="overload">Preview overload</button>
    <button data-debug="collapse">Preview collapse and overload</button>
    <button data-debug="anomaly">Trigger selected anomaly</button>
    <button data-debug="autonomous-step">Test autonomous action</button>
    <button data-debug="clear-effects">Reset active animations</button>
    ${Object.entries(methods).map(([id, [name]]) => `<button data-debug="${id}">${name}</button>`).join('')}</div>
    <output aria-live="polite"></output><pre></pre></details>`;
  debug.addEventListener('change', event => {
    const { name, value } = event.target;
    if (event.target.dataset.corruption) {
      corruption.configure(event.target.dataset.corruption,
        event.target.type === 'checkbox' ? event.target.checked : Number(value));
      setAudioIntensity(corruption.settings.intensity);
      updateDebug();
      return;
    }
    if (!value || name === 'anomaly') return;
    if (name === 'phase') {
      moonPreview = Number(value);
      updateAtmosphere();
      return;
    }
    if (!simulated) day = structuredClone(day);
    simulated = true;
    if (name === 'date') day = freshDay(value);
    if (name === 'score') day = freshDay(day.localDate, fates.find(item => item.score === Number(value)));
    if (name === 'fate') day = freshDay(day.localDate, fates.find(item => item.id === value));
    if (name === 'stage') day.corruptionLevel = Math.min(6, Math.max(0, Math.trunc(Number(value))));
    open(methods[scene] ? scene : 'home');
  });
  debug.addEventListener('click', event => {
    const action = event.target.dataset.debug;
    if (!action) return;
    if (action === 'overload' || action === 'collapse') {
      startOverload(true, action === 'collapse');
      return;
    }
    if (action === 'clear-effects') {
      updateCorruption();
      return;
    }
    if (action === 'anomaly') {
      corruption.emit('preview', { id: debug.querySelector('[name="anomaly"]').value, force: true });
      return;
    }
    if (action === 'autonomous-step') {
      const output = debug.querySelector('output');
      if (!methods[scene] || ritual.complete) {
        output.textContent = 'Open an unfinished ritual to test an autonomous action.';
        return;
      }
      if (!simulated) day = structuredClone(day);
      simulated = true;
      updateCorruption();
      if (!corruption.step()) output.textContent = 'Wait for the current motion to finish.';
      else output.textContent = 'Autonomous action triggered in the temporary session.';
      return;
    }
    if (action === 'check') {
      const output = debug.querySelector('output');
      try {
        const { scores, themes, resultsChecked } = runConsistencyChecks();
        output.textContent = `Passed: ${resultsChecked} results across ${scores} scores and ${themes} themes.`;
      } catch (error) {
        output.textContent = `Failed: ${error.message}`;
      }
      return;
    }
    if (action === 'reset') {
      resetProgress();
      return;
    } else if (action === 'live') {
      simulated = false;
      moonPreview = undefined;
      day = getDay();
    }
    open(methods[action] ? action : 'home');
  });
}

open('home');
