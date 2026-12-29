// MIT License
// Her voice and what her mouth does with it, in a worker: Supertonic 3 makes the sound, RaySynapse reads the lips.
import * as ort from "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.webgpu.min.mjs";
import { kept } from "./kept.js?v=84c05f6cab";
import { Wasi } from "./wasi.js?v=84c05f6cab";

ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
ort.env.wasm.numThreads = 1;
ort.env.logLevel = "error";
const say = (kind, more = {}, give = []) => postMessage({ kind, ...more }, give);
const NAMES = ["duration_predictor", "text_encoder", "vector_estimator", "vocoder"];
const STEPS = 5, SPEED = 1.05;
let nets, config, index, style, lips;

const T = (data, dims) => new ort.Tensor("float32", Float32Array.from(data), dims);

async function open({ base }) {
  const got = {};
  const load = (name) => kept(new URL(`voice/${name}`, base), (n) => { got[name] = n; say("loading", { bytes: Object.values(got).reduce((a, b) => a + b, 0) }); });
  const json = async (name) => JSON.parse(new TextDecoder().decode(await load(name)));
  let own;
  [config, index, own] = await Promise.all(["tts.json", "unicode_indexer.json", "her.json"].map(json));
  style = { ttl: T(own.style_ttl.data.flat(9), own.style_ttl.dims), dp: T(own.style_dp.data.flat(9), own.style_dp.dims) };
  const module = await WebAssembly.compile(await kept(new URL("lips.wasm", base))), wasi = new Wasi();
  lips = (await WebAssembly.instantiate(module, wasi.imports(module))).exports ?? null;
  wasi.memory = lips.memory;
  lips._initialize?.();
  const files = await Promise.all(NAMES.map((n) => load(`${n}.onnx.gz`)));
  nets = {};
  for (const [i, n] of NAMES.entries())
    nets[n] = await ort.InferenceSession.create(new Uint8Array(files[i]), { executionProviders: ["webgpu"], extra: { session: { disable_quant_qdq: "1" } } });
  await speak("Hello, this is only a try.", "en"); // the first time takes longer
  say("here");
}

async function speak(words, language) {
  const text = `<${language}>${words.normalize("NFKD").replace(/[‘’´`]/g, "'").replace(/[“”„]/g, '"').replace(/[–—‑]/g, "-").replace(/\s+/g, " ").trim()}</${language}>`;
  const ids = [...text].map((c) => index[c.codePointAt(0)] ?? -1).filter((i) => i >= 0);
  const text_ids = new ort.Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]);
  const text_mask = T(ids.map(() => 1), [1, 1, ids.length]);
  const rate = config.ae.sample_rate, chunk = config.ae.base_chunk_size * config.ttl.chunk_compress_factor;
  const dim = config.ttl.latent_dim * config.ttl.chunk_compress_factor;
  const { duration } = await nets.duration_predictor.run({ text_ids, style_dp: style.dp, text_mask });
  const seconds = duration.data[0] / SPEED;
  const { text_emb } = await nets.text_encoder.run({ text_ids, style_ttl: style.ttl, text_mask });
  const n = Math.ceil((seconds * rate) / chunk), latent_mask = T(Array(n).fill(1), [1, 1, n]);
  let noisy_latent = T(Array.from({ length: dim * n }, () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random())), [1, dim, n]);
  for (let k = 0; k < STEPS; k++)
    ({ denoised_latent: noisy_latent } = await nets.vector_estimator.run({ noisy_latent, text_emb, style_ttl: style.ttl, latent_mask, text_mask, current_step: T([k], [1]), total_step: T([STEPS], [1]) }));
  const { wav_tts } = await nets.vocoder.run({ latent: noisy_latent });
  return { sound: trimmed(wav_tts.data.slice(0, Math.floor(seconds * rate)), rate), rate };
}

function trimmed(x, rate) {
  let a = 0, b = x.length - 1, most = 1e-3;
  for (const v of x) most = Math.max(most, Math.abs(v));
  while (a < b && Math.abs(x[a]) < 0.02 * most) a++;
  while (b > a && Math.abs(x[b]) < 0.02 * most) b--;
  const out = x.slice(Math.max(0, a - Math.round(0.04 * rate)), Math.min(x.length, b + Math.round(0.12 * rate)));
  return out.map((v) => (v * 0.8) / most);
}

// The shape of the mouth 50 times a second, 15 bytes each.
function read(sound, rate) {
  const n = Math.floor((sound.length * 16000) / rate), step = rate / 16000;
  const at = Number(lips.lips_room(n)), low = new Float32Array(lips.memory.buffer, at, n);
  for (let i = 0; i < n; i++) {
    let sum = 0, k = 0;
    for (let j = Math.floor(i * step); j < (i + 1) * step && j < sound.length; j++) sum += sound[j], k++;
    low[i] = sum / Math.max(1, k);
  }
  const count = Number(lips.lips_read());
  return new Uint8Array(lips.memory.buffer, Number(lips.lips_shapes()), count * 15).slice();
}

let line = Promise.resolve(), turn = 0;
onmessage = ({ data }) => {
  if (data.hush) turn = data.hush;
  line = line.then(async () => {
    if (data.open) await open(data.open);
    if (!data.words || data.turn < turn) return;
    const { sound, rate } = await speak(data.words, data.language);
    const shapes = read(sound, rate);
    say("sound", { sound, rate, shapes, words: data.words, turn: data.turn, last: data.last, mood: data.mood }, [sound.buffer]);
  }).catch((e) => say("trouble", { why: String(e?.message ?? e), over: !!data.open, turn: data.turn }));
};
