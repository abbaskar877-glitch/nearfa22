import type {
  AlphabetEntry,
  BeginnerWord,
  LevelZeroLesson,
} from "./levelZeroData";

const CLIENT_UK_WORDS: Record<string, string> = {
  color: "colour",
  colors: "colours",
  favorite: "favourite",
  favorites: "favourites",
  center: "centre",
  theater: "theatre",
  apartment: "flat",
  elevator: "lift",
  truck: "lorry",
  subway: "underground",
  vacation: "holiday",
  cookie: "biscuit",
  cookies: "biscuits",
  candy: "sweets",
  candies: "sweets",
  flashlight: "torch",
  garbage: "rubbish",
  trash: "rubbish",
  movie: "film",
  movies: "films",
  restroom: "toilet",
  drugstore: "chemist",
  pharmacy: "chemist",
  mom: "mum",
  mommy: "mummy",
  soccer: "football",
  sneakers: "trainers",
  sweater: "jumper",
  closet: "wardrobe",
  faucet: "tap",
  stove: "cooker",
  eraser: "rubber",
  gray: "grey",
  airplane: "aeroplane",
  airplanes: "aeroplanes",
  aluminum: "aluminium",
  catalog: "catalogue",
  dialog: "dialogue",
  donut: "doughnut",
  pajamas: "pyjamas",
  yogurt: "yoghurt",
  tire: "tyre",
  license: "licence",
  practice: "practise",
  neighbor: "neighbour",
  neighborhood: "neighbourhood",
  hospital: "hospital",
  schedule: "schedule",
  water: "water",
};

const UK_PRON_MAP: Record<string, string> = {
  colour: "كَلَا",
  colours: "كَلَاز",
  favourite: "فَيْڤْرِت",
  flat: "فْلَات",
  lift: "لِفْت",
  lorry: "لُورِي",
  underground: "أَنْدَرْغْرَاوْنْد",
  holiday: "هُولِيدَاي",
  biscuit: "بِسْكِت",
  sweets: "سْوِيتْس",
  torch: "تُورْتْش",
  rubbish: "رَبِش",
  film: "فِلْم",
  toilet: "تُويْلِت",
  chemist: "كِمِسْت",
  mum: "مَم",
  football: "فُوتْبُول",
  trainers: "تْرَيْنَرْز",
  jumper: "جَمْپَر",
  wardrobe: "وُورْدْرُوب",
  tap: "تَاپ",
  cooker: "كُوكَا",
  rubber: "رَبَا",
  grey: "غْرَيْ",
  aeroplane: "إِيرُوبْلَيْن",
  schedule: "شِدْيُول",
  water: "وُوتَا",
  zebra: "زِبْرَا",
  zed: "زِد",
};

function preserveCase(orig: string, next: string): string {
  if (orig === orig.toUpperCase() && /[A-Z]/.test(orig)) return next.toUpperCase();
  if (/^[A-Z]/.test(orig)) return next.charAt(0).toUpperCase() + next.slice(1);
  return next;
}

export function toBritishClientText(text: string): string {
  if (!text || !/[A-Za-z]/.test(text)) return text;
  let out = text
    .replace(/\bcell phone(s)?\b/gi, (_, p) => (p ? "mobile phones" : "mobile phone"))
    .replace(/\bfrench fries\b/gi, "chips")
    .replace(/\bpotato chips\b/gi, "crisps")
    .replace(/\bin the fall\b/gi, "in the autumn");

  out = out.replace(/\b[A-Za-z]+\b/g, (w) => {
    const mapped = CLIENT_UK_WORDS[w.toLowerCase()];
    return mapped ? preserveCase(w, mapped) : w;
  });
  return out;
}

export function localizeAlphabetBoard(
  board: AlphabetEntry[],
  lang: string,
): AlphabetEntry[] {
  if (lang !== "en-gb") return board;
  return board.map((entry) => {
    const isZ = entry.upper === "Z";
    return {
      ...entry,
      nameAr: isZ ? "زِد (Zed)" : entry.nameAr,
      tipAr: isZ
        ? "في اللهجة البريطانية يُنطق حرف Z باسم «زِد / Zed» وليس «زي»."
        : entry.tipAr,
      words: entry.words.map((w) => {
        const ukEn = toBritishClientText(w.en);
        const mappedPron = UK_PRON_MAP[ukEn.toLowerCase()];
        return {
          ...w,
          en: ukEn,
          phonetic: mappedPron ?? w.phonetic,
        };
      }),
    };
  });
}

export function localizeBeginnerWordBank(
  bank: BeginnerWord[],
  lang: string,
): BeginnerWord[] {
  if (lang !== "en-gb") return bank;
  return bank.map((w) => {
    const en = toBritishClientText(w.en);
    const ukWordKey = en.trim().toLowerCase();
    const phonetic = UK_PRON_MAP[ukWordKey] ?? w.phonetic;
    return {
      ...w,
      en,
      phonetic,
      replyEn: w.replyEn ? toBritishClientText(w.replyEn) : w.replyEn,
      exampleEn: w.exampleEn ? toBritishClientText(w.exampleEn) : w.exampleEn,
    };
  });
}

export function localizeLevelZeroLessons(
  lessons: LevelZeroLesson[],
  lang: string,
): LevelZeroLesson[] {
  if (lang !== "en-gb") return lessons;
  return lessons.map((lesson) => ({
    ...lesson,
    items: lesson.items.map((item) => {
      const main =
        item.letterSpeech === "Z"
          ? item.main
          : toBritishClientText(item.main);
      const speechText = toBritishClientText(item.speechText);
      const arabicPhonetic =
        item.letterSpeech === "Z"
          ? "زِد (Zed)"
          : UK_PRON_MAP[speechText.toLowerCase()] ?? item.arabicPhonetic;
      const tipAr =
        item.letterSpeech === "Z"
          ? "في اللهجة البريطانية يُنطق حرف Z باسم «زِد / Zed»."
          : item.tipAr;
      return {
        ...item,
        main,
        speechText,
        arabicPhonetic,
        tipAr,
        exampleEn: item.exampleEn ? toBritishClientText(item.exampleEn) : item.exampleEn,
        extraWords: item.extraWords?.map((ew) => {
          const ukEn = toBritishClientText(ew.en);
          return {
            ...ew,
            en: ukEn,
            phonetic: UK_PRON_MAP[ukEn.toLowerCase()] ?? ew.phonetic,
          };
        }),
      };
    }),
    questions: lesson.questions.map((q) => ({
      ...q,
      audioText: q.audioText ? toBritishClientText(q.audioText) : q.audioText,
      visualPrompt: q.visualPrompt ? toBritishClientText(q.visualPrompt) : q.visualPrompt,
      options: q.options.map((opt) => toBritishClientText(opt)),
      answer: toBritishClientText(q.answer),
    })),
  }));
}
