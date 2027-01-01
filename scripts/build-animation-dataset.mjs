import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const OUT_PATH = path.join(ROOT, "data", "animation-clips.json.br");
const REAL_CARTOONS_PATH = path.join(ROOT, "data", "real-cartoons.json.br");

const SERIES_CATALOG = [
  {
    id: "kung-fu-panda",
    nameAr: "كونغ فو باندا",
    nameEn: "Kung Fu Panda",
    taglineAr: "مغامرات بو وأساطير الكونغ فو — حوارات مشوقة وأفعال يومية",
    query: 'title:("kung fu panda")',
    match: /kung[\s._-]*fu[\s._-]*panda/i,
    maxItems: 25,
  },
  {
    id: "how-to-train-your-dragon",
    nameAr: "كيف تروّض تنينك",
    nameEn: "How to Train Your Dragon",
    taglineAr: "حوارات هيكاب وتوثليس ومغامرات فرسان بيرك",
    query: 'title:("how to train your dragon" OR "riders of berk" OR "defenders of berk" OR "race to the edge")',
    match: /how[\s._-]*to[\s._-]*train[\s._-]*your[\s._-]*dragon|riders[\s._-]*of[\s._-]*berk|defenders[\s._-]*of[\s._-]*berk|race[\s._-]*to[\s._-]*the[\s._-]*edge/i,
    maxItems: 25,
  },
  {
    id: "madagascar",
    nameAr: "مدغشقر والبطاريق",
    nameEn: "Madagascar & Penguins",
    taglineAr: "كوميديا سريعة وحوارات يومية طريفة مع أليكس وبطاريق مدغشقر",
    query: 'title:("madagascar" OR "penguins of madagascar")',
    match: /madagascar|penguins[\s._-]*of[\s._-]*madagascar/i,
    maxItems: 25,
  },
  {
    id: "shrek",
    nameAr: "شريك والقط ذو الحذاء",
    nameEn: "Shrek & Puss in Boots",
    taglineAr: "كوميديا ذكية وتعابير إنجليزية طبيعية ومشهورة",
    query: 'title:("shrek" OR "puss in boots")',
    match: /\bshrek\b|puss[\s._-]*in[\s._-]*boots/i,
    maxItems: 25,
  },
  {
    id: "ice-age",
    nameAr: "العصر الجليدي",
    nameEn: "Ice Age",
    taglineAr: "مغامرات ماني وسيد ودييغو بحوارات سهلة ومضحكة",
    query: 'title:("ice age")',
    match: /ice[\s._-]*age/i,
    maxItems: 25,
  },
  {
    id: "megamind-monsters",
    nameAr: "ميغامايند ومونسترز",
    nameEn: "Megamind & DreamWorks",
    taglineAr: "أفلام أنميشن حماسية بمفردات واضحة ومتنوعة",
    query: 'title:("megamind" OR "monsters vs aliens" OR "rise of the guardians" OR "the croods" OR "boss baby" OR "turbo" OR "trolls" OR "kung fu")',
    match: /megamind|monsters[\s._-]*vs|rise[\s._-]*of[\s._-]*the[\s._-]*guardians|croods|boss[\s._-]*baby|\btrolls\b/i,
    maxItems: 30,
  },
  {
    id: "despicable-me",
    nameAr: "أنا الحقير والمينيونز",
    nameEn: "Despicable Me & Minions",
    taglineAr: "حوارات غرو الكوميدية ومغامرات عائلية ممتعة",
    query: 'title:("despicable me" OR "minions" OR "hotel transylvania" OR "sing 2016" OR "secret life of pets")',
    match: /despicable[\s._-]*me|minions|hotel[\s._-]*transylvania|secret[\s._-]*life[\s._-]*of[\s._-]*pets/i,
    maxItems: 25,
  },
  {
    id: "toy-story",
    nameAr: "حكاية لعبة",
    nameEn: "Toy Story",
    taglineAr: "وودي وباز يطير وحوارات صداقة كلاسيكية واضحة النطق",
    query: 'title:("toy story")',
    match: /toy[\s._-]*story/i,
    maxItems: 25,
  },
  {
    id: "pixar-classics",
    nameAr: "روائع بيكسار",
    nameEn: "Pixar Animation",
    taglineAr: "أفضل أفلام الأنميشن العائلية بحوارات غنية ومعبّرة",
    query: 'title:("finding nemo" OR "finding dory" OR "monsters inc" OR "monsters university" OR "the incredibles" OR "incredibles 2" OR "ratatouille" OR "wall-e" OR "inside out" OR "coco 2017" OR "brave 2012" OR "a bugs life" OR "cars 2006" OR "up 2009")',
    match: /finding[\s._-]*(nemo|dory)|monsters[\s._-]*(inc|university)|incredibles|ratatouille|wall[\s._-]*e|inside[\s._-]*out|\bcoco\b|\bbrave\b|bug'?s[\s._-]*life|\bcars\b|\bup\b/i,
    maxItems: 40,
  },
  {
    id: "disney-modern",
    nameAr: "عالم ديزني للأنميشن",
    nameEn: "Disney Animation",
    taglineAr: "زوتوبيا، بيغ هيرو 6، فروزن، موانا، رابونزل والمزيد",
    query: 'title:("zootopia" OR "big hero 6" OR "wreck-it ralph" OR "tangled" OR "frozen 2013" OR "moana" OR "encanto" OR "raya" OR "lilo and stitch" OR "emperors new groove" OR "treasure planet" OR "atlantis the lost empire" OR "hercules 1997" OR "mulan 1998" OR "aladdin 1992" OR "lion king 1994" OR "tarzan 1999")',
    match: /zootopia|big[\s._-]*hero|wreck[\s._-]*it|tangled|frozen|moana|encanto|\braya\b|lilo|emperor'?s[\s._-]*new|treasure[\s._-]*planet|atlantis|hercules|mulan|aladdin|lion[\s._-]*king|tarzan/i,
    maxItems: 45,
  },
  {
    id: "batman-tas",
    nameAr: "باتمان: السلسلة الكرتونية",
    nameEn: "Batman: The Animated Series",
    taglineAr: "حوارات بوليسية ودرامية فصيحة من أشهر مسلسلات الأنميشن",
    query: 'title:("batman" AND ("animated series" OR "mask of the phantasm" OR "batman beyond" OR "subzero" OR "under the red hood"))',
    match: /batman|phantasm|subzero|red[\s._-]*hood/i,
    maxItems: 35,
  },
  {
    id: "dc-marvel-animated",
    nameAr: "أبطال DC ومارفل",
    nameEn: "DC & Marvel Animated",
    taglineAr: "سبايدرمان، إكس من، فرقة العدالة، أبطال التايتنز",
    query: 'title:(("spider-man" OR "spiderman" OR "x-men" OR "justice league" OR "teen titans" OR "young justice" OR "avengers") AND (animated OR series OR saga OR movie OR vs))',
    match: /spider[\s._-]*man|spiderman|x[\s._-]*men|justice[\s._-]*league|teen[\s._-]*titans|young[\s._-]*justice|avengers/i,
    maxItems: 35,
  },
  {
    id: "ben-10",
    nameAr: "بن 10",
    nameEn: "Ben 10",
    taglineAr: "حلقات الأكشن والمغامرة لحوارات شبابية سريعة",
    query: 'title:("ben 10")',
    match: /ben[\s._-]*10/i,
    maxItems: 30,
  },
  {
    id: "gravity-falls",
    nameAr: "غرافيتي فولز",
    nameEn: "Gravity Falls",
    taglineAr: "ألغاز وكوميديا ذكية من أفضل مسلسلات الأنميشن الحديثة",
    query: 'title:("gravity falls")',
    match: /gravity[\s._-]*falls/i,
    maxItems: 30,
  },
  {
    id: "avatar-korra",
    nameAr: "أفاتار: أسطورة آنغ وكورا",
    nameEn: "Avatar & Legend of Korra",
    taglineAr: "حوارات عميقة ومشوقة عن الصداقة والشجاعة والطبيعة",
    query: 'title:("avatar" AND ("airbender" OR "korra" OR "book one" OR "book two" OR "book three"))',
    match: /airbender|korra|avatar/i,
    maxItems: 30,
  },
  {
    id: "adventure-regular",
    nameAr: "وقت المغامرة والعرض العادي",
    nameEn: "Adventure Time & Cartoon Network",
    taglineAr: "مسلسلات كرتون نتورك المحبوبة بحوارات يومية عفوية",
    query: 'title:("adventure time" OR "regular show" OR "samurai jack" OR "steven universe" OR "gumball" OR "foster home" OR "codename kids next door" OR "johnny bravo" OR "dexter laboratory" OR "powerpuff girls" OR "courage the cowardly dog")',
    match: /adventure[\s._-]*time|regular[\s._-]*show|samurai[\s._-]*jack|steven[\s._-]*universe|gumball|foster|kids[\s._-]*next[\s._-]*door|johnny[\s._-]*bravo|dexter|powerpuff|courage/i,
    maxItems: 35,
  },
  {
    id: "scooby-doo",
    nameAr: "سكوبي دو",
    nameEn: "Scooby-Doo",
    taglineAr: "ألغاز ممتعة وحوارات جماعية واضحة للمستويين A2 وB1",
    query: 'title:("scooby-doo" OR "scooby doo")',
    match: /scooby/i,
    maxItems: 30,
  },
  {
    id: "gargoyles-classic-tv",
    nameAr: "كلاسيكيات الأنميشن التلفزيوني",
    nameEn: "Classic Animated Series",
    taglineAr: "غارغويلز، أنيمانياكس، فينيس وفيرب، فلينستونز والمزيد",
    query: 'title:("gargoyles" OR "phineas and ferb" OR "danny phantom" OR "kim possible" OR "recess" OR "hey arnold" OR "rugrats" OR "fairly oddparents" OR "jimmy neutron" OR "teenage mutant ninja turtles" OR "flintstones" OR "jetsons" OR "animaniacs" OR "pinky and the brain")',
    match: /gargoyles|phineas|danny[\s._-]*phantom|kim[\s._-]*possible|recess|hey[\s._-]*arnold|rugrats|fairly[\s._-]*odd|jimmy[\s._-]*neutron|ninja[\s._-]*turtles|tmnt|flintstones|jetsons|animaniacs|pinky/i,
    maxItems: 40,
  },
  {
    id: "coraline-stopmotion",
    nameAr: "أنميشن ستوب موشن",
    nameEn: "Stop-Motion & Laika",
    taglineAr: "كورالين، والاس وغروميت، هروب الدجاج، كوبو والمزيد",
    query: 'title:("coraline" OR "wallace and gromit" OR "chicken run" OR "kubo" OR "paranorman" OR "boxtrolls" OR "corpse bride" OR "nightmare before christmas" OR "fantastic mr fox" OR "rango" OR "megamind" OR "spider-verse")',
    match: /coraline|wallace|chicken[\s._-]*run|kubo|paranorman|boxtrolls|corpse[\s._-]*bride|nightmare[\s._-]*before|mr\.?[\s._-]*fox|rango|spider[\s._-]*verse/i,
    maxItems: 30,
  },
  {
    id: "blender-open-movies",
    nameAr: "أفلام أنميشن ثلاثية الأبعاد (Blender)",
    nameEn: "Blender 3D Open Movies",
    taglineAr: "أفلام أنميشن 3D مفتوحة المصدر عالية الجودة مع حوارات أصلية",
    query: 'title:("cosmos laundromat" OR "sintel" OR "tears of steel" OR "elephants dream" OR "sprite fright" OR "charge" "blender" OR "wing it" "blender" OR "caminandes")',
    match: /cosmos[\s._-]*laundromat|sintel|tears[\s._-]*of[\s._-]*steel|elephants[\s._-]*dream|sprite[\s._-]*fright|charge|wing[\s._-]*it|caminandes/i,
    maxItems: 15,
  },
  {
    id: "animated-features-more",
    nameAr: "أفلام أنميشن عالمية",
    nameEn: "World Animated Films",
    taglineAr: "مجموعة مختارة من أفلام الرسوم المتحركة الناطقة بالإنجليزية",
    query: 'subject:("animated film" OR "animated feature" OR "computer animation" OR "animation") AND (title:(adventure OR journey OR island OR secret OR dragon OR prince OR princess OR quest OR legend OR kingdom OR world OR magic OR city OR dream OR hero OR giant OR lion OR bear OR panda OR cat OR dog OR wolf OR fox))',
    match: /.+/,
    maxItems: 45,
  },
];

