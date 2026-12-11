/**
 * ChessNuts Zero-Asset Web Audio SFX Engine
 *
 * Synthesizes crisp, low-latency chess and progression sound effects via the
 * Web Audio API with safe lazy initialization on first user gesture and zero
 * crashes in headless or Node.js environments.
 */

export const SFX_NAMES = Object.freeze([
  'move',
  'capture',
  'check',
  'brilliant',
  'blunder',
  'levelUp',
  'sessionComplete',
]);

/**
 * Default factory resolving the browser's `AudioContext` constructor lazily.
 *
 * @returns {AudioContext | null}
 */
function defaultAudioContextFactory() {
  try {
    const AudioCtx =
      typeof globalThis !== 'undefined'
        ? globalThis.AudioContext || globalThis.webkitAudioContext
        : null;
    if (typeof AudioCtx === 'function') {
      return new AudioCtx();
    }
  } catch {
    // Headless or blocked audio context creation fails silently.
  }
  return null;
}

/**
 * Schedule a shaped oscillator tone on a Web Audio context.
 *
 * @param {any} ctx
 * @param {object} config
 */
function scheduleTone(
  ctx,
  {
    freq,
    endFreq = null,
    type = 'triangle',
    startTime = 0,
    duration = 0.1,
    attack = 0.008,
    gainPeak = 0.2,
    filterFreq = null,
  }
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  if (osc.frequency && typeof osc.frequency.setValueAtTime === 'function') {
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq && endFreq > 0) {
      if (typeof osc.frequency.exponentialRampToValueAtTime === 'function') {
        osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
      } else if (typeof osc.frequency.linearRampToValueAtTime === 'function') {
        osc.frequency.linearRampToValueAtTime(endFreq, startTime + duration);
      }
    }
  }

  const peakTime = startTime + Math.min(attack, duration * 0.4);
  if (gain.gain && typeof gain.gain.setValueAtTime === 'function') {
    gain.gain.setValueAtTime(0.0001, startTime);
    if (typeof gain.gain.linearRampToValueAtTime === 'function') {
      gain.gain.linearRampToValueAtTime(gainPeak, peakTime);
    }
    if (typeof gain.gain.exponentialRampToValueAtTime === 'function') {
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    }
  }

  if (filterFreq && typeof ctx.createBiquadFilter === 'function') {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    if (filter.frequency && typeof filter.frequency.setValueAtTime === 'function') {
      filter.frequency.setValueAtTime(filterFreq, startTime);
    }
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.015);
}

/**
 * Schedule a short low-pass filtered noise burst for realistic wooden piece clicks.
 * Gracefully skipped when a minimal AudioContext mock omits buffer APIs.
 *
 * @param {any} ctx
 * @param {object} config
 */
function scheduleWoodNoise(ctx, { startTime = 0, duration = 0.045, gainPeak = 0.14, filterFreq = 1100 }) {
  if (
    typeof ctx.createBuffer !== 'function' ||
    typeof ctx.createBufferSource !== 'function' ||
    typeof ctx.createGain !== 'function'
  ) {
    return;
  }

  const sampleRate = Number(ctx.sampleRate) > 0 ? Number(ctx.sampleRate) : 44100;
  const frameCount = Math.max(1, Math.floor(sampleRate * duration));
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  if (buffer && typeof buffer.getChannelData === 'function') {
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i += 1) {
      const decay = 1 - i / frameCount;
      channel[i] = (Math.random() * 2 - 1) * decay * decay;
    }
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const gain = ctx.createGain();
  if (gain.gain && typeof gain.gain.setValueAtTime === 'function') {
    gain.gain.setValueAtTime(gainPeak, startTime);
    if (typeof gain.gain.exponentialRampToValueAtTime === 'function') {
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    }
  }

  if (typeof ctx.createBiquadFilter === 'function') {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    if (filter.frequency && typeof filter.frequency.setValueAtTime === 'function') {
      filter.frequency.setValueAtTime(filterFreq, startTime);
    }
    source.connect(filter);
    filter.connect(gain);
  } else {
    source.connect(gain);
  }

  gain.connect(ctx.destination);
  source.start(startTime);
  if (typeof source.stop === 'function') {
    source.stop(startTime + duration + 0.01);
  }
}

