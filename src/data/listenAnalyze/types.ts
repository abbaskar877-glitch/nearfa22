export type ListenAnalyzeQuestionKind =
  | "mcq"
  | "fill"
  | "tfng"
  | "error_correction"
  | "dictation"
  | "sequence"
  | "tone"
  | "match"
  | "paraphrase_trap"
  | "interview_response"
  | "interviewer_followup"
  | "summary_write";

export type ListenAnalyzeDifficulty = "B1–B2" | "B2" | "B2–C1" | "C1" | "C1–C2";

export interface ListenAnalyzeChapterMeta {
  index: number; // 0..4
  titleAr: string;
  subtitleAr: string;
  difficulty: ListenAnalyzeDifficulty;
  startSession: number;
  endSession: number;
}

export interface ListenAnalyzeExaminerPersona {
  name: string;
  roleAr: string;
  accentNoteAr: string;
  greetingAr: string;
  interruptLineAr: string;
  initials: string;
}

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
  interviewerLine?: string; // Spoken realistic interviewer line
  snippet?: string;
  alteredStatement?: string;
  options?: string[];
  answer: string;
  acceptedAnswers?: string[];
  matchPairs?: ListenAnalyzeMatchPair[];
  rubricKeywords?: string[]; // Keywords checked for spoken/written interview answers
  keyword?: string;
  hint?: string;
  explanation: string;
  timeLimitSec?: number; // Strict interview mode countdown per question
}

export interface ListenAnalyzePreWarmTerm {
  term: string;
  arabic: string;
  collocation: string;
  tip: string;
}

export interface ListenAnalyzeSegment {
  index: number; // 0..9
  startSec: number;
  endSec: number;
  timeLabel: string;
  title: string;
  titleAr: string;
  script: string;
  arabicSummary: string;
  keywords: string[];
  preWarmTerms: ListenAnalyzePreWarmTerm[];
  questions: ListenAnalyzeQuestion[];
}

export interface ListenAnalyzeSessionSummary {
  sessionId: number; // 1..500
  lang: string;
  chapterIndex: number; // 0..4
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
  scenarioAr: string; // e.g. "مقابلة لجنة القبول الأكاديمي"
}

export interface ListenAnalyzeSessionBundle extends ListenAnalyzeSessionSummary {
  ttsLang: string;
  examiner: ListenAnalyzeExaminerPersona;
  segments: ListenAnalyzeSegment[];
}

export interface ListenAnalyzeSegmentScore {
  correct: number;
  total: number;
  accuracyPct: number;
  mode: "practice" | "interview";
  bandLabel: string;
  completedAt: number;
}

export interface ListenAnalyzeSessionProgress {
  completedSegments: number[];
  segmentScores: Record<number, ListenAnalyzeSegmentScore>;
  lastSegmentIndex: number;
  notes?: string;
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
  interviewSessionsDone: number;
}