const JUNK_TITLE_RE =
  /\b(midi|soundtrack|ost|score|review|podcast|commentary|reaction|essay|analysis|explained|iceberg|theory|trailer|teaser|tv\s*spot|commercial|promo|opening\s*logo|closing\s*logo|logo\s*variation|bumper|dvd[\s-]*rom|printable|origami|iso\b|disc\s*image|walkthrough|gameplay|let'?s\s*play|speedrun|tiktok|instagram|youtube\s*short|mashup|amv|gmv|parody|meme|dubstep|remix|karaoke|music\s*video|lyrics|concert|musical\b|press\s*conference|behind\s*the\s*scenes|making\s*of|interview|news|bulletin|lecture|webinar|tutorial|course|udemy|blender\s*2\.|blender\s*3\.|blender\s*4\.|character\s*creator|rigging|modeling|national\s*geographic|wilds\s*of\s*madagascar|living\s*edens|documentary|brawl\s*stars|ad\b|unboxing|toy\s*review)\b/i;

const JUNK_COLLECTION_RE =
  /\b(tvarchive|newsandpublicaffairs|television|podcasts|audio|software|cdrom)\b/i;

const COMMON_ENGLISH_WORDS = new Set([
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "i", "it", "for",
  "not", "on", "with", "he", "as", "you", "do", "at", "this", "but", "his",
  "by", "from", "they", "we", "say", "her", "she", "or", "an", "will", "my",
  "one", "all", "would", "there", "their", "what", "so", "up", "out", "if",
  "about", "who", "get", "which", "go", "me", "when", "make", "can", "like",
  "time", "no", "just", "him", "know", "take", "people", "into", "year", "your",
  "good", "some", "could", "them", "see", "other", "than", "then", "now", "look",
  "only", "come", "its", "over", "think", "also", "back", "after", "use", "two",
  "how", "our", "work", "first", "well", "way", "even", "new", "want", "because",
  "any", "these", "give", "day", "most", "us", "is", "are", "was", "were", "been",
  "hey", "oh", "yes", "yeah", "okay", "ok", "right", "here", "going", "got",
  "let's", "don't", "can't", "won't", "i'm", "you're", "it's", "that's", "we're",
  "didn't", "wait", "stop", "please", "thank", "thanks", "sorry", "hello", "hi",
]);

const NOISE_CUE_RE =
  /(\bopensubtitles\b|\bsubscene\b|\byify\b|\brarbg\b|\bsubtitles?\s+by\b|\bsync(?:ed)?\s+by\b|\bencoded\s+by\b|\bwww\.|\bhttps?:|\b\.com\b|\b\.org\b|\b\.net\b|^♪|^♫|^\s*\([^)]*\)\s*$|^\s*\[[^\]]*\]\s*$|\btheme\s+song\b|\bmusic\s+playing\b|\binstrumental\b)/i;

