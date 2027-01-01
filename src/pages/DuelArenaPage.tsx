import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  Eraser,
  Flame,
  Globe,
  Lightbulb,
  Lock,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { assetUrl } from "../lib/assetUrl";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import {
  isDuelSoundMuted,
  playCorrectSfx,
  playCountdownBeep,
  playOpponentLockSfx,
  playPairSnapSfx,
  playPowerUpSfx,
  playTapSfx,
  playVictorySfx,
  playWrongSfx,
  readDuelCareerStats,
  recordDuelMatchStats,
  setDuelSoundMuted,
} from "../lib/duelSounds";
import type {
  BotDifficulty,
  DuelClientMessage,
  DuelClientQuestion,
  DuelDifficulty,
  DuelMode,
  DuelPace,
  DuelPlayerSummary,
  DuelRoundHistoryItem,
  DuelRoundReveal,
  DuelServerMessage,
} from "../lib/duelTypes";
import { recordStudyActivity } from "../lib/achievements";
import { emitNiEvent } from "../lib/niCompanion";
import { getLangInfo, getLocalizedLangName, speak, usePrefs } from "../lib/prefs";
import { addOrUpdateReviewItem } from "../lib/reviewStore";
import { cn } from "../lib/utils";

const ARENA_BANNER_SRC = assetUrl("/src/assets/images/duel_arena_banner_1795861984276.webp");
const AVATAR_CHALLENGER_SRC = assetUrl("/src/assets/images/duel_avatar_challenger_1795861984273.jpg");
const AVATAR_BOT_SRC = assetUrl("/src/assets/images/duel_avatar_bot_1795861984756.jpg");
const AVATAR_RIVAL_SRC = assetUrl("/src/assets/images/duel_avatar_rival_1795861985711.jpg");

type ScreenPhase =
  | "TITLE_MENU"
  | "MODE_PICK"
  | "BOT_SETUP"
  | "FRIEND_SETUP"
  | "WAITING_FRIEND"
  | "QUEUE_RANDOM"
  | "COUNTDOWN"
  | "PLAYING"
  | "ROUND_REVEAL"
  | "GAME_OVER";

const DIFFICULTIES: Array<{ id: DuelDifficulty; label: string; hint: string }> = [
  { id: "mixed", label: "شامل", hint: "كل المستويات" },
  { id: "beginner", label: "مبتدئ", hint: "A1 – A2" },
  { id: "intermediate", label: "متوسط", hint: "B1 – B2" },
  { id: "advanced", label: "متقدم", hint: "C1 – C2" },
];

const BOT_LEVELS: Array<{ id: BotDifficulty; label: string; sub: string }> = [
  { id: "easy", label: "رفيق هادئ · ني", sub: "مثالي للتدريب بدون ضغط" },
  { id: "medium", label: "خصم متوازن · نا", sub: "وتيرة ممتعة ومنافسة عادلة" },
  { id: "hard", label: "متحدي محترف · طارق", sub: "سرعة ودقة عالية للمتقدمين" },
];

const REACTION_EMOJIS = ["👏", "🔥", "😄", "👋"];

