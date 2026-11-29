export function createSoundEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({ freq, endFreq = freq, duration = 0.12, type = 'triangle', gain = 0.16, delay = 0 }) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const env = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + duration);
    }
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(env);
    env.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise({ duration = 0.08, gain = 0.14, highpass = 600 }) {
    const audio = ensureContext();
    if (!audio) return;
    const sampleCount = Math.floor(audio.sampleRate * duration);
    const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    const env = audio.createGain();
    env.gain.value = gain;
    source.connect(filter);
    filter.connect(env);
    env.connect(audio.destination);
    source.start();
  }

  function playSwing(heavy = false) {
    playNoise({ duration: heavy ? 0.11 : 0.06, gain: heavy ? 0.1 : 0.06, highpass: heavy ? 500 : 1200 });
    playTone({ freq: heavy ? 220 : 340, endFreq: 95, duration: heavy ? 0.11 : 0.06, type: 'sine', gain: 0.07 });
  }

  function playHit(heavy = false) {
    playNoise({ duration: heavy ? 0.14 : 0.08, gain: heavy ? 0.22 : 0.14, highpass: 350 });
    playTone({ freq: heavy ? 165 : 230, endFreq: 42, duration: heavy ? 0.17 : 0.1, type: 'sawtooth', gain: heavy ? 0.2 : 0.13 });
  }

  function playBlock() {
    playTone({ freq: 520, endFreq: 310, duration: 0.08, type: 'square', gain: 0.11 });
    playTone({ freq: 880, endFreq: 660, duration: 0.07, type: 'triangle', gain: 0.09 });
  }

  function playParry() {
    // Crisp gamelan-like metallic chime
    playTone({ freq: 784, endFreq: 784, duration: 0.28, type: 'sine', gain: 0.18 });
    playTone({ freq: 1175, endFreq: 1175, duration: 0.24, type: 'triangle', gain: 0.14, delay: 0.02 });
    playTone({ freq: 1568, endFreq: 1568, duration: 0.2, type: 'sine', gain: 0.1, delay: 0.04 });
  }

  function playGuardBreak() {
    playNoise({ duration: 0.22, gain: 0.24, highpass: 240 });
    playTone({ freq: 310, endFreq: 68, duration: 0.25, type: 'sawtooth', gain: 0.18 });
  }

  function playSpecial() {
    playTone({ freq: 294, endFreq: 587, duration: 0.18, type: 'sawtooth', gain: 0.14 });
    playTone({ freq: 440, endFreq: 880, duration: 0.22, type: 'triangle', gain: 0.12, delay: 0.05 });
  }

  function playDash() {
    playNoise({ duration: 0.07, gain: 0.08, highpass: 1400 });
  }

  function playJump() {
    playTone({ freq: 180, endFreq: 380, duration: 0.09, type: 'sine', gain: 0.08 });
  }

  function playRoundBell() {
    playTone({ freq: 220, endFreq: 214, duration: 0.55, type: 'sine', gain: 0.2 });
    playTone({ freq: 330, endFreq: 326, duration: 0.48, type: 'triangle', gain: 0.14 });
    playTone({ freq: 523, endFreq: 518, duration: 0.36, type: 'sine', gain: 0.1 });
  }

  function playKO() {
    playNoise({ duration: 0.32, gain: 0.26, highpass: 140 });
    playTone({ freq: 140, endFreq: 34, duration: 0.45, type: 'sawtooth', gain: 0.24 });
    playTone({ freq: 196, endFreq: 98, duration: 0.5, type: 'triangle', gain: 0.18, delay: 0.06 });
  }

  function playUiClick() {
    playTone({ freq: 620, endFreq: 820, duration: 0.05, type: 'triangle', gain: 0.09 });
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return {
    playSwing,
    playHit,
    playBlock,
    playParry,
    playGuardBreak,
    playSpecial,
    playDash,
    playJump,
    playRoundBell,
    playKO,
    playUiClick,
    toggleMute,
    isMuted,
  };
}
