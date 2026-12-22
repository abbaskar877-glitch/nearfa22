import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  MessageSquare,
  Play,
  Square,
  User,
  Hand,
  Volume2,
  RotateCcw,
  BookOpen,
  Camera,
} from "lucide-react";
import { SignAvatar3D } from "./SignAvatar3D";
import { SignHandFigure } from "./SignHandFigure";
import { SignConversationBridge } from "./SignConversationBridge";
import {
  FULL_BODY_LANGUAGES,
  FULL_BODY_LANGUAGE_MAP,
  FULL_BODY_SIGN_CATEGORIES,
  FULL_BODY_SIGN_MAP,
  type FullBodySignCategoryId,
  type FullBodySignItem,
} from "../lib/signLanguages/fullBodyCorpus";
import { speak } from "../lib/prefs";

export type StudioSubMode = "signs" | "bridge" | "dialogues" | "quiz";
type ViewerMode = "avatar" | "hand";

interface FullBodySignStudioProps {
  masteredIds: Set<string>;
  onToggleMastered: (signId: string) => void;
  initialLangId?: string;
  requestedSubMode?: StudioSubMode;
  onSubModeChange?: (mode: StudioSubMode) => void;
}

export const FullBodySignStudio: React.FC<FullBodySignStudioProps> = ({
  masteredIds,
  onToggleMastered,
  initialLangId = "arsl",
  requestedSubMode,
  onSubModeChange,
}) => {
  const [langId, setLangId] = useState<string>(
    FULL_BODY_LANGUAGE_MAP[initialLangId] ? initialLangId : "arsl",
  );
  const [subMode, setSubMode] = useState<StudioSubMode>(requestedSubMode ?? "signs");
  const [viewerMode, setViewerMode] = useState<ViewerMode>("avatar");

  useEffect(() => {
    if (requestedSubMode) {
      setSubMode(requestedSubMode);
      setDlgPlaying(false);
    }
  }, [requestedSubMode]);
  const [categoryFilter, setCategoryFilter] = useState<FullBodySignCategoryId | "all">("all");
  const [selectedSignId, setSelectedSignId] = useState<string>("");
  const [lockedStep, setLockedStep] = useState<number | null>(null);
  const [replayNonce, setReplayNonce] = useState(0);

  // Dialogue playback state
  const [selectedDialogueId, setSelectedDialogueId] = useState<string>("");
  const [dlgPlaying, setDlgPlaying] = useState(false);
  const [dlgSlow, setDlgSlow] = useState(false);
  const [dlgStepIndex, setDlgStepIndex] = useState(0);

  // Visual Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnswered, setQuizAnswered] = useState<string | null>(null);
  const [quizSeed, setQuizSeed] = useState(1);

  const activeLang = FULL_BODY_LANGUAGE_MAP[langId] ?? FULL_BODY_LANGUAGES[0];

  const filteredSigns = useMemo(() => {
    if (categoryFilter === "all") return activeLang.signs;
    return activeLang.signs.filter((s) => s.category === categoryFilter);
  }, [activeLang, categoryFilter]);

  const activeSign: FullBodySignItem = useMemo(() => {
    const found = filteredSigns.find((s) => s.id === selectedSignId);
    return found ?? filteredSigns[0] ?? activeLang.signs[0];
  }, [filteredSigns, selectedSignId, activeLang]);

  const activeSignIdx = useMemo(
    () => Math.max(0, filteredSigns.findIndex((s) => s.id === activeSign.id)),
    [filteredSigns, activeSign],
  );

  // Reset selections cleanly whenever switching language
  useEffect(() => {
    setCategoryFilter("all");
    setSelectedSignId(activeLang.signs[0]?.id ?? "");
    setSelectedDialogueId(activeLang.dialogues[0]?.id ?? "");
    setDlgPlaying(false);
    setDlgStepIndex(0);
    setLockedStep(null);
    setQuizIndex(0);
    setQuizScore(0);
    setQuizAnswered(null);
    setQuizSeed((n) => n + 1);
  }, [activeLang.id]);

  // Flatten active dialogue into ordered sign timeline
  const activeDialogue = useMemo(
    () =>
      activeLang.dialogues.find((d) => d.id === selectedDialogueId) ?? activeLang.dialogues[0],
    [activeLang, selectedDialogueId],
  );

  const dialogueTimeline = useMemo(() => {
    const items: {
      turnIdx: number;
      speakerLabelAr: string;
      turnAr: string;
      sign: FullBodySignItem;
    }[] = [];
    if (!activeDialogue) return items;
    activeDialogue.turns.forEach((turn, turnIdx) => {
      turn.signIds.forEach((sid) => {
        const sign = FULL_BODY_SIGN_MAP[sid];
        if (sign) {
          items.push({
            turnIdx,
            speakerLabelAr: turn.speakerLabelAr,
            turnAr: turn.ar,
            sign,
          });
        }
      });
    });
    return items;
  }, [activeDialogue]);

  // Auto-advance dialogue sign-by-sign when playing
  useEffect(() => {
    if (subMode !== "dialogues" || !dlgPlaying || dialogueTimeline.length === 0) return;
    const stepMs = dlgSlow ? 3600 : 2350;
    const timer = window.setTimeout(() => {
      if (dlgStepIndex + 1 < dialogueTimeline.length) {
        setDlgStepIndex((i) => i + 1);
        setReplayNonce((n) => n + 1);
      } else {
        setDlgPlaying(false);
      }
    }, stepMs);
    return () => window.clearTimeout(timer);
  }, [subMode, dlgPlaying, dlgStepIndex, dlgSlow, dialogueTimeline.length]);

  const activeDialogueFrame = dialogueTimeline[dlgStepIndex] ?? dialogueTimeline[0];

  // Build Visual Quiz deck strictly from activeLang.signs (NEVER mixing languages)
  const quizQuestions = useMemo(() => {
    const pool = [...activeLang.signs];
    // Deterministic lightweight shuffle from seed
    const ordered = pool
      .map((item, idx) => ({
        item,
        key: ((idx * 37 + quizSeed * 17) % 97) + (item.id.charCodeAt(item.id.length - 1) % 13),
      }))
      .sort((a, b) => a.key - b.key)
      .map((x) => x.item)
      .slice(0, Math.min(8, pool.length));

    return ordered.map((correct, qIdx) => {
      const distractors = pool
        .filter((s) => s.id !== correct.id)
        .sort((a, b) => {
          const ka = (a.id.charCodeAt(a.id.length - 1) + qIdx * 11 + quizSeed * 7) % 53;
          const kb = (b.id.charCodeAt(b.id.length - 1) + qIdx * 11 + quizSeed * 7) % 53;
          return ka - kb;
        })
        .slice(0, 3);
      const options = [correct, ...distractors].sort((a, b) =>
        a.labelAr.localeCompare(b.labelAr, "ar"),
      );
      return { correct, options };
    });
  }, [activeLang, quizSeed]);

  const currentQuiz = quizQuestions[quizIndex];
  const quizFinished = quizIndex >= quizQuestions.length;

  const langMasteredCount = useMemo(
    () => activeLang.signs.filter((s) => masteredIds.has(s.id)).length,
    [activeLang, masteredIds],
  );

  const handleSelectSign = (sign: FullBodySignItem) => {
    setSelectedSignId(sign.id);
    setLockedStep(null);
    setReplayNonce((n) => n + 1);
  };

  const handleStepSign = (dir: -1 | 1) => {
    if (filteredSigns.length === 0) return;
    const nextIdx = (activeSignIdx + dir + filteredSigns.length) % filteredSigns.length;
    handleSelectSign(filteredSigns[nextIdx]);
  };

  return (
    <div className="space-y-4">
      {/* 1. 9-Language Independent Selector */}
      <div className="rounded-2xl border border-border bg-card p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-foreground">
              اختر لغة الإشارة (9 لغات مستقلة بلا خلط)
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {activeLang.nameAr} · {activeLang.countryTagAr} · {activeLang.handTypeAr}
            </p>
          </div>
          <div className="text-xs font-semibold text-primary">
            متقَن في هذه اللغة: {langMasteredCount} / {activeLang.signs.length}
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {FULL_BODY_LANGUAGES.map((lang) => {
            const active = lang.id === activeLang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => setLangId(lang.id)}
                className={`shrink-0 rounded-xl border px-3 py-2 text-right transition ${
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-muted/40 text-foreground hover:bg-muted"
                }`}
              >
                <div className="text-xs font-bold whitespace-nowrap">{lang.shortCode}</div>
                <div
                  className={`text-[11px] whitespace-nowrap ${
                    active ? "text-primary-foreground/85" : "text-muted-foreground"
                  }`}
                >
                  {lang.nameAr.replace("لغة الإشارة ", "").replace("الإشارة ", "")}
                </div>
              </button>
            );
          })}
        </div>

        {/* Authentic Language Grammar & Anti-Mixing Contrast Note */}
        <div className="grid gap-2.5 rounded-xl bg-muted/45 p-3 text-xs sm:grid-cols-2">
          <div>
            <div className="font-semibold text-foreground mb-0.5">قواعد {activeLang.shortCode}:</div>
            <p className="text-muted-foreground leading-relaxed">{activeLang.grammarRuleAr}</p>
          </div>
          <div>
            <div className="font-semibold text-foreground mb-0.5">الفرق عن اللغات الأخرى:</div>
            <p className="text-muted-foreground leading-relaxed">{activeLang.contrastNoteAr}</p>
          </div>
        </div>
      </div>

      {/* 2. Studio Sub-mode Navigation (Signs / Two-Way Bridge / Dialogues / Visual Quiz) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-2xl border border-border bg-card p-1.5">
        {(
          [
            { id: "signs", label: "الحركات والمفردات", icon: BookOpen },
            { id: "bridge", label: "مترجم التخاطب (صوت وكاميرا)", icon: Camera },
            { id: "dialogues", label: "محادثات كاملة", icon: MessageSquare },
            { id: "quiz", label: "اختبار بصري", icon: HelpCircle },
          ] as { id: StudioSubMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubMode(tab.id);
                setDlgPlaying(false);
                onSubModeChange?.(tab.id);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          SUB-MODE 0: REAL-TIME TWO-WAY CONVERSATION BRIDGE (SPEECH & CAMERA)
          ===================================================================== */}
      {subMode === "bridge" && <SignConversationBridge activeLang={activeLang} />}

      {/* =====================================================================
          SUB-MODE 1: SIGNS & FULL-BODY CHOREOGRAPHY
          ===================================================================== */}
      {subMode === "signs" && activeSign && (
        <div className="space-y-4">
          {/* Category Filter Bar */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                categoryFilter === "all"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              الكل ({activeLang.signs.length})
            </button>
            {FULL_BODY_SIGN_CATEGORIES.map((cat) => {
              const count = activeLang.signs.filter((s) => s.category === cat.id).length;
              if (count === 0) return null;
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {cat.labelAr} ({count})
                </button>
              );
            })}
          </div>

          {/* Main Interactive Full-Body Stage + Step Breakdown */}
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Left/Top: 3D Full-Body Human Signer (or Hand Zoom Toggle) */}
            <div className="lg:col-span-7 space-y-2.5">
              {/* View Mode Switcher: Full Human Signer vs Hand Close-up */}
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-border bg-card p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setViewerMode("avatar")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition whitespace-nowrap ${
                      viewerMode === "avatar"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>الشخص الكامل 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewerMode("hand")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition whitespace-nowrap ${
                      viewerMode === "hand"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Hand className="h-3.5 w-3.5" />
                    <span>تركيز اليد</span>
                  </button>
                </div>

                {/* Prev / Next sign controls */}
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <button
                    type="button"
                    onClick={() => handleStepSign(-1)}
                    className="rounded-xl border border-border bg-card p-1.5 text-foreground hover:bg-muted"
                    title="الإشارة السابقة"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <span className="tabular-nums font-medium">
                    {activeSignIdx + 1} / {filteredSigns.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleStepSign(1)}
                    className="rounded-xl border border-border bg-card p-1.5 text-foreground hover:bg-muted"
                    title="الإشارة التالية"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {viewerMode === "avatar" ? (
                <SignAvatar3D
                  pose={activeSign.handPose}
                  choreography={activeSign.choreography}
                  stepPhase={lockedStep}
                  onSelectStep={setLockedStep}
                  replayNonce={replayNonce}
                />
              ) : (
                <div className="overflow-hidden rounded-2xl border border-border bg-card p-3 flex flex-col items-center">
                  <SignHandFigure
                    pose={activeSign.handPose}
                    signId={activeSign.id}
                    size="lg"
                    interactive
                    animate
                    showBodyZone
                    replayNonce={replayNonce}
                  />
                </div>
              )}
            </div>

            {/* Right/Bottom: Sign Info + Clickable 3-Phase Frame Inspector */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4">
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-lg font-extrabold text-foreground leading-snug">
                      {activeSign.labelAr}
                    </div>
                    <div className="text-xs font-semibold text-primary mt-0.5" dir="ltr">
                      {activeLang.shortCode} · {activeSign.gloss}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speak(activeSign.spokenText, activeLang.spokenLangCode)}
                    className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-border bg-muted/50 px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                    title="استمع للمعنى المنطوق"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>نطق</span>
                  </button>
                </div>

                {/* Clickable 3-Phase Frame Breakdown (locks 3D human signer to exact keyframe!) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-foreground">
                      خطوات الأداء (اضغط لتجميد الشخص عند أي مرحلة):
                    </span>
                    {lockedStep !== null && (
                      <button
                        type="button"
                        onClick={() => setLockedStep(null)}
                        className="text-[11px] font-semibold text-primary hover:underline"
                      >
                        تشغيل مستمر
                      </button>
                    )}
                  </div>

                  {([0, 0.5, 1] as const).map((phaseVal, idx) => {
                    const titles = ["1. البداية", "2. ذروة الحركة", "3. النهاية"];
                    const isLockedHere = lockedStep === phaseVal;
                    return (
                      <button
                        key={phaseVal}
                        type="button"
                        onClick={() => {
                          setViewerMode("avatar");
                          setLockedStep(isLockedHere ? null : phaseVal);
                        }}
                        className={`w-full rounded-xl border p-2.5 text-right transition ${
                          isLockedHere
                            ? "border-primary bg-primary/10"
                            : "border-border bg-muted/35 hover:bg-muted/70"
                        }`}
                      >
                        <div className="text-[11px] font-bold text-primary">{titles[idx]}</div>
                        <div className="text-xs text-foreground mt-0.5 leading-relaxed">
                          {activeSign.phaseLabelsAr[idx]}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Facial & Grammar Notes */}
                <div className="space-y-2 rounded-xl bg-muted/45 p-3 text-xs">
                  <div>
                    <span className="font-bold text-foreground">تعبير الوجه والرأس: </span>
                    <span className="text-muted-foreground">{activeSign.faceNoteAr}</span>
                  </div>
                  <div className="border-t border-border/60 pt-2">
                    <span className="font-bold text-foreground">قاعدة الاستخدام: </span>
                    <span className="text-muted-foreground">{activeSign.grammarTipAr}</span>
                  </div>
                </div>
              </div>

              {/* Mastered Toggle */}
              <button
                type="button"
                onClick={() => onToggleMastered(activeSign.id)}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  masteredIds.has(activeSign.id)
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "border border-border bg-muted/60 text-foreground hover:bg-muted"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {masteredIds.has(activeSign.id)
                    ? "تم إتقان هذه الإشارة ✓"
                    : "علّم هذه الإشارة كمتقَنة"}
                </span>
              </button>
            </div>
          </div>

          {/* All Signs Quick Grid for Active Language */}
          <div className="rounded-2xl border border-border bg-card p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-foreground">
              جميع إشارات {activeLang.nameAr} ({filteredSigns.length})
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {filteredSigns.map((sign) => {
                const isSelected = sign.id === activeSign.id;
                const isDone = masteredIds.has(sign.id);
                return (
                  <button
                    key={sign.id}
                    type="button"
                    onClick={() => handleSelectSign(sign)}
                    className={`relative rounded-xl border p-2.5 text-right transition ${
                      isSelected
                        ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                        : "border-border bg-muted/30 hover:bg-muted/65"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <div className="text-xs font-bold text-foreground line-clamp-1">
                        {sign.labelAr}
                      </div>
                      {isDone && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      )}
                    </div>
                    <div
                      className="text-[11px] text-muted-foreground mt-0.5 truncate"
                      dir="ltr"
                    >
                      {sign.gloss}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-MODE 2: LIVE MULTI-TURN SIGNED CONVERSATIONS
          ===================================================================== */}
      {subMode === "dialogues" && activeDialogue && activeDialogueFrame && (
        <div className="space-y-4">
          {/* Dialogue Picker */}
          <div className="grid gap-2 sm:grid-cols-3">
            {activeLang.dialogues.map((dlg) => {
              const active = dlg.id === activeDialogue.id;
              return (
                <button
                  key={dlg.id}
                  type="button"
                  onClick={() => {
                    setSelectedDialogueId(dlg.id);
                    setDlgPlaying(false);
                    setDlgStepIndex(0);
                    setReplayNonce((n) => n + 1);
                  }}
                  className={`rounded-2xl border p-3 text-right transition ${
                    active
                      ? "border-primary bg-primary/10"
                      : "border-border bg-card hover:bg-muted/50"
                  }`}
                >
                  <div className="text-xs font-bold text-foreground">{dlg.titleAr}</div>
                  <div className="text-[11px] text-muted-foreground mt-1 line-clamp-2">
                    {dlg.situationAr}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live 3D Signer Performing the Conversation + Interactive Transcript */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-2.5">
              <SignAvatar3D
                pose={activeDialogueFrame.sign.handPose}
                choreography={activeDialogueFrame.sign.choreography}
                slowMode={dlgSlow}
                onToggleSlow={() => setDlgSlow((s) => !s)}
                replayNonce={replayNonce}
                liveCaption={{
                  ar: `${activeDialogueFrame.speakerLabelAr}: ${activeDialogueFrame.sign.labelAr}`,
                  gloss: activeDialogueFrame.sign.gloss,
                }}
              />

              {/* Conversation Sequence Transport */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!dlgPlaying && dlgStepIndex >= dialogueTimeline.length - 1) {
                        setDlgStepIndex(0);
                      }
                      setDlgPlaying((p) => !p);
                      setReplayNonce((n) => n + 1);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90"
                  >
                    {dlgPlaying ? (
                      <>
                        <Square className="h-3.5 w-3.5" />
                        <span>إيقاف المحادثة</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>تشغيل المحادثة كاملة</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDlgStepIndex(0);
                      setDlgPlaying(true);
                      setReplayNonce((n) => n + 1);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>من البداية</span>
                  </button>
                </div>

                <div className="text-xs font-medium text-muted-foreground tabular-nums">
                  الإشارة {dlgStepIndex + 1} من {dialogueTimeline.length}
                </div>
              </div>
            </div>

            {/* Dialogue Script & Clickable Word Chips */}
            <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">{activeDialogue.titleAr}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  اضغط على أي إشارة داخل المحادثة ليشرحها الشخص ثلاثي الأبعاد فوراً.
                </p>
              </div>

              <div className="space-y-2.5">
                {activeDialogue.turns.map((turn, tIdx) => {
                  const isTurnActive = activeDialogueFrame.turnIdx === tIdx;
                  return (
                    <div
                      key={tIdx}
                      className={`rounded-xl border p-3 space-y-2 transition ${
                        isTurnActive
                          ? "border-primary bg-primary/8"
                          : "border-border bg-muted/30"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-primary">{turn.speakerLabelAr}</span>
                        <span className="text-[11px] text-muted-foreground" dir="ltr">
                          {turn.glossLine}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-foreground">{turn.ar}</div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {turn.signIds.map((sid, offsetInTurn) => {
                          const timelineIdx = dialogueTimeline.findIndex(
                            (item, globalIdx) =>
                              item.turnIdx === tIdx &&
                              item.sign.id === sid &&
                              dialogueTimeline
                                .slice(0, globalIdx)
                                .filter((x) => x.turnIdx === tIdx).length === offsetInTurn,
                          );
                          const sign = FULL_BODY_SIGN_MAP[sid];
                          if (!sign) return null;
                          const isCurrent = timelineIdx === dlgStepIndex;
                          return (
                            <button
                              key={`${tIdx}-${offsetInTurn}-${sid}`}
                              type="button"
                              onClick={() => {
                                setDlgPlaying(false);
                                if (timelineIdx >= 0) setDlgStepIndex(timelineIdx);
                                setReplayNonce((n) => n + 1);
                              }}
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                                isCurrent
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border bg-card text-foreground hover:bg-muted"
                              }`}
                            >
                              {sign.labelAr}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-MODE 3: VISUAL COMPREHENSION QUIZ (STRICTLY SINGLE LANGUAGE)
          ===================================================================== */}
      {subMode === "quiz" && (
        <div className="rounded-2xl border border-border bg-card p-4 space-y-4">
          {quizFinished ? (
            <div className="py-8 text-center space-y-3">
              <div className="text-2xl font-extrabold text-foreground">
                أحسنت! نتيجتك {quizScore} / {quizQuestions.length}
              </div>
              <p className="text-xs text-muted-foreground">
                أنهيت اختبار الفهم البصري الخاص بـ {activeLang.nameAr} ({activeLang.shortCode}).
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuizIndex(0);
                  setQuizScore(0);
                  setQuizAnswered(null);
                  setQuizSeed((s) => s + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90"
              >
                <RotateCcw className="h-4 w-4" />
                <span>اختبار جديد</span>
              </button>
            </div>
          ) : (
            currentQuiz && (
              <div className="grid gap-4 lg:grid-cols-12">
                <div className="lg:col-span-7 space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-bold text-foreground">
                      شاهد حركة الشخص الكامل في {activeLang.shortCode} — ماذا يعني؟
                    </span>
                    <span className="tabular-nums">
                      السؤال {quizIndex + 1} / {quizQuestions.length} · النقاط: {quizScore}
                    </span>
                  </div>

                  <SignAvatar3D
                    pose={currentQuiz.correct.handPose}
                    choreography={currentQuiz.correct.choreography}
                    replayNonce={quizIndex + quizSeed * 100}
                    compact
                  />
                </div>

                <div className="lg:col-span-5 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-foreground mb-1">اختر المعنى الصحيح:</div>
                    {currentQuiz.options.map((opt) => {
                      const isPicked = quizAnswered === opt.id;
                      const isCorrect = opt.id === currentQuiz.correct.id;
                      let btnStyle =
                        "border-border bg-muted/35 text-foreground hover:bg-muted/75";
                      if (quizAnswered) {
                        if (isCorrect) {
                          btnStyle =
                            "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
                        } else if (isPicked && !isCorrect) {
                          btnStyle =
                            "border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300";
                        } else {
                          btnStyle = "border-border bg-muted/20 text-muted-foreground opacity-65";
                        }
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(quizAnswered)}
                          onClick={() => {
                            setQuizAnswered(opt.id);
                            if (isCorrect) setQuizScore((s) => s + 1);
                          }}
                          className={`w-full rounded-xl border p-3 text-right transition ${btnStyle}`}
                        >
                          <div className="text-sm font-bold">{opt.labelAr}</div>
                          <div className="text-[11px] opacity-80 mt-0.5" dir="ltr">
                            {opt.gloss}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {quizAnswered && (
                    <div className="space-y-2.5 rounded-xl bg-muted/50 p-3 text-xs">
                      <div className="font-bold text-foreground">
                        {quizAnswered === currentQuiz.correct.id
                          ? "إجابة صحيحة!"
                          : `الإجابة الصحيحة: ${currentQuiz.correct.labelAr}`}
                      </div>
                      <p className="text-muted-foreground leading-relaxed">
                        {currentQuiz.correct.phaseLabelsAr[1]} · {currentQuiz.correct.faceNoteAr}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setQuizAnswered(null);
                          setQuizIndex((i) => i + 1);
                        }}
                        className="w-full rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90"
                      >
                        {quizIndex + 1 < quizQuestions.length ? "السؤال التالي" : "عرض النتيجة"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
