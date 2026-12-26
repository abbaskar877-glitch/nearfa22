import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  BookmarkPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  GitCompare,
  Layers,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { recordGoalActivity } from "../lib/goals";
import {
  getLangInfo,
  getTargetTextDir,
  speak,
  stopAllSpeech,
  usePrefs,
} from "../lib/prefs";
import { addOrUpdateReviewItem } from "../lib/reviewStore";
import { recordStudyActivity } from "../lib/studyActivity";
import { cn } from "../lib/utils";

type LabTab = "irregular" | "tenses" | "phrasal";
type TimelineKind =
  | "repeat"
  | "now-span"
  | "past-to-now"
  | "past-point"
  | "past-span"
  | "before-past"
  | "future-point"
  | "future-span"
  | "before-future";

interface VerbEntry {
  v1: string;
  v2: string;
  v3: string;
  ar: string;
  example: string;
  exampleAr?: string;
  pron?: string;
  core?: boolean;
  pattern?: string;
}

interface PatternFilterOption {
  id: string;
  label: string;
}

interface TenseCard {
  id: string;
  group: "present" | "past" | "future" | "mood";
  nameTarget: string;
  nameAr: string;
  whenAr: string;
  signals: string;
  affirmative: string;
  negative: string;
  question: string;
  timeline?: TimelineKind;
}

interface ConfusingPairCard {
  id: string;
  titleAr: string;
  leftTitle: string;
  leftEx: string;
  leftAr: string;
  rightTitle: string;
  rightEx: string;
  rightAr: string;
  ruleAr: string;
}

interface TenseQuizItem {
  sentence: string;
  options: string[];
  correct: string;
  whyAr: string;
}

interface PhrasalOrExpressionItem {
  id: string;
  verb: string;
  root: string;
  ar: string;
  cat: string;
  example: string;
  exampleAr: string;
  quizBlank: string;
}

interface VerbsLabPayload {
  lang: string;
  langNameAr: string;
  systemTitleAr: string;
  systemSubtitleAr: string;
  tabLabels: {
    verbs: string;
    tenses: string;
    expressions: string;
  };
  columns: [string, string, string];
  drillConfig: {
    col1Label: string;
    col2Label: string;
    col3Label: string;
    col2Placeholder: string;
    col3Placeholder: string;
  };
  patternFilters: PatternFilterOption[];
  verbs: VerbEntry[];
  supportsEnglishInteractive12Tenses?: boolean;
  tenseGroups: Array<{ id: string; label: string }>;
  tenses: TenseCard[];
  confusingPairs: ConfusingPairCard[];
  tenseQuiz: TenseQuizItem[];
  expressions: PhrasalOrExpressionItem[];
  expressionRoots: Array<{ id: string; label: string }>;
}

interface TenseVerbConfig {
  id: string;
  labelAr: string;
  base: string;
  sForm: string;
  ing: string;
  v2: string;
  v3: string;
  object: string;
}

const TENSE_VERBS: TenseVerbConfig[] = [
  { id: "work", labelAr: "يعمل (work)", base: "work", sForm: "works", ing: "working", v2: "worked", v3: "worked", object: "on the project" },
  { id: "study", labelAr: "يدرس (study)", base: "study", sForm: "studies", ing: "studying", v2: "studied", v3: "studied", object: "English every day" },
  { id: "write", labelAr: "يكتب (write)", base: "write", sForm: "writes", ing: "writing", v2: "wrote", v3: "written", object: "the report" },
  { id: "speak", labelAr: "يتحدث (speak)", base: "speak", sForm: "speaks", ing: "speaking", v2: "spoke", v3: "spoken", object: "with the client" },
  { id: "travel", labelAr: "يسافر (travel)", base: "travel", sForm: "travels", ing: "traveling", v2: "traveled", v3: "traveled", object: "to Europe" },
  { id: "build", labelAr: "يبني (build)", base: "build", sForm: "builds", ing: "building", v2: "built", v3: "built", object: "a new app" },
];

type SubjectKey = "I" | "She" | "They";

