/* ================================================================
   極簡音效：用 WebAudio 合成，不需要音檔。
   等正式 BGM / SE 到位後，把 play() 換成 buffer 播放即可。
   ================================================================ */

type SeName = 'click' | 'confirm' | 'cancel' | 'hit' | 'crit' | 'heal' | 'levelup' | 'open' | 'step';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

/* ---------------- BGM ---------------- */

interface BgmTheme {
  /** 基礎頻率（Hz） */
  root: number;
  /** 音階（半音） */
  scale: number[];
  /** 每步秒數 */
  step: number;
  /** 旋律級數，-1 = 休止 */
  pattern: number[];
  wave: OscillatorType;
  gain: number;
  /** 低音持續音（半音偏移），null = 不要 */
  drone?: number | null;
  /** 是否加簡單鼓點 */
  drum?: boolean;
}

const THEMES: Record<string, BgmTheme> = {
  title: {
    root: 196,
    scale: [0, 2, 4, 7, 9, 12],
    step: 1.0,
    pattern: [0, -1, 2, -1, 4, -1, 3, -1, 2, -1, 0, -1],
    wave: 'sine',
    gain: 0.2,
    drone: 0,
  },
  village: {
    root: 261.6,
    scale: [0, 2, 4, 7, 9, 12],
    step: 0.62,
    pattern: [0, 2, 4, 2, 0, -1, 4, 2],
    wave: 'triangle',
    gain: 0.15,
    drone: -12,
  },
  water: {
    root: 220,
    scale: [0, 3, 5, 7, 10, 12],
    step: 0.72,
    pattern: [0, 2, 4, 3, 2, -1, 0, -1],
    wave: 'sine',
    gain: 0.16,
    drone: 0,
  },
  sword: {
    root: 293.7,
    scale: [0, 2, 3, 7, 10, 12],
    step: 0.45,
    pattern: [0, 2, 4, 2, 0, 4, 2, 0],
    wave: 'triangle',
    gain: 0.13,
    drone: -12,
  },
  gu: {
    root: 146.8,
    scale: [0, 1, 5, 7, 8, 12],
    step: 0.55,
    pattern: [0, -1, 2, 1, 0, -1, 3, 2],
    wave: 'sawtooth',
    gain: 0.05,
    drone: 0,
  },
  void: {
    root: 130.8,
    scale: [0, 1, 3, 6, 8, 12],
    step: 0.7,
    pattern: [0, 2, 3, 2, 0, -1, 3, -1],
    wave: 'sine',
    gain: 0.17,
    drone: 0,
  },
  battle: {
    root: 196,
    scale: [0, 3, 5, 7, 10, 12],
    step: 0.3,
    pattern: [0, 0, 2, 0, 4, 2, 0, 2],
    wave: 'square',
    gain: 0.045,
    drone: -12,
    drum: true,
  },
};

let bgmGain: GainNode | null = null;
let bgmName = '';
let bgmTheme: BgmTheme | null = null;
let bgmTimer = 0;
let bgmStep = 0;
let bgmNext = 0;
let pendingBgm = '';
let droneOsc: OscillatorNode | null = null;

