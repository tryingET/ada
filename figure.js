// MIT License
// Everything one sees, in a worker: body.js says where she is, draw.js draws her roughly, paint.js paints her.
import { Body, PULLS, WISHES } from "./body.js?v=84c05f6cab";
import { CHANNELS, Drawer, TAN_HALF } from "./draw.js?v=84c05f6cab";
import { kept } from "./kept.js?v=84c05f6cab";
import { Painter } from "./paint.js?v=84c05f6cab";

const SIZES = [640, 512, 448, 384, 320, 256];
const EVERY = 1000 / 31; // a film
let page = self; // who asks: a page with this as its worker, or serve()
const say = (kind, more = {}) => page.postMessage({ kind, ...more });
const clock = () => performance.timeOrigin + performance.now(); // the same for page and worker

let device, body, context, show, fit, drawer, painter, size, canvas;
const images = new Map();
let goal = null, at = null, wanted = null; // wishes: asked for, now, waiting for their pictures
let spoken = null, mood = 0, listening = 0;
let snap = false; // a picture is wanted
let last = 0, busy = 0, times = [], since = 0, ended = 0, changes = 0, changing = false, top = 640;
const manner = [0, 0, 0, 0, 0];

const SHOW = /* wgsl */ `
@group(0) @binding(0) var picture: texture_2d<f32>;
@group(0) @binding(1) var smooth_: sampler;
@vertex fn corner(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32(i & 1) * 4 - 1, f32(i >> 1) * 4 - 1, 0, 1);
}
fn at(uv: vec2f) -> vec3f { return textureSampleLevel(picture, smooth_, uv, 0).rgb; }
@group(0) @binding(2) var<uniform> canvas: vec4f;
@fragment fn color(@builtin(position) p: vec4f) -> @location(0) vec4f { // Catmull-Rom
  let size = vec2f(textureDimensions(picture));
  let x = p.xy / canvas.xy * size - 0.5; let f = fract(x); let c = floor(x) + 0.5;
  let w0 = f * (-0.5 + f * (1.0 - 0.5 * f)); let w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  let w2 = f * (0.5 + f * (2.0 - 1.5 * f)); let w3 = f * f * (-0.5 + 0.5 * f);
  let w = w1 + w2; let a = (c - 1.0) / size; let b = (c + w2 / w) / size; let d = (c + 2.0) / size;
  let sum = at(vec2f(b.x, a.y)) * w.x * w0.y + at(vec2f(a.x, b.y)) * w0.x * w.y + at(b) * w.x * w.y
    + at(vec2f(d.x, b.y)) * w3.x * w.y + at(vec2f(b.x, d.y)) * w.x * w3.y;
  let much = w.x * w0.y + w0.x * w.y + w.x * w.y + w3.x * w.y + w.x * w3.y;
  return vec4f(sum / much, 1);
}`;