function getSessionPlayerId(): string {
  const key = "lugha-duel-session-pid";
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const created = `p_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    sessionStorage.setItem(key, created);
    return created;
  } catch {
    return `p_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getWsUrl(): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/api/duel-ws`;
}

function roundTypeLabelAr(type: DuelClientQuestion["type"]): string {
  switch (type) {
    case "match_pairs":
      return "ربط الأزواج السريع";
    case "word_choice":
      return "تحدي المعاني";
    case "missing_letters":
      return "ترميم الحروف الناقصة";
    case "word_order":
      return "بناء الجملة";
    case "context_blank":
      return "إكمال السياق";
  }
}

function DuelAvatar({
  src,
  fallbackSrc,
  alt,
  sizeClass = "size-11",
}: {
  src?: string;
  fallbackSrc: string;
  alt: string;
  sizeClass?: string;
}) {
  const [errored, setErrored] = useState(false);
  const chosen = !errored ? src || fallbackSrc : fallbackSrc;
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/15 bg-secondary shrink-0",
        sizeClass,
      )}
    >
      <img
        src={chosen}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setErrored(true)}
        className="size-full object-cover"
      />
    </div>
  );
}

export function DuelArenaPage() {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  if (!isDev) {
    return (
      <main className="mx-auto flex min-h-[82vh] max-w-md flex-col items-center justify-center px-5 py-10 text-center">
        <div className="surface w-full rounded-3xl border border-border/80 p-7 shadow-sm">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-muted text-muted-foreground">
            <Lock className="size-7" />
          </div>
          <span className="mt-4 inline-block rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
            مقفل حالياً · قريباً
          </span>
          <h1 className="mt-3 text-xl font-bold text-foreground">مبارزة اللغة (١ ضد ١)</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            هذا القسم مقفل مؤقتاً للتطوير والتحسين وسيتوفر مجدداً قريباً.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition active:scale-[0.98]"
          >
            <ArrowRight className="size-4" />
            <span>العودة إلى الرئيسية</span>
          </Link>
        </div>
      </main>
    );
  }
  return <DuelArenaInner />;
}

function DuelArenaInner() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [prefs] = usePrefs();
  const { profile } = useAuth();
  const langInfo = useMemo(() => getLangInfo(prefs.active), [prefs.active]);
  const localizedLangName = useMemo(
    () => getLocalizedLangName(prefs.active, prefs.uiLang),
    [prefs.active, prefs.uiLang],
  );
  const targetDir = prefs.active === "fa" || prefs.active === "ur" || prefs.active === "ps" || prefs.active === "ar" ? "rtl" : "ltr";

  const [playerId] = useState<string>(() => getSessionPlayerId());
  const [displayName, setDisplayName] = useState<string>(() => profile?.name?.trim() || "أنت");
  useEffect(() => {
    if (profile?.name?.trim()) {
      setDisplayName(profile.name.trim());
    }
  }, [profile?.name]);

  const [phase, setPhase] = useState<ScreenPhase>("TITLE_MENU");
  const [difficulty, setDifficulty] = useState<DuelDifficulty>("mixed");
  const [pace, setPace] = useState<DuelPace>("relaxed");
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>("medium");
  const [friendCodeInput, setFriendCodeInput] = useState<string>("");
  const [muted, setMuted] = useState<boolean>(() => isDuelSoundMuted());
  const [careerStats, setCareerStats] = useState(() => readDuelCareerStats());
  const [lobbyStats, setLobbyStats] = useState<{
    activeMatches: number;
    activePlayers: number;
    waitingInQueue: number;
  }>({ activeMatches: 0, activePlayers: 0, waitingInQueue: 0 });
  const [bannerError, setBannerError] = useState(false);

  // Live match state
  const [wsConnected, setWsConnected] = useState(false);
  const [roomId, setRoomId] = useState<string>("");
  const [roomCode, setRoomCode] = useState<string>("");
  const [matchMode, setMatchMode] = useState<DuelMode>("bot");
  const [matchLang, setMatchLang] = useState<string>(prefs.active);
  const [matchPace, setMatchPace] = useState<DuelPace>("relaxed");
  const [players, setPlayers] = useState<DuelPlayerSummary[]>([]);
  const [countdownSec, setCountdownSec] = useState<number>(3);

  // Queue state
  const [queueWaitingCount, setQueueWaitingCount] = useState<number>(1);
  const [queueElapsedSec, setQueueElapsedSec] = useState<number>(0);

  // Round state
  const [question, setQuestion] = useState<DuelClientQuestion | null>(null);
  const [roundDurationMs, setRoundDurationMs] = useState<number>(30_000);
  const [timeLeftMs, setTimeLeftMs] = useState<number>(30_000);
  const [hasSubmitted, setHasSubmitted] = useState<boolean>(false);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [doubleArmed, setDoubleArmed] = useState<boolean>(false);
  const [reveal, setReveal] = useState<DuelRoundReveal | null>(null);

  // Match Pairs interactive state
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Array<{ leftId: string; rightId: string }>>([]);
  const [pairMistakes, setPairMistakes] = useState<number>(0);
  const [mismatchPair, setMismatchPair] = useState<{ leftId: string; rightId: string } | null>(null);
  const [checkingPair, setCheckingPair] = useState<boolean>(false);

  // Missing-letters & Word-order interactive states
  const [letterSlots, setLetterSlots] = useState<Array<number | null>>([]);
  const [orderedTokenIndices, setOrderedTokenIndices] = useState<number[]>([]);

  // Reactions & end state
  const [myReaction, setMyReaction] = useState<string | null>(null);
  const [opponentReaction, setOpponentReaction] = useState<string | null>(null);
  const [gameOverData, setGameOverData] = useState<{
    winnerId: string | "draw";
    forfeitBy?: string;
    history: DuelRoundHistoryItem[];
  } | null>(null);
  const [rematchVotes, setRematchVotes] = useState<string[]>([]);
  const [mistakesSaved, setMistakesSaved] = useState<boolean>(false);

  const wsRef = useRef<WebSocket | null>(null);
  const roomIdRef = useRef<string>("");
  const phaseRef = useRef<ScreenPhase>("TITLE_MENU");
  const serverOffsetRef = useRef<number>(0);
  const roundEndsAtRef = useRef<number>(0);
  const pendingSendQueueRef = useRef<DuelClientMessage[]>([]);
  const reactionTimerRef = useRef<{ me?: number; opp?: number }>({});
  const questionRef = useRef<DuelClientQuestion | null>(null);
  const matchedPairsRef = useRef<Array<{ leftId: string; rightId: string }>>([]);
  const pairMistakesRef = useRef<number>(0);
  const doubleArmedRef = useRef<boolean>(false);

  useEffect(() => {
    roomIdRef.current = roomId;
  }, [roomId]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    questionRef.current = question;
  }, [question]);
  useEffect(() => {
    matchedPairsRef.current = matchedPairs;
  }, [matchedPairs]);
  useEffect(() => {
    pairMistakesRef.current = pairMistakes;
  }, [pairMistakes]);
  useEffect(() => {
    doubleArmedRef.current = doubleArmed;
  }, [doubleArmed]);

  // Poll lobby stats when in lobby
  useEffect(() => {
    if (
      phase !== "TITLE_MENU" &&
      phase !== "MODE_PICK" &&
      phase !== "QUEUE_RANDOM"
    ) {
      return;
    }
    let cancelled = false;
    const loadStats = async () => {
      try {
        const res = await fetch(`/api/duel/stats?lang=${encodeURIComponent(prefs.active)}`);
        if (!res.ok || cancelled) return;
        const json = await res.json();
        if (!cancelled) {
          setLobbyStats({
            activeMatches: Number(json.activeMatches) || 0,
            activePlayers: Number(json.activePlayers) || 0,
            waitingInQueue: Number(json.waitingInQueue) || 0,
          });
        }
      } catch {
        // ignore transient error
      }
    };
    void loadStats();
    const id = window.setInterval(loadStats, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [phase, prefs.active]);

  // Timer tick
  useEffect(() => {
    if (phase !== "PLAYING") return;
    const update = () => {
      const serverNow = Date.now() + serverOffsetRef.current;
      const left = Math.max(0, roundEndsAtRef.current - serverNow);
      setTimeLeftMs(left);
    };
    update();
    const id = window.setInterval(update, 90);
    return () => window.clearInterval(id);
  }, [phase, question?.roundIndex]);

  const sendWs = useCallback((payload: DuelClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return;
    }
    pendingSendQueueRef.current.push(payload);
  }, []);

  const connectSocket = useCallback(() => {
    const existing = wsRef.current;
    if (
      existing &&
      (existing.readyState === WebSocket.OPEN ||
        existing.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const ws = new WebSocket(getWsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      setWsConnected(true);
      const queued = [...pendingSendQueueRef.current];
      pendingSendQueueRef.current = [];
      for (const msg of queued) {
        ws.send(JSON.stringify(msg));
      }

      if (
        roomIdRef.current &&
        (phaseRef.current === "WAITING_FRIEND" ||
          phaseRef.current === "COUNTDOWN" ||
          phaseRef.current === "PLAYING" ||
          phaseRef.current === "ROUND_REVEAL")
      ) {
        ws.send(
          JSON.stringify({
            type: "reconnect_room",
            roomId: roomIdRef.current,
            playerId,
          } satisfies DuelClientMessage),
        );
      }
    };

    ws.onmessage = (ev) => {
      let msg: DuelServerMessage;
      try {
        msg = JSON.parse(String(ev.data)) as DuelServerMessage;
      } catch {
        return;
      }

      switch (msg.type) {
        case "error": {
          toast.error(msg.message);
          if (phaseRef.current === "QUEUE_RANDOM") {
            setPhase("MODE_PICK");
          }
          break;
        }
        case "queue_waiting": {
          setQueueWaitingCount(msg.waitingCount);
          setQueueElapsedSec(msg.elapsedSec);
          setPhase("QUEUE_RANDOM");
          break;
        }
        case "queue_cancelled": {
          if (phaseRef.current === "QUEUE_RANDOM") {
            setPhase("MODE_PICK");
          }
          break;
        }
        case "room_joined": {
          setRoomId(msg.roomId);
          setRoomCode(msg.roomCode ?? "");
          setMatchMode(msg.mode);
          setMatchLang(msg.lang);
          setMatchPace(msg.pace);
          setPlayers(msg.players);
          setGameOverData(null);
          setRematchVotes([]);
          setMistakesSaved(false);
          setReveal(null);
          if (msg.phase === "waiting_friend") {
            setPhase("WAITING_FRIEND");
          } else if (msg.phase === "countdown") {
            setPhase("COUNTDOWN");
          }
          break;
        }
        case "players_update": {
          setPlayers(msg.players);
          if (msg.phase === "countdown") {
            setGameOverData(null);
            setRematchVotes([]);
            setMistakesSaved(false);
            setReveal(null);
            setPhase("COUNTDOWN");
          }
          break;
        }
        case "countdown": {
          setCountdownSec(msg.seconds);
          setPhase("COUNTDOWN");
          playCountdownBeep(msg.seconds <= 1);
          break;
        }
        case "round_start": {
          serverOffsetRef.current = msg.serverTime - Date.now();
          roundEndsAtRef.current = msg.endsAt;
          setRoundDurationMs(msg.durationMs);
          setTimeLeftMs(Math.max(0, msg.endsAt - msg.serverTime));
          setQuestion(msg.question);
          setPlayers(msg.players);
          setHasSubmitted(false);
          setSelectedOptionIdx(null);
          setEliminatedOptions([]);
          setDoubleArmed(false);
          setReveal(null);

          // Reset match_pairs state
          setSelectedLeftId(null);
          setSelectedRightId(null);
          setMatchedPairs([]);
          setPairMistakes(0);
          setMismatchPair(null);
          setCheckingPair(false);

          if (msg.question.type === "missing_letters") {
            setLetterSlots(new Array(msg.question.blankIndices.length).fill(null));
          } else {
            setLetterSlots([]);
          }
          setOrderedTokenIndices([]);
          setPhase("PLAYING");
          break;
        }
        case "pair_check_result": {
          setCheckingPair(false);
          const q = questionRef.current;
          if (!q || q.type !== "match_pairs" || q.roundIndex !== msg.roundIndex) return;
          if (msg.matched) {
            const existing = matchedPairsRef.current;
            if (existing.some((p) => p.leftId === msg.leftId)) return;
            const nextPairs = [...existing, { leftId: msg.leftId, rightId: msg.rightId }];
            playPairSnapSfx(nextPairs.length - 1);
            setMatchedPairs(nextPairs);
            setSelectedLeftId(null);
            setSelectedRightId(null);
            if (nextPairs.length >= q.leftItems.length) {
              setHasSubmitted(true);
              sendWs({
                type: "submit_answer",
                roundIndex: q.roundIndex,
                completedPairs: true,
                pairMistakes: pairMistakesRef.current,
                useDouble: doubleArmedRef.current,
              });
            }
          } else {
            playWrongSfx();
            emitNiEvent("wrong");
            setPairMistakes((m) => m + 1);
            setMismatchPair({ leftId: msg.leftId, rightId: msg.rightId });
            setSelectedLeftId(null);
            setSelectedRightId(null);
            window.setTimeout(() => setMismatchPair(null), 360);
          }
          break;
        }
        case "hint_granted": {
          playPowerUpSfx();
          setPlayers((prev) =>
            prev.map((p) =>
              p.playerId === playerId ? { ...p, hintsRemaining: msg.hintsRemaining } : p,
            ),
          );
          const q = questionRef.current;
          if (!q || q.roundIndex !== msg.roundIndex) return;

          if (msg.hint.type === "match_pairs" && q.type === "match_pairs") {
            const { leftId, rightId } = msg.hint;
            const existing = matchedPairsRef.current;
            if (!existing.some((p) => p.leftId === leftId)) {
              const nextPairs = [...existing, { leftId, rightId }];
              setMatchedPairs(nextPairs);
              setSelectedLeftId(null);
              setSelectedRightId(null);
              if (nextPairs.length >= q.leftItems.length) {
                setHasSubmitted(true);
                sendWs({
                  type: "submit_answer",
                  roundIndex: q.roundIndex,
                  completedPairs: true,
                  pairMistakes: pairMistakesRef.current,
                  useDouble: doubleArmedRef.current,
                });
              }
            }
          } else if (msg.hint.type === "missing_letters" && q.type === "missing_letters") {
            const { slotIndex, letter } = msg.hint;
            setLetterSlots((prev) => {
              const bankIdx = q.letterBank.findIndex(
                (ch, bIdx) =>
                  ch.toLowerCase() === letter.toLowerCase() &&
                  (!prev.includes(bIdx) || prev[slotIndex] === bIdx),
              );
              if (bankIdx === -1) return prev;
              const next = [...prev];
              next[slotIndex] = bankIdx;
              return next;
            });
          } else if (msg.hint.type === "word_order" && q.type === "word_order") {
            const { nextIndex, token } = msg.hint;
            setOrderedTokenIndices((prev) => {
              const base = prev.slice(0, nextIndex);
              const targetBankIdx = q.scrambledTokens.findIndex(
                (tok, idx) => tok === token && !base.includes(idx),
              );
              if (targetBankIdx === -1) return prev;
              return [...base, targetBankIdx];
            });
          } else if (msg.hint.type === "eliminate_options") {
            setEliminatedOptions(msg.hint.eliminateIndices);
          }
          break;
        }
        case "answer_ack": {
          setHasSubmitted(true);
          break;
        }
        case "opponent_answered": {
          setPlayers((prev) =>
            prev.map((p) =>
              p.playerId === msg.playerId ? { ...p, answeredThisRound: true } : p,
            ),
          );
          playOpponentLockSfx();
          break;
        }
        case "round_reveal": {
          setReveal(msg.reveal);
          setPlayers(msg.players);
          setPhase("ROUND_REVEAL");
          const myRes = msg.reveal.results.find((r) => r.playerId === playerId);
          if (myRes?.isCorrect || myRes?.isPartial) {
            playCorrectSfx();
            emitNiEvent("correct");
          } else {
            playWrongSfx();
            emitNiEvent("wrong");
          }
          break;
        }
        case "game_over": {
          setPlayers(msg.players);
          setGameOverData({
            winnerId: msg.winnerId,
            forfeitBy: msg.forfeitBy,
            history: msg.history,
          });
          setPhase("GAME_OVER");

          const mePlayer = msg.players.find((p) => p.playerId === playerId);
          const won = msg.winnerId === playerId;
          const draw = msg.winnerId === "draw";
          if (won) {
            playVictorySfx();
            emitNiEvent("stage_complete", "المنافسة المباشرة");
          }
          const updated = recordDuelMatchStats({
            won,
            draw,
            score: mePlayer?.score ?? 0,
          });
          setCareerStats(updated);
          recordStudyActivity(prefs.active);
          break;
        }
        case "reaction": {
          if (msg.fromPlayerId === playerId) {
            setMyReaction(msg.emoji);
            if (reactionTimerRef.current.me) clearTimeout(reactionTimerRef.current.me);
            reactionTimerRef.current.me = window.setTimeout(() => setMyReaction(null), 2000);
          } else {
            setOpponentReaction(msg.emoji);
            if (reactionTimerRef.current.opp) clearTimeout(reactionTimerRef.current.opp);
            reactionTimerRef.current.opp = window.setTimeout(() => setOpponentReaction(null), 2000);
          }
          break;
        }
        case "rematch_status": {
          setRematchVotes(msg.requestedBy);
          break;
        }
        case "room_closed": {
          toast.info(msg.reason || "تم إغلاق الغرفة");
          setRoomId("");
          setRoomCode("");
          setPhase("MODE_PICK");
          break;
        }
      }
    };

    ws.onclose = () => {
      setWsConnected(false);
      if (
        roomIdRef.current &&
        (phaseRef.current === "WAITING_FRIEND" ||
          phaseRef.current === "COUNTDOWN" ||
          phaseRef.current === "PLAYING" ||
          phaseRef.current === "ROUND_REVEAL")
      ) {
        window.setTimeout(() => {
          connectSocket();
        }, 1200);
      }
    };
  }, [playerId, prefs.active, sendWs]);

  useEffect(() => {
    connectSocket();
    return () => {
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connectSocket]);

  useEffect(() => {
    const inviteCode = searchParams.get("room")?.trim().toUpperCase();
    if (inviteCode && inviteCode.length >= 4 && phase === "TITLE_MENU") {
      setFriendCodeInput(inviteCode);
      setPhase("FRIEND_SETUP");
      setSearchParams({}, { replace: true });
    }
  }, [phase, searchParams, setSearchParams]);

  const me = useMemo(
    () => players.find((p) => p.playerId === playerId) ?? null,
    [players, playerId],
  );
  const opponent = useMemo(
    () => players.find((p) => p.playerId !== playerId) ?? null,
    [players, playerId],
  );

  const matchLangInfo = useMemo(() => getLangInfo(matchLang), [matchLang]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setDuelSoundMuted(next);
    if (!next) playTapSfx();
  };

  const handleStartBot = () => {
    playTapSfx();
    connectSocket();
    sendWs({
      type: "start_bot",
      playerId,
      playerName: displayName.trim() || "أنت",
      avatarUrl: profile?.avatarSrc,
      lang: prefs.active,
      difficulty,
      botDifficulty,
      pace,
    });
  };

  const handleCreateFriendRoom = () => {
    playTapSfx();
    connectSocket();
    sendWs({
      type: "create_friend",
      playerId,
      playerName: displayName.trim() || "لاعب 1",
      avatarUrl: profile?.avatarSrc,
      lang: prefs.active,
      difficulty,
      pace,
    });
  };

  const handleJoinFriendRoom = () => {
    const code = friendCodeInput.trim().toUpperCase();
    if (code.length < 4) {
      toast.error("أدخل كود الغرفة المكون من 6 أحرف");
      return;
    }
    playTapSfx();
    connectSocket();
    sendWs({
      type: "join_friend",
      roomCode: code,
      playerId,
      playerName: displayName.trim() || "لاعب 2",
      avatarUrl: profile?.avatarSrc,
    });
  };

  const handleJoinRandom = () => {
    playTapSfx();
    connectSocket();
    setQueueElapsedSec(0);
    setPhase("QUEUE_RANDOM");
    sendWs({
      type: "join_random",
      playerId,
      playerName: displayName.trim() || "لاعب",
      avatarUrl: profile?.avatarSrc,
      lang: prefs.active,
      difficulty,
      pace,
    });
  };

  const handleCancelQueue = () => {
    playTapSfx();
    sendWs({ type: "cancel_queue" });
    setPhase("MODE_PICK");
  };

  const handleLeaveToMenu = () => {
    playTapSfx();
    if (roomId) {
      sendWs({ type: "leave_room" });
    } else if (phase === "QUEUE_RANDOM") {
      sendWs({ type: "cancel_queue" });
    }
    setRoomId("");
    setRoomCode("");
    setPlayers([]);
    setQuestion(null);
    setReveal(null);
    setGameOverData(null);
    setPhase("MODE_PICK");
  };

  const handleUseHint = () => {
    if (phase !== "PLAYING" || !question || hasSubmitted) return;
    if ((me?.hintsRemaining ?? 0) <= 0) return;
    playTapSfx();
    if (question.type === "missing_letters") {
      const currentSlots = letterSlots.map((bIdx) =>
        bIdx !== null ? question.letterBank[bIdx] ?? null : null,
      );
      sendWs({ type: "use_hint", roundIndex: question.roundIndex, currentSlots });
    } else if (question.type === "word_order") {
      const currentTokens = orderedTokenIndices.map((idx) => question.scrambledTokens[idx]);
      sendWs({ type: "use_hint", roundIndex: question.roundIndex, currentTokens });
    } else if (question.type === "match_pairs") {
      sendWs({
        type: "use_hint",
        roundIndex: question.roundIndex,
        matchedPairIds: matchedPairs.map((p) => p.leftId),
      });
    } else {
      sendWs({ type: "use_hint", roundIndex: question.roundIndex });
    }
  };

  const handleTapLeftPair = (leftId: string) => {
    if (phase !== "PLAYING" || !question || question.type !== "match_pairs" || hasSubmitted || checkingPair) {
      return;
    }
    if (matchedPairs.some((p) => p.leftId === leftId)) return;
    playTapSfx();

    if (selectedRightId) {
      setCheckingPair(true);
      setSelectedLeftId(leftId);
      sendWs({
        type: "check_pair",
        roundIndex: question.roundIndex,
        leftId,
        rightId: selectedRightId,
      });
      return;
    }
    setSelectedLeftId((prev) => (prev === leftId ? null : leftId));
  };

  const handleTapRightPair = (rightId: string) => {
    if (phase !== "PLAYING" || !question || question.type !== "match_pairs" || hasSubmitted || checkingPair) {
      return;
    }
    if (matchedPairs.some((p) => p.rightId === rightId)) return;
    playTapSfx();

    if (selectedLeftId) {
      setCheckingPair(true);
      setSelectedRightId(rightId);
      sendWs({
        type: "check_pair",
        roundIndex: question.roundIndex,
        leftId: selectedLeftId,
        rightId,
      });
      return;
    }
    setSelectedRightId((prev) => (prev === rightId ? null : rightId));
  };

  const handleSelectOption = useCallback(
    (idx: number) => {
      if (phase !== "PLAYING" || !question || hasSubmitted) return;
      if (question.type !== "word_choice" && question.type !== "context_blank") return;
      if (eliminatedOptions.includes(idx)) return;
      playTapSfx();
      setSelectedOptionIdx(idx);
      setHasSubmitted(true);
      sendWs({
        type: "submit_answer",
        roundIndex: question.roundIndex,
        answerIndex: idx,
        useDouble: doubleArmedRef.current,
      });
    },
    [eliminatedOptions, hasSubmitted, phase, question, sendWs],
  );

  const handlePickBankLetter = useCallback(
    (bankIdx: number) => {
      if (phase !== "PLAYING" || !question || question.type !== "missing_letters" || hasSubmitted) {
        return;
      }
      if (letterSlots.includes(bankIdx)) return;
      const nextEmpty = letterSlots.findIndex((s) => s === null);
      if (nextEmpty === -1) return;
      playTapSfx();
      setLetterSlots((prev) => {
        const next = [...prev];
        next[nextEmpty] = bankIdx;
        return next;
      });
    },
    [hasSubmitted, letterSlots, phase, question],
  );

  const handleClearSlot = useCallback(
    (slotIdx: number) => {
      if (phase !== "PLAYING" || hasSubmitted) return;
      if (letterSlots[slotIdx] === null) return;
      playTapSfx();
      setLetterSlots((prev) => {
        const next = [...prev];
        next[slotIdx] = null;
        return next;
      });
    },
    [hasSubmitted, letterSlots, phase],
  );

  const handleSubmitMissingLetters = useCallback(() => {
    if (phase !== "PLAYING" || !question || question.type !== "missing_letters" || hasSubmitted) {
      return;
    }
    if (letterSlots.some((s) => s === null)) {
      toast.info("أكمل جميع الحروف أولاً أو استخدم التلميح الذكي");
      return;
    }
    playTapSfx();
    const letters = letterSlots.map((bankIdx) => question.letterBank[bankIdx ?? 0] ?? "");
    setHasSubmitted(true);
    sendWs({
      type: "submit_answer",
      roundIndex: question.roundIndex,
      letters,
      useDouble: doubleArmedRef.current,
    });
  }, [hasSubmitted, letterSlots, phase, question, sendWs]);

  const handleToggleScrambledToken = useCallback(
    (tokenIdx: number) => {
      if (phase !== "PLAYING" || !question || question.type !== "word_order" || hasSubmitted) {
        return;
      }
      playTapSfx();
      setOrderedTokenIndices((prev) =>
        prev.includes(tokenIdx) ? prev.filter((i) => i !== tokenIdx) : [...prev, tokenIdx],
      );
    },
    [hasSubmitted, phase, question],
  );

  const handleSubmitWordOrder = useCallback(() => {
    if (phase !== "PLAYING" || !question || question.type !== "word_order" || hasSubmitted) {
      return;
    }
    if (orderedTokenIndices.length < question.tokenCount) {
      toast.info("رتّب جميع الكلمات أولاً");
      return;
    }
    playTapSfx();
    const tokens = orderedTokenIndices.map((idx) => question.scrambledTokens[idx]);
    setHasSubmitted(true);
    sendWs({
      type: "submit_answer",
      roundIndex: question.roundIndex,
      tokens,
      useDouble: doubleArmedRef.current,
    });
  }, [hasSubmitted, orderedTokenIndices, phase, question, sendWs]);

  useEffect(() => {
    if (phase !== "PLAYING" || !question || hasSubmitted) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (question.type === "word_choice" || question.type === "context_blank") {
        if (["1", "2", "3", "4"].includes(e.key)) {
          const idx = Number(e.key) - 1;
          if (idx < question.options.length && !eliminatedOptions.includes(idx)) {
            e.preventDefault();
            handleSelectOption(idx);
          }
        }
        return;
      }
      if (question.type === "missing_letters") {
        if (e.key === "Backspace") {
          e.preventDefault();
          const lastFilled = [...letterSlots]
            .map((v, i) => (v !== null ? i : -1))
            .filter((i) => i !== -1)
            .pop();
          if (lastFilled !== undefined) handleClearSlot(lastFilled);
          return;
        }
        if (e.key === "Enter" && letterSlots.every((s) => s !== null)) {
          e.preventDefault();
          handleSubmitMissingLetters();
          return;
        }
        if (e.key.length === 1) {
          const matchIdx = question.letterBank.findIndex(
            (ch, idx) =>
              !letterSlots.includes(idx) &&
              ch.toLowerCase() === e.key.toLowerCase(),
          );
          if (matchIdx !== -1) {
            e.preventDefault();
            handlePickBankLetter(matchIdx);
          }
        }
      }
      if (question.type === "word_order" && e.key === "Enter") {
        if (orderedTokenIndices.length === question.tokenCount) {
          e.preventDefault();
          handleSubmitWordOrder();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    eliminatedOptions,
    handleClearSlot,
    handlePickBankLetter,
    handleSelectOption,
    handleSubmitMissingLetters,
    handleSubmitWordOrder,
    hasSubmitted,
    letterSlots,
    orderedTokenIndices.length,
    phase,
    question,
  ]);

  const handleCopyInvite = async (kind: "code" | "link") => {
    const shareUrl = `${window.location.origin}/#/duel?room=${roomCode}`;
    const value = kind === "code" ? roomCode : shareUrl;
    try {
      await navigator.clipboard.writeText(value);
      toast.success(kind === "code" ? "تم نسخ كود الغرفة" : "تم نسخ رابط الدعوة");
    } catch {
      toast.info(value);
    }
  };

  const handleShareNative = async () => {
    const shareUrl = `${window.location.origin}/#/duel?room=${roomCode}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "ساحة المبارزة اللغوية · ١ ضد ١",
          text: `تحداني في لعبة تعلم ${matchLangInfo.name}! كود الغرفة: ${roomCode}`,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
      }
    }
    void handleCopyInvite("link");
  };

  const handleSaveMistakesToReview = () => {
    if (!gameOverData) return;
    const missed = gameOverData.history.filter((h) => !h.myCorrect);
    const items = missed.length > 0 ? missed : gameOverData.history.slice(0, 4);
    for (const item of items) {
      addOrUpdateReviewItem(
        {
          kind: item.type === "word_order" || item.type === "context_blank" ? "sentence" : "word",
          target: item.targetText,
          meaningAr: item.meaningAr,
          pron: item.pron,
          lang: matchLang,
          sourceType: item.type === "word_order" || item.type === "context_blank" ? "sentence" : "dictionary",
          sourceLabelAr: "ساحة المبارزة",
          sourceUrl: "/duel",
        },
        { asMistake: missed.length > 0, asManual: true, bumpDueNow: true },
      );
    }
    setMistakesSaved(true);
    toast.success(
      missed.length > 0
        ? `تمت إضافة ${missed.length} عبارات للمراجعة المتباعدة`
        : `تم حفظ ${items.length} عناصر في المراجعة`,
    );
  };

  const inActiveMatch =
    phase === "COUNTDOWN" ||
    phase === "PLAYING" ||
    phase === "ROUND_REVEAL" ||
    phase === "GAME_OVER";

  const timerPct =
    roundDurationMs > 0
      ? Math.max(0, Math.min(100, (timeLeftMs / roundDurationMs) * 100))
      : 0;
  const secondsLeft = Math.ceil(timeLeftMs / 1000);

  // Momentum Tug-of-War percentage (0..100, 50 = tie, >50 = You leading)
  const myScore = me?.score ?? 0;
  const oppScore = opponent?.score ?? 0;
  const scoreDiff = myScore - oppScore;
  const momentumPct =
    myScore === oppScore
      ? 50
      : Math.max(12, Math.min(88, 50 + (scoreDiff / Math.max(150, myScore + oppScore)) * 60));

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3">
          {inActiveMatch || phase === "WAITING_FRIEND" || phase === "QUEUE_RANDOM" ? (
            <button
              type="button"
              onClick={handleLeaveToMenu}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary whitespace-nowrap shrink-0"
            >
              <ArrowRight className="size-4" />
              <span>إنهاء</span>
            </button>
          ) : (
            <Link
              to="/"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary whitespace-nowrap shrink-0"
            >
              <ArrowRight className="size-4" />
              <span>الرئيسية</span>
            </Link>
          )}

          <div className="flex items-center gap-2 text-sm font-semibold whitespace-nowrap">
            <span>{matchLangInfo.flag}</span>
            <span>ساحة المبارزة · {matchLangInfo.name}</span>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? "تشغيل المؤثرات الصوتية" : "كتم المؤثرات الصوتية"}
            className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-secondary shrink-0"
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6">
        {/* PHASE 1: LUXURY ARENA TITLE MENU */}
        {phase === "TITLE_MENU" && (
          <div className="space-y-6">
            <section className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
              {/* Arena Banner Background with measured scrim */}
              {!bannerError && (
                <img
                  src={ARENA_BANNER_SRC}
                  alt="خلفية ساحة المبارزة اللغوية"
                  referrerPolicy="no-referrer"
                  onError={() => setBannerError(true)}
                  className="pointer-events-none absolute inset-0 size-full object-cover opacity-45"
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/45"
              />

              <div className="relative z-10 p-6 sm:p-8">
                <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{langInfo.flag}</span>
                      <span>{localizedLangName}</span>
                      <span aria-hidden="true">·</span>
                      <span>8 جولات تفاعلية</span>
                      <span aria-hidden="true">·</span>
                      <span>{wsConnected ? "متصل" : "جارٍ التهيئة"}</span>
                    </div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-balance sm:text-4xl">
                      ساحة المبارزة اللغوية
                    </h1>
                    <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                      تجربة لعب هادئة وممتعة لتعلّم {localizedLangName}: ربط أزواج، ترميم الكلمات،
                      بناء الجمل، وتلميحات ذكية مع ميزة مضاعفة النقاط ×2.
                    </p>
                  </div>

                  <div className="flex flex-col items-stretch gap-2.5 sm:min-w-[230px]">
                    <button
                      type="button"
                      onClick={() => {
                        playTapSfx();
                        setPhase("MODE_PICK");
                      }}
                      className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-2xl bg-amber-400 px-6 py-3 text-base font-extrabold text-zinc-950 shadow-sm transition-transform active:scale-[0.98] hover:bg-amber-300 whitespace-nowrap"
                    >
                      <Swords className="size-5" />
                      <span>ابدأ اللعب</span>
                    </button>
                    <Link
                      to="/settings"
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-border bg-background/70 px-4 py-2 text-xs font-medium text-foreground backdrop-blur-sm transition-colors hover:bg-secondary whitespace-nowrap"
                    >
                      <Globe className="size-3.5" />
                      <span>تغيير اللغة ({langInfo.native})</span>
                    </Link>
                  </div>
                </div>

                {/* Pace & Level Controls */}
                <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 md:grid-cols-2">
                  <div>
                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                      إيقاع اللعب (اختر راحتك)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playTapSfx();
                          setPace("relaxed");
                        }}
                        className={cn(
                          "flex min-h-[48px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-right transition-colors",
                          pace === "relaxed"
                            ? "border-amber-400/70 bg-amber-400/15 text-foreground"
                            : "border-border bg-background/60 text-muted-foreground hover:bg-secondary",
                        )}
                      >
                        <span className="text-sm font-bold">مريح · بلا توتر</span>
                        <span className="text-[11px] opacity-80">30–38 ثانية للجولة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playTapSfx();
                          setPace("fast");
                        }}
                        className={cn(
                          "flex min-h-[48px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-right transition-colors",
                          pace === "fast"
                            ? "border-amber-400/70 bg-amber-400/15 text-foreground"
                            : "border-border bg-background/60 text-muted-foreground hover:bg-secondary",
                        )}
                      >
                        <span className="text-sm font-bold">تحدي سريع</span>
                        <span className="text-[11px] opacity-80">16–21 ثانية حماسية</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                      <span>مستوى المفردات</span>
                      <span>
                        المتصلون:{" "}
                        <strong className="font-mono tabular-nums text-foreground">
                          {lobbyStats.activePlayers}
                        </strong>
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {DIFFICULTIES.map((d) => {
                        const active = difficulty === d.id;
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => {
                              playTapSfx();
                              setDifficulty(d.id);
                            }}
                            className={cn(
                              "flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-colors",
                              active
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-background/60 text-foreground hover:bg-secondary",
                            )}
                          >
                            <span className="text-xs font-bold leading-tight">{d.label}</span>
                            <span
                              className={cn(
                                "mt-0.5 text-[10px]",
                                active ? "text-primary-foreground/80" : "text-muted-foreground",
                              )}
                            >
                              {d.hint}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Profile + Arena Features */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="surface rounded-2xl p-5 md:col-span-2">
                <h2 className="mb-3 text-sm font-bold">كيف تصنع فرقاً في المبارزة؟</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border bg-secondary/35 p-3.5">
                    <p className="text-sm font-bold">ربط الأزواج السريع</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      صِل الكلمات الأربع بمعانيها بنقرات متتالية مع نطق فوري لكل كلمة.
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-secondary/35 p-3.5">
                    <p className="text-sm font-bold">ترميم الكلمة وبناء الجملة</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      أكمل الحروف الناقصة أو رتّب الجملة مع نقاط تشجيعية حتى عند الاقتراب.
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-secondary/35 p-3.5">
                    <p className="text-sm font-bold">تلميح ذكي ×2</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      يكشف لك حرفاً أو زوجاً أو يحذف خيارين خاطئين في اللحظة الحاسمة.
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-secondary/35 p-3.5">
                    <p className="text-sm font-bold">جولة مضاعفة ×2</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      فعّلها قبل الإجابة في جولة تثق بها لمضاعفة نقاطك وتجاوز خصمك.
                    </p>
                  </div>
                </div>
              </div>

              <div className="surface flex flex-col justify-between rounded-2xl p-5">
                <div className="flex items-center gap-3 border-b border-border pb-3.5">
                  <DuelAvatar
                    src={profile?.avatarSrc}
                    fallbackSrc={AVATAR_CHALLENGER_SRC}
                    alt="صورتك في الساحة"
                    sizeClass="size-12"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">بطاقة المتحدي</p>
                    <input
                      type="text"
                      maxLength={24}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="اسمك..."
                      className="mt-0.5 w-full rounded-lg border border-border bg-secondary/50 px-2.5 py-1 text-sm font-bold text-foreground outline-none focus:border-amber-400/70"
                    />
                  </div>
                </div>
                <div className="mt-3.5 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">المباريات</span>
                    <span className="font-mono font-bold tabular-nums">
                      {careerStats.matchesPlayed}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">الانتصارات</span>
                    <span className="font-mono font-bold tabular-nums text-emerald-400">
                      {careerStats.wins}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">أعلى رصيد</span>
                    <span className="font-mono font-bold tabular-nums text-amber-400">
                      {careerStats.bestScore}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PHASE 2: MODE PICKER */}
        {phase === "MODE_PICK" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold sm:text-2xl">اختر خصمك الآن</h1>
                <p className="mt-1 text-xs text-muted-foreground">
                  {langInfo.flag} {localizedLangName} ·{" "}
                  {pace === "relaxed" ? "إيقاع مريح" : "تحدي سريع"} ·{" "}
                  {DIFFICULTIES.find((d) => d.id === difficulty)?.label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTapSfx();
                  setPhase("TITLE_MENU");
                }}
                className="min-h-[40px] rounded-xl border border-border px-3.5 py-2 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                رجوع للإعدادات
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Vs Bot */}
              <button
                type="button"
                onClick={() => {
                  playTapSfx();
                  setPhase("BOT_SETUP");
                }}
                className="surface group flex flex-col justify-between rounded-2xl p-5 text-right transition-transform active:scale-[0.99] hover:border-amber-400/50"
              >
                <div>
                  <DuelAvatar
                    fallbackSrc={AVATAR_BOT_SRC}
                    alt="شعار اللعب ضد بوت"
                    sizeClass="size-14 mb-4"
                  />
                  <h2 className="text-lg font-bold">ضد بوت ذكي</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    العب فوراً بدون انتظار، واختر مستوى البوت المناسب لإيقاعك.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-amber-400">
                  <span>بدء تحدي البوت</span>
                  <span aria-hidden="true">←</span>
                </span>
              </button>

              {/* Vs Friend */}
              <button
                type="button"
                onClick={() => {
                  playTapSfx();
                  setPhase("FRIEND_SETUP");
                }}
                className="surface group flex flex-col justify-between rounded-2xl p-5 text-right transition-transform active:scale-[0.99] hover:border-amber-400/50"
              >
                <div>
                  <DuelAvatar
                    fallbackSrc={AVATAR_RIVAL_SRC}
                    alt="شعار اللعب ضد صديق"
                    sizeClass="size-14 mb-4"
                  />
                  <h2 className="text-lg font-bold">ضد صديق</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    افتح غرفة خاصة بكود مشاركة، أو انضم إلى غرفة صديقك مباشرة.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-amber-400">
                  <span>إنشاء أو دخول غرفة</span>
                  <span aria-hidden="true">←</span>
                </span>
              </button>

              {/* Random Match */}
              <button
                type="button"
                onClick={handleJoinRandom}
                className="surface group flex flex-col justify-between rounded-2xl p-5 text-right transition-transform active:scale-[0.99] hover:border-amber-400/50"
              >
                <div>
                  <div className="mb-4 grid size-14 place-items-center rounded-2xl border border-white/15 bg-secondary">
                    <Globe className="size-7 text-emerald-400" />
                  </div>
                  <h2 className="text-lg font-bold">لعب عشوائي</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    واجه لاعباً حقيقياً متصلاً الآن في {localizedLangName} عبر جولات متزامنة.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                  <span>
                    بحث عن منافس ({lobbyStats.waitingInQueue} بالانتظار)
                  </span>
                  <span aria-hidden="true">←</span>
                </span>
              </button>
            </div>
          </div>
        )}

        {/* BOT SETUP */}
        {phase === "BOT_SETUP" && (
          <section className="surface mx-auto max-w-xl rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <DuelAvatar fallbackSrc={AVATAR_BOT_SRC} alt="البوت" sizeClass="size-11" />
                <h1 className="text-xl font-bold">اختر مستوى البوت</h1>
              </div>
              <button
                type="button"
                onClick={() => setPhase("MODE_PICK")}
                className="rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary"
              >
                رجوع
              </button>
            </div>
            <div className="mt-5 space-y-3">
              {BOT_LEVELS.map((lvl) => {
                const active = botDifficulty === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => {
                      playTapSfx();
                      setBotDifficulty(lvl.id);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-2xl border p-4 text-right transition-colors",
                      active
                        ? "border-amber-400/70 bg-amber-400/15 text-foreground"
                        : "border-border bg-secondary/35 hover:bg-secondary",
                    )}
                  >
                    <div>
                      <p className="text-base font-bold">{lvl.label}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{lvl.sub}</p>
                    </div>
                    {active && <Check className="size-5 shrink-0 text-amber-400" />}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleStartBot}
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 py-3 text-base font-extrabold text-zinc-950 hover:bg-amber-300"
            >
              <Swords className="size-5" />
              <span>ابدأ المبارزة</span>
            </button>
          </section>
        )}

        {/* FRIEND SETUP */}
        {phase === "FRIEND_SETUP" && (
          <section className="mx-auto grid max-w-2xl grid-cols-1 gap-4 md:grid-cols-2">
            <div className="surface flex flex-col justify-between rounded-3xl p-6">
              <div>
                <h2 className="text-lg font-bold">إنشاء غرفة خاصة</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  أنشئ غرفة بـ {localizedLangName} واحصل على كود ورابط ترسله لصديقك.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCreateFriendRoom}
                className="mt-6 min-h-[48px] w-full rounded-2xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-zinc-950 hover:bg-amber-300"
              >
                إنشاء غرفة الآن
              </button>
            </div>

            <div className="surface flex flex-col justify-between rounded-3xl p-6">
              <div>
                <h2 className="text-lg font-bold">دخول بكود صديقك</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  اكتب الكود الذي وصلك من صديقك للدخول إلى الساحة معاً.
                </p>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={8}
                  value={friendCodeInput}
                  onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase())}
                  placeholder="مثال: K7M9P2"
                  className="mt-4 w-full rounded-xl border border-border bg-secondary/50 px-4 py-3 text-center font-mono text-lg font-bold tracking-widest uppercase text-foreground outline-none focus:border-amber-400/70"
                />
              </div>
              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPhase("MODE_PICK")}
                  className="min-h-[44px] rounded-xl border border-border px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-secondary"
                >
                  رجوع
                </button>
                <button
                  type="button"
                  onClick={handleJoinFriendRoom}
                  className="min-h-[44px] flex-1 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:opacity-95"
                >
                  دخول الغرفة
                </button>
              </div>
            </div>
          </section>
        )}

        {/* WAITING FRIEND */}
        {phase === "WAITING_FRIEND" && (
          <section className="surface mx-auto max-w-lg rounded-3xl p-6 text-center">
            <p className="text-xs text-muted-foreground">
              {matchLangInfo.flag} غرفة خاصة · {matchPace === "relaxed" ? "إيقاع مريح" : "تحدي سريع"}
            </p>
            <h1 className="mt-2 text-xl font-bold">شارك الكود مع صديقك</h1>
            <div
              dir="ltr"
              className="mx-auto mt-5 flex max-w-xs items-center justify-center rounded-2xl border border-amber-400/40 bg-secondary/60 py-4 font-mono text-3xl font-extrabold tracking-[0.25em] text-amber-300"
            >
              {roomCode}
            </div>
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => void handleCopyInvite("code")}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-secondary/50 px-3 py-2 text-xs font-semibold hover:bg-secondary"
              >
                <Copy className="size-4" />
                <span>نسخ الكود</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyInvite("link")}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-secondary/50 px-3 py-2 text-xs font-semibold hover:bg-secondary"
              >
                <Copy className="size-4" />
                <span>نسخ الرابط</span>
              </button>
              <button
                type="button"
                onClick={() => void handleShareNative()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-400 px-3 py-2 text-xs font-extrabold text-zinc-950 hover:bg-amber-300"
              >
                <Share2 className="size-4" />
                <span>مشاركة</span>
              </button>
            </div>
            <p className="mt-5 text-xs text-muted-foreground">
              ستنطلق الجولة الأولى فور انضمام صديقك.
            </p>
          </section>
        )}

        {/* QUEUE RANDOM */}
        {phase === "QUEUE_RANDOM" && (
          <section className="surface mx-auto max-w-lg rounded-3xl p-7 text-center">
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-secondary">
              <Globe className="size-7 animate-spin text-emerald-400" style={{ animationDuration: "3.5s" }} />
            </div>
            <h1 className="text-xl font-bold">جارٍ البحث عن منافس...</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {langInfo.flag} {localizedLangName} · الوقت:{" "}
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {queueElapsedSec} ث
              </span>
              {" · "}
              بالانتظار:{" "}
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {queueWaitingCount}
              </span>
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={handleCancelQueue}
                className="min-h-[44px] rounded-xl border border-border px-5 py-2.5 text-sm font-medium hover:bg-secondary"
              >
                إلغاء البحث
              </button>
              {queueElapsedSec >= 6 && (
                <button
                  type="button"
                  onClick={() => {
                    sendWs({ type: "cancel_queue" });
                    setPhase("BOT_SETUP");
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-zinc-950 hover:bg-amber-300"
                >
                  <Bot className="size-4" />
                  <span>ابدأ فوراً ضد بوت ذكي</span>
                </button>
              )}
            </div>
          </section>
        )}

        {/* LIVE ARENA: COUNTDOWN / PLAYING / ROUND_REVEAL */}
        {(phase === "COUNTDOWN" || phase === "PLAYING" || phase === "ROUND_REVEAL") && (
          <div className="space-y-4">
            {/* Arena Scoreboard + Tug-of-War Momentum */}
            <section className="surface rounded-3xl p-4">
              <div className="grid grid-cols-2 gap-3">
                {/* Player 1: Me */}
                <div className="relative flex items-center justify-between gap-2.5 rounded-2xl border border-border bg-secondary/45 p-2.5 sm:p-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <DuelAvatar
                      src={me?.avatarUrl || profile?.avatarSrc}
                      fallbackSrc={AVATAR_CHALLENGER_SRC}
                      alt={me?.name || displayName}
                      sizeClass="size-10 sm:size-11"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold">{me?.name || displayName}</span>
                        {me && me.streak >= 2 && (
                          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-400">
                            <Flame className="size-3.5" />
                            {me.streak}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {phase === "PLAYING"
                          ? hasSubmitted
                            ? "أرسلت إجابتك ✓"
                            : "دورك الآن"
                          : "جاهز"}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xl font-black tabular-nums text-amber-300">
                    {myScore}
                  </span>
                  {myReaction && (
                    <span className="absolute -top-3 left-3 rounded-xl border border-border bg-card px-2 py-0.5 text-lg shadow-sm">
                      {myReaction}
                    </span>
                  )}
                </div>

                {/* Player 2: Opponent */}
                <div className="relative flex items-center justify-between gap-2.5 rounded-2xl border border-border bg-secondary/45 p-2.5 sm:p-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <DuelAvatar
                      src={opponent?.avatarUrl}
                      fallbackSrc={matchMode === "bot" ? AVATAR_BOT_SRC : AVATAR_RIVAL_SRC}
                      alt={opponent?.name || "الخصم"}
                      sizeClass="size-10 sm:size-11"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold">
                          {opponent?.name || "الخصم"}
                        </span>
                        {opponent && opponent.streak >= 2 && (
                          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-400">
                            <Flame className="size-3.5" />
                            {opponent.streak}
                          </span>
                        )}
                      </div>
                      <p
                        className={cn(
                          "text-[11px]",
                          opponent?.answeredThisRound
                            ? "text-emerald-400"
                            : !opponent?.connected
                              ? "text-amber-400"
                              : "text-muted-foreground",
                        )}
                      >
                        {!opponent?.connected
                          ? "يعيد الاتصال..."
                          : phase === "PLAYING"
                            ? opponent?.answeredThisRound
                              ? "أنهى — خذ وقتك"
                              : "يفكّر..."
                            : "جاهز"}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xl font-black tabular-nums">
                    {oppScore}
                  </span>
                  {opponentReaction && (
                    <span className="absolute -top-3 left-3 rounded-xl border border-border bg-card px-2 py-0.5 text-lg shadow-sm">
                      {opponentReaction}
                    </span>
                  )}
                </div>
              </div>

              {/* Momentum Tug-of-War Balance Bar */}
              <div className="mt-3 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>
                    {scoreDiff > 0
                      ? `أنت متقدّم بفارق ${scoreDiff}`
                      : scoreDiff < 0
                        ? `${opponent?.name} متقدّم بفارق ${Math.abs(scoreDiff)}`
                        : "تعادل تام في النقاط"}
                  </span>
                  {question && (
                    <span className="inline-flex items-center gap-1.5">
                      <span>
                        الجولة{" "}
                        <strong className="font-mono tabular-nums text-foreground">
                          {question.roundIndex + 1}/{question.totalRounds}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono font-bold tabular-nums text-amber-300">
                        <Timer className="size-3.5" />
                        {phase === "ROUND_REVEAL" ? "النتيجة" : `${secondsLeft}ث`}
                      </span>
                    </span>
                  )}
                </div>

                <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full bg-gradient-to-l from-amber-400 to-emerald-400 transition-[width] duration-300"
                    style={{ width: `${momentumPct}%` }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 left-1/2 w-0.5 bg-background/70"
                  />
                </div>

                {question && phase === "PLAYING" && (
                  <div className="h-1 w-full overflow-hidden rounded-full bg-secondary/60">
                    <div
                      className="h-full bg-amber-400/75 transition-[width] duration-100 ease-linear"
                      style={{ width: `${timerPct}%` }}
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Countdown View */}
            {phase === "COUNTDOWN" && (
              <section className="surface rounded-3xl px-6 py-16 text-center">
                <p className="text-sm text-muted-foreground">استعد للمبارزة...</p>
                <div className="mt-3 font-mono text-6xl font-black tabular-nums text-amber-300">
                  {countdownSec}
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                  {me?.name} ضد {opponent?.name}
                </p>
              </section>
            )}

            {/* Active Question Card */}
            {(phase === "PLAYING" || phase === "ROUND_REVEAL") && question && (
              <section className="surface rounded-3xl p-5 sm:p-6">
                {/* Top Challenge Strip + Power-ups */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-300">
                    {roundTypeLabelAr(question.type)}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Smart Hint Powerup */}
                    <button
                      type="button"
                      disabled={
                        phase !== "PLAYING" ||
                        hasSubmitted ||
                        (me?.hintsRemaining ?? 0) <= 0
                      }
                      onClick={handleUseHint}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-border bg-secondary/70 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-secondary disabled:opacity-40 whitespace-nowrap"
                    >
                      <Lightbulb className="size-3.5 text-amber-400" />
                      <span>تلميح ({me?.hintsRemaining ?? 0})</span>
                    </button>

                    {/* Double Points Boost */}
                    <button
                      type="button"
                      disabled={
                        phase !== "PLAYING" ||
                        hasSubmitted ||
                        ((me?.doublesRemaining ?? 0) <= 0 && !doubleArmed)
                      }
                      onClick={() => {
                        playPowerUpSfx();
                        setDoubleArmed((d) => !d);
                      }}
                      className={cn(
                        "inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-40 whitespace-nowrap",
                        doubleArmed
                          ? "border-amber-400 bg-amber-400 text-zinc-950"
                          : "border-border bg-secondary/70 text-foreground hover:bg-secondary",
                      )}
                    >
                      <Zap className="size-3.5" />
                      <span>مضاعفة ×2 ({me?.doublesRemaining ?? 0})</span>
                    </button>

                    {/* Audio Speak */}
                    <button
                      type="button"
                      onClick={() => {
                        playTapSfx();
                        speak(question.speechText, matchLang, 0.9);
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-border bg-secondary/70 px-3 py-1.5 text-xs font-semibold hover:bg-secondary whitespace-nowrap"
                    >
                      <Volume2 className="size-4" />
                      <span>نطق</span>
                    </button>
                  </div>
                </div>

                {/* GAME 1: MATCH PAIRS BOARD */}
                {question.type === "match_pairs" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>اختر كلمة ثم اختر معناها العربي لربط الأزواج الأربعة</span>
                      <span className="font-mono font-bold tabular-nums text-foreground">
                        {matchedPairs.length} / {question.leftItems.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Left Column: Target Words */}
                      <div className="space-y-2.5">
                        {question.leftItems.map((item) => {
                          const isMatched = matchedPairs.some((p) => p.leftId === item.id);
                          const isSelected = selectedLeftId === item.id;
                          const isMismatch = mismatchPair?.leftId === item.id;
                          return (
                            <div
                              key={item.id}
                              onClick={() => handleTapLeftPair(item.id)}
                              role="button"
                              tabIndex={isMatched || hasSubmitted ? -1 : 0}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  handleTapLeftPair(item.id);
                                }
                              }}
                              className={cn(
                                "flex min-h-[58px] cursor-pointer items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition-all select-none",
                                isMatched
                                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 opacity-75 cursor-default"
                                  : isMismatch
                                    ? "border-amber-400 bg-amber-500/15 translate-x-0.5"
                                    : isSelected
                                      ? "border-amber-400 bg-amber-400/15 text-foreground shadow-sm"
                                      : "border-border bg-secondary/45 text-foreground hover:bg-secondary",
                              )}
                            >
                              <div dir={targetDir} className="min-w-0 flex-1 text-left">
                                <p className="truncate text-sm font-bold sm:text-base">
                                  {item.text}
                                </p>
                                {item.pron && item.pron !== item.text && (
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {item.pron}
                                  </p>
                                )}
                              </div>
                              <button
                                type="button"
                                aria-label={`استماع ${item.text}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  speak(item.text, matchLang, 0.9);
                                }}
                                className="grid size-8 shrink-0 place-items-center rounded-lg bg-background/50 text-muted-foreground hover:text-foreground"
                              >
                                {isMatched ? (
                                  <Check className="size-4 text-emerald-400" />
                                ) : (
                                  <Volume2 className="size-3.5" />
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Right Column: Arabic Meanings */}
                      <div className="space-y-2.5">
                        {question.rightItems.map((item) => {
                          const isMatched = matchedPairs.some((p) => p.rightId === item.id);
                          const isSelected = selectedRightId === item.id;
                          const isMismatch = mismatchPair?.rightId === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              disabled={isMatched || hasSubmitted || phase !== "PLAYING"}
                              onClick={() => handleTapRightPair(item.id)}
                              className={cn(
                                "flex min-h-[58px] w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-right text-sm font-bold transition-all sm:text-base",
                                isMatched
                                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 opacity-75"
                                  : isMismatch
                                    ? "border-amber-400 bg-amber-500/15 -translate-x-0.5"
                                    : isSelected
                                      ? "border-amber-400 bg-amber-400/15 text-foreground shadow-sm"
                                      : "border-border bg-secondary/45 text-foreground hover:bg-secondary",
                              )}
                            >
                              <span className="line-clamp-2 flex-1">{item.text}</span>
                              {isMatched && <Check className="size-4 shrink-0 text-emerald-400" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* GAME 2: WORD CHOICE */}
                {question.type === "word_choice" && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-border bg-secondary/35 px-4 py-6 text-center">
                      <p className="mb-1 text-xs text-muted-foreground">
                        {question.direction === "target_to_ar"
                          ? "ما معنى هذه الكلمة؟"
                          : `اختر المقابل بـ${matchLangInfo.name}:`}
                      </p>
                      <p
                        dir={question.direction === "target_to_ar" ? targetDir : "rtl"}
                        className="text-2xl font-extrabold tracking-tight sm:text-3xl"
                      >
                        {question.promptText}
                      </p>
                      {question.promptSub && (
                        <p className="mt-1.5 text-sm text-muted-foreground">
                          {question.promptSub}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {question.options.map((opt, idx) => {
                        const eliminated = eliminatedOptions.includes(idx);
                        const isSelected = selectedOptionIdx === idx;
                        const isRightReveal =
                          phase === "ROUND_REVEAL" && reveal?.correctDisplay === opt;
                        const isWrongSelected =
                          phase === "ROUND_REVEAL" && isSelected && !isRightReveal;
                        return (
                          <button
                            key={`${opt}-${idx}`}
                            type="button"
                            disabled={hasSubmitted || phase !== "PLAYING" || eliminated}
                            onClick={() => handleSelectOption(idx)}
                            dir={question.direction === "ar_to_target" ? targetDir : "rtl"}
                            className={cn(
                              "flex min-h-[54px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-base font-bold transition-all",
                              eliminated
                                ? "border-border/30 bg-secondary/20 text-muted-foreground/30 line-through"
                                : isRightReveal
                                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                                  : isWrongSelected
                                    ? "border-amber-400/60 bg-amber-500/10 text-amber-200"
                                    : isSelected
                                      ? "border-amber-400 bg-amber-400/20 text-foreground"
                                      : "border-border bg-secondary/45 text-foreground hover:bg-secondary",
                            )}
                          >
                            <span className="text-right">{opt}</span>
                            <span className="font-mono text-xs opacity-50">{idx + 1}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* GAME 3: MISSING LETTERS */}
                {question.type === "missing_letters" && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-border bg-secondary/35 px-4 py-5 text-center">
                      <p className="text-xs text-muted-foreground">رمّم الكلمة الناقصة لمعنى:</p>
                      <p className="mt-1 text-2xl font-extrabold">{question.promptMeaningAr}</p>
                      {question.promptPron && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          تلميح النطق: {question.promptPron}
                        </p>
                      )}

                      <div
                        dir={targetDir}
                        className="mt-5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
                      >
                        {(() => {
                          let blankCursor = 0;
                          return question.pattern.map((ch, idx) => {
                            if (ch !== null) {
                              return (
                                <span
                                  key={idx}
                                  className="grid size-12 place-items-center rounded-xl border border-border bg-card font-mono text-xl font-bold"
                                >
                                  {ch}
                                </span>
                              );
                            }
                            const slotIdx = blankCursor++;
                            const pickedBankIdx = letterSlots[slotIdx];
                            const filledChar =
                              pickedBankIdx !== null && pickedBankIdx !== undefined
                                ? question.letterBank[pickedBankIdx]
                                : null;
                            const isNextEmpty =
                              letterSlots.findIndex((s) => s === null) === slotIdx;
                            return (
                              <button
                                key={idx}
                                type="button"
                                disabled={hasSubmitted || phase !== "PLAYING" || filledChar === null}
                                onClick={() => handleClearSlot(slotIdx)}
                                className={cn(
                                  "grid size-12 place-items-center rounded-xl border-2 font-mono text-xl font-extrabold transition-colors",
                                  filledChar
                                    ? "border-amber-400 bg-amber-400/15 text-foreground"
                                    : isNextEmpty
                                      ? "border-amber-400/70 bg-amber-400/5 text-amber-300"
                                      : "border-dashed border-border bg-secondary/30 text-muted-foreground",
                                )}
                              >
                                {filledChar ?? ""}
                              </button>
                            );
                          });
                        })()}
                      </div>
                    </div>

                    <div
                      dir={targetDir}
                      className="flex flex-wrap items-center justify-center gap-2"
                    >
                      {question.letterBank.map((ch, idx) => {
                        const used = letterSlots.includes(idx);
                        return (
                          <button
                            key={`${ch}-${idx}`}
                            type="button"
                            disabled={used || hasSubmitted || phase !== "PLAYING"}
                            onClick={() => handlePickBankLetter(idx)}
                            className={cn(
                              "grid min-h-[48px] min-w-[48px] place-items-center rounded-xl border px-3 font-mono text-lg font-extrabold transition-transform active:scale-95",
                              used
                                ? "border-border/30 bg-secondary/20 text-muted-foreground/25"
                                : "border-border bg-secondary text-foreground hover:bg-accent",
                            )}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>

                    {phase === "PLAYING" && (
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          disabled={hasSubmitted || letterSlots.every((s) => s === null)}
                          onClick={() => {
                            playTapSfx();
                            setLetterSlots(new Array(question.blankIndices.length).fill(null));
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-xs font-semibold hover:bg-secondary disabled:opacity-40"
                        >
                          <Eraser className="size-4" />
                          <span>مسح</span>
                        </button>
                        <button
                          type="button"
                          disabled={hasSubmitted || letterSlots.some((s) => s === null)}
                          onClick={handleSubmitMissingLetters}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-6 py-2 text-sm font-extrabold text-zinc-950 hover:bg-amber-300 disabled:opacity-40"
                        >
                          <Check className="size-4" />
                          <span>{hasSubmitted ? "تم الإرسال" : "تأكيد الكلمة"}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* GAME 4: WORD ORDER */}
                {question.type === "word_order" && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-border bg-secondary/35 px-4 py-5 text-center">
                      <p className="text-xs text-muted-foreground">ابنِ الجملة الموافقة لهذا المعنى:</p>
                      <p className="mt-1 text-lg font-bold sm:text-xl">{question.promptMeaningAr}</p>
                    </div>

                    <div
                      dir={targetDir}
                      className="flex min-h-[72px] flex-wrap items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-secondary/25 p-3"
                    >
                      {orderedTokenIndices.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          اضغط على البطاقات بالترتيب الصحيح...
                        </span>
                      ) : (
                        orderedTokenIndices.map((idx) => (
                          <button
                            key={`placed-${idx}`}
                            type="button"
                            disabled={hasSubmitted || phase !== "PLAYING"}
                            onClick={() => handleToggleScrambledToken(idx)}
                            className="min-h-[42px] rounded-xl border border-amber-400/70 bg-amber-400/15 px-3.5 py-1.5 text-sm font-bold text-foreground transition-transform active:scale-95"
                          >
                            {question.scrambledTokens[idx]}
                          </button>
                        ))
                      )}
                    </div>

                    <div
                      dir={targetDir}
                      className="flex flex-wrap items-center justify-center gap-2"
                    >
                      {question.scrambledTokens.map((tok, idx) => {
                        const used = orderedTokenIndices.includes(idx);
                        return (
                          <button
                            key={`${tok}-${idx}`}
                            type="button"
                            disabled={used || hasSubmitted || phase !== "PLAYING"}
                            onClick={() => handleToggleScrambledToken(idx)}
                            className={cn(
                              "min-h-[44px] rounded-xl border px-3.5 py-2 text-sm font-bold transition-transform active:scale-95",
                              used
                                ? "border-border/30 bg-secondary/20 text-transparent select-none"
                                : "border-border bg-secondary text-foreground hover:bg-accent",
                            )}
                          >
                            {tok}
                          </button>
                        );
                      })}
                    </div>

                    {phase === "PLAYING" && (
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          disabled={hasSubmitted || orderedTokenIndices.length === 0}
                          onClick={() => {
                            playTapSfx();
                            setOrderedTokenIndices([]);
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-xs font-semibold hover:bg-secondary disabled:opacity-40"
                        >
                          <Eraser className="size-4" />
                          <span>إعادة</span>
                        </button>
                        <button
                          type="button"
                          disabled={hasSubmitted || orderedTokenIndices.length < question.tokenCount}
                          onClick={handleSubmitWordOrder}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-6 py-2 text-sm font-extrabold text-zinc-950 hover:bg-amber-300 disabled:opacity-40"
                        >
                          <Check className="size-4" />
                          <span>{hasSubmitted ? "تم الإرسال" : "تأكيد الجملة"}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* GAME 5: CONTEXT BLANK */}
                {question.type === "context_blank" && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-border bg-secondary/35 px-4 py-5 text-center">
                      <p className="text-xs text-muted-foreground">اختر الكلمة المناسبة لإكمال الجملة:</p>
                      <p
                        dir={targetDir}
                        className="mt-2 text-xl font-bold leading-relaxed sm:text-2xl"
                      >
                        {question.sentenceWithBlank}
                      </p>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {question.promptMeaningAr}
                      </p>
                    </div>

                    <div dir={targetDir} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {question.options.map((opt, idx) => {
                        const eliminated = eliminatedOptions.includes(idx);
                        const isSelected = selectedOptionIdx === idx;
                        const isRightReveal =
                          phase === "ROUND_REVEAL" && reveal?.correctDisplay === opt;
                        const isWrongSelected =
                          phase === "ROUND_REVEAL" && isSelected && !isRightReveal;
                        return (
                          <button
                            key={`${opt}-${idx}`}
                            type="button"
                            disabled={hasSubmitted || phase !== "PLAYING" || eliminated}
                            onClick={() => handleSelectOption(idx)}
                            className={cn(
                              "flex min-h-[52px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-base font-bold transition-all",
                              eliminated
                                ? "border-border/30 bg-secondary/20 text-muted-foreground/30 line-through"
                                : isRightReveal
                                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                                  : isWrongSelected
                                    ? "border-amber-400/60 bg-amber-500/10 text-amber-200"
                                    : isSelected
                                      ? "border-amber-400 bg-amber-400/20 text-foreground"
                                      : "border-border bg-secondary/45 text-foreground hover:bg-secondary",
                            )}
                          >
                            <span>{opt}</span>
                            <span className="font-mono text-xs opacity-50">{idx + 1}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* GENTLE ROUND REVEAL BANNER */}
                {phase === "ROUND_REVEAL" && reveal && (
                  <div className="mt-5 rounded-2xl border border-border bg-secondary/60 p-4">
                    {(() => {
                      const myRes = reveal.results.find((r) => r.playerId === playerId);
                      const oppRes = opponent
                        ? reveal.results.find((r) => r.playerId === opponent.playerId)
                        : undefined;
                      return (
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              {myRes?.isCorrect ? (
                                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-400">
                                  <Check className="size-4" />
                                  أحسنت! +{myRes.pointsEarned} نقطة
                                  {myRes.usedDouble ? " (مضاعفة ×2)" : ""}
                                </span>
                              ) : myRes?.isPartial ? (
                                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-300">
                                  <Sparkles className="size-4" />
                                  قريب جداً! +{myRes.pointsEarned} نقطة تشجيعية
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                                  احفظها للجولة القادمة
                                </span>
                              )}
                            </div>
                            {oppRes && (
                              <span className="text-xs text-muted-foreground">
                                {opponent?.name}:{" "}
                                {oppRes.isCorrect
                                  ? `+${oppRes.pointsEarned}`
                                  : oppRes.isPartial
                                    ? `+${oppRes.pointsEarned}`
                                    : "0"}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-sm">
                            <div>
                              <strong dir={targetDir} className="font-bold text-foreground">
                                {reveal.targetText}
                              </strong>
                              <span className="mx-1.5 text-muted-foreground">—</span>
                              <span className="text-muted-foreground">{reveal.meaningAr}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </section>
            )}

            {/* Quick Reactions */}
            {(phase === "PLAYING" || phase === "ROUND_REVEAL") && (
              <div className="flex items-center justify-center gap-2">
                {REACTION_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      playTapSfx();
                      sendWs({ type: "send_reaction", emoji });
                    }}
                    className="grid size-10 place-items-center rounded-xl border border-border bg-card text-lg transition-transform active:scale-90 hover:bg-secondary"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* GAME OVER */}
        {phase === "GAME_OVER" && gameOverData && (
          <div className="space-y-5">
            <section className="surface rounded-3xl p-6 text-center">
              <div className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-secondary">
                <Trophy
                  className={cn(
                    "size-7",
                    gameOverData.winnerId === playerId
                      ? "text-amber-400"
                      : gameOverData.winnerId === "draw"
                        ? "text-foreground"
                        : "text-muted-foreground",
                  )}
                />
              </div>
              <h1 className="text-2xl font-extrabold">
                {gameOverData.winnerId === playerId
                  ? "فوز مستحق! أداء رائع"
                  : gameOverData.winnerId === "draw"
                    ? "تعادل متكافئ!"
                    : "جولة ممتعة — المرة القادمة لك"}
              </h1>
              {gameOverData.forfeitBy && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-amber-400">
                  <ShieldAlert className="size-3.5" />
                  <span>
                    {gameOverData.forfeitBy === playerId
                      ? "انتهت المباراة لانسحابك"
                      : "غادر الخصم الساحة"}
                  </span>
                </p>
              )}

              <div className="mt-6 grid grid-cols-2 gap-3 text-right">
                <div className="rounded-2xl border border-border bg-secondary/40 p-4">
                  <div className="flex items-center gap-2.5">
                    <DuelAvatar
                      src={me?.avatarUrl || profile?.avatarSrc}
                      fallbackSrc={AVATAR_CHALLENGER_SRC}
                      alt={me?.name || "أنت"}
                      sizeClass="size-10"
                    />
                    <span className="text-xs font-semibold text-muted-foreground">
                      {me?.name || "أنت"}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-3xl font-black tabular-nums text-amber-300">
                    {me?.score ?? 0}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    صحيح: {me?.correctCount ?? 0} · سلسلة: {me?.bestStreak ?? 0}
                  </p>
                </div>

                <div className="rounded-2xl border border-border bg-secondary/40 p-4">
                  <div className="flex items-center gap-2.5">
                    <DuelAvatar
                      src={opponent?.avatarUrl}
                      fallbackSrc={matchMode === "bot" ? AVATAR_BOT_SRC : AVATAR_RIVAL_SRC}
                      alt={opponent?.name || "الخصم"}
                      sizeClass="size-10"
                    />
                    <span className="text-xs font-semibold text-muted-foreground">
                      {opponent?.name || "الخصم"}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-3xl font-black tabular-nums">
                    {opponent?.score ?? 0}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    صحيح: {opponent?.correctCount ?? 0} · سلسلة: {opponent?.bestStreak ?? 0}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  disabled={rematchVotes.includes(playerId)}
                  onClick={() => {
                    playTapSfx();
                    sendWs({ type: "request_rematch" });
                  }}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 py-2.5 text-sm font-extrabold text-zinc-950 hover:bg-amber-300 disabled:opacity-60"
                >
                  <RotateCcw className="size-4" />
                  <span>
                    {rematchVotes.includes(playerId)
                      ? "بانتظار الخصم..."
                      : rematchVotes.length > 0
                        ? "قبول إعادة المبارزة!"
                        : "مبارزة جديدة"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleLeaveToMenu}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-border bg-secondary/50 px-5 py-2.5 text-sm font-semibold hover:bg-secondary"
                >
                  <span>تغيير المنافس</span>
                </button>
              </div>
            </section>

            {/* Post-match Word Review */}
            <section className="surface rounded-3xl p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">حصاد الجولة</h2>
                  <p className="text-xs text-muted-foreground">
                    استمع لنطق العبارات أو احفظ الكلمات للمراجعة السريعة
                  </p>
                </div>
                <button
                  type="button"
                  disabled={mistakesSaved}
                  onClick={handleSaveMistakesToReview}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-secondary/60 px-3.5 py-2 text-xs font-semibold hover:bg-secondary disabled:opacity-60"
                >
                  <Sparkles className="size-3.5 text-amber-400" />
                  <span>{mistakesSaved ? "تم الحفظ ✓" : "حفظ للمراجعة"}</span>
                </button>
              </div>

              <div className="divide-y divide-border">
                {gameOverData.history.map((item) => (
                  <div
                    key={item.roundIndex}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p dir={targetDir} className="font-bold text-foreground">
                        {item.targetText}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.meaningAr}
                        {item.pron ? ` · ${item.pron}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={cn(
                          "font-mono text-xs font-bold tabular-nums",
                          item.myPoints > 0 ? "text-emerald-400" : "text-muted-foreground",
                        )}
                      >
                        {item.myPoints > 0 ? `+${item.myPoints}` : "—"}
                      </span>
                      <button
                        type="button"
                        onClick={() => speak(item.speechText, matchLang, 0.9)}
                        aria-label={`استماع لـ ${item.targetText}`}
                        className="grid size-9 place-items-center rounded-xl border border-border bg-secondary/50 hover:bg-secondary"
                      >
                        <Volume2 className="size-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
