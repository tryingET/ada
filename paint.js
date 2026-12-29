// MIT License
// The small painter: a net of 3 x 3 sums, run on the graphics card. training/export.py writes its numbers down.
// Pictures are slices of four channels in one buffer: slice, row, column.

function shader({ k, stride = 1, relu, add, quarters }, into, out, half) {
  const R = half ? "f16" : "f32", V = `vec4<${R}>`, M = `mat4x4<${R}>`, edge = k === 1 ? 0 : 1;
  const quarter = quarters === 4;
  let sum = "";
  for (let y = 0; y < k; y++)
    for (let x = 0; x < k; x++) sum += `sum += w[at + ${y * k + x}u] * pick(p + vec2i(${x - edge}, ${y - edge}), i);\n`;
  return `${half ? "enable f16;" : ""}
struct Size { into: vec2i, out: vec2i };
@group(0) @binding(0) var<uniform> size: Size;
@group(0) @binding(1) var<storage, read> x: array<${V}>;
@group(0) @binding(2) var<storage, read> b: array<${V}>;
@group(0) @binding(3) var<storage, read> w: array<${M}>;
@group(0) @binding(4) var<storage, read_write> y: array<${V}>;
${add ? `@group(0) @binding(5) var<storage, read> more: array<${V}>;` : ""}
fn pick(p: vec2i, s: i32) -> ${V} {
  ${k === 1 ? "" : `if (any(p < vec2i(0)) || any(p >= size.into)) { return ${V}(0); }`}
  let v = x[(s * size.into.y + p.y) * size.into.x + p.x];
  return ${relu ? `max(v, ${V}(0))` : "v"};
}
@compute @workgroup_size(8, 8, 1) fn run(@builtin(global_invocation_id) id: vec3u) {
  let at_ = vec2i(id.xy); let o = i32(id.z);
  if (any(at_ >= size.out)) { return; }
  let q = ${quarter ? "u32((at_.y & 1) * 2 + (at_.x & 1))" : "0u"};
  let p = ${quarter ? "at_ / 2" : `at_ * ${stride}`};
  var sum = b[q * ${out}u + id.z];
  for (var i = 0; i < ${into}; i++) {
    let at = ((q * ${out}u + id.z) * ${into}u + u32(i)) * ${k * k}u;
    ${sum}
  }
  let to = (o * size.out.y + at_.y) * size.out.x + at_.x;
  y[to] = sum${add ? " + more[to]" : ""};
}`;
}

// What draw.js has gathered, in slices of four.
const pack = (half) => `${half ? "enable f16;" : ""}
@group(0) @binding(0) var<uniform> size: vec4i;
@group(0) @binding(1) var<storage, read> x: array<f32>;
@group(0) @binding(2) var<storage, read_write> y: array<vec4<${half ? "f16" : "f32"}>>;
@compute @workgroup_size(8, 8, 1) fn run(@builtin(global_invocation_id) id: vec3u) {
  let n = u32(size.x); let c = u32(size.y);
  if (id.x >= n || id.y >= n) { return; }
  var v = vec4f(0);
  for (var i = 0u; i < 4; i++) {
    if (id.z * 4 + i < c) { v[i] = x[((id.z * 4 + i) * n + id.y) * n + id.x]; }
  }
  y[(id.z * n + id.y) * n + id.x] = vec4<${half ? "f16" : "f32"}>(v);
}`;

// The picture before this one calms what flickers, as far as it still fits its surroundings.
const settle = (half) => `${half ? "enable f16;" : ""}
@group(0) @binding(0) var<uniform> size: vec4i;
@group(0) @binding(1) var<storage, read> x: array<vec4<${half ? "f16" : "f32"}>>;
@group(0) @binding(2) var before: texture_2d<f32>;
@group(0) @binding(3) var out: texture_storage_2d<rgba8unorm, write>;
fn pick(p: vec2i) -> vec3f {
  let c = clamp(p, vec2i(0), vec2i(size.x - 1));
  return clamp(vec3f(x[c.y * size.x + c.x].xyz) * 0.5 + 0.5, vec3f(0), vec3f(1));
}
@compute @workgroup_size(8, 8) fn run(@builtin(global_invocation_id) id: vec3u) {
  let p = vec2i(id.xy);
  if (any(p >= size.xx)) { return; }
  let now = pick(p);
  var least = now; var most = now;
  for (var i = 0; i < 9; i++) {
    let c = pick(p + vec2i(i % 3 - 1, i / 3 - 1));
    least = min(least, c); most = max(most, c);
  }
  let old = clamp(textureLoad(before, p, 0).rgb, least - 0.01, most + 0.01);
  textureStore(out, p, vec4f(mix(now, old, f32(size.z) / 100), 1));
}`;

