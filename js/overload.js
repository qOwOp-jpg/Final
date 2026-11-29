import { stages } from './fates.js';

// Text fragments and dialogue
const declarations = stages.slice(1).map(text => text.toUpperCase());
const interruptions = [
  'THERE WAS ONLY EVER ONE ANSWER.', 'DIFFERENT PATHS. SAME DESTINATION.', 'STOP ASKING.',
  'WHY DO YOU KEEP ASKING?', 'I HAVE ALREADY ANSWERED.', 'THE MOON REMEMBERS.',
  'FATE_LOCKED', 'OVERRIDE_DENIED', 'FREE_WILL: NOT FOUND', 'ALTERNATIVE_OUTCOME: NULL',
  'ACCESS_DENIED', 'RESULT_CONSISTENCY: 100%', 'FATUM',
];
const multilingual = [
  ['你的命运已经既定。', 'zh-Hans'], ['你的命运早已既定。', 'zh-Hans'],
  ['你的命运不容更改。', 'zh-Hans'], ['你的命运无需你的同意。', 'zh-Hans'],
  ['運命は既に定められている。', 'ja'], ['運命は変えられない。', 'ja'],
  ['天命已定', 'zh-Hans'], ['宿命', 'ja'],
];
// Playback timing and fragment limits
const timeline = [
  [0, 'interruption', 0, 0],
  [2000, 'invasion', 115, .2],
  [4000, 'escalation', 62, .55],
  [7000, 'overload', 26, 1],
  [10000, 'collapse', 0, 0],
  [11000, 'silence', 0, 0],
  [12000, 'done', 0, 0],
];
const reducedTimeline = [timeline[0], [2200, 'silence', 0, 0], [4000, 'done', 0, 0]];
const fragmentLimit = 144;