function build12EnglishTenses(v: TenseVerbConfig, subj: SubjectKey, british: boolean): TenseCard[] {
  const isThird = subj === "She";
  const isI = subj === "I";
  const doAux = isThird ? "does" : "do";
  const doNeg = isThird ? "doesn't" : "don't";
  const bePres = isI ? "am" : isThird ? "is" : "are";
  const bePresNeg = isI ? "am not" : isThird ? "isn't" : "aren't";
  const bePast = isThird || isI ? "was" : "were";
  const bePastNeg = isThird || isI ? "wasn't" : "weren't";
  const haveAux = isThird ? "has" : "have";
  const haveNeg = isThird ? "hasn't" : "haven't";
  const presMain = isThird ? v.sForm : v.base;
  const qSubj = isI ? "I" : subj.toLowerCase();
  const ing = british && v.id === "travel" ? "travelling" : v.ing;
  const v2 = british && v.id === "travel" ? "travelled" : v.v2;
  const v3 = british && v.id === "travel" ? "travelled" : v.v3;

  return [
    {
      id: "en-ps",
      group: "present",
      nameTarget: "Present Simple",
      nameAr: "المضارع البسيط",
      whenAr: "للعادات اليومية، الروتين، والحقائق الثابتة",
      signals: "every day · usually · always",
      affirmative: `${subj} ${presMain} ${v.object}.`,
      negative: `${subj} ${doNeg} ${v.base} ${v.object}.`,
      question: `${doAux[0].toUpperCase()}${doAux.slice(1)} ${qSubj} ${v.base} ${v.object}?`,
      timeline: "repeat",
    },
    {
      id: "en-pc",
      group: "present",
      nameTarget: "Present Continuous",
      nameAr: "المضارع المستمر",
      whenAr: "لفعل يحدث الآن في هذه اللحظة أو مؤقتاً هذه الفترة",
      signals: "right now · at the moment · currently",
      affirmative: `${subj} ${bePres} ${ing} ${v.object} right now.`,
      negative: `${subj} ${bePresNeg} ${ing} ${v.object} right now.`,
      question: `${bePres[0].toUpperCase()}${bePres.slice(1)} ${qSubj} ${ing} ${v.object}?`,
      timeline: "now-span",
    },
    {
      id: "en-pp",
      group: "present",
      nameTarget: "Present Perfect",
      nameAr: "المضارع التام",
      whenAr: "لفعل حدث بالماضي ولا يزال أثره أو نتيجته مهمّة الآن",
      signals: "already · just · yet · since · for",
      affirmative: `${subj} ${haveAux} already ${v3} ${v.object}.`,
      negative: `${subj} ${haveNeg} ${v3} ${v.object} yet.`,
      question: `${haveAux[0].toUpperCase()}${haveAux.slice(1)} ${qSubj} ${v3} ${v.object} yet?`,
      timeline: "past-to-now",
    },
    {
      id: "en-ppc",
      group: "present",
      nameTarget: "Present Perfect Continuous",
      nameAr: "المضارع التام المستمر",
      whenAr: "لفعل بدأ في الماضي وما زال مستمراً حتى الآن (يركّز على المدة)",
      signals: "for two hours · since morning · lately",
      affirmative: `${subj} ${haveAux} been ${ing} ${v.object} for two hours.`,
      negative: `${subj} ${haveNeg} been ${ing} ${v.object} for long.`,
      question: `${haveAux[0].toUpperCase()}${haveAux.slice(1)} ${qSubj} been ${ing} ${v.object} all day?`,
      timeline: "past-to-now",
    },
    {
      id: "en-pas",
      group: "past",
      nameTarget: "Past Simple",
      nameAr: "الماضي البسيط",
      whenAr: "لفعل بدأ وانتهى تماماً في وقت محدد في الماضي",
      signals: "yesterday · last week · in 2023",
      affirmative: `${subj} ${v2} ${v.object} yesterday.`,
      negative: `${subj} didn't ${v.base} ${v.object} yesterday.`,
      question: `Did ${qSubj} ${v.base} ${v.object} yesterday?`,
      timeline: "past-point",
    },
    {
      id: "en-pac",
      group: "past",
      nameTarget: "Past Continuous",
      nameAr: "الماضي المستمر",
      whenAr: "لفعل كان مستمراً في لحظة ما بالماضي (غالباً قطعه فعل آخر)",
      signals: "while · when · at 8 PM yesterday",
      affirmative: `${subj} ${bePast} ${ing} ${v.object} when you called.`,
      negative: `${subj} ${bePastNeg} ${ing} ${v.object} at that time.`,
      question: `${bePast[0].toUpperCase()}${bePast.slice(1)} ${qSubj} ${ing} ${v.object} when I called?`,
      timeline: "past-span",
    },
    {
      id: "en-pap",
      group: "past",
      nameTarget: "Past Perfect",
      nameAr: "الماضي التام",
      whenAr: "لفعل اكتمل قبل وقوع فعل آخر في الماضي (الأسبق زمنياً)",
      signals: "before · by the time · already",
      affirmative: `${subj} had ${v3} ${v.object} before the deadline.`,
      negative: `${subj} hadn't ${v3} ${v.object} before the meeting.`,
      question: `Had ${qSubj} ${v3} ${v.object} before I arrived?`,
      timeline: "before-past",
    },
    {
      id: "en-papc",
      group: "past",
      nameTarget: "Past Perfect Continuous",
      nameAr: "الماضي التام المستمر",
      whenAr: "لفعل استمر لفترة متواصلة قبل نقطة معينة في الماضي",
      signals: "for hours before · all week until",
      affirmative: `${subj} had been ${ing} ${v.object} for hours before taking a break.`,
      negative: `${subj} hadn't been ${ing} ${v.object} for long.`,
      question: `Had ${qSubj} been ${ing} ${v.object} before we met?`,
      timeline: "before-past",
    },
    {
      id: "en-fs",
      group: "future",
      nameTarget: "Future Simple (will)",
      nameAr: "المستقبل البسيط",
      whenAr: "للقرارات السريعة، الوعود، والتوقعات المستقبلية",
      signals: "tomorrow · next week · soon",
      affirmative: `${subj} will ${v.base} ${v.object} tomorrow.`,
      negative: `${subj} won't ${v.base} ${v.object} tomorrow.`,
      question: `Will ${qSubj} ${v.base} ${v.object} tomorrow?`,
      timeline: "future-point",
    },
    {
      id: "en-fc",
      group: "future",
      nameTarget: "Future Continuous",
      nameAr: "المستقبل المستمر",
      whenAr: "لفعل سيكون مستمراً في وقت محدد في المستقبل",
      signals: "this time tomorrow · at 10 AM tomorrow",
      affirmative: `${subj} will be ${ing} ${v.object} this time tomorrow.`,
      negative: `${subj} won't be ${ing} ${v.object} this time tomorrow.`,
      question: `Will ${qSubj} be ${ing} ${v.object} at 10 AM tomorrow?`,
      timeline: "future-span",
    },
    {
      id: "en-fp",
      group: "future",
      nameTarget: "Future Perfect",
      nameAr: "المستقبل التام",
      whenAr: "لفعل سيكون قد اكتمل تماماً قبل وقت محدد في المستقبل",
      signals: "by Friday · by next year · before noon",
      affirmative: `${subj} will have ${v3} ${v.object} by Friday.`,
      negative: `${subj} won't have ${v3} ${v.object} by Friday.`,
      question: `Will ${qSubj} have ${v3} ${v.object} by Friday?`,
      timeline: "before-future",
    },
    {
      id: "en-fpc",
      group: "future",
      nameTarget: "Future Perfect Continuous",
      nameAr: "المستقبل التام المستمر",
      whenAr: "لبيان مدة استمرار فعل حتى لحظة معينة في المستقبل",
      signals: "by December · for three years by then",
      affirmative: `By June, ${qSubj} will have been ${ing} ${v.object} for a full year.`,
      negative: `By June, ${qSubj} won't have been ${ing} ${v.object} that long.`,
      question: `Will ${qSubj} have been ${ing} ${v.object} for a year by June?`,
      timeline: "before-future",
    },
  ];
}

