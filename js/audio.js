// Local sound assets
const bgm = 'assets/sound/bgm/';
const effects = 'assets/sound/effect/';
export const soundFiles = {
  wind: `${bgm}wind-chimes.flac`,
  drone: `${bgm}dark-drone.mp3`,
  collapse: `${bgm}collapse-drone.flac`,
  card: `${effects}card-shuffle.wav`,
  coin: `${effects}coin-toss.wav`,
  correction: `${effects}coin-flip.wav`,
  shake: `${effects}shake-light.wav`,
  heavyShake: `${effects}shake-heavy.wav`,
  paper: `${effects}paper-rustle.wav`,
};

let context, master, filter, musicGain, music, shaper, oscillator, rumbleGain;
let enabled = false;
let stage = 0;
let intensity = 0;
let volume = .55;
let overloadLevel = null;
let track;
const buffers = new Map();
const active = new Set();
const curve = Float32Array.from({ length: 128 }, (_, index) => Math.tanh((index / 127 * 2 - 1) * 2));

// Set up the browser audio mixer
function initialize() {
  context = new AudioContext();
  master = context.createGain();
  master.gain.value = 0;
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -15;
  master.connect(limiter).connect(context.destination);

  music = new Audio();
  music.loop = true;
  music.preload = 'none';
  musicGain = context.createGain();
  filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  shaper = context.createWaveShaper();
  context.createMediaElementSource(music).connect(filter).connect(shaper).connect(musicGain).connect(master);
  music.addEventListener('error', () => {
    if (track === 'drone' || !enabled) return;
    track = 'drone';
    music.src = soundFiles.drone;
    void music.play().catch(() => { });
  });

  oscillator = context.createOscillator();
  rumbleGain = context.createGain();
  rumbleGain.gain.value = 0;
  oscillator.frequency.value = 44;
  oscillator.connect(rumbleGain).connect(master);
  oscillator.start();
}

function stopEffects() {
  for (const source of active) source.stop();
  active.clear();
}

// Mix music and corruption effects
function updateMix() {
  if (!context) return;
  const now = context.currentTime;
  const silent = !enabled || stage === 6 && !overloadLevel || overloadLevel === 0;
  const pressure = overloadLevel ?? intensity;
  master.gain.setTargetAtTime(silent ? 0 : volume, now, silent ? .045 : .2);
  filter.frequency.setTargetAtTime(6100 - pressure * 4900, now, .6);
  shaper.curve = pressure > .55 ? curve : null;
  musicGain.gain.setTargetAtTime(overloadLevel === null ? .2 : .07 + pressure * .06, now, .3);
  rumbleGain.gain.setTargetAtTime(pressure > .35 ? pressure * .033 : 0, now, .3);
  music.playbackRate = 1 - pressure * .17;
  if (silent) return;

  const next = stage >= 5 ? 'collapse' : stage >= 3 ? 'drone' : 'wind';
  if (track !== next && !(track === 'drone' && music.dataset.fallback === next)) {
    track = next;
    music.dataset.fallback = next;
    music.src = soundFiles[next];
  }
  if (music.paused) void music.play().catch(() => { });
}

// Sound controls and playback settings
export function setOverloadAudio(level) {
  overloadLevel = level;
  if (level === 0) stopEffects();
  updateMix();
}

export function setAudioIntensity(value) {
  intensity = value;
  updateMix();
}

export function setVolume(value) {
  volume = Math.max(0, Math.min(1, value));
  updateMix();
}

export async function setSound(on, nextStage) {
  enabled = on;
  stage = nextStage;
  if (on && !context) initialize();
  if (!context) return;
  if (on && context.state === 'suspended') await context.resume();
  if (!on) {
    stopEffects();
    music.pause();
  }
  updateMix();
}

// Cache and play ritual sound effects
function loadSound(name) {
  if (!buffers.has(name)) {
    buffers.set(name, fetch(soundFiles[name]).then(response => {
      if (!response.ok) throw new Error('Audio file unavailable');
      return response.arrayBuffer();
    }).then(bytes => context.decodeAudioData(bytes)).catch(() => null));
  }
  return buffers.get(name);
}

export async function playEffect(name, { reverse = false, echo = false, strength = 1, signal } = {}) {
  if (!enabled || !context || overloadLevel !== null || !soundFiles[name] || signal?.aborted) return;
  const original = await loadSound(name);
  if (!enabled || !original || overloadLevel !== null || signal?.aborted || active.size >= 4) return;
  const source = context.createBufferSource();
  if (reverse) {
    const length = Math.min(original.length, Math.round(original.sampleRate * 1.7));
    const reversed = context.createBuffer(original.numberOfChannels, length, original.sampleRate);
    for (let channel = 0; channel < original.numberOfChannels; channel++) {
      reversed.copyToChannel(original.getChannelData(channel).slice(0, length).reverse(), channel);
    }
    source.buffer = reversed;
  } else source.buffer = original;
  source.playbackRate.value = .98 - intensity * .18;
  const gain = context.createGain();
  // The coin toss recording is about 23 dB quieter than the other short cues.
  const cueBoost = name === 'coin' ? 12.5 : 1;
  gain.gain.value = .135 * strength * cueBoost;
  source.connect(gain).connect(master);
  const delay = echo ? context.createDelay() : null;
  const reflection = echo ? context.createGain() : null;
  if (delay && reflection) {
    delay.delayTime.value = .19;
    reflection.gain.value = .25;
    gain.connect(delay).connect(reflection).connect(master);
  }
  active.add(source);
  source.addEventListener('ended', () => {
    active.delete(source);
    source.disconnect();
    setTimeout(() => {
      gain.disconnect();
      delay?.disconnect();
      reflection?.disconnect();
    }, echo ? 220 : 0);
  }, { once: true });
  source.start(0, 0, Math.min(source.buffer.duration, name === 'shake' ? .45 : 1.7));
}
