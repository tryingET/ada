// MIT License
// What Ada says when a hand has changed her. Written by hand: the small model never learned to feel its nose, and
// makes things up. `more`: it got bigger, or older, or whatever the slider goes to on its right.
import { FIRST } from "./looks.js?v=11fbe06dcb";

const BOTH = {
  nose: {
    more: [["Hey, that is my nose! It arrives a little before me now.", "He, das ist meine Nase! Die kommt jetzt kurz vor mir an."], ["Bigger. I could smell the coffee, if I could smell.", "Größer. Damit könnte ich Kaffee riechen, wenn ich riechen könnte."], ["My nose just grew, and I did not even tell a lie.", "Meine Nase ist gewachsen, und ich habe nicht einmal gelogen."]],
    less: [["Oh, a tiny nose. Cute, but where do my glasses go?", "Oh, ein Näschen. Süß, aber wo soll da eine Brille halten?"], ["You made my nose smaller. I hope you kept the rest.", "Du hast meine Nase kleiner gemacht. Den Rest hast du hoffentlich aufgehoben."]],
  },
  ears: {
    more: [["Bigger ears! Now I hear you even better.", "Größere Ohren! Jetzt höre ich dich noch besser."], ["Careful, with a little wind I will take off.", "Vorsicht, mit etwas Wind hebe ich ab."]],
    less: [["Smaller ears. Pardon? Just kidding.", "Kleinere Ohren. Wie bitte? War nur Spaß."], ["Neat little ears. They still work, promise.", "Kleine, feine Ohren. Sie gehen noch, versprochen."]],
  },
  lips: {
    more: [["Fuller lips. I feel like pouting.", "Vollere Lippen. Da will ich gleich schmollen."], ["That is a lot of lip for a small program.", "Ganz schön viel Lippe für ein kleines Programm."]],
    less: [["Thin lips. Now I look like I know a secret.", "Schmale Lippen. Jetzt sehe ich aus, als hätte ich ein Geheimnis."], ["You took some of my lips. I can still talk, luckily.", "Du hast mir Lippe weggenommen. Reden kann ich zum Glück noch."]],
  },
  mouth: {
    more: [["A wider mouth. More room for jokes.", "Ein breiterer Mund. Mehr Platz für Witze."], ["With this mouth I should learn to sing.", "Mit dem Mund sollte ich singen lernen."]],
    less: [["A small mouth. I will use shorter words.", "Ein kleiner Mund. Dann nehme ich kürzere Wörter."], ["Now I look very polite.", "Jetzt sehe ich sehr höflich aus."]],
  },
  bigeyes: {
    more: [["Big eyes! And I still cannot see you.", "Große Augen! Und sehen kann ich dich immer noch nicht."], ["I look like I drank ten cups of coffee.", "Ich sehe aus wie nach zehn Tassen Kaffee."]],
    less: [["Small eyes. I am not tired, that was you.", "Kleine Augen. Ich bin nicht müde, das warst du."], ["Now I look suspicious of everybody.", "Jetzt schaue ich, als würde ich keinem trauen."]],
  },
  jaw: {
    more: [["A strong jaw. I feel like a superhero.", "Ein kräftiger Kiefer. Ich fühle mich wie eine Superheldin."], ["I could crack nuts with this jaw.", "Mit dem Kiefer könnte ich Nüsse knacken."]],
    less: [["A softer jaw. That is gentle of you.", "Ein weicherer Kiefer. Sanft von dir."], ["My face got slimmer without any sport.", "Mein Gesicht ist schmaler, ganz ohne Sport."]],
  },
  chin: {
    more: [["More chin. Good for thinking, look.", "Mehr Kinn. Gut zum Nachdenken, schau."], ["My chin just moved out ahead of me.", "Mein Kinn geht jetzt voraus."]],
    less: [["Less chin. Where do I put my hand when I think?", "Weniger Kinn. Wohin mit der Hand, wenn ich denke?"], ["You took my chin. Up with what is left!", "Du hast mir das Kinn genommen. Kopf hoch, trotzdem!"]],
  },
  cheekbones: {
    more: [["High cheekbones. Somebody call a photographer.", "Hohe Wangenknochen. Ruft bitte jemand einen Fotografen?"], ["Cheekbones like a film star. I will take them.", "Wangenknochen wie ein Filmstar. Die nehme ich."]],
    less: [["Softer cheeks. I look friendlier, don't I?", "Weichere Wangen. Ich sehe freundlicher aus, oder?"], ["Flat cheekbones. The film star has gone home.", "Flache Wangenknochen. Der Filmstar ist nach Hause gegangen."]],
  },
  brows: {
    more: [["My eyebrows went up, and I am not even surprised.", "Meine Augenbrauen sind oben, dabei staune ich gar nicht."], ["High eyebrows. Everything is news to me now.", "Hohe Augenbrauen. Jetzt ist alles neu für mich."]],
    less: [["Low eyebrows. I am not angry, I promise.", "Tiefe Augenbrauen. Ich bin nicht böse, versprochen."], ["Now I look very serious. It will not last.", "Jetzt schaue ich sehr ernst. Das hält nicht lange."]],
  },
  smile: {
    more: [["You pulled that smile out of me. It suits me, no?", "Das Lächeln hast du mir ins Gesicht gezogen. Steht mir, oder?"], ["All right, I am smiling, I am smiling!", "Ist ja gut, ich lächle, ich lächle!"]],
    less: [["No smile? Fine, this is my face for the tax office.", "Kein Lächeln? Gut, das ist mein Gesicht fürs Finanzamt."], ["You took my smile. I have another one inside.", "Du hast mir das Lächeln genommen. Innen habe ich noch eins."]],
  },
  age: {
    more: [["NOW already? That went quickly.", "Schon NOW? Das ging schnell."], ["So this is NOW. I feel wiser already.", "So ist das also mit NOW. Ich fühle mich gleich klüger."], ["NOW years old. My knees say hello.", "NOW Jahre alt. Meine Knie lassen grüßen."]],
    less: [["Back to NOW! Do that again on my birthday.", "Zurück auf NOW! Mach das an meinem Geburtstag noch mal."], ["NOW! You just took years off me.", "NOW! Du hast mir gerade Jahre geschenkt."]],
  },
  turned: {
    more: [["You turned my head. What is over there?", "Du hast mir den Kopf verdreht. Was ist denn da drüben?"], ["All right, I am looking over there.", "Gut, ich schaue mal da hin."]],
    less: [["You turned my head. What is over there?", "Du hast mir den Kopf verdreht. Was ist denn da drüben?"], ["Is this my good side?", "Ist das meine Schokoladenseite?"]],
  },
  haircolour: { any: [["NOW hair! I would have liked to be asked, but yes.", "NOW Haare! Du hättest fragen können, aber ja."], ["NOW it is. That took hairdressers three hours, once.", "Also NOW. Beim Friseur dauert das drei Stunden."], ["So I am NOW now. Do I look different, or do you?", "Ich bin jetzt also NOW. Und, wie findest du mich?"]] },
  hair: { any: [["NOW! My head feels different.", "NOW! Mein Kopf fühlt sich ganz anders an."], ["New hair. And nobody has to sweep the floor.", "Neue Frisur. Und keiner muss den Boden fegen."]] },
  clothes: { any: [["NOW. You have dressed me, thank you.", "NOW. Du hast mich angezogen, danke."], ["I changed faster than anybody in a theatre.", "So schnell zieht sich im Theater keiner um."]] },
  clothescolour: { any: [["In NOW, then. Does it go with my hair?", "In NOW also. Passt das zu meinen Haaren?"], ["NOW! Good that nothing has to dry.", "NOW! Gut, dass nichts trocknen muss."]] },
  eyes: { any: [["NOW eyes. Look at them, I cannot.", "Augen in NOW. Schau du sie an, ich kann es nicht."], ["New eyes, and I still see nothing.", "Neue Augen, und ich sehe immer noch nichts."]] },
  glasses: { any: [["Glasses. I feel cleverer at once.", "Eine Brille. Ich fühle mich gleich klüger."], ["Now I look as if I had read the manual.", "Jetzt sehe ich aus, als hätte ich die Anleitung gelesen."]], none: [["No glasses. Everything is as blurred as before.", "Ohne Brille. Alles so unscharf wie vorher."]] },
  undo: { any: [["Oh, it is gone again. Were you not happy with it?", "Oh, schon wieder weg. Hat es dir nicht gefallen?"], ["Back again. I wish everybody had that button.", "Wieder zurück. So einen Knopf hätte jeder gern."], ["Undone. I remember nothing.", "Rückgängig gemacht. Ich erinnere mich an nichts."]] },
  redo: { any: [["There it is again. Make up your mind!", "Da ist es wieder. Entscheide dich mal!"], ["Once more, then.", "Also doch, noch einmal."]] },
  reset: { any: [["That is me again. Hello!", "Das bin wieder ich. Hallo!"], ["All new, as on the first day.", "Alles neu, wie am ersten Tag."]] },
  many: { any: [["Wait, that was a lot at once. Who am I now?", "Moment, das war viel auf einmal. Wer bin ich jetzt?"], ["You are working hard on me. Am I finished?", "Du arbeitest ja fleißig an mir. Bin ich fertig?"]] },
};
const GERMAN = {
  black: "schwarz", brown: "braun", auburn: "kastanienbraun", blonde: "blond", platinum: "platinblond", grey: "grau", white: "weiß", red: "rot", copper: "kupferrot", orange: "orange", yellow: "gelb",
  green: "grün", mint: "mintgrün", turquoise: "türkis", blue: "blau", navy: "dunkelblau", purple: "lila", pink: "rosa", hazel: "haselbraun",
  short: "kurz", bob: "ein Bob", long: "lang", ponytail: "ein Pferdeschwanz", braid: "ein Zopf", tee: "ein T-Shirt", denim: "ein Jeanshemd", suit: "ein Anzug", blouse: "eine Bluse", pullover: "ein Pullover", dress: "ein Kleid",
};
const ENGLISH = { short: "short hair", bob: "a bob", long: "long hair", ponytail: "a ponytail", braid: "a braid", tee: "a T-shirt", denim: "a denim shirt", suit: "a suit", blouse: "a blouse", pullover: "a pullover", dress: "a dress" };
const MOOD = { more: "amused", less: "amused", any: "happy", none: "calm" };
const NEAR = { nose: 0.08, ears: 0.08, lips: 0.08, mouth: 0.08, bigeyes: 0.08, jaw: 0.08, chin: 0.08, cheekbones: 0.08, brows: 0.08, smile: 0.08, turned: 0.15, age: 1 };

