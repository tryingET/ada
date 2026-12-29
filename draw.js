// MIT License
// Draws Ada roughly with WebGPU, and puts down for the painter what every pixel is about.
import { PARTS } from "./body.js?v=9060ab528d";

export const TAN_HALF = Math.tan(0.31);
const SKIN = 0, EYES = 1, TEETH = 2, CLOTHES = 3, HAIR = 5, GLASSES = 8;
export const CHANNELS = 22;
const TAN = TAN_HALF; // of half the field of view

const COMMON = /* wgsl */ `
struct Scene {
  eye: vec4f, right: vec4f, up: vec4f, forward: vec4f,
  hair: vec4f, dye: vec4f,
  hx: vec4f, hy: vec4f, hz: vec4f, // the head's axes
  usual: vec4f,                    // cloth above, below; half a pixel at a distance of 1; mix of skins
};
struct Mine { part: u32, radius: f32, a: f32, b: f32 };
@group(0) @binding(0) var<uniform> scene: Scene;
@group(1) @binding(0) var<uniform> mine: Mine;
@group(1) @binding(1) var<storage, read> moving: array<vec4f>;
@group(1) @binding(2) var<storage, read> resting: array<vec4f>;
@group(1) @binding(3) var<storage, read> tri: array<u32>;

struct Seen {
  @builtin(position) at: vec4f,
  @location(0) n: vec3f,
  @location(1) rest: vec4f,
  @location(2) uv: vec2f,
  @location(3) extra: vec2f,
  @location(4) p: vec3f,
  @location(5) @interpolate(flat) low: u32,
  @location(6) tone: vec2f,
};
struct Put {
  @location(0) color: vec4f,
  @location(1) face: vec4f,
  @location(2) rest: vec4f,
};
fn project(p: vec3f) -> vec4f {
  let d = p - scene.eye.xyz;
  let w = dot(d, scene.forward.xyz);
  return vec4f(dot(d, scene.right.xyz) / ${TAN}, dot(d, scene.up.xyz) / ${TAN}, 3.0 * (w - 0.2) / 2.8, w);
}
fn screen(c: vec3f) -> vec3f {
  let x = clamp(c, vec3f(0), vec3f(1));
  return select(1.055 * pow(x, vec3f(1 / 2.4)) - 0.055, x * 12.92, x < vec3f(0.0031308));
}
fn light(albedo: vec3f, n: vec3f) -> vec3f {
  let to = vec3f(-0.690, 0.575, 0.441);
  let k = max((dot(n, to) + 0.15) / 1.15, 0.0);
  let wall = max(0.62 * n.x + 0.10 * n.y + 0.78 * n.z + 0.25, 0.0);
  let sky = vec3f(0.34, 0.33, 0.33) + 0.16 * n.y + 0.22 * wall;
  return albedo * (k * vec3f(1.18, 1.08, 0.95) + sky);
}
fn put(color: vec3f, n: vec3f, rest: vec3f) -> Put {
  let view = vec3f(dot(n, scene.right.xyz), dot(n, scene.up.xyz), -dot(n, scene.forward.xyz));
  return Put(vec4f(screen(color), 1), vec4f(view, f32(mine.part) + 1), vec4f(rest, 1));
}
fn tint(c: vec3f) -> vec3f { // as Finish::hair_tint: fair hair is paler, brows are nobody's dye
  var out = c;
  if (mine.part > 5) {
    out = mix(c, vec3f(0.075, 0.043, 0.027), smoothstep(1.05, 1.6, c.z / max(c.y, 1e-3)));
  }
  let y = dot(out, vec3f(0.2126, 0.7152, 0.0722));
  let fair = smoothstep(0.06, 0.40, y);
  out = mix(out, vec3f(y), 0.14 + 0.28 * fair);
  if (mine.part == 5) { return out * (1.2 - 0.25 * fair); }
  if (mine.part == 6) { return out * (0.5 + 0.12 * fair); }
  return out * 0.3 / (1 + 2.5 * y);
}`;

