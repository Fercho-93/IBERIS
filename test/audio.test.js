const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const script = new vm.Script(fs.readFileSync(require.resolve('../js/audio'), 'utf8'));

// Simular sólo el dispositivo y el reloj. Las muestras las genera el juego.
function setup() {
  const IB = { ...require('../js/data') };
  const listeners = {}, timers = new Map(), contexts = [];
  const document = {
    hidden: false,
    addEventListener(type, fn) { listeners[type] = fn; },
  };
  const gesture = (type = 'click', props = {}) => listeners[type]({ type, isTrusted: true, ...props });
  class AudioContext {
    constructor() {
      contexts.push(this);
      this.state = 'suspended';
      this.currentTime = 0;
      this.sources = [];
      this.gains = [];
      this.pans = [];
      this.destination = {};
    }
    async resume() { this.state = 'running'; }
    async suspend() { this.state = 'suspended'; }
    createGain() {
      const gain = { gain: {}, connect() {} };
      this.gains.push(gain);
      return gain;
    }
    createStereoPanner() {
      const pan = { pan: {}, connect() {} };
      this.pans.push(pan);
      return pan;
    }
    createBuffer(channels, frames, rate) {
      const data = new Float32Array(frames);
      return { getChannelData: () => data, duration: frames / rate, sampleRate: rate };
    }
    createBufferSource() {
      const source = {
        playbackRate: { value: 1 },
        connect() { this.connected = true; },
        disconnect() { this.connected = false; },
        start() { this.started = true; },
        stop() { this.stopped = true; },
      };
      this.sources.push(source);
      return source;
    }
  }
  const window = { AudioContext, navigator: { userActivation: { isActive: false } } };
  script.runInNewContext({
    IB, window, document, Math,
    setTimeout(fn, ms) { const id = { ms }; timers.set(id, fn); return id; },
    clearTimeout(id) { timers.delete(id); },
  });
  function enable() {
    IB.audio.setEnabled(true);
    gesture();
    return contexts[0];
  }
  return { IB, window, document, gesture, contexts, timers, enable, audio: IB.audio };
}

test('ni la preferencia restaurada ni eventos sintéticos abren el dispositivo', () => {
  const { audio, contexts, gesture, timers, document } = setup();
  assert.equal(audio.enabled(), false);
  gesture();
  audio.play('care');
  audio.setEnabled(true);
  assert.equal(audio.enabled(), true);
  gesture('click', { isTrusted: false });
  gesture('keydown', { repeat: true });
  audio.play('hit');
  document.hidden = true;
  gesture('touchend');
  assert.equal(contexts.length, 0);
  assert.equal(timers.size, 0);
  document.hidden = false;
  gesture('touchend');
  gesture();
  assert.equal(contexts.length, 1);
  assert.equal(contexts[0].state, 'running');
  assert.equal(contexts[0].sources.length, 0);
});

test('el clic en Ajustes permite sonar en el mismo gesto y silenciar inmediatamente', () => {
  const { audio, window, contexts, timers, gesture } = setup();
  window.navigator.userActivation.isActive = true;
  audio.setEnabled(true);
  window.navigator.userActivation.isActive = false;
  audio.play('tap');
  const ctx = contexts[0], tap = ctx.sources[0];
  assert.equal(tap.started, true);
  audio.setEnabled(false);
  assert.equal(audio.enabled(), false);
  assert.equal(tap.stopped, true);
  assert.equal(tap.connected, false);
  assert.equal(ctx.state, 'suspended');
  assert.equal(timers.size, 0);
  gesture();
  audio.play('hit');
  assert.equal(ctx.sources.length, 1);
  assert.equal(ctx.state, 'suspended');
});

test('en WebKit sin userActivation sólo se acepta el cambio asociado al clic real', () => {
  const { audio, window, contexts, timers, gesture } = setup();
  delete window.navigator.userActivation;
  gesture();
  for (const [id, fn] of timers) { timers.delete(id); fn(); }
  gesture('click', { isTrusted: false });
  audio.setEnabled(true);
  assert.equal(contexts.length, 0);
  audio.setEnabled(false);
  gesture();
  audio.setEnabled(true);
  audio.play('care');
  assert.equal(contexts[0].sources[0].started, true);
});

test('los seis efectos entran y salen suavemente, con nivel y paneo limitados', () => {
  const { audio, enable } = setup();
  const ctx = enable();
  audio.play('toString');
  audio.play('tap', { strength: 0 });
  assert.equal(ctx.sources.length, 0);
  for (const kind of ['pet', 'care', 'step', 'hit', 'tap', 'win']) {
    audio.play(kind, { strength: 4, pan: -9, species: 'toro' });
    const source = ctx.sources.at(-1), data = source.buffer.getChannelData(0);
    assert.ok(source.started && source.connected);
    assert.ok(source.buffer.duration / source.playbackRate.value < .7);
    assert.equal(data[0], 0);
    assert.ok(Math.abs(data.at(-1)) < .00001);
    assert.ok(data.some(v => Math.abs(v) > .05));
    assert.ok(data.every(v => Number.isFinite(v) && Math.abs(v * ctx.gains[0].gain.value) < .25));
    assert.equal(ctx.pans[0].pan.value, -.65);
    assert.equal(ctx.gains[0].gain.value, .18);
    source.onended();
    assert.equal(source.connected, false);
  }
  assert.equal(ctx.sources.length, 6);
  assert.equal(ctx.gains.length, 1);
  assert.equal(ctx.pans.length, 1);
});

