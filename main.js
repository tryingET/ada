// MIT License
// The page: who does what when. What one sees is figure.js, what she hears and thinks mind.js, what she says voice.js.
import { careful, INSTEAD, sayable } from "./care.js?v=84c05f6cab";
import { listen } from "./ears.js?v=84c05f6cab";
import { Hands } from "./hands.js?v=84c05f6cab";
import { FIRST, heardFrom, isGerman, MOODS, told, wear, wishes } from "./looks.js?v=84c05f6cab";
import { askedForFace, askedToUndo, complete, deed, remark } from "./touch.js?v=84c05f6cab";

const $ = (id) => document.getElementById(id);
const base = new URL(".", import.meta.url).href;
// Inside a post the page belongs to nobody and may start no worker from an address, so a few words in a blob load it.
const own = (name) => {
  const words = `const early = [];
onmessage = (e) => early.push(e);
import(${JSON.stringify(new URL(name, base).href)}).then(() => early.forEach((e) => onmessage(e)), (e) => postMessage({ kind: "trouble", why: String(e), over: true }));`;
  return new Worker(URL.createObjectURL(new Blob([words], { type: "text/javascript" })));
};
// In the strictest frames a worker gets no graphics card, but the page does.
function near(name) {
  const { port1, port2 } = new MessageChannel();
  import(new URL(name, base).href).then((m) => m.serve(port2), (e) => port2.postMessage({ kind: "trouble", why: String(e), over: true }));
  return port1;
}
const clock = () => performance.timeOrigin + performance.now();
const ask = new URLSearchParams(location.search);
const small = document.documentElement.classList.contains("embed"); // inside a post: hands, but no talking
const IDEAS = ["Tell me a joke", "Are you real?", "Make your nose bigger", "Zieh einen roten Anzug an"];
const KEPT = 8; // messages
const QUIET = "Listening. Say something, in English or German.";

let now = { ...FIRST }, past = [], ears = null, mind = null, voice = null, sound = null;
let turn = 0, playing = null, until = 0, waiting = 0, thinking = false, micOn = false, relax = 0;
self.ada = { get now() { return now; }, get past() { return past; }, times: [] }; // for the tests
ada.wear = (change) => ((now = wear(now, change)), look());
ada.snap = () => new Promise((r) => ((ada.snapped = r), figure.postMessage({ snap: true })));

const figure = self.origin === "null" ? near("figure.js?v=84c05f6cab") : own("figure.js?v=84c05f6cab");
ada.worker = figure;
figure.onerror = (e) => figure.onmessage({ data: { kind: "trouble", why: e.message || "her body did not load", over: true } });
const look = () => figure.postMessage({ wishes: wishes(now) });

function state(text, wrong = false) {
  $("state").textContent = text;
  $("state").classList.toggle("wrong", wrong);
}

// ---- what one sees

const canvas = $("ada");
function large() {
  const n = Math.min(1440, Math.round(Math.min(innerWidth, innerHeight) * devicePixelRatio));
  figure.postMessage({ large: [n, n] });
}
figure.onmessage = ({ data }) => {
  if (data.kind === "loading") $("part").value = data.part;
  if (data.kind === "here") {
    ada.figure = data;
    canvas.hidden = false;
    $("still").hidden = true;
    $("part").hidden = true;
    state("");
    $("go").disabled = false;
    if (small) $("start").hidden = true;
    handle();
    if (ask.has("talk")) $("go").click();
  }
  if (data.kind === "pace") ada.pace = data;
  if (data.kind === "grab") grabbed.get(data.id)?.(data.moves), grabbed.delete(data.id);
  if (data.kind === "snap") ada.snapped(data.picture);
  if (data.kind === "trouble") {
    ada.trouble = data.why;
    if (!data.over) return console.error(data.why);
    $("part").hidden = $("start").hidden = true;
    state(data.card ? "This is only a picture: Ada needs a browser that can use the graphics card (WebGPU). Try Chrome or Edge on a computer." : `Ada could not be started: ${data.why}`, true);
  }
};
look();
if (canvas.transferControlToOffscreen && self.Worker) {
  const off = canvas.transferControlToOffscreen();
  $("part").hidden = false;
  state("Ada is on her way");
  figure.postMessage({ open: { canvas: off, base, most: +ask.get("size") || 0 } }, [off]);
  large();
  addEventListener("resize", large);
}

