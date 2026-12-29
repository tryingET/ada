// MIT License
// Ada's body: the C++ program from body.cpp and the file it reads.
import { Wasi } from "./wasi.js?v=84c05f6cab";

export const WISHES = 49;
export const PULLS = 10; // what a hand can change: her smile, then the last nine wishes
export const PARTS = 9;
const PART = 8, HAIR = 6; // numbers in OutPart and OutHair

export class Body {
  static async open(module, pack) {
    const b = new Body(), wasi = new Wasi();
    const { exports } = await WebAssembly.instantiate(module, wasi.imports(module));
    b.wasm = wasi.memory = null;
    b.memory = wasi.memory = exports.memory;
    exports._initialize?.();
    b.wasm = exports;
    const at = Number(exports.ada_pack(pack.byteLength));
    new Uint8Array(b.memory.buffer, at, pack.byteLength).set(new Uint8Array(pack));
    return b;
  }
  // Everything that is wished for at this moment, as in who.hpp. Answers with where it all is.
  step(wishes, now, atOnce = false) {
    new Float32Array(this.memory.buffer, Number(this.wasm.ada_wish()), WISHES).set(wishes);
    const at = Number(this.wasm.ada_step(now, atOnce ? 1 : 0));
    const trouble = this.text(Number(this.wasm.ada_trouble()));
    if (trouble) throw new Error(trouble);
    const n = new Uint32Array(this.memory.buffer, at, 1 + PARTS * PART + 3 * HAIR);
    const f = new Float32Array(this.memory.buffer, at + n.byteLength, 12 + 2 + 3);
    const part = Array.from({ length: PARTS }, (_, p) => {
      const [corners, triangles, places, moving, resting, tri, uvtri, uv] = n.subarray(1 + p * PART);
      return { corners, triangles, places, moving, resting, tri, uvtri, uv };
    });
    const hair = Array.from({ length: 3 }, (_, h) => {
      const from = 1 + PARTS * PART + h * HAIR;
      const [knots, few, knot, order, on] = n.subarray(from);
      return { knots, few, knot, order, on, radius: new Float32Array(this.memory.buffer, at + (from + 5) * 4, 1)[0] };
    });
    return { version: n[0], part, hair, head: f.slice(0, 12), usual: f.slice(12, 14), eye: f.slice(14, 17) };
  }
  // How the spot of her skin that rests at x, y, z moves with each thing a hand can change, for one unit of it.
  // Works them out one by one when it is called without a spot; false while there are more.
  pulls(spot) {
    if (!spot) return !!this.wasm.ada_learn();
    const at = Number(this.wasm.ada_pulls(...spot));
    return new Float32Array(this.memory.buffer, at, PULLS * 4).slice();
  }
  bytes(at, n) {
    return new Uint8Array(this.memory.buffer, at, n);
  }
  text(at) {
    const all = new Uint8Array(this.memory.buffer, at, 400);
    return new TextDecoder().decode(all.slice(0, all.indexOf(0)));
  }
}
