/**
 * 짧은 합성 효과음. 음원 파일 없이 Web Audio로만 만든다.
 * 첫 클릭 때 AudioContext를 연다. Electron은 그때부터 재생을 막지 않는다.
 */

export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let level = 0.55;

  function applyLevel() {
    if (master) master.gain.value = level * 0.32;
  }

  function context() {
    if (level <= 0) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      applyLevel();
      master.connect(ctx.destination);
      const seconds = 1;
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone({ freq, dur = 0.18, type = "sine", gain = 0.08, delay = 0, slide = null }) {
    const audio = context();
    if (!audio) return;
    const t = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp);
    amp.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise({ dur = 0.16, gain = 0.08, freq = 900, type = "lowpass", delay = 0 }) {
    const audio = context();
    if (!audio || !noiseBuffer) return;
    const t = audio.currentTime + delay;
    const src = audio.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    const amp = audio.createGain();
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    src.start(t);
    src.stop(t + dur);
  }

  return {
    setVolume(percent) {
      const next = Number(percent);
      level = Number.isFinite(next) ? Math.min(1, Math.max(0, next / 100)) : 0;
      applyLevel();
    },
    setMuted(value) {
      if (value) this.setVolume(0);
      else if (level <= 0) this.setVolume(55);
    },
    unlock() {
      context();
    },
    strike() {
      noise({ dur: 0.03, gain: 0.028, freq: 2400, type: "highpass" });
      tone({ freq: 1760, dur: 0.05, type: "triangle", gain: 0.035, slide: 1100 });
      tone({ freq: 620, dur: 0.08, type: "sine", gain: 0.03, slide: 340 });
    },
    success() {
      tone({ freq: 523, dur: 0.12, gain: 0.06 });
      tone({ freq: 659, dur: 0.14, gain: 0.05, delay: 0.07 });
      tone({ freq: 784, dur: 0.2, gain: 0.05, delay: 0.13 });
    },
    fail() {
      tone({ freq: 196, dur: 0.2, type: "triangle", gain: 0.05, slide: 90 });
      noise({ dur: 0.08, gain: 0.04, freq: 400 });
    },
    destroy() {
      noise({ dur: 0.45, gain: 0.14, freq: 500, type: "bandpass" });
      tone({ freq: 180, dur: 0.4, type: "sawtooth", gain: 0.03, slide: 50 });
      tone({ freq: 168, dur: 0.4, type: "sawtooth", gain: 0.02, slide: 46 });
    },
    guard() {
      noise({ dur: 0.32, gain: 0.12, freq: 1600, type: "bandpass" });
      tone({ freq: 740, dur: 0.16, type: "sawtooth", gain: 0.04, slide: 220 });
      tone({ freq: 880, dur: 0.2, gain: 0.08 });
      tone({ freq: 1320, dur: 0.24, gain: 0.07, delay: 0.06 });
      tone({ freq: 1760, dur: 0.3, gain: 0.06, delay: 0.12 });
    },
    evolve() {
      [262, 392, 523, 784].forEach((freq, index) => {
        tone({ freq, dur: 0.28, gain: 0.05, delay: index * 0.08 });
      });
    },
    leap() {
      [523, 659, 784, 1046, 1318].forEach((freq, index) => {
        tone({ freq, dur: 0.32, gain: 0.055, delay: index * 0.07 });
      });
    },
    sell() {
      tone({ freq: 988, dur: 0.08, type: "square", gain: 0.03 });
      tone({ freq: 1318, dur: 0.12, type: "square", gain: 0.025, delay: 0.07 });
    },
    buy() {
      tone({ freq: 660, dur: 0.08, gain: 0.04 });
      tone({ freq: 880, dur: 0.12, gain: 0.04, delay: 0.06 });
    },
  };
}
