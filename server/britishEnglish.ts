// Authentic British English (en-GB) orthographic, lexical, medical & pronunciation transformer

const EXACT_WORD_REPLACEMENTS: Record<string, string> = {
  // -or -> -our
  color: "colour",
  colors: "colours",
  colored: "coloured",
  coloring: "colouring",
  colorful: "colourful",
  colorless: "colourless",
  discolor: "discolour",
  discolored: "discoloured",
  flavor: "flavour",
  flavors: "flavours",
  flavored: "flavoured",
  flavoring: "flavouring",
  flavorful: "flavourful",
  humor: "humour",
  humors: "humours",
  humored: "humoured",
  humorous: "humorous",
  labor: "labour",
  labors: "labours",
  labored: "laboured",
  laboring: "labouring",
  laborer: "labourer",
  laborers: "labourers",
  neighbor: "neighbour",
  neighbors: "neighbours",
  neighbored: "neighboured",
  neighboring: "neighbouring",
  neighborhood: "neighbourhood",
  neighborhoods: "neighbourhoods",
  honor: "honour",
  honors: "honours",
  honored: "honoured",
  honoring: "honouring",
  honorable: "honourable",
  honorably: "honourably",
  favor: "favour",
  favors: "favours",
  favored: "favoured",
  favoring: "favouring",
  favorite: "favourite",
  favorites: "favourites",
  favorable: "favourable",
  favorably: "favourably",
  behavior: "behaviour",
  behaviors: "behaviours",
  behavioral: "behavioural",
  harbor: "harbour",
  harbors: "harbours",
  harbored: "harboured",
  harboring: "harbouring",
  odor: "odour",
  odors: "odours",
  odorless: "odourless",
  rumor: "rumour",
  rumors: "rumours",
  rumored: "rumoured",
  tumor: "tumour",
  tumors: "tumours",
  vigor: "vigour",
  vigorous: "vigorous",
  splendor: "splendour",
  armor: "armour",
  armored: "armoured",
  candor: "candour",
  glamor: "glamour",
  parlor: "parlour",
  parlors: "parlours",
  savior: "saviour",
  endeavor: "endeavour",
  endeavors: "endeavours",
  endeavored: "endeavoured",
  endeavoring: "endeavouring",
  valour: "valour",
  valor: "valour",

  // -er -> -re
  center: "centre",
  centers: "centres",
  centered: "centred",
  centering: "centring",
  theater: "theatre",
  theaters: "theatres",
  meter: "metre",
  meters: "metres",
  kilometer: "kilometre",
  kilometers: "kilometres",
  centimeter: "centimetre",
  centimeters: "centimetres",
  millimeter: "millimetre",
  millimeters: "millimetres",
  liter: "litre",
  liters: "litres",
  milliliter: "millilitre",
  milliliters: "millilitres",
  fiber: "fibre",
  fibers: "fibres",
  caliber: "calibre",
  somber: "sombre",
  meager: "meagre",
  luster: "lustre",
  specter: "spectre",
  saber: "sabre",

  // -ize -> -ise / -yze -> -yse
  organize: "organise",
  organizes: "organises",
  organized: "organised",
  organizing: "organising",
  organization: "organisation",
  organizations: "organisations",
  organizational: "organisational",
  realize: "realise",
  realizes: "realises",
  realized: "realised",
  realizing: "realising",
  realization: "realisation",
  recognize: "recognise",
  recognizes: "recognises",
  recognized: "recognised",
  recognizing: "recognising",
  apologize: "apologise",
  apologizes: "apologises",
  apologized: "apologised",
  apologizing: "apologising",
  analyze: "analyse",
  analyzes: "analyses",
  analyzed: "analysed",
  analyzing: "analysing",
  paralyze: "paralyse",
  paralyzed: "paralysed",
  paralyzing: "paralysing",
  catalyze: "catalyse",
  memorize: "memorise",
  memorized: "memorised",
  memorizing: "memorising",
  summarize: "summarise",
  summarizes: "summarises",
  summarized: "summarised",
  summarizing: "summarising",
  emphasize: "emphasise",
  emphasizes: "emphasises",
  emphasized: "emphasised",
  emphasizing: "emphasising",
  criticize: "criticise",
  criticized: "criticised",
  criticizing: "criticising",
  prioritize: "prioritise",
  prioritized: "prioritised",
  prioritizing: "prioritising",
  optimize: "optimise",
  optimized: "optimised",
  optimizing: "optimising",
  optimization: "optimisation",
  customize: "customise",
  customized: "customised",
  customizing: "customising",
  utilize: "utilise",
  utilized: "utilised",
  utilizing: "utilising",
  utilization: "utilisation",
  minimize: "minimise",
  minimized: "minimised",
  minimizing: "minimising",
  maximize: "maximise",
  maximized: "maximised",
  maximizing: "maximising",
  stabilize: "stabilise",
  stabilized: "stabilised",
  stabilizing: "stabilising",
  visualize: "visualise",
  visualized: "visualised",
  visualizing: "visualising",
  sterilize: "sterilise",
  sterilized: "sterilised",
  sterilizing: "sterilising",
  sterilization: "sterilisation",
  sanitize: "sanitise",
  sanitized: "sanitised",
  sanitizing: "sanitising",
  immunize: "immunise",
  immunized: "immunised",
  immunization: "immunisation",
  authorize: "authorise",
  authorized: "authorised",
  authorization: "authorisation",
  hospitalize: "hospitalise",
  hospitalized: "hospitalised",
  hospitalization: "hospitalisation",
  categorize: "categorise",
  categorized: "categorised",
  specialize: "specialise",
  specializes: "specialises",
  specialized: "specialised",
  specializing: "specialising",
  normalize: "normalise",
  normalized: "normalised",
  modernize: "modernise",
  modernized: "modernised",
  summarizeing: "summarising",
  sympathize: "sympathise",
  sympathized: "sympathised",
  socialize: "socialise",
  socialized: "socialised",
  characterize: "characterise",
  characterized: "characterised",
  capitalize: "capitalise",
  capitalized: "capitalised",
  synchronize: "synchronise",
  synchronized: "synchronised",
  generalize: "generalise",
  generalized: "generalised",
  personalize: "personalise",
  personalized: "personalised",
  finalize: "finalise",
  finalized: "finalised",
  neutralize: "neutralise",
  neutralized: "neutralised",

  // -se -> -ce
  defense: "defence",
  defenses: "defences",
  offense: "offence",
  offenses: "offences",
  pretense: "pretence",

  // Doubled L
  traveler: "traveller",
  travelers: "travellers",
  traveling: "travelling",
  traveled: "travelled",
  canceled: "cancelled",
  canceling: "cancelling",
  counselor: "counsellor",
  counselors: "counsellors",
  counseling: "counselling",
  counseled: "counselled",
  modeling: "modelling",
  modeled: "modelled",
  labeled: "labelled",
  labeling: "labelling",
  marveled: "marvelled",
  marveling: "marvelling",
  signaled: "signalled",
  signaling: "signalling",
  fueled: "fuelled",
  fueling: "fuelling",
  jewelry: "jewellery",
  woolen: "woollen",
  quarreled: "quarrelled",
  quarreling: "quarrelling",
  leveled: "levelled",
  leveling: "levelling",
  dialed: "dialled",
  dialing: "dialling",

  // Medical & scientific ae / oe & British clinical forms
  pediatric: "paediatric",
  pediatrics: "paediatrics",
  pediatrician: "paediatrician",
  pediatricians: "paediatricians",
  anesthesia: "anaesthesia",
  anesthetic: "anaesthetic",
  anesthetics: "anaesthetics",
  anesthesiology: "anaesthesiology",
  anesthesiologist: "anaesthetist",
  anemia: "anaemia",
  anemic: "anaemic",
  edema: "oedema",
  esophagus: "oesophagus",
  esophageal: "oesophageal",
  diarrhea: "diarrhoea",
  hemorrhage: "haemorrhage",
  hemorrhaging: "haemorrhaging",
  hemorrhagic: "haemorrhagic",
  hematology: "haematology",
  hematologist: "haematologist",
  hemoglobin: "haemoglobin",
  hemophilia: "haemophilia",
  fetus: "foetus",
  fetal: "foetal",
  orthopedic: "orthopaedic",
  orthopedics: "orthopaedics",
  orthopedist: "orthopaedist",
  gynecology: "gynaecology",
  gynecologist: "gynaecologist",
  gynecological: "gynaecological",
  leukemia: "leukaemia",
  cesarean: "caesarean",
  ameba: "amoeba",
  estrogen: "oestrogen",
  acetaminophen: "paracetamol",
  epinephrine: "adrenaline",
  norepinephrine: "noradrenaline",

  // Miscellaneous UK orthography
  gray: "grey",
  grays: "greys",
  grayish: "greyish",
  aging: "ageing",
  judgment: "judgement",
  judgments: "judgements",
  plow: "plough",
  plows: "ploughs",
  plowed: "ploughed",
  plowing: "ploughing",
  mold: "mould",
  molds: "moulds",
  molded: "moulded",
  smolder: "smoulder",
  smoldering: "smouldering",
  tire: "tyre",
  tires: "tyres",
  checkbook: "chequebook",
  paycheck: "paycheque",
  airplane: "aeroplane",
  airplanes: "aeroplanes",
  aluminum: "aluminium",
  catalog: "catalogue",
  catalogs: "catalogues",
  dialog: "dialogue",
  dialogs: "dialogues",
  monolog: "monologue",
  prolog: "prologue",
  epilog: "epilogue",
  analog: "analogue",
  cozy: "cosy",
  cozier: "cosier",
  coziest: "cosiest",
  cozily: "cosily",
  donut: "doughnut",
  donuts: "doughnuts",
  pajamas: "pyjamas",
  skeptical: "sceptical",
  skeptic: "sceptic",
  skepticism: "scepticism",
  maneuver: "manoeuvre",
  maneuvers: "manoeuvres",
  maneuvered: "manoeuvred",
  sulfur: "sulphur",
  sulfate: "sulphate",
  artifact: "artefact",
  artifacts: "artefacts",
  fulfill: "fulfil",
  fulfills: "fulfils",
  skillful: "skilful",
  skillfully: "skilfully",
  willful: "wilful",
  installment: "instalment",
  installments: "instalments",
  enroll: "enrol",
  enrolls: "enrols",
  enrollment: "enrolment",
  whiskey: "whisky",
  yogurt: "yoghurt",
  checkered: "chequered",
  draft: "draught",
  pajama: "pyjama",

  // Everyday US -> UK lexical vocabulary (meaning-safe!)
  apartment: "flat",
  apartments: "flats",
  elevator: "lift",
  elevators: "lifts",
  sidewalk: "pavement",
  sidewalks: "pavements",
  truck: "lorry",
  trucks: "lorries",
  subway: "underground",
  vacation: "holiday",
  vacations: "holidays",
  cookie: "biscuit",
  cookies: "biscuits",
  candy: "sweets",
  candies: "sweets",
  flashlight: "torch",
  flashlights: "torches",
  garbage: "rubbish",
  trash: "rubbish",
  movie: "film",
  movies: "films",
  cellphone: "mobile phone",
  restroom: "toilet",
  restrooms: "toilets",
  drugstore: "chemist",
  drugstores: "chemists",
  zipcode: "postcode",
  gasoline: "petrol",
  mom: "mum",
  mommy: "mummy",
  soccer: "football",
  sneakers: "trainers",
  sweater: "jumper",
  sweaters: "jumpers",
  diaper: "nappy",
  diapers: "nappies",
  stroller: "pushchair",
  pacifier: "dummy",
  closet: "wardrobe",
  closets: "wardrobes",
  faucet: "tap",
  faucets: "taps",
  stove: "cooker",
  mailbox: "postbox",
  mailman: "postman",
  eraser: "rubber",
  principal: "headteacher",
  recess: "breaktime",
  attorney: "solicitor",
  attorneys: "solicitors",
  bandaid: "plaster",
  program: "programme",
  programs: "programmes",
};