test('las reflexiones dependen del paisaje y se reutilizan al cambiar de posición', () => {
  const { audio, enable } = setup();
  const ctx = enable();
  function tap(options) {
    ctx.currentTime++;
    audio.play('tap', options);
    const source = ctx.sources.at(-1);
    source.onended();
    return source.buffer;
  }
  const monte = tap(), bosque = tap({ species: 'buho' }), dehesa = tap({ species: 'toro' });
  assert.equal(tap({ species: 'lince' }), monte);
  assert.equal(tap({ zone: 'bosque', species: 'toro', pan: 1 }), bosque);
  assert.equal(ctx.pans[0].pan.value, .65);
  assert.ok(dehesa.duration < monte.duration && monte.duration < bosque.duration);
  const dry = monte.getChannelData(0);
  for (const buffer of [bosque, dehesa]) {
    const wet = buffer.getChannelData(0);
    const peak = wet.reduce((max, v, i) => Math.max(max, Math.abs(v - (dry[i] || 0))), 0);
    assert.ok(peak > .005 && peak < .1);
  }
  for (const freq of [330, 392, 494, 587]) {
    const note = tap({ freq, ms: 320 });
    const data = note.getChannelData(0).subarray(0, note.sampleRate * .1);
    const cycles = data.filter((v, i) => v > 0 && data[i - 1] <= 0).length;
    assert.ok(Math.abs(cycles * 10 - freq) <= 10);
  }
});

test('una ráfaga no acumula fuentes, canales, temporizadores ni muestras ilimitadas', () => {
  const { audio, enable, timers } = setup();
  const ctx = enable();
  for (let i = 0; i < 500; i++) audio.play('step');
  assert.equal(ctx.sources.length, 1);
  for (let i = 0; i < 500; i++) { ctx.currentTime++; audio.play('hit'); }
  assert.equal(ctx.sources.length, 5);
  assert.equal(ctx.gains.length, 5);
  assert.equal(timers.size, 1);
  for (const source of ctx.sources) source.onended();
  const note = freq => {
    ctx.currentTime++;
    audio.play('tap', { freq });
    const source = ctx.sources.at(-1);
    source.onended();
    return source.buffer;
  };
  const first = note(200);
  for (let i = 1; i < 30; i++) note(200 + i);
  assert.notEqual(note(200), first);
  assert.equal(ctx.gains.length, 5);
  assert.equal(timers.size, 1);
});

test('los pasos no evitan el reposo y las pausas de iOS descartan sonidos pendientes', () => {
  const { audio, enable, gesture, IB, timers, contexts } = setup();
  const ctx = enable();
  const [id, sleep] = timers.entries().next().value;
  audio.play('step');
  assert.ok(timers.has(id));
  sleep();
  assert.equal(ctx.state, 'suspended');
  assert.equal(timers.size, 0);
  audio.play('step');
  assert.equal(ctx.sources.length, 1);
  gesture('keydown');
  audio.play('win');
  IB.paused = true;
  gesture('iberis:pause');
  assert.ok(ctx.sources.every(s => s.stopped && !s.connected));
  gesture();
  assert.equal(ctx.state, 'suspended');
  IB.paused = false;
  audio.play('pet');
  assert.equal(ctx.sources.length, 2);
  gesture('pointerup');
  audio.play('win');
  assert.equal(ctx.sources.length, 3);
  assert.equal(contexts.length, 1);
});

test('una reanudación interrumpida no apaga el sonido del siguiente gesto', async () => {
  const { audio, window, enable, gesture } = setup();
  const pending = Promise.withResolvers();
  const prototype = window.AudioContext.prototype, resume = prototype.resume;
  prototype.resume = () => pending.promise;
  const ctx = enable();
  audio.play('win');
  ctx.state = 'interrupted';
  ctx.onstatechange();
  assert.equal(ctx.sources[0].stopped, true);
  prototype.resume = resume;
  gesture();
  pending.reject(Error('Interrumpido'));
  await Promise.resolve();
  audio.play('hit');
  assert.equal(ctx.state, 'running');
  assert.equal(ctx.sources[1].started, true);
  audio.setEnabled(false);
  ctx.state = 'running';
  ctx.onstatechange();
  assert.equal(ctx.state, 'suspended');
});

test('funciona en mono con webkitAudioContext y tolera la ausencia de Web Audio', () => {
  const { audio, window, enable, contexts } = setup();
  const Audio = window.AudioContext;
  delete window.AudioContext;
  enable();
  audio.play('tap');
  assert.equal(contexts.length, 0);
  window.webkitAudioContext = Audio;
  delete Audio.prototype.createStereoPanner;
  const ctx = enable();
  audio.play('care');
  assert.equal(ctx.sources[0].started, true);
});