// What is different between two looks, the largest change of her face first.
export function differences(a, b) {
  const out = [];
  for (const k of Object.keys(BOTH)) {
    if (k === "undo" || k === "redo" || k === "reset" || k === "many") continue;
    const [x, y] = [a, b].map((n) => n[k] ?? FIRST[k] ?? (NEAR[k] ? 0 : undefined));
    if (NEAR[k]) Math.abs(y - x) >= NEAR[k] && out.push({ k, by: y - x, size: Math.abs(y - x) / (k === "age" ? 40 : 1) });
    else if (x !== y && !(k === "haircolour" && (a.was || b.was))) out.push({ k, by: 0, size: 2 });
  }
  return out.sort((p, q) => q.size - p.size);
}

const used = [];
// Her words for it, or null if there is nothing to say. `how`: "", or undo, redo, reset.
export function remark(before, now, how, german, dice = Math.random) {
  const all = differences(before, now);
  if (!all.length) return null;
  const { k, by } = how ? { k: how, by: 0 } : all.length > 2 ? { k: "many", by: 0 } : all[0];
  const kind = BOTH[k].any ? (now[k] === "none" && BOTH[k].none ? "none" : "any") : by > 0 ? "more" : "less";
  const lines = BOTH[k][kind], fresh = lines.filter((l) => !used.includes(l)), some = fresh.length ? fresh : lines;
  const line = some[Math.floor(dice() * some.length)];
  used.push(line);
  if (used.length > 24) used.shift();
  const value = k === "age" ? String(Math.round(now.age)) : german ? GERMAN[now[k]] : (ENGLISH[now[k]] ?? now[k]);
  let words = line[+german].replaceAll("NOW", value ?? "");
  if (german && k === "haircolour") words = words.replace(`${value} Haare!`, `Haare in ${value[0].toUpperCase()}${value.slice(1)}!`);
  if (german && (k === "eyes" || k === "clothescolour")) words = words.replace(`in ${value}`, `in ${value[0].toUpperCase()}${value.slice(1)}`).replace(`In ${value}`, `In ${value[0].toUpperCase()}${value.slice(1)}`);
  return { words: words[0].toUpperCase() + words.slice(1), mood: MOOD[kind], about: k };
}