const PHRASE_REPLACEMENTS: Array<[RegExp, string | ((match: string, p?: string) => string)]> = [
  [/\bmovie theater(s)?\b/gi, (_, p) => (p ? "cinemas" : "cinema")],
  [/\bcell phone(s)?\b/gi, (_, p) => (p ? "mobile phones" : "mobile phone")],
  [/\bfrench fries\b/gi, "chips"],
  [/\bpotato chips\b/gi, "crisps"],
  [/\btrash can(s)?\b/gi, (_, p) => (p ? "dustbins" : "dustbin")],
  [/\bgarbage can(s)?\b/gi, (_, p) => (p ? "dustbins" : "dustbin")],
  [/\bemergency room\b/gi, "A&E"],
  [/\boperating room(s)?\b/gi, (_, p) => (p ? "operating theatres" : "operating theatre")],
  [/\bdoctor's office\b/gi, "GP surgery"],
  [/\bband-aid(s)?\b/gi, (_, p) => (p ? "plasters" : "plaster")],
  [/\bzip code(s)?\b/gi, (_, p) => (p ? "postcodes" : "postcode")],
  [/\bparking lot(s)?\b/gi, (_, p) => (p ? "car parks" : "car park")],
  [/\bcrosswalk(s)?\b/gi, (_, p) => (p ? "zebra crossings" : "zebra crossing")],
  [/\bin the fall\b/gi, "in the autumn"],
  [/\bduring the fall\b/gi, "during the autumn"],
  [/\blast fall\b/gi, "last autumn"],
  [/\bnext fall\b/gi, "next autumn"],
  [/\bevery fall\b/gi, "every autumn"],
  [/\bgas station(s)?\b/gi, (_, p) => (p ? "petrol stations" : "petrol station")],
  [/\bicu\b/g, "ICU"],
];

function applyCasePattern(source: string, replacement: string): string {
  if (!source || !replacement) return replacement;
  if (source === source.toUpperCase() && /[A-Z]/.test(source)) {
    return replacement.toUpperCase();
  }
  if (/^[A-Z]/.test(source)) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

const SINGLE_WORD_REGEX = /\b[A-Za-z]+\b/g;

export function toBritishEnglishText(text: string): string {
  if (!text || !/[A-Za-z]/.test(text)) return text;

  let out = text;
  // Preserve "computer program" / "software program" as US-international "program" in tech contexts
  const hasTechContext = /\b(software|computer|code|coding|python|java|script|compiler)\b/i.test(out);

  for (const [pattern, rep] of PHRASE_REPLACEMENTS) {
    out = out.replace(pattern, (match, ...args) => {
      const replacement = typeof rep === "function" ? rep(match, args[0] as string | undefined) : rep;
      return applyCasePattern(match, replacement);
    });
  }

  out = out.replace(SINGLE_WORD_REGEX, (word) => {
    const lower = word.toLowerCase();
    if (hasTechContext && (lower === "program" || lower === "programs")) {
      return word;
    }
    const mapped = EXACT_WORD_REPLACEMENTS[lower];
    if (!mapped) return word;
    return applyCasePattern(word, mapped);
  });

  return out;
}

const ARABIC_LEXICAL_PRON_UPDATES: Array<[string, string, string]> = [
  ["apartment", "أپارتمنت", "فلات"],
  ["flat", "أبارتمنت", "فلات"],
  ["elevator", "إليفيتور", "ليفت"],
  ["lift", "إليفيتر", "ليفت"],
  ["truck", "تراك", "لوري"],
  ["subway", "صب واي", "أندرغراوند"],
  ["vacation", "فاكيشن", "هوليداي"],
  ["cookie", "كوكي", "بِسكِت"],
  ["candy", "كاندي", "سويتس"],
  ["flashlight", "فلاشلايت", "تورش"],
  ["garbage", "غاربج", "رَبِش"],
  ["trash", "تراش", "رَبِش"],
  ["movie", "موفي", "فِلم"],
  ["restroom", "ريستروم", "تويلِت"],
  ["drugstore", "دراغستور", "كِمِست"],
  ["acetaminophen", "أسيتامينوفين", "باراسيتامول"],
  ["epinephrine", "إيبينيفرين", "أدرينالين"],
  ["airplane", "إيربلاين", "إيروبلين"],
  ["aluminum", "ألومينوم", "ألومينيوم"],
  ["sidewalk", "سايدووك", "بَيفمَنت"],
  ["schedule", "سكيجول", "شِدْيُول"],
  ["tomato", "توميتو", "تُوماتو"],
  ["water", "ووتر", "وُوتَا"],
  ["better", "بيتر", "بِتَا"],
];

export function toBritishPronAr(
  pron: string,
  originalText: string,
  britishText: string,
): string {
  if (!pron) return pron;
  let updated = pron;
  const origLower = originalText.toLowerCase();
  const britLower = britishText.toLowerCase();

  if (origLower !== britLower) {
    for (const [key, arOld, arNew] of ARABIC_LEXICAL_PRON_UPDATES) {
      if ((origLower.includes(key) || britLower.includes(key)) && updated.includes(arOld)) {
        updated = updated.split(arOld).join(arNew);
      }
    }
    // Single-word direct replacements for clear UK Arabic pron cues
    if (origLower.trim() === "schedule") return "شِدْيُول";
    if (origLower.trim() === "tomato") return "تُومَاتُو";
    if (origLower.trim() === "vitamin") return "ڤِيتَمِن";
    if (origLower.trim() === "mobile phone" || britLower.trim() === "mobile phone") {
      return "مُوبَايْل فُون";
    }
    if (britLower.trim() === "flat" && origLower.trim() === "apartment") return "فْلَات";
    if (britLower.trim() === "lift" && origLower.trim() === "elevator") return "لِفْت";
    if (britLower.trim() === "lorry" && origLower.trim() === "truck") return "لُورِي";
    if (britLower.trim() === "holiday" && origLower.trim() === "vacation") return "هُولِيدَاي";
    if (britLower.trim() === "biscuit" && origLower.trim() === "cookie") return "بِسْكِت";
    if (britLower.trim() === "sweets" && (origLower.trim() === "candy" || origLower.trim() === "candies")) {
      return "سْوِيتْس";
    }
    if (britLower.trim() === "torch" && origLower.trim() === "flashlight") return "تُورْتْش";
    if (britLower.trim() === "rubbish" && (origLower.trim() === "trash" || origLower.trim() === "garbage")) {
      return "رَبِش";
    }
    if (britLower.trim() === "film" && origLower.trim() === "movie") return "فِلْم";
    if (britLower.trim() === "chemist" && origLower.trim() === "drugstore") return "كِمِسْت";
    if (britLower.trim() === "petrol" && origLower.trim() === "gasoline") return "پِتْرُول";
    if (britLower.trim() === "paracetamol") return "بَارَاسِيتَامُول";
    if (britLower.trim() === "adrenaline") return "أَدْرِينَالِين";
    if (britLower.trim() === "aeroplane") return "إِيرُوبْلَيْن";
    if (britLower.trim() === "aluminium") return "أَلْيُومِنْيَم";
    if (britLower.trim() === "centre") return "سِنْتَر";
    if (britLower.trim() === "theatre") return "ثِيَتَر";
    if (britLower.trim() === "colour") return "كَلَا";
    if (britLower.trim() === "favourite") return "فَيْڤْرِت";
    if (britLower.trim() === "pavement") return "پَيْڤْمَنْت";
    if (britLower.trim() === "underground") return "أَنْدَرْغْرَاوْنْد";
    if (britLower.trim() === "toilet") return "تُويْلِت";
    if (britLower.trim() === "mum") return "مَم";
    if (britLower.trim() === "football") return "فُوتْبُول";
    if (britLower.trim() === "trainers") return "تْرَيْنَرْز";
    if (britLower.trim() === "jumper") return "جَمْپَر";
    if (britLower.trim() === "queue") return "كْيُو";
    if (britLower.trim() === "solicitor") return "سُولِيسِتَر";
  }

  return updated;
}

export function isBritishLang(lang: unknown): boolean {
  if (typeof lang !== "string") return false;
  const norm = lang.trim().toLowerCase().replace(/_/g, "-");
  return norm === "en-gb" || norm === "en-uk";
}

export function convertWordTupleToBritish<T extends [string, string, string, number] | Array<string | number>>(
  row: T,
): T {
  const orig = String(row[0] ?? "");
  const ukText = toBritishEnglishText(orig);
  const ukPron = toBritishPronAr(String(row[1] ?? ""), orig, ukText);
  if (ukText === orig && ukPron === String(row[1] ?? "")) return row;
  const copy = [...row] as T;
  copy[0] = ukText;
  copy[1] = ukPron;
  return copy;
}

export function convertSentenceToBritish<T extends { text: string; pron: string }>(s: T): T {
  const ukText = toBritishEnglishText(s.text);
  const ukPron = toBritishPronAr(s.pron, s.text, ukText);
  if (ukText === s.text && ukPron === s.pron) return s;
  return { ...s, text: ukText, pron: ukPron };
}

export function convertStageToBritish<
  T extends {
    words: Array<{ key: string; target: string; pron: string; gloss: string }>;
    sentences: Array<{ id?: number; key: string; target: string; pron: string; gloss: string }>;
  },
>(stage: T): T {
  return {
    ...stage,
    words: stage.words.map((w) => {
      const target = toBritishEnglishText(w.target);
      const pron = toBritishPronAr(w.pron, w.target, target);
      return { ...w, target, pron };
    }),
    sentences: stage.sentences.map((s) => {
      const target = toBritishEnglishText(s.target);
      const pron = toBritishPronAr(s.pron, s.target, target);
      return { ...s, target, pron };
    }),
  };
}

export function convertStorySummaryToBritish<T extends { title: string }>(story: T): T {
  const title = toBritishEnglishText(story.title);
  return title === story.title ? story : { ...story, title };
}

export function convertStoryFullToBritish<
  T extends {
    version: { title: string; lines: string[]; pron: string[] };
  },
>(story: T): T {
  const lines = story.version.lines.map((l) => toBritishEnglishText(l));
  const pron = story.version.pron.map((p, idx) =>
    toBritishPronAr(p, story.version.lines[idx] ?? "", lines[idx] ?? ""),
  );
  return {
    ...story,
    version: {
      ...story.version,
      title: toBritishEnglishText(story.version.title),
      lines,
      pron,
    },
  };
}

export function convertSpecialtyMetaToBritish<
  T extends { nameEn: string; taglineAr: string },
>(meta: T): T {
  return {
    ...meta,
    nameEn: toBritishEnglishText(meta.nameEn),
  };
}

export function convertSpecialtyBucketToBritish<
  T extends {
    meta: { nameEn: string; taglineAr: string };
    words: Array<string | number>[];
    sentences: Array<string | number>[];
  },
>(bucket: T): T {
  return {
    ...bucket,
    meta: convertSpecialtyMetaToBritish(bucket.meta),
    words: bucket.words.map((row) => convertWordTupleToBritish(row)),
    sentences: bucket.sentences.map((row) => convertWordTupleToBritish(row)),
  };
}

export function convertRealCartoonListToBritish<
  T extends {
    items: Array<{ title: string }>;
  },
>(res: T): T {
  return {
    ...res,
    items: res.items.map((item) => ({
      ...item,
      title: toBritishEnglishText(item.title),
    })),
  };
}

export function convertRealCartoonEpisodeToBritish<
  T extends {
    title: string;
    parts: Array<{
      partTitleEn: string;
      lines: Array<{ en: string; pron: string }>;
    }>;
  },
>(ep: T): T {
  return {
    ...ep,
    title: toBritishEnglishText(ep.title),
    parts: ep.parts.map((part) => ({
      ...part,
      partTitleEn: toBritishEnglishText(part.partTitleEn),
      lines: part.lines.map((line) => {
        const en = toBritishEnglishText(line.en);
        const pron = toBritishPronAr(line.pron, line.en, en);
        return en === line.en && pron === line.pron ? line : { ...line, en, pron };
      }),
    })),
  };
}

export function convertSchoolPayloadToBritish<T>(value: T): T {
  if (typeof value === "string") {
    return toBritishEnglishText(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => convertSchoolPayloadToBritish(item)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === "id" || k === "stage" || k === "gradeId" || k === "type") {
        out[k] = v;
      } else {
        out[k] = convertSchoolPayloadToBritish(v);
      }
    }
    return out as T;
  }
  return value;
}