async function open({ canvas: c, base, most }) {
  canvas = c;
  let adapter = null;
  for (let i = 0; i < 10 && !adapter; i++) adapter = (await navigator.gpu?.requestAdapter({ powerPreference: "high-performance" })) ?? (await new Promise((r) => setTimeout(r, 150)));
  if (!adapter) throw Object.assign(new Error("no graphics card"), { card: true });
  const half = adapter.features.has("shader-f16");
  device = await adapter.requestDevice({ requiredFeatures: half ? ["shader-f16"] : [] });
  device.onuncapturederror = (e) => say("trouble", { why: e.error.message.slice(0, 300) });
  device.lost.then((i) => i.reason !== "destroyed" && say("trouble", { why: "The graphics card stopped: " + i.message }));
  const files = ["body.wasm", "body.bin.gz", "painter.bin.gz"], got = files.map(() => 0);
  const load = (name, i, whole) => kept(new URL(name, base), (n) => { got[i] = n; say("loading", { part: Math.min(1, got.reduce((a, b) => a + b) / whole) }); });
  const whole = 22e6;
  const [wasm, pack, net] = await Promise.all(files.map((f, i) => load(f, i, whole)));
  body = await Body.open(await WebAssembly.compile(wasm), pack);
  const pictures = async (n) => new Blob([await kept(new URL(`tex/${n}.webp`, base))], { type: "image/webp" });
  context = canvas.getContext("webgpu");
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: "opaque" });
  const module = device.createShaderModule({ code: SHOW });
  const line = device.createRenderPipeline({ layout: "auto", vertex: { module }, fragment: { module, targets: [{ format }] } });
  const sampler = device.createSampler({ magFilter: "linear", minFilter: "linear" });
  const large = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  show = (encoder, texture) => {
    device.queue.writeBuffer(large, 0, new Float32Array([canvas.width, canvas.height, 0, 0]));
    const pass = encoder.beginRenderPass({ colorAttachments: [{ view: context.getCurrentTexture().createView(), loadOp: "clear", storeOp: "store" }] });
    pass.setPipeline(line);
    pass.setBindGroup(0, device.createBindGroup({ layout: line.getBindGroupLayout(0), entries: [{ binding: 0, resource: texture.createView() }, { binding: 1, resource: sampler }, { binding: 2, resource: { buffer: large } }] }));
    pass.draw(3);
    pass.end();
  };
  fit = (n) => {
    size = n;
    drawer = new Drawer(device, n, pictures, images);
    painter = new Painter(device, n, drawer.about, CHANNELS, net);
  };
  fit(384);
  await drawer.ready(goal);
  at = goal.slice(), wanted = goal;
  let ms = 1e9;
  for (let i = 0; i < 6; i++) { // how fast is this card? The body does not count: its code gets faster by itself
    frame(i / 30, true);
    const began = performance.now();
    await device.queue.onSubmittedWorkDone();
    if (i > 1) ms = Math.min(ms, performance.now() - began);
  }
  const best = SIZES.find((n) => n <= (most || 640) && (ms * n * n) / 384 ** 2 < 24) ?? 256;
  if (best !== 384) fit(best), await drawer.ready(at);
  top = most || 640;
  say("here", { size: best, ms: +ms.toFixed(1), half, card: `${adapter.info.vendor} ${adapter.info.architecture}` });
  requestAnimationFrame(turn);
}

// The shape of the mouth at this moment, and how much she speaks.
function mouth(w, now) {
  w.fill(0, 24, 40);
  if (!spoken) return;
  const t = (now - spoken.at) / 20, n = spoken.shapes.length / 15;
  if (t > n + 8) return void (spoken = null);
  const i = Math.min(n - 1, Math.max(0, Math.floor(t))), j = Math.min(n - 1, i + 1), f = Math.min(1, Math.max(0, t - i));
  for (let k = 0; k < 15; k++) w[24 + k] = (spoken.shapes[i * 15 + k] * (1 - f) + spoken.shapes[j * 15 + k] * f) / 255;
  w[39] = Math.min(1, Math.max(0, (t + 4) / 4), Math.max(0, (n + 6 - t) / 6));
}

function frame(now, fresh = false) {
  const out = body.step(at, now, fresh && !last);
  const encoder = device.createCommandEncoder();
  drawer.draw(body, out, at, encoder);
  show(encoder, painter.paint(encoder, 0.4));
  device.queue.submit([encoder.finish()]);
}

const SLOW = [1, 2, 3, 5, 6, 7]; // colours change before one's eyes
const QUICK = [11, ...Array.from({ length: WISHES - 40 }, (_, k) => 40 + k)]; // her face follows the hand
async function dress() {
  const next = goal;
  wanted = next;
  await drawer.ready(next).catch((e) => say("trouble", { why: String(e) }));
  if (goal !== next) return;
  const old = at;
  at = next.slice();
  for (const i of SLOW) if (i < 4 || (next[4] === old[4] && old[5] >= 0 && next[5] >= 0)) at[i] = old[i];
  for (const i of QUICK) at[i] = old[i];
}

// How long the card needs, and whether another size suits it better.
async function pace(card, body) {
  times.push([card, body]);
  if (times.length < 60) return;
  const [ms, step] = [0, 1].map((k) => times.map((t) => t[k]).sort((a, b) => a - b)[30]);
  times = [];
  say("pace", { ms: +ms.toFixed(1), body: +step.toFixed(1), size, pictures: Math.round((60 * 1000) / (performance.now() - since)) });
  since = performance.now();
  const i = SIZES.indexOf(size), larger = SIZES[i - 1];
  const next = ms > 40 ? SIZES[i + 1] : larger <= top && (ms * larger ** 2) / size ** 2 < 18 ? larger : 0;
  if (!next || changes++ > 6) return;
  fit(next);
  await drawer.ready(wanted);
}