const SURFACE = COMMON + /* wgsl */ `
@group(1) @binding(4) var<storage, read> uvtri: array<u32>;
@group(1) @binding(5) var<storage, read> uvs: array<vec2f>;
@group(1) @binding(6) var image: texture_2d<f32>;
@group(1) @binding(7) var other: texture_2d<f32>;
@group(1) @binding(8) var smooth_: sampler;
@vertex fn corner(@builtin(vertex_index) i: u32) -> Seen {
  let c = tri[i] & 0x7fffffffu;
  let a = moving[c * 2]; let b = moving[c * 2 + 1];
  var uv = vec2f(0);
  if (arrayLength(&uvs) > 1) { uv = uvs[uvtri[i]]; }
  return Seen(project(a.xyz), b.xyz, resting[c], uv, vec2f(a.w, b.w), a.xyz, tri[i] >> 31, vec2f(0));
}
@fragment fn color(s: Seen) -> Put {
  let away = normalize(scene.eye.xyz - s.p);
  var n = normalize(s.n);
  var uv = vec2f(s.uv.x, 1 - s.uv.y);
  if (mine.part == ${EYES}) { uv = vec2f(0.705 + s.extra.x * 0.245, 1 - (0.703 + s.extra.y * 0.245)); }
  let one = textureSample(image, smooth_, uv);
  let two = textureSample(other, smooth_, uv);
  var c = one.rgb;
  if (mine.part == ${SKIN}) {
    c = mix(one.rgb, two.rgb, scene.usual.w);
    c *= mix(vec3f(1), vec3f(1.02, 0.84, 0.85), s.extra.y);
    c = mix(c, tint(scene.hair.rgb) * 0.8, 0.85 * s.rest.w);
    let h = normalize(away + vec3f(-0.690, 0.575, 0.441));
    return put(light(c, n) + 0.05 * pow(max(dot(n, h), 0), 24), n, s.rest.xyz);
  }
  if (mine.part == ${EYES}) {
    let h = normalize(away + normalize(vec3f(-0.62, 0.38, 0.86)));
    return put(light(c, n) * 0.8 + 0.8 * pow(max(dot(n, h), 0), 160), n, s.rest.xyz);
  }
  if (mine.part == ${CLOTHES}) {
    if (dot(n, away) < 0) { n = -n; }
    if (s.low == 0 && scene.dye.x >= 0) {
      let b = dot(screen(c), vec3f(0.299, 0.587, 0.114)) / scene.usual.x;
      c = scene.dye.rgb * b * b;
    }
    return put(light(c, n), n, s.rest.xyz);
  }
  if (mine.part == ${HAIR}) {
    if (dot(n, away) < 0) { n = -n; }
    if (one.a < 0.45) { discard; }
    let b = dot(screen(c), vec3f(0.299, 0.587, 0.114)) / max(mine.a, 0.05);
    c = tint(scene.hair.rgb) * (0.25 + 0.6 * min(b * b, 2.5));
    return put(light(c, n), n, s.rest.xyz);
  }
  if (mine.part == ${GLASSES}) {
    if (s.uv.x > 0.5) { discard; }
    return put(light(vec3f(mine.a), n), n, s.rest.xyz);
  }
  if (one.a < 0.5) { discard; }
  return put(light(c, n) * 0.7, n, s.rest.xyz);
}`;

