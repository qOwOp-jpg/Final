// Stage intensity and anomaly rules
const stageSettings = [
  [0, 0, 0], [0, 0, 0], [.18, .12, .38], [.42, .34, .62],
  [.72, .68, .83], [1, 1, 1], [0, 0, 0],
];

export const anomalyRegistry = [
  { id: 'lunar-echo', min: 2, trigger: 'ambient', chance: .65, cooldown: 6300, duration: 780, sound: 'memory' },
  { id: 'tarot-possession', min: 3, view: 'tarot', trigger: 'draw', chance: .66, first: true, cooldown: 1400, duration: 1050, cross: true, sound: 'correction' },
  { id: 'coin-possession', min: 3, view: 'iching', trigger: 'cast', chance: .6, first: true, cooldown: 1700, duration: 1150, cross: true, sound: 'heavyShake' },
  { id: 'paper-possession', min: 3, view: 'omikuji', trigger: 'paper', chance: 1, cooldown: 1300, duration: 1650, cross: true, sound: 'card' },
  { id: 'box-possession', min: 3, view: 'omikuji', trigger: 'note', chance: 1, cooldown: 1500, duration: 1250, cross: true, sound: 'card' },
  { id: 'fate-correction', min: 4, view: 'iching', trigger: 'land', chance: .42, first: true, cooldown: 1500, duration: 950, sound: 'correction' },
  { id: 'prediction', min: 4, trigger: 'progress', chance: 1, cooldown: Infinity, duration: 2250, key: 'view' },
  { id: 'false-reset', min: 4, trigger: 'retry', chance: 1, cooldown: 1300, duration: 1300, sound: 'memory' },
  { id: 'recursion', min: 5, trigger: 'dismiss', chance: 1, cooldown: Infinity, duration: 1450, key: 'reading' },
  { id: 'autonomy', min: 5, trigger: 'idle', chance: 1, cooldown: 1500, duration: 1100, sound: 'memory' },
];

const coin = 'assets/img/coin-front.png';
const moonCard = 'assets/img/18-the-moon.png';
const cardBack = 'assets/img/card-back.png';
const soundFor = { tarot: 'card', iching: 'coin', omikuji: 'paper' };

// Build fragments from earlier readings
function hexagramSymbol(id) {
  return Number.isInteger(id) && id >= 1 && id <= 64 ? String.fromCodePoint(0x4dbf + id) : '☷';
}

function memory(reading) {
  const symbol = reading?.symbolicResult;
  if (reading?.method === 'tarot') return { image: symbol.cards[0].image };
  if (reading?.method === 'iching') return { text: hexagramSymbol(symbol.original.id) };
  if (reading?.method === 'omikuji') return { text: `${symbol.category[0]} · ${symbol.number}`, paper: true };
  return null;
}

export function collapseFragments(scene, reading, previous) {
  const objects = {
    tarot: [{ image: cardBack }, { image: moonCard }, { image: coin }],
    iching: [{ image: coin }, { text: hexagramSymbol(reading?.symbolicResult.original?.id) }, { text: 'FATE', paper: true }],
    omikuji: [{ image: 'assets/img/omikuji_box-open.png' }, { image: moonCard }, { text: '☷', paper: true }],
  };
  return [...(objects[scene] ?? [{ image: cardBack }, { image: coin }, { text: 'FATE' }]), memory(previous)].filter(Boolean);
}