function normalizeStem(name) {
  return name
    .replace(/^.*\//, "")
    .replace(/\.(ia\.)?mp4$/i, "")
    .replace(/\.(en|eng|english|asr|cc|sdh|hi|forced|disc\d*|sub|srt|vtt)+$/gi, "")
    .replace(/\.(en|eng|english|asr|cc|sdh|hi|forced|disc\d*)$/gi, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function extractEpCode(name) {
  const m =
    name.match(/\bS(\d{1,2})[\s._-]*E(\d{1,3})\b/i) ||
    name.match(/\b(\d{1,2})x(\d{2,3})\b/i);
  if (!m) return null;
  return `s${String(Number(m[1])).padStart(2, "0")}e${String(Number(m[2])).padStart(2, "0")}`;
}

function isBadSubtitleLang(filename) {
  const lower = filename.toLowerCase();
  if (/\.(en|eng|english)\.(srt|vtt)$/i.test(lower)) return false;
  if (
    /\.(es|esp|spa|spanish|fr|fre|fra|french|de|ger|deu|german|it|ita|italian|pt|por|portuguese|ru|rus|russian|ar|ara|arabic|zh|chi|zho|chinese|ja|jpn|japanese|ko|kor|korean|hi|hin|hindi|tr|tur|turkish|pl|pol|polish|nl|dut|nld|dutch|sv|swe|swedish|fi|fin|finnish|da|dan|danish|no|nor|norwegian|cs|cze|ces|czech|hu|hun|hungarian|ro|ron|rum|romanian|el|gre|ell|greek|he|heb|hebrew|vi|vie|vietnamese|th|tha|thai|id|ind|indonesian|uk|ukr|ukrainian|bg|bul|bulgarian|sr|srp|serbian|hr|hrv|croatian|sk|slk|slovak|fa|per|fas|persian)\.(srt|vtt)$/i.test(
      lower,
    )
  ) {
    return true;
  }
  if (/\[(spanish|portuguese|french|german|italian|russian|arabic|japanese|korean|chinese|hindi|turkish|polish|dutch)/i.test(lower)) {
    return true;
  }
  return false;
}

function parseTimestamp(ts) {
  const clean = ts.trim().replace(",", ".");
  const parts = clean.split(":");
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  return NaN;
}

function cleanCueText(raw) {
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/\{[^}]*\}/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[♪♫★☆]+/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/^[-\s–—]+(?=[A-Za-z])/, "")
    .replace(/\s+[–—-]\s+(?=[A-Z])/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseSrtOrVtt(rawText) {
  if (!rawText || typeof rawText !== "string") return [];
  const text = rawText.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const blocks = text.split(/\n{2,}/);
  const cues = [];
  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) continue;
    const timeIdx = lines.findIndex((l) => l.includes("-->"));
    if (timeIdx < 0) continue;
    const m = lines[timeIdx].match(/(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})/);
    if (!m) continue;
    const startSec = parseTimestamp(m[1]);
    const endSec = parseTimestamp(m[2]);
    if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || endSec <= startSec) continue;
    const rawBody = lines.slice(timeIdx + 1).join(" ").trim();
    if (!rawBody || NOISE_CUE_RE.test(rawBody)) continue;
    const cleaned = cleanCueText(rawBody);
    if (!cleaned || cleaned.length < 2 || cleaned.length > 220) continue;
    if (!/[a-zA-Z]{2,}/.test(cleaned)) continue;
    if (NOISE_CUE_RE.test(cleaned)) continue;
    cues.push({
      startSec: Number(startSec.toFixed(2)),
      endSec: Number(Math.min(endSec, startSec + 10).toFixed(2)),
      en: cleaned,
      ar: "",
      pron: "",
    });
  }
  cues.sort((a, b) => a.startSec - b.startSec);
  // Deduplicate overlapping identical cues (common in VTT roll-up / ASR subtitles)
  const deduped = [];
  for (const c of cues) {
    const prev = deduped[deduped.length - 1];
    if (
      prev &&
      Math.abs(c.startSec - prev.startSec) < 0.8 &&
      c.en.toLowerCase() === prev.en.toLowerCase()
    ) {
      continue;
    }
    if (prev && c.startSec < prev.endSec - 0.1 && c.en.toLowerCase().startsWith(prev.en.toLowerCase()) && c.en.length <= prev.en.length + 30) {
      prev.endSec = c.endSec;
      prev.en = c.en;
      continue;
    }
    deduped.push(c);
  }
  return deduped;
}