const STRANDS = COMMON + /* wgsl */ `
@group(1) @binding(4) var<storage, read> knots: array<vec4u>;
@group(1) @binding(5) var<storage, read> order: array<u32>;
struct Knot { p: vec3f, n: vec3f, rest: vec3f, open: f32, wide: f32, tone: f32 };
fn signed(v: u32) -> f32 { return f32(i32(v << 16) >> 16); }
fn knot(i: u32) -> Knot {
  let k = knots[i];
  let t = (k.x & 0xffffffu) * 3;
  let u = f32(k.y & 0xffffu) / 65535; let v = f32(k.y >> 16) / 65535;
  let step = vec3f(signed(k.z & 0xffffu), signed(k.z >> 16), signed(k.w & 0xffffu)) * (0.12 / 32767);
  let c = vec3u(tri[t], tri[t + 1], tri[t + 2]) & vec3u(0x7fffffffu);
  let by = vec3f(1 - u - v, u, v);
  let p = moving[c.x * 2].xyz * by.x + moving[c.y * 2].xyz * by.y + moving[c.z * 2].xyz * by.z;
  let n = moving[c.x * 2 + 1].xyz * by.x + moving[c.y * 2 + 1].xyz * by.y + moving[c.z * 2 + 1].xyz * by.z;
  let r = resting[c.x].xyz * by.x + resting[c.y].xyz * by.y + resting[c.z].xyz * by.z;
  let away = scene.hx.xyz * step.x + scene.hy.xyz * step.y + scene.hz.xyz * step.z;
  return Knot(p + away, n, r + step * 5, f32((k.w >> 16) & 0xffu) / 255, f32(k.w >> 24) / 255, f32(k.x >> 24) / 255);
}
@vertex fn corner(@builtin(vertex_index) i: u32, @builtin(instance_index) which: u32) -> Seen {
  let at = order[which];
  let a = knot(at); let b = knot(at + 1);
  let far = i == 1 || i == 2 || i == 4;
  let side = select(-1.0, 1.0, i == 2 || i == 4 || i == 5);
  var k = a; if (far) { k = b; }
  let away = normalize(scene.eye.xyz - k.p);
  let across = normalize(cross(b.p - a.p, away) + vec3f(1e-9, 0, 0));
  let depth = dot(k.p - scene.eye.xyz, scene.forward.xyz);
  let half_ = max(mine.radius * k.wide, scene.usual.z * depth * 0.6);
  let n = normalize(k.n + across * side * 0.5);
  return Seen(project(k.p + across * side * half_ + away * 0.0004), n, vec4f(k.rest, 1), vec2f(0), vec2f(0), k.p, 0, vec2f(k.tone, k.open));
}
@fragment fn color(s: Seen) -> Put {
  let t = s.tone.x - 0.5;
  let much = 1 + 1.3 * t + 0.8 * t * t;
  let c = tint(scene.hair.rgb) * vec3f(much * (1 + 0.25 * t), much, much * (1 - 0.3 * t));
  let n = normalize(s.n);
  return put(light(c, n) * (0.35 + 0.65 * s.tone.y), n, s.rest.xyz);
}`;

// Four rays a pixel become one, in the order the painter was taught: colour, which way it faces, resting
// place and two waves of it, and how much of the pixel each kind of thing has.
const GATHER = /* wgsl */ `
@group(0) @binding(0) var color: texture_2d<f32>;
@group(0) @binding(1) var face: texture_2d<f32>;
@group(0) @binding(2) var rest: texture_2d<f32>;
@group(0) @binding(3) var<storage, read_write> out: array<f32>;
@compute @workgroup_size(8, 8) fn gather(@builtin(global_invocation_id) id: vec3u) {
  let size = textureDimensions(color).x / 2;
  if (id.x >= size || id.y >= size) { return; }
  var c = vec3f(0); var n = vec3f(0); var r = vec3f(0); var on = 0.0;
  var kind: array<f32, 7>;
  for (var i = 0u; i < 4; i++) {
    let at = vec2i(id.xy * 2 + vec2u(i & 1, i >> 1));
    let f = textureLoad(face, at, 0);
    c += textureLoad(color, at, 0).rgb / 4;
    let part = u32(f.w + 0.5);
    if (part > 0) {
      n += f.xyz / 4; r += textureLoad(rest, at, 0).xyz; on += 1;
      var group = array<u32, 9>(0, 1, 2, 3, 3, 4, 5, 5, 6);
      kind[group[min(part - 1, 8)]] += 0.25;
    }
  }
  r /= max(on, 1); on /= 4;
  let wave = 12.57;
  let v = array<f32, 15>(c.x * 2 - 1, c.y * 2 - 1, c.z * 2 - 1, n.x, n.y, n.z, r.x * 0.5, r.y * 0.5, r.z * 0.5,
    sin(r.x * wave) * on, sin(r.y * wave) * on, sin(r.z * wave) * on,
    cos(r.x * wave) * on, cos(r.y * wave) * on, cos(r.z * wave) * on);
  let at = id.y * size + id.x; let all = size * size;
  for (var k = 0u; k < 15; k++) { out[k * all + at] = clamp(v[k], -1, 1); }
  for (var k = 0u; k < 7; k++) { out[(15 + k) * all + at] = kind[k]; }
}`;