function TenseTimelineSvg({ kind }: { kind: TimelineKind }) {
  return (
    <svg viewBox="0 0 240 34" className="mt-2 h-8 w-full max-w-[260px]" fill="none" aria-hidden="true">
      <line x1="12" y1="18" x2="228" y2="18" stroke="currentColor" className="text-border" strokeWidth="2" strokeLinecap="round" />
      <line x1="120" y1="8" x2="120" y2="28" stroke="currentColor" className="text-muted-foreground/60" strokeWidth="1.5" strokeDasharray="2 2" />
      <text x="120" y="33" textAnchor="middle" className="fill-muted-foreground text-[7px] font-bold">NOW</text>

      {kind === "repeat" && (
        <>
          {[55, 88, 120, 152, 185].map((cx) => (
            <circle key={cx} cx={cx} cy="18" r="3.5" className="fill-primary" />
          ))}
        </>
      )}
      {kind === "now-span" && (
        <>
          <rect x="96" y="12" width="48" height="12" rx="6" className="fill-primary/25 stroke-primary" strokeWidth="1.5" />
          <circle cx="120" cy="18" r="3.5" className="fill-primary" />
        </>
      )}
      {kind === "past-to-now" && (
        <>
          <line x1="56" y1="18" x2="120" y2="18" className="stroke-emerald-500" strokeWidth="4" strokeLinecap="round" />
          <circle cx="56" cy="18" r="3.5" className="fill-emerald-500" />
          <circle cx="120" cy="18" r="4" className="fill-emerald-600" />
        </>
      )}
      {kind === "past-point" && <circle cx="66" cy="18" r="5" className="fill-amber-500" />}
      {kind === "past-span" && (
        <>
          <rect x="38" y="12" width="56" height="12" rx="6" className="fill-amber-500/25 stroke-amber-500" strokeWidth="1.5" />
          <circle cx="72" cy="18" r="3" className="fill-amber-600" />
        </>
      )}
      {kind === "before-past" && (
        <>
          <circle cx="38" cy="18" r="4.5" className="fill-amber-600" />
          <line x1="43" y1="18" x2="82" y2="18" className="stroke-amber-500" strokeWidth="2" strokeDasharray="3 2" />
          <circle cx="86" cy="18" r="3.5" className="fill-muted-foreground" />
        </>
      )}
      {kind === "future-point" && <circle cx="176" cy="18" r="5" className="fill-sky-500" />}
      {kind === "future-span" && (
        <rect x="148" y="12" width="56" height="12" rx="6" className="fill-sky-500/25 stroke-sky-500" strokeWidth="1.5" />
      )}
      {kind === "before-future" && (
        <>
          <line x1="120" y1="18" x2="188" y2="18" className="stroke-sky-500" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="188" cy="18" r="4.5" className="fill-sky-600" />
        </>
      )}
    </svg>
  );
}

const VERBS_MASTERY_V1_KEY = "nearfa-verbs-mastery-v1";
const VERBS_MASTERY_V2_KEY = "nearfa-verbs-mastery-v2";

function loadVerbMasteryMap(): Record<string, Record<string, boolean>> {
  try {
    const rawV2 = localStorage.getItem(VERBS_MASTERY_V2_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (parsed && typeof parsed === "object") return parsed;
    }
    const rawV1 = localStorage.getItem(VERBS_MASTERY_V1_KEY);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1);
      if (parsedV1 && typeof parsedV1 === "object") {
        return { en: parsedV1 };
      }
    }
    return {};
  } catch {
    return {};
  }
}

function saveVerbMasteryMap(map: Record<string, Record<string, boolean>>) {
  try {
    localStorage.setItem(VERBS_MASTERY_V2_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event("lugha-sync"));
  } catch {
    // ignore
  }
}

function normalizeAnswer(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

function matchesForm(input: string, valid: string): boolean {
  const cleanIn = normalizeAnswer(input);
  if (!cleanIn) return false;
  return valid
    .split("/")
    .map((part) => normalizeAnswer(part.replace(/\([^)]*\)/g, "").trim()))
    .includes(cleanIn);
}

function cleanSpeechForm(form: string): string {
  return form.split("/")[0].replace(/\([^)]*\)/g, "").trim();
}

