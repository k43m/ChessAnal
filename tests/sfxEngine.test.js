import test from 'node:test';
import assert from 'node:assert/strict';

import { SFX_NAMES, createSfxEngine, sfxEngine } from '../src/audio/sfxEngine.js';

function createMockAudioParam() {
  const calls = [];
  return {
    calls,
    setValueAtTime(value, time) {
      calls.push({ fn: 'setValueAtTime', value, time });
    },
    linearRampToValueAtTime(value, time) {
      calls.push({ fn: 'linearRampToValueAtTime', value, time });
    },
    exponentialRampToValueAtTime(value, time) {
      calls.push({ fn: 'exponentialRampToValueAtTime', value, time });
    },
  };
}

function createMockAudioContext({ initialState = 'suspended' } = {}) {
  const oscillators = [];
  const gains = [];
  const filters = [];
  const bufferSources = [];
  let resumeCount = 0;
  let closeCount = 0;

  const destination = { id: 'mock-destination' };

  const ctx = {
    state: initialState,
    currentTime: 1.5,
    sampleRate: 44100,
    destination,
    oscillators,
    gains,
    filters,
    bufferSources,
    get resumeCount() {
      return resumeCount;
    },
    get closeCount() {
      return closeCount;
    },
    resume() {
      resumeCount += 1;
      ctx.state = 'running';
      return Promise.resolve();
    },
    close() {
      closeCount += 1;
      ctx.state = 'closed';
      return Promise.resolve();
    },
    createOscillator() {
      const node = {
        type: 'sine',
        frequency: createMockAudioParam(),
        connections: [],
        startedAt: null,
        stoppedAt: null,
        connect(target) {
          node.connections.push(target);
          return target;
        },
        start(time) {
          node.startedAt = time;
        },
        stop(time) {
          node.stoppedAt = time;
        },
      };
      oscillators.push(node);
      return node;
    },
    createGain() {
      const node = {
        gain: createMockAudioParam(),
        connections: [],
        connect(target) {
          node.connections.push(target);
          return target;
        },
      };
      gains.push(node);
      return node;
    },
    createBiquadFilter() {
      const node = {
        type: 'lowpass',
        frequency: createMockAudioParam(),
        connections: [],
        connect(target) {
          node.connections.push(target);
          return target;
        },
      };
      filters.push(node);
      return node;
    },
    createBuffer(channels, length, sampleRate) {
      const data = new Float32Array(length);
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        getChannelData() {
          return data;
        },
      };
    },
    createBufferSource() {
      const node = {
        buffer: null,
        connections: [],
        startedAt: null,
        stoppedAt: null,
        connect(target) {
          node.connections.push(target);
          return target;
        },
        start(time) {
          node.startedAt = time;
        },
        stop(time) {
          node.stoppedAt = time;
        },
      };
      bufferSources.push(node);
      return node;
    },
  };

  return ctx;
}

test('headless / no-AudioContext environment never throws and returns false safely', () => {
  const engine = createSfxEngine({ audioContextFactory: () => null });

  assert.equal(engine.isEnabled(), true);
  assert.equal(engine.isUnlocked(), false);
  assert.equal(engine.unlock(), false);

  for (const name of SFX_NAMES) {
    assert.equal(engine.play(name), false);
  }

  // Default singleton in Node.js (no global AudioContext) is also crash-safe
  assert.equal(sfxEngine.play('move'), false);
  assert.equal(sfxEngine.playBrilliant(), false);
});

test('lazily initializes AudioContext on first unlock or play and resumes suspended contexts', () => {
  let factoryCalls = 0;
  const mockCtx = createMockAudioContext({ initialState: 'suspended' });

  const engine = createSfxEngine({
    audioContextFactory: () => {
      factoryCalls += 1;
      return mockCtx;
    },
  });

  // Never eagerly created on instantiation
  assert.equal(factoryCalls, 0);
  assert.equal(engine.isUnlocked(), false);

  assert.equal(engine.unlock(), true);
  assert.equal(factoryCalls, 1);
  assert.equal(engine.isUnlocked(), true);
  assert.equal(mockCtx.resumeCount, 1);
  assert.equal(mockCtx.state, 'running');

  // Subsequent unlock reuses the same AudioContext
  assert.equal(engine.unlock(), true);
  assert.equal(factoryCalls, 1);
});