/**
 * Sound synthesis recipes keyed by sound name.
 */
const SYNTH_RECIPES = Object.freeze({
  // Soft warm wooden tap
  move(ctx, now) {
    scheduleWoodNoise(ctx, { startTime: now, duration: 0.042, gainPeak: 0.15, filterFreq: 950 });
    scheduleTone(ctx, {
      freq: 215,
      endFreq: 120,
      type: 'triangle',
      startTime: now,
      duration: 0.055,
      attack: 0.004,
      gainPeak: 0.18,
      filterFreq: 850,
    });
  },

  // Crisp double-tap wood snap
  capture(ctx, now) {
    scheduleWoodNoise(ctx, { startTime: now, duration: 0.038, gainPeak: 0.18, filterFreq: 1350 });
    scheduleTone(ctx, {
      freq: 280,
      endFreq: 145,
      type: 'triangle',
      startTime: now,
      duration: 0.05,
      attack: 0.004,
      gainPeak: 0.2,
    });

    const secondTap = now + 0.055;
    scheduleWoodNoise(ctx, {
      startTime: secondTap,
      duration: 0.048,
      gainPeak: 0.22,
      filterFreq: 1800,
    });
    scheduleTone(ctx, {
      freq: 350,
      endFreq: 165,
      type: 'triangle',
      startTime: secondTap,
      duration: 0.065,
      attack: 0.004,
      gainPeak: 0.22,
    });
  },

  // Bright alert wooden chime
  check(ctx, now) {
    scheduleTone(ctx, {
      freq: 880,
      type: 'triangle',
      startTime: now,
      duration: 0.14,
      attack: 0.005,
      gainPeak: 0.2,
      filterFreq: 2600,
    });
    scheduleTone(ctx, {
      freq: 1318.51,
      type: 'sine',
      startTime: now + 0.055,
      duration: 0.16,
      attack: 0.005,
      gainPeak: 0.16,
    });
  },

  // Cheerful ascending 2-note marimba/acorn chime (C5 -> G5)
  brilliant(ctx, now) {
    scheduleTone(ctx, {
      freq: 523.25,
      type: 'triangle',
      startTime: now,
      duration: 0.16,
      attack: 0.006,
      gainPeak: 0.22,
      filterFreq: 2400,
    });
    scheduleTone(ctx, {
      freq: 783.99,
      type: 'triangle',
      startTime: now + 0.09,
      duration: 0.24,
      attack: 0.006,
      gainPeak: 0.24,
      filterFreq: 2800,
    });
    scheduleTone(ctx, {
      freq: 1567.98,
      type: 'sine',
      startTime: now + 0.09,
      duration: 0.2,
      attack: 0.008,
      gainPeak: 0.08,
    });
  },

  // Playful, non-punishing descending wooden "bonk" (E4 -> C4)
  blunder(ctx, now) {
    scheduleTone(ctx, {
      freq: 329.63,
      endFreq: 290,
      type: 'triangle',
      startTime: now,
      duration: 0.11,
      attack: 0.006,
      gainPeak: 0.2,
      filterFreq: 950,
    });
    scheduleTone(ctx, {
      freq: 261.63,
      endFreq: 215,
      type: 'triangle',
      startTime: now + 0.105,
      duration: 0.18,
      attack: 0.006,
      gainPeak: 0.2,
      filterFreq: 800,
    });
  },

  // Warm 4-note woodland fanfare (C5 -> E5 -> G5 -> C6)
  levelUp(ctx, now) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const isLast = idx === notes.length - 1;
      scheduleTone(ctx, {
        freq,
        type: 'triangle',
        startTime: now + idx * 0.09,
        duration: isLast ? 0.34 : 0.15,
        attack: 0.008,
        gainPeak: isLast ? 0.24 : 0.19,
        filterFreq: 3000,
      });
    });
  },

  // Warm 4-note celebratory woodland fanfare (G4 -> B4 -> D5 -> G5 + shimmer)
  sessionComplete(ctx, now) {
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      const isLast = idx === notes.length - 1;
      scheduleTone(ctx, {
        freq,
        type: 'triangle',
        startTime: now + idx * 0.095,
        duration: isLast ? 0.38 : 0.16,
        attack: 0.008,
        gainPeak: isLast ? 0.24 : 0.18,
        filterFreq: 2800,
      });
    });
    scheduleTone(ctx, {
      freq: 987.77,
      type: 'sine',
      startTime: now + 0.285,
      duration: 0.36,
      attack: 0.01,
      gainPeak: 0.1,
    });
  },
});

