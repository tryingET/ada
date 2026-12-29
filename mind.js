// MIT License
// Ears and mind, in a worker: what was said becomes words (Whisper), and words an answer (a small model that was
// taught to be Ada, see training/teach.py).
import { AutoModelForCausalLM, AutoTokenizer, env, pipeline, Tensor, TextStreamer } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0/dist/transformers.min.js";
import { kept } from "./kept.js?v=9060ab528d";

const EARS = "onnx-community/whisper-base", MIND = "onnx-community/LFM2.5-350M-ONNX";
const EARS_AT = "27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c", MIND_AT = "7dd4999565b0342c381ba90a3d8fc467d6df19c4";
const say = (kind, more = {}) => postMessage({ kind, ...more });
let ears, tok, model, stop = 0;

async function open({ base }) {
  const got = {};
  const progress_callback = (p) => {
    if (p.status !== "progress") return;
    got[p.file] = p.loaded;
    say("loading", { bytes: Object.values(got).reduce((a, b) => a + b, 0) });
  };
  // What Ada has learned replaces parts of the published model while it is loaded.
  const store = await globalThis.caches?.open("ada-models-1").catch(() => null);
  const learned = (async () => {
    const list = await (await fetch(new URL("mind.json?v=9060ab528d", base))).json();
    const parts = await Promise.all(list.files.map((f, i) => kept(new URL(f, base), (n) => { got[`learned ${i}`] = n; progress_callback({}); })));
    return { list, bytes: new Uint8Array(await new Blob(parts).arrayBuffer()) };
  })();
  env.allowLocalModels = false;
  env.useCustomCache = true;
  env.customCache = {
    async match(key) {
      const url = String(key?.url ?? key), found = await store?.match(url).catch(() => null);
      if (!found || !url.includes(MIND) || !url.endsWith("_data")) return found ?? undefined;
      return patched(found);
    },
    async put(key, answer) {
      await store?.put(String(key?.url ?? key), answer).catch(() => {});
    },
  };
  async function patched(answer) {
    const all = new Uint8Array(await answer.arrayBuffer()), { list, bytes } = await learned;
    if (all.length !== list.whole) throw new Error("The published model has changed");
    let from = 0;
    for (const [at, n] of list.pieces) all.set(bytes.subarray(from, from + n), at), (from += n);
    return new Response(all, { headers: { "content-length": String(all.length) } });
  }
  ears = await pipeline("automatic-speech-recognition", EARS, {
    revision: EARS_AT, dtype: { encoder_model: "fp16", decoder_model_merged: "int8" }, device: { encoder_model: "webgpu", decoder_model_merged: "wasm" }, progress_callback,
  });
  const url = `https://huggingface.co/${MIND}/resolve/${MIND_AT}/onnx/model_q4f16.onnx_data`;
  if (!(await store?.match(url).catch(() => null))) await fill(url, store, got);
  tok = await AutoTokenizer.from_pretrained(MIND, { revision: MIND_AT, progress_callback });
  model = await AutoModelForCausalLM.from_pretrained(MIND, { revision: MIND_AT, dtype: "q4f16", device: "webgpu", progress_callback });
  await hear(new Float32Array(16000)); // the first time takes longer
  await answer({ looks: "", past: [{ role: "user", content: "hi" }], quiet: true });
  say("here");
}

// Puts the published file into the cache, so that `match` can hand it on with what was learned.
async function fill(url, store, got) {
  if (!store) throw new Error("This browser keeps no files for this page (a private window?)");
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`The model could not be loaded: ${answer.status}`);
  let n = 0;
  const counted = answer.body.pipeThrough(new TransformStream({ transform(part, to) { got.mind = n += part.byteLength; if (!(n % 7)) say("loading", { bytes: Object.values(got).reduce((a, b) => a + b, 0) }); to.enqueue(part); } }));
  await store.put(url, new Response(counted, { headers: { "content-length": answer.headers.get("content-length") ?? "" } }));
}

async function hear(sound) {
  const inputs = await ears.processor(sound);
  const { logits } = await ears.model({ ...inputs, decoder_input_ids: new Tensor("int64", BigInt64Array.from([50258n]), [1, 1]) });
  const german = logits.data[50261] > logits.data[50259]; // Whisper only translates unless it is told
  const { text } = await ears(sound, { language: german ? "de" : "en" });
  return { text: text.trim(), german };
}

async function answer({ looks, past, quiet }) {
  const mine = ++stop;
  let text = `<|startoftext|><|im_start|>system\n${looks}<|im_end|>\n`;
  for (const p of past) text += `<|im_start|>${p.role}\n${p.content}<|im_end|>\n`;
  text += "<|im_start|>assistant\n";
  const inputs = tok(text, { add_special_tokens: false });
  let whole = "";
  const streamer = new TextStreamer(tok, { skip_prompt: true, skip_special_tokens: true, callback_function: (t) => { whole += t; if (!quiet && mine === stop) say("thought", { whole }); } });
  await model.generate({ ...inputs, max_new_tokens: quiet ? 2 : 90, do_sample: !quiet, temperature: 0.5, top_k: 40, repetition_penalty: 1.05, streamer });
  if (!quiet && mine === stop) say("thought", { whole, over: true });
}

let line = Promise.resolve();
onmessage = ({ data }) => {
  line = line.then(async () => {
    if (data.open) await open(data.open);
    if (data.sound) say("heard", await hear(data.sound));
    if (data.past) await answer(data);
  }).catch((e) => say("trouble", { why: String(e?.message ?? e), over: !!data.open }));
};