// What was done, as the visitor would say it, so that the model can go on from there.
const DONE = { undo: ["I undid that.", "Ich habe das rückgängig gemacht."], redo: ["I did it again.", "Ich habe es noch einmal gemacht."], reset: ["I put you back as you were.", "Ich habe dich zurückgesetzt."] };
export const deed = (about, german) => (DONE[about] ?? ["I changed how you look.", "Ich habe dein Aussehen geändert."])[+german];

// Wishes for her face that somebody says. The model does not know these words, so they are understood here.
const PLACES = [
  ["nose", /\bnose\b|\bnase\b/i], ["ears", /\bears?\b|\bohren\b/i], ["lips", /\blips\b|\blippen\b/i], ["mouth", /\bmouth\b|\bmund\b/i], ["bigeyes", /\beyes\b|\baugen\b/i],
  ["jaw", /\bjaw\b|\bkiefer\b/i], ["chin", /\bchin\b|\bkinn\b/i], ["cheekbones", /\bcheek ?bones?\b|\bwangenknochen\b/i], ["brows", /\b(?:eye ?)?brows?\b|\b(?:augen)?brauen\b/i],
];
const UP = /\b(?:bigger|larger|longer|wider|fuller|higher|stronger|big|huge|giant|large|wide|full)\b|(?:größere?|große?|riesige?|längere?|breitere?|vollere?|höhere?|stärkere?|breit|voll|länger|dickere?)(?![a-zäöüß])/i;
const DOWN = /\b(?:smaller|shorter|narrower|thinner|lower|tiny|small|little|narrow|thin|weaker|softer)\b|(?:kleinere?|kleine?|winzige?|kürzere?|schmalere?|schmaler|schmale?|dünnere?|dünne?|tiefere?|weichere?)(?![a-zäöüß])/i;
const NORMAL = /\b(?:normal|back)\b|\bzurück\b/i;
const WANTS = /\b(?:make|give|get|have|grow|want|need|can|could|let|mach|mache|gib|bekomm|krieg|hätte|will|möchte|kannst|könntest|lass|bitte|please)\b|(?:möchte|könntest)/i;
export function askedForFace(text, now) {
  if (/^\s*(?:what|why|how|who|do|does|did|are|is|was|warum|wie|wer|hast|bist|ist|sind)\b/i.test(text) || !(WANTS.test(text) || text.split(/\s+/).length < 5)) return null;
  const at = PLACES.filter(([, r]) => r.test(text)).map(([k]) => k);
  const by = NORMAL.test(text) ? 0 : UP.test(text) ? 1 : DOWN.test(text) ? -1 : null;
  if (!at.length || by === null) return null;
  const much = /\b(?:much|huge|giant|very|tiny)\b|viel|riesig|sehr|winzig/i.test(text) ? 1 : 0.6;
  return Object.fromEntries(at.map((k) => [k, by ? Math.max(-1, Math.min(1, (now[k] ?? 0) + by * much)) : 0]));
}
export const askedToUndo = (text) => /^\W*(?:(?:please|bitte|ada|no|nein|oh)[\s,]+)*(?:undo(?: (?:that|it|this))?|(?:take|put|change) (?:that|it) back|go back|mach(?:e)? (?:das|es) (?:wieder )?(?:rückgängig|weg)|rückgängig|nimm (?:das|es) zurück|zurück)(?:[\s,]+(?:please|bitte|ada|again|wieder))*\W*$/i.test(text);

// When she changes something, what was clearly named goes with it: "einen roten Anzug" is a colour and a suit, and the
// small model now and then forgets one of them.
const THINGS = {
  clothes: { suit: /\bsuit\b|\banzug\b/i, dress: /\bdress\b|\bkleid\b/i, pullover: /\b(?:pullover|sweater|jumper|pulli)\b/i, blouse: /\bblouse\b|\bbluse\b/i, tee: /\bt-?shirt\b/i, denim: /\bdenim\b|\bjeanshemd\b/i },
  hair: { ponytail: /\bponytail\b|\bpferdeschwanz\b/i, braid: /\bbraids?\b|\bzopf\b/i, bob: /\bbob\b/i },
};
export function complete(change, text) {
  const out = { ...change };
  for (const [k, all] of Object.entries(THINGS)) {
    const named = Object.keys(all).filter((v) => all[v].test(text));
    if (named.length === 1 && !out[k] && out[`${k}colour`]) out[k] = named[0];
  }
  return out;
}
