export type IeltsBandTier = "6.5-7.0" | "7.5" | "8.0" | "8.5-9.0";

export type IeltsModuleKey = "vocab" | "listening" | "reading" | "speaking";

export interface IeltsVocabItem {
  id: string;
  term: string;
  partOfSpeech: string;
  ipa: string;
  arabic: string;
  basicWord: string;
  band9Upgrade: string;
  collocation: string;
  contextSentence: string;
  examTip: string;
}

export type IeltsQuestionKind =
  | "mcq"
  | "fill"
  | "tfng"
  | "matching_heading"
  | "summary_completion"
  | "inference";

export interface IeltsListeningQuestion {
  id: string;
  kind: Extract<IeltsQuestionKind, "mcq" | "fill" | "tfng">;
  prompt: string;
  options?: string[];
  answer: string;
  acceptedAnswers?: string[];
  keywordHint: string;
  trapAnalysis: string;
  paraphraseNote: string;
}

export interface IeltsListeningDrill {
  title: string;
  formatLabel: string;
  rapidScriptTitle: string;
  rapidScript: string;
  rapidDurationLabel: string;
  fullScriptTitle: string;
  fullScript: string;
  fullDurationLabel: string;
  targetKeywords: string[];
  paraphraseHighlights: Array<{ spoken: string; questionEquivalent: string }>;
  questions: IeltsListeningQuestion[];
}

export interface IeltsReadingParagraph {
  label: string;
  headingAnswer: string;
  text: string;
}

export interface IeltsReadingQuestion {
  id: string;
  kind: Extract<
    IeltsQuestionKind,
    "matching_heading" | "tfng" | "summary_completion" | "inference" | "mcq"
  >;
  prompt: string;
  options?: string[];
  answer: string;
  acceptedAnswers?: string[];
  paragraphLabel: string;
  evidenceSentence: string;
  explanation: string;
}

export interface IeltsReadingPassage {
  title: string;
  subtitle: string;
  wordCountLabel: string;
  headingBank: string[];
  paragraphs: IeltsReadingParagraph[];
  questions: IeltsReadingQuestion[];
}

export interface IeltsSpeakingPart1Item {
  question: string;
  modelAnswer: string;
  idioms: string[];
}

export interface IeltsSpeakingPart2Cue {
  topic: string;
  bullets: string[];
  modelAnswer: string;
  idioms: string[];
  discourseMarkers: string[];
}

export interface IeltsSpeakingPart3Item {
  question: string;
  abstractAngle: string;
  modelAnswer: string;
  idioms: string[];
}

export interface IeltsSpeakingSimulation {
  part1: IeltsSpeakingPart1Item[];
  part2: IeltsSpeakingPart2Cue;
  part3: IeltsSpeakingPart3Item[];
}

export interface IeltsStageSummary {
  stageNumber: number;
  slug: string;
  title: string;
  arabicTitle: string;
  domainId: string;
  domainTitle: string;
  domainArabic: string;
  bandTier: IeltsBandTier;
  targetBand: string;
  focusSkill: IeltsModuleKey;
  vocabCount: number;
  listeningQuestionCount: number;
  readingQuestionCount: number;
}

export interface IeltsStage extends IeltsStageSummary {
  isCuratedFlagship: boolean;
  objective: string;
  vocab: IeltsVocabItem[];
  listening: IeltsListeningDrill;
  reading: IeltsReadingPassage;
  speaking: IeltsSpeakingSimulation;
}

/* ============================================================================
   UNIFIED 90-QUESTION INTERACTIVE LESSON ENGINE TYPES
   ============================================================================ */

