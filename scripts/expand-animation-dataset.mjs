import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const DATA_PATH = path.join(ROOT, "data", "animation-clips.json.br");
const REAL_CARTOONS_PATH = path.join(ROOT, "data", "real-cartoons.json.br");
const PUBLIC_GZ_PATH = path.join(ROOT, "public", "static-api", "animation-clips.gzbin");
const DIST_GZ_PATH = path.join(ROOT, "dist", "static-api", "animation-clips.gzbin");

const TARGET_NEW_EPISODES = 1000;

const EXPANSION_CATALOG = [
  {
    id: "dc-animated-universe",
    nameAr: "عالم DC للأنميشن",
    nameEn: "DC Animated Universe",
    taglineAr: "باتمان، سوبرمان، فرقة العدالة، شباب التايتنز",
    query: 'title:("superman the animated series" OR "justice league" OR "justice league unlimited" OR "teen titans" OR "young justice" OR "static shock" OR "batman the brave and the bold" OR "the batman 2004" OR "green lantern the animated series" OR "harley quinn")',
    match: /superman|justice[\s._-]*league|teen[\s._-]*titans|young[\s._-]*justice|static[\s._-]*shock|brave[\s._-]*and[\s._-]*the[\s._-]*bold|green[\s._-]*lantern|batman/i,
    maxItems: 60,
    maxPairsPerItem: 80,
  },
  {
    id: "marvel-animated",
    nameAr: "أنميشن مارفل",
    nameEn: "Marvel Animated Series",
    taglineAr: "سبايدرمان، إكس من، المنتقمون، أيرون مان",
    query: 'title:("spider-man" OR "spiderman" OR "spectacular spider-man" OR "x-men" OR "x-men evolution" OR "avengers earth" OR "avengers assemble" OR "iron man armored" OR "fantastic four" OR "wolverine and the x-men")',
    match: /spider[\s._-]*man|spiderman|x[\s._-]*men|avengers|iron[\s._-]*man|fantastic[\s._-]*four|wolverine/i,
    maxItems: 60,
    maxPairsPerItem: 80,
  },
  {
    id: "cartoon-network-classics",
    nameAr: "كلاسيكيات كرتون نتورك",
    nameEn: "Cartoon Network Classics",
    taglineAr: "وقت المغامرة، غامبول، العرض العادي، فتيات القوة، دكستر",
    query: 'title:("adventure time" OR "regular show" OR "gumball" OR "steven universe" OR "we bare bears" OR "samurai jack" OR "powerpuff girls" OR "dexter" OR "courage the cowardly dog" OR "johnny bravo" OR "ed edd" OR "chowder" OR "flapjack" OR "foster" OR "total drama" OR "clarence" OR "ben 10")',
    match: /adventure[\s._-]*time|regular[\s._-]*show|gumball|steven[\s._-]*universe|we[\s._-]*bare[\s._-]*bears|samurai[\s._-]*jack|powerpuff|dexter|courage|johnny[\s._-]*bravo|ed[\s._,]*edd|chowder|flapjack|foster|total[\s._-]*drama|clarence|ben[\s._-]*10/i,
    maxItems: 80,
    maxPairsPerItem: 80,
  },
  {
    id: "nickelodeon-classics",
    nameAr: "كلاسيكيات نيكلوديون",
    nameEn: "Nickelodeon Classics",
    taglineAr: "سبونج بوب، داني فانتوم، الأبوان السحريان، جيمي نيوترون، آفاتار",
    query: 'title:("spongebob" OR "danny phantom" OR "fairly oddparents" OR "jimmy neutron" OR "hey arnold" OR "rugrats" OR "avatar" OR "korra" OR "teenage mutant ninja turtles" OR "catdog" OR "rocko" OR "wild thornberrys" OR "my life as a teenage robot" OR "invader zim" OR "loud house" OR "angry beavers")',
    match: /spongebob|danny[\s._-]*phantom|fairly[\s._-]*odd|jimmy[\s._-]*neutron|hey[\s._-]*arnold|rugrats|avatar|airbender|korra|ninja[\s._-]*turtles|tmnt|catdog|rocko|thornberrys|teenage[\s._-]*robot|invader[\s._-]*zim|loud[\s._-]*house|angry[\s._-]*beavers/i,
    maxItems: 80,
    maxPairsPerItem: 80,
  },
  {
    id: "disney-tv-animation",
    nameAr: "مسلسلات ديزني الكرتونية",
    nameEn: "Disney TV Animation",
    taglineAr: "غرافيتي فولز، فينيس وفيرب، داك تيلز، كيم بوسيبل، بيت البومة",
    query: 'title:("gravity falls" OR "phineas and ferb" OR "ducktales" OR "darkwing duck" OR "kim possible" OR "the owl house" OR "amphibia" OR "star vs" OR "recess" OR "gargoyles" OR "talespin" OR "rescue rangers" OR "lilo and stitch" OR "americandragon" OR "american dragon" OR "randy cunningham")',
    match: /gravity[\s._-]*falls|phineas|ducktales|duck[\s._-]*tales|darkwing|kim[\s._-]*possible|owl[\s._-]*house|amphibia|star[\s._-]*vs|recess|gargoyles|talespin|rescue[\s._-]*rangers|lilo|american[\s._-]*dragon|randy[\s._-]*cunningham/i,
    maxItems: 80,
    maxPairsPerItem: 80,
  },
  {
    id: "looney-tom-jerry-classic",
    nameAr: "لوني تونز وتوم وجيري والكلاسيكيات",
    nameEn: "Looney Tunes & Classic Cartoons",
    taglineAr: "باغز باني، توم وجيري، سكوبي دو، فلينستونز، جيتسونز",
    query: 'title:("looney tunes" OR "bugs bunny" OR "merrie melodies" OR "tom and jerry" OR "scooby" OR "flintstones" OR "jetsons" OR "garfield" OR "pink panther" OR "yogi bear" OR "popeye" OR "animaniacs" OR "tiny toon" OR "inspector gadget" OR "smurfs")',
    match: /looney|bugs[\s._-]*bunny|merrie|tom[\s._-]*and[\s._-]*jerry|scooby|flintstones|jetsons|garfield|pink[\s._-]*panther|yogi|popeye|animaniacs|tiny[\s._-]*toon|inspector[\s._-]*gadget|smurfs/i,
    maxItems: 80,
    maxPairsPerItem: 80,
  },
  {
    id: "dreamworks-pixar-disney-movies",
    nameAr: "أفلام دريم ووركس وبيكسار وديزني",
    nameEn: "Animated Movies & Specials",
    taglineAr: "أفلام أنميشن كاملة وحوارات إنجليزية طبيعية",
    query: 'title:("zootopia" OR "big hero 6" OR "frozen" OR "tangled" OR "moana" OR "encanto" OR "wreck-it ralph" OR "finding nemo" OR "finding dory" OR "incredibles" OR "ratatouille" OR "wall-e" OR "inside out" OR "coco" OR "cars" OR "up" OR "toy story" OR "monsters inc" OR "shrek" OR "kung fu panda" OR "how to train your dragon" OR "megamind" OR "croods" OR "despicable me" OR "minions" OR "hotel transylvania" OR "sing" OR "zootropolis" OR "spider-verse" OR "spirited away" OR "howls moving castle" OR "princess mononoke" OR "totoro" OR "iron giant" OR "lilo" OR "tarzan" OR "mulan" OR "aladdin" OR "lion king" OR "hercules" OR "atlantis" OR "treasure planet" OR "coraline" OR "kubo" OR "paranorman" OR "rango" OR "wallace and gromit" OR "chicken run")',
    match: /.+/,
    maxItems: 90,
    maxPairsPerItem: 20,
  },
  {
    id: "modern-action-adventure-animation",
    nameAr: "مسلسلات مغامرة وأكشن كرتونية",
    nameEn: "Action & Adventure Animation",
    taglineAr: "النينجاجو، بوكيمون، سونيك، ترانسفورمرز، تين تايتنز",
    query: 'title:("transformers" OR "pokemon" OR "digimon" OR "sonic" OR "ninjago" OR "lego" OR "dragon prince" OR "she-ra" OR "voltron" OR "carmen sandiego" OR "hilda" OR "peanuts" OR "snoopy" OR "tintin" OR "arthur" OR "magic school bus" OR "my little pony" OR "thundercats" OR "he-man" OR "g.i. joe" OR "speed racer" OR "code lyoko" OR "winx" OR "miraculous")',
    match: /transformers|pokemon|pokémon|digimon|sonic|ninjago|lego|dragon[\s._-]*prince|she[\s._-]*ra|voltron|carmen[\s._-]*sandiego|hilda|peanuts|snoopy|tintin|arthur|magic[\s._-]*school|my[\s._-]*little[\s._-]*pony|thundercats|he[\s._-]*man|gi[\s._-]*joe|g\.i\.[\s._-]*joe|speed[\s._-]*racer|code[\s._-]*lyoko|winx|miraculous/i,
    maxItems: 80,
    maxPairsPerItem: 80,
  },
  {
    id: "anime-english-dub",
    nameAr: "أنمي مدبلج بالإنجليزية",
    nameEn: "English Dubbed Anime",
    taglineAr: "حلقات أنمي كلاسيكية وحديثة بترجمة إنجليزية متزامنة",
    query: 'subject:("anime") AND (title:("dub" OR "english" OR "ep" OR "episode" OR "season" OR "s01" OR "01"))',
    match: /.+/,
    maxItems: 70,
    maxPairsPerItem: 60,
  },
  {
    id: "archive-animated-series-broad",
    nameAr: "مسلسلات وأفلام أنميشن منوعة",
    nameEn: "More Animated Series & Films",
    taglineAr: "مكتبة واسعة من مسلسلات وأفلام الرسوم المتحركة الناطقة بالإنجليزية",
    query: 'subject:("animated series" OR "animated television" OR "animated television series" OR "cartoon series" OR "saturday morning cartoon" OR "animated film" OR "animated movie" OR "animation")',
    match: /.+/,
    maxItems: 150,
    maxPairsPerItem: 50,
  },
  {
    id: "archive-cartoons-broad-2",
    nameAr: "كرتون ومغامرات إضافية",
    nameEn: "Additional Cartoons",
    taglineAr: "مقاطع كرتونية إضافية بحوارات إنجليزية حقيقية",
    query: 'subject:("cartoons" OR "cartoon" OR "animated shorts" OR "classic cartoons" OR "2d animation" OR "3d animation" OR "computer animation")',
    match: /.+/,
    maxItems: 150,
    maxPairsPerItem: 50,
  },
];