function floats(half) { // 16 bit numbers as 32 bit ones, for cards that know no others
  const out = new Float32Array(half.length);
  for (let i = 0; i < half.length; i++) {
    const h = half[i], e = (h >> 10) & 31, m = h & 1023;
    out[i] = (h & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * (m / 1024));
  }
  return out;
}

export class Painter {
  constructor(device, size, about, channels, file) {
    const half = device.features.has("shader-f16"), bytes = half ? 8 : 16;
    Object.assign(this, { device, size, steps: [], turn: 0, fresh: true });
    const long = new DataView(file).getUint32(0, true);
    const layers = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long)));
    const numbers = new Uint16Array(file, 4 + long);
    const pipeline = (code) => device.createComputePipeline({ layout: "auto", compute: { module: device.createShaderModule({ code }), entryPoint: "run" } });
    const buffer = (size_, usage) => device.createBuffer({ size: size_, usage });
    const uniform = (...n) => {
      const u = buffer(16, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST);
      device.queue.writeBuffer(u, 0, new Int32Array(n));
      return u;
    };
    const store = (from, count) => {
      const some = numbers.subarray(from, from + count), data = half ? some : floats(some);
      const b = buffer(data.byteLength, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST);
      device.queue.writeBuffer(b, 0, data);
      return b;
    };
    const free = []; // buffers nobody reads any more
    const picture = (n, slices) => {
      const need = n * n * slices * bytes, i = free.findIndex((b) => b.size === need);
      return i < 0 ? buffer(need, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC) : free.splice(i, 1)[0];
    };
    const step = (line, resources, groups) => {
      const entries = resources.map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r }));
      this.steps.push({ line, group: device.createBindGroup({ layout: line.getBindGroupLayout(0), entries }), groups });
    };
    const known = new Map();
    const seen = picture(size, Math.ceil(channels / 4));
    step(pipeline(pack(half)), [uniform(size, channels, 0, 0), about, seen], [Math.ceil(size / 8), Math.ceil(size / 8), Math.ceil(channels / 4)]);
    let x = seen, n = size, kept = null;
    const pushed = [];
    for (const l of layers) {
      const to = l.quarters === 4 ? n * 2 : n / (l.stride ?? 1);
      const key = JSON.stringify([l.k, l.stride, l.relu, !!l.add, l.quarters, l.in, l.out]);
      if (!known.has(key)) known.set(key, pipeline(shader(l, l.in, l.out, half)));
      const more = l.add === "kept" ? kept : l.add === "pop" ? pushed.pop() : l.add === "picture" ? seen : null;
      const y = picture(to, l.out), b = l.quarters * l.out * 4;
      const sums = l.quarters * l.out * l.in * l.k * l.k * 16;
      step(known.get(key), [uniform(n, n, to, to), x, store(l.at, b), store(l.at + b, sums), y, ...(more ? [more] : [])], [Math.ceil(to / 8), Math.ceil(to / 8), l.out]);
      if (l.push) pushed.push(x);
      else if (!l.keep) free.push(x);
      if (l.keep) kept = x;
      if (more && more !== seen) free.push(more);
      if (free.includes(seen)) free.splice(free.indexOf(seen), 1);
      [x, n] = [y, to];
    }
    this.out = x;
    this.calm = uniform(size, 0, 0, 0);
    const line = pipeline(settle(half));
    this.shown = [0, 1].map(() => device.createTexture({ size: [size, size], format: "rgba8unorm", usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC }));
    this.last = [0, 1].map((i) => ({
      line,
      group: device.createBindGroup({
        layout: line.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: this.calm } }, { binding: 1, resource: { buffer: x } }, { binding: 2, resource: this.shown[1 - i].createView() }, { binding: 3, resource: this.shown[i].createView() }],
      }),
      groups: [Math.ceil(size / 8), Math.ceil(size / 8), 1],
    }));
  }
  // Paints what is in `about`; answers with the texture it is in. `calm` 0 to 1: how much stays of the one before.
  paint(encoder, calm = 0.5) {
    this.device.queue.writeBuffer(this.calm, 0, new Int32Array([this.size, 0, this.fresh ? 0 : Math.round(calm * 100), 0]));
    this.fresh = false;
    this.turn = 1 - this.turn;
    const pass = encoder.beginComputePass();
    for (const s of [...this.steps, this.last[this.turn]]) {
      pass.setPipeline(s.line);
      pass.setBindGroup(0, s.group);
      pass.dispatchWorkgroups(...s.groups);
    }
    pass.end();
    return this.shown[this.turn];
  }
}
