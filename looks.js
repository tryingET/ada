// MIT License
// What can be different about Ada: the words the small model writes, and the numbers of who.hpp.

const linear = (hex) => [16, 8, 0].map((s) => {
  const c = ((hex >> s) & 255) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const HAIR = { short: 2, bob: 4, long: 6, ponytail: 7, braid: 8 };
const CLOTHES = { tee: 0, denim: 2, suit: 4, blouse: 5, pullover: 8, dress: 10 };
const EYES = { brown: 0, hazel: 1, green: 2, grey: 3, blue: 4 };
const GLASSES = { none: 0, thin: 1, thick: 2 };
export const HAIR_COLOURS = {
  black: 0x16120f, brown: 0x4a2f20, auburn: 0x783c1e, blonde: 0xc4a064, platinum: 0xdccfb0, grey: 0x86827e,
  white: 0xcfcdc9, red: 0xb0301c, copper: 0x9a4a22, orange: 0xd06a20, yellow: 0xdcc048, green: 0x2f7a3a,
  mint: 0x86cfae, turquoise: 0x1f9a9c, blue: 0x2a50b0, navy: 0x202f4a, purple: 0x6e328c, pink: 0xdc6c9c,
};
export const CLOTH_COLOURS = {
  black: 0x1c1c1e, brown: 0x5e4030, auburn: 0x7a3a20, blonde: 0xcdb27c, platinum: 0xdad5c8, grey: 0x7e8084,
  white: 0xe4e2dc, red: 0xb02422, copper: 0xa05a30, orange: 0xd2701e, yellow: 0xdcb62c, green: 0x2e7440,
  mint: 0x9ad4b8, turquoise: 0x22929a, blue: 0x33589c, navy: 0x1e2c50, purple: 0x5c2f86, pink: 0xd87a9e,
};
const FACES = { neutral: [0, 0, 0], smile: [0.75, 0, 0], laugh: [1, 0.1, 0], surprised: [0.1, 1, 0], sad: [0, 0, 0.7] };
const GAZE = { front: [0, 0], left: [-0.55, 0], right: [0.55, 0], up: [0, -0.35], down: [0, 0.35] }; // for who looks at her
const TILTS = { none: 0, left: -0.5, right: 0.5 };
const LISTS = { hair: HAIR, haircolour: HAIR_COLOURS, clothes: CLOTHES, clothescolour: CLOTH_COLOURS, eyes: EYES, glasses: GLASSES, face: FACES, look: GAZE, tilt: TILTS };

export const MOODS = { calm: 0.12, happy: 0.55, amused: 0.85, curious: 0.25, sorry: 0, surprised: 0.2 };
export const FIRST = { hair: "long", haircolour: "brown", clothes: "denim", clothescolour: "blue", eyes: "green", glasses: "none", age: 30, smile: 0.12 };
const FACE = ["nose", "lips", "mouth", "bigeyes", "ears", "jaw", "chin", "cheekbones", "brows"]; // as in who.hpp

// A guess that is good enough for one sentence.
const GERMAN = new Set("ich du er sie es wir ihr ist bin bist sind war nicht und oder aber der die das den dem ein eine mir mich dir dich was wie wer wo warum kannst kann hallo ja nein mit für auf von zu heute mal bitte danke gut deine dein meine mein haare schon so jetzt da einen einem einer eines mach mache machst zieh sag sage erzähl kurze lange kurz lang rot rote roten blau blaue dreh lach schau guck werde wieder noch sehr wirklich wieso dann doch hast habe hab will wirst wird kein keine keinen vom zum zur beim alt älter jünger auch nur mehr wenn weil dass".split(" "));
const BOTH = new Set(["was", "war", "will", "die", "rot", "so", "wird"]); // English words too, or nearly
export function isGerman(text) {
  const words = text.toLowerCase().match(/[a-zäöüß]+/g) ?? [];
  const n = words.reduce((s, w) => s + (BOTH.has(w) ? 0.4 : +GERMAN.has(w)), 0) + 2 * (text.match(/[äöüß]/gi) ?? []).length;
  return n >= Math.max(1, 0.18 * words.length);
}

// How the model is told what she looks like. The same words as in training/teach.py.
export const told = (n, german) => `hair ${n.hair} ${n.haircolour}, clothes ${n.clothes} ${n.clothescolour}, eyes ${n.eyes}, glasses ${n.glasses}, age ${n.age}, speaks ${german ? "German" : "English"}`;

// Somebody who grows old turns grey, unless a colour was chosen.
export function wear(now, change) {
  const next = { ...now, ...change };
  if (change.haircolour) delete next.was;
  else if (next.age >= 62 && ["brown", "black", "auburn", "blonde"].includes(now.haircolour)) Object.assign(next, { was: now.haircolour, haircolour: next.age >= 78 ? "white" : "grey" });
  else if (next.age < 62 && now.was) Object.assign(next, { haircolour: now.was, was: undefined });
  return next;
}

// "[happy hair=bob] Sure!" -> mood, what is different, words. Null while the bracket is still open.
export function heardFrom(answer) {
  const m = /^\s*\[(\w+)([^\]]*)\]\s*/.exec(answer);
  if (!m) return answer.length > 90 || (answer.trim() && !answer.trimStart().startsWith("[")) ? { mood: "calm", change: {}, words: answer.replace(/[[\]]/g, "") } : null;
  const change = {};
  for (const [, k, v] of m[2].matchAll(/(\w+)=(\w+)/g)) {
    if (k === "age" && /^\d+$/.test(v)) change.age = Math.min(85, Math.max(18, +v));
    else if (Object.hasOwn(LISTS, k) && Object.hasOwn(LISTS[k], v)) change[k] = v;
  }
  return { mood: Object.hasOwn(MOODS, m[1]) ? m[1] : "calm", change, words: answer.slice(m[0].length).replace(/[*_#`]/g, "") };
}

// The numbers of who.hpp, without what moves by itself.
export function wishes(n) {
  const w = new Float32Array(49);
  const own = n.clothes === "denim" && n.clothescolour === "blue";
  const [smile, surprise, sad] = n.face ? FACES[n.face] : [n.smile ?? FIRST.smile, 0, 0]; // for a moment, or for good
  const [turn, nod] = n.look ? GAZE[n.look] : [n.turned ?? 0, n.nodded ?? 0];
  w.set([HAIR[n.hair], ...linear(HAIR_COLOURS[n.haircolour]), CLOTHES[n.clothes], ...(own ? [-1, -1, -1] : linear(CLOTH_COLOURS[n.clothescolour]))]);
  w.set([EYES[n.eyes], GLASSES[n.glasses], n.age, n.face ? Math.max(0.12, smile) : smile, surprise, sad, turn, nod, TILTS[n.tilt ?? "none"], turn * 0.6, -nod * 0.6, 0, 0.04, 0.01, 0.232], 8);
  if (surprise > 0.5 || sad > 0.5) w[11] = 0;
  w.set(FACE.map((k) => n[k] ?? 0), 40);
  return w;
}