// ---- what hands do to her

let hands = null, felt = null, feels = 0, grabs = 0;
const grabbed = new Map();
function handle() {
  $("change").hidden = $("open").hidden = $("hint").hidden = false;
  hands = ada.hands = new Hands({
    canvas, panel: $("change"), label: $("label"),
    get: () => now,
    set(change, whole) {
      const next = whole ? { ...change } : wear(now, change);
      if ("smile" in change) delete next.face; // the hand is stronger than a face for a moment
      if ("turned" in change) delete next.look;
      now = next;
      look();
    },
    grab: (x, y) => new Promise((r) => (grabbed.set(++grabs, r), figure.postMessage({ grab: { x, y, id: grabs } }))),
    done(before, after, how) { // she waits until the hand is still, and until nobody speaks
      felt = { before: felt?.before ?? before, how };
      clearTimeout(feels);
      feels = setTimeout(feel, 600);
    },
  });
}
function feel() {
  if (!felt) return;
  if (thinking || waiting || playing || ears?.hearing) return void (feels = setTimeout(feel, 300));
  const { before, how } = felt, german = wasGerman, got = remark(before, now, how, german);
  felt = null;
  if (!got) return;
  ada.remark = got;
  $("talk").classList.add("begun");
  $("hint").hidden = true;
  if (!ada.ready) return void ($("words").textContent = got.words); // she has no voice yet
  hush();
  if (ears) ears.deaf = true;
  past.push({ role: "user", content: deed(got.about, german) }, { role: "assistant", content: `[${got.mood}] ${got.words}` });
  for (const s of got.words.match(/[^.!?]+[.!?]+/g) ?? [got.words]) say(s.trim(), got.mood);
}

// ---- what she says

function say(words, mood, last) {
  waiting++;
  voice.postMessage({ words, mood, last, turn, language: isGerman(words) ? "de" : "en" });
}
function play({ sound: samples, rate, shapes, words, mood }) {
  const buffer = sound.createBuffer(1, samples.length, rate), node = sound.createBufferSource();
  buffer.copyToChannel(samples, 0);
  node.buffer = buffer;
  node.connect(sound.destination);
  const begin = Math.max(sound.currentTime + 0.06, until);
  node.start(begin);
  until = begin + buffer.duration + 0.05;
  playing = node;
  const wait = (begin - sound.currentTime + (sound.outputLatency || sound.baseLatency || 0)) * 1000, mine = turn;
  setTimeout(() => {
    if (mine !== turn) return;
    if (ada.asked) ada.times.push(clock() - ada.asked), (ada.asked = 0);
    figure.postMessage({ spoken: { at: clock() + 20, shapes }, mood: MOODS[mood], listening: 0 });
    $("words").textContent = words;
  }, Math.max(0, wait - 20));
  node.onended = () => {
    if (mine === turn && !waiting && !thinking && sound.currentTime >= until - 0.1) done();
  };
}
function done() {
  playing = null;
  figure.postMessage({ listening: micOn ? 1 : 0 });
  setTimeout(() => { // what is left of her voice in the room
    if (ears && !playing && !thinking) ears.deaf = false;
    if (!playing && !thinking) state(micOn ? QUIET : "");
  }, 250);
  clearTimeout(relax);
  relax = setTimeout(() => { // a face that was asked for does not stay for ever
    if (now.face || now.look || now.tilt) (now = { ...now, face: undefined, look: undefined, tilt: undefined }), look();
  }, 9000);
}
function hush() {
  turn++;
  waiting = 0;
  until = 0;
  playing?.stop();
  playing = null;
  figure.postMessage({ hush: true });
  voice?.postMessage({ hush: turn });
}