export type IeltsLessonQuestion =
  | {
      id: string;
      kind: "intro_word";
      sectionLabel: string;
      item: IeltsVocabItem;
      prompt: string;
      options: string[];
      answer: string;
      explanation: string;
    }
  | {
      id: string;
      kind: "vocab_meaning" | "vocab_reverse" | "band_upgrade" | "collocation_fill";
      sectionLabel: string;
      item: IeltsVocabItem;
      prompt: string;
      sentenceContext?: string;
      options: string[];
      answer: string;
      explanation: string;
    }
  | {
      id: string;
      kind: "match_pairs";
      sectionLabel: string;
      pairs: IeltsVocabItem[];
      explanation: string;
    }
  | {
      id: string;
      kind: "build_sentence";
      sectionLabel: string;
      arabicMeaning: string;
      grammarPoint: string;
      tiles: string[];
      answer: string[];
      explanation: string;
    }
  | {
      id: string;
      kind: "grammar_writing";
      sectionLabel: string;
      categoryLabel: "Writing Task 1" | "Writing Task 2" | "Band 9 Grammar" | "Cohesion & Hedging";
      prompt: string;
      sentenceSnippet?: string;
      options: string[];
      answer: string;
      explanation: string;
    }
  | {
      id: string;
      kind: "listening_block_item";
      sectionLabel: string;
      blockId: string;
      blockTitle: string;
      blockFormat: string;
      durationLabel: string;
      script: string;
      targetKeywords: string[];
      paraphraseHighlights: Array<{ spoken: string; questionEquivalent: string }>;
      itemIndexInBlock: number;
      blockTotal: number;
      subKind: "mcq" | "fill" | "tfng" | "paraphrase" | "dictation";
      prompt: string;
      options?: string[];
      answer: string;
      acceptedAnswers?: string[];
      keywordHint: string;
      trapAnalysis: string;
      paraphraseNote: string;
      dictationAudioText?: string;
    }
  | {
      id: string;
      kind: "reading_block_item";
      sectionLabel: string;
      blockId: string;
      passageTitle: string;
      passageSubtitle: string;
      wordCountLabel: string;
      paragraphs: IeltsReadingParagraph[];
      itemIndexInBlock: number;
      blockTotal: number;
      subKind: "matching_heading" | "tfng" | "ynng" | "summary_completion" | "inference" | "mcq" | "vocab_in_context";
      prompt: string;
      options?: string[];
      answer: string;
      acceptedAnswers?: string[];
      paragraphLabel: string;
      evidenceSentence: string;
      explanation: string;
    }
  | {
      id: string;
      kind: "speaking_prompt";
      sectionLabel: string;
      part: 1 | 2 | 3;
      question: string;
      bullets?: string[];
      abstractAngle?: string;
      modelAnswer: string;
      idioms: string[];
      discourseMarkers?: string[];
      evalPrompt: string;
      options: string[];
      answer: string;
      explanation: string;
    }
  | {
      id: string;
      kind: "writing_task_analysis";
      sectionLabel: string;
      visualKind: "line" | "bar" | "process" | "map";
      visualTitle: string;
      visualSubtitle: string;
      chartSeries?: Array<{ label: string; a: number; b?: number; aName?: string; bName?: string }>;
      steps?: string[];
      mapCompare?: { before: string[]; after: string[] };
      prompt: string;
      options: string[];
      answer: string;
      explanation: string;
    }
  | {
      id: string;
      kind: "error_spotting";
      sectionLabel: string;
      flawCategory: string;
      flawedDraft: string;
      prompt: string;
      options: string[];
      answer: string;
      explanation: string;
    };

export interface IeltsMockRecord {
  id: string;
  mode: "academic" | "general";
  listeningBand: number;
  readingBand: number;
  writingBand: number;
  speakingBand: number;
  overallBand: number;
  completedAt: number;
}

export interface IeltsSavedSession {
  stageNumber: number;
  queue: number[];
  pos: number;
  correct: number;
  wrong: number;
  xp: number;
  combo: number;
  best: number;
  missed: number[];
  updatedAt: number;
}

export interface IeltsErrorLogEntry {
  id: string;
  stageNumber: number;
  stageTitle: string;
  module: "listening" | "reading" | "vocab" | "writing";
  questionPrompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  createdAt: number;
}

export interface IeltsStageProgressRecord {
  completed: boolean;
  completedAt?: number;
  stars?: number;
  bestAccuracy?: number;
  xp?: number;
  modules: Partial<Record<IeltsModuleKey, boolean>>;
  listeningBestPct?: number;
  readingBestPct?: number;
}

export interface IeltsProgressState {
  completedStages: number[];
  stages: Record<number, IeltsStageProgressRecord>;
  stars: Record<number, number>;
  totalXp: number;
  sessions: Record<number, IeltsSavedSession>;
  masteredVocabIds: string[];
  errorLog: IeltsErrorLogEntry[];
  lastVisitedStage: number;
  mockHistory?: IeltsMockRecord[];
  writingLabDoneIds?: string[];
}