function ensure(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.18;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function ensureBgmGain(ac: AudioContext) {
  if (!bgmGain && master) {
    bgmGain = ac.createGain();
    bgmGain.gain.value = 0.0001;
    bgmGain.connect(master);
  }
  return bgmGain;
}

const noteFreq = (root: number, semitone: number) => root * Math.pow(2, semitone / 12);

function degreeToSemitone(scale: number[], idx: number) {
  const oct = Math.floor(idx / scale.length);
  return scale[idx % scale.length] + oct * 12;
}

function bgmNote(freq: number, dur: number, type: OscillatorType, gain: number, at: number) {
  const ac = ctx;
  const out = bgmGain;
  if (!ac || !out) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(out);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

function bgmDrum(at: number) {
  const ac = ctx;
  const out = bgmGain;
  if (!ac || !out) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(130, at);
  osc.frequency.exponentialRampToValueAtTime(48, at + 0.12);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(0.55, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
  osc.connect(g).connect(out);
  osc.start(at);
  osc.stop(at + 0.2);
}

function scheduleBgm() {
  const ac = ctx;
  if (!ac || !bgmTheme || !bgmGain) return;
  const now = ac.currentTime;
  while (bgmNext < now + 0.7) {
    const idx = bgmTheme.pattern[bgmStep % bgmTheme.pattern.length];
    if (idx >= 0) {
      const semi = degreeToSemitone(bgmTheme.scale, idx);
      bgmNote(noteFreq(bgmTheme.root, semi), bgmTheme.step * 1.7, bgmTheme.wave, 0.5, bgmNext);
    }
    if (bgmTheme.drum && bgmStep % 4 === 0) bgmDrum(bgmNext);
    bgmStep++;
    bgmNext += bgmTheme.step;
  }
}

function startDrone(theme: BgmTheme) {
  const ac = ctx;
  const out = bgmGain;
  if (!ac || !out) return;
  if (droneOsc) {
    try {
      droneOsc.stop();
    } catch {
      /* 已經停了 */
    }
    droneOsc = null;
  }
  if (theme.drone == null) return;

  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = 'sine';
  osc.frequency.value = noteFreq(theme.root, theme.drone);
  g.gain.setValueAtTime(0.0001, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.28, ac.currentTime + 1.6);
  osc.connect(g).connect(out);
  osc.start();
  droneOsc = osc;
}

function startBgm(name: string) {
  const theme = THEMES[name];
  const ac = ensure();
  if (!theme || !ac || ac.state !== 'running') return;
  const g = ensureBgmGain(ac);
  if (!g) return;

  bgmName = name;
  bgmTheme = theme;
  bgmStep = 0;
  bgmNext = ac.currentTime + 0.12;
  g.gain.cancelScheduledValues(ac.currentTime);
  g.gain.setTargetAtTime(theme.gain, ac.currentTime, 0.6);

  startDrone(theme);
  if (!bgmTimer) bgmTimer = window.setInterval(scheduleBgm, 220);
  scheduleBgm();
}

function haltBgm() {
  bgmName = '';
  bgmTheme = null;
  pendingBgm = '';
  if (bgmTimer) {
    window.clearInterval(bgmTimer);
    bgmTimer = 0;
  }
  if (ctx && bgmGain) {
    bgmGain.gain.cancelScheduledValues(ctx.currentTime);
    bgmGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
  }
  if (droneOsc) {
    try {
      droneOsc.stop(ctx ? ctx.currentTime + 0.3 : 0);
    } catch {
      /* ignore */
    }
    droneOsc = null;
  }
}

interface ToneOpts {
  freq: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
  slideTo?: number;
  delay?: number;
}

function tone({ freq, dur, type = 'sine', gain = 0.5, slideTo, delay = 0 }: ToneOpts) {
  const ac = ensure();
  if (!ac || !master || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur: number, gain = 0.4, filterFreq = 1200) {
  const ac = ensure();
  if (!ac || !master || muted) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(bp).connect(g).connect(master);
  src.start();
}

export const audio = {
  get muted() {
    return muted;
  },
  toggle() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.18;
    return muted;
  },
  /** 第一次使用者互動時呼叫，解除瀏覽器自動播放限制 */
  unlock() {
    const ac = ensure();
    if (!ac) return;
    if (ac.state === 'running') {
      if (pendingBgm && bgmName !== pendingBgm) startBgm(pendingBgm);
      return;
    }
    void ac.resume().then(() => {
      if (pendingBgm && bgmName !== pendingBgm) startBgm(pendingBgm);
    });
  },

  /** 切換 BGM（同曲不會重啟） */
  playBgm(name: string) {
    pendingBgm = name;
    if (bgmName === name) return;
    const ac = ensure();
    if (!ac || ac.state !== 'running') return;
    startBgm(name);
  },

  stopBgm() {
    haltBgm();
  },

  /** 切到背景時暫停整個音訊，省電 */
  suspend() {
    if (ctx && ctx.state === 'running') void ctx.suspend();
  },

  resume() {
    if (ctx) void ctx.resume();
  },

  /** 除錯用：目前音訊狀態 */
  debug() {
    return { state: ctx?.state ?? 'none', muted, bgm: bgmName, pending: pendingBgm };
  },
  play(name: SeName) {
    switch (name) {
      case 'click':
        tone({ freq: 720, dur: 0.05, type: 'triangle', gain: 0.28 });
        break;
      case 'confirm':
        tone({ freq: 520, dur: 0.09, type: 'triangle', gain: 0.3 });
        tone({ freq: 780, dur: 0.12, type: 'sine', gain: 0.24, delay: 0.05 });
        break;
      case 'cancel':
        tone({ freq: 380, dur: 0.1, type: 'triangle', gain: 0.26, slideTo: 240 });
        break;
      case 'hit':
        noise(0.12, 0.5, 900);
        tone({ freq: 160, dur: 0.1, type: 'sawtooth', gain: 0.22, slideTo: 80 });
        break;
      case 'crit':
        noise(0.2, 0.7, 1400);
        tone({ freq: 220, dur: 0.22, type: 'sawtooth', gain: 0.3, slideTo: 60 });
        break;
      case 'heal':
        tone({ freq: 520, dur: 0.18, type: 'sine', gain: 0.22 });
        tone({ freq: 660, dur: 0.2, type: 'sine', gain: 0.2, delay: 0.08 });
        tone({ freq: 880, dur: 0.26, type: 'sine', gain: 0.16, delay: 0.16 });
        break;
      case 'levelup':
        [523, 659, 784, 1047].forEach((f, i) =>
          tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.24, delay: i * 0.1 }),
        );
        break;
      case 'open':
        tone({ freq: 300, dur: 0.12, type: 'sine', gain: 0.2, slideTo: 520 });
        break;
      case 'step':
        noise(0.05, 0.12, 500);
        break;
    }
  },
};
