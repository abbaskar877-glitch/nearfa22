export type DuelMode = "bot" | "friend" | "random";
export type DuelDifficulty = "mixed" | "beginner" | "intermediate" | "advanced";
export type BotDifficulty = "easy" | "medium" | "hard";
export type DuelPace = "relaxed" | "fast";

export type DuelRoundType =
  | "match_pairs"
  | "word_choice"
  | "missing_letters"
  | "word_order"
  | "context_blank";

export type DuelMatchPhase =
  | "waiting_friend"
  | "countdown"
  | "playing"
  | "round_reveal"
  | "game_over";

export interface DuelPlayerSummary {
  playerId: string;
  name: string;
  avatarUrl?: string;
  isBot: boolean;
  score: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  hintsRemaining: number;
  doublesRemaining: number;
  connected: boolean;
  answeredThisRound: boolean;
}

export interface DuelMatchPairLeftItem {
  id: string;
  text: string;
  pron?: string;
}

export interface DuelMatchPairRightItem {
  id: string;
  text: string;
}

export interface DuelMatchPairsQuestion {
  type: "match_pairs";
  roundIndex: number;
  totalRounds: number;
  leftItems: DuelMatchPairLeftItem[];
  rightItems: DuelMatchPairRightItem[];
  speechText: string;
}

export interface DuelWordChoiceQuestion {
  type: "word_choice";
  roundIndex: number;
  totalRounds: number;
  direction: "target_to_ar" | "ar_to_target";
  promptText: string;
  promptSub?: string;
  options: string[];
  speechText: string;
}

export interface DuelMissingLettersQuestion {
  type: "missing_letters";
  roundIndex: number;
  totalRounds: number;
  promptMeaningAr: string;
  promptPron?: string;
  pattern: (string | null)[];
  blankIndices: number[];
  letterBank: string[];
  speechText: string;
}

export interface DuelWordOrderQuestion {
  type: "word_order";
  roundIndex: number;
  totalRounds: number;
  promptMeaningAr: string;
  promptPron?: string;
  scrambledTokens: string[];
  tokenCount: number;
  speechText: string;
}

export interface DuelContextBlankQuestion {
  type: "context_blank";
  roundIndex: number;
  totalRounds: number;
  sentenceWithBlank: string;
  promptMeaningAr: string;
  options: string[];
  speechText: string;
}

export type DuelClientQuestion =
  | DuelMatchPairsQuestion
  | DuelWordChoiceQuestion
  | DuelMissingLettersQuestion
  | DuelWordOrderQuestion
  | DuelContextBlankQuestion;

export type DuelHintPayload =
  | { type: "match_pairs"; leftId: string; rightId: string }
  | { type: "missing_letters"; slotIndex: number; letter: string }
  | { type: "word_order"; nextIndex: number; token: string }
  | { type: "eliminate_options"; eliminateIndices: number[] };

export interface DuelRoundPlayerResult {
  playerId: string;
  answered: boolean;
  isCorrect: boolean;
  isPartial?: boolean;
  usedDouble?: boolean;
  submittedDisplay: string;
  pointsEarned: number;
  speedBonus: number;
  streakBonus: number;
  elapsedMs: number | null;
  totalScore: number;
  streak: number;
}

export interface DuelRoundReveal {
  roundIndex: number;
  type: DuelRoundType;
  targetText: string;
  meaningAr: string;
  pron?: string;
  speechText: string;
  correctDisplay: string;
  results: DuelRoundPlayerResult[];
}

export interface DuelRoundHistoryItem {
  roundIndex: number;
  type: DuelRoundType;
  targetText: string;
  meaningAr: string;
  pron?: string;
  speechText: string;
  myCorrect: boolean;
  opponentCorrect: boolean;
  myPoints: number;
  opponentPoints: number;
}

export type DuelClientMessage =
  | {
      type: "start_bot";
      playerId: string;
      playerName: string;
      avatarUrl?: string;
      lang: string;
      difficulty: DuelDifficulty;
      botDifficulty: BotDifficulty;
      pace?: DuelPace;
    }
  | {
      type: "create_friend";
      playerId: string;
      playerName: string;
      avatarUrl?: string;
      lang: string;
      difficulty: DuelDifficulty;
      pace?: DuelPace;
    }
  | {
      type: "join_friend";
      roomCode: string;
      playerId: string;
      playerName: string;
      avatarUrl?: string;
    }
  | {
      type: "join_random";
      playerId: string;
      playerName: string;
      avatarUrl?: string;
      lang: string;
      difficulty: DuelDifficulty;
      pace?: DuelPace;
    }
  | {
      type: "cancel_queue";
    }
  | {
      type: "reconnect_room";
      roomId: string;
      playerId: string;
    }
  | {
      type: "check_pair";
      roundIndex: number;
      leftId: string;
      rightId: string;
    }
  | {
      type: "use_hint";
      roundIndex: number;
      currentSlots?: Array<string | null>;
      currentTokens?: string[];
      matchedPairIds?: string[];
    }
  | {
      type: "submit_answer";
      roundIndex: number;
      useDouble?: boolean;
      answerIndex?: number;
      letters?: string[];
      tokens?: string[];
      pairMistakes?: number;
      completedPairs?: boolean;
    }
  | {
      type: "send_reaction";
      emoji: string;
    }
  | {
      type: "request_rematch";
    }
  | {
      type: "leave_room";
    };

export type DuelServerMessage =
  | {
      type: "error";
      message: string;
    }
  | {
      type: "queue_waiting";
      lang: string;
      waitingCount: number;
      elapsedSec: number;
    }
  | {
      type: "queue_cancelled";
    }
  | {
      type: "room_joined";
      roomId: string;
      roomCode?: string;
      mode: DuelMode;
      lang: string;
      difficulty: DuelDifficulty;
      pace: DuelPace;
      phase: DuelMatchPhase;
      yourPlayerId: string;
      players: DuelPlayerSummary[];
    }
  | {
      type: "players_update";
      roomId: string;
      phase: DuelMatchPhase;
      players: DuelPlayerSummary[];
    }
  | {
      type: "countdown";
      roomId: string;
      seconds: number;
    }
  | {
      type: "round_start";
      roomId: string;
      roundIndex: number;
      totalRounds: number;
      durationMs: number;
      serverTime: number;
      endsAt: number;
      question: DuelClientQuestion;
      players: DuelPlayerSummary[];
    }
  | {
      type: "hint_granted";
      roomId: string;
      roundIndex: number;
      hintsRemaining: number;
      hint: DuelHintPayload;
    }
  | {
      type: "pair_check_result";
      roomId: string;
      roundIndex: number;
      leftId: string;
      rightId: string;
      matched: boolean;
    }
  | {
      type: "answer_ack";
      roomId: string;
      roundIndex: number;
      accepted: boolean;
    }
  | {
      type: "opponent_answered";
      roomId: string;
      roundIndex: number;
      playerId: string;
    }
  | {
      type: "round_reveal";
      roomId: string;
      reveal: DuelRoundReveal;
      players: DuelPlayerSummary[];
    }
  | {
      type: "game_over";
      roomId: string;
      winnerId: string | "draw";
      forfeitBy?: string;
      players: DuelPlayerSummary[];
      history: DuelRoundHistoryItem[];
    }
  | {
      type: "reaction";
      roomId: string;
      fromPlayerId: string;
      emoji: string;
    }
  | {
      type: "rematch_status";
      roomId: string;
      requestedBy: string[];
    }
  | {
      type: "room_closed";
      roomId: string;
      reason: string;
    };
