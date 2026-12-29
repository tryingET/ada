// MIT License
// Changing Ada by hand: pulling at her, sliders, colours, and taking it back. main.js decides what she makes of it.
import { CLOTH_COLOURS, FIRST, HAIR_COLOURS } from "./looks.js?v=84c05f6cab";

export const FACE = ["nose", "lips", "mouth", "bigeyes", "ears", "jaw", "chin", "cheekbones", "brows"]; // as in who.hpp
const PULLED = ["smile", ...FACE];
const NAMES = { nose: "Nose", lips: "Lips", mouth: "Mouth", bigeyes: "Eyes", ears: "Ears", jaw: "Jaw", chin: "Chin", cheekbones: "Cheekbones", brows: "Eyebrows", smile: "Smile", age: "Age", turned: "Head turn" };
const SLIDERS = [["age", 18, 85, 1], ["smile", 0, 1, 0.01], ["turned", -1, 1, 0.01], ...FACE.map((k) => [k, -1, 1, 0.01])];
const SOME = ["black", "brown", "blonde", "white", "red", "orange", "green", "turquoise", "blue", "purple", "pink"];
const CHOICES = [
  ["hair", "Hair", { short: "Short", bob: "Bob", long: "Long", ponytail: "Ponytail", braid: "Braid" }, "haircolour", HAIR_COLOURS],
  ["clothes", "Clothes", { tee: "T-shirt", denim: "Denim shirt", suit: "Suit", blouse: "Blouse", pullover: "Pullover", dress: "Dress" }, "clothescolour", CLOTH_COLOURS],
  ["eyes", "Eyes", { brown: "Brown", hazel: "Hazel", green: "Green", grey: "Grey", blue: "Blue" }],
  ["glasses", "Glasses", { none: "None", thin: "Thin", thick: "Thick" }],
];
const PASSING = ["face", "look", "tilt"]; // what a face does for a moment is nothing to take back
const lasting = (n) => Object.fromEntries(Object.entries(n).filter(([k, v]) => !PASSING.includes(k) && v !== undefined));
const same = (a, b) => JSON.stringify(Object.entries(lasting(a)).sort()) === JSON.stringify(Object.entries(lasting(b)).sort());

// The versions of her, and where one is among them.
export class Versions {
  constructor(first) {
    this.all = [lasting(first)];
    this.at = 0;
  }
  keep(now) {
    if (same(now, this.all[this.at])) return false;
    this.all = [...this.all.slice(Math.max(0, this.at - 98), this.at + 1), lasting(now)];
    this.at = this.all.length - 1;
    return true;
  }
  go(by) {
    const to = this.at + by;
    return to < 0 || to >= this.all.length ? null : { ...this.all[(this.at = to)] };
  }
}

// Which of the things that move this spot goes with the hand: the one that is held nearest its middle, and rather one
// that can go the hand's way. `moves`: x, y in points, the way in space, whether it is towards us, for one unit of
// each, and how near its middle the spot is, 0 to 1; `hand`: how far it has come.
export function chosen(moves, hand) {
  const long = Math.hypot(...hand) || 1;
  let best = -1, good = 0;
  moves.forEach((m, k) => {
    if (m.far < 0.0006 || m.middle < 0.25) return;
    const flat = Math.hypot(m.x, m.y) || 1e-9, along = Math.abs(m.x * hand[0] + m.y * hand[1]) / flat / long;
    const score = m.middle * (0.65 + 0.35 * (m.out ? 0.7 : along));
    if (score > good) (good = score), (best = k);
  });
  return best;
}
const LEAST = 90; // points a hand has to go for one unit: what grows towards us hardly moves on the screen
export function pulled(m, hand) {
  // What comes towards us has no way on the screen: out from the face is more, pushed up is less.
  if (m.out) return (hand[1] < 0 && -hand[1] > Math.abs(hand[0]) ? hand[1] : Math.hypot(...hand)) / LEAST;
  const flat = Math.hypot(m.x, m.y) || 1e-9;
  return (m.x * hand[0] + m.y * hand[1]) / flat / Math.max(flat, LEAST);
}