test('respects mute toggle (setEnabled / isEnabled) without creating AudioContext when muted', () => {
  let factoryCalls = 0;
  const mockCtx = createMockAudioContext({ initialState: 'running' });

  const engine = createSfxEngine({
    enabled: false,
    audioContextFactory: () => {
      factoryCalls += 1;
      return mockCtx;
    },
  });

  assert.equal(engine.isEnabled(), false);
  assert.equal(engine.play('move'), false);
  assert.equal(engine.playBrilliant(), false);
  assert.equal(factoryCalls, 0);
  assert.equal(mockCtx.oscillators.length, 0);

  // Unmute and play
  assert.equal(engine.setEnabled(true), true);
  assert.equal(engine.isEnabled(), true);
  assert.equal(engine.play('brilliant'), true);
  assert.equal(factoryCalls, 1);
  assert.ok(mockCtx.oscillators.length >= 2);

  // Re-mute stops further synthesis
  const oscCountBeforeMute = mockCtx.oscillators.length;
  engine.setEnabled(false);
  assert.equal(engine.play('capture'), false);
  assert.equal(mockCtx.oscillators.length, oscCountBeforeMute);
});

test('synthesizes all 7 sound effects with a mocked AudioContext', () => {
  const expectedEffects = [
    { name: 'move', helper: 'playMove', minOscillators: 1 },
    { name: 'capture', helper: 'playCapture', minOscillators: 2 },
    { name: 'check', helper: 'playCheck', minOscillators: 2 },
    { name: 'brilliant', helper: 'playBrilliant', minOscillators: 2 },
    { name: 'blunder', helper: 'playBlunder', minOscillators: 2 },
    { name: 'levelUp', helper: 'playLevelUp', minOscillators: 4 },
    { name: 'sessionComplete', helper: 'playSessionComplete', minOscillators: 4 },
  ];

  assert.deepEqual(
    SFX_NAMES,
    expectedEffects.map((entry) => entry.name)
  );

  for (const { name, helper, minOscillators } of expectedEffects) {
    const mockCtx = createMockAudioContext({ initialState: 'suspended' });
    const engine = createSfxEngine({ audioContextFactory: () => mockCtx });

    const played = engine[helper]();
    assert.equal(played, true, `Expected ${helper}() / play('${name}') to return true`);
    assert.equal(mockCtx.resumeCount, 1, `Expected ${name} to resume suspended context`);
    assert.ok(
      mockCtx.oscillators.length >= minOscillators,
      `Expected ${name} to schedule at least ${minOscillators} oscillator(s), got ${mockCtx.oscillators.length}`
    );

    // Every scheduled oscillator starts and stops cleanly in valid time order
    for (const osc of mockCtx.oscillators) {
      assert.equal(typeof osc.startedAt, 'number');
      assert.equal(typeof osc.stoppedAt, 'number');
      assert.ok(osc.stoppedAt > osc.startedAt, `Expected stoppedAt > startedAt for ${name}`);
    }

    // At least one gain node connects directly to destination
    const connectedToDest = mockCtx.gains.some((g) => g.connections.includes(mockCtx.destination));
    assert.equal(connectedToDest, true, `Expected ${name} to route audio to ctx.destination`);
  }
});

test('handles unknown sound names, throwing factories, and dispose() safely', () => {
  const mockCtx = createMockAudioContext({ initialState: 'running' });
  const engine = createSfxEngine({ audioContextFactory: () => mockCtx });

  assert.equal(engine.play('not_a_real_sound'), false);
  assert.equal(engine.play('move'), true);

  engine.dispose();
  assert.equal(mockCtx.closeCount, 1);
  assert.equal(engine.isUnlocked(), false);

  const throwingEngine = createSfxEngine({
    audioContextFactory: () => {
      throw new Error('Blocked by autoplay policy');
    },
  });
  assert.equal(throwingEngine.unlock(), false);
  assert.equal(throwingEngine.play('blunder'), false);
});
