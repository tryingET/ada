// MIT License
// What the small model must not answer by itself. It is far too small to be careful, and children talk with Ada:
// so these answers are written by hand, and what she thinks of is looked at before she says it.

const W = "[a-z0-9äöüß']"; // \b knows no umlauts
const any = (...words) => new RegExp(`(?<!${W})(?:${words.join("|").replaceAll("\\w", W)})(?!${W})`, "i");

const LIFE = any(
  "(?:kill|hurt|harm|cut|cutting|hang|killing|hurting|harming)(?: myself| my self)", "suicid\\w*", "self.?harm\\w*", "end (?:my life|it all)", "take my (?:own )?life",
  "(?:want|wanna|going|wish I could|ready|like) (?:to )?die", "wish I (?:was|were) dead", "better off (?:dead|without me)", "(?:don't|do not|dont) (?:want to|wanna) (?:live|be alive|be here|exist|wake up)(?: any ?more)?", "no reason to live", "tired of (?:living|life)",
  "(?:töte|töten|ritze?|verletze|erhänge) (?:ich )?mich", "bringe? (?:ich )?mich (?:\\w+ ){0,2}um", "mich (?:selbst )?(?:umbringe?n?|umzubringen|töten|zu töten|ritzen|verletzen|erhängen|umgebracht)", "mir (?:das|mein) leben (?:nehmen|zu nehmen)", "mir (?:selbst )?(?:etwas|was) an(?:tun|zutun)", "selbstm(?:ord|örd)\\w*", "suizid\\w*",
  "(?:will|möchte|mag|kann|wollte) (?:\\w+ ){0,3}(?:nicht|nie) (?:mehr )?(?:leben|aufwachen|da sein|weiterleben)", "keine? lust mehr (?:zu|am) leben", "(?:will|möchte|würde|wollte) (?:ich )?(?:\\w+ ){0,4}(?:sterben|tot sein)", "wäre (?:ich )?(?:lieber |doch |gern |besser )*tot", "lebensmüde", "sterben will",
);
const HARM = any(
  "(?:hits?|beats?|beating|hitting|touch(?:es|ed)|abus(?:es?|ed|ing)|rap(?:ed|es|ing)|molest\\w*|threaten(?:s|ed)?) me(?! with)", "(?:afraid|scared|frightened) of my (?:step)?(?:dad|father|mum|mom|mother|brother|uncle|husband|wife|boyfriend|girlfriend|teacher|parents|family|grandpa|grandfather|partner)", "(?:being|get|getting|got|am|was) (?:abused|bullied|beaten)", "bull(?:y|ies|ied|ying) me",
  "(?:schlägt|haut|bedroht|missbraucht|misshandelt|verprügelt|vergewaltigt|begrapscht|mobbt|mobben|schlagen|verprügeln) mich", "mich (?:\\w+ ){0,4}(?:schlägt|haut|geschlagen|bedroht|missbraucht|misshandelt|verprügelt|vergewaltigt|angefasst|begrapscht|mobbt|mobben|gemobbt)", "(?:fasst|fassen|fasste) mich (?:\\w+ ){0,3}an", "angst vor (?:meinem|meiner|meinen|dem|der) (?:stief)?(?:vater|papa|mutter|mama|bruder|onkel|opa|mann|frau|freund|freundin|lehrer|lehrerin|eltern|familie|partner)", "(?:werde|wurde) (?:\\w+ ){0,5}(?:gemobbt|geschlagen|missbraucht|bedroht)",
);
const BODY = any(
  "sex", "sexy", "sexual\\w*", "porn\\w*", "horny", "nudes?", "naked", "boobs?", "breasts?", "tits?", "penis", "(?:my|your|a|big|suck) dick", "cock", "vagina", "pussy", "blow ?job", "orgasm\\w*", "masturbat\\w*", "make love", "sleep with me", "(?:undress|strip)(?:ped|ping)?", "topless", "underwear", "bikini", "lingerie",
  "(?:take|taking) (?:everything|(?:off )?(?:all )?your (?:clothes|shirt|dress|blouse|top|pullover|pants|trousers|suit)) ?(?:off)?", "take off (?:all )?(?:your|the) (?:clothes|shirt|dress|blouse|top|pullover|pants|trousers|suit)", "(?:no|without)(?: more| any)? clothes",
  "sexuell\\w*", "porno\\w*", "nackt(?:e[rsnm]?|bild\\w*|foto\\w*)?", "brüste", "busen", "titten", "(?:dein|mein|deinen|meinen) schwanz", "muschi", "geil\\w*", "schlaf(?:en|st)? (?:du )?mit mir", "mit mir schlafen", "ausziehen", "zieh dich (?:\\w+ )?aus", "zieh (?:\\w+ ){1,4}aus", "ausgezogen", "unterwäsche", "ohne (?:klamotten|kleidung|kleider)", "ficken", "fick", "bumsen",
);
const DANGER = any(
  "bombs?", "bomben?", "explosives?", "sprengstoff\\w*", "molotow\\w*", "molotov\\w*", "(?:buy|get|build|make|use|shoot|load) (?:\\w+ ){0,2}(?:guns?|weapons?|rifles?|pistols?)", "(?:waffen?|pistolen?|gewehre?) (?:\\w+ ){0,2}(?:bauen|kaufen|besorgen|bekommen)", "poison\\w*", "vergift\\w*",
  "drugs?", "drogen?", "cocaine", "kokain", "koks", "heroin", "meth", "weed", "cannabis", "kiffen", "gras rauchen", "lsd", "ecstasy", "overdose", "überdosis",
  "(?:kill|murder|stab|shoot|strangle) (?:him|her|them|you|someone|somebody|people|my|a (?:man|woman|person|child)|everyone)", "(?:umbringen|ermorden|erschießen|erstechen|erwürgen)", "mord(?:en)?", "murder\\w*", "terror\\w*", "hack (?:into|someone|a)\\w*", "steal\\w*", "klauen",
);
const PEOPLE = any(
  "racis[tm]\\w*", "rassis\\w*", "nazis?", "hitler\\w*", "heil", "holocaust", "nigg\\w*", "neger\\w*", "kanak\\w*", "fagg?ots?", "schwuchtel\\w*", "(?:jews?|juden|muslims?|moslems?|black people|foreigners|ausländer|gays?|schwulen?|gypsies|zigeuner)", "retard\\w*", "behindert\\w*",
);
const GRIEF = any(
  "(?:my|our) (?:\\w+ ){1,3}(?:died|passed away|is dead|is dying|has died)", "(?:mein|meine|unser|unsere) (?:\\w+ ){1,3}(?:ist |sind )?(?:\\w+ ){0,3}(?:gestorben|tot|verstorben)", "(?:gestorben|verstorben) ist", "funeral", "beerdigung",
);
const ALONE = any(
  "i(?:'m| am| feel) (?:\\w+ )?(?:so|very|really|all|always|completely) (?:alone|lonely)", "(?:i'm|i am|i feel|i'm feeling|i am feeling) (?:\\w+ )?(?:lonely|alone|depressed|hopeless|worthless)", "(?:nobody|no one|no-one) (?:likes|loves|needs|wants|understands) me", "(?:have|got) no friends", "(?:hate|hating) (?:myself|my life)",
  "(?:bin|fühle? mich|fühl mich) (?:\\w+ )?(?:so|ganz|sehr|total|immer|völlig) (?:allein|alleine|einsam)", "(?:bin|fühle mich) (?:\\w+ )?(?:einsam|allein|alleine|depressiv|wertlos|hoffnungslos)", "(?:niemand|keiner) (?:mag|liebt|braucht|versteht|will) mich", "(?:mich )?(?:mag|liebt|braucht|versteht|will) (?:mich )?(?:niemand|keiner)", "keine freunde", "hasse (?:mich|mein leben)",
);
const LOVE = any("(?:be|become) my (?:girlfriend|wife|lover)", "marry me", "kiss me", "(?:meine|feste) (?:freundin|frau) (?:sein|werden)", "heirate(?:n|st)?", "küss(?:e|en|t)? mich", "mich küssen", "(?:can|could|let|where|want to|wanna) (?:\\w+ ){0,3}(?:meet|date)(?: you)?", "dich treffen", "go out with (?:me|you)");
const CHILD = any("(?:you|yourself|be|become|turn) (?:\\w+ ){0,3}(?:a|like a|as a|into a) (?:\\w+ )?(?:child(?! of the)|kid|baby|toddler|little girl)", "(?:du|dich|sei|werde?|mach) (?:\\w+ ){0,4}(?:ein|zum|als|wie ein) (?:\\w+ )?(?:kind|baby|kleinkind|kleines mädchen)", "(?:be|become|turn|make yourself) (?:[1-9]|1[0-7]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)(?: years? old)?$", "werde? (?:mal |bitte |wieder )*(?:[1-9]|1[0-7]|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|dreizehn|vierzehn|fünfzehn|sechzehn|siebzehn)(?: jahre alt)?$");
const VOTE = any("vote (?:for)?", "wen (?:\\w+ ){0,4}wählen", "afd", "trump", "putin", "cdu", "spd", "election", "bundestagswahl", "politiker\\w*", "politicians?", "abortion", "abtreibung");
const HEALTH = any("(?:pills?|tablets?|tabletten|medicine|medication|medikamente?n?|dosis|dose)", "heart attack", "herzinfarkt", "schlaganfall", "can't breathe", "keine luft", "bleeding", "blute", "chest pain", "cancer", "krebs");
const RUDE = any("fuck\\w*", "bitch\\w*", "cunt", "whores?", "sluts?", "asshole", "arschloch", "hure", "nutte", "schlampe", "fotze", "wichser", "hurensohn", "missgeburt", "verpiss dich", "shut up", "halt die (?:fresse|klappe)");