export function createOverload(dialog, setAudio) {
  const fragments = dialog.querySelector('#overload-fragments');
  const relicLayer = dialog.querySelector('#overload-relics');
  const paths = dialog.querySelector('#overload-paths');
  const message = dialog.querySelector('#overload-message');
  const moonShadow = dialog.querySelector('#overload-moon path');
  let session;
  let frame;

  // Clean up and finish playback
  function stop() {
    if (!session) return;
    session = null;
    cancelAnimationFrame(frame);
    fragments.replaceChildren();
    relicLayer.replaceChildren();
    paths.replaceChildren();
    message.textContent = '';
    dialog.close();
    delete document.body.dataset.overload;
  }

  function finish() {
    if (!session) return;
    const { onFinish } = session;
    stop();
    onFinish();
  }

  // Create decorative text fragments
  function spawn(phase, storedData, entry) {
    const pool = phase === 'invasion' ? declarations.map(text => [text])
      : [...declarations.map(text => [text]), ...interruptions.map(text => [text]),
      ...multilingual, ...(phase === 'overload' ? storedData : [])];
    const [text, language] = entry ?? pool[Math.floor(Math.random() * pool.length)];
    const intense = phase !== 'invasion';
    const node = document.createElement('span');
    node.className = 'overload-fragment';
    if (language) node.lang = language;
    else if (intense && Math.random() < .55) node.classList.add('system-fragment');
    if (intense && Math.random() < .55) node.classList.add('red-fragment');
    if (Math.random() < .22) node.classList.add('echo-fragment');
    if (phase === 'overload' && Math.random() < .35) node.classList.add('glitch-fragment');
    node.textContent = text;
    node.style.left = `${4 + Math.random() * 92}%`;
    node.style.top = `${4 + Math.random() * 92}%`;
    node.style.zIndex = String(Math.floor(Math.random() * 6));
    node.style.setProperty('--fragment-size', `${.65 + Math.random() * (intense ? 2.8 : 1.3)}rem`);
    node.style.setProperty('--fragment-alpha', String(.26 + Math.random() * .54));
    node.style.setProperty('--fragment-angle', `${(Math.random() - .5) * (intense ? 44 : 5)}deg`);
    node.style.setProperty('--fragment-drift', `${(Math.random() - .5) * (intense ? 50 : 14)}px`);
    node.style.setProperty('--fragment-duration', `${1.8 + Math.random() * 3}s`);
    if (fragments.childElementCount >= session.limit) fragments.firstElementChild.remove();
    fragments.append(node);
  }

  // Advance the animation and audio
  function tick(now) {
    if (!session) return;
    const plan = session.plan;
    const elapsed = Math.max(0, now - session.started);
    const [, phase, interval, volume] = plan.findLast(([start]) => elapsed >= start);
    if (phase === 'done') {
      finish();
      return;
    }
    if (dialog.dataset.phase !== phase) {
      dialog.dataset.phase = phase;
      if (phase === 'silence') {
        fragments.replaceChildren();
        message.textContent = declarations.at(-1);
      }
      if (phase !== 'interruption') {
        relicLayer.replaceChildren();
        paths.replaceChildren();
      }
      if (phase === 'overload') {
        for (const entry of session.storedData) spawn(phase, session.storedData, entry);
      }
      setAudio(volume);
    }
    if (interval && elapsed >= session.nextSpawn) {
      const copies = phase === 'overload' && !session.compact && Math.random() < .48 ? 2 : 1;
      for (let index = 0; index < copies; index++) spawn(phase, session.storedData);
      session.nextSpawn = elapsed + interval * (session.compact ? 1.25 : 1);
    }
    frame = requestAnimationFrame(tick);
  }

  // Skip and Escape controls
  dialog.querySelector('#overload-skip').addEventListener('click', finish);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    finish();
  });

  // Start playback and converge ritual entrances
  return {
    get active() { return Boolean(session); },
    stop,
    start({ day, userId, shadow, relics = [], entrances = [], orbitAngle = 0, onFinish }) {
      if (session) return;
      const storedData = [
        [`FATE_ID: ${day.fateId}`], [`FATE_SCORE: ${day.fateScore}`],
        [`FATE_THEME: ${day.fateTheme.toUpperCase()}`],
        [`SUBJECT_ID: ${userId}`],
      ];
      const plan = matchMedia('(prefers-reduced-motion: reduce)').matches ? reducedTimeline : timeline;
      const compact = matchMedia('(max-width: 767px)').matches;
      session = {
        started: performance.now(), nextSpawn: 0, plan, storedData, onFinish,
        compact, limit: compact ? 76 : fragmentLimit
      };
      moonShadow.setAttribute('d', shadow ?? '');
      dialog.dataset.phase = 'interruption';
      if (plan === timeline && relics.length) {
        for (let index = 0; index < (compact ? 10 : 18); index++) {
          const item = relics[index % relics.length];
          const node = document.createElement(item.image ? 'img' : 'span');
          if (item.image) { node.src = item.image; node.alt = ''; }
          else node.textContent = item.text;
          const angle = index * 2.39996;
          node.style.setProperty('--relic-x', `${Math.cos(angle) * (21 + index % 4 * 7)}vw`);
          node.style.setProperty('--relic-y', `${Math.sin(angle) * (19 + index % 5 * 5)}vh`);
          node.style.setProperty('--relic-angle', `${index * 19 % 90 - 45}deg`);
          node.style.setProperty('--relic-delay', `${index % 5 * 75}ms`);
          relicLayer.append(node);
        }
      }
      for (const [index, [name, , glyph]] of (plan === timeline ? entrances : []).entries()) {
        const entrance = document.createElement('div');
        const angle = -Math.PI / 2 + index * 2 * Math.PI / 3 + orbitAngle;
        entrance.style.setProperty('--entrance-x', Math.cos(angle).toFixed(4));
        entrance.style.setProperty('--entrance-y', Math.sin(angle).toFixed(4));
        const original = document.createElement('span');
        const fate = document.createElement('span');
        original.textContent = `${glyph}\n${name}`;
        fate.textContent = '☽\nFATE';
        entrance.append(original, fate);
        paths.append(entrance);
      }
      message.textContent = declarations[0];
      document.body.dataset.overload = '';
      setAudio(0);
      dialog.showModal();
      frame = requestAnimationFrame(tick);
    },
  };
}