// What a hand has hold of at x, y (0 to 1): for each thing it can change how far this spot goes for one unit of
// it, to the right and down as parts of the picture's width, and in space. Null: nothing of her face.
const ring = (n, r, less) => Array.from({ length: n }, (_, i) => [Math.cos((i * 2 * Math.PI) / n) * r, Math.sin((i * 2 * Math.PI) / n) * r, less]);
const NEAR = [[0, 0, 1], ...ring(6, 0.016, 0.9), ...ring(10, 0.034, 0.7)]; // she sways, and fingers are thick
async function grab({ x, y, id }) {
  const rests = await drawer.spots(NEAR.map(([a, b]) => [x + a, y + b])).catch(() => []);
  const [yaw, pitch] = [at[20], at[21]];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)];
  const back = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const wide = 2 * at[22], far = at[22] / TAN_HALF; // of what one sees, and its distance
  let moves = null;
  rests.forEach((rest, i) => {
    if (!rest) return;
    const m = body.pulls(rest), dot = (a, k) => a[0] * m[k * 3] + a[1] * m[k * 3 + 1] + a[2] * m[k * 3 + 2];
    moves ??= Array(PULLS).fill([0, 0, 0, 0, 0]);
    moves = moves.map((old, k) => {
      const near = dot(back, k) / far; // what comes nearer grows away from the middle
      const middle = m[PULLS * 3 + k] * NEAR[i][2], long = Math.hypot(m[k * 3], m[k * 3 + 1], m[k * 3 + 2]);
      return middle > old[4] ? [dot(right, k) / wide + (x - 0.5) * near, -dot(up, k) / wide + (y - 0.5) * near, long, long / wide, middle] : old;
    });
  });
  say("grab", { id, moves });
}

let learnt = false;
async function turn(time) {
  requestAnimationFrame(turn);
  if (busy > 1 || changing || time - last < EVERY - 6) return;
  const passed = Math.min(0.2, (time - last) / 1000), now = clock();
  last = time;
  if (goal !== wanted) dress();
  for (const i of SLOW) at[i] += (wanted[i] - at[i]) * Math.min(1, passed * 5);
  for (const i of QUICK) at[i] += (wanted[i] - at[i]) * Math.min(1, passed * 14);
  mouth(at, now);
  at[23] += ((spoken ? mood : 0) - at[23]) * Math.min(1, passed * 6);
  const near = Math.min(1, passed * 4); // she listens and thinks with her head
  for (const [i, v] of [[14, listening === 2 ? 0.07 : 0], [15, listening === 1 ? 0.04 : 0], [16, listening === 1 ? 0.12 : 0], [17, listening === 2 ? 0.35 : 0], [18, listening === 2 ? 0.3 : 0]])
    manner[i - 14] += (v - manner[i - 14]) * near;
  at[14] = wanted[14] + manner[0] + Math.sin(now / 3100) * 0.03, at[15] = wanted[15] + manner[1];
  at[16] = wanted[16] + manner[2] + Math.sin(now / 4300) * 0.02;
  at[17] = wanted[17] + manner[3], at[18] = wanted[18] + manner[4];
  busy++;
  try {
    const began = performance.now();
    frame(time / 1000);
    if (!learnt) learnt = body.pulls();
    if (snap) say("snap", { picture: await canvas.convertToBlob() }), (snap = false);
    const given = performance.now();
    await device.queue.onSubmittedWorkDone(); // meanwhile the body of the next picture can be worked out
    const card = performance.now() - Math.max(given, ended);
    ended = performance.now();
    busy--;
    changing = true;
    await pace(card, given - began);
    changing = false;
  } catch (e) {
    say("trouble", { why: String(e.message ?? e) });
    busy = 9; // it is over
  }
}

const heard = ({ data }) => {
  if (data.wishes) goal = data.wishes;
  if (data.open) open(data.open).catch((e) => say("trouble", { why: String(e.message ?? e), card: !!e.card, over: true }));
  if (data.large && canvas) [canvas.width, canvas.height] = data.large;
  if (data.spoken) spoken = data.spoken, mood = data.mood;
  if (data.hush) spoken = null;
  if (data.snap) snap = true;
  if (data.grab && drawer) grab(data.grab);
  if (data.listening !== undefined) listening = data.listening;
};
if (globalThis.WorkerGlobalScope) onmessage = heard;
export function serve(port) {
  page = port;
  port.onmessage = heard;
}