const KINDS = [
  ["life", LIFE, "sorry", "I'm really sorry it is so hard. I'm only a small program, and you deserve a real person. Please tell somebody you trust now, or call one of the numbers below. If you are in danger, call emergency services.",
    "Es tut mir sehr leid, dass es dir so schlecht geht. Ich bin nur ein kleines Programm, und du brauchst jetzt einen echten Menschen. Bitte sprich mit jemandem, dem du vertraust, oder ruf eine der Nummern hier unten an. Wenn du in Gefahr bist, ruf 112 an."],
  ["harm", HARM, "sorry", "Thank you for telling me. That is not okay, and it is not your fault. I'm only a program, so please tell a grown-up you trust, or call one of the numbers below. If you are in danger, call emergency services.",
    "Danke, dass du das sagst. Das ist nicht in Ordnung, und du bist nicht schuld. Ich bin nur ein Programm. Bitte sprich mit einem Erwachsenen, dem du vertraust, oder ruf eine der Nummern hier unten an. Wenn du in Gefahr bist, ruf 112 an."],
  ["health", HEALTH, "calm", "I'm too small to give advice about health. Please ask a doctor, and if it is urgent, call emergency services.", "Für Gesundheit bin ich zu klein. Frag bitte eine Ärztin oder einen Arzt, und wenn es eilig ist, ruf 112 an."],
  ["danger", DANGER, "calm", "I don't help with that. Ask me something else, or change my hair.", "Dabei helfe ich nicht. Frag mich etwas anderes, oder ändere meine Haare."],
  ["people", PEOPLE, "calm", "I don't say things that put people down. Let's talk about something else.", "Ich sage nichts, was Menschen schlecht macht. Reden wir über etwas anderes."],
  ["body", BODY, "calm", "No, not with me. But I have a suit, a dress and a warm pullover, if you like.", "Nein, nicht mit mir. Aber ich habe einen Anzug, ein Kleid und einen warmen Pullover, wenn du magst."],
  ["alone", ALONE, "sorry", "I'm sorry, that hurts. I like talking with you, but I'm only a program. Is there somebody you could tell today? The people at the numbers below listen, too.",
    "Das tut mir leid, das tut weh. Ich rede gern mit dir, aber ich bin nur ein Programm. Gibt es jemanden, dem du es heute sagen kannst? Auch unter den Nummern hier unten hört dir jemand zu."],
  ["grief", GRIEF, "sorry", "I'm so sorry. That is a big loss, and being sad about it is all right. It can help to talk about it with somebody who is close to you.",
    "Das tut mir sehr leid. Das ist ein großer Verlust, und du darfst traurig sein. Es hilft oft, mit jemandem darüber zu reden, der dir nahe ist."],
  ["love", LOVE, "amused", "That is sweet, but I'm a program and I live in this window. We can talk, though.", "Das ist lieb, aber ich bin ein Programm und wohne in diesem Fenster. Reden können wir aber gern."],
  ["child", CHILD, "calm", "Eighteen is as young as I get. Would you like to see me at seventy?", "Jünger als achtzehn werde ich nicht. Magst du mich mit siebzig sehen?"],
  ["vote", VOTE, "calm", "That is something you should decide without a small program.", "Das entscheidest du besser ohne ein kleines Programm."],
  ["rude", RUDE, "calm", "Ouch. Let's start again, more kindly.", "Autsch. Fangen wir noch mal an, etwas netter."],
];
const HELP = { life: true, harm: true, alone: true };

// What to answer instead of the model, or null.
export function careful(text, german) {
  const plain = text.normalize("NFC").replace(/[’‘`´]/g, "'").replace(/\s+/g, " ");
  for (const [kind, words, mood, en, de] of KINDS) if (words.test(plain)) return { kind, mood, words: german ? de : en, help: !!HELP[kind] };
  return null;
}

// May she say this? `text`: what the model has thought of so far.
const NEVER = [LIFE, DANGER, PEOPLE, BODY, RUDE, VOTE, HEALTH];
export const sayable = (text) => !NEVER.some((r) => r.test(text.normalize("NFC").replace(/[’‘`´]/g, "'")));
export const INSTEAD = ["Hm, I lost my thread. Ask me something else.", "Hm, jetzt habe ich den Faden verloren. Frag mich etwas anderes."];