const JUNK_TITLE_RE =
  /\b(midi|soundtrack|ost|score|review|podcast|commentary|reaction|essay|analysis|explained|iceberg|theory|trailer|teaser|tv\s*spot|commercial|promo|opening\s*logo|closing\s*logo|logo\s*variation|bumper|dvd[\s-]*rom|printable|origami|iso\b|disc\s*image|walkthrough|gameplay|let'?s\s*play|speedrun|tiktok|instagram|youtube\s*short|mashup|amv|gmv|parody|meme|dubstep|remix|karaoke|music\s*video|lyrics|concert|musical\b|press\s*conference|behind\s*the\s*scenes|making\s*of|interview|news|bulletin|lecture|webinar|tutorial|course|udemy|blender\s*2\.|blender\s*3\.|blender\s*4\.|character\s*creator|rigging|modeling|documentary|unboxing|toy\s*review|ytp\b|youtube\s*poop|lost\s*media|compilation\s*of\s*logos|bumper|continuity|ad\s*break|station\s*id|sign[\s-]*off|fan[\s-]*made\s*trailer|ranking|tier\s*list|top\s*10|facts\s*about|secrets\s*in|easter\s*eggs|breakdown|retrospective|video\s*essay|recap|pitch\s*meeting|honest\s*trailer|cinemasins|porn|hentai|nsfw|xxx|adult\s*only|sex\b|erotic)\b/i;

const JUNK_COLLECTION_RE =
  /\b(tvarchive|newsandpublicaffairs|podcasts|audio|software|cdrom)\b/i;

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
  if (parts.length === 3) return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  if (parts.length === 2) return Number(parts[0]) * 60 + Number(parts[1]);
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
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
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
  const deduped = [];
  for (const c of cues) {
    const prev = deduped[deduped.length - 1];
    if (prev && Math.abs(c.startSec - prev.startSec) < 0.8 && c.en.toLowerCase() === prev.en.toLowerCase()) {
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
    if (words.some((w) => COMMON_ENGLISH_WORDS.has(w))) cuesWithEng++;
  }
  if (alphaChars < 120 || totalWords < 45) return false;
  if (latinChars / alphaChars < 0.92) return false;
  if (cuesWithEng / cues.length < 0.44) return false;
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
  const maxWindowSec = opts.maxWindowSec ?? 135;
  const maxGapSec = opts.maxGapSec ?? 14;
  const maxWindows = opts.maxWindows ?? 3;

  if (cues.length < minLines) return [];
  const rawWindows = [];
  let i = 0;
  while (i < cues.length) {
    const startCue = cues[i];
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

  const lastEnd = cues[cues.length - 1].endSec;
  const filtered = lastEnd > 600 ? rawWindows.filter((w) => w.startSec < lastEnd - 150) : rawWindows;
  const pool = filtered.length >= 1 ? filtered : rawWindows;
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

async function fetchTextWithTimeout(url, timeoutMs = 11000, maxBytes = 1.5 * 1024 * 1024) {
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
    if (/\b(trailer|teaser|preview|sample|opening|ending|credits|logo|promo|commercial|ac3|eac3|dts)\b/i.test(name)) return false;
    return true;
  });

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
    if (size < 500 || size > 1.8 * 1024 * 1024) return false;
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

  if (uniqueMp4s.length === 1) {
    const sortedSubs = [...subs].sort((a, b) => subScore(b) - subScore(a));
    return [{ mp4: uniqueMp4s[0], sub: sortedSubs[0] }];
  }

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

  const pairs = [];
  const usedSubs = new Set();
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
  if (!fs.existsSync(DATA_PATH)) {
    throw new Error(`Existing dataset not found: ${DATA_PATH}`);
  }
  const existing = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(DATA_PATH)).toString("utf8"));
  const originalEpisodes = Array.isArray(existing.episodes) ? existing.episodes : [];
  console.log(`Loaded ${originalEpisodes.length} EXISTING episodes (will be kept FIRST in exact order!).`);

  const usedVideoUrls = new Set();
  const usedTitleKeys = new Set();
  const seenSourceItems = new Set();
  for (const ep of originalEpisodes) {
    if (ep.videoUrl) usedVideoUrls.add(ep.videoUrl);
    if (ep.title) usedTitleKeys.add(ep.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());
    if (ep.sourceItem) seenSourceItems.add(ep.sourceItem);
  }
  if (fs.existsSync(REAL_CARTOONS_PATH)) {
    try {
      const rc = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(REAL_CARTOONS_PATH)).toString("utf8"));
      for (const ep of rc.episodes || []) {
        if (ep.videoUrl) usedVideoUrls.add(ep.videoUrl);
      }
    } catch {
      // ignore
    }
  }

  const candidateItems = [];
  const seenIdentifiers = new Set();

  console.log("Searching Archive.org for ~1,000+ additional verified animated items...");
  await runPool(EXPANSION_CATALOG, 6, async (series) => {
    const q = `${series.query} AND mediatype:movies AND (format:SubRip OR format:WebVTT) AND format:MPEG4 AND NOT collection:tvarchive AND NOT collection:newsandpublicaffairs`;
    const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=downloads&fl[]=collection&rows=${series.maxItems}&sort[]=downloads+desc&output=json`;
    try {
      const d = await fetchJsonWithTimeout(url, 15000);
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
        // Allow re-checking multi-episode items we previously only sliced partially or skipped
        candidateItems.push({ series, identifier: id, title, alreadyHad: seenSourceItems.has(id) });
        added++;
      }
      console.log(`  [${series.id}] ${added} candidates (numFound=${d?.response?.numFound ?? 0})`);
    } catch (e) {
      console.log(`  [${series.id}] ERR: ${e.message}`);
    }
  });

  // Sort candidates so brand-new identifiers come FIRST
  candidateItems.sort((a, b) => Number(a.alreadyHad) - Number(b.alreadyHad));
  console.log(`\nTotal candidate Archive.org items: ${candidateItems.length}`);

  const newEpisodes = [];
  let stopEarly = false;
  let inspected = 0;

  await runPool(candidateItems, 14, async ({ series, identifier, title }) => {
    if (stopEarly || newEpisodes.length >= TARGET_NEW_EPISODES) {
      stopEarly = true;
      return;
    }
    inspected++;
    try {
      const meta = await fetchJsonWithTimeout(`https://archive.org/metadata/${encodeURIComponent(identifier)}`, 9000);
      const m = meta?.metadata || {};
      if (m.access_restricted_item || meta?.is_dark) return;
      const cols = Array.isArray(m.collection) ? m.collection.join(" ") : String(m.collection || "");
      if (JUNK_COLLECTION_RE.test(cols)) return;
      const rawLang = Array.isArray(m.language) ? m.language.join(" ").toLowerCase() : String(m.language || "").toLowerCase();
      if (
        rawLang &&
        !/(eng|english|\ben\b)/i.test(rawLang) &&
        /(spa|spanish|fre|french|ger|german|ita|italian|por|portuguese|rus|russian|ara|arabic|jpn|japanese|kor|korean|chi|chinese|hin|hindi|tur|turkish)/i.test(rawLang)
      ) {
        return;
      }

      const files = Array.isArray(meta?.files) ? meta.files : [];
      const pairs = matchVideoAndSubtitlePairs(files).slice(0, series.maxPairsPerItem);
      if (pairs.length === 0) return;

      for (const { mp4, sub } of pairs) {
        if (newEpisodes.length >= TARGET_NEW_EPISODES) {
          stopEarly = true;
          return;
        }
        const videoUrl = `https://archive.org/download/${encodeURIComponent(identifier)}/${mp4.name.split("/").map(encodeURIComponent).join("/")}`;
        if (usedVideoUrls.has(videoUrl)) continue;
        const displayTitle = cleanDisplayTitle(pairs.length === 1 ? title : mp4.name, title);
        const titleKey = displayTitle.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
        if (JUNK_TITLE_RE.test(displayTitle) || (titleKey.length >= 6 && usedTitleKeys.has(titleKey))) continue;

        const subUrl = `https://archive.org/download/${encodeURIComponent(identifier)}/${sub.name.split("/").map(encodeURIComponent).join("/")}`;
        let rawSub = "";
        try {
          rawSub = await fetchTextWithTimeout(subUrl, 10000, 1.5 * 1024 * 1024);
        } catch {
          continue;
        }
        const cues = parseSrtOrVtt(rawSub);
        if (!isRealEnglishDialogue(cues)) continue;

        const windows = sliceDialogueWindows(cues, {
          minLines: 10,
          minWords: 55,
          maxWindowSec: 135,
          maxGapSec: 14,
          maxWindows: pairs.length === 1 ? 3 : 2,
        });
        if (windows.length === 0) continue;

        if (usedVideoUrls.has(videoUrl) || (titleKey.length >= 6 && usedTitleKeys.has(titleKey))) continue;
        usedVideoUrls.add(videoUrl);
        if (titleKey.length >= 6) usedTitleKeys.add(titleKey);

        const posterUrl = `https://archive.org/services/img/${encodeURIComponent(identifier)}`;
        const fullDur = Math.round(Number(mp4.length || cues[cues.length - 1].endSec || 0));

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
        const nextNum = originalEpisodes.length + newEpisodes.length + 1;

        newEpisodes.push({
          id: `anim-${String(nextNum).padStart(5, "0")}`,
          index: nextNum,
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
        });

        if (newEpisodes.length % 100 === 0) {
          console.log(`  Progress: +${newEpisodes.length} new verified episodes (inspected ${inspected}/${candidateItems.length} items)`);
        }
      }
    } catch {
      // skip failing metadata item
    }
  });

  // STRICT GUARANTEE: All 473 original episodes stay FIRST in exact order!
  const allEpisodes = [...originalEpisodes, ...newEpisodes];
  const levelCounts = [0, 0, 0, 0];
  let totalClips = 0;
  let totalLines = 0;
  const seriesStats = new Map();
  const seriesMetaById = new Map();

  for (const s of existing.series || []) {
    seriesMetaById.set(s.id, { ...s, episodeCount: 0, sceneCount: 0, lineCount: 0 });
  }
  for (const s of EXPANSION_CATALOG) {
    if (!seriesMetaById.has(s.id)) {
      seriesMetaById.set(s.id, {
        id: s.id,
        nameAr: s.nameAr,
        nameEn: s.nameEn,
        taglineAr: s.taglineAr,
        episodeCount: 0,
        sceneCount: 0,
        lineCount: 0,
      });
    }
  }

  for (let i = 0; i < allEpisodes.length; i++) {
    const ep = allEpisodes[i];
    // Keep original ids & indices untouched for existing 473 episodes
    if (i >= originalEpisodes.length) {
      ep.index = i + 1;
      ep.id = `anim-${String(i + 1).padStart(5, "0")}`;
    }
    levelCounts[ep.level] = (levelCounts[ep.level] || 0) + 1;
    const pLen = Array.isArray(ep.parts) ? ep.parts.length : 0;
    const lLen = Number(ep.spokenLineCount || 0);
    totalClips += pLen;
    totalLines += lLen;
    const st = seriesStats.get(ep.seriesId) || { episodes: 0, scenes: 0, lines: 0 };
    st.episodes += 1;
    st.scenes += pLen;
    st.lines += lLen;
    seriesStats.set(ep.seriesId, st);
  }

  const seriesMeta = [];
  for (const [id, meta] of seriesMetaById.entries()) {
    const st = seriesStats.get(id);
    if (!st || st.episodes === 0) continue;
    seriesMeta.push({
      ...meta,
      episodeCount: st.episodes,
      sceneCount: st.scenes,
      lineCount: st.lines,
    });
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    totalEpisodes: allEpisodes.length,
    totalClips,
    totalLines,
    levelCounts,
    series: seriesMeta,
    episodes: allEpisodes,
  };

  const rawJson = Buffer.from(JSON.stringify(payload), "utf8");
  const brBuf = zlib.brotliCompressSync(rawJson, {
    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 },
  });
  fs.writeFileSync(DATA_PATH, brBuf);

  const gzBuf = zlib.gzipSync(rawJson, { level: 6 });
  fs.mkdirSync(path.dirname(PUBLIC_GZ_PATH), { recursive: true });
  fs.writeFileSync(PUBLIC_GZ_PATH, gzBuf);
  if (fs.existsSync(path.dirname(DIST_GZ_PATH))) {
    fs.writeFileSync(DIST_GZ_PATH, gzBuf);
  }

  console.log("\n========================================");
  console.log(`EXISTING KEPT FIRST: ${originalEpisodes.length} (${originalEpisodes[0]?.id} .. ${originalEpisodes[originalEpisodes.length - 1]?.id})`);
  console.log(`NEW ADDED AFTER:     ${newEpisodes.length}`);
  console.log(`TOTAL EPISODES:      ${allEpisodes.length}`);
  console.log(`TOTAL SCENES:        ${totalClips}`);
  console.log(`TOTAL SPOKEN LINES:  ${totalLines}`);
  console.log(`LEVEL COUNTS [A1..B2]:`, levelCounts);
  console.log(`data/*.json.br:      ${(brBuf.length / 1024 / 1024).toFixed(2)} MB`);
  console.log(`public/*.gzbin:      ${(gzBuf.length / 1024 / 1024).toFixed(2)} MB`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