export class Hands {
  // `get`, `set`: her looks now; `grab(x, y)`: what is there; `done(before, now, how)`: a change is finished.
  constructor({ canvas, panel, label, get, set, grab, done }) {
    Object.assign(this, { canvas, panel, label, get, set, done, versions: new Versions(get()) });
    this.build();
    let hold = null;
    canvas.addEventListener("pointerdown", async (e) => {
      if (e.button || hold) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      const box = canvas.getBoundingClientRect(), mine = (hold = { id: e.pointerId, from: [e.clientX, e.clientY], hand: [0, 0], before: get(), what: null, moves: null });
      canvas.classList.add("held");
      const got = await grab((e.clientX - box.x) / box.width, (e.clientY - box.y) / box.height);
      if (hold !== mine && !mine.over) return;
      mine.moves = got?.map((m) => ({ x: m[0] * box.width, y: m[1] * box.width, far: m[2], out: Math.hypot(m[0], m[1]) < 0.5 * m[3], middle: m[4] })) ?? [];
      if (!mine.over) this.follow(mine, box);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (e.pointerId !== hold?.id) return;
      hold.hand = [e.clientX - hold.from[0], e.clientY - hold.from[1]];
      this.follow(hold, canvas.getBoundingClientRect());
    });
    const leave = (e) => {
      if (e.pointerId !== hold?.id) return;
      const was = hold;
      hold = null, was.over = true;
      canvas.classList.remove("held");
      label.hidden = true;
      if (was.what) this.finish(was.before);
    };
    canvas.addEventListener("pointerup", leave);
    canvas.addEventListener("pointercancel", leave);
    addEventListener("keydown", (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || (e.target.matches?.("input:not([type=range])") && e.target.value)) return;
      const key = e.key.toLowerCase(), by = key === "z" ? (e.shiftKey ? 1 : -1) : key === "y" ? 1 : 0;
      if (by) e.preventDefault(), this.step(by);
    });
  }
  follow(h, box) {
    if (!h.moves || (!h.what && Math.hypot(...h.hand) < 6)) return;
    if (!h.what) {
      const k = chosen(h.moves, h.hand);
      h.what = k < 0 ? "turned" : PULLED[k];
      h.move = h.moves[k];
      h.start = this.value(h.what), h.nod = this.get().nodded ?? 0;
    }
    const change = {};
    if (h.what === "turned") {
      change.turned = clamp(h.start + (h.hand[0] / box.width) * 2.6, -1, 1);
      change.nodded = clamp(h.nod + (h.hand[1] / box.width) * 2, -0.6, 0.6);
    } else change[h.what] = clamp(h.start + pulled(h.move, h.hand), h.what === "smile" ? 0 : -1, 1);
    this.set(change);
    this.label.hidden = false;
    this.label.textContent = NAMES[h.what];
    this.label.style.translate = `${h.from[0] + h.hand[0] + 16}px ${h.from[1] + h.hand[1] - 34}px`;
    this.show();
  }
  value(k) {
    return this.get()[k] ?? FIRST[k] ?? 0;
  }
  // Something was changed, by a hand or by her: it can be taken back.
  finish(before, how = "") {
    if (this.versions.keep(this.get())) this.done?.(before, this.get(), how);
    this.show();
  }
  step(by) {
    const before = this.get(), next = this.versions.go(by);
    if (!next) return false;
    this.set(next, true);
    this.show();
    this.done?.(before, next, by < 0 ? "undo" : "redo");
    return true;
  }
  reset() {
    const before = this.get();
    this.set({ ...FIRST }, true);
    this.finish(before, "reset");
  }

  // ---- the panel
  build() {
    const make = (tag, more = {}, ...inside) => {
      const e = Object.assign(document.createElement(tag), more);
      e.append(...inside);
      return e;
    };
    const change = (c) => {
      const before = this.get();
      this.set(c);
      this.finish(before);
    };
    this.shows = [];
    for (const [k, name, of, colour, colours] of CHOICES) {
      const list = make("select", { id: `c-${k}`, onchange: () => change({ [k]: list.value }) }, ...Object.entries(of).map(([v, t]) => make("option", { value: v, textContent: t })));
      this.shows.push(() => (list.value = this.get()[k]));
      const row = make("div", { className: "choice" }, make("label", { htmlFor: list.id, textContent: name }), list);
      if (colour) {
        const some = make("div", { className: "colours", role: "group" });
        some.setAttribute("aria-label", `Colour of ${name.toLowerCase()}`);
        for (const c of SOME) {
          const b = make("button", { type: "button", title: c, onclick: () => change({ [colour]: c }) });
          b.setAttribute("aria-label", c);
          b.style.background = `#${colours[c].toString(16).padStart(6, "0")}`;
          some.append(b);
          this.shows.push(() => b.setAttribute("aria-pressed", this.get()[colour] === c));
        }
        row.append(some);
        row.classList.add("wide");
      }
      this.panel.append(row);
    }
    const sliders = make("div", { className: "sliders" });
    for (const [k, min, max, step] of SLIDERS) {
      const s = make("input", { type: "range", min, max, step, id: `s-${k}` });
      let before = null;
      s.oninput = () => (before ??= this.get(), this.set({ [k]: +s.value }));
      s.onchange = () => before && (this.finish(before), (before = null));
      this.shows.push(() => document.activeElement === s && before ? 0 : (s.value = this.value(k)));
      sliders.append(make("label", { htmlFor: s.id }, make("span", { textContent: NAMES[k] }), s));
    }
    this.back = make("button", { type: "button", textContent: "Undo", title: "Ctrl+Z", onclick: () => this.step(-1) });
    this.again = make("button", { type: "button", textContent: "Redo", title: "Ctrl+Shift+Z", onclick: () => this.step(1) });
    this.first = make("button", { type: "button", textContent: "Start again", onclick: () => this.reset() });
    this.panel.prepend(make("div", { className: "steps" }, this.back, this.again, this.first));
    this.panel.append(sliders);
    this.show();
  }
  show() {
    for (const f of this.shows) f();
    this.back.disabled = this.versions.at === 0;
    this.again.disabled = this.versions.at === this.versions.all.length - 1;
    this.first.disabled = same(this.get(), FIRST);
  }
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
