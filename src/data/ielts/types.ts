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

export interface IeltsErrorLogEntry {
  id: string;
  stageNumber: number;
  stageTitle: string;
  module: "listening" | "reading";
  questionPrompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  createdAt: number;
}

export interface IeltsStageProgressRecord {
  completed: boolean;
  completedAt?: number;
  modules: Partial<Record<IeltsModuleKey, boolean>>;
  listeningBestPct?: number;
  readingBestPct?: number;
}

export interface IeltsProgressState {
  completedStages: number[];
  stages: Record<number, IeltsStageProgressRecord>;
  masteredVocabIds: string[];
  errorLog: IeltsErrorLogEntry[];
  lastVisitedStage: number;
}
