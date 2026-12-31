export interface ExamLevelTier {
  index: number;
  code: string;
  name: string;
  subtitle: string;
  startStage: number;
  endStage: number;
}

export interface ExamCertSpec {
  id: string;
  lang: string;
  ttsLang: string;
  shortName: string;
  fullName: string;
  arabicTitle: string;
  issuingBody: string;
  scoreScale: string;
  maxNumericScore: number;
  minNumericScore: number;
  passLabel: string;
  totalStages: number;
  stagesPerLevel: number;
  stagesPerUnit: number;
  questionsPerStage: number;
  isFlagship: boolean;
  isNonLatin: boolean;
  phoneticLabel: string; // e.g. "Pinyin", "Furigana / Romaji", "Romaja", "IPA"
  sectionsLabel: string[];
  badgeColor: string;
  tiers: ExamLevelTier[];
  redirectRoute?: string; // e.g., "/ielts-mastery" for IELTS Academic flagship
}

export interface ExamVocabItem {
  id: string;
  term: string;
  reading?: string; // Pinyin, Furigana, Romaja, Transliteration, IPA
  toneOrTag?: string; // Part of speech / HSK level / JLPT tag / Measure word / Case
  arabic: string;
  collocation: string;
  contextSentence: string;
  contextArabic: string;
  examTip: string;
}

export interface ExamGrammarDrill {
  category: string;
  prompt: string;
  snippet?: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface ExamSentenceBuildSpec {
  arabicMeaning: string;
  grammarPoint: string;
  tokens: string[];
}

export interface ExamListeningItem {
  id: string;
  subKind: "mcq" | "fill" | "tf" | "paraphrase" | "dictation";
  prompt: string;
  options?: string[];
  answer: string;
  acceptedAnswers?: string[];
  hint: string;
  explanation: string;
  dictationText?: string;
}

export interface ExamListeningBlock {
  title: string;
  durationLabel: string;
  script: string;
  keywords: string[];
  questions: ExamListeningItem[];
}

export interface ExamReadingQuestion {
  id: string;
  subKind: "mcq" | "tf" | "fill" | "inference" | "vocab_in_context";
  prompt: string;
  options?: string[];
  answer: string;
  acceptedAnswers?: string[];
  paragraphLabel: string;
  evidenceSentence: string;
  explanation: string;
}

export interface ExamReadingPassage {
  title: string;
  subtitle: string;
  paragraphs: Array<{ label: string; text: string }>;
  questions: ExamReadingQuestion[];
}

export interface ExamSpeakingCue {
  partLabel: string;
  question: string;
  bullets?: string[];
  modelAnswer: string;
  keyExpressions: string[];
}

export interface ExamWritingPrompt {
  id: string;
  taskLabel: string;
  targetLengthLabel: string;
  prompt: string;
  arabicGuide: string;
  modelAnswer: string;
  rubricChecklist: string[];
}

export interface ExamStageBundle {
  cert: ExamCertSpec;
  stageNumber: number;
  tier: ExamLevelTier;
  domainTitle: string;
  domainArabic: string;
  vocab: ExamVocabItem[];
  listeningRapid: ExamListeningBlock;
  listeningExtended: ExamListeningBlock;
  reading: ExamReadingPassage;
  speaking: ExamSpeakingCue[];
  grammarDrills: ExamGrammarDrill[];
  sentenceBuilds: ExamSentenceBuildSpec[];
  writingPrompts: ExamWritingPrompt[];
}

export type ExamLessonQuestion =
  | {
      id: string;
      kind: "intro_word" | "vocab_meaning" | "vocab_reverse" | "script_phonetics" | "collocation_fill";
      sectionLabel: string;
      item: ExamVocabItem;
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
      pairs: ExamVocabItem[];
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
      kind: "grammar_trap";
      sectionLabel: string;
      category: string;
      prompt: string;
      snippet?: string;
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
      durationLabel: string;
      script: string;
      keywords: string[];
      itemIndexInBlock: number;
      blockTotal: number;
      subKind: "mcq" | "fill" | "tf" | "paraphrase" | "dictation";
      prompt: string;
      options?: string[];
      answer: string;
      acceptedAnswers?: string[];
      hint: string;
      explanation: string;
      dictationText?: string;
    }
  | {
      id: string;
      kind: "reading_block_item";
      sectionLabel: string;
      blockId: string;
      passageTitle: string;
      passageSubtitle: string;
      paragraphs: Array<{ label: string; text: string }>;
      itemIndexInBlock: number;
      blockTotal: number;
      subKind: "mcq" | "tf" | "fill" | "inference" | "vocab_in_context";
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
      partLabel: string;
      question: string;
      bullets?: string[];
      modelAnswer: string;
      keyExpressions: string[];
      evalPrompt: string;
      options: string[];
      answer: string;
      explanation: string;
    }
  | {
      id: string;
      kind: "writing_studio_check";
      sectionLabel: string;
      taskLabel: string;
      prompt: string;
      arabicGuide: string;
      options: string[];
      answer: string;
      explanation: string;
    };

export interface ExamSavedSession {
  examId: string;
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

export interface ExamErrorLogEntry {
  id: string;
  stageNumber: number;
  module: "listening" | "reading" | "vocab" | "grammar" | "writing";
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  createdAt: number;
}

export interface ExamMockResult {
  id: string;
  examId: string;
  scoreLabel: string;
  numericScore: number;
  accuracyPct: number;
  sectionScores: Array<{ name: string; pct: number }>;
  completedAt: number;
}

export interface ExamProgressState {
  completedStages: number[];
  stars: Record<number, number>;
  bestAccuracy: Record<number, number>;
  totalXp: number;
  sessions: Record<number, ExamSavedSession>;
  masteredIds: string[];
  errorLog: ExamErrorLogEntry[];
  mockHistory: ExamMockResult[];
  lastVisitedStage: number;
}