/**
 * Create a lazy, crash-safe Web Audio SFX engine.
 *
 * @param {object} [options]
 * @param {() => any} [options.audioContextFactory]
 * @param {boolean} [options.enabled=true]
 */
export function createSfxEngine({ audioContextFactory, enabled = true } = {}) {
  const resolveContext =
    typeof audioContextFactory === 'function' ? audioContextFactory : defaultAudioContextFactory;

  let isSfxEnabled = Boolean(enabled);
  let audioContext = null;

  /**
   * Lazily initialize the AudioContext on first user gesture and resume if suspended.
   *
   * @returns {boolean} True when an AudioContext is ready for playback.
   */
  function unlock() {
    if (!audioContext) {
      try {
        audioContext = resolveContext() || null;
      } catch {
        audioContext = null;
      }
    }

    if (!audioContext) {
      return false;
    }

    if (audioContext.state === 'suspended' && typeof audioContext.resume === 'function') {
      try {
        const result = audioContext.resume();
        if (result && typeof result.catch === 'function') {
          result.catch(() => {});
        }
      } catch {
        // Ignore resume errors in non-gesture contexts.
      }
    }

    return true;
  }

  function isEnabled() {
    return isSfxEnabled;
  }

  function setEnabled(nextEnabled) {
    isSfxEnabled = Boolean(nextEnabled);
    return isSfxEnabled;
  }

  function isUnlocked() {
    return Boolean(audioContext);
  }

  /**
   * Synthesize and play one of the 7 ChessNuts SFX presets.
   *
   * @param {'move' | 'capture' | 'check' | 'brilliant' | 'blunder' | 'levelUp' | 'sessionComplete'} soundName
   * @returns {boolean} True if sound scheduling succeeded.
   */
  function play(soundName) {
    if (!isSfxEnabled) return false;
    const recipe = SYNTH_RECIPES[soundName];
    if (typeof recipe !== 'function') return false;

    if (!unlock() || !audioContext) {
      return false;
    }

    if (
      typeof audioContext.createOscillator !== 'function' ||
      typeof audioContext.createGain !== 'function'
    ) {
      return false;
    }

    try {
      const now = Number.isFinite(audioContext.currentTime) ? audioContext.currentTime : 0;
      recipe(audioContext, now);
      return true;
    } catch {
      return false;
    }
  }

  function dispose() {
    if (audioContext && typeof audioContext.close === 'function') {
      try {
        const result = audioContext.close();
        if (result && typeof result.catch === 'function') {
          result.catch(() => {});
        }
      } catch {
        // Ignore close errors.
      }
    }
    audioContext = null;
  }

  return Object.freeze({
    unlock,
    play,
    isEnabled,
    setEnabled,
    isUnlocked,
    dispose,
    playMove: () => play('move'),
    playCapture: () => play('capture'),
    playCheck: () => play('check'),
    playBrilliant: () => play('brilliant'),
    playBlunder: () => play('blunder'),
    playLevelUp: () => play('levelUp'),
    playSessionComplete: () => play('sessionComplete'),
  });
}

export const sfxEngine = createSfxEngine();

export default sfxEngine;
