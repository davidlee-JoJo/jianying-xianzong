/* ================================================================
   音訊系統
   - 優先播放 ACE-Step 生成的 BGM／音效檔案（public/assets/audio/*.mp3）
   - 檔案尚未載入或失敗時，才退回 WebAudio 合成音，確保遊戲不無聲
   ================================================================ */

type SeName = 'click' | 'confirm' | 'cancel' | 'hit' | 'crit' | 'heal' | 'levelup' | 'open' | 'step';

const BASE = import.meta.env.BASE_URL;
const AUDIO_DIR = `${BASE}assets/audio/`;

const BGM_FILES: Record<string, string> = {
  title: 'bgm_title.mp3',
  village: 'bgm_village.mp3',
  water: 'bgm_water.mp3',
  sword: 'bgm_sword.mp3',
  gu: 'bgm_gu.mp3',
  void: 'bgm_void.mp3',
  battle: 'bgm_battle.mp3',
  theme: 'bgm_theme_song.mp3',
};

const SE_FILES: Record<SeName, string> = {
  click: 'se_click.mp3',
  confirm: 'se_confirm.mp3',
  cancel: 'se_cancel.mp3',
  hit: 'se_hit.mp3',
  crit: 'se_crit.mp3',
  heal: 'se_heal.mp3',
  levelup: 'se_levelup.mp3',
  open: 'se_open.mp3',
  step: 'se_step.mp3',
};

const SE_GAIN: Record<SeName, number> = {
  click: 0.7,
  confirm: 0.85,
  cancel: 0.75,
  hit: 0.9,
  crit: 1,
  heal: 0.85,
  levelup: 0.9,
  open: 0.75,
  step: 0.55,
};

const MASTER_VOL = 1;
const BGM_VOL = 0.72;
const SE_VOL = 0.8;
const BGM_FADE_IN = 0.9;
const BGM_FADE_OUT = 0.55;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bgmBus: GainNode | null = null;
let seBus: GainNode | null = null;
let muted = false;

const buffers = new Map<string, AudioBuffer>();
const loading = new Map<string, Promise<AudioBuffer | null>>();

interface ActiveBgm {
  name: string;
  src: AudioBufferSourceNode;
  gain: GainNode;
}

let activeBgm: ActiveBgm | null = null;
let bgmName = '';
let pendingBgm = '';
let bgmToken = 0;

function ensure(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : MASTER_VOL;
    master.connect(ctx.destination);

    bgmBus = ctx.createGain();
    bgmBus.gain.value = BGM_VOL;
    bgmBus.connect(master);

    seBus = ctx.createGain();
    seBus.gain.value = SE_VOL;
    seBus.connect(master);
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  return ctx;
}

/* ---------------- 檔案載入與解碼 ---------------- */

function loadAudio(key: string, file: string): Promise<AudioBuffer | null> {
  const cached = buffers.get(key);
  if (cached) return Promise.resolve(cached);
  const inflight = loading.get(key);
  if (inflight) return inflight;

  const p = (async () => {
    try {
      const res = await fetch(`${AUDIO_DIR}${file}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.arrayBuffer();
      const ac = ensure();
      if (!ac) return null;
      const buf = await ac.decodeAudioData(data);
      buffers.set(key, buf);
      loading.delete(key);
      return buf;
    } catch (err) {
      loading.delete(key);
      console.warn(`[音訊] 無法載入 ${file}，使用合成音代替`, err);
      return null;
    }
  })();
  loading.set(key, p);
  return p;
}

/** 預先載入所有短音效（檔案很小），避免第一次點擊延遲 */
function preloadSfx() {
  for (const [name, file] of Object.entries(SE_FILES)) {
    void loadAudio(`se:${name}`, file);
  }
}

/* ---------------- BGM ---------------- */

function fadeOutActiveBgm(fade: number) {
  const ac = ctx;
  if (!ac || !activeBgm) return;
  const old = activeBgm;
  activeBgm = null;
  try {
    const now = ac.currentTime;
    old.gain.gain.cancelScheduledValues(now);
    old.gain.gain.setValueAtTime(Math.max(0.0001, old.gain.gain.value), now);
    old.gain.gain.linearRampToValueAtTime(0.0001, now + fade);
  } catch {
    /* 忽略已停止的節點 */
  }
  window.setTimeout(() => {
    try {
      old.src.stop();
    } catch {
      /* 已停止 */
    }
  }, Math.ceil(fade * 1000) + 80);
}

async function startBgm(name: string) {
  const file = BGM_FILES[name];
  if (!file) return;
  const token = ++bgmToken;
  bgmName = name;
  const buf = await loadAudio(`bgm:${name}`, file);
  if (token !== bgmToken) return;
  const ac = ensure();
  if (!ac || !bgmBus || ac.state !== 'running') return;
  if (!buf) return;

  fadeOutActiveBgm(BGM_FADE_OUT);

  const src = ac.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const gain = ac.createGain();
  const now = ac.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(1, now + BGM_FADE_IN);
  src.connect(gain).connect(bgmBus);
  src.start();
  activeBgm = { name, src, gain };
  pendingBgm = name;
}

function haltBgm() {
  bgmToken++;
  bgmName = '';
  pendingBgm = '';
  fadeOutActiveBgm(0.25);
}

/* ---------------- 合成音備援 ---------------- */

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
  if (!ac || !seBus || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(seBus);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur: number, gain = 0.4, filterFreq = 1200) {
  const ac = ensure();
  if (!ac || !seBus || muted) return;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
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
  src.connect(bp).connect(g).connect(seBus);
  src.start();
}

function playSynth(name: SeName) {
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
}

function playBuffer(buf: AudioBuffer, volume: number) {
  const ac = ensure();
  if (!ac || !seBus || muted) return;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.value = volume;
  src.connect(g).connect(seBus);
  src.start();
}

if (typeof window !== 'undefined') preloadSfx();

/* ---------------- 對外 API ---------------- */

export const audio = {
  get muted() {
    return muted;
  },
  toggle() {
    muted = !muted;
    if (!muted) ensure();
    if (master) master.gain.value = muted ? 0 : MASTER_VOL;
    return muted;
  },
  /** 第一次使用者互動時呼叫，解除瀏覽器自動播放限制 */
  unlock() {
    const ac = ensure();
    if (!ac) return;
    if (ac.state === 'running') {
      if (pendingBgm && bgmName !== pendingBgm) void startBgm(pendingBgm);
      return;
    }
    void ac
      .resume()
      .then(() => {
        if (pendingBgm && bgmName !== pendingBgm) void startBgm(pendingBgm);
      })
      .catch(() => {});
  },
  /** 切換 BGM（同曲不會重啟） */
  playBgm(name: string) {
    const file = BGM_FILES[name];
    if (!file) return;
    pendingBgm = name;
    /* 先預抓檔案，讓解鎖後可立即播放 */
    void loadAudio(`bgm:${name}`, file);
    if (bgmName === name) return;
    const ac = ensure();
    if (!ac || ac.state !== 'running') return;
    void startBgm(name);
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
    if (muted) return;
    const key = `se:${name}`;
    const buf = buffers.get(key);
    if (buf) {
      playBuffer(buf, SE_GAIN[name] ?? 1);
      return;
    }
    void loadAudio(key, SE_FILES[name]);
    /* 尚未解碼完成時先播合成音，避免完全沒有回饋 */
    playSynth(name);
  },
};