export class Drawer {
  constructor(device, size, pictures) {
    Object.assign(this, { device, size, pictures, version: -1, parts: [], hairs: [], images: new Map() });
    const module = (code) => device.createShaderModule({ code });
    const pipeline = (code, cull) => {
      const m = module(code);
      return device.createRenderPipeline({
        layout: "auto",
        vertex: { module: m, entryPoint: "corner" },
        fragment: { module: m, entryPoint: "color", targets: [{ format: "rgba8unorm" }, { format: "rgba16float" }, { format: "rgba16float" }] },
        primitive: { topology: "triangle-list", cullMode: cull },
        depthStencil: { format: "depth32float", depthWriteEnabled: true, depthCompare: "less" },
      });
    };
    this.surface = pipeline(SURFACE, "none");
    this.strands = pipeline(STRANDS, "none");
    this.gather = device.createComputePipeline({ layout: "auto", compute: { module: module(GATHER), entryPoint: "gather" } });
    this.sampler = device.createSampler({ magFilter: "linear", minFilter: "linear", mipmapFilter: "linear", addressModeU: "repeat", addressModeV: "repeat", maxAnisotropy: 4 });
    this.scene = device.createBuffer({ size: 160, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.scenes = [this.surface, this.strands].map((p) => device.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: this.scene } }] }));
    const texture = (format) => device.createTexture({ size: [size * 2, size * 2], format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC });
    this.targets = ["rgba8unorm", "rgba16float", "rgba16float"].map(texture);
    this.depth = texture("depth32float");
    this.about = device.createBuffer({ size: CHANNELS * size * size * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
    this.gathered = device.createBindGroup({
      layout: this.gather.getBindGroupLayout(0),
      entries: [...this.targets.map((t, binding) => ({ binding, resource: t.createView() })), { binding: 3, resource: { buffer: this.about } }],
    });
  }

  // A picture with all its smaller copies. `pictures(name)` gives a Blob.
  image(name) {
    if (!this.images.has(name))
      this.images.set(name, (async () => {
        const first = await createImageBitmap(await this.pictures(name), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
        const size = first.width, levels = Math.log2(size) + 1;
        const texture = this.device.createTexture({ size: [size, size], format: "rgba8unorm-srgb", mipLevelCount: levels, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
        for (let l = 0; l < levels; l++) {
          const n = size >> l;
          const source = l ? await createImageBitmap(first, { resizeWidth: n, resizeHeight: n, resizeQuality: "high", premultiplyAlpha: "none", colorSpaceConversion: "none" }) : first;
          this.device.queue.copyExternalImageToTexture({ source }, { texture, mipLevel: l, premultipliedAlpha: false }, [n, n]);
        }
        return texture;
      })());
    return this.images.get(name);
  }
  looks(w) {
    const skins = w[10] < 42 ? ["skin-5", "skin-11"] : ["skin-11", "skin-17"];
    return [skins, [`eyes-${w[8]}`], ["teeth"], [`outfit-${w[4]}`], null, [`hair-${w[0]}`], null, null, ["teeth"]];
  }
  async ready(w) {
    const names = this.looks(w);
    const all = await Promise.all(names.map((n) => n && Promise.all(n.map((x) => this.image(x)))));
    this.worn = { names, all };
  }

  buffer(bytes, usage = GPUBufferUsage.STORAGE) {
    const buffer = this.device.createBuffer({ size: Math.max(16, (bytes.byteLength + 3) & ~3), usage: usage | GPUBufferUsage.COPY_DST });
    if (bytes.byteLength) this.device.queue.writeBuffer(buffer, 0, bytes);
    return buffer;
  }
  group(pipeline, resources) {
    return this.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(1),
      entries: resources.map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r })),
    });
  }
  dress(body, out, w) {
    for (const p of [...this.parts, ...this.hairs]) p?.own.forEach((b) => b.destroy());
    const { all } = this.worn;
    const mine = (part, radius, a) => {
      const bytes = new ArrayBuffer(16);
      new Uint32Array(bytes)[0] = part;
      new Float32Array(bytes).set([radius, a], 1);
      return this.buffer(new Uint8Array(bytes), GPUBufferUsage.UNIFORM);
    };
    this.parts = out.part.map((p, k) => {
      if (!p.triangles) return null;
      const own = [
        mine(k, 0, k === GLASSES ? [0.095, 0.014][w[9] - 1] ?? 0.05 : 0.42),
        this.device.createBuffer({ size: p.corners * 32, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST }),
        this.buffer(body.bytes(p.resting, p.corners * 16)),
        this.buffer(body.bytes(p.tri, p.triangles * 12)),
        this.buffer(body.bytes(p.uvtri, p.triangles * 12)),
        this.buffer(body.bytes(p.uv, p.places * 8)),
      ];
      const [one, two = one] = all[k] ?? [];
      const drawn = one && this.group(this.surface, [...own, one.createView(), two.createView(), this.sampler]);
      return { own, drawn, moving: own[1] };
    });
    this.hairs = out.hair.map((h) => {
      const on = this.parts[h.on];
      if (!h.few || !on) return null;
      const own = [mine(h.on, h.radius, 0), this.buffer(body.bytes(h.knot, h.knots * 16)), this.buffer(body.bytes(h.order, h.few * 4))];
      return { own, count: h.few, drawn: this.group(this.strands, [own[0], on.own[1], on.own[2], on.own[3], own[1], own[2]]) };
    });
    this.version = out.version;
  }

  // What is seen at some places x, y (0 to 1): the spot at rest, or null for the wall, hair and clothes.
  async spots(places) {
    const n = this.size * 2, back = this.device.createBuffer({ size: places.length * 512, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
    const encoder = this.device.createCommandEncoder();
    places.forEach((place, j) => {
      const origin = place.map((v) => Math.min(n - 1, Math.max(0, Math.floor(v * n))));
      [1, 2].forEach((t, i) => encoder.copyTextureToBuffer({ texture: this.targets[t], origin }, { buffer: back, offset: j * 512 + i * 256 }, [1, 1]));
    });
    this.device.queue.submit([encoder.finish()]);
    await back.mapAsync(GPUMapMode.READ);
    const h = new Uint16Array(back.getMappedRange().slice(0));
    back.destroy();
    const f = (v) => (v & 32768 ? -1 : 1) * ((v >> 10) & 31 ? 2 ** (((v >> 10) & 31) - 15) * (1 + (v & 1023) / 1024) : 2 ** -14 * ((v & 1023) / 1024));
    return places.map((_, j) => ([SKIN, EYES, TEETH, GLASSES].includes(Math.round(f(h[j * 256 + 3])) - 1) ? [0, 1, 2].map((k) => f(h[j * 256 + 128 + k])) : null));
  }

  // `out` is what Body.step() answered for the wishes `w`, whose pictures have to be ready.
  draw(body, out, w, encoder) {
    if (out.version !== this.version) this.dress(body, out, w);
    out.part.forEach((p, k) => this.parts[k] && this.device.queue.writeBuffer(this.parts[k].moving, 0, body.memory.buffer, p.moving, p.corners * 32));
    const [yaw, pitch] = [w[20], w[21]];
    const back = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const forward = back.map((x) => -x);
    const up = [right[1] * forward[2] - right[2] * forward[1], right[2] * forward[0] - right[0] * forward[2], right[0] * forward[1] - right[1] * forward[0]];
    const h = out.head, age = w[10] < 42 ? (w[10] - 32) / 20 : (w[10] - 52) / 22;
    this.device.queue.writeBuffer(this.scene, 0, new Float32Array([
      ...out.eye, 0, ...right, 0, ...up, 0, ...forward, 0, w[1], w[2], w[3], 0, w[5], w[6], w[7], 0,
      h[0], h[1], h[2], 0, h[3], h[4], h[5], 0, h[6], h[7], h[8], 0, out.usual[0], out.usual[1], TAN / (this.size * 2), Math.min(1, Math.max(0, age)),
    ]));
    const pass = encoder.beginRenderPass({
      colorAttachments: this.targets.map((t, i) => ({ view: t.createView(), loadOp: "clear", storeOp: "store", clearValue: i ? [0, 0, 0, 0] : [0.9, 0.89, 0.87, 0] })),
      depthStencilAttachment: { view: this.depth.createView(), depthLoadOp: "clear", depthStoreOp: "discard", depthClearValue: 1 },
    });
    pass.setPipeline(this.surface);
    pass.setBindGroup(0, this.scenes[0]);
    this.parts.forEach((p, k) => {
      if (!p?.drawn) return;
      pass.setBindGroup(1, p.drawn);
      pass.draw(out.part[k].triangles * 3);
    });
    pass.setPipeline(this.strands);
    pass.setBindGroup(0, this.scenes[1]);
    for (const h of this.hairs) {
      if (!h) continue;
      pass.setBindGroup(1, h.drawn);
      pass.draw(6, h.count);
    }
    pass.end();
    const gather = encoder.beginComputePass();
    gather.setPipeline(this.gather);
    gather.setBindGroup(0, this.gathered);
    gather.dispatchWorkgroups(Math.ceil(this.size / 8), Math.ceil(this.size / 8));
    gather.end();
  }
}
