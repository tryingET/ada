// MIT License
// Cuts what somebody says out of the sound of the microphone. As packages/live-voice/src/talk.py does.

export const RATE = 16000;
const STEP = 480; // 30 ms
const PAUSE = 0.66, MOST = 20;

export class Cutter {
  constructor() {
    this.floor = Array(20).fill(0.003);
    this.clear();
  }
  clear() {
    Object.assign(this, { before: [], said: [], recent: [], still: 0, voiced: 0 });
  }
  // A voice repeats itself 80 to 400 times a second; a keyboard and a fan do not.
  static voice(x) {
    const same = (d) => {
      let s = 0;
      for (let i = d; i < x.length; i++) s += x[i] * x[i - d];
      return s;
    };
    const all = same(0);
    for (let d = RATE / 400; d < RATE / 80; d++) if (same(d) > 0.42 * all) return all > 0;
    return false;
  }
  // Takes 30 ms; gives back all of what was said once it has ended.
  hear(x) {
    const mean = x.reduce((a, b) => a + b, 0) / x.length;
    x = x.map((v) => v - mean);
    const loud = Math.sqrt(x.reduce((a, b) => a + b * b, 0) / x.length);
    const room = [...this.floor].sort((a, b) => a - b)[Math.floor(this.floor.length / 5)];
    const voice = loud > Math.max(3 * room, 0.006) && Cutter.voice(x);
    if (!this.said.length) {
      this.floor.push(loud);
      if (this.floor.length > 200) this.floor.shift();
      this.before.push(x);
      if (this.before.length > 12) this.before.shift();
      this.recent.push(voice);
      if (this.recent.length > 6) this.recent.shift();
      if (this.recent.filter(Boolean).length >= 4) Object.assign(this, { said: [...this.before], still: 0, voiced: 4 });
      return null;
    }
    this.said.push(x);
    this.voiced += voice;
    this.still = voice || loud > Math.max(4 * room, 0.012) ? 0 : this.still + 1;
    if ((this.still * STEP) / RATE < PAUSE && (this.said.length * STEP) / RATE < MOST) return null;
    const whole = this.voiced >= 7 ? this.said : null;
    this.clear();
    if (!whole) return null;
    const out = new Float32Array(whole.length * STEP);
    whole.forEach((part, i) => out.set(part, i * STEP));
    return out;
  }
}

const WORKLET = `registerProcessor("ears", class extends AudioWorkletProcessor {
  constructor() { super(); this.n = 0; this.sum = 0; this.t = 0; this.out = new Float32Array(${STEP}); }
  process([[x]]) {
    if (x) for (const v of x) { // the mean of what falls into one of 16000 parts of a second
      this.sum += v; this.k = (this.k ?? 0) + 1; this.t += ${RATE} / sampleRate;
      if (this.t >= 1) {
        this.t -= 1; this.out[this.n++] = this.sum / this.k; this.sum = this.k = 0;
        if (this.n === ${STEP}) { this.port.postMessage(this.out); this.n = 0; }
      }
    }
    return true;
  }
});`;

// Opens the microphone; calls `said` with what somebody has said, and `begins` when they start.
export async function listen({ said, begins }) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const context = new AudioContext(), url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
  await context.audioWorklet.addModule(url);
  const node = new AudioWorkletNode(context, "ears", { numberOfOutputs: 0 }), cutter = new Cutter();
  context.createMediaStreamSource(stream).connect(node);
  const ears = {
    deaf: false,
    hearing: false, // somebody is in the middle of a sentence
    close() {
      for (const t of stream.getTracks()) t.stop();
      context.close();
    },
  };
  let speaking = false;
  node.port.onmessage = ({ data }) => {
    if (ears.deaf) return void (cutter.clear(), (ears.hearing = speaking = false));
    const whole = cutter.hear(Float32Array.from(data));
    if (!speaking && cutter.said.length) begins();
    ears.hearing = speaking = cutter.said.length > 0;
    if (whole) said(whole);
  };
  return ears;
}