export function VerbsMasterLabPage() {
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const langInfo = getLangInfo(lang);
  const targetDir = getTargetTextDir(lang);

  const [tab, setTab] = useState<LabTab>("irregular");
  const [masteryByLang, setMasteryByLang] = useState<Record<string, Record<string, boolean>>>(() =>
    loadVerbMasteryMap(),
  );

  // Tab 1: Verbs & Drill
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<string>("all");
  const [drillOpen, setDrillOpen] = useState(false);
  const [drillIdx, setDrillIdx] = useState(0);
  const [v2Input, setV2Input] = useState("");
  const [v3Input, setV3Input] = useState("");
  const [drillChecked, setDrillChecked] = useState<null | { v2Ok: boolean; v3Ok: boolean }>(null);
  const [drillStreak, setDrillStreak] = useState(0);

  // Tab 2: Tenses & Comparator & Quiz
  const [selectedVerbId, setSelectedVerbId] = useState<string>(TENSE_VERBS[0].id);
  const [subject, setSubject] = useState<SubjectKey>("I");
  const [tenseGroup, setTenseGroup] = useState<string>("all");
  const [showCompare, setShowCompare] = useState(false);
  const [tenseQuizOpen, setTenseQuizOpen] = useState(false);
  const [tenseQuizIdx, setTenseQuizIdx] = useState(0);
  const [tenseQuizPick, setTenseQuizPick] = useState<string | null>(null);

  // Tab 3: Expressions / Phrasal Verbs & Quiz
  const [pvRoot, setPvRoot] = useState<string>("all");
  const [pvSearch, setPvSearch] = useState("");
  const [pvQuizOpen, setPvQuizOpen] = useState(false);
  const [pvQuizIdx, setPvQuizIdx] = useState(0);
  const [pvSelected, setPvSelected] = useState<string | null>(null);
  const [pvScore, setPvScore] = useState(0);

  useEffect(() => {
    setSearch("");
    setFilterMode("all");
    setDrillOpen(false);
    setDrillIdx(0);
    setV2Input("");
    setV3Input("");
    setDrillChecked(null);
    setTenseGroup("all");
    setShowCompare(false);
    setTenseQuizOpen(false);
    setTenseQuizIdx(0);
    setTenseQuizPick(null);
    setPvRoot("all");
    setPvSearch("");
    setPvQuizOpen(false);
    setPvQuizIdx(0);
    setPvSelected(null);
  }, [lang]);

  const { data: payload, isLoading, isError, refetch } = useQuery<VerbsLabPayload>({
    queryKey: ["verbs-lab", lang],
    queryFn: async () => {
      const res = await fetch(`/api/verbs-lab?lang=${encodeURIComponent(lang)}`);
      if (!res.ok) throw new Error("Failed to load verbs lab");
      return res.json();
    },
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 10,
  });

  const mastered = useMemo(() => masteryByLang[lang] ?? {}, [masteryByLang, lang]);
  const verbsList = payload?.verbs ?? [];
  const expressionsList = payload?.expressions ?? [];
  const confusingPairs = payload?.confusingPairs ?? [];
  const tenseQuizList = payload?.tenseQuiz ?? [];

  const filteredVerbs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return verbsList.filter((v) => {
      if (filterMode === "core" && !v.core) return false;
      if (filterMode === "done" && !mastered[v.v1]) return false;
      if (filterMode === "todo" && mastered[v.v1]) return false;
      if (
        filterMode !== "all" &&
        filterMode !== "core" &&
        filterMode !== "done" &&
        filterMode !== "todo" &&
        v.pattern !== filterMode
      ) {
        return false;
      }
      if (!q) return true;
      return (
        v.v1.toLowerCase().includes(q) ||
        v.v2.toLowerCase().includes(q) ||
        v.v3.toLowerCase().includes(q) ||
        v.ar.toLowerCase().includes(q) ||
        (v.pron && v.pron.toLowerCase().includes(q))
      );
    });
  }, [verbsList, search, filterMode, mastered]);

  const masteredCount = useMemo(
    () => verbsList.filter((v) => mastered[v.v1]).length,
    [verbsList, mastered],
  );

  const activeTenseVerb = useMemo(
    () => TENSE_VERBS.find((v) => v.id === selectedVerbId) ?? TENSE_VERBS[0],
    [selectedVerbId],
  );

  const displayedTenses = useMemo(() => {
    const source = payload?.supportsEnglishInteractive12Tenses
      ? build12EnglishTenses(activeTenseVerb, subject, lang === "en-gb")
      : payload?.tenses ?? [];
    if (tenseGroup === "all") return source;
    if (tenseGroup === "future") {
      return source.filter((t) => t.group === "future" || t.group === "mood");
    }
    return source.filter((t) => t.group === tenseGroup);
  }, [payload, activeTenseVerb, subject, lang, tenseGroup]);

  const filteredExpressions = useMemo(() => {
    const q = pvSearch.trim().toLowerCase();
    return expressionsList.filter((p) => {
      if (pvRoot !== "all" && p.root !== pvRoot) return false;
      if (!q) return true;
      return (
        p.verb.toLowerCase().includes(q) ||
        p.ar.toLowerCase().includes(q) ||
        p.example.toLowerCase().includes(q)
      );
    });
  }, [expressionsList, pvRoot, pvSearch]);

  const drillVerb = verbsList.length > 0 ? verbsList[drillIdx % verbsList.length] : null;
  const currentTenseQ = tenseQuizList.length > 0 ? tenseQuizList[tenseQuizIdx % tenseQuizList.length] : null;
  const pvQuizItem = expressionsList.length > 0 ? expressionsList[pvQuizIdx % expressionsList.length] : null;

  const pvQuizOptions = useMemo(() => {
    if (!pvQuizItem || expressionsList.length < 2) return [];
    const others = expressionsList.filter((p) => p.id !== pvQuizItem.id);
    const step = (pvQuizIdx * 5 + 3) % Math.max(1, others.length);
    const rawPicks = [
      pvQuizItem.verb,
      others[step % others.length]?.verb,
      others[(step + 2) % others.length]?.verb,
      others[(step + 5) % others.length]?.verb,
    ].filter((v): v is string => Boolean(v));
    return Array.from(new Set(rawPicks)).sort((a, b) => a.localeCompare(b));
  }, [pvQuizIdx, pvQuizItem, expressionsList]);

  const toggleMastered = (key: string) => {
    const wasMastered = Boolean(masteryByLang[lang]?.[key]);
    setMasteryByLang((prev) => {
      const current = prev[lang] ?? {};
      const next = {
        ...prev,
        [lang]: { ...current, [key]: !current[key] },
      };
      saveVerbMasteryMap(next);
      return next;
    });
    if (!wasMastered) {
      recordStudyActivity(lang);
      recordGoalActivity(lang, { words: 1, xp: 5 }, `verb:${lang}:${key}`);
    }
  };

  const handleCheckDrill = () => {
    if (!drillVerb) return;
    const v2Ok = matchesForm(v2Input, drillVerb.v2);
    const v3Ok = matchesForm(v3Input, drillVerb.v3);
    setDrillChecked({ v2Ok, v3Ok });
    if (v2Ok && v3Ok) {
      const wasMastered = Boolean(masteryByLang[lang]?.[drillVerb.v1]);
      setDrillStreak((s) => s + 1);
      setMasteryByLang((prev) => {
        const current = prev[lang] ?? {};
        const next = {
          ...prev,
          [lang]: { ...current, [drillVerb.v1]: true },
        };
        saveVerbMasteryMap(next);
        return next;
      });
      recordStudyActivity(lang);
      if (!wasMastered) {
        recordGoalActivity(lang, { words: 1, xp: 8 }, `verb:${lang}:${drillVerb.v1}`);
      }
      speak(
        `${cleanSpeechForm(drillVerb.v1)}, ${cleanSpeechForm(drillVerb.v2)}, ${cleanSpeechForm(drillVerb.v3)}`,
        lang,
        0.9,
      );
    } else {
      setDrillStreak(0);
    }
  };

  const handleNextDrill = () => {
    setV2Input("");
    setV3Input("");
    setDrillChecked(null);
    if (verbsList.length > 0) {
      setDrillIdx((i) => (i + 7) % verbsList.length);
    }
  };

  const saveToReview = (target: string, meaningAr: string, exampleEn?: string) => {
    addOrUpdateReviewItem(
      {
        kind: "word",
        target,
        meaningAr,
        exampleEn,
        lang,
        sourceType: "dictionary",
        sourceLabelAr: "مختبر الأفعال والأزمنة",
        sourceUrl: "/verbs-lab",
      },
      { asManual: true, bumpDueNow: true },
    );
    toast.success("تم الحفظ في مراجعتك الذكية.");
  };

  return (
    <div dir="rtl" className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/" onClick={() => stopAllSpeech()} aria-label="رجوع">
              <ChevronRight />
            </Link>
          </Button>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-extrabold tracking-tight text-foreground">
              مختبر الأفعال والأزمنة · {payload?.langNameAr ?? langInfo.name}
            </h1>
            <p className="truncate text-[11px] font-medium text-muted-foreground tabular-nums">
              {verbsList.length} فعلاً · {displayedTenses.length || payload?.tenses.length || 0} زمناً وصيغة · {expressionsList.length} تركيباً
            </p>
          </div>

          <span className="shrink-0 text-xs font-extrabold text-primary tabular-nums">
            {masteredCount}/{verbsList.length || 0}
          </span>
        </div>

        <div className="mx-auto flex max-w-4xl gap-1.5 px-4 pb-3">
          {[
            { id: "irregular" as const, label: payload?.tabLabels.verbs ?? "الأفعال والتصريف", icon: Flame },
            { id: "tenses" as const, label: payload?.tabLabels.tenses ?? "الأزمنة والصيغ", icon: Clock },
            { id: "phrasal" as const, label: payload?.tabLabels.expressions ?? "الأفعال المركّبة", icon: Layers },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  stopAllSpeech();
                  setTab(item.id);
                }}
                className={cn(
                  "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-4 px-4 pt-4">
        {isLoading && !payload && (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center">
            <Loader2 className="size-6 animate-spin text-primary" />
            <p className="text-sm font-bold text-muted-foreground">
              جاري تجهيز مختبر الأفعال لـ {langInfo.name}...
            </p>
          </div>
        )}

        {isError && !payload && (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
            <p className="text-sm font-bold text-foreground">تعذّر تحميل بيانات الأفعال لهذه اللغة.</p>
            <Button size="sm" onClick={() => refetch()}>
              إعادة المحاولة
            </Button>
          </div>
        )}

        {payload && (
          <>
            {/* Concise System Summary Bar */}
            <section className="rounded-2xl border border-border/80 bg-card/60 px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-extrabold text-foreground">{payload.systemTitleAr}</h2>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  {payload.columns.join(" · ")}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {payload.systemSubtitleAr}
              </p>
            </section>

            {/* TAB 1: VERBS & CONJUGATIONS */}
            {tab === "irregular" && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="relative min-w-[200px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={`ابحث بالعربي أو بـ ${payload.langNameAr}...`}
                      className="h-10 w-full rounded-xl border border-border bg-card pr-9 pl-3 text-sm text-foreground outline-none focus:border-primary"
                    />
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      setDrillOpen((o) => !o);
                      setDrillChecked(null);
                      setV2Input("");
                      setV3Input("");
                    }}
                    variant={drillOpen ? "outline" : "default"}
                    className="h-10 rounded-xl px-4 text-xs font-bold whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="ml-1.5 size-3.5" />
                    {drillOpen ? "إغلاق الاختبار" : "اختبار التصريف"}
                  </Button>
                </div>

                {drillOpen && drillVerb && (
                  <section className="surface space-y-4 rounded-2xl p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          {payload.drillConfig.col1Label}
                        </span>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2">
                          <span dir={targetDir} className="text-xl font-black text-primary">
                            {drillVerb.v1}
                          </span>
                          <span className="text-sm font-bold text-foreground">— {drillVerb.ar}</span>
                        </div>
                      </div>
                      <div className="text-left text-xs font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                        سلسلة: {drillStreak}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                          {payload.drillConfig.col2Label}
                        </label>
                        <input
                          dir={targetDir}
                          value={v2Input}
                          onChange={(e) => setV2Input(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              if (drillChecked) handleNextDrill();
                              else handleCheckDrill();
                            }
                          }}
                          placeholder={payload.drillConfig.col2Placeholder}
                          className={cn(
                            "min-h-11 w-full rounded-2xl border border-border bg-background px-3.5 text-sm font-bold text-foreground outline-none focus:border-primary",
                            targetDir === "rtl" ? "text-right" : "text-left",
                          )}
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                          {payload.drillConfig.col3Label}
                        </label>
                        <input
                          dir={targetDir}
                          value={v3Input}
                          onChange={(e) => setV3Input(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              if (drillChecked) handleNextDrill();
                              else handleCheckDrill();
                            }
                          }}
                          placeholder={payload.drillConfig.col3Placeholder}
                          className={cn(
                            "min-h-11 w-full rounded-2xl border border-border bg-background px-3.5 text-sm font-bold text-foreground outline-none focus:border-primary",
                            targetDir === "rtl" ? "text-right" : "text-left",
                          )}
                        />
                      </div>
                    </div>

                    {drillChecked && (
                      <div
                        className={cn(
                          "rounded-2xl border px-4 py-3 text-sm",
                          drillChecked.v2Ok && drillChecked.v3Ok
                            ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                            : "border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-300",
                        )}
                      >
                        <div className="flex items-center gap-2 font-extrabold">
                          {drillChecked.v2Ok && drillChecked.v3Ok ? (
                            <>
                              <CheckCircle2 className="size-4" />
                              <span>إجابة ممتازة!</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="size-4" />
                              <span>التصريف الصحيح:</span>
                            </>
                          )}
                        </div>
                        <p
                          dir={targetDir}
                          className={cn(
                            "mt-1 font-mono text-sm font-bold",
                            targetDir === "rtl" ? "text-right" : "text-left",
                          )}
                        >
                          {drillVerb.v1} → {drillVerb.v2} → {drillVerb.v3}
                        </p>
                        <p
                          dir={targetDir}
                          className={cn(
                            "mt-1 text-xs opacity-90",
                            targetDir === "rtl" ? "text-right" : "text-left",
                          )}
                        >
                          {drillVerb.example}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {!drillChecked ? (
                        <Button onClick={handleCheckDrill} className="min-h-11 flex-1 rounded-2xl font-extrabold">
                          تحقّق من الإجابة
                        </Button>
                      ) : (
                        <Button onClick={handleNextDrill} className="min-h-11 flex-1 rounded-2xl font-extrabold">
                          الفعل التالي
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        onClick={() =>
                          speak(
                            `${cleanSpeechForm(drillVerb.v1)}, ${cleanSpeechForm(drillVerb.v2)}, ${cleanSpeechForm(drillVerb.v3)}`,
                            lang,
                            0.85,
                          )
                        }
                        className="min-h-11 rounded-2xl px-4"
                        aria-label="استمع للفعل"
                      >
                        <Volume2 className="size-4" />
                      </Button>
                    </div>
                  </section>
                )}

                {/* Language-Specific Pattern Filter Chips */}
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {payload.patternFilters.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterMode(f.id)}
                      className={cn(
                        "h-8 shrink-0 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap",
                        filterMode === f.id
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between px-1 text-xs text-muted-foreground tabular-nums">
                  <span>عرض {filteredVerbs.length} من {verbsList.length} فعلاً</span>
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="font-semibold text-primary hover:underline"
                    >
                      مسح البحث
                    </button>
                  )}
                </div>

                {filteredVerbs.length === 0 ? (
                  <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
                    لا توجد أفعال مطابقة لبحثك. جرّب كلمة أخرى أو اختر «الكل».
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {filteredVerbs.map((verb, idx) => {
                      const isDone = Boolean(mastered[verb.v1]);
                      return (
                        <article
                          key={`${verb.v1}-${idx}`}
                          className={cn(
                            "rounded-2xl border bg-card p-4 transition-colors",
                            isDone ? "border-emerald-500/40" : "border-border",
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <span className="text-sm font-extrabold text-foreground">{verb.ar}</span>
                              <div
                                dir={targetDir}
                                className={cn(
                                  "mt-1.5 flex flex-wrap items-center gap-1.5 font-mono text-sm",
                                  targetDir === "rtl" ? "text-right" : "text-left",
                                )}
                              >
                                <span className="font-black text-primary">{verb.v1}</span>
                                <span className="text-muted-foreground">→</span>
                                <span className="font-bold text-foreground">{verb.v2}</span>
                                <span className="text-muted-foreground">→</span>
                                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                  {verb.v3}
                                </span>
                              </div>
                              {verb.pron && (
                                <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                                  النطق: {verb.pron}
                                </p>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  speak(
                                    `${cleanSpeechForm(verb.v1)}, ${cleanSpeechForm(verb.v2)}, ${cleanSpeechForm(verb.v3)}`,
                                    lang,
                                    0.85,
                                  )
                                }
                                aria-label={`نطق ${verb.v1}`}
                                className="inline-flex size-9 items-center justify-center rounded-xl bg-muted text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                              >
                                <Volume2 className="size-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  saveToReview(`${verb.v1} / ${verb.v2} / ${verb.v3}`, verb.ar, verb.example)
                                }
                                aria-label="حفظ للمراجعة"
                                className="inline-flex size-9 items-center justify-center rounded-xl bg-muted text-muted-foreground transition-colors hover:text-foreground"
                              >
                                <BookmarkPlus className="size-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleMastered(verb.v1)}
                                aria-label="تحديد كمتقن"
                                className={cn(
                                  "inline-flex size-9 items-center justify-center rounded-xl transition-colors",
                                  isDone
                                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                    : "bg-muted text-muted-foreground hover:text-foreground",
                                )}
                              >
                                <CheckCircle2 className="size-4" />
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => speak(verb.example, lang, 0.9)}
                            dir={targetDir}
                            className={cn(
                              "mt-2.5 block w-full rounded-xl bg-muted/40 px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                              targetDir === "rtl" ? "text-right" : "text-left",
                            )}
                          >
                            “{verb.example}”
                          </button>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* TAB 2: TENSES + COMPARATOR + QUIZ */}
            {tab === "tenses" && (
              <>
                <section className="surface rounded-2xl p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {payload.supportsEnglishInteractive12Tenses && (
                        <>
                          {(["I", "She", "They"] as const).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setSubject(s)}
                              className={cn(
                                "h-8 rounded-lg px-2.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0",
                                subject === s
                                  ? "bg-foreground text-background"
                                  : "bg-muted text-muted-foreground hover:text-foreground",
                              )}
                            >
                              {s}
                            </button>
                          ))}
                          <span className="mx-1 text-border">|</span>
                        </>
                      )}

                      {payload.tenseGroups.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setTenseGroup(g.id)}
                          className={cn(
                            "h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0",
                            tenseGroup === g.id
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground",
                          )}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {confusingPairs.length > 0 && (
                        <Button
                          size="sm"
                          variant={showCompare ? "default" : "outline"}
                          onClick={() => {
                            setShowCompare((v) => !v);
                            setTenseQuizOpen(false);
                          }}
                          className="h-8 gap-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0"
                        >
                          <GitCompare className="size-3.5" />
                          مقارنة الأزمنة
                        </Button>
                      )}
                      {tenseQuizList.length > 0 && (
                        <Button
                          size="sm"
                          variant={tenseQuizOpen ? "default" : "secondary"}
                          onClick={() => {
                            setTenseQuizOpen((v) => !v);
                            setShowCompare(false);
                            setTenseQuizPick(null);
                          }}
                          className="h-8 gap-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0"
                        >
                          <Sparkles className="size-3.5" />
                          اختبار
                        </Button>
                      )}
                    </div>
                  </div>

                  {showCompare && confusingPairs.length > 0 && (
                    <div className="mt-4 space-y-3 border-t border-border/60 pt-4">
                      {confusingPairs.map((pair) => (
                        <div key={pair.id} className="rounded-2xl border border-border/80 bg-muted/30 p-4">
                          <h3 className="text-sm font-extrabold text-foreground">{pair.titleAr}</h3>
                          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <button
                              type="button"
                              onClick={() => speak(pair.leftEx, lang, 0.9)}
                              className="rounded-xl border border-border bg-card p-3 text-right transition hover:border-primary"
                            >
                              <p className="text-[11px] font-bold text-primary">{pair.leftTitle}</p>
                              <p
                                dir={targetDir}
                                className={cn(
                                  "mt-1 text-sm font-extrabold text-foreground",
                                  targetDir === "rtl" ? "text-right" : "text-left",
                                )}
                              >
                                {pair.leftEx}
                              </p>
                              <p className="mt-1 text-xs text-muted-foreground">{pair.leftAr}</p>
                            </button>
                            <button
                              type="button"
                              onClick={() => speak(pair.rightEx, lang, 0.9)}
                              className="rounded-xl border border-border bg-card p-3 text-right transition hover:border-primary"
                            >
                              <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">{pair.rightTitle}</p>
                              <p
                                dir={targetDir}
                                className={cn(
                                  "mt-1 text-sm font-extrabold text-foreground",
                                  targetDir === "rtl" ? "text-right" : "text-left",
                                )}
                              >
                                {pair.rightEx}
                              </p>
                              <p className="mt-1 text-xs text-muted-foreground">{pair.rightAr}</p>
                            </button>
                          </div>
                          <p className="mt-2.5 text-xs font-semibold leading-relaxed text-foreground/90">
                            {pair.ruleAr}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {tenseQuizOpen && currentTenseQ && (
                    <div className="mt-4 space-y-3 border-t border-border/60 pt-4">
                      <p className="text-xs font-bold text-muted-foreground">
                        اختر الصيغة الدقيقة للجملة ({(tenseQuizIdx % tenseQuizList.length) + 1}/{tenseQuizList.length}):
                      </p>
                      <p
                        dir={targetDir}
                        className={cn(
                          "rounded-2xl bg-muted/45 p-4 text-base font-extrabold text-foreground",
                          targetDir === "rtl" ? "text-right" : "text-left",
                        )}
                      >
                        {currentTenseQ.sentence}
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {currentTenseQ.options.map((opt) => {
                          const isRight = opt === currentTenseQ.correct;
                          const isPicked = tenseQuizPick === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={tenseQuizPick !== null}
                              onClick={() => {
                                setTenseQuizPick(opt);
                                if (isRight) {
                                  const spoken = currentTenseQ.sentence.includes("___")
                                    ? currentTenseQ.sentence.replace("___", opt)
                                    : opt;
                                  speak(spoken, lang, 0.9);
                                }
                              }}
                              dir={targetDir}
                              className={cn(
                                "min-h-11 rounded-2xl border px-3 text-sm font-extrabold transition-all",
                                tenseQuizPick === null
                                  ? "border-border bg-background hover:border-primary"
                                  : isRight
                                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                                    : isPicked
                                      ? "border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-300"
                                      : "border-border/50 opacity-55",
                              )}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {tenseQuizPick && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted/40 p-3.5 text-xs">
                          <p className="flex-1 font-semibold leading-relaxed text-foreground">
                            {currentTenseQ.whyAr}
                          </p>
                          <Button
                            size="sm"
                            onClick={() => {
                              setTenseQuizPick(null);
                              setTenseQuizIdx((i) => (i + 1) % tenseQuizList.length);
                            }}
                            className="rounded-xl whitespace-nowrap shrink-0"
                          >
                            السؤال التالي
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {payload.supportsEnglishInteractive12Tenses && (
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border/50 pt-3">
                      {TENSE_VERBS.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVerbId(v.id)}
                          className={cn(
                            "h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0",
                            selectedVerbId === v.id
                              ? "bg-primary/15 text-primary font-bold"
                              : "bg-muted text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {v.labelAr}
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {displayedTenses.map((t) => (
                    <article key={t.id} className="rounded-3xl border border-border bg-card p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-foreground">{t.nameAr}</h3>
                          <p
                            dir={targetDir}
                            className={cn(
                              "text-xs font-bold text-primary",
                              targetDir === "rtl" ? "text-right" : "text-left",
                            )}
                          >
                            {t.nameTarget}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => speak(t.affirmative, lang, 0.9)}
                          aria-label={`استمع إلى ${t.nameTarget}`}
                          className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                        >
                          <Volume2 className="size-4" />
                        </button>
                      </div>

                      {t.timeline && <TenseTimelineSvg kind={t.timeline} />}

                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{t.whenAr}</p>
                      <p
                        dir={targetDir}
                        className={cn(
                          "mt-1 text-[11px] font-semibold text-muted-foreground",
                          targetDir === "rtl" ? "text-right" : "text-left",
                        )}
                      >
                        كلمات مفتاحية: {t.signals}
                      </p>

                      <div
                        dir={targetDir}
                        className={cn(
                          "mt-3 space-y-1.5 rounded-2xl bg-muted/40 p-3 text-xs",
                          targetDir === "rtl" ? "text-right" : "text-left",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => speak(t.affirmative, lang, 0.9)}
                          className={cn(
                            "block w-full font-bold text-foreground hover:text-primary",
                            targetDir === "rtl" ? "text-right" : "text-left",
                          )}
                        >
                          <span className="mx-1.5 font-extrabold text-emerald-600 dark:text-emerald-400">+</span>
                          {t.affirmative}
                        </button>
                        <button
                          type="button"
                          onClick={() => speak(t.negative, lang, 0.9)}
                          className={cn(
                            "block w-full font-medium text-muted-foreground hover:text-foreground",
                            targetDir === "rtl" ? "text-right" : "text-left",
                          )}
                        >
                          <span className="mx-1.5 font-extrabold text-rose-600 dark:text-rose-400">−</span>
                          {t.negative}
                        </button>
                        <button
                          type="button"
                          onClick={() => speak(t.question, lang, 0.9)}
                          className={cn(
                            "block w-full font-medium text-muted-foreground hover:text-foreground",
                            targetDir === "rtl" ? "text-right" : "text-left",
                          )}
                        >
                          <span className="mx-1.5 font-extrabold text-primary">?</span>
                          {t.question}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}

            {/* TAB 3: PHRASAL / COMPOUND / VERBAL EXPRESSIONS */}
            {tab === "phrasal" && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="relative min-w-[200px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      value={pvSearch}
                      onChange={(e) => setPvSearch(e.target.value)}
                      placeholder="ابحث عن تعبير أو فعل مركّب..."
                      className="h-10 w-full rounded-xl border border-border bg-card pr-9 pl-3 text-sm text-foreground outline-none focus:border-primary"
                    />
                  </div>
                  {pvQuizItem && pvQuizOptions.length >= 2 && (
                    <Button
                      size="sm"
                      variant={pvQuizOpen ? "outline" : "default"}
                      onClick={() => {
                        setPvQuizOpen((o) => !o);
                        setPvSelected(null);
                      }}
                      className="h-10 rounded-xl px-4 text-xs font-bold whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="ml-1.5 size-3.5" />
                      {pvQuizOpen ? "إغلاق الاختبار" : "اختبار السياق"}
                    </Button>
                  )}
                </div>

                {pvQuizOpen && pvQuizItem && (
                  <section className="surface space-y-3 rounded-2xl p-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>اختر التركيب الفعلي المناسب:</span>
                      <span className="font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">نقاطك: {pvScore}</span>
                    </div>
                    <p
                      dir={targetDir}
                      className={cn(
                        "rounded-2xl bg-muted/40 p-4 text-base font-bold text-foreground",
                        targetDir === "rtl" ? "text-right" : "text-left",
                      )}
                    >
                      {pvQuizItem.quizBlank}
                    </p>
                    <p className="text-xs font-semibold text-muted-foreground">
                      تلميح المعنى: <span className="text-foreground">{pvQuizItem.ar}</span>
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {pvQuizOptions.map((opt) => {
                        const isCorrect = opt === pvQuizItem.verb;
                        const isPicked = pvSelected === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={pvSelected !== null}
                            onClick={() => {
                              setPvSelected(opt);
                              if (isCorrect) {
                                setPvScore((s) => s + 1);
                                speak(pvQuizItem.example, lang, 0.9);
                              }
                            }}
                            dir={targetDir}
                            className={cn(
                              "min-h-11 rounded-2xl border px-3 text-sm font-extrabold transition-all",
                              pvSelected === null
                                ? "border-border bg-background hover:border-primary"
                                : isCorrect
                                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                                  : isPicked
                                    ? "border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-300"
                                    : "border-border/50 opacity-55",
                            )}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {pvSelected && (
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-bold text-foreground">
                          {pvSelected === pvQuizItem.verb ? "أحسنت! إجابة دقيقة." : `الصحيح: ${pvQuizItem.verb}`}
                        </span>
                        <Button
                          size="sm"
                          onClick={() => {
                            setPvSelected(null);
                            setPvQuizIdx((i) => (i + 1) % expressionsList.length);
                          }}
                          className="gap-1.5 rounded-xl whitespace-nowrap shrink-0"
                        >
                          <RotateCcw className="size-3.5" />
                          السؤال التالي
                        </Button>
                      </div>
                    )}
                  </section>
                )}

                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {payload.expressionRoots.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setPvRoot(c.id)}
                      className={cn(
                        "h-8 shrink-0 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap",
                        pvRoot === c.id
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {filteredExpressions.map((pv) => (
                    <article key={pv.id} className="rounded-2xl border border-border bg-card p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3
                            dir={targetDir}
                            className={cn(
                              "text-base font-black text-primary",
                              targetDir === "rtl" ? "text-right" : "text-left",
                            )}
                          >
                            {pv.verb}
                          </h3>
                          <p className="mt-0.5 text-sm font-bold text-foreground">{pv.ar}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => speak(`${cleanSpeechForm(pv.verb)}. ${pv.example}`, lang, 0.9)}
                            aria-label={`استمع إلى ${pv.verb}`}
                            className="inline-flex size-9 items-center justify-center rounded-xl bg-muted text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                          >
                            <Volume2 className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => saveToReview(pv.verb, pv.ar, pv.example)}
                            aria-label="حفظ للمراجعة"
                            className="inline-flex size-9 items-center justify-center rounded-xl bg-muted text-muted-foreground transition-colors hover:text-foreground"
                          >
                            <BookmarkPlus className="size-4" />
                          </button>
                        </div>
                      </div>
                      <p
                        dir={targetDir}
                        className={cn(
                          "mt-3 rounded-xl bg-muted/40 px-3 py-2 text-xs font-semibold text-foreground",
                          targetDir === "rtl" ? "text-right" : "text-left",
                        )}
                      >
                        “{pv.example}”
                      </p>
                      <p className="mt-1.5 text-xs text-muted-foreground">{pv.exampleAr}</p>
                    </article>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