// Manage corruption for the active scene
export function createCorruption({ layer, moon, play, automatic, blocked }) {
  const bus = new EventTarget();
  const overrides = {};
  const cooldowns = new Map();
  let current;
  let profile;
  let ambientTimer, autonomyTimer, effectTimer, memoryTimer, visualTimer;
  let epoch = new AbortController();
  let previousView;
  let started = false;
  let majorUntil = 0;
  let majorPriority = 0;
  let marked;
  const compact = () => matchMedia('(max-width: 767px)').matches;

  function positionParticles(field) {
    const center = moon.getBoundingClientRect();
    const x = `${center.left + center.width / 2}px`;
    const y = `${center.top + center.height / 2}px`;
    document.body.style.setProperty('--lunar-x', x);
    document.body.style.setProperty('--lunar-y', y);
    if (field) {
      field.style.left = x;
      field.style.top = y;
      field.style.setProperty('--particle-radius', `${Math.max(45, center.width * .56)}px`);
    }
  }

  // Resolve stage settings and clear old effects
  function settings() {
    const stage = current?.day.corruptionLevel ?? 0;
    const [intensity, lunar, frequency] = stageSettings[stage] ?? stageSettings[0];
    if (stage === 6) return { stage, intensity: 0, lunar: 0, frequency: 0, cross: false, autonomous: false };
    return {
      stage, intensity: overrides.intensity ?? intensity, lunar: overrides.lunar ?? lunar,
      frequency: overrides.frequency ?? frequency, cross: overrides.cross ?? true, autonomous: overrides.autonomous ?? true
    };
  }

  function retire() {
    clearTimeout(ambientTimer);
    clearTimeout(autonomyTimer);
    clearTimeout(effectTimer);
    clearTimeout(memoryTimer);
    clearTimeout(visualTimer);
    epoch.abort();
    epoch = new AbortController();
    layer.replaceChildren();
    marked?.classList.remove('possessed-target');
    marked = null;
    delete document.body.dataset.anomaly;
    majorUntil = 0;
    majorPriority = 0;
    started = false;
  }

  // Update lunar effects and route anomalies
  function decor() {
    profile = settings();
    const body = document.body;
    body.style.setProperty('--lunar-pressure', profile.lunar);
    const particles = layer.querySelector('.lunar-particles');
    particles?.remove();
    if (!profile.lunar) return;
    const field = document.createElement('div');
    field.className = 'lunar-particles';
    positionParticles(field);
    const count = compact() ? 12 : 24;
    for (let index = 0; index < count; index++) {
      const dot = document.createElement('i');
      dot.style.setProperty('--particle-angle', `${index * 137.5}deg`);
      dot.style.setProperty('--particle-delay', `${-(index % 9)}s`);
      field.append(dot);
    }
    layer.prepend(field);
  }

  function emit(trigger, { id, force = false, ...details } = {}) {
    if (!current || blocked()) return false;
    const { scene, day } = current;
    const now = performance.now();
    const rule = anomalyRegistry.find(candidate => {
      if (id ? candidate.id !== id : candidate.trigger !== trigger) return false;
      if (profile.stage > 5 || !force && (profile.stage < candidate.min || candidate.view && candidate.view !== scene)) return false;
      if (!profile.cross && candidate.cross && !force) return false;
      if (force) return true;
      const key = candidate.id + (candidate.key === 'view' ? ':' + scene : candidate.key === 'reading' ? ':' + day.readingCount : '');
      const scoped = `${day.localDate}:${key}`;
      if (now < (cooldowns.get(scoped) ?? 0)) return false;
      const guaranteed = candidate.first && !cooldowns.has(scoped);
      if (!guaranteed && candidate.chance < 1 && Math.random() >= candidate.chance * (.45 + profile.frequency * .55)) return false;
      cooldowns.set(scoped, now + candidate.cooldown);
      return true;
    });
    if (!rule) return false;
    bus.dispatchEvent(new CustomEvent('anomaly', { detail: { rule, ...details } }));
    return Boolean(rule.sound);
  }

  // Position anomaly fragments and reading echoes
  function place(item, anchor, className, target) {
    const node = document.createElement('div');
    node.className = className;
    if (item.paper) node.classList.add('anomaly-paper');
    if (item.image) {
      const image = document.createElement('img');
      image.src = item.image;
      image.alt = '';
      node.append(image);
    }
    if (item.text) {
      const label = document.createElement('span');
      label.textContent = item.text;
      node.append(label);
    }
    node.style.left = `${anchor.x}px`;
    node.style.top = `${anchor.y}px`;
    if (target) {
      node.style.setProperty('--echo-x', `${target.x - anchor.x}px`);
      node.style.setProperty('--echo-y', `${target.y - anchor.y}px`);
    }
    return node;
  }

  function point(node, x = .5, y = .5) {
    const rect = node.getBoundingClientRect();
    return { x: rect.left + rect.width * x, y: rect.top + rect.height * y };
  }

  function showMemory() {
    if (profile.stage < 3 || !profile.cross || !previousView || previousView === current.scene) return;
    const reading = current.day.readings.findLast(item => item.method === previousView)
      ?? current.day.readings.findLast(item => item.method !== current.scene);
    const item = memory(reading);
    if (!item) return;
    const group = document.createElement('div');
    const center = point(moon);
    group.append(place(item, point(moon, .2, .47), 'residual-object', center));
    if (profile.stage >= 5 && !compact()) group.append(place(item, point(moon, .79, .64), 'residual-object', center));
    layer.append(group);
    memoryTimer = setTimeout(() => group.remove(), 2200);
  }

  bus.addEventListener('anomaly', ({ detail: { rule, target } }) => {
    const { day, scene, ritual } = current;
    const last = day.readings.at(-1);
    const symbol = ritual?.result?.symbolicResult;
    const recentHexagram = day.readings.findLast(item => item.method === 'iching')?.symbolicResult.original;
    const recentTarot = day.readings.findLast(item => item.method === 'tarot')?.symbolicResult.cards[0];
    const recentPaper = day.readings.findLast(item => item.method === 'omikuji')?.symbolicResult;
    const form = {
      'tarot-possession': {
        image: profile.stage >= 5 ? moonCard : coin,
        text: `${hexagramSymbol(recentHexagram?.id)} · ${recentPaper?.number ?? recentHexagram?.id ?? day.fateId}${recentPaper ? ' · ' + recentPaper.category[0] : ''}`
      },
      'coin-possession': profile.stage >= 4 ? { text: recentTarot?.name ?? '☷', stick: true } : { image: moonCard },
      'box-possession': { image: moonCard, text: '☷' },
      'paper-possession': {
        image: profile.stage >= 5 ? moonCard : null,
        text: `${hexagramSymbol(recentHexagram?.id)} · ${recentTarot?.number ?? '宿命'}`, paper: true
      },
      'fate-correction': { image: target?.getAttribute('aria-label')?.includes('Yin') ? coin : 'assets/img/coin-back.png', text: 'CORRECTING…' },
      prediction: {
        text: `Your result has already been determined. ${scene === 'tarot'
          ? symbol?.cards[2].name ?? day.fateTheme : scene === 'iching'
            ? symbol?.original.englishName ?? day.fateTheme : symbol?.category[1] ?? day.fateTheme}`
      },
      'false-reset': memory(last) ?? { text: 'FATE_LOCKED' },
      recursion: { text: `${day.fateTheme} · ${day.fateId}`, paper: true },
      autonomy: { text: 'INPUT NO LONGER REQUIRED.' },
      'lunar-echo': { text: (last?.fateTheme ?? day.fateTheme).toUpperCase() },
    }[rule.id];
    const sound = rule.sound === 'memory' ? soundFor[last?.method] ?? soundFor[scene] ?? 'correction' : rule.sound;
    if (sound) play(sound, {
      reverse: profile.stage >= 4 && rule.id !== 'fate-correction',
      echo: profile.stage >= 2, strength: rule.trigger === 'ambient' ? .37 : .82, signal: epoch.signal
    });
    const priority = ['fate-correction', 'autonomy'].includes(rule.id) ? 3
      : rule.id === 'prediction' ? 2 : rule.trigger === 'ambient' ? 0 : 1;
    if (performance.now() < majorUntil && priority < majorPriority) return;
    majorUntil = performance.now() + Math.min(650, rule.duration);
    majorPriority = priority;
    clearTimeout(effectTimer);
    clearTimeout(visualTimer);
    layer.querySelector('.anomaly-group')?.remove();
    marked?.classList.remove('possessed-target');
    marked = target?.isConnected && (rule.cross || rule.id === 'fate-correction') ? target : null;
    marked?.classList.add('possessed-target');
    const anchor = point(target?.isConnected ? target : moon);
    const center = point(moon);
    const group = document.createElement('div');
    group.className = 'anomaly-group';
    group.dataset.kind = rule.id;
    group.style.setProperty('--anomaly-duration', `${rule.duration}ms`);
    const node = place(form, anchor, 'anomaly-object', center);
    if (form.stick) node.classList.add('anomaly-stick');
    group.append(node);
    if (profile.stage >= 3 && ['tarot-possession', 'box-possession', 'paper-possession', 'false-reset', 'recursion'].includes(rule.id)) {
      const copies = compact() ? 1 : profile.stage >= 5 ? 4 : 2;
      const spread = compact() ? .6 : 1;
      for (let index = 0; index < copies; index++) {
        const echo = place(form, {
          x: anchor.x + (index % 2 ? -1 : 1) * (36 + index * 12) * spread,
          y: anchor.y + (20 + index * 11) * spread
        }, 'anomaly-object anomaly-copy', center);
        echo.style.setProperty('--echo-delay', `${index * 75}ms`);
        group.append(echo);
      }
    }
    layer.append(group);
    document.body.dataset.anomaly = rule.id;
    effectTimer = setTimeout(() => {
      group.remove();
      marked?.classList.remove('possessed-target');
      marked = null;
    }, rule.duration);
    visualTimer = setTimeout(() => delete document.body.dataset.anomaly, Math.min(780, rule.duration));
  });

  // Schedule ambient effects and autonomous actions
  function scheduleAmbient() {
    clearTimeout(ambientTimer);
    if (profile.stage < 2 || profile.stage > 5 || !profile.frequency) return;
    ambientTimer = setTimeout(() => {
      if (!document.hidden) emit('ambient');
      scheduleAmbient();
    }, 3200 + (1 - profile.frequency) * 4600 + Math.random() * 1200);
  }

  function scheduleAutonomy() {
    clearTimeout(autonomyTimer);
    if (!started || !profile.autonomous || profile.stage !== 5 || current.ritual?.complete) return;
    autonomyTimer = setTimeout(() => {
      if (document.hidden || blocked()) {
        scheduleAutonomy();
        return;
      }
      emit('idle');
      if (!automatic(current.scene)) scheduleAutonomy();
    }, 2400);
  }

  return {
    emit, stop: retire,
    cue(name, options) { return play(name, { ...options, signal: epoch.signal }); },
    get settings() { return profile; },
    step() {
      if (!current || blocked()) return false;
      emit('idle', { id: 'autonomy', force: true });
      return automatic(current.scene);
    },
    enter(context) {
      previousView = current?.scene;
      if (current?.day !== context.day || !context.day.readingCount && !context.day.corruptionLevel) cooldowns.clear();
      retire();
      current = context;
      decor();
      showMemory();
      scheduleAmbient();
    },
    configure(name, value) {
      overrides[name] = value;
      decor();
      scheduleAmbient();
      scheduleAutonomy();
    },
    interact(target) {
      started = true;
      emit('progress', { target });
      scheduleAutonomy();
    },
    reposition() {
      if (profile?.lunar && !blocked()) positionParticles(layer.querySelector('.lunar-particles'));
    },
  };
}
