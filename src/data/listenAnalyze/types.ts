export type ListenAnalyzeQuestionKind =
  | "mcq"
  | "fill"
  | "tfng"
  | "error_correction"
  | "dictation"
  | "sequence"
  | "tone"
  | "match";

export type ListenAnalyzeDifficulty = "B1–B2" | "B2–C1" | "C1–C2";

export interface ListenAnalyzeMatchPair {
  left: string;
  right: string;
}

export interface ListenAnalyzeQuestion {
  id: string;
  number: number; // 1..20 inside the segment
  kind: ListenAnalyzeQuestionKind;
  labelAr: string;
  prompt: string;
  snippet?: string;
  alteredStatement?: string;
  options?: string[];
  answer: string;
  acceptedAnswers?: string[];
  matchPairs?: ListenAnalyzeMatchPair[];
  keyword?: string;
  hint?: string;
  explanation: string;
}

export interface ListenAnalyzeSegment {
  index: number; // 0..9
  startSec: number; // e.g. 0, 120, 240...
  endSec: number; // e.g. 120, 240, 360...
  timeLabel: string; // e.g. "00:00 – 02:00"
  title: string;
  titleAr: string;
  script: string;
  arabicSummary: string;
  keywords: string[];
  questions: ListenAnalyzeQuestion[];
}

export interface ListenAnalyzeSessionSummary {
  sessionId: number; // 1..200
  lang: string;
  title: string;
  titleAr: string;
  domainId: string;
  domainAr: string;
  difficulty: ListenAnalyzeDifficulty;
  durationMin: number; // 20
  segmentCount: number; // 10
  questionsPerSegment: number; // 20
  totalQuestions: number; // 200
  previewText: string;
  keywords: string[];
  examBadge: string;
}

export interface ListenAnalyzeSessionBundle extends ListenAnalyzeSessionSummary {
  ttsLang: string;
  segments: ListenAnalyzeSegment[];
}

export interface ListenAnalyzeSegmentScore {
  correct: number;
  total: number;
  accuracyPct: number;
  completedAt: number;
}

export interface ListenAnalyzeSessionProgress {
  completedSegments: number[];
  segmentScores: Record<number, ListenAnalyzeSegmentScore>;
  lastSegmentIndex: number;
  updatedAt: number;
}

export interface ListenAnalyzeErrorEntry {
  id: string;
  lang: string;
  sessionId: number;
  segmentIndex: number;
  kind: ListenAnalyzeQuestionKind;
  labelAr: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  createdAt: number;
}

export interface ListenAnalyzeProgressState {
  sessions: Record<string, ListenAnalyzeSessionProgress>;
  bookmarks: string[];
  errorLog: ListenAnalyzeErrorEntry[];
  totalAnswered: number;
  totalCorrect: number;
  totalWrong: number;
}