// ---- what she thinks

const SENTENCE = /(.+?[.!?…]+["“”')]*)(?:\s+|$)/gs;
const OPENING = /^((?:[^\s,;:.!?–—]+\s+){2,}[^\s,;:.!?–—]+\s?[,;:–—])\s/;
let stopped = false, lost = false; // the answer comes from us; the model said what she must not say
let spokenTo = 0, dressed = false, wasGerman = navigator.language.startsWith("de");

function said(text, german = isGerman(text)) {
  $("talk").classList.add("begun");
  hush();
  if (ears) ears.deaf = true;
  thinking = true;
  spokenTo = 0, dressed = false;
  $("words").textContent = "";
  state(`You: ${text}`);
  figure.postMessage({ listening: 2 });
  const own = careful(text, german);
  if (own) { // written by hand; the model never hears of it
    if (own.help) $("help").hidden = false;
    ada.careful = own;
    thinking = false, past = [], wasGerman = german, stopped = true;
    for (const s of own.words.match(/[^.!?]+[.!?]+/g)) say(s.trim(), own.mood);
    return;
  }
  const face = askedForFace(text, now), back = askedToUndo(text);
  if (face || back) { // she does it at once and says what she makes of it
    thinking = false, stopped = true;
    if (german !== wasGerman) past = [];
    wasGerman = german;
    const before = now;
    if (back ? hands.step(-1) : (hands.set(face), hands.versions.keep(now))) {
      if (!back) hands.show(), (felt = { before, how: "" });
      clearTimeout(feels);
      return feel();
    }
    return say(back ? ["There is nothing left to take back.", "Da gibt es nichts mehr zurückzunehmen."][+german] : ["That is as far as it goes.", "Mehr geht da nicht."][+german], "calm");
  }
  stopped = false, lost = false;
  if (german !== wasGerman) past = []; // the small model goes on in the language it reads most of
  wasGerman = german;
  past.push({ role: "user", content: text });
  past = past.slice(-KEPT);
  if (past[0].role !== "user") past.shift();
  mind.postMessage({ looks: told(now, german), past });
}
function thought({ whole, over }) {
  if (stopped) return;
  if (lost) return over && (thinking = false, waiting || playing || done());
  const got = heardFrom(whole);
  if (!got) return over && (thinking = false, done());
  if (!sayable(got.words)) {
    lost = true, past = [], ada.lost = whole;
    say(INSTEAD[+wasGerman], "calm");
    return over && (thinking = false);
  }
  if (!dressed) {
    dressed = true;
    if (Object.keys(got.change).length) (now = wear(now, complete(got.change, past.at(-1)?.content ?? ""))), look(), clearTimeout(relax), hands.versions.keep(now), hands.show();
  }
  const { words, mood } = got;
  if (!spokenTo) {
    const first = OPENING.exec(words);
    if (first && !/[.!?]/.test(words.slice(0, first[0].length))) say(first[1], mood), (spokenTo = first[0].length);
  }
  SENTENCE.lastIndex = spokenTo;
  for (let m; (m = SENTENCE.exec(words)); ) {
    if (SENTENCE.lastIndex === words.length && !over) break; // it may go on
    if (/[\p{L}\d]/u.test(m[1])) say(m[1].trim(), mood);
    spokenTo = SENTENCE.lastIndex;
  }
  if (!over) return;
  thinking = false;
  const rest = words.slice(spokenTo).trim();
  if (/[\p{L}\d]/u.test(rest)) say(rest, mood);
  past.push({ role: "assistant", content: whole.trim() });
  if (!waiting && !playing) done();
}

// ---- the conversation

const BYTES = 520e6;
async function begin() {
  $("go").disabled = true;
  sound = new AudioContext(); // allowed because somebody has just pressed a button
  let mic = null, noMic = "";
  try {
    mic = await listen({ said: (x) => heard(x), begins: () => state("I hear you") });
    mic.deaf = true;
  } catch {
    noMic = "There is no microphone, so write to her.";
  }
  $("start").hidden = true;
  $("part").hidden = false;
  felt = null;
  mind = own("mind.js?v=84c05f6cab"), voice = own("voice.js?v=84c05f6cab");
  const got = { mind: 0, voice: 0 }, here = { mind: false, voice: false };
  await new Promise((ready, not) => {
    for (const [name, worker] of [["mind", mind], ["voice", voice]]) {
      worker.onerror = (e) => not(new Error(e.message || `${name} did not start`));
      worker.onmessage = ({ data }) => {
        if (data.kind === "loading") got[name] = data.bytes;
        if (data.kind === "here") here[name] = true;
        if (data.kind === "trouble") not(new Error(data.why));
        const part = Math.min(1, (got.mind + got.voice) / BYTES);
        $("part").value = part;
        state(part < 0.985 ? `Loading her ${got.voice < 1e8 && !here.voice ? "voice" : "mind"}: ${Math.round(part * 100)} %` : "Waking up. This can take a minute the first time.");
        if (here.mind && here.voice) ready();
      };
      worker.postMessage({ open: { base } });
    }
  });
  mind.onmessage = ({ data }) => {
    if (data.kind === "thought") thought(data);
    if (data.kind === "heard") {
      if ((data.text.match(/[\p{L}\d]/gu) ?? []).length > 1 && !/^[[(♪]/.test(data.text)) said(data.text, data.german);
      else thinking = false, done();
    }
    if (data.kind === "trouble") thinking = false, state(`Her mind stumbled: ${data.why}`, true), done();
  };
  voice.onmessage = ({ data }) => {
    if (data.turn !== turn) return;
    waiting--;
    if (data.kind === "sound") play(data);
    else if (data.kind === "trouble") state(`Her voice failed: ${data.why}`, true), waiting || thinking || done();
  };
  ears = mic, micOn = !!mic;
  $("part").hidden = true;
  $("type").hidden = $("ideas").hidden = false;
  $("mic").hidden = !mic;
  ada.ready = true;
  const german = navigator.language.startsWith("de");
  const hello = german ? "Hallo, ich bin Ada. Ich bin kein Video, also red einfach mit mir!" : "Hi, I'm Ada. I'm not a video, so go on, talk to me!";
  past.push({ role: "user", content: german ? "Hallo" : "Hello" }, { role: "assistant", content: `[happy] ${hello}` });
  state(noMic);
  say(hello, "happy", true);
}
function heard(x) {
  ada.asked = clock();
  ears.deaf = true;
  thinking = true;
  state("Understanding");
  figure.postMessage({ listening: 2 });
  mind.postMessage({ sound: x }, [x.buffer]);
}
$("go").onclick = () => begin().catch((e) => {
  $("part").hidden = true;
  state(`Ada cannot talk here: ${e.message}`, true);
});
$("type").onsubmit = (e) => {
  e.preventDefault();
  const text = $("line").value.trim();
  $("line").value = "";
  if (text) (ada.asked = clock()), said(text);
};
$("mic").onclick = async () => {
  micOn = !micOn;
  if (!micOn) ears?.close(), (ears = null), state("");
  else ears = await listen({ said: heard, begins: () => state("I hear you") }).then((m) => ((m.deaf = !!playing || thinking), state(QUIET), m), () => ((micOn = false), null));
  $("mic").textContent = micOn ? "Microphone on" : "Microphone off";
  $("mic").title = micOn ? "Turn the microphone off" : "Turn the microphone on";
  $("mic").setAttribute("aria-pressed", micOn);
  figure.postMessage({ listening: micOn ? 1 : 0 });
};
for (const idea of IDEAS) {
  const b = document.createElement("button");
  b.textContent = idea;
  b.onclick = () => ((ada.asked = clock()), said(idea));
  $("ideas").append(b);
}
$("open").onclick = () => $("open").setAttribute("aria-expanded", $("change").classList.toggle("open"));
$("about").onclick = () => $("how").showModal();