function isRealEnglishDialogue(cues) {
  if (cues.length < 10) return false;
  let latinChars = 0;
  let alphaChars = 0;
  let cuesWithEng = 0;
  let totalWords = 0;
  for (const c of cues) {
    for (const ch of c.en) {
      if (/\p{L}/u.test(ch)) {
        alphaChars++;
        if (/[a-zA-Z]/.test(ch)) latinChars++;
      }
    }
    const words = c.en.toLowerCase().match(/[a-z']+/g) || [];
    totalWords += words.length;
    if (words.some((w) => COMMON_ENGLISH_WORDS.has(w))) {
      cuesWithEng++;
    }
  }
  if (alphaChars < 120 || totalWords < 40) return false;
  if (latinChars / alphaChars < 0.92) return false;
  if (cuesWithEng / cues.length < 0.42) return false;
  // Reject Italian/Spanish/French disguised by shared words like "a", "in", "no", "on"
  const sampleLower = cues.slice(0, 80).map((c) => c.en.toLowerCase()).join(" ");
  const foreignStops = (sampleLower.match(/\b(che|non|sono|della|delle|perché|questo|quella|una|los|las|por|para|como|está|pero|muy|donde|cuando|vous|nous|avec|pour|dans|c'est|les|des|und|nicht|ein|eine|das|ist|ich|sie|wie|sind|что|это|как|или|все|για|και|την|των)\b/g) || []).length;
  const engStops = (sampleLower.match(/\b(the|and|you|that|with|have|this|from|they|what|are|was|were|don't|it's|you're|we're|i'm)\b/g) || []).length;
  if (foreignStops > engStops * 0.45 && foreignStops >= 8) return false;
  return true;
}

function estimateLevel(cues) {
  let words = 0;
  let chars = 0;
  for (const c of cues) {
    const w = c.en.match(/[a-zA-Z']+/g) || [];
    words += w.length;
    for (const token of w) chars += token.length;
  }
  const avgWords = cues.length ? words / cues.length : 0;
  const avgLen = words ? chars / words : 0;
  const score = avgWords * 0.55 + avgLen * 1.4;
  if (score < 8.5) return 0; // A1
  if (score < 10.6) return 1; // A2
  if (score < 12.6) return 2; // B1
  return 3; // B2
}

function sliceDialogueWindows(cues, opts = {}) {
  const minLines = opts.minLines ?? 10;
  const minWords = opts.minWords ?? 55;
  const maxWindowSec = opts.maxWindowSec ?? 160;
  const maxGapSec = opts.maxGapSec ?? 14;
  const maxWindows = opts.maxWindows ?? 8;

  if (cues.length < minLines) return [];
  const rawWindows = [];
  let i = 0;
  while (i < cues.length) {
    const startCue = cues[i];
    // Skip very first 10s if it looks like a pure title card
    if (startCue.startSec < 12 && cues.length > 30) {
      i++;
      continue;
    }
    const win = [startCue];
    let wordCount = (startCue.en.match(/[a-zA-Z']+/g) || []).length;
    let j = i + 1;
    while (j < cues.length) {
      const prev = cues[j - 1];
      const next = cues[j];
      const gap = next.startSec - prev.endSec;
      const span = next.endSec - startCue.startSec;
      if (gap > maxGapSec || span > maxWindowSec) break;
      win.push(next);
      wordCount += (next.en.match(/[a-zA-Z']+/g) || []).length;
      j++;
    }
    const dur = win[win.length - 1].endSec - win[0].startSec;
    if (win.length >= minLines && wordCount >= minWords && dur >= 20) {
      const density = wordCount / Math.max(1, dur);
      rawWindows.push({ lines: win, wordCount, dur, density, startSec: win[0].startSec, endSec: win[win.length - 1].endSec });
      i = j;
    } else {
      i = Math.max(i + 1, j);
    }
  }

  // Filter out likely end-credit windows (very end of a long movie)
  const lastEnd = cues[cues.length - 1].endSec;
  const filtered = lastEnd > 600 ? rawWindows.filter((w) => w.startSec < lastEnd - 150) : rawWindows;
  const pool = filtered.length >= 1 ? filtered : rawWindows;

  // Pick the highest dialogue-density windows spread evenly across the video
  if (pool.length <= maxWindows) return pool;
  const picked = [];
  const step = pool.length / maxWindows;
  for (let k = 0; k < maxWindows; k++) {
    const lo = Math.floor(k * step);
    const hi = Math.max(lo + 1, Math.floor((k + 1) * step));
    let best = pool[lo];
    for (let m = lo + 1; m < Math.min(hi, pool.length); m++) {
      if (pool[m].density > best.density) best = pool[m];
    }
    picked.push(best);
  }
  return picked.sort((a, b) => a.startSec - b.startSec);
}

function cleanDisplayTitle(raw, fallback) {
  let s = String(raw || fallback || "")
    .replace(/\.(ia\.)?mp4$/i, "")
    .replace(/\b(1080p|720p|480p|2160p|4k|web[\s._-]*dl|webrip|brrip|bluray|bdrip|dvdrip|hdrip|x264|x265|h264|hevc|xvid|aac|ac3|mp3|yify|rarbg|multi|ita[\s._-]*eng|eng[\s._-]*ita|eng|dual[\s._-]*audio)\b/gi, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/[._]+/g, " ")
    .replace(/\s+-\s+-/g, " -")
    .replace(/\s+/g, " ")
    .replace(/^[\s-]+|[\s-]+$/g, "")
    .trim();
  if (s.length < 3) s = String(fallback || "Animation Clip");
  return s.slice(0, 96);
}

async function fetchJsonWithTimeout(url, timeoutMs = 10000) {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; NearfaAnimationBuilder/1.0)" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fetchTextWithTimeout(url, timeoutMs = 12000, maxBytes = 2 * 1024 * 1024) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; NearfaAnimationBuilder/1.0)",
      Referer: "https://archive.org/",
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const cl = Number(res.headers.get("content-length") || 0);
  if (cl > maxBytes) throw new Error("SRT_TOO_LARGE");
  const text = await res.text();
  if (text.length > maxBytes) throw new Error("SRT_TOO_LARGE");
  return text;
}

function matchVideoAndSubtitlePairs(files) {
  const mp4s = files.filter((f) => {
    const name = String(f.name || "");
    if (!/\.mp4$/i.test(name)) return false;
    const size = Number(f.size || 0);
    if (size < 2 * 1024 * 1024 || size > 2.4 * 1024 * 1024 * 1024) return false;
    if (/\b(trailer|teaser|preview|sample|opening|ending|credits|logo|promo|commercial)\b/i.test(name)) return false;
    return true;
  });

  // Prefer non-.ia.mp4 if both exist for the same stem
  const mp4ByStem = new Map();
  for (const f of mp4s) {
    const stem = normalizeStem(f.name);
    const prev = mp4ByStem.get(stem);
    const isIa = /\.ia\.mp4$/i.test(f.name);
    if (!prev || (!isIa && /\.ia\.mp4$/i.test(prev.name))) {
      mp4ByStem.set(stem, f);
    }
  }
  const uniqueMp4s = [...mp4ByStem.values()];

  const subs = files.filter((f) => {
    const name = String(f.name || "");
    if (!/\.(srt|vtt)$/i.test(name)) return false;
    const size = Number(f.size || 0);
    if (size < 500 || size > 2 * 1024 * 1024) return false;
    if (isBadSubtitleLang(name)) return false;
    return true;
  });

  if (uniqueMp4s.length === 0 || subs.length === 0) return [];

  const subScore = (f) => {
    const n = f.name.toLowerCase();
    let s = 0;
    if (/\.(en|eng|english)\.(srt|vtt)$/i.test(n)) s += 50;
    if (/\.srt$/i.test(n)) s += 10;
    if (/\.asr\.(srt|vtt)$/i.test(n)) s -= 25;
    if (/\.forced\./i.test(n)) s -= 40;
    return s;
  };

  const pairs = [];
  const usedSubs = new Set();

  // Case 1: Single video item with matching English subtitle
  if (uniqueMp4s.length === 1) {
    const sortedSubs = [...subs].sort((a, b) => subScore(b) - subScore(a));
    return [{ mp4: uniqueMp4s[0], sub: sortedSubs[0] }];
  }

  // Case 2: Multi-episode archive — STRICT episode-code or exact normalized stem match!
  const subByCode = new Map();
  const subByStem = new Map();
  for (const s of subs) {
    const code = extractEpCode(s.name);
    if (code) {
      const arr = subByCode.get(code) || [];
      arr.push(s);
      subByCode.set(code, arr);
    }
    const stem = normalizeStem(s.name);
    if (stem) {
      const arr = subByStem.get(stem) || [];
      arr.push(s);
      subByStem.set(stem, arr);
    }
  }

  for (const mp4 of uniqueMp4s) {
    const stem = normalizeStem(mp4.name);
    const code = extractEpCode(mp4.name);
    let candidates = [];
    if (stem && subByStem.has(stem)) {
      candidates = subByStem.get(stem);
    } else if (code && subByCode.has(code)) {
      candidates = subByCode.get(code);
    }
    if (candidates.length === 0) continue;
    const best = [...candidates].sort((a, b) => subScore(b) - subScore(a))[0];
    if (usedSubs.has(best.name)) continue;
    usedSubs.add(best.name);
    pairs.push({ mp4, sub: best });
  }

  return pairs;
}

async function runPool(items, concurrency, fn) {
  let idx = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const cur = idx++;
      await fn(items[cur], cur);
    }
  });
  await Promise.all(workers);
}

async function main() {
  const existingUrls = new Set();
  if (fs.existsSync(REAL_CARTOONS_PATH)) {
    try {
      const rc = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(REAL_CARTOONS_PATH)).toString("utf8"));
      for (const ep of rc.episodes || []) {
        if (ep.videoUrl) existingUrls.add(ep.videoUrl);
      }
      console.log(`Loaded ${existingUrls.size} existing real-cartoons URLs for deduplication.`);
    } catch {
      // ignore
    }
  }

  const seenIdentifiers = new Set();
  const seriesItems = [];

  console.log("Searching Archive.org across animation franchises...");
  await runPool(SERIES_CATALOG, 6, async (series) => {
    const q = `${series.query} AND mediatype:movies AND (format:SubRip OR format:WebVTT) AND format:MPEG4 AND NOT collection:tvarchive AND NOT collection:newsandpublicaffairs`;
    const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=downloads&fl[]=collection&rows=${series.maxItems}&sort[]=downloads+desc&output=json`;
    try {
      const d = await fetchJsonWithTimeout(url, 12000);
      const docs = d?.response?.docs || [];
      let added = 0;
      for (const doc of docs) {
        const id = String(doc.identifier || "").trim();
        const title = String(doc.title || "").trim();
        const cols = Array.isArray(doc.collection) ? doc.collection.join(" ") : String(doc.collection || "");
        if (!id || seenIdentifiers.has(id)) continue;
        if (JUNK_TITLE_RE.test(title) || JUNK_TITLE_RE.test(id)) continue;
        if (JUNK_COLLECTION_RE.test(cols)) continue;
        if (!series.match.test(title) && !series.match.test(id)) continue;
        seenIdentifiers.add(id);
        seriesItems.push({ series, identifier: id, title });
        added++;
      }
      console.log(`  [${series.id}] ${added} candidate items (numFound=${d?.response?.numFound ?? 0})`);
    } catch (e) {
      console.log(`  [${series.id}] ERR: ${e.message}`);
    }
  });

  console.log(`\nInspecting metadata & verifying real English SRTs for ${seriesItems.length} items...`);

  const episodes = [];
  const usedVideoKeys = new Set();
  const seriesStats = new Map();
  let epCounter = 0;

  await runPool(seriesItems, 10, async ({ series, identifier, title }) => {
    try {
      const meta = await fetchJsonWithTimeout(`https://archive.org/metadata/${encodeURIComponent(identifier)}`, 10000);
      const m = meta?.metadata || {};
      if (m.access_restricted_item || meta?.is_dark) return;
      const cols = Array.isArray(m.collection) ? m.collection.join(" ") : String(m.collection || "");
      if (JUNK_COLLECTION_RE.test(cols)) return;
      const rawLang = Array.isArray(m.language) ? m.language.join(" ").toLowerCase() : String(m.language || "").toLowerCase();
      if (rawLang && !/(eng|english|\ben\b)/i.test(rawLang) && /(spa|spanish|fre|french|ger|german|ita|italian|por|portuguese|rus|russian|ara|arabic|jpn|japanese|kor|korean|chi|chinese|hin|hindi|tur|turkish)/i.test(rawLang)) {
        return;
      }

      const files = Array.isArray(meta?.files) ? meta.files : [];
      const pairs = matchVideoAndSubtitlePairs(files).slice(0, 60);
      if (pairs.length === 0) return;

      for (const { mp4, sub } of pairs) {
        const videoUrl = `https://archive.org/download/${encodeURIComponent(identifier)}/${mp4.name.split("/").map(encodeURIComponent).join("/")}`;
        if (existingUrls.has(videoUrl) || usedVideoKeys.has(videoUrl)) continue;

        const subUrl = `https://archive.org/download/${encodeURIComponent(identifier)}/${sub.name.split("/").map(encodeURIComponent).join("/")}`;
        let rawSub = "";
        try {
          rawSub = await fetchTextWithTimeout(subUrl, 12000, 1.5 * 1024 * 1024);
        } catch {
          continue;
        }
        const cues = parseSrtOrVtt(rawSub);
        if (!isRealEnglishDialogue(cues)) continue;

        const windows = sliceDialogueWindows(cues, {
          minLines: 10,
          minWords: 55,
          maxWindowSec: 150,
          maxGapSec: 14,
          maxWindows: pairs.length === 1 ? 8 : 3,
        });
        if (windows.length === 0) continue;

        usedVideoKeys.add(videoUrl);
        const displayTitle = cleanDisplayTitle(pairs.length === 1 ? title : mp4.name, title);
        const posterUrl = `https://archive.org/services/img/${encodeURIComponent(identifier)}`;
        const fullDur = Math.round(Number(mp4.length || cues[cues.length - 1].endSec || 0));

        // Create 1 episode per movie/video with multiple dialogue-rich scenes as parts (exact real-cartoons UX!)
        const parts = windows.map((w, wIdx) => ({
          partNumber: wIdx + 1,
          partTitleAr: `${series.nameAr} · مشهد ${wIdx + 1}`,
          partTitleEn: `Scene ${wIdx + 1}`,
          startSec: Number(w.startSec.toFixed(2)),
          endSec: Number(w.endSec.toFixed(2)),
          durationSec: Number((w.endSec - w.startSec).toFixed(2)),
          hasSynthesizedLines: false,
          lines: w.lines,
        }));

        const totalClipDurationSec = Math.round(parts.reduce((s, p) => s + p.durationSec, 0));
        const allLines = parts.flatMap((p) => p.lines);
        const level = estimateLevel(allLines);
        epCounter++;

        const ep = {
          id: `anim-${String(epCounter).padStart(5, "0")}`,
          index: epCounter,
          seriesId: series.id,
          seriesAr: series.nameAr,
          seriesEn: series.nameEn,
          level,
          title: displayTitle,
          arabicTitle: `${series.nameAr}: ${displayTitle}`,
          descriptionAr: `${allLines.length} جملة حوارية إنجليزية حقيقية موثّقة بالصوت والتوقيت (${parts.length} مشاهد منتقاة مليئة بالكلام).`,
          videoUrl,
          posterUrl,
          totalClipDurationSec,
          fullEpisodeDurationSec: fullDur || totalClipDurationSec,
          partCount: parts.length,
          spokenLineCount: allLines.length,
          sourceItem: identifier,
          parts,
        };
        episodes.push(ep);
        const st = seriesStats.get(series.id) || { episodes: 0, scenes: 0, lines: 0 };
        st.episodes += 1;
        st.scenes += parts.length;
        st.lines += allLines.length;
        seriesStats.set(series.id, st);
      }
    } catch {
      // skip failing metadata items
    }
  });

  // Sort nicely by series catalog order then title, and re-index cleanly
  const orderMap = new Map(SERIES_CATALOG.map((s, i) => [s.id, i]));
  episodes.sort((a, b) => {
    const oa = orderMap.get(a.seriesId) ?? 999;
    const ob = orderMap.get(b.seriesId) ?? 999;
    if (oa !== ob) return oa - ob;
    return b.spokenLineCount - a.spokenLineCount;
  });

  const levelCounts = [0, 0, 0, 0];
  let totalClips = 0;
  let totalLines = 0;
  episodes.forEach((ep, i) => {
    ep.index = i + 1;
    ep.id = `anim-${String(i + 1).padStart(5, "0")}`;
    levelCounts[ep.level] = (levelCounts[ep.level] || 0) + 1;
    totalClips += ep.parts.length;
    totalLines += ep.spokenLineCount;
  });

  const seriesMeta = SERIES_CATALOG.map((s) => {
    const st = seriesStats.get(s.id);
    if (!st || st.episodes === 0) return null;
    return {
      id: s.id,
      nameAr: s.nameAr,
      nameEn: s.nameEn,
      taglineAr: s.taglineAr,
      episodeCount: st.episodes,
      sceneCount: st.scenes,
      lineCount: st.lines,
    };
  }).filter(Boolean);

  const payload = {
    generatedAt: new Date().toISOString(),
    totalEpisodes: episodes.length,
    totalClips,
    totalLines,
    levelCounts,
    series: seriesMeta,
    episodes,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  const compressed = zlib.brotliCompressSync(Buffer.from(JSON.stringify(payload), "utf8"), {
    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 },
  });
  fs.writeFileSync(OUT_PATH, compressed);

  console.log("\n========================================");
  console.log(`SAVED: ${OUT_PATH}`);
  console.log(`Size: ${(compressed.length / 1024).toFixed(1)} KB`);
  console.log(`Series: ${seriesMeta.length}`);
  console.log(`Episodes/Videos: ${episodes.length}`);
  console.log(`Dialogue Scenes: ${totalClips}`);
  console.log(`Real Spoken English Lines: ${totalLines}`);
  console.log(`Level Counts [A1, A2, B1, B2]:`, levelCounts);
  console.log("----------------------------------------");
  for (const s of seriesMeta) {
    console.log(`  ${s.id.padEnd(26)} | vids: ${String(s.episodeCount).padStart(3)} | scenes: ${String(s.sceneCount).padStart(4)} | lines: ${String(s.lineCount).padStart(6)}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
