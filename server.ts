import "dotenv/config";
import express from "express";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { readJsonCompressed } from "./server/compressedFs.ts";
import { readFromNamedPack, readPackedBuffer } from "./server/dataPack.ts";
import {
  chatWithCoach,
  evaluateStoryLineReading,
  mapGeminiError,
  synthesizeCoachSpeech,
} from "./server/aiCoach.ts";
import { chatWithNi, generateNiStudyPlan, streamChatWithNi } from "./server/niAssistant.ts";
import { attachLiveCallWebSocket } from "./server/liveCallBridge.ts";
import { runVoiceDialogueTurn } from "./server/voiceDialogue.ts";
import { recognizeHandwritingImage } from "./server/writingPractice.ts";
import { analyzeImageVocabulary } from "./server/visionVocab.ts";
import { interpretCameraSign } from "./server/signInterpreter.ts";
import {
  parseSearchQuery,
  precomputeSearchFields,
  scoreSearchCandidate,
  type PrecomputedSearchFields,
} from "./server/smartSearch.ts";
import {
  getAnalyticsStats,
  mergeExternalAnalyticsStats,
  recordServerUsage,
  recordServerVisit,
} from "./server/analyticsStore.ts";
import {
  getAdminLiveUsersSnapshot,
  getLivePresenceByUid,
  listAllLivePresenceRecords,
  resolveCoordinatesToLocation,
  upsertLivePresence,
} from "./server/livePresenceStore.ts";
import {
  getPublicLeaderboardRange,
  getPublicLeaderboardToday,
  getTodayDateKeyServer,
  getUserRecentStudyHistory,
  getUserServerStudyStreakDays,
  getUserStudyRecord,
  listRecentLeaderboardUsers,
  recordLeaderboardHeartbeat,
} from "./server/leaderboardStore.ts";
import {
  getCachedFirestoreLeaderboardDay,
  getCachedPublicAppConfigBundle,
  getCachedPublicAppEvents,
  getCachedPublicChannelAds,
  getCachedPublicCommunityStories,
  invalidateChannelAdsServerCache,
  invalidateCommunityStoriesServerCache,
  invalidateLeaderboardFsCache,
  invalidatePublicAppConfigCache,
  invalidatePublicEventsServerCache,
} from "./server/firestorePublicCache.ts";
import {
  listAllVaultRecords,
  loadProgressFromVault,
  saveProgressToVault,
} from "./server/progressVault.ts";
import { renderStoryCoverSvg } from "./server/storyArt.ts";
import { ORIGINAL_STORIES_EXPANSION } from "./server/originalStoriesExpansion.ts";
import {
  buildCleanCartoonSentencePool,
  getCartoonEpisodeById,
  getCartoonsList,
} from "./server/cartoonsData.ts";
import {
  getRealCartoonAdjacentIds,
  getRealCartoonEpisodeById,
  getRealCartoonsList,
  getRealCartoonVideoUrlById,
} from "./server/realCartoonsData.ts";
import {
  getAvailableRealCartoonLanguages,
  getForeignCartoonEpisodeById,
  getForeignCartoonsList,
  getForeignCartoonVideoUrlById,
  hasForeignCartoonsForLang,
} from "./server/foreignCartoonsService.ts";
import { transcribeCartoonEpisodeAudio } from "./server/cartoonTranscriptService.ts";
import {
  handleAcceleratedCartoonStream,
  warmCartoonVideoStream,
} from "./server/cartoonStreamCache.ts";
import { renderActivityBookletHtml } from "./server/schoolData.ts";
import {
  getArabCountriesList,
  getGradesSummaryForCountry,
  getResourcesSummaryForCountry,
  getUnifiedSchoolGradeById,
  getUnifiedSchoolGradeResources,
  getUnifiedSchoolLessonById,
} from "./server/arabCurriculaService.ts";
import {
  convertRealCartoonEpisodeToBritish,
  convertRealCartoonListToBritish,
  convertSchoolPayloadToBritish,
  convertSentenceToBritish,
  convertSpecialtyBucketToBritish,
  convertSpecialtyMetaToBritish,
  convertStageToBritish,
  convertStoryFullToBritish,
  convertStorySummaryToBritish,
  convertWordTupleToBritish,
  isBritishLang,
} from "./server/britishEnglish.ts";
import {
  getPodcastEpisodeById,
  getPodcastsListResponse,
} from "./server/podcastService.ts";
import {
  getCachedLocalizedStoryTitle,
  getLocalizedWords,
  isTargetForeignLang,
  isWordsBuildInProgress,
  localizeSchoolPayload,
  localizeSentencesResponse,
  localizeSpecialtiesMeta,
  localizeSpecialtyItemsList,
  localizeSpecialtyStagePayload,
  localizeStageData,
  localizeStoriesSummary,
  localizeStoryFull,
  translateUniqueStrings,
} from "./server/targetLangService.ts";
import {
  DAILY_PHRASE_CATEGORIES,
  DAILY_PHRASES_SEED,
  DAILY_QUICK_NUMBERS,
} from "./server/dailyPhrasesData.ts";
import { getExpandedDailyPhrases } from "./server/dailyPhrasesExtra.ts";
import {
  ENGLISH_CONFUSABLES,
  EN_GB_EXTRA_CONFUSABLES,
  NATIVE_LANG_CONFUSABLES,
  UNIVERSAL_SEMANTIC_IDS,
  type ConfusableEntry,
} from "./server/confusablesData.ts";
import {
  getListeningEpisodeById,
  getListeningListResponse,
} from "./server/multilingualCartoonsService.ts";
import { enrichCartoonEpisodeWithGlosses } from "./server/cartoonGlossService.ts";
import { synthesizeMaleSpeech, synthesizeWithGoogleTranslateTts } from "./server/ttsService.ts";
import {
  createEnglishDictHelper,
  enrichStoryPronForEnglish,
  lookupStoryWord,
} from "./server/storyWordLookup.ts";
import {
  enrichPathStageWords,
  getOxfordGroupReviewDetail,
  getOxfordLevelsOverview,
  getOxfordLevelUnits,
  getOxfordUnitDetail,
  getOxfordWordsCatalog,
  localizeStageWordExamples,
} from "./server/oxfordService.ts";
import {
  getOxfordStoriesCatalog,
  getOxfordStoryDetail,
} from "./server/oxfordStoriesService.ts";
import {
  getSpeakingVideoById,
  getSpeakingVideosCatalog,
} from "./server/speakingVideosService.ts";
import {
  discussWithTeacherNa,
  generateTeacherNaLesson,
} from "./server/teacherNaService.ts";
import {
  MAX_TRANSLATE_FILE_BYTES,
  inspectUploadedDocument,
  mapTranslateError,
  translateFromUrl,
  translatePlainText,
  translateSegmentQuick,
  translateUploadedFile,
} from "./server/mediaTranslateService.ts";
import {
  appendUploadChunk,
  authorizeTranslateJobAccess,
  cancelTranslateJob,
  getTranslateJobSnapshot,
  initChunkedUploadJob,
  listAuthorizedTranslateJobSnapshots,
  startChunkedUploadJob,
  startDirectBackgroundJob,
  subscribeTranslateJob,
} from "./server/translateJobQueue.ts";
import {
  adminDeleteServerStory,
  banServerAuthor,
  deleteServerCommunityStory,
  getServerAuthorBan,
  getServerCommunityStory,
  listServerBannedAuthors,
  listServerCommunityStories,
  saveServerCommunityStory,
  toggleServerCommunityStoryLike,
  unbanServerAuthor,
  verifyLegacyAuthorClaim,
} from "./server/communityStoriesStore.ts";
import {
  moderateStoryContent,
  runBackgroundModerationAudit,
  verifyDeveloperAdminRequest,
  verifyFirebaseIdToken,
  verifyModerationProof,
  verifyPrimaryAdminRequest,
  verifyStoryReportsModeratorRequest,
  verifyDevOrModChatRequest,
} from "./server/storyModeration.ts";
import {
  getAnimationEpisodeById,
  getAnimationList,
  getAnimationVideoUrlById,
  verifyAnimationStreamToken,
} from "./server/animationService.ts";
import {
  isDevExportBusy,
  normalizeExportLayout,
  renderCartoonClipWithSubtitles,
  type DevExportCue,
} from "./server/devVideoExport.ts";
import {
  appendModChatMessage,
  getModChatSnapshot,
  getModChatUnreadCount,
  markModChatRead,
} from "./server/modChatStore.ts";
import {
  createBroadcastAdmin,
  deleteBroadcastAdmin,
  dismissBroadcastForUser,
  getActiveBroadcastRecordsForCaller,
  listBroadcastsAdmin,
  saveBroadcastTranslation,
  setBroadcastActiveAdmin,
  toPublicBroadcastView,
  voteBroadcastForUser,
} from "./server/broadcastsStore.ts";
import {
  claimOrVerifyQuickSession,
  createAppCheckMiddleware,
  createRateLimiter,
  evaluateApiCorsOrigin,
  getClientIpAddress,
  isSensitiveApiPath,
  listQuickCredentialUids,
  prototypePollutionGuardMiddleware,
  resolveVerifiedCaller,
  revokeAllQuickSessions,
  securityHeadersMiddleware,
  SYNC_CODE_PATTERN,
} from "./server/security.ts";
import { createDailyQuotaMiddleware } from "./server/dailyQuotaStore.ts";
import { validateUploadedFileSecurity } from "./server/uploadSecurity.ts";
import {
  isAllowedPlaybackRequestOrigin,
  issueCoursePlaybackLease,
  verifyCoursePlaybackToken,
  verifyPlaybackVerifyKey,
} from "./server/courseVideoSecurity.ts";
import { listSecurityEvents, recordSecurityEvent } from "./server/securityAudit.ts";
import {
  createDataBackup,
  listDataBackups,
  startScheduledDataBackups,
} from "./server/dataBackup.ts";
import { runStartupSecurityCheck } from "./server/startupSecurityCheck.ts";
import {
  getEmailAccountByUid,
  listEmailAccountsForAdmin,
  loginEmailAccount,
  registerEmailAccount,
} from "./server/emailAuth.ts";
import {
  claimDeveloperGiftForCaller,
  computeGiftPlanExpiresAt,
  createDeveloperGift,
  getPendingGiftsForCaller,
  listAllDeveloperGiftsAdmin,
  type GiftProPlan,
} from "./server/giftsStore.ts";
import {
  appendServerDeveloperReply,
  appendServerUserSupportMessage,
  deleteServerSupportThread,
  getServerSupportThread,
  listAllServerSupportThreads,
  setServerMessageReaction,
  updateServerSupportThread,
  upsertMirrorSupportMessages,
  upsertMirrorSupportThreads,
} from "./server/supportChatStore.ts";
import {
  createServerStoryReport,
  deleteServerStoryReport,
  listAllServerStoryReports,
  updateServerStoryReportStatus,
} from "./server/storyReportsStore.ts";
import {
  getServerSubscription,
  isServerSubscriptionPro,
  issueSubscriptionEntitlementToken,
  listAllServerSubscriptions,
  revokeServerSubscription,
  upsertServerSubscription,
  type SubscriptionPlan,
  type SubscriptionStatus,
} from "./server/subscriptionsStore.ts";
import { getMovieClipById, getMoviesList, getMovieStreamUrlById } from "./server/moviesService.ts";
import { attachDuelGameWebSocket, getDuelLobbyStats } from "./server/duelGameServer.ts";
import { generatePlacementTest, type PlacementTestMode } from "./server/placementEngine.ts";
import { buildExpandedSpecialtyBucket, getExpandedSpecialtyMetas } from "./server/specialtyExpansion.ts";
import { getLocalizedSpecialtyLab } from "./server/specialtyLabService.ts";
import {
  checkinEventForUser,
  claimEventRewardForUser,
  createOrUpdateEventAdmin,
  deleteCustomCosmeticAdmin,
  deleteEventAdmin,
  listEventsForCaller,
  listPublicCosmetics,
  saveCustomCosmeticAdmin,
} from "./server/eventsStudioService.ts";
import { getAppFeatureFlags, setNirPassPublishedForAll } from "./server/appConfigStore.ts";
import { loadUiBundle, resolveCustomUiLanguage, translateUiBatch } from "./server/uiTranslateService.ts";
import {
  getLocalizedStoryCoverTitle,
  getRequestUiLang,
  localizeMovieClipForUiLang,
  localizeMoviesListForUiLang,
  localizeOxfordGroupReviewForUiLang,
  localizeOxfordLevelsOverviewForUiLang,
  localizeOxfordLevelUnitsForUiLang,
  localizeOxfordUnitDetailForUiLang,
  localizeOxfordWordsCatalogForUiLang,
  localizePlacementQuestionsForUiLang,
  localizeRealCartoonEpisodeForUiLang,
  localizeRealCartoonsListForUiLang,
  localizeSchoolPayloadForUiLang,
  localizeSentencesForUiLang,
  localizeSpeakingVideoLessonForUiLang,
  localizeSpeakingVideosCatalogForUiLang,
  localizeSpecialtiesMetaForUiLang,
  localizeSpecialtyItemsForUiLang,
  localizeStagePayloadForUiLang,
  localizeStoriesSummaryForUiLang,
  localizeStoryFullForUiLang,
  localizeWordLookupForUiLang,
  localizeWordsListForUiLang,
  localizeLevelZeroPayloadForUiLang,
  normalizeUiLang,
  registerEnWordsForUiLocalizer,
} from "./server/uiContentLocalizer.ts";
import { resolvePhoneticForUiLang } from "./server/phoneticByUiEngine.ts";
import { getMultilingualWordOverride } from "./server/coreStageMultilingual.ts";
import { cachePath, readJsonFile } from "./server/targetLangService.ts";
import {
  getPathStoriesCatalog,
  getPathStoryDetail,
  TOTAL_PATH_UNITS,
  type PathStoriesHostDeps,
} from "./server/pathStoriesService.ts";
import {
  getIllustratedStoryDetail,
  listIllustratedStories,
} from "./server/illustratedStoriesService.ts";
import { ensureAppZipArchive } from "./server/appZipExporter.ts";
import { LANG_NAME_AR, type SupportedForeignLang } from "./server/targetLangService.ts";
import {
  IDIOM_CATEGORIES,
  getEnglishIdiomsMaster,
  getNativeIdiomsForLang,
  getUkExtraIdioms,
  type IdiomEntry,
} from "./server/idiomsMasterData.ts";
import {
  ROLEPLAY_CATEGORIES,
  ROLEPLAY_SCENARIOS,
  getRoleplayScenarioById,
} from "./server/roleplayMasterData.ts";
import {
  INTERVIEW_QA_BANK,
  INTERVIEW_THEMES,
} from "./server/interviewBankData.ts";
import {
  BUILDER_CATEGORIES,
  CEFR_LEVELS,
  getBaseGrammarBlueprint,
  getSentenceBuilderPool,
  tokenizeSentenceTiles,
  type BuilderCategory,
  type CefrLevelId,
  type LanguageGrammarBlueprint,
} from "./server/sentenceBuilderMasterData.ts";
import { getVerbsLabPayload } from "./server/verbsLabService.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
function resolveServerPort(): number {
  const argIdx = process.argv.findIndex((a) => a === "--port" || a === "-p");
  if (argIdx !== -1 && process.argv[argIdx + 1]) {
    const p = Number(process.argv[argIdx + 1]);
    if (Number.isFinite(p) && p > 0) return p;
  }
  for (const a of process.argv) {
    if (a.startsWith("--port=")) {
      const p = Number(a.slice("--port=".length));
      if (Number.isFinite(p) && p > 0) return p;
    }
  }
  if (process.env.NODE_ENV === "development" && (!process.env.PORT || process.env.PORT === "8080")) {
    return 3000;
  }
  return Number(process.env.PORT || 8080);
}

const PORT = resolveServerPort();
const distDir = fs.existsSync(path.join(__dirname, "dist", "index.html"))
  ? path.join(__dirname, "dist")
  : fs.existsSync(path.join(__dirname, "build", "index.html"))
    ? path.join(__dirname, "build")
    : path.join(__dirname, "dist");
const hasBuiltDist = fs.existsSync(path.join(distDir, "index.html"));
const isProd =
  process.env.NODE_ENV === "production" ||
  (process.env.NODE_ENV !== "development" && hasBuiltDist);

interface WordTuple extends Array<string | number> {
  0: string;
  1: string;
  2: string;
  3: number;
}

interface SentenceRecord {
  id: number;
  text: string;
  meaning: string;
  pron: string;
  level: number;
  source?: [number, string, number, string];
}

interface StorySummary {
  id: string;
  level: number;
  title: string;
  arabicTitle: string;
  wordCount: number;
  parts: number;
}

interface StoryFull {
  id: string;
  level: number;
  version: {
    title: string;
    lines: string[];
    pron: string[];
    wordCount: number;
    author?: string;
    illustrator?: string;
    translator?: string;
    source?: string;
  };
  arabic: {
    title: string;
    lines: string[];
    translator?: string;
    source?: string;
  };
}

const missingPacksWarned = new Set<string>();
function readStartupJsonOrFallback<T>(label: string, filePath: string, fallback: T): T {
  const data = readJsonCompressed<T>(filePath);
  if (data !== null) return data;
  if (!missingPacksWarned.has(label)) {
    missingPacksWarned.add(label);
    console.warn(`[startup] Missing dataset (${label}): ${filePath} — starting with empty fallback.`);
  }
  return fallback;
}

const rawWords: WordTuple[] =
  readJsonCompressed<WordTuple[]>(path.join(__dirname, "data/en-words.json")) ??
  readStartupJsonOrFallback<WordTuple[]>(
    "en-words",
    path.join(__dirname, "public/en-words.json"),
    [],
  );
const rawSentences: SentenceRecord[] = readStartupJsonOrFallback<SentenceRecord[]>(
  "sentences-full",
  path.join(__dirname, "data/sentences-full.json"),
  [],
);
const rawStoriesBase: { list: StorySummary[]; stories: StoryFull[] } = readStartupJsonOrFallback<{
  list: StorySummary[];
  stories: StoryFull[];
}>("stories-full", path.join(__dirname, "data/stories-full.json"), {
  list: [],
  stories: [],
});
const seenStoryIds = new Set(rawStoriesBase.stories.map((s) => s.id));
const rawStories: { list: StorySummary[]; stories: StoryFull[] } = {
  list: [
    ...rawStoriesBase.list,
    ...ORIGINAL_STORIES_EXPANSION.list.filter((s) => !seenStoryIds.has(s.id)),
  ],
  stories: [
    ...rawStoriesBase.stories,
    ...ORIGINAL_STORIES_EXPANSION.stories.filter((s) => !seenStoryIds.has(s.id)),
  ],
};

interface MedicalTuple extends Array<string | number> {
  0: string;
  1: string;
  2: string;
  3: number;
  4: number;
}

type SpecialtyDomain =
  | "medical"
  | "engineering"
  | "tech"
  | "business"
  | "sciences"
  | "law"
  | "arts"
  | "hospitality"
  | "humanities"
  | "trades";

interface MedicalSpecialtyMeta {
  id: string;
  domain: SpecialtyDomain;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  categories: string[];
  wordCount: number;
  sentenceCount: number;
  totalCount: number;
}

interface SpecialtyBucket {
  meta: MedicalSpecialtyMeta;
  words: MedicalTuple[];
  sentences: MedicalTuple[];
}

const SPECIALTIES_DIR = path.join(__dirname, "data/specialties");
const baseSpecialties: MedicalSpecialtyMeta[] = readStartupJsonOrFallback<MedicalSpecialtyMeta[]>(
  "specialties-index",
  path.join(SPECIALTIES_DIR, "index.json"),
  [],
);
const baseSpecialtyIds = new Set(baseSpecialties.map((s) => s.id));
const allSpecialties: MedicalSpecialtyMeta[] = [
  ...baseSpecialties,
  ...getExpandedSpecialtyMetas().filter((s) => !baseSpecialtyIds.has(s.id)),
];
const specialtyById = new Map<string, MedicalSpecialtyMeta>(
  allSpecialties.map((s) => [s.id, s]),
);
const origSpecialtyEnById = new Map<string, string>(
  allSpecialties.map((s) => [s.id, s.nameEn]),
);
const specialtyCache = new Map<string, SpecialtyBucket>();

const britishWordsCache: WordTuple[] = rawWords.map((w) => convertWordTupleToBritish(w));
const britishSentencesCache: SentenceRecord[] = rawSentences.map((s) =>
  convertSentenceToBritish(s),
);
const britishSpecialtiesMetaCache: MedicalSpecialtyMeta[] = allSpecialties.map((s) =>
  convertSpecialtyMetaToBritish(s),
);
const britishSpecialtyCache = new Map<string, SpecialtyBucket>();
const englishDictHelper = createEnglishDictHelper(rawWords, britishWordsCache);

function getSpecialtyBucket(id: string, lang = "en"): SpecialtyBucket | null {
  const isUk = isBritishLang(lang);
  if (isUk) {
    const cachedUk = britishSpecialtyCache.get(id);
    if (cachedUk) return cachedUk;
  }
  let base = specialtyCache.get(id);
  if (!base) {
    if (!specialtyById.has(id)) return null;
    const filePath = path.join(SPECIALTIES_DIR, `${id}.json`);
    const diskBucket = readJsonCompressed<SpecialtyBucket>(filePath);
    if (diskBucket) {
      base = diskBucket;
    } else {
      const expanded = buildExpandedSpecialtyBucket(id);
      if (!expanded) return null;
      base = expanded as SpecialtyBucket;
    }
    specialtyCache.set(id, base);
  }
  if (!isUk) return base;
  const converted = convertSpecialtyBucketToBritish(base);
  britishSpecialtyCache.set(id, converted);
  return converted;
}

const storiesById = new Map<string, StoryFull>(
  rawStories.stories.map((s) => [s.id, s]),
);
const rawStoryTitleById = new Map<string, string>(
  rawStories.list.map((s) => [s.id, s.title]),
);
const rawSentenceTextById = new Map<number, string>(
  rawSentences.map((s) => [s.id, s.text]),
);
registerEnWordsForUiLocalizer(rawWords);

// Compute level counts once for sentences
const sentenceLevelCounts = [0, 0, 0, 0, 0, 0];
for (const s of rawSentences) {
  if (s.level >= 0 && s.level <= 5) sentenceLevelCounts[s.level]++;
}

const cartoonSentenceBuckets = buildCleanCartoonSentencePool(rawSentences);

// Precompute 780 curriculum stages from curated CEFR regular-path-words.json (15,600 words = 6 x 2,600)
const REGULAR_PATH_FILE = path.join(__dirname, "data/regular-path-words.json");
const stageWordsPool: WordTuple[] =
  readJsonCompressed<WordTuple[]>(REGULAR_PATH_FILE) ??
  rawWords
    .filter((w) => w[0].length >= 2)
    .sort((a, b) => a[3] - b[3]);

const sentencesSortedByLevel = [...rawSentences].sort(
  (a, b) => a.level - b.level || a.id - b.id,
);

const sentencesByLevel: SentenceRecord[][] = [[], [], [], [], [], []];
for (const s of sentencesSortedByLevel) {
  const lvl = Math.min(5, Math.max(0, s.level));
  sentencesByLevel[lvl].push(s);
}

// Build fast inverted word->sentence index for matching stage words
const wordToSentences = new Map<string, number[]>();
sentencesSortedByLevel.forEach((s, idx) => {
  const tokens = new Set(
    s.text
      .toLowerCase()
      .split(/[^a-z']+/)
      .filter((t) => t.length >= 2),
  );
  for (const tok of tokens) {
    let arr = wordToSentences.get(tok);
    if (!arr) {
      arr = [];
      wordToSentences.set(tok, arr);
    }
    if (arr.length < 180) arr.push(idx);
  }
});

function scoreEasyExampleSentence(s: SentenceRecord): number {
  const text = s.text.trim();
  const meaning = (s.meaning || "").trim();
  if (!meaning || text.length < 11 || text.length > 58 || meaning.length > 78) return -1000;
  if (text.includes('"') || meaning.includes('"')) return -1000;

  const srcText = `${s.source?.[1] ?? ""} ${s.source?.[3] ?? ""}`;
  if (/OsoHombre/i.test(srcText)) return -1000;

  if (
    /\b(Tatoeba|Ziri|Skura|Salas|Timmy|Oleg|Mennad|Baya|Amastan|rude|stupid|idiot|dumb|ugly|kill|killed|die|dead|shoot|shot|gun|blood|hell|damn|shut up|ghost|ghosts|fired|shock|traumatized|silencer|murder|suicide|drunk|wine|beer|kiss|kissed|threaten|scream|bath|laundry|washbasin|granite|crudely|iftar|facebook|agencies|confidential|seminary)\b/i.test(
      text,
    )
  ) {
    return -1000;
  }
  if (
    /(وقاح|وقح|يا ل|غبي|أحمق|بشع|قتل|اقتل|يموت|موت|شبح|أشباح|طرد|صدمة|أفريل|جوان|جويلية|جانفي|فيفري|أوت|المغسل|المغسلة|قبلها|تاتوبا|سحور|إفطار|مخابرات|انتحار|جريمة|جهنم|كولونيا|يخنق|خنق|[یپچژکگ])/.test(
      meaning,
    )
  ) {
    return -1000;
  }
  // Reject clear pronoun/subject mismatches in crowd-sourced translations (e.g. "He was..." -> "كنت...")
  if (/^he\b/i.test(text) && /^(كنت|أنا|أنت)\b/.test(meaning)) return -1000;
  if (/^she\b/i.test(text) && /^(كنت|أنا|هو)\b/.test(meaning)) return -1000;
  if (/^i\b/i.test(text) && /^(هو|هي|هم)\b/.test(meaning)) return -1000;

  const wordCount = text.split(/\s+/).length;
  if (wordCount < 3 || wordCount > 8) return -1000;

  let score = 0;
  if (wordCount >= 4 && wordCount <= 7) score += 65;
  else score += 35;

  if (text.length >= 15 && text.length <= 46) score += 30;
  if (s.level === 0) score += 45;
  else if (s.level === 1) score += 30;
  else if (s.level === 2) score += 15;
  else score -= 20;

  // Strongly prefer standard beginner translations over regional Amastan entries
  if (!/Amastan/i.test(srcText)) score += 90;
  if (!/\b(Tom|Mary|John|Lily|Sami|Layla)\b/i.test(text)) score += 20;

  return score;
}

function getEasyWordExamples(wordKey: string): Array<{ target: string; gloss: string }> {
  const clean = wordKey.trim().toLowerCase();
  if (!clean) return [];
  const candidateForms =
    clean.length <= 3
      ? [clean]
      : Array.from(
          new Set([
            clean,
            `${clean}s`,
            `${clean}es`,
            `${clean}ed`,
            `${clean}ing`,
          ]),
        );

  const collected: Array<{ sent: SentenceRecord; score: number }> = [];
  const seenSentIds = new Set<number>();

  for (const form of candidateForms) {
    const indices = wordToSentences.get(form);
    if (!indices) continue;
    for (const sIdx of indices) {
      const s = sentencesSortedByLevel[sIdx];
      if (!s || seenSentIds.has(s.id)) continue;
      if (clean.length <= 3 && s.level > 2) continue;
      const sc = scoreEasyExampleSentence(s);
      if (sc <= 0) continue;
      seenSentIds.add(s.id);
      collected.push({ sent: s, score: sc + (form === clean ? 15 : 0) });
    }
    if (collected.length >= 40) break;
  }

  collected.sort((a, b) => b.score - a.score || a.sent.id - b.sent.id);
  return collected.slice(0, 24).map(({ sent }) => ({
    target: sent.text.trim(),
    gloss: sent.meaning.trim(),
  }));
}

const enrichedStageResponseCache = new Map<string, unknown>();

const stageCache = new Map<
  number,
  {
    stage: number;
    topic: number;
    words: Array<{ key: string; target: string; pron: string; gloss: string }>;
    sentences: Array<{
      id: number;
      key: string;
      target: string;
      pron: string;
      gloss: string;
    }>;
  }
>();

function getStageData(stage: number) {
  const cached = stageCache.get(stage);
  if (cached) return cached;

  const start = stage * 20;
  const slice = stageWordsPool.slice(start, start + 20);
  const words = slice.map((w) => ({
    key: w[0],
    target: w[0],
    pron: w[1],
    gloss: w[2],
  }));

  const cefrLevel = Math.min(5, Math.floor(stage / 130));
  const targetCount = stage % 2 === 0 ? 19 : 20;
  const seenIds = new Set<number>();
  const picked: SentenceRecord[] = [];

  // Prefer sentences matching stage words with level-appropriate depth (no toddler sentences in B2/C1/C2)
  const minSentenceLen = cefrLevel >= 3 ? 28 : cefrLevel === 2 ? 20 : 8;
  for (const maxDelta of [1, 2]) {
    if (picked.length >= targetCount) break;
    for (const w of words) {
      const matches = wordToSentences.get(w.target.toLowerCase());
      if (!matches) continue;
      for (const sIdx of matches) {
        const sent = sentencesSortedByLevel[sIdx];
        if (seenIds.has(sent.id)) continue;
        if (Math.abs(sent.level - cefrLevel) <= maxDelta && sent.text.length >= minSentenceLen) {
          seenIds.add(sent.id);
          picked.push(sent);
          break;
        }
      }
      if (picked.length >= targetCount) break;
    }
  }

  // Top up deterministically from level-appropriate sentence buckets first
  const preferredLevels = [
    cefrLevel,
    Math.max(0, cefrLevel - 1),
    Math.min(5, cefrLevel + 1),
    Math.max(0, cefrLevel - 2),
  ];
  for (const lvlBucket of preferredLevels) {
    if (picked.length >= targetCount) break;
    const pool = sentencesByLevel[lvlBucket];
    if (!pool.length) continue;
    const stepOffset = ((stage % 130) * 11) % pool.length;
    for (let i = 0; i < pool.length && picked.length < targetCount; i++) {
      const sent = pool[(stepOffset + i) % pool.length];
      if (!seenIds.has(sent.id) && (cefrLevel < 3 || sent.text.length >= 24)) {
        seenIds.add(sent.id);
        picked.push(sent);
      }
    }
  }

  const poolStart = Math.floor((stage * sentencesSortedByLevel.length) / 780);
  let cursor = poolStart;
  while (picked.length < targetCount && cursor < sentencesSortedByLevel.length) {
    const sent = sentencesSortedByLevel[cursor++];
    if (!seenIds.has(sent.id)) {
      seenIds.add(sent.id);
      picked.push(sent);
    }
  }

  const sentences = picked.map((s) => ({
    id: s.id,
    key: s.text,
    target: s.text,
    pron: s.pron,
    gloss: s.meaning,
  }));

  const payload = {
    stage,
    topic: 19 + (stage % 3),
    words,
    sentences,
  };
  stageCache.set(stage, payload);
  return payload;
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: "15mb" }));
  app.use(prototypePollutionGuardMiddleware);

  // Strict CORS allowlist across /api/* driven by ALLOWED_ORIGINS, APP_URL, same-origin host,
  // and localhost/127.0.0.1 in development only. Never echoes "*" or grants credentials to unlisted origins.
  // Scoped Bearer-token-only CORS for developer-exclusive /api/animation* routes
  // (enables GitHub Pages / static wrappers to reach the live server without wildcard or cookies).
  app.use((req, res, next) => {
    const cleanPath = (req.path || "").toLowerCase();
    if (cleanPath === "/api/animation" || cleanPath.startsWith("/api/animation/")) {
      const rawOrigin = req.header("origin");
      if (rawOrigin) {
        const verdict = evaluateApiCorsOrigin(rawOrigin, req.header("host"));
        let allowedOrigin: string | null = verdict.allowed ? verdict.matchedOrigin ?? null : null;
        if (!allowedOrigin) {
          try {
            const parsed = new URL(rawOrigin.trim());
            const host = parsed.hostname.toLowerCase();
            const isTrustedStaticOrPreview =
              parsed.protocol === "https:" &&
              (/^[a-z0-9-]+\.github\.io$/.test(host) ||
                /^ais-(dev|pre)-[a-z0-9-]+\.[a-z0-9-]+\.run\.app$/.test(host));
            if (isTrustedStaticOrPreview) {
              allowedOrigin = parsed.origin;
            }
          } catch {
            // ignore malformed origin
          }
        }
        if (allowedOrigin) {
          res.setHeader("Vary", "Origin");
          res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
          res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
          res.setHeader(
            "Access-Control-Allow-Headers",
            "Content-Type, Authorization, X-UI-Lang, Range",
          );
          res.setHeader(
            "Access-Control-Expose-Headers",
            "Content-Range, Accept-Ranges, Content-Length",
          );
          res.setHeader("Access-Control-Max-Age", "86400");
          if (req.method === "OPTIONS") {
            res.sendStatus(204);
            return;
          }
          next();
          return;
        }
      }
    }
    next();
  });

  app.use((req, res, next) => {
    if (req.path.startsWith("/api/")) {
      res.setHeader("Vary", "Origin");
      const rawOrigin = req.header("origin");
      const verdict = evaluateApiCorsOrigin(rawOrigin, req.header("host"));
      const sensitive = isSensitiveApiPath(req.path, req.method);

      if (!verdict.allowed) {
        if (sensitive) {
          recordSecurityEvent(
            {
              type: "CORS_ORIGIN_REJECTED",
              severity: "medium",
              ip: getClientIpAddress(req),
              path: req.path,
              detail: `blocked-origin:${verdict.reason}`,
            },
            { throttleKey: `cors:${getClientIpAddress(req)}:${verdict.reason}`, throttleMs: 10_000 },
          );
          res.status(403).json({
            code: "FORBIDDEN_ORIGIN",
            error: "النطاق غير مصرح له بالوصول إلى هذا المسار.",
          });
          return;
        }
        if (req.method === "OPTIONS") {
          res.sendStatus(403);
          return;
        }
        next();
        return;
      }

      if (verdict.matchedOrigin) {
        res.setHeader("Access-Control-Allow-Origin", verdict.matchedOrigin);
        res.setHeader("Access-Control-Allow-Credentials", "true");
        res.setHeader(
          "Access-Control-Allow-Methods",
          "GET, HEAD, POST, PATCH, PUT, DELETE, OPTIONS",
        );
        res.setHeader(
          "Access-Control-Allow-Headers",
          "Content-Type, Authorization, X-UI-Lang, X-Requested-With, X-Job-Token, X-Job-Tokens, X-Playback-Verify-Key, X-Firebase-AppCheck",
        );
        res.setHeader("Access-Control-Max-Age", "86400");
      }

      if (req.method === "OPTIONS") {
        res.sendStatus(204);
        return;
      }
    }
    next();
  });

  const quickSessionLimiter = createRateLimiter({
    name: "quick-session",
    windowMs: 15 * 60_000,
    max: 30,
  });
  const aiLimiter = createRateLimiter({
    name: "ai",
    windowMs: 5 * 60_000,
    max: 60,
  });
  const ttsLimiter = createRateLimiter({
    name: "tts",
    windowMs: 5 * 60_000,
    max: 600,
  });
  const syncCodeLimiter = createRateLimiter({
    name: "sync-code",
    windowMs: 15 * 60_000,
    max: 10,
  });
  const reportLimiter = createRateLimiter({
    name: "story-reports",
    windowMs: 15 * 60_000,
    max: 12,
  });
  const analyticsLimiter = createRateLimiter({
    name: "analytics",
    windowMs: 5 * 60_000,
    max: 180,
  });
  const coursePlaybackLimiter = createRateLimiter({
    name: "course-playback",
    windowMs: 5 * 60_000,
    max: 90,
  });
  const leaderboardLimiter = createRateLimiter({
    name: "leaderboard",
    windowMs: 60_000,
    max: 15,
  });
  const appCheckMiddleware = createAppCheckMiddleware();
  const dailyAiQuota = createDailyQuotaMiddleware("ai");
  const dailyTtsQuota = createDailyQuotaMiddleware("tts");
  const dailyTranslateQuota = createDailyQuotaMiddleware("translate");

  app.post("/api/auth/quick-session", quickSessionLimiter, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const uid = typeof body.uid === "string" ? body.uid.trim() : "";
    const proof = typeof body.proof === "string" ? body.proof.trim() : "";
    const secondaryProof =
      typeof body.secondaryProof === "string" ? body.secondaryProof.trim() : undefined;
    const legacyOwnerKey =
      typeof body.legacyOwnerKey === "string" ? body.legacyOwnerKey.trim() : undefined;

    const result = claimOrVerifyQuickSession({
      uid,
      proof,
      secondaryProof,
      clientIp: getClientIpAddress(req),
      legacyProofRequiredCheck: () => verifyLegacyAuthorClaim(uid, legacyOwnerKey),
    });
    res.setHeader("Cache-Control", "no-store");
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      token: result.token,
      expiresAt: result.expiresAt,
      uid,
    });
  });

  app.post("/api/auth/quick-session/revoke-all", quickSessionLimiter, async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    res.setHeader("Cache-Control", "no-store");
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    if (caller.accountType !== "quick") {
      res.json({ ok: true, revoked: false });
      return;
    }
    const revoked = revokeAllQuickSessions(caller.uid);
    res.json({ ok: true, revoked });
  });

  app.post("/api/auth/email/register", quickSessionLimiter, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === "string" ? body.name : "";
    const email = typeof body.email === "string" ? body.email : "";
    const password = typeof body.password === "string" ? body.password : "";
    const deviceProof = typeof body.deviceProof === "string" ? body.deviceProof : undefined;

    const result = registerEmailAccount({
      name,
      email,
      password,
      deviceProof,
      clientIp: getClientIpAddress(req),
    });
    res.setHeader("Cache-Control", "no-store");
    if (!result.ok) {
      res.status(result.status).json({ error: result.error, code: result.code });
      return;
    }
    res.json({
      ok: true,
      uid: result.uid,
      email: result.email,
      name: result.name,
      token: result.token,
      expiresAt: result.expiresAt,
    });
  });

  app.post("/api/auth/email/login", quickSessionLimiter, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = typeof body.email === "string" ? body.email : "";
    const password = typeof body.password === "string" ? body.password : "";
    const deviceProof = typeof body.deviceProof === "string" ? body.deviceProof : undefined;

    const result = loginEmailAccount({
      email,
      password,
      deviceProof,
      clientIp: getClientIpAddress(req),
    });
    res.setHeader("Cache-Control", "no-store");
    if (!result.ok) {
      res.status(result.status).json({ error: result.error, code: result.code });
      return;
    }
    res.json({
      ok: true,
      uid: result.uid,
      email: result.email,
      name: result.name,
      token: result.token,
      expiresAt: result.expiresAt,
    });
  });

  app.get("/api/words", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    res.setHeader("Vary", "X-UI-Lang");
    const isForeign = isTargetForeignLang(lang);
    const baseWords = isForeign
      ? await getLocalizedWords(rawWords, lang)
      : isBritishLang(lang)
        ? britishWordsCache
        : rawWords;
    const building = isForeign && isWordsBuildInProgress(lang);
    res.setHeader("Cache-Control", building ? "no-store" : "public, max-age=3600");
    res.setHeader("X-Words-Building", building ? "1" : "0");
    res.json(localizeWordsListForUiLang(baseWords, rawWords, lang, uiLang));
  });

  app.get("/api/stories", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const level = Number(req.query.level ?? -1);
    const search = String(req.query.search ?? "")
      .trim()
      .toLowerCase();
    res.setHeader("Vary", "X-UI-Lang");

    if (isTargetForeignLang(lang)) {
      const result = await localizeStoriesSummary(rawStories.list, lang, {
        level,
        search,
        storiesById,
      });
      res.json(
        uiLang !== "ar"
          ? await localizeStoriesSummaryForUiLang(result, rawStoryTitleById, uiLang)
          : result,
      );
      return;
    }

    const filtered = rawStories.list.filter((item) => {
      if (level >= 0 && item.level !== level) return false;
      if (!search) return true;
      const full = storiesById.get(item.id);
      const author = full?.version.author?.toLowerCase() ?? "";
      return (
        item.title.toLowerCase().includes(search) ||
        item.arabicTitle.toLowerCase().includes(search) ||
        author.includes(search)
      );
    });
    const baseFiltered = isBritishLang(lang)
      ? filtered.map((s) => convertStorySummaryToBritish(s))
      : filtered;
    res.json(
      uiLang !== "ar"
        ? await localizeStoriesSummaryForUiLang(baseFiltered, rawStoryTitleById, uiLang)
        : baseFiltered,
    );
  });

  app.get("/api/story/:id", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    res.setHeader("Vary", "X-UI-Lang");
    const story = storiesById.get(req.params.id);
    if (!story) {
      res.status(404).json({ error: "القصة غير موجودة" });
      return;
    }
    const basePayload = isTargetForeignLang(lang)
      ? await localizeStoryFull(story, lang)
      : enrichStoryPronForEnglish(
          isBritishLang(lang) ? convertStoryFullToBritish(story) : story,
          englishDictHelper,
        );
    res.json(await localizeStoryFullForUiLang(basePayload, story, lang, uiLang));
  });

  app.get("/api/word-lookup", async (req, res) => {
    const word = String(req.query.word ?? "").trim();
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const context = typeof req.query.context === "string" ? req.query.context : undefined;
    if (!word) {
      res.status(400).json({ error: "الكلمة مطلوبة" });
      return;
    }
    try {
      const result = await lookupStoryWord({
        word,
        lang,
        uiLang,
        context,
        enHelper: englishDictHelper,
        getForeignWords: (targetLang) => getLocalizedWords(rawWords, targetLang),
      });
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.setHeader("Vary", "X-UI-Lang");
      res.json(await localizeWordLookupForUiLang(result, undefined, lang, uiLang));
      return;
    } catch {
      res.status(500).json({ error: "تعذر جلب معنى الكلمة" });
    }
  });

  // Fast batched Story Quiz endpoint: returns up to 30 key words + real story sentences in <300ms
  const storyQuizCache = new Map<
    string,
    {
      storyId: string;
      title: string;
      arabicTitle: string;
      level: number;
      words: Array<{
        word: string;
        meaning: string;
        pron: string;
        context: string;
        contextArabic: string;
        examples: Array<{ target: string; arabic: string }>;
      }>;
      sentences: Array<{
        target: string;
        arabic: string;
        pron: string;
      }>;
    }
  >();

  const STORY_QUIZ_STOPWORDS = new Set([
    "the", "and", "for", "that", "this", "with", "from", "your", "have", "has", "had",
    "are", "was", "were", "will", "would", "could", "should", "can", "not", "but", "you",
    "she", "him", "her", "his", "its", "our", "they", "them", "their", "then", "than",
    "when", "where", "what", "who", "how", "why", "all", "one", "two", "out", "into",
    "over", "about", "after", "before", "very", "just", "also", "more", "some", "any",
    "there", "here", "been", "being", "did", "does", "done", "got", "get", "said", "says",
    "les", "des", "une", "est", "dans", "pour", "sur", "pas", "plus", "avec", "tout",
    "fait", "mais", "qui", "que", "par", "son", "ses", "leur", "aux", "nous", "vous", "ils",
    "los", "las", "una", "uno", "con", "por", "para", "del", "como", "pero", "mas", "sin",
    "sobre", "sus", "nos", "dos", "com", "nao", "uma", "das", "gli", "che", "non", "per",
    "sono", "alla", "dello", "della", "der", "die", "das", "und", "ist", "ein", "eine",
    "fur", "mit", "von", "den", "dem", "nicht", "auch", "sich", "auf", "aus", "bei",
    "nach", "wie", "aber", "als", "bir", "ile", "icin", "gibi", "daha", "cok", "ama",
    "var", "yok", "bu", "ve",
    "في", "من", "على", "إلى", "الى", "عن", "مع", "هذا", "هذه", "ذلك", "تلك", "التي", "الذي",
    "كان", "كانت", "أن", "ان", "إن", "لا", "ما", "هو", "هي", "هم", "ثم", "أو", "او", "قد",
    "كل", "بين", "عند", "بعد", "قبل", "حتى", "إذا", "اذا", "لكن", "بل", "لم", "لن",
  ]);

  const hashStoryQuizSeed = (seed: string): number => {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h >>> 0);
  };

  app.get("/api/story-quiz/:id", async (req, res) => {
    const lang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
    const uiLang = getRequestUiLang(req);
    const storyId = req.params.id;
    const cacheKey = `v3|${lang}|${uiLang}|${storyId}`;
    res.setHeader("Vary", "X-UI-Lang");

    const cachedQuiz = storyQuizCache.get(cacheKey);
    if (cachedQuiz) {
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.json(cachedQuiz);
      return;
    }

    const story = storiesById.get(storyId);
    if (!story) {
      res.status(404).json({ error: "القصة غير موجودة" });
      return;
    }

    const basePayload = isTargetForeignLang(lang)
      ? await localizeStoryFull(story, lang)
      : enrichStoryPronForEnglish(
          isBritishLang(lang) ? convertStoryFullToBritish(story) : story,
          englishDictHelper,
        );
    const fullStory = await localizeStoryFullForUiLang(basePayload, story, lang, uiLang);

    const targetLines: string[] = Array.isArray(fullStory.version?.lines)
      ? fullStory.version.lines
      : [];
    const arabicLines: string[] = Array.isArray(fullStory.arabic?.lines)
      ? fullStory.arabic.lines
      : [];
    const pronLines: string[] = Array.isArray(fullStory.version?.pron)
      ? fullStory.version.pron
      : [];

    // 1. Split paragraph lines into concise SINGLE sentences (never full paragraphs!)
    const splitSentences = (text: string): string[] =>
      text
        .replace(/\s+/g, " ")
        .trim()
        .split(/(?<=[.!?؟。！？][”"»')\]}]*)\s*|(?<=[。！？])/u)
        .map((s) => s.trim())
        .filter((s) => s.length >= 6);

    const allShortSentences: Array<{ target: string; arabic: string; pron: string }> = [];
    const seenSent = new Set<string>();
    const minLen = Math.min(targetLines.length, arabicLines.length);
    for (let i = 0; i < minLen; i++) {
      const tPara = String(targetLines[i] ?? "").replace(/\s+/g, " ").trim();
      const aPara = String(arabicLines[i] ?? "").replace(/\s+/g, " ").trim();
      const pPara = String(pronLines[i] ?? "").replace(/\s+/g, " ").trim();
      if (!tPara || !aPara) continue;

      const tSents = splitSentences(tPara);
      const aSents = splitSentences(aPara);
      const pSents = pPara ? splitSentences(pPara) : [];

      if (tSents.length >= 2 && aSents.length >= 2) {
        const pairCount = Math.min(tSents.length, aSents.length);
        for (let k = 0; k < pairCount; k++) {
          const ts = tSents[k];
          const as = aSents[k];
          const ps = pSents[k] ?? "";
          if (!ts || !as || ts.length > 105 || as.length < 3 || as.length > 140) continue;
          const skey = ts.toLowerCase();
          if (seenSent.has(skey)) continue;
          seenSent.add(skey);
          allShortSentences.push({ target: ts, arabic: as, pron: ps });
        }
      } else if (tPara.length <= 105 && aPara.length >= 3 && aPara.length <= 140) {
        const skey = tPara.toLowerCase();
        if (!seenSent.has(skey)) {
          seenSent.add(skey);
          allShortSentences.push({ target: tPara, arabic: aPara, pron: pPara });
        }
      }
    }

    const sentences = allShortSentences.slice(0, 12);

    // 2. Extract ranked unique word candidates
    const baseLang = lang.split("-")[0] || "en";
    const isCjkOrThai =
      baseLang === "ja" || baseLang === "zh" || baseLang === "yue" || baseLang === "th";
    const freq = new Map<
      string,
      { word: string; context: string; contextArabic: string; count: number; score: number }
    >();

    // Helper: pick up to 2 short, clear example sentences containing `word`
    const pickShortExamples = (
      word: string,
      maxExamples = 2,
    ): Array<{ target: string; arabic: string }> => {
      const needle = word.trim().toLowerCase();
      if (!needle) return [];
      const out: Array<{ target: string; arabic: string }> = [];
      const used = new Set<string>();

      for (const s of allShortSentences) {
        if (out.length >= maxExamples) break;
        if (s.target.toLowerCase().includes(needle) && !used.has(s.target)) {
          used.add(s.target);
          out.push({ target: s.target, arabic: s.arabic });
        }
      }

      // For English, fill remaining example slots with real short sentences from rawSentences
      if (out.length < maxExamples && !isTargetForeignLang(lang)) {
        const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp(`\\b${escaped}\\b`, "i");
        for (let i = 0; i < rawSentences.length && out.length < maxExamples; i++) {
          const rs = rawSentences[i];
          const t = String(rs?.text ?? "").trim();
          const a = String(rs?.meaning ?? "").trim();
          if (!t || !a || t.length > 82 || a.length > 105 || used.has(t)) continue;
          if (re.test(t)) {
            used.add(t);
            out.push({ target: t, arabic: a });
          }
        }
      }

      // If still fewer than 1, try matching shorter stem inside story's short sentences
      if (out.length === 0 && needle.length >= 4) {
        const stem = needle.slice(0, Math.max(3, needle.length - 1));
        for (const s of allShortSentences) {
          if (out.length >= 1) break;
          if (s.target.toLowerCase().includes(stem)) {
            out.push({ target: s.target, arabic: s.arabic });
          }
        }
      }

      return out;
    };

    const registerToken = (rawToken: string) => {
      const cleaned = rawToken
        .replace(
          /^[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+|[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+$/g,
          "",
        )
        .trim();
      if (!cleaned || /^\d+$/.test(cleaned)) return;
      const minChars = isCjkOrThai ? 2 : 3;
      if (Array.from(cleaned).length < minChars) return;
      const lower = cleaned.toLowerCase();
      if (STORY_QUIZ_STOPWORDS.has(lower)) return;
      if (baseLang !== "ar" && /^[\u0600-\u06FF]+$/.test(cleaned)) return;
      if (cleaned.length > 26) return;

      const existing = freq.get(lower);
      if (existing) {
        existing.count += 1;
        existing.score += 1;
      } else {
        const lenBonus = Math.min(3, Math.max(0, (Array.from(cleaned).length - 4) * 0.35));
        const ex = pickShortExamples(cleaned, 1)[0];
        freq.set(lower, {
          word: cleaned,
          context: ex?.target ?? "",
          contextArabic: ex?.arabic ?? "",
          count: 1,
          score: 2 + lenBonus,
        });
      }
    };

    for (let idx = 0; idx < targetLines.length; idx++) {
      const cleanLine = String(targetLines[idx] ?? "").replace(/\s+/g, " ").trim();
      if (!cleanLine) continue;
      if (isCjkOrThai && typeof Intl !== "undefined" && "Segmenter" in Intl) {
        const Seg = Intl.Segmenter as unknown as new (
          locale: string,
          opts: { granularity: string },
        ) => { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> };
        const segLocale =
          baseLang === "zh" || baseLang === "yue" ? "zh-CN" : baseLang === "th" ? "th" : "ja";
        for (const seg of new Seg(segLocale, { granularity: "word" }).segment(cleanLine)) {
          if (seg.isWordLike) registerToken(seg.segment);
        }
      } else {
        for (const p of cleanLine.split(/[\s/—–-]+/)) {
          registerToken(p);
        }
      }
    }

    const candidates = Array.from(freq.values())
      .sort((a, b) => b.score - a.score || b.count - a.count)
      .slice(0, 80);

    // 3. Build instant in-memory dictionary lookup map for the target language
    const foreignDictMap = new Map<string, { pron: string; meaning: string }>();
    let foreignWordsList: WordTuple[] = [];
    if (isTargetForeignLang(lang)) {
      try {
        foreignWordsList = await getLocalizedWords(rawWords, lang);
        for (const row of foreignWordsList) {
          const head = String(row[0] ?? "").trim();
          const lower = head.toLowerCase();
          const meaning = String(row[2] ?? "").trim();
          if (lower && meaning && !foreignDictMap.has(lower)) {
            foreignDictMap.set(lower, {
              pron: String(row[1] ?? "").trim(),
              meaning,
            });
          }
        }
      } catch {
        // continue gracefully
      }
    }

    const resolvedWords: Array<{
      word: string;
      meaning: string;
      pron: string;
      context: string;
      contextArabic: string;
      examples: Array<{ target: string; arabic: string }>;
    }> = [];
    const usedWordLower = new Set<string>();
    const missingCandidates: typeof candidates = [];

    const isArabicUi = uiLang === "ar" || uiLang.startsWith("ar-");

    for (const c of candidates) {
      if (resolvedWords.length >= 30) break;
      const lower = c.word.toLowerCase();
      if (usedWordLower.has(lower)) continue;

      if (isArabicUi) {
        if (!isTargetForeignLang(lang)) {
          const hit = englishDictHelper.lookup(c.word);
          if (hit && hit.meaning && hit.meaning.toLowerCase() !== lower) {
            usedWordLower.add(lower);
            const exs = pickShortExamples(c.word, 2);
            resolvedWords.push({
              word: c.word,
              meaning: hit.meaning,
              pron: hit.pron || englishDictHelper.pronounceWord(c.word),
              context: exs[0]?.target ?? "",
              contextArabic: exs[0]?.arabic ?? "",
              examples: exs,
            });
            continue;
          }
        } else {
          const fHit = foreignDictMap.get(lower);
          if (fHit && fHit.meaning && fHit.meaning.toLowerCase() !== lower) {
            usedWordLower.add(lower);
            const exs = pickShortExamples(c.word, 2);
            resolvedWords.push({
              word: c.word,
              meaning: fHit.meaning,
              pron: fHit.pron,
              context: exs[0]?.target ?? "",
              contextArabic: exs[0]?.arabic ?? "",
              examples: exs,
            });
            continue;
          }
        }
      }
      missingCandidates.push(c);
    }

    // 4. Fast bounded parallel fallback lookup only for still-needed words (strict 2.4s cap)
    const needCount = 30 - resolvedWords.length;
    if (needCount > 0 && missingCandidates.length > 0) {
      const toLookup = missingCandidates.slice(0, Math.min(needCount + 8, 36));
      const lookupWithCap = async (c: (typeof candidates)[number]) => {
        const resPromise = lookupStoryWord({
          word: c.word,
          lang,
          uiLang,
          context: c.context,
          enHelper: englishDictHelper,
          getForeignWords: (targetLang) => getLocalizedWords(rawWords, targetLang),
        }).then((r) => ({ c, r }));
        const timeoutPromise = new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), 2400),
        );
        return Promise.race([resPromise, timeoutPromise]).catch(() => null);
      };

      const settled = await Promise.all(toLookup.map(lookupWithCap));
      for (const item of settled) {
        if (resolvedWords.length >= 30) break;
        if (!item) continue;
        const meaning = (item.r.meaning || "").trim();
        const lower = item.c.word.toLowerCase();
        if (
          !meaning ||
          meaning.toLowerCase() === lower ||
          meaning === "كلمة سياقية" ||
          usedWordLower.has(lower)
        ) {
          continue;
        }
        usedWordLower.add(lower);
        const exs = pickShortExamples(item.c.word, 2);
        resolvedWords.push({
          word: item.c.word,
          meaning,
          pron: item.r.pron || "",
          context: exs[0]?.target ?? "",
          contextArabic: exs[0]?.arabic ?? "",
          examples: exs,
        });
      }
    }

    // 5. If a very short story still has fewer than 30 words, top up with distinct level-matched words seeded per story
    if (resolvedWords.length < 30) {
      const pool: WordTuple[] = isTargetForeignLang(lang) ? foreignWordsList : rawWords;
      const targetLevel = Number(fullStory.level ?? 0) || 0;
      const minChars = isCjkOrThai ? 2 : 3;
      const levelRows = pool.filter((row) => Number(row?.[3]) === targetLevel);
      const poolsToTry = levelRows.length >= 40 ? [levelRows, pool] : [pool];
      const seed = hashStoryQuizSeed(`${storyId}:${lang}`);
      for (const activePool of poolsToTry) {
        if (!activePool.length || resolvedWords.length >= 30) continue;
        const startOffset = seed % activePool.length;
        const stride = activePool.length > 7 ? 7 : 1;
        let idx = startOffset;
        for (let step = 0; step < activePool.length && resolvedWords.length < 30; step++) {
          const row = activePool[idx];
          idx = (idx + stride) % activePool.length;
          const w = String(row?.[0] ?? "").trim();
          const pron = String(row?.[1] ?? "").trim();
          const meaning = String(row?.[2] ?? "").trim();
          const lower = w.toLowerCase();
          if (
            !w ||
            !meaning ||
            usedWordLower.has(lower) ||
            meaning.toLowerCase() === lower ||
            STORY_QUIZ_STOPWORDS.has(lower) ||
            Array.from(w).length < minChars
          ) {
            continue;
          }
          usedWordLower.add(lower);
          const exs = pickShortExamples(w, 2);
          resolvedWords.push({
            word: w,
            meaning,
            pron,
            context: exs[0]?.target ?? "",
            contextArabic: exs[0]?.arabic ?? "",
            examples: exs,
          });
        }
      }
    }

    const payload = {
      storyId,
      title: String(fullStory.version?.title ?? ""),
      arabicTitle: String(fullStory.arabic?.title ?? ""),
      level: fullStory.level ?? 0,
      words: resolvedWords.slice(0, 30),
      sentences,
    };

    if (resolvedWords.length >= 10) {
      if (storyQuizCache.size >= 160) {
        const oldest = storyQuizCache.keys().next().value;
        if (oldest) storyQuizCache.delete(oldest);
      }
      storyQuizCache.set(cacheKey, payload);
    }

    res.setHeader("Cache-Control", "public, max-age=1800");
    res.json(payload);
  });

  app.get("/api/story-cover/:id", (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const cleanId = req.params.id.replace(/\.svg$/i, "");
    const summary = rawStories.list.find((s) => s.id === cleanId);
    const full = storiesById.get(cleanId);
    const baseTitle = summary?.title ?? full?.version.title ?? `Story ${cleanId}`;
    const title = isTargetForeignLang(lang)
      ? getCachedLocalizedStoryTitle(cleanId, baseTitle, lang)
      : isBritishLang(lang)
        ? convertStorySummaryToBritish({ title: baseTitle }).title
        : baseTitle;
    const localizedArTitle =
      uiLang === "ar"
        ? summary?.arabicTitle
        : getLocalizedStoryCoverTitle(cleanId, baseTitle, summary?.arabicTitle, uiLang);
    const level = summary?.level ?? full?.level ?? 0;
    const svg = renderStoryCoverSvg({
      id: cleanId,
      level,
      title,
      arabicTitle: localizedArTitle,
    });
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.setHeader("Vary", "X-UI-Lang");
    res.send(svg);
  });

  app.get("/api/illustrated-stories", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang =
      typeof req.query.uiLang === "string" && req.query.uiLang.trim()
        ? req.query.uiLang.trim()
        : getRequestUiLang(req);
    const level = String(req.query.level ?? "all");
    const search = String(req.query.search ?? "");
    res.setHeader("Vary", "X-UI-Lang");
    res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=86400");
    try {
      const payload = await listIllustratedStories({
        level,
        search,
        lang,
        uiLang,
      });
      res.json(payload);
    } catch {
      res.status(500).json({ error: "تعذر تحميل القصص المصورة" });
    }
  });

  app.get("/api/illustrated-stories/:id", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang =
      typeof req.query.uiLang === "string" && req.query.uiLang.trim()
        ? req.query.uiLang.trim()
        : getRequestUiLang(req);
    res.setHeader("Vary", "X-UI-Lang");
    res.setHeader("Cache-Control", "public, max-age=600, stale-while-revalidate=86400");
    try {
      const story = await getIllustratedStoryDetail({
        id: req.params.id,
        lang,
        uiLang,
        englishDictHelper,
      });
      if (!story) {
        res.status(404).json({ error: "القصة المصورة غير موجودة" });
        return;
      }
      res.json(story);
    } catch {
      res.status(500).json({ error: "تعذر تحميل تفاصيل القصة المصورة" });
    }
  });

  app.get(["/download-app.zip", "/api/download-app-zip"], async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      recordSecurityEvent({
        type: "ADMIN_AUTH_DENIED",
        severity: "high",
        ip: getClientIpAddress(req),
        path: req.originalUrl,
      });
      res.status(403).json({ error: "صلاحية تصدير الحزمة حصرية لمطوّر التطبيق فقط." });
      return;
    }
    try {
      const zipPath = await ensureAppZipArchive(__dirname);
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", 'attachment; filename="nearfa-app.zip"');
      res.setHeader("Cache-Control", "no-store");
      res.sendFile(zipPath);
    } catch {
      res.status(500).json({ error: "تعذر إنشاء ملف الضغط ZIP" });
    }
  });

  const enSentenceSearchCache = new Map<string, PrecomputedSearchFields>();

  app.get("/api/sentences", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const level = Number(req.query.level ?? -1);
    const search = String(req.query.search ?? "").trim();
    const sortParam = String(req.query.sort ?? "");
    const sortMode =
      sortParam === "shortest" || sortParam === "default" || sortParam === "relevance"
        ? sortParam
        : search
          ? "relevance"
          : "default";
    const mode = req.query.mode === "exact" ? "exact" : "smart";
    const page = Math.max(0, Number(req.query.page ?? 0) || 0);
    const pageSize = 12;
    res.setHeader("Vary", "X-UI-Lang");

    if (isTargetForeignLang(lang)) {
      const payload = await localizeSentencesResponse(
        rawSentences,
        { level, search, page, pageSize, levels: sentenceLevelCounts, sort: sortMode, mode },
        lang,
      );
      res.json({
        ...payload,
        items: await localizeSentencesForUiLang(payload.items, rawSentenceTextById, lang, uiLang),
      });
      return;
    }

    let pool = isBritishLang(lang) ? britishSentencesCache : rawSentences;
    if (level >= 0 && level <= 5) {
      pool = pool.filter((s) => s.level === level);
    }

    const parsedQ = parseSearchQuery(search);
    if (parsedQ.raw) {
      const scored: Array<{ rec: (typeof pool)[number]; score: number }> = [];
      const exactOnly = mode === "exact";
      for (const s of pool) {
        const cacheKey = `${isBritishLang(lang) ? "uk" : "en"}:${s.id}`;
        let fields = enSentenceSearchCache.get(cacheKey);
        if (!fields) {
          fields = precomputeSearchFields({
            target: s.text,
            meaning: s.meaning,
            pron: s.pron,
            id: s.id,
          });
          if (enSentenceSearchCache.size > 40000) enSentenceSearchCache.clear();
          enSentenceSearchCache.set(cacheKey, fields);
        }
        const hit = scoreSearchCandidate(fields, parsedQ, {
          fuzzy: !exactOnly,
          exactOnly,
        });
        if (hit.score > 0) {
          scored.push({ rec: s, score: hit.score });
        }
      }
      if (sortMode === "shortest") {
        scored.sort((a, b) => a.rec.text.length - b.rec.text.length || b.score - a.score || a.rec.id - b.rec.id);
      } else if (sortMode === "relevance") {
        scored.sort((a, b) => b.score - a.score || a.rec.text.length - b.rec.text.length || a.rec.id - b.rec.id);
      }
      pool = scored.map((item) => item.rec);
    } else if (sortMode === "shortest") {
      pool = [...pool].sort((a, b) => a.text.length - b.text.length || a.id - b.id);
    }

    const total = pool.length;
    const rawItems = pool.slice(page * pageSize, (page + 1) * pageSize);
    const items = await localizeSentencesForUiLang(rawItems, rawSentenceTextById, lang, uiLang);

    res.json({
      items,
      total,
      count: rawSentences.length,
      levels: sentenceLevelCounts,
    });
  });

  const dailyPhrasesPageCache = new Map<
    string,
    {
      lang: string;
      categories: typeof DAILY_PHRASE_CATEGORIES;
      numbers: Array<{ num: string; text: string; ar: string }>;
      counts: Record<string, number>;
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
      items: Array<{
        id: string;
        cat: string;
        text: string;
        ar: string;
        pron: string;
        urgent?: boolean;
      }>;
    }
  >();

  const dailyNumbersCache = new Map<string, Array<{ num: string; text: string; ar: string }>>();

  app.get("/api/daily-phrases", async (req, res) => {
    try {
      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const cat = String(req.query.cat ?? "all").trim().toLowerCase() || "all";
      const search = String(req.query.search ?? "").trim().toLowerCase();
      const favsRaw = String(req.query.favs ?? "").trim();
      const hasPageParam = req.query.page !== undefined;
      const pageParam = Math.max(0, Number.parseInt(String(req.query.page ?? "0"), 10) || 0);
      const pageSizeParam = Math.min(100, Math.max(12, Number.parseInt(String(req.query.pageSize ?? "36"), 10) || 36));

      const pool = getExpandedDailyPhrases(rawSentences);
      const favSet = favsRaw ? new Set(favsRaw.split(",").filter(Boolean)) : new Set<string>();

      const counts: Record<string, number> = { all: pool.length };
      for (const c of DAILY_PHRASE_CATEGORIES) counts[c.id] = 0;
      for (const p of pool) {
        counts[p.cat] = (counts[p.cat] ?? 0) + 1;
      }

      const filtered = pool.filter((p) => {
        if (cat === "favorites") {
          if (!favSet.has(p.id)) return false;
        } else if (cat !== "all" && p.cat !== cat) {
          return false;
        }
        if (search) {
          return (
            p.en.toLowerCase().includes(search) ||
            p.ar.toLowerCase().includes(search) ||
            p.pronAr.toLowerCase().includes(search)
          );
        }
        return true;
      });

      const effectivePageSize =
        !hasPageParam && !isTargetForeignLang(rawLang) && !search && cat === "all"
          ? filtered.length
          : pageSizeParam;
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / Math.max(1, effectivePageSize)));
      const safePage = Math.min(pageParam, totalPages - 1);
      const start = safePage * effectivePageSize;
      const slice = filtered.slice(start, start + effectivePageSize);

      const cacheKey = `${rawLang}|${cat}|${search}|${safePage}|${effectivePageSize}|${favsRaw}`;
      const cached = dailyPhrasesPageCache.get(cacheKey);
      if (cached) {
        res.setHeader("Cache-Control", "public, max-age=300");
        res.json(cached);
        return;
      }

      if (rawLang === "ar") {
        const payload = {
          lang: "ar",
          categories: DAILY_PHRASE_CATEGORIES,
          numbers: DAILY_QUICK_NUMBERS.map((n) => ({ num: n.num, text: n.ar, ar: n.en })),
          counts,
          page: safePage,
          pageSize: effectivePageSize,
          total,
          totalPages,
          items: slice.map((p) => ({
            id: p.id,
            cat: p.cat,
            text: p.ar,
            ar: p.en,
            pron: "",
            urgent: p.urgent,
          })),
        };
        if (dailyPhrasesPageCache.size > 60) dailyPhrasesPageCache.clear();
        dailyPhrasesPageCache.set(cacheKey, payload);
        res.setHeader("Cache-Control", "public, max-age=300");
        res.json(payload);
        return;
      }

      if (isTargetForeignLang(rawLang)) {
        let localizedNumbers = dailyNumbersCache.get(rawLang);
        const inputs = [...slice.map((p) => p.en)];
        if (!localizedNumbers) {
          inputs.push(...DAILY_QUICK_NUMBERS.map((n) => n.en));
        }

        const translatedMap = await translateUniqueStrings(inputs, rawLang, {
          chunkSize: 36,
          concurrency: 6,
        });

        if (!localizedNumbers) {
          localizedNumbers = DAILY_QUICK_NUMBERS.map((n) => {
            const hit = translatedMap.get(n.en);
            return {
              num: n.num,
              text: hit?.text?.trim() || n.en,
              ar: n.ar,
            };
          });
          dailyNumbersCache.set(rawLang, localizedNumbers);
        }

        const payload = {
          lang: rawLang,
          categories: DAILY_PHRASE_CATEGORIES,
          numbers: localizedNumbers,
          counts,
          page: safePage,
          pageSize: effectivePageSize,
          total,
          totalPages,
          items: slice.map((p) => {
            const hit = translatedMap.get(p.en);
            return {
              id: p.id,
              cat: p.cat,
              text: hit?.text?.trim() || p.en,
              ar: p.ar,
              pron: hit?.pron?.trim() || "",
              urgent: p.urgent,
            };
          }),
        };
        if (dailyPhrasesPageCache.size > 60) dailyPhrasesPageCache.clear();
        dailyPhrasesPageCache.set(cacheKey, payload);
        res.setHeader("Cache-Control", "public, max-age=300");
        res.json(payload);
        return;
      }

      const british = isBritishLang(rawLang);
      const payload = {
        lang: british ? "en-gb" : "en",
        categories: DAILY_PHRASE_CATEGORIES,
        numbers: DAILY_QUICK_NUMBERS.map((n) => ({ num: n.num, text: n.en, ar: n.ar })),
        counts,
        page: safePage,
        pageSize: effectivePageSize,
        total,
        totalPages,
        items: slice.map((p) => {
          const text = british
            ? convertSentenceToBritish({ id: 0, text: p.en, meaning: p.ar, pron: p.pronAr, level: 0 }).text
            : p.en;
          return {
            id: p.id,
            cat: p.cat,
            text,
            ar: p.ar,
            pron: p.pronAr,
            urgent: p.urgent,
          };
        }),
      };
      if (dailyPhrasesPageCache.size > 60) dailyPhrasesPageCache.clear();
      dailyPhrasesPageCache.set(cacheKey, payload);
      res.setHeader("Cache-Control", "public, max-age=300");
      res.json(payload);
    } catch (error) {
      console.error("daily-phrases error:", error);
      res.status(500).json({ error: "تعذّر تحميل الجمل اليومية" });
    }
  });

  const confusablesResponseCache = new Map<
    string,
    {
      lang: string;
      categories: Array<{ id: "all" | "meaning" | "sound" | "traps" | "grammar"; labelAr: string }>;
      items: ConfusableEntry[];
      total: number;
      quizCount: number;
    }
  >();

  const CONFUSABLE_CATEGORIES: Array<{
    id: "all" | "meaning" | "sound" | "traps" | "grammar";
    labelAr: string;
  }> = [
    { id: "all", labelAr: "الكل" },
    { id: "meaning", labelAr: "فروقات المعنى" },
    { id: "sound", labelAr: "النطق والإملاء" },
    { id: "traps", labelAr: "فخاخ شائعة" },
    { id: "grammar", labelAr: "القواعد وحروف الجر" },
  ];

  app.get("/api/confusables", async (req, res) => {
    try {
      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const cached = confusablesResponseCache.get(rawLang);
      if (cached) {
        res.setHeader("Cache-Control", "public, max-age=300");
        res.json(cached);
        return;
      }

      const baseLang = rawLang.split("-")[0];
      let items: ConfusableEntry[] = [];

      if (rawLang === "en" || rawLang === "en-gb") {
        const british = isBritishLang(rawLang);
        const baseList = british
          ? [...EN_GB_EXTRA_CONFUSABLES, ...ENGLISH_CONFUSABLES]
          : ENGLISH_CONFUSABLES;
        items = british
          ? baseList.map((entry) => ({
              ...entry,
              sides: entry.sides.map((s) => ({
                ...s,
                example: convertSentenceToBritish({
                  id: 0,
                  text: s.example,
                  meaning: s.exampleAr,
                  pron: s.pronAr,
                  level: 0,
                }).text,
              })),
            }))
          : baseList;
      } else if (rawLang === "ar") {
        items = NATIVE_LANG_CONFUSABLES.ar ?? [];
      } else if (isTargetForeignLang(rawLang)) {
        const nativeItems =
          NATIVE_LANG_CONFUSABLES[rawLang] ?? NATIVE_LANG_CONFUSABLES[baseLang] ?? [];

        const universalSeeds = ENGLISH_CONFUSABLES.filter((e) =>
          UNIVERSAL_SEMANTIC_IDS.includes(e.id),
        );
        const stringsToTranslate: string[] = [];
        for (const entry of universalSeeds) {
          for (const side of entry.sides) {
            const cleanWord = side.word.replace(/\s*\([^)]*\)/g, "").trim();
            stringsToTranslate.push(cleanWord, side.example);
          }
        }

        let universalItems: ConfusableEntry[] = [];
        if (stringsToTranslate.length > 0) {
          const translatedMap = await translateUniqueStrings(stringsToTranslate, rawLang, {
            chunkSize: 36,
            concurrency: 5,
          });
          for (const entry of universalSeeds) {
            const mappedSides = entry.sides.map((side) => {
              const cleanWord = side.word.replace(/\s*\([^)]*\)/g, "").trim();
              const wHit = translatedMap.get(cleanWord);
              const exHit = translatedMap.get(side.example);
              return {
                word: wHit?.text?.trim() || cleanWord,
                pronAr: wHit?.pron?.trim() || "",
                meaningAr: side.meaningAr,
                example: exHit?.text?.trim() || side.example,
                exampleAr: side.exampleAr,
              };
            });
            const uniqueWords = new Set(
              mappedSides.map((s) => s.word.toLowerCase().replace(/\s+/g, " ").trim()),
            );
            if (uniqueWords.size < mappedSides.length) continue;
            universalItems.push({
              id: `${rawLang}-${entry.id}`,
              cat: entry.cat,
              title: mappedSides.map((s) => s.word).join(" vs "),
              ruleAr: entry.ruleAr,
              sides: mappedSides,
            });
          }
        }
        items = [...nativeItems, ...universalItems];
      } else {
        items = ENGLISH_CONFUSABLES;
      }

      const payload = {
        lang: rawLang,
        categories: CONFUSABLE_CATEGORIES,
        items,
        total: items.length,
        quizCount: items.filter((i) => Boolean(i.quiz)).length,
      };
      if (confusablesResponseCache.size > 24) confusablesResponseCache.clear();
      confusablesResponseCache.set(rawLang, payload);
      res.setHeader("Cache-Control", "public, max-age=300");
      res.json(payload);
    } catch (error) {
      console.error("confusables error:", error);
      res.status(500).json({ error: "تعذّر تحميل قاموس المتشابهات" });
    }
  });

  app.get("/api/verbs-lab", async (req, res) => {
    try {
      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const payload = await getVerbsLabPayload(rawLang);
      res.setHeader("Cache-Control", "public, max-age=300");
      res.json(payload);
    } catch (error) {
      console.error("verbs-lab error:", error);
      res.status(500).json({ error: "تعذّر تحميل مختبر الأفعال والأزمنة" });
    }
  });

  type DictationPhraseItem = {
    id: string;
    cat: string;
    text: string;
    ar: string;
    pron: string;
  };

  const DICTATION_CATEGORIES = [
    ...DAILY_PHRASE_CATEGORIES,
    { id: "everyday_short", labelAr: "جمل يومية قصيرة" },
    { id: "everyday_general", labelAr: "محادثات منوعة" },
  ];

  const DICTATION_TARGET_TOTAL = 1000;
  const DICTATION_BATCH_SIZE = 250;

  let cachedDictationSeedPool: DictationPhraseItem[] | null = null;
  function getDictationSeedPool(): DictationPhraseItem[] {
    if (cachedDictationSeedPool) return cachedDictationSeedPool;
    const seen = new Set<string>();
    const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");

    const pool: DictationPhraseItem[] = [];
    for (const p of DAILY_PHRASES_SEED) {
      const k = norm(p.en);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      pool.push({
        id: `dp-${p.id}`,
        cat: p.cat,
        text: p.en,
        ar: p.ar,
        pron: p.pronAr,
      });
    }

    const candidates = [...rawSentences]
      .filter((s) => {
        const t = s.text?.trim() ?? "";
        const m = s.meaning?.trim() ?? "";
        if (!t || m.length < 3 || t.length < 10 || t.length > 68) return false;
        if (!/^[A-Z][A-Za-z0-9\s,'?.!-]+[.?!]$/.test(t)) return false;
        const wc = t.split(/\s+/).length;
        return wc >= 3 && wc <= 9;
      })
      .sort((a, b) => a.level - b.level || a.id - b.id);

    const shortBucket: DictationPhraseItem[] = [];
    const generalBucket: DictationPhraseItem[] = [];

    for (const s of candidates) {
      if (pool.length + shortBucket.length + generalBucket.length >= DICTATION_TARGET_TOTAL + 200) {
        break;
      }
      const t = s.text.trim();
      const k = norm(t);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      const wc = t.split(/\s+/).length;
      if (wc <= 5 && shortBucket.length < 400) {
        shortBucket.push({
          id: `rs-${s.id}`,
          cat: "everyday_short",
          text: t,
          ar: s.meaning.trim(),
          pron: s.pron?.trim() || "",
        });
      } else if (wc >= 6 && generalBucket.length < 420) {
        generalBucket.push({
          id: `rs-${s.id}`,
          cat: "everyday_general",
          text: t,
          ar: s.meaning.trim(),
          pron: s.pron?.trim() || "",
        });
      }
    }

    const needed = Math.max(0, DICTATION_TARGET_TOTAL - pool.length);
    const extras = [...shortBucket, ...generalBucket].slice(0, needed);
    cachedDictationSeedPool = [...pool, ...extras];
    return cachedDictationSeedPool;
  }

  const dictationEnCache = new Map<string, DictationPhraseItem[]>();
  const dictationForeignBatchCache = new Map<string, DictationPhraseItem[]>();

  app.get("/api/dictation-phrases", async (req, res) => {
    try {
      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const batchParam = String(req.query.batch ?? "").trim().toLowerCase();
      const basePool = getDictationSeedPool();
      const totalAll = basePool.length;
      const totalBatches = Math.max(1, Math.ceil(totalAll / DICTATION_BATCH_SIZE));

      if (rawLang === "ar") {
        const arItems = basePool.map((p) => ({
          id: p.id,
          cat: p.cat,
          text: p.ar,
          ar: p.text,
          pron: "",
        }));
        res.setHeader("Cache-Control", "public, max-age=300");
        res.json({
          lang: "ar",
          categories: DICTATION_CATEGORIES,
          items: arItems,
          totalAll,
          batch: 0,
          totalBatches: 1,
        });
        return;
      }

      if (isTargetForeignLang(rawLang)) {
        const batchIdx =
          batchParam === "" || batchParam === "0"
            ? 0
            : Math.min(totalBatches - 1, Math.max(0, Number.parseInt(batchParam, 10) || 0));
        const cacheKey = `${rawLang}:b${batchIdx}`;
        let items = dictationForeignBatchCache.get(cacheKey);

        if (!items) {
          const slice = basePool.slice(
            batchIdx * DICTATION_BATCH_SIZE,
            (batchIdx + 1) * DICTATION_BATCH_SIZE,
          );
          const translatedMap = await translateUniqueStrings(
            slice.map((s) => s.text),
            rawLang,
            { chunkSize: 40, concurrency: 5 },
          );
          items = slice.map((p) => {
            const hit = translatedMap.get(p.text);
            return {
              id: p.id,
              cat: p.cat,
              text: hit?.text?.trim() || p.text,
              ar: p.ar,
              pron: hit?.pron?.trim() || "",
            };
          });
          if (dictationForeignBatchCache.size > 60) dictationForeignBatchCache.clear();
          dictationForeignBatchCache.set(cacheKey, items);
        }

        res.setHeader("Cache-Control", "public, max-age=300");
        res.json({
          lang: rawLang,
          categories: DICTATION_CATEGORIES,
          items,
          totalAll,
          batch: batchIdx,
          totalBatches,
        });
        return;
      }

      const british = isBritishLang(rawLang);
      const enKey = british ? "en-gb" : "en";
      let items = dictationEnCache.get(enKey);
      if (!items) {
        items = british
          ? basePool.map((p) => ({
              ...p,
              text: convertSentenceToBritish({
                id: 0,
                text: p.text,
                meaning: p.ar,
                pron: p.pron,
                level: 0,
              }).text,
            }))
          : basePool;
        dictationEnCache.set(enKey, items);
      }

      res.setHeader("Cache-Control", "public, max-age=300");
      res.json({
        lang: enKey,
        categories: DICTATION_CATEGORIES,
        items,
        totalAll,
        batch: 0,
        totalBatches: 1,
      });
    } catch (error) {
      console.error("dictation-phrases error:", error);
      res.status(500).json({ error: "تعذّر تحميل جمل الإملاء" });
    }
  });

  // =========================================================================
  // PLACES VOCABULARY & SENTENCES ATLAS (/api/places)
  // 20 real-world places, 84 sub-zones, 12,900+ words & ~6,000 sentences
  // =========================================================================
  interface PlaceZoneMeta {
    id: string;
    labelAr: string;
    wordCount: number;
    sentenceCount: number;
  }
  interface PlaceRecord {
    id: string;
    nameAr: string;
    shortAr: string;
    icon: string;
    zones: PlaceZoneMeta[];
    words: [string, string, string, string][]; // [word, pronAr, meaningAr, zoneId]
    sentences: [string, string, string][]; // [en, ar, zoneId]
  }
  interface PlacesDataset {
    version: number;
    totalWords: number;
    totalSentences: number;
    places: PlaceRecord[];
  }

  let cachedPlacesDataset: PlacesDataset | null = null;
  let cachedPlacesById: Map<string, PlaceRecord> | null = null;

  function getPlacesDataset(): PlacesDataset {
    if (!cachedPlacesDataset) {
      const loaded = readStartupJsonOrFallback<PlacesDataset | null>(
        "places-vocab",
        path.join(__dirname, "data/places-vocab.json"),
        null,
      );
      const ds: PlacesDataset = loaded ?? {
        version: 1,
        totalWords: 0,
        totalSentences: 0,
        places: [],
      };
      if (loaded) {
        cachedPlacesDataset = ds;
        cachedPlacesById = new Map(ds.places.map((p) => [p.id, p]));
      } else {
        cachedPlacesById = new Map();
        return ds;
      }
    }
    return cachedPlacesDataset;
  }

  const placesForeignPageCache = new Map<string, unknown>();

  app.get("/api/places", (_req, res) => {
    try {
      const ds = getPlacesDataset();
      res.setHeader("Cache-Control", "public, max-age=600");
      res.json({
        totalWords: ds.totalWords,
        totalSentences: ds.totalSentences,
        places: ds.places.map((p) => ({
          id: p.id,
          nameAr: p.nameAr,
          shortAr: p.shortAr,
          icon: p.icon,
          wordCount: p.words.length,
          sentenceCount: p.sentences.length,
          zones: p.zones,
        })),
      });
    } catch (error) {
      console.error("places index error:", error);
      res.status(500).json({ error: "تعذّر تحميل قائمة الأماكن" });
    }
  });

  app.get("/api/places/:placeId", async (req, res) => {
    try {
      const ds = getPlacesDataset();
      const placeId = String(req.params.placeId || "").trim().toLowerCase();
      const place = cachedPlacesById?.get(placeId);
      if (!place) {
        res.status(404).json({ error: "المكان غير موجود" });
        return;
      }

      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const tab = String(req.query.tab ?? "words").trim().toLowerCase() === "sentences" ? "sentences" : "words";
      const zone = String(req.query.zone ?? "all").trim().toLowerCase() || "all";
      const search = String(req.query.search ?? "").trim().toLowerCase();
      const pageSize = Math.min(60, Math.max(10, Number.parseInt(String(req.query.pageSize ?? "30"), 10) || 30));
      const rawPage = Math.max(0, Number.parseInt(String(req.query.page ?? "0"), 10) || 0);

      const meta = {
        id: place.id,
        nameAr: place.nameAr,
        shortAr: place.shortAr,
        icon: place.icon,
        wordCount: place.words.length,
        sentenceCount: place.sentences.length,
        zones: place.zones,
      };

      const zoneLabelMap = new Map(place.zones.map((z) => [z.id, z.labelAr]));

      if (tab === "words") {
        let filtered = place.words.map((tuple, idx) => ({
          idx,
          word: tuple[0],
          pron: tuple[1],
          meaningAr: tuple[2],
          zone: tuple[3],
        }));

        if (zone !== "all") {
          filtered = filtered.filter((w) => w.zone === zone);
        }
        if (search) {
          filtered = filtered.filter(
            (w) =>
              w.word.toLowerCase().includes(search) ||
              w.meaningAr.toLowerCase().includes(search) ||
              (zoneLabelMap.get(w.zone) || "").toLowerCase().includes(search),
          );
        }

        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const page = Math.min(rawPage, totalPages - 1);
        const slice = filtered.slice(page * pageSize, (page + 1) * pageSize);

        if (rawLang === "ar") {
          res.setHeader("Cache-Control", "public, max-age=300");
          res.json({
            lang: "ar",
            tab,
            zone,
            page,
            pageSize,
            total,
            totalPages,
            place: meta,
            items: slice.map((w) => ({
              id: `${place.id}:w:${w.idx}`,
              word: w.meaningAr,
              pron: "",
              meaningAr: w.word,
              zone: w.zone,
              zoneLabelAr: zoneLabelMap.get(w.zone) || "",
            })),
          });
          return;
        }

        if (isTargetForeignLang(rawLang)) {
          const cacheKey = `${rawLang}:${place.id}:w:${zone}:${page}:${pageSize}:${search}`;
          const cached = placesForeignPageCache.get(cacheKey);
          if (cached) {
            res.setHeader("Cache-Control", "public, max-age=300");
            res.json(cached);
            return;
          }
          const translatedMap = await translateUniqueStrings(
            slice.map((w) => w.word),
            rawLang,
            { chunkSize: 30, concurrency: 5 },
          );
          const payload = {
            lang: rawLang,
            tab,
            zone,
            page,
            pageSize,
            total,
            totalPages,
            place: meta,
            items: slice.map((w) => {
              const hit = translatedMap.get(w.word);
              return {
                id: `${place.id}:w:${w.idx}`,
                word: hit?.text?.trim() || w.word,
                pron: hit?.pron?.trim() || "",
                meaningAr: w.meaningAr,
                zone: w.zone,
                zoneLabelAr: zoneLabelMap.get(w.zone) || "",
              };
            }),
          };
          if (placesForeignPageCache.size > 250) placesForeignPageCache.clear();
          placesForeignPageCache.set(cacheKey, payload);
          res.setHeader("Cache-Control", "public, max-age=300");
          res.json(payload);
          return;
        }

        const british = isBritishLang(rawLang);
        res.setHeader("Cache-Control", "public, max-age=300");
        res.json({
          lang: british ? "en-gb" : "en",
          tab,
          zone,
          page,
          pageSize,
          total,
          totalPages,
          place: meta,
          items: slice.map((w) => ({
            id: `${place.id}:w:${w.idx}`,
            word: british
              ? convertSentenceToBritish({ id: 0, text: w.word, meaning: w.meaningAr, pron: w.pron, level: 0 }).text
              : w.word,
            pron: w.pron,
            meaningAr: w.meaningAr,
            zone: w.zone,
            zoneLabelAr: zoneLabelMap.get(w.zone) || "",
          })),
        });
        return;
      }

      // Sentences tab
      let filteredS = place.sentences.map((tuple, idx) => ({
        idx,
        text: tuple[0],
        ar: tuple[1],
        zone: tuple[2],
      }));

      if (zone !== "all") {
        filteredS = filteredS.filter((s) => s.zone === zone);
      }
      if (search) {
        filteredS = filteredS.filter(
          (s) =>
            s.text.toLowerCase().includes(search) ||
            s.ar.toLowerCase().includes(search) ||
            (zoneLabelMap.get(s.zone) || "").toLowerCase().includes(search),
        );
      }

      const total = filteredS.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.min(rawPage, totalPages - 1);
      const slice = filteredS.slice(page * pageSize, (page + 1) * pageSize);

      if (rawLang === "ar") {
        res.setHeader("Cache-Control", "public, max-age=300");
        res.json({
          lang: "ar",
          tab,
          zone,
          page,
          pageSize,
          total,
          totalPages,
          place: meta,
          items: slice.map((s) => ({
            id: `${place.id}:s:${s.idx}`,
            text: s.ar,
            ar: s.text,
            pron: "",
            zone: s.zone,
            zoneLabelAr: zoneLabelMap.get(s.zone) || "",
          })),
        });
        return;
      }

      if (isTargetForeignLang(rawLang)) {
        const cacheKey = `${rawLang}:${place.id}:s:${zone}:${page}:${pageSize}:${search}`;
        const cached = placesForeignPageCache.get(cacheKey);
        if (cached) {
          res.setHeader("Cache-Control", "public, max-age=300");
          res.json(cached);
          return;
        }
        const translatedMap = await translateUniqueStrings(
          slice.map((s) => s.text),
          rawLang,
          { chunkSize: 30, concurrency: 5 },
        );
        const payload = {
          lang: rawLang,
          tab,
          zone,
          page,
          pageSize,
          total,
          totalPages,
          place: meta,
          items: slice.map((s) => {
            const hit = translatedMap.get(s.text);
            return {
              id: `${place.id}:s:${s.idx}`,
              text: hit?.text?.trim() || s.text,
              ar: s.ar,
              pron: hit?.pron?.trim() || "",
              zone: s.zone,
              zoneLabelAr: zoneLabelMap.get(s.zone) || "",
            };
          }),
        };
        if (placesForeignPageCache.size > 250) placesForeignPageCache.clear();
        placesForeignPageCache.set(cacheKey, payload);
        res.setHeader("Cache-Control", "public, max-age=300");
        res.json(payload);
        return;
      }

      const british = isBritishLang(rawLang);
      res.setHeader("Cache-Control", "public, max-age=300");
      res.json({
        lang: british ? "en-gb" : "en",
        tab,
        zone,
        page,
        pageSize,
        total,
        totalPages,
        place: meta,
        items: slice.map((s) => ({
          id: `${place.id}:s:${s.idx}`,
          text: british
            ? convertSentenceToBritish({ id: 0, text: s.text, meaning: s.ar, pron: "", level: 0 }).text
            : s.text,
          ar: s.ar,
          pron: "",
          zone: s.zone,
          zoneLabelAr: zoneLabelMap.get(s.zone) || "",
        })),
      });
    } catch (error) {
      console.error("place detail error:", error);
      res.status(500).json({ error: "تعذّر تحميل بيانات المكان" });
    }
  });

  app.get("/api/places/:placeId/quiz", async (req, res) => {
    try {
      getPlacesDataset();
      const placeId = String(req.params.placeId || "").trim().toLowerCase();
      const place = cachedPlacesById?.get(placeId);
      if (!place) {
        res.status(404).json({ error: "المكان غير موجود" });
        return;
      }

      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const zone = String(req.query.zone ?? "all").trim().toLowerCase() || "all";
      const count = Math.min(20, Math.max(6, Number.parseInt(String(req.query.count ?? "12"), 10) || 12));

      let pool = zone === "all" ? place.words : place.words.filter((w) => w[3] === zone);
      if (pool.length < 4) pool = place.words;

      // Focus on top 220 most concrete everyday words of this place/zone for clean quiz prompts
      const topPool = pool.slice(0, Math.min(pool.length, 220));
      const shuffled = [...topPool].sort(() => Math.random() - 0.5);
      const chosen = shuffled.slice(0, Math.min(count, shuffled.length));

      const isAr = rawLang === "ar";
      const british = isBritishLang(rawLang);
      let translatedMap: Map<string, { text: string; pron?: string }> | null = null;
      if (isTargetForeignLang(rawLang)) {
        translatedMap = await translateUniqueStrings(
          chosen.map((c) => c[0]),
          rawLang,
          { chunkSize: 20, concurrency: 4 },
        );
      }

      const questions = chosen.map((item, qIdx) => {
        const [rawWord, rawPron, rawMeaning, zId] = item;
        const promptWord = isAr
          ? rawMeaning
          : translatedMap
            ? translatedMap.get(rawWord)?.text?.trim() || rawWord
            : british
              ? convertSentenceToBritish({ id: 0, text: rawWord, meaning: rawMeaning, pron: rawPron, level: 0 }).text
              : rawWord;
        const promptPron = isAr
          ? ""
          : translatedMap
            ? translatedMap.get(rawWord)?.pron?.trim() || ""
            : rawPron;
        const correct = isAr ? rawWord : rawMeaning;

        const distractors = new Set<string>([correct]);
        let guard = 0;
        while (distractors.size < 4 && guard < 120) {
          guard++;
          const cand = topPool[Math.floor(Math.random() * topPool.length)];
          const val = isAr ? cand[0] : cand[2];
          if (val && val !== correct) distractors.add(val);
        }
        const options = Array.from(distractors).sort(() => Math.random() - 0.5);
        return {
          id: `${place.id}:q:${qIdx}:${rawWord}`,
          word: promptWord,
          pron: promptPron,
          correct,
          options,
          zone: zId,
        };
      });

      res.json({
        placeId: place.id,
        lang: rawLang,
        zone,
        questions,
      });
    } catch (error) {
      console.error("place quiz error:", error);
      res.status(500).json({ error: "تعذّر تجهيز اختبار المكان" });
    }
  });

  // ============================================================================
  // IDIOMS & STREET SLANG (ALL LANGUAGES, PAGINATED + QUIZ)
  // ============================================================================
  const idiomsForeignPageCache = new Map<string, unknown>();

  function getIdiomsPoolForLang(rawLang: string): IdiomEntry[] {
    const norm = rawLang.trim().toLowerCase();
    const base = norm.split("-")[0] || "en";
    const native = getNativeIdiomsForLang(base);
    const british = isBritishLang(norm) ? getUkExtraIdioms() : [];
    const master = getEnglishIdiomsMaster();
    if (norm === "ar") {
      const convertedMaster: IdiomEntry[] = master.map((m) => ({
        ...m,
        phrase: m.meaningAr,
        pronAr: "",
        meaningAr: m.phrase,
        example: m.exampleAr,
        exampleAr: m.example,
      }));
      return [...native, ...convertedMaster];
    }
    return [...native, ...british, ...master];
  }

  app.get("/api/idioms", async (req, res) => {
    try {
      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const cat = String(req.query.cat ?? "all").trim().toLowerCase() || "all";
      const search = String(req.query.search ?? "").trim().toLowerCase();
      const favIdsRaw = String(req.query.favs ?? "").trim();
      const page = Math.max(0, Number.parseInt(String(req.query.page ?? "0"), 10) || 0);
      const pageSize = Math.min(48, Math.max(8, Number.parseInt(String(req.query.pageSize ?? "24"), 10) || 24));

      const fullPool = getIdiomsPoolForLang(rawLang);
      const favSet = new Set(favIdsRaw ? favIdsRaw.split(",").map((s) => s.trim()).filter(Boolean) : []);

      const categoryCounts: Record<string, number> = { all: fullPool.length, favorites: 0 };
      for (const item of fullPool) {
        categoryCounts[item.cat] = (categoryCounts[item.cat] ?? 0) + 1;
        if (favSet.has(item.id)) categoryCounts.favorites += 1;
      }

      const filtered = fullPool.filter((item) => {
        if (cat === "favorites" && !favSet.has(item.id)) return false;
        if (cat !== "all" && cat !== "favorites" && item.cat !== cat) return false;
        if (!search) return true;
        return (
          item.phrase.toLowerCase().includes(search) ||
          item.meaningAr.toLowerCase().includes(search) ||
          item.literalAr.toLowerCase().includes(search) ||
          item.example.toLowerCase().includes(search) ||
          item.exampleAr.toLowerCase().includes(search)
        );
      });

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages - 1);
      const slice = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

      if (isTargetForeignLang(rawLang)) {
        const cacheKey = `v1:${rawLang}:${cat}:${safePage}:${pageSize}:${search}`;
        if (cat !== "favorites") {
          const cached = idiomsForeignPageCache.get(cacheKey);
          if (cached) {
            res.setHeader("Cache-Control", "public, max-age=300");
            res.json(cached);
            return;
          }
        }
        const toTranslate: string[] = [];
        for (const item of slice) {
          if (!item.nativeOnly) {
            toTranslate.push(item.phrase, item.example);
          }
        }
        const translatedMap =
          toTranslate.length > 0
            ? await translateUniqueStrings(toTranslate, rawLang, { chunkSize: 30, concurrency: 6 })
            : new Map<string, { text: string; pron?: string }>();

        const items = slice.map((item) => {
          if (item.nativeOnly) return item;
          const pHit = translatedMap.get(item.phrase);
          const eHit = translatedMap.get(item.example);
          return {
            ...item,
            phrase: pHit?.text?.trim() || item.phrase,
            pronAr: pHit?.pron?.trim() || "",
            example: eHit?.text?.trim() || item.example,
            examplePron: eHit?.pron?.trim() || "",
          };
        });

        const payload = {
          lang: rawLang,
          cat,
          page: safePage,
          pageSize,
          total,
          totalPages,
          categories: IDIOM_CATEGORIES,
          counts: categoryCounts,
          items,
        };
        if (cat !== "favorites") {
          if (idiomsForeignPageCache.size > 300) idiomsForeignPageCache.clear();
          idiomsForeignPageCache.set(cacheKey, payload);
        }
        res.setHeader("Cache-Control", "public, max-age=300");
        res.json(payload);
        return;
      }

      const british = isBritishLang(rawLang);
      const items = british
        ? slice.map((item) => ({
            ...item,
            phrase: convertSentenceToBritish({ id: 0, text: item.phrase, meaning: "", pron: "", level: 0 }).text,
            example: convertSentenceToBritish({ id: 0, text: item.example, meaning: "", pron: "", level: 0 }).text,
          }))
        : slice;

      res.setHeader("Cache-Control", "public, max-age=300");
      res.json({
        lang: rawLang,
        cat,
        page: safePage,
        pageSize,
        total,
        totalPages,
        categories: IDIOM_CATEGORIES,
        counts: categoryCounts,
        items,
      });
    } catch (error) {
      console.error("idioms error:", error);
      res.status(500).json({ error: "تعذّر تحميل التعابير" });
    }
  });

  app.get("/api/idioms/quiz", async (req, res) => {
    try {
      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const cat = String(req.query.cat ?? "all").trim().toLowerCase() || "all";
      const pool = getIdiomsPoolForLang(rawLang);
      const filtered = cat !== "all" && cat !== "favorites" ? pool.filter((x) => x.cat === cat) : pool;
      const source = filtered.length >= 4 ? filtered : pool;

      const shuffled = [...source].sort(() => Math.random() - 0.5);
      const chosen = shuffled.slice(0, Math.min(15, shuffled.length));

      let translatedMap: Map<string, { text: string; pron?: string }> | null = null;
      if (isTargetForeignLang(rawLang)) {
        const strs: string[] = [];
        for (const c of chosen) {
          if (!c.nativeOnly) strs.push(c.phrase, c.example);
        }
        if (strs.length > 0) {
          translatedMap = await translateUniqueStrings(strs, rawLang, { chunkSize: 30, concurrency: 5 });
        }
      }

      const british = isBritishLang(rawLang);
      const localizedItems = chosen.map((c) => {
        if (translatedMap && !c.nativeOnly) {
          const ph = translatedMap.get(c.phrase);
          const ex = translatedMap.get(c.example);
          return {
            ...c,
            phrase: ph?.text?.trim() || c.phrase,
            pronAr: ph?.pron?.trim() || "",
            example: ex?.text?.trim() || c.example,
          };
        }
        if (british && !c.nativeOnly) {
          return {
            ...c,
            phrase: convertSentenceToBritish({ id: 0, text: c.phrase, meaning: "", pron: "", level: 0 }).text,
            example: convertSentenceToBritish({ id: 0, text: c.example, meaning: "", pron: "", level: 0 }).text,
          };
        }
        return c;
      });

      const questions = localizedItems.map((q) => {
        const opts = [q];
        const usedIds = new Set([q.id]);
        let guard = 0;
        while (opts.length < 4 && guard < 80) {
          guard++;
          const cand = localizedItems[Math.floor(Math.random() * localizedItems.length)];
          if (!usedIds.has(cand.id)) {
            usedIds.add(cand.id);
            opts.push(cand);
          }
        }
        opts.sort(() => Math.random() - 0.5);
        return {
          id: q.id,
          meaningAr: q.meaningAr,
          exampleAr: q.exampleAr,
          example: q.example,
          correctId: q.id,
          options: opts.map((o) => ({
            id: o.id,
            phrase: o.phrase,
            literalAr: o.literalAr,
            pronAr: o.pronAr,
          })),
        };
      });

      res.json({ lang: rawLang, questions });
    } catch (error) {
      console.error("idioms quiz error:", error);
      res.status(500).json({ error: "تعذّر إعداد الاختبار" });
    }
  });

  // ============================================================================
  // ROLEPLAY SCENARIOS & 250+ INTERVIEW MASTERY BANK (ALL LANGUAGES)
  // ============================================================================
  const roleplayScenarioCache = new Map<string, unknown>();
  const interviewBankPageCache = new Map<string, unknown>();

  app.get("/api/roleplay/catalog", (req, res) => {
    const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
    const categoryCounts: Record<string, number> = { all: ROLEPLAY_SCENARIOS.length };
    for (const sc of ROLEPLAY_SCENARIOS) {
      categoryCounts[sc.category] = (categoryCounts[sc.category] ?? 0) + 1;
    }
    const themeCounts: Record<string, number> = { all: INTERVIEW_QA_BANK.length };
    for (const q of INTERVIEW_QA_BANK) {
      themeCounts[q.theme] = (themeCounts[q.theme] ?? 0) + 1;
    }

    res.setHeader("Cache-Control", "public, max-age=300");
    res.json({
      lang: rawLang,
      categories: ROLEPLAY_CATEGORIES,
      categoryCounts,
      scenarios: ROLEPLAY_SCENARIOS.map((s) => ({
        id: s.id,
        category: s.category,
        titleAr: s.titleAr,
        settingAr: s.settingAr,
        levelAr: s.levelAr,
        isInterview: Boolean(s.isInterview),
        stepsCount: s.steps.length,
      })),
      interviewThemes: INTERVIEW_THEMES,
      interviewThemeCounts: themeCounts,
      interviewBankTotal: INTERVIEW_QA_BANK.length,
    });
  });

  app.get("/api/roleplay/scenario/:id", async (req, res) => {
    try {
      const id = String(req.params.id ?? "").trim();
      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const baseScenario = getRoleplayScenarioById(id);
      if (!baseScenario) {
        res.status(404).json({ error: "الموقف غير موجود" });
        return;
      }

      if (rawLang === "ar") {
        res.json({
          lang: "ar",
          scenario: {
            ...baseScenario,
            steps: baseScenario.steps.map((st) => ({
              ...st,
              partnerLine: st.partnerAr,
              partnerAr: st.partnerLine,
              choices: st.choices.map((c) => ({
                ...c,
                text: c.ar,
                ar: c.text,
              })),
            })),
          },
        });
        return;
      }

      if (isTargetForeignLang(rawLang)) {
        const cacheKey = `rp:${rawLang}:${id}`;
        const cached = roleplayScenarioCache.get(cacheKey);
        if (cached) {
          res.setHeader("Cache-Control", "public, max-age=300");
          res.json(cached);
          return;
        }
        const strings: string[] = [];
        for (const st of baseScenario.steps) {
          strings.push(st.partnerLine);
          for (const ch of st.choices) strings.push(ch.text);
        }
        const translatedMap = await translateUniqueStrings(strings, rawLang, {
          chunkSize: 30,
          concurrency: 6,
        });

        const localized = {
          ...baseScenario,
          steps: baseScenario.steps.map((st) => {
            const pHit = translatedMap.get(st.partnerLine);
            return {
              ...st,
              partnerLine: pHit?.text?.trim() || st.partnerLine,
              partnerPron: pHit?.pron?.trim() || "",
              choices: st.choices.map((c) => {
                const cHit = translatedMap.get(c.text);
                return {
                  ...c,
                  text: cHit?.text?.trim() || c.text,
                  pron: cHit?.pron?.trim() || "",
                };
              }),
            };
          }),
        };

        const payload = { lang: rawLang, scenario: localized };
        if (roleplayScenarioCache.size > 250) roleplayScenarioCache.clear();
        roleplayScenarioCache.set(cacheKey, payload);
        res.setHeader("Cache-Control", "public, max-age=300");
        res.json(payload);
        return;
      }

      const british = isBritishLang(rawLang);
      const finalScenario = british
        ? {
            ...baseScenario,
            steps: baseScenario.steps.map((st) => ({
              ...st,
              partnerLine: convertSentenceToBritish({ id: 0, text: st.partnerLine, meaning: "", pron: "", level: 0 }).text,
              choices: st.choices.map((c) => ({
                ...c,
                text: convertSentenceToBritish({ id: 0, text: c.text, meaning: "", pron: "", level: 0 }).text,
              })),
            })),
          }
        : baseScenario;

      res.setHeader("Cache-Control", "public, max-age=300");
      res.json({ lang: rawLang, scenario: finalScenario });
    } catch (error) {
      console.error("roleplay scenario error:", error);
      res.status(500).json({ error: "تعذّر تجهيز المحادثة" });
    }
  });

  app.get("/api/roleplay/interview-bank", async (req, res) => {
    try {
      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const theme = String(req.query.theme ?? "all").trim().toLowerCase() || "all";
      const search = String(req.query.search ?? "").trim().toLowerCase();
      const page = Math.max(0, Number.parseInt(String(req.query.page ?? "0"), 10) || 0);
      const pageSize = Math.min(36, Math.max(8, Number.parseInt(String(req.query.pageSize ?? "18"), 10) || 18));

      const filtered = INTERVIEW_QA_BANK.filter((item) => {
        if (theme !== "all" && item.theme !== theme) return false;
        if (!search) return true;
        return (
          item.question.toLowerCase().includes(search) ||
          item.questionAr.toLowerCase().includes(search) ||
          item.strongAnswer.toLowerCase().includes(search) ||
          item.roleTagAr.toLowerCase().includes(search) ||
          item.tipAr.toLowerCase().includes(search)
        );
      });

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages - 1);
      const slice = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

      if (rawLang === "ar") {
        res.json({
          lang: "ar",
          theme,
          page: safePage,
          pageSize,
          total,
          totalPages,
          themes: INTERVIEW_THEMES,
          items: slice.map((item) => ({
            ...item,
            question: item.questionAr,
            questionAr: item.question,
            questionPron: "",
            strongAnswer: item.strongWhyAr ? `${item.strongWhyAr} — (${item.tipAr})` : item.strongAnswer,
            strongPron: "",
            weakAnswer: item.weakReasonAr,
          })),
        });
        return;
      }

      if (isTargetForeignLang(rawLang)) {
        const cacheKey = `ib:${rawLang}:${theme}:${safePage}:${pageSize}:${search}`;
        const cached = interviewBankPageCache.get(cacheKey);
        if (cached) {
          res.setHeader("Cache-Control", "public, max-age=300");
          res.json(cached);
          return;
        }
        const strs: string[] = [];
        for (const item of slice) {
          strs.push(item.question, item.weakAnswer, item.strongAnswer);
        }
        const translatedMap = await translateUniqueStrings(strs, rawLang, {
          chunkSize: 30,
          concurrency: 6,
        });

        const items = slice.map((item) => {
          const qHit = translatedMap.get(item.question);
          const wHit = translatedMap.get(item.weakAnswer);
          const sHit = translatedMap.get(item.strongAnswer);
          return {
            ...item,
            question: qHit?.text?.trim() || item.question,
            questionPron: qHit?.pron?.trim() || "",
            weakAnswer: wHit?.text?.trim() || item.weakAnswer,
            strongAnswer: sHit?.text?.trim() || item.strongAnswer,
            strongPron: sHit?.pron?.trim() || "",
          };
        });

        const payload = {
          lang: rawLang,
          theme,
          page: safePage,
          pageSize,
          total,
          totalPages,
          themes: INTERVIEW_THEMES,
          items,
        };
        if (interviewBankPageCache.size > 250) interviewBankPageCache.clear();
        interviewBankPageCache.set(cacheKey, payload);
        res.setHeader("Cache-Control", "public, max-age=300");
        res.json(payload);
        return;
      }

      const british = isBritishLang(rawLang);
      const items = british
        ? slice.map((item) => ({
            ...item,
            question: convertSentenceToBritish({ id: 0, text: item.question, meaning: "", pron: "", level: 0 }).text,
            weakAnswer: convertSentenceToBritish({ id: 0, text: item.weakAnswer, meaning: "", pron: "", level: 0 }).text,
            strongAnswer: convertSentenceToBritish({ id: 0, text: item.strongAnswer, meaning: "", pron: "", level: 0 }).text,
            questionPron: "",
            strongPron: "",
          }))
        : slice.map((item) => ({ ...item, questionPron: "", strongPron: "" }));

      res.setHeader("Cache-Control", "public, max-age=300");
      res.json({
        lang: rawLang,
        theme,
        page: safePage,
        pageSize,
        total,
        totalPages,
        themes: INTERVIEW_THEMES,
        items,
      });
    } catch (error) {
      console.error("interview bank error:", error);
      res.status(500).json({ error: "تعذّر تحميل بنك المقابلات" });
    }
  });

  app.get("/api/roleplay/mock-interview", async (req, res) => {
    try {
      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const theme = String(req.query.theme ?? "all").trim().toLowerCase() || "all";
      const count = Math.min(12, Math.max(5, Number.parseInt(String(req.query.count ?? "8"), 10) || 8));

      const pool = theme === "all" ? INTERVIEW_QA_BANK : INTERVIEW_QA_BANK.filter((q) => q.theme === theme);
      const source = pool.length >= 4 ? pool : INTERVIEW_QA_BANK;
      const chosen = [...source].sort(() => Math.random() - 0.5).slice(0, Math.min(count, source.length));

      let translatedMap: Map<string, { text: string; pron?: string }> | null = null;
      if (isTargetForeignLang(rawLang)) {
        const strs: string[] = [];
        for (const item of chosen) strs.push(item.question, item.strongAnswer, item.weakAnswer);
        translatedMap = await translateUniqueStrings(strs, rawLang, { chunkSize: 30, concurrency: 5 });
      }

      const british = isBritishLang(rawLang);
      const questions = chosen.map((item) => {
        if (rawLang === "ar") {
          return {
            ...item,
            question: item.questionAr,
            questionAr: item.question,
            questionPron: "",
            strongAnswer: item.strongWhyAr ? `${item.strongWhyAr} — (${item.tipAr})` : item.strongAnswer,
            strongPron: "",
            weakAnswer: item.weakReasonAr,
          };
        }
        if (translatedMap) {
          const qHit = translatedMap.get(item.question);
          const sHit = translatedMap.get(item.strongAnswer);
          const wHit = translatedMap.get(item.weakAnswer);
          return {
            ...item,
            question: qHit?.text?.trim() || item.question,
            questionPron: qHit?.pron?.trim() || "",
            strongAnswer: sHit?.text?.trim() || item.strongAnswer,
            strongPron: sHit?.pron?.trim() || "",
            weakAnswer: wHit?.text?.trim() || item.weakAnswer,
          };
        }
        if (british) {
          return {
            ...item,
            question: convertSentenceToBritish({ id: 0, text: item.question, meaning: "", pron: "", level: 0 }).text,
            strongAnswer: convertSentenceToBritish({ id: 0, text: item.strongAnswer, meaning: "", pron: "", level: 0 }).text,
            weakAnswer: convertSentenceToBritish({ id: 0, text: item.weakAnswer, meaning: "", pron: "", level: 0 }).text,
            questionPron: "",
            strongPron: "",
          };
        }
        return { ...item, questionPron: "", strongPron: "" };
      });

      res.json({ lang: rawLang, questions });
    } catch (error) {
      console.error("mock interview error:", error);
      res.status(500).json({ error: "تعذّر تجهيز محاكاة المقابلة" });
    }
  });

  // ============================================================================
  // SENTENCE BUILDER & GRAMMAR BLUEPRINTS (ALL LANGUAGES, 6 LEVELS × 300)
  // ============================================================================
  const sbMetaCache = new Map<string, unknown>();
  const sbDrillsPageCache = new Map<string, unknown>();

  app.get("/api/sentence-builder/meta", async (req, res) => {
    try {
      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const base = rawLang.split("-")[0] || "en";
      const langDisplayName =
        rawLang === "en"
          ? "الإنجليزية"
          : isBritishLang(rawLang)
            ? "الإنجليزية البريطانية"
            : rawLang === "ar"
              ? "العربية"
              : LANG_NAME_AR[base as SupportedForeignLang] || String(req.query.name ?? base);

      const poolByLevel = getSentenceBuilderPool(rawSentences);
      const levels = CEFR_LEVELS.map((l) => ({
        ...l,
        total: poolByLevel[l.id].length,
      }));
      const totalDrills = levels.reduce((acc, l) => acc + l.total, 0);

      const cacheKey = `sbmeta:v1:${rawLang}`;
      const cached = sbMetaCache.get(cacheKey);
      if (cached) {
        res.setHeader("Cache-Control", "public, max-age=600");
        res.json(cached);
        return;
      }

      let blueprint: LanguageGrammarBlueprint = getBaseGrammarBlueprint(rawLang, langDisplayName);

      if (blueprint.needsDynamicTranslation && isTargetForeignLang(rawLang)) {
        const variantSentences = blueprint.variants.map((v) => v.slots.map((s) => s.text).join(" "));
        const translatedMap = await translateUniqueStrings(variantSentences, rawLang, {
          chunkSize: 12,
          concurrency: 4,
        });
        blueprint = {
          ...blueprint,
          needsDynamicTranslation: false,
          variants: blueprint.variants.map((v, idx) => {
            const orig = variantSentences[idx];
            const hit = translatedMap.get(orig);
            const trText = hit?.text?.trim() || orig;
            const pieces = tokenizeSentenceTiles(trText, rawLang, 6);
            return {
              ...v,
              slots: pieces.map((piece, pIdx) => ({
                text: piece,
                roleAr: v.slots[pIdx]?.roleAr || (pIdx === 0 ? "البداية" : "تكملة"),
                tone: v.slots[pIdx]?.tone || "rest",
              })),
            };
          }),
        };
      }

      const payload = {
        lang: rawLang,
        langNameAr: langDisplayName,
        totalDrills,
        levels,
        categories: BUILDER_CATEGORIES,
        blueprint,
      };
      if (sbMetaCache.size > 120) sbMetaCache.clear();
      sbMetaCache.set(cacheKey, payload);
      res.setHeader("Cache-Control", "public, max-age=600");
      res.json(payload);
    } catch (error) {
      console.error("sentence builder meta error:", error);
      res.status(500).json({ error: "تعذّر تحميل قواعد بناء الجملة" });
    }
  });

  app.get("/api/sentence-builder/drills", async (req, res) => {
    try {
      const rawLang = String(req.query.lang ?? "en").trim().toLowerCase() || "en";
      const rawLevel = String(req.query.level ?? "A1").toUpperCase();
      const level: CefrLevelId = (["A1", "A2", "B1", "B2", "C1", "C2"].includes(rawLevel)
        ? rawLevel
        : "A1") as CefrLevelId;
      const cat = (String(req.query.cat ?? "all").trim().toLowerCase() || "all") as BuilderCategory;
      const search = String(req.query.search ?? "").trim().toLowerCase();
      const page = Math.max(0, Number.parseInt(String(req.query.page ?? "0"), 10) || 0);
      const pageSize = Math.min(30, Math.max(6, Number.parseInt(String(req.query.pageSize ?? "18"), 10) || 18));

      const poolByLevel = getSentenceBuilderPool(rawSentences);
      const levelPool = poolByLevel[level];

      const catCounts: Record<string, number> = { all: levelPool.length };
      for (const d of levelPool) {
        catCounts[d.cat] = (catCounts[d.cat] ?? 0) + 1;
      }

      const filtered = levelPool.filter((d) => {
        if (cat !== "all" && d.cat !== cat) return false;
        if (!search) return true;
        return (
          d.text.toLowerCase().includes(search) ||
          d.promptAr.toLowerCase().includes(search) ||
          d.targetTagAr.toLowerCase().includes(search)
        );
      });

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages - 1);
      const slice = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

      if (rawLang === "ar") {
        const items = slice.map((d) => {
          const targetSentence = d.promptAr.trim();
          return {
            id: `${rawLang}:${d.id}`,
            level: d.level,
            cat: d.cat,
            targetTagAr: d.targetTagAr,
            sentence: targetSentence,
            tokens: tokenizeSentenceTiles(targetSentence, "ar", 8),
            promptAr: d.text,
            hintAr: d.hintAr,
            diagnosticAr: d.diagnosticAr,
            distractors: [] as string[],
            pron: "",
          };
        });
        res.json({
          lang: "ar",
          level,
          cat,
          page: safePage,
          pageSize,
          total,
          totalPages,
          catCounts,
          items,
        });
        return;
      }

      if (isTargetForeignLang(rawLang)) {
        const cacheKey = `sbd:v1:${rawLang}:${level}:${cat}:${safePage}:${pageSize}:${search}`;
        const cached = sbDrillsPageCache.get(cacheKey);
        if (cached) {
          res.setHeader("Cache-Control", "public, max-age=300");
          res.json(cached);
          return;
        }
        const translatedMap = await translateUniqueStrings(
          slice.map((d) => d.text),
          rawLang,
          { chunkSize: 30, concurrency: 6 },
        );
        const items = slice.map((d) => {
          const hit = translatedMap.get(d.text);
          const targetSentence = hit?.text?.trim() || d.text;
          return {
            id: `${rawLang}:${d.id}`,
            level: d.level,
            cat: d.cat,
            targetTagAr: d.targetTagAr,
            sentence: targetSentence,
            tokens: tokenizeSentenceTiles(targetSentence, rawLang, 8),
            promptAr: d.promptAr,
            hintAr: d.hintAr,
            diagnosticAr: d.diagnosticAr,
            distractors: [] as string[],
            pron: hit?.pron?.trim() || "",
          };
        });

        const payload = {
          lang: rawLang,
          level,
          cat,
          page: safePage,
          pageSize,
          total,
          totalPages,
          catCounts,
          items,
        };
        if (sbDrillsPageCache.size > 300) sbDrillsPageCache.clear();
        sbDrillsPageCache.set(cacheKey, payload);
        res.setHeader("Cache-Control", "public, max-age=300");
        res.json(payload);
        return;
      }

      const british = isBritishLang(rawLang);
      const items = slice.map((d) => {
        const targetSentence = british
          ? convertSentenceToBritish({ id: 0, text: d.text, meaning: "", pron: "", level: 0 }).text
          : d.text;
        return {
          id: `${rawLang}:${d.id}`,
          level: d.level,
          cat: d.cat,
          targetTagAr: d.targetTagAr,
          sentence: targetSentence,
          tokens: tokenizeSentenceTiles(targetSentence, rawLang, 8),
          promptAr: d.promptAr,
          hintAr: d.hintAr,
          diagnosticAr: d.diagnosticAr,
          distractors: d.extraDistractors ?? [],
          pron: "",
        };
      });

      res.setHeader("Cache-Control", "public, max-age=300");
      res.json({
        lang: rawLang,
        level,
        cat,
        page: safePage,
        pageSize,
        total,
        totalPages,
        catCounts,
        items,
      });
    } catch (error) {
      console.error("sentence builder drills error:", error);
      res.status(500).json({ error: "تعذّر تحميل تمارين بناء الجملة" });
    }
  });

  app.get("/api/path-stage", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const stage = Number(req.query.stage ?? 0);
    if (!Number.isInteger(stage) || stage < 0 || stage >= 780) {
      res.status(400).json({ error: "رقم المرحلة غير صالح" });
      return;
    }
    res.setHeader("Vary", "X-UI-Lang");
    const cacheKey = `${lang}:${stage}:${uiLang}`;
    const cached = enrichedStageResponseCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }
    const baseCacheKey = `${lang}:${stage}:ar`;
    type StageResultShape = {
      stage: number;
      topic: number;
      words: Array<{
        key: string;
        target: string;
        pron: string;
        gloss: string;
        posAr?: string;
        explanation?: string;
        examples?: Array<{ target: string; gloss: string }>;
      }>;
      sentences: Array<{
        id: number;
        key: string;
        target: string;
        pron: string;
        gloss: string;
      }>;
    };
    const baseStageRaw = getStageData(stage);
    let baseResult = enrichedStageResponseCache.get(baseCacheKey) as StageResultShape | undefined;
    let isComplete = Boolean(
      baseResult &&
        baseResult.sentences.length >= baseStageRaw.sentences.length &&
        baseResult.sentences.length > 0,
    );
    if (!baseResult || !isComplete) {
      const payload = isTargetForeignLang(lang)
        ? await localizeStageData(baseStageRaw, lang)
        : isBritishLang(lang)
          ? convertStageToBritish(baseStageRaw)
          : baseStageRaw;
      const enrichedWords = enrichPathStageWords(payload.words, lang, getEasyWordExamples);
      const localizedWords = await localizeStageWordExamples(enrichedWords, lang);
      baseResult = {
        ...payload,
        words: localizedWords,
      };
      isComplete =
        baseResult.sentences.length >= baseStageRaw.sentences.length &&
        baseResult.sentences.length > 0;
      if (isComplete) {
        enrichedStageResponseCache.set(baseCacheKey, baseResult);
      }
    }

    const result = await localizeStagePayloadForUiLang(baseResult, lang, uiLang);
    if (isComplete) {
      enrichedStageResponseCache.set(cacheKey, result);
    }
    res.json(result);
  });

  const pathStoriesHostDeps: PathStoriesHostDeps = {
    getRawUnitBundle(unitId: number) {
      const safeUnit = Math.max(0, Math.min(TOTAL_PATH_UNITS - 1, Math.floor(unitId)));
      const level = Math.floor(safeUnit / 26);
      const unitInLevel = safeUnit % 26;
      const unitNumber = unitInLevel + 1;
      const firstStage = level * 130 + unitInLevel * 5;
      const words: Array<{ key: string; target: string; pron: string; gloss: string }> = [];
      const sentences: Array<{ id: number; key: string; target: string; pron: string; gloss: string }> = [];
      for (let i = 0; i < 5; i++) {
        const st = getStageData(firstStage + i);
        words.push(...st.words);
        sentences.push(...st.sentences);
      }
      return {
        unitId: safeUnit,
        level,
        unitInLevel,
        unitNumber,
        stageStart: unitInLevel * 5 + 1,
        stageEnd: unitInLevel * 5 + 5,
        words,
        sentences,
      };
    },
    async getLocalizedUnitBundle(unitId: number, lang: string) {
      const raw = this.getRawUnitBundle(unitId);
      const firstStage = raw.level * 130 + raw.unitInLevel * 5;
      const stagePayloads = await Promise.all(
        Array.from({ length: 5 }, async (_, i) => {
          const base = getStageData(firstStage + i);
          if (isTargetForeignLang(lang)) {
            return await localizeStageData(base, lang);
          }
          return isBritishLang(lang) ? convertStageToBritish(base) : base;
        }),
      );
      const words: Array<{ key: string; target: string; pron: string; gloss: string }> = [];
      const sentences: Array<{ id: number; key: string; target: string; pron: string; gloss: string }> = [];
      for (const st of stagePayloads) {
        words.push(...st.words);
        sentences.push(...st.sentences);
      }
      return {
        ...raw,
        lang,
        words,
        sentences,
      };
    },
  };

  app.get("/api/path-stories", async (req, res) => {
    try {
      const lang = String(req.query.lang ?? "en");
      const uiLang = getRequestUiLang(req);
      const level = Number(req.query.level ?? -1);
      const search = String(req.query.search ?? "").trim();
      res.setHeader("Vary", "X-UI-Lang");

      const phraseDiskMap = isTargetForeignLang(lang)
        ? readJsonFile<Record<string, { text?: string }>>(cachePath(lang, "phrases.json"))
        : null;

      const list = await getPathStoriesCatalog(pathStoriesHostDeps, {
        lang,
        uiLang,
        level: Number.isFinite(level) ? level : -1,
        search,
        getLocalizedTuple(rawTarget, tLang) {
          if (isTargetForeignLang(tLang)) {
            const ov = getMultilingualWordOverride(rawTarget, tLang);
            if (ov?.target) {
              return { target: ov.target, gloss: ov.gloss };
            }
            const hit = phraseDiskMap?.[rawTarget]?.text;
            if (hit) {
              return { target: hit, gloss: "" };
            }
          }
          return null;
        },
      });
      res.json(list);
    } catch {
      res.status(500).json({ error: "تعذّر تحميل قصص المسار" });
    }
  });

  app.get("/api/path-stories/:unitId", async (req, res) => {
    try {
      const unitId = Number(req.params.unitId);
      if (!Number.isInteger(unitId) || unitId < 0 || unitId >= TOTAL_PATH_UNITS) {
        res.status(400).json({ error: "رقم الوحدة غير صالح" });
        return;
      }
      const lang = String(req.query.lang ?? "en");
      const uiLang = getRequestUiLang(req);
      res.setHeader("Vary", "X-UI-Lang");
      const story = await getPathStoryDetail(pathStoriesHostDeps, unitId, lang, uiLang);
      res.json(story);
    } catch {
      res.status(500).json({ error: "تعذّر إعداد قصة الوحدة حالياً" });
    }
  });

  app.get("/api/placement-test", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const rawMode = String(req.query.mode ?? "full");
    const mode: PlacementTestMode =
      rawMode === "adaptive" || rawMode === "level" || rawMode === "full"
        ? rawMode
        : "full";
    const rawLevel = req.query.level !== undefined ? Number(req.query.level) : undefined;
    const targetLevel =
      typeof rawLevel === "number" && Number.isFinite(rawLevel)
        ? Math.max(0, Math.min(5, Math.floor(rawLevel)))
        : undefined;
    const seed = typeof req.query.seed === "string" && req.query.seed.trim()
      ? req.query.seed.trim()
      : undefined;
    res.setHeader("Vary", "X-UI-Lang");
    try {
      const payload = await generatePlacementTest(lang, uiLang, {
        mode,
        targetLevel,
        seed,
      });
      res.json(payload);
    } catch {
      res.status(500).json({ error: "تعذر تجهيز اختبار تحديد المستوى" });
    }
  });

  app.get(["/api/specialties", "/api/medical/specialties"], async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const domain = String(req.query.domain ?? "all").trim().toLowerCase();
    const uiLang = getRequestUiLang(req);
    res.setHeader("Vary", "X-UI-Lang");
    res.setHeader("Cache-Control", "public, max-age=3600");
    const sourceList = isTargetForeignLang(lang)
      ? await localizeSpecialtiesMeta(allSpecialties, lang)
      : isBritishLang(lang)
        ? britishSpecialtiesMetaCache
        : allSpecialties;
    const filteredList =
      domain && domain !== "all"
        ? sourceList.filter((s) => (s.domain ?? "medical") === domain)
        : sourceList;
    res.json(
      uiLang !== "ar"
        ? await localizeSpecialtiesMetaForUiLang(filteredList, uiLang, origSpecialtyEnById)
        : filteredList,
    );
  });

  app.get(["/api/specialties/lab", "/api/medical/lab"], async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    res.setHeader("Vary", "X-UI-Lang");
    res.setHeader("Cache-Control", "public, max-age=3600");
    try {
      res.json(await getLocalizedSpecialtyLab(lang, uiLang));
    } catch {
      res.status(500).json({ error: "تعذر تحميل المختبر التخصصي" });
    }
  });

  const specialtyItemsPageCache = new Map<string, unknown>();
  app.get(["/api/specialties/items", "/api/medical/items"], async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const specialty = String(req.query.specialty ?? "lab-analysis");
    const kind = req.query.kind === "sentences" ? "sentences" : "words";
    const category = Number(req.query.category ?? -1);
    const level = Number(req.query.level ?? -1);
    const search = String(req.query.search ?? "")
      .trim()
      .toLowerCase();
    const page = Math.max(0, Number(req.query.page ?? 0) || 0);
    const pageSize = 24;
    res.setHeader("Vary", "X-UI-Lang");
    res.setHeader("Cache-Control", "public, max-age=1800");

    const pageCacheKey = `${lang}:${uiLang}:${specialty}:${kind}:${category}:${level}:${page}:${search}`;
    const cachedPage = specialtyItemsPageCache.get(pageCacheKey);
    if (cachedPage) {
      res.json(cachedPage);
      return;
    }

    const baseMeta = isBritishLang(lang)
      ? britishSpecialtiesMetaCache.find((s) => s.id === specialty) ?? specialtyById.get(specialty)
      : specialtyById.get(specialty);
    const bucket = getSpecialtyBucket(specialty, isTargetForeignLang(lang) ? "en" : lang);
    const enBucket = getSpecialtyBucket(specialty, "en");
    if (!baseMeta || !bucket || !enBucket) {
      res.status(404).json({ error: "التخصص غير موجود" });
      return;
    }

    const rawMeta = isTargetForeignLang(lang)
      ? (await localizeSpecialtiesMeta([baseMeta], lang))[0] ?? baseMeta
      : baseMeta;

    const meta =
      uiLang !== "ar"
        ? (await localizeSpecialtiesMetaForUiLang([rawMeta], uiLang, origSpecialtyEnById))[0] ?? rawMeta
        : rawMeta;

    const rows = bucket[kind];
    const enRows = enBucket[kind];
    const hasCat = category >= 0 && category < rawMeta.categories.length;
    const hasLvl = level >= 0 && level <= 5;
    let total = 0;
    const startIdx = page * pageSize;
    const endIdx = startIdx + pageSize;
    const slice: Array<{ row: typeof rows[number]; enText: string }> = [];

    for (let origIdx = 0; origIdx < rows.length; origIdx++) {
      const row = rows[origIdx];
      if (hasCat && row[4] !== category) continue;
      if (hasLvl && row[3] !== level) continue;
      const enText = String(enRows[origIdx]?.[0] ?? row[0] ?? "");
      if (search) {
        const hit =
          String(row[0]).toLowerCase().includes(search) ||
          String(row[2]).toLowerCase().includes(search) ||
          String(row[1]).includes(search) ||
          enText.toLowerCase().includes(search);
        if (!hit) continue;
      }
      if (total >= startIdx && total < endIdx) {
        slice.push({ row, enText });
      }
      total++;
    }

    let items = slice.map(({ row }, idx) => ({
      id: startIdx + idx + 1,
      text: String(row[0]),
      pron: String(row[1]),
      meaning: String(row[2]),
      level: Number(row[3]),
      category: Number(row[4]),
    }));

    if (isTargetForeignLang(lang) && items.length > 0) {
      items = await localizeSpecialtyItemsList(items, lang);
    }
    if (items.length > 0) {
      items = await localizeSpecialtyItemsForUiLang(
        items,
        slice.map((s) => s.enText),
        lang,
        uiLang,
      );
    }

    const payload = {
      specialty: meta,
      kind,
      items,
      total,
      pageSize,
    };
    if (specialtyItemsPageCache.size > 600) specialtyItemsPageCache.clear();
    specialtyItemsPageCache.set(pageCacheKey, payload);
    res.json(payload);
  });

  const specialtyStageCache = new Map<string, unknown>();
  app.get(["/api/specialties/stage", "/api/medical/stage"], async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const specialty = String(req.query.specialty ?? "lab-analysis");
    const unit = Number(req.query.unit ?? 0);
    res.setHeader("Vary", "X-UI-Lang");
    res.setHeader("Cache-Control", "public, max-age=1800");

    const stageCacheKey = `${lang}:${uiLang}:${specialty}:${unit}`;
    const cachedStage = specialtyStageCache.get(stageCacheKey);
    if (cachedStage) {
      res.json(cachedStage);
      return;
    }

    const meta = specialtyById.get(specialty);
    const bucket = getSpecialtyBucket(specialty, isTargetForeignLang(lang) ? "en" : lang);
    const enBucket = getSpecialtyBucket(specialty, "en");
    if (!meta || !bucket || !enBucket) {
      res.status(404).json({ error: "التخصص غير موجود" });
      return;
    }
    const maxUnits = Math.ceil(bucket.words.length / 20);
    if (!Number.isInteger(unit) || unit < 0 || unit >= maxUnits) {
      res.status(400).json({ error: "رقم الوحدة التدريبية غير صالح" });
      return;
    }

    const wSlice = bucket.words.slice(unit * 20, (unit + 1) * 20);
    const sSlice = bucket.sentences.slice(unit * 20, (unit + 1) * 20);
    const enWSlice = enBucket.words.slice(unit * 20, (unit + 1) * 20);
    const enSSlice = enBucket.sentences.slice(unit * 20, (unit + 1) * 20);

    const basePayload = {
      stage: unit,
      topic: 19,
      words: wSlice.map((w, idx) => ({
        key: String(enWSlice[idx]?.[0] ?? w[0]),
        target: String(w[0]),
        pron: String(w[1]),
        gloss: String(w[2]),
      })),
      sentences: sSlice.map((s, idx) => ({
        id: unit * 20 + idx + 1,
        key: String(enSSlice[idx]?.[0] ?? s[0]),
        target: String(s[0]),
        pron: String(s[1]),
        gloss: String(s[2]),
      })),
    };
    const stagePayload = isTargetForeignLang(lang)
      ? await localizeSpecialtyStagePayload(specialty, unit, basePayload, lang)
      : basePayload;
    const finalPayload = await localizeStagePayloadForUiLang(stagePayload, lang, uiLang);
    if (specialtyStageCache.size > 600) specialtyStageCache.clear();
    specialtyStageCache.set(stageCacheKey, finalPayload);
    res.json(finalPayload);
  });

  app.get("/api/cartoons", (req, res) => {
    const franchise = String(req.query.franchise ?? "all");
    const level = Number(req.query.level ?? -1);
    const search = String(req.query.search ?? "");
    const page = Math.max(0, Number(req.query.page ?? 0) || 0);
    const pageSize = Math.min(40, Math.max(6, Number(req.query.pageSize ?? 20) || 20));
    res.json(
      getCartoonsList({
        franchise,
        level: Number.isFinite(level) ? level : -1,
        search,
        page,
        pageSize,
      }),
    );
  });

  app.get("/api/cartoons/:id", (req, res) => {
    const episode = getCartoonEpisodeById(req.params.id, cartoonSentenceBuckets);
    if (!episode) {
      res.status(404).json({ error: "المقطع الكرتوني غير موجود" });
      return;
    }
    const uiLang = getRequestUiLang(req);
    const localizedParts = (episode.parts ?? []).map((part) => ({
      ...part,
      lines: (part.lines ?? []).map((line) => ({
        ...line,
        pron: resolvePhoneticForUiLang({
          rawPron: line.pron || "",
          targetText: line.en || "",
          learningLang: "en",
          uiLang,
        }),
      })),
    }));
    res.setHeader("Vary", "X-UI-Lang");
    res.json({ ...episode, parts: localizedParts });
  });

  app.get("/api/listening", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const level = Number(req.query.level ?? -1);
    const duration = req.query.duration === "long" ? "long" : "all";
    const search = String(req.query.search ?? "");
    const page = Math.max(0, Number(req.query.page ?? 0) || 0);
    const pageSize = Math.min(60, Math.max(6, Number(req.query.pageSize ?? 10) || 10));
    res.setHeader("Vary", "X-UI-Lang");
    const list = await getListeningListResponse(lang, {
      level: Number.isFinite(level) ? level : -1,
      duration,
      search,
      page,
      pageSize,
    });
    res.json(
      uiLang !== "ar"
        ? await localizeRealCartoonsListForUiLang(list, lang, uiLang)
        : list,
    );
  });

  app.get("/api/listening/:id", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const glossDeps = {
      enHelper: englishDictHelper,
      getForeignWords: (targetLang: Parameters<typeof getLocalizedWords>[1]) =>
        getLocalizedWords(rawWords, targetLang),
    };
    res.setHeader("Vary", "X-UI-Lang");
    const episode = await getListeningEpisodeById(lang, req.params.id);
    if (!episode) {
      res.status(404).json({ error: "مقطع الاستماع غير موجود" });
      return;
    }
    const uiLocalized = await localizeRealCartoonEpisodeForUiLang(episode, lang, uiLang);
    res.json(await enrichCartoonEpisodeWithGlosses(uiLocalized, lang, uiLang, glossDeps));
  });

  app.get("/api/podcasts", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const level = Number(req.query.level ?? -1);
    const search = String(req.query.search ?? "");
    const page = Math.max(0, Number(req.query.page ?? 0) || 0);
    const pageSize = Math.min(60, Math.max(6, Number(req.query.pageSize ?? 15) || 15));
    res.setHeader("Vary", "X-UI-Lang");
    try {
      const result = await getPodcastsListResponse({
        lang,
        uiLang,
        level: Number.isFinite(level) ? level : -1,
        search,
        page,
        pageSize,
      });
      res.json(result);
    } catch {
      res.status(500).json({ error: "تعذر تحميل حلقات البودكاست" });
    }
  });

  app.get("/api/podcasts/:id", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    res.setHeader("Vary", "X-UI-Lang");
    try {
      const episode = await getPodcastEpisodeById(req.params.id, lang, uiLang);
      if (!episode) {
        res.status(404).json({ error: "حلقة البودكاست غير موجودة" });
        return;
      }
      res.json(episode);
    } catch {
      res.status(500).json({ error: "تعذر تحميل حلقة البودكاست" });
    }
  });

  app.get("/api/real-cartoons/languages", (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json({ languages: getAvailableRealCartoonLanguages() });
  });

  // --- Developer-Only Animation Learning Section (PRIMARY_ADMIN_EMAILS only) ---
  app.get("/api/animation", async (req, res) => {
    try {
      const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
      if (!admin) {
        res.status(403).json({ error: "صلاحية حصرية للمطوّر فقط." });
        return;
      }
      const uiLang = getRequestUiLang(req);
      const series = String(req.query.series ?? "all");
      const level = Number(req.query.level ?? -1);
      const search = String(req.query.search ?? "");
      const page = Math.max(0, Number(req.query.page ?? 0) || 0);
      const pageSize = Math.min(40, Math.max(6, Number(req.query.pageSize ?? 12) || 12));
      res.setHeader("Vary", "X-UI-Lang, Authorization");
      res.setHeader("Cache-Control", "private, no-store");
      const list = getAnimationList({
        series,
        level: Number.isFinite(level) ? level : -1,
        search,
        page,
        pageSize,
      });
      res.json(
        uiLang !== "ar"
          ? await localizeRealCartoonsListForUiLang(list, "en", uiLang)
          : list,
      );
    } catch (err) {
      console.error("[api/animation] list error:", err);
      res.status(500).json({ error: "تعذّر تحميل قائمة مقاطع الأنميشن." });
    }
  });

  app.get("/api/animation/:id/stream", async (req, res) => {
    const { exp, sig } = req.query;
    if (!verifyAnimationStreamToken(req.params.id, exp, sig)) {
      res.status(403).end();
      return;
    }
    const baseVideoUrl = getAnimationVideoUrlById(req.params.id);
    if (!baseVideoUrl) {
      res.status(404).end();
      return;
    }
    await handleAcceleratedCartoonStream(req, res, baseVideoUrl);
  });

  app.get("/api/animation/:id", async (req, res) => {
    try {
      const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
      if (!admin) {
        res.status(403).json({ error: "صلاحية حصرية للمطوّر فقط." });
        return;
      }
      const uiLang = getRequestUiLang(req);
      const glossDeps = {
        enHelper: englishDictHelper,
        getForeignWords: (targetLang: Parameters<typeof getLocalizedWords>[1]) =>
          getLocalizedWords(rawWords, targetLang),
      };
      res.setHeader("Vary", "X-UI-Lang, Authorization");
      res.setHeader("Cache-Control", "private, no-store");
      const ep = await getAnimationEpisodeById(req.params.id);
      if (!ep) {
        res.status(404).json({ error: "مقطع الأنميشن غير موجود" });
        return;
      }
      warmCartoonVideoStream(ep.videoUrl, {
        startSec: ep.parts[0]?.startSec,
        fullDurationSec: ep.fullEpisodeDurationSec,
      });
      const uiLocalized = await localizeRealCartoonEpisodeForUiLang(ep, "en", uiLang);
      const enriched = await enrichCartoonEpisodeWithGlosses(uiLocalized, "en", uiLang, glossDeps);
      res.json({
        ...enriched,
        spokenLineCount: ep.spokenLineCount,
        signedStreamUrl: ep.signedStreamUrl,
      });
    } catch (err) {
      console.error("[api/animation/:id] detail error:", err);
      res.status(500).json({ error: "تعذّر تحميل تفاصيل مقطع الأنميشن." });
    }
  });

  // --- Developer-Only Video + Subtitles Clip Exporter (PRIMARY_ADMIN_EMAILS only) ---
  app.post("/api/dev/export-cartoon-clip", async (req, res) => {
    try {
      const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
      if (!admin) {
        res.status(403).json({ error: "صلاحية حصرية للمطوّر فقط." });
        return;
      }
      if (isDevExportBusy()) {
        res.status(429).json({ error: "يوجد فيديو آخر قيد التجهيز حالياً. انتظر ثوانٍ وحاول مجدداً." });
        return;
      }

      const body = (req.body || {}) as {
        source?: string;
        episodeId?: string;
        lang?: string;
        startSec?: number;
        durationSec?: number;
        fullEpisode?: boolean;
        layout?: string;
        slices?: Array<{ rawStartSec?: number; durationSec?: number }>;
        includeTranslation?: boolean;
        includePronunciation?: boolean;
        includeTeacherNa?: boolean;
        antiCopyrightMode?: boolean;
        style?: {
          bgColor?: string;
          textColor?: string;
          pronColor?: string;
          transColor?: string;
          fontScale?: number;
        };
        cues?: Array<{
          startSec?: number;
          endSec?: number;
          text?: string;
          translation?: string;
          pron?: string;
        }>;
      };

      const source = body.source === "animation" ? "animation" : "cartoons";
      const episodeId = String(body.episodeId || "").trim();
      const lang = String(body.lang || "en").trim().toLowerCase();
      if (!episodeId || episodeId.length > 160) {
        res.status(400).json({ error: "معرّف الحلقة غير صالح." });
        return;
      }

      let videoUrl: string | null = null;
      let title = episodeId;
      let isRtlTarget = ["ar", "fa", "ur", "ps", "ckb", "sd", "ug", "he"].includes(
        lang.split("-")[0],
      );

      if (source === "animation") {
        const ep = await getAnimationEpisodeById(episodeId);
        if (ep) {
          videoUrl = ep.videoUrl;
          title = ep.title || ep.id;
          isRtlTarget = false;
        }
      } else {
        const isEnglish = lang === "en" || lang === "en-gb";
        const ep = isEnglish
          ? await getRealCartoonEpisodeById(episodeId)
          : hasForeignCartoonsForLang(lang)
            ? await getForeignCartoonEpisodeById(lang, episodeId)
            : null;
        if (ep) {
          videoUrl = ep.videoUrl;
          title = ep.title || ep.id;
        }
      }

      if (!videoUrl) {
        res.status(404).json({ error: "لم يتم العثور على رابط الفيديو لهذه الحلقة." });
        return;
      }

      const fullEpisode = Boolean(body.fullEpisode);
      const maxCap = fullEpisode ? 1200 : 120;
      const startSec = Math.max(0, Number(body.startSec) || 0);
      const durationSec = Math.min(maxCap, Math.max(5, Number(body.durationSec) || 60));
      const slices = Array.isArray(body.slices)
        ? body.slices
            .slice(0, 18)
            .map((s) => ({
              rawStartSec: Math.max(0, Number(s?.rawStartSec) || 0),
              durationSec: Math.max(0.5, Number(s?.durationSec) || 1),
            }))
        : undefined;

      const rawCues = Array.isArray(body.cues) ? body.cues.slice(0, 950) : [];
      const sanitizedCues: DevExportCue[] = rawCues
        .map((c) => ({
          startSec: Number(c?.startSec) || 0,
          endSec: Number(c?.endSec) || 0,
          text: String(c?.text || "").slice(0, 240),
          translation: c?.translation ? String(c.translation).slice(0, 260) : "",
          pron: c?.pron ? String(c.pron).slice(0, 220) : "",
        }))
        .filter((c) => c.text.trim().length > 0 && c.endSec > 0 && c.startSec < maxCap);

      const abortController = new AbortController();
      const onClose = () => {
        if (!res.writableEnded) abortController.abort();
      };
      req.on("close", onClose);

      let result;
      try {
        result = await renderCartoonClipWithSubtitles({
          videoUrl,
          title,
          lang,
          startSec,
          durationSec,
          slices,
          fullEpisode,
          layout: normalizeExportLayout(body.layout),
          cues: sanitizedCues,
          includeTranslation: body.includeTranslation !== false,
          includePronunciation: Boolean(body.includePronunciation),
          includeTeacherNa: Boolean(body.includeTeacherNa),
          antiCopyrightMode: Boolean(body.antiCopyrightMode),
          isRtlTarget,
          style: body.style,
          signal: abortController.signal,
        });
      } finally {
        req.off("close", onClose);
      }

      res.setHeader("Content-Type", "video/mp4");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${result.downloadName.replace(/"/g, "")}"`,
      );
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");

      const stat = fs.statSync(result.filePath);
      res.setHeader("Content-Length", String(stat.size));

      const stream = fs.createReadStream(result.filePath);
      let cleaned = false;
      const done = () => {
        if (cleaned) return;
        cleaned = true;
        result.cleanup();
      };
      stream.on("close", done);
      stream.on("error", () => {
        done();
        if (!res.headersSent) {
          res.status(500).json({ error: "تعذّر إرسال الفيديو." });
        } else {
          res.end();
        }
      });
      res.on("close", done);
      stream.pipe(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "EXPORT_FAILED";
      console.error("[api/dev/export-cartoon-clip] error:", msg);
      if (msg === "EXPORT_BUSY") {
        res.status(429).json({ error: "يوجد فيديو آخر قيد التجهيز حالياً." });
        return;
      }
      if (msg === "EXPORT_TIMEOUT") {
        res.status(504).json({ error: "استغرق تجهيز الفيديو وقتاً طويلاً. جرّب مدة أقصر (30 ث أو دقيقة)." });
        return;
      }
      if (msg === "EXPORT_CANCELLED") {
        return;
      }
      res.status(500).json({ error: "تعذّر تصدير الفيديو مع الترجمة لهذه الحلقة." });
    }
  });

  // --- Teacher Na Anime Chalkboard Lesson & Discussion Endpoints ---
  app.post("/api/teacher-na/lesson", aiLimiter, dailyAiQuota, async (req, res) => {
    try {
      const body = (req.body || {}) as {
        title?: string;
        lang?: string;
        uiLang?: string;
        windowStartSec?: number;
        windowEndSec?: number;
        lines?: Array<{
          en?: string;
          ar?: string;
          pron?: string;
          startSec?: number;
          endSec?: number;
        }>;
      };
      const title = String(body.title || "مقطع فيديو").slice(0, 140);
      const lang = String(body.lang || "en").slice(0, 16);
      const uiLang = String(body.uiLang || "ar").slice(0, 16);
      const windowStartSec = Math.max(0, Number(body.windowStartSec) || 0);
      const windowEndSec = Math.max(windowStartSec + 5, Number(body.windowEndSec) || 90);
      const lines = Array.isArray(body.lines)
        ? body.lines
            .slice(0, 45)
            .map((l) => ({
              en: String(l?.en || "").slice(0, 240),
              ar: l?.ar ? String(l.ar).slice(0, 240) : undefined,
              pron: l?.pron ? String(l.pron).slice(0, 240) : undefined,
              startSec: Number(l?.startSec) || 0,
              endSec: Number(l?.endSec) || 0,
            }))
            .filter((l) => l.en.trim().length > 0)
        : [];

      const lesson = await generateTeacherNaLesson({
        title,
        lang,
        uiLang,
        windowStartSec,
        windowEndSec,
        lines,
      });
      res.json(lesson);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      console.error("[api/teacher-na/lesson] error:", msg);
      if (msg.includes("MISSING_GEMINI_API_KEY")) {
        res.status(503).json({ error: "مفتاح Gemini API غير مضبوط. تحقّق من Settings > Secrets." });
        return;
      }
      if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
        res.status(429).json({ error: "تم تجاوز حد الطلبات مؤقتاً. انتظر لحظات وحاول مجدداً." });
        return;
      }
      res.status(500).json({ error: "تعذّر تجهيز درس الأستاذة نا حالياً." });
    }
  });

  app.post("/api/teacher-na/discuss", aiLimiter, dailyAiQuota, async (req, res) => {
    try {
      const body = (req.body || {}) as {
        title?: string;
        lang?: string;
        lines?: Array<{ en?: string; ar?: string }>;
        words?: Array<{ word?: string; meaningAr?: string }>;
        history?: Array<{ role?: string; text?: string }>;
        userMessage?: string;
      };
      const userMessage = String(body.userMessage || "").trim().slice(0, 500);
      if (!userMessage) {
        res.status(400).json({ error: "يرجى كتابة سؤالك للأستاذة نا أولاً." });
        return;
      }

      const reply = await discussWithTeacherNa({
        title: String(body.title || "مقطع فيديو").slice(0, 140),
        lang: String(body.lang || "en").slice(0, 16),
        lines: Array.isArray(body.lines)
          ? body.lines.slice(0, 24).map((l) => ({
              en: String(l?.en || "").slice(0, 220),
              ar: l?.ar ? String(l.ar).slice(0, 220) : undefined,
            }))
          : [],
        words: Array.isArray(body.words)
          ? body.words.slice(0, 6).map((w) => ({
              word: String(w?.word || "").slice(0, 80),
              meaningAr: String(w?.meaningAr || "").slice(0, 120),
            }))
          : [],
        history: Array.isArray(body.history)
          ? body.history.slice(-8).map((h) => ({
              role: h?.role === "user" ? "user" : "teacher",
              text: String(h?.text || "").slice(0, 400),
            }))
          : [],
        userMessage,
      });

      res.json(reply);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      console.error("[api/teacher-na/discuss] error:", msg);
      if (msg.includes("MISSING_GEMINI_API_KEY")) {
        res.status(503).json({ error: "مفتاح Gemini API غير مضبوط. تحقّق من Settings > Secrets." });
        return;
      }
      res.status(500).json({ error: "تعذّر إرسال رسالتك للأستاذة نا. حاول مجدداً." });
    }
  });

  // Developer-only raw full MP4 proxy stream download (for downloading the full source movie/episode directly)
  app.get("/api/dev/download-full-video", async (req, res) => {
    try {
      const token =
        typeof req.query.token === "string" && req.query.token.trim()
          ? `Bearer ${req.query.token.trim()}`
          : req.header("authorization");
      const admin = await verifyPrimaryAdminRequest(token);
      if (!admin) {
        res.status(403).json({ error: "صلاحية حصرية للمطوّر فقط." });
        return;
      }
      const source = req.query.source === "animation" ? "animation" : "cartoons";
      const episodeId = String(req.query.episodeId || "").trim();
      const lang = String(req.query.lang || "en").trim().toLowerCase();
      if (!episodeId) {
        res.status(400).json({ error: "معرّف الحلقة غير صالح." });
        return;
      }

      let videoUrl: string | null = null;
      let title = episodeId;
      if (source === "animation") {
        const ep = await getAnimationEpisodeById(episodeId);
        if (ep) {
          videoUrl = ep.videoUrl;
          title = ep.title || ep.id;
        }
      } else {
        const isEnglish = lang === "en" || lang === "en-gb";
        const ep = isEnglish
          ? await getRealCartoonEpisodeById(episodeId)
          : hasForeignCartoonsForLang(lang)
            ? await getForeignCartoonEpisodeById(lang, episodeId)
            : null;
        if (ep) {
          videoUrl = ep.videoUrl;
          title = ep.title || ep.id;
        }
      }
      if (!videoUrl) {
        res.status(404).json({ error: "لم يتم العثور على رابط الفيديو." });
        return;
      }

      const safeName =
        title
          .replace(/[^a-zA-Z0-9_-]+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 40) || episodeId;

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${safeName}-full.mp4"`,
      );
      await handleAcceleratedCartoonStream(req, res, videoUrl);
    } catch (err) {
      console.error("[api/dev/download-full-video] error:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: "تعذّر تحميل الفيديو الكامل." });
      }
    }
  });

  app.get("/api/real-cartoons", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const series = String(req.query.series ?? "all");
    const level = Number(req.query.level ?? -1);
    const search = String(req.query.search ?? "");
    const page = Math.max(0, Number(req.query.page ?? 0) || 0);
    const pageSize = Math.min(40, Math.max(6, Number(req.query.pageSize ?? 16) || 16));
    res.setHeader("Vary", "X-UI-Lang");

    if (lang !== "en" && lang !== "en-gb" && hasForeignCartoonsForLang(lang)) {
      const foreignList = await getForeignCartoonsList(lang, {
        series,
        level: Number.isFinite(level) ? level : -1,
        search,
        page,
        pageSize,
      });
      res.json(
        uiLang !== "ar"
          ? await localizeRealCartoonsListForUiLang(foreignList, lang, uiLang)
          : foreignList,
      );
      return;
    }

    const list = getRealCartoonsList({
      series,
      level: Number.isFinite(level) ? level : -1,
      search,
      page,
      pageSize,
    });
    const baseList = isBritishLang(lang) ? convertRealCartoonListToBritish(list) : list;
    res.json(
      uiLang !== "ar"
        ? await localizeRealCartoonsListForUiLang(baseList, lang, uiLang)
        : baseList,
    );
  });

  app.get("/api/real-cartoons/:id/stream", async (req, res) => {
    const reqLang = typeof req.query.lang === "string" ? req.query.lang : undefined;
    const baseVideoUrl =
      (reqLang && reqLang !== "en" && reqLang !== "en-gb"
        ? getForeignCartoonVideoUrlById(req.params.id, reqLang)
        : null) ??
      getRealCartoonVideoUrlById(req.params.id) ??
      getForeignCartoonVideoUrlById(req.params.id, reqLang);
    if (!baseVideoUrl) {
      res.status(404).end();
      return;
    }

    await handleAcceleratedCartoonStream(req, res, baseVideoUrl);
  });

  app.post("/api/real-cartoons/:id/transcribe", aiLimiter, dailyAiQuota, async (req, res) => {
    const lang = String(req.query.lang ?? (req.body as { lang?: string } | undefined)?.lang ?? "en");
    const rawPart = Number(
      req.query.part ?? (req.body as { partNumber?: number } | undefined)?.partNumber ?? NaN,
    );
    const partNumber = Number.isFinite(rawPart) && rawPart > 0 ? Math.floor(rawPart) : undefined;
    const uiLang = getRequestUiLang(req);
    const glossDeps = {
      enHelper: englishDictHelper,
      getForeignWords: (targetLang: Parameters<typeof getLocalizedWords>[1]) =>
        getLocalizedWords(rawWords, targetLang),
    };
    res.setHeader("Vary", "X-UI-Lang");

    try {
      const isEnglish = lang === "en" || lang === "en-gb";
      let baseEpisode = isEnglish
        ? await getRealCartoonEpisodeById(req.params.id)
        : hasForeignCartoonsForLang(lang)
          ? await getForeignCartoonEpisodeById(lang, req.params.id)
          : null;

      if (!baseEpisode) {
        res.status(404).json({ error: "المقطع الكرتوني غير موجود" });
        return;
      }

      const transcribed = await transcribeCartoonEpisodeAudio({
        episode: baseEpisode,
        lang,
        partNumber,
      });

      if (isEnglish) {
        const { prevId, nextId } = getRealCartoonAdjacentIds(transcribed.index);
        baseEpisode = { ...transcribed, prevId, nextId, nativeAudioMatchesLang: true };
      } else {
        baseEpisode = { ...transcribed, nativeAudioMatchesLang: true };
      }

      const britishAdjusted = isBritishLang(lang)
        ? convertRealCartoonEpisodeToBritish(baseEpisode)
        : baseEpisode;
      const uiLocalized = await localizeRealCartoonEpisodeForUiLang(britishAdjusted, lang, uiLang);
      res.json(await enrichCartoonEpisodeWithGlosses(uiLocalized, lang, uiLang, glossDeps));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "TRANSCRIBE_FAILED";
      console.warn("[cartoon-transcribe-route]", req.params.id, lang, msg);
      const status = msg === "TRANSCRIBE_API_KEY_MISSING" ? 503 : 502;
      res.status(status).json({ error: "تعذر استخراج الترجمة تلقائياً، يمكنك الاستماع للصوت الأصلي" });
    }
  });

  app.get("/api/real-cartoons/:id", async (req, res) => {
    let lang = String(req.query.lang ?? "en");
    const idPrefixMatch = req.params.id.match(/^([a-z]{2,3})-\d+$/i);
    if (idPrefixMatch && idPrefixMatch[1].toLowerCase() !== "real") {
      const candidate = idPrefixMatch[1].toLowerCase();
      if (hasForeignCartoonsForLang(candidate)) {
        lang = candidate;
      }
    }
    const uiLang = getRequestUiLang(req);
    const glossDeps = {
      enHelper: englishDictHelper,
      getForeignWords: (targetLang: Parameters<typeof getLocalizedWords>[1]) =>
        getLocalizedWords(rawWords, targetLang),
    };
    res.setHeader("Vary", "X-UI-Lang");

    if (lang !== "en" && lang !== "en-gb" && hasForeignCartoonsForLang(lang)) {
      const foreignEp = await getForeignCartoonEpisodeById(lang, req.params.id);
      if (!foreignEp) {
        res.status(404).json({ error: "المقطع الكرتوني غير موجود" });
        return;
      }
      warmCartoonVideoStream(foreignEp.videoUrl, {
        startSec: foreignEp.parts?.[0]?.startSec ?? 0,
        fullDurationSec: foreignEp.fullEpisodeDurationSec,
      });
      const uiLocalized = await localizeRealCartoonEpisodeForUiLang(foreignEp, lang, uiLang);
      const hasLines = uiLocalized.parts.some((p) => p.lines.length > 0);
      res.json(
        hasLines
          ? await enrichCartoonEpisodeWithGlosses(uiLocalized, lang, uiLang, glossDeps)
          : uiLocalized,
      );
      return;
    }

    const episode = await getRealCartoonEpisodeById(req.params.id);
    if (!episode) {
      res.status(404).json({ error: "المقطع الكرتوني الحقيقي غير موجود" });
      return;
    }
    warmCartoonVideoStream(episode.videoUrl, {
      startSec: episode.parts?.[0]?.startSec ?? 0,
      fullDurationSec: episode.fullEpisodeDurationSec,
    });
    const { prevId, nextId } = getRealCartoonAdjacentIds(episode.index);
    const payload = { ...episode, prevId, nextId, nativeAudioMatchesLang: true };
    const basePayload = isBritishLang(lang) ? convertRealCartoonEpisodeToBritish(payload) : payload;
    const uiLocalized = await localizeRealCartoonEpisodeForUiLang(basePayload, lang, uiLang);
    const hasLines = uiLocalized.parts.some((p) => p.lines.length > 0);
    res.json(
      hasLines
        ? await enrichCartoonEpisodeWithGlosses(uiLocalized, lang, uiLang, glossDeps)
        : uiLocalized,
    );
  });

  app.get("/api/school/countries", (_req, res) => {
    res.json(getArabCountriesList());
  });

  app.get("/api/school/grades", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const country = String(req.query.country ?? "iq").toLowerCase().trim() || "iq";
    const uiLang = getRequestUiLang(req);
    const data = getGradesSummaryForCountry(country);
    const cacheKey = `grades_summary_${country}`;
    const base = isTargetForeignLang(lang)
      ? await localizeSchoolPayload(data, cacheKey, lang)
      : isBritishLang(lang)
        ? convertSchoolPayloadToBritish(data)
        : data;
    res.setHeader("Vary", "X-UI-Lang");
    res.json(await localizeSchoolPayloadForUiLang(base, cacheKey, lang, uiLang));
  });

  app.get("/api/school/resources-summary", (req, res) => {
    const country = String(req.query.country ?? "iq").toLowerCase().trim() || "iq";
    res.json(getResourcesSummaryForCountry(country));
  });

  app.get("/api/school/grade/:id/resources", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const resources = getUnifiedSchoolGradeResources(req.params.id);
    if (!resources) {
      res.status(404).json({ error: "موارد هذا الصف غير متوفرة" });
      return;
    }
    const base = isTargetForeignLang(lang)
      ? await localizeSchoolPayload(resources, `resources_${req.params.id}`, lang)
      : isBritishLang(lang)
        ? convertSchoolPayloadToBritish(resources)
        : resources;
    res.setHeader("Vary", "X-UI-Lang");
    res.json(await localizeSchoolPayloadForUiLang(base, `resources_${req.params.id}`, lang, uiLang));
  });

  app.get("/api/school/grade/:id/activity-booklet", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    let grade = getUnifiedSchoolGradeById(req.params.id);
    let resources = getUnifiedSchoolGradeResources(req.params.id);
    if (grade && resources) {
      if (isTargetForeignLang(lang)) {
        [grade, resources] = await Promise.all([
          localizeSchoolPayload(grade, `grade_${req.params.id}`, lang),
          localizeSchoolPayload(resources, `resources_${req.params.id}`, lang),
        ]);
      } else if (isBritishLang(lang)) {
        grade = convertSchoolPayloadToBritish(grade);
        resources = convertSchoolPayloadToBritish(resources);
      }
    }
    const html = renderActivityBookletHtml(req.params.id, grade, resources, lang);
    if (!html) {
      res.status(404).send("Activity booklet not found");
      return;
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    if (req.query.download === "1") {
      const safeId = req.params.id.replace(/[^a-z0-9-]/gi, "");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="activity-book-${safeId}.html"`,
      );
    }
    res.send(html);
  });

  app.get("/api/school/grade/:id", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const grade = getUnifiedSchoolGradeById(req.params.id);
    if (!grade) {
      res.status(404).json({ error: "الصف الدراسي غير موجود" });
      return;
    }
    const base = isTargetForeignLang(lang)
      ? await localizeSchoolPayload(grade, `grade_${req.params.id}`, lang)
      : isBritishLang(lang)
        ? convertSchoolPayloadToBritish(grade)
        : grade;
    res.setHeader("Vary", "X-UI-Lang");
    res.json(await localizeSchoolPayloadForUiLang(base, `grade_${req.params.id}`, lang, uiLang));
  });

  app.get("/api/school/lesson/:id", async (req, res) => {
    const lang = String(req.query.lang ?? "en");
    const uiLang = getRequestUiLang(req);
    const found = getUnifiedSchoolLessonById(req.params.id);
    if (!found) {
      res.status(404).json({ error: "الدرس غير موجود" });
      return;
    }
    const base = isTargetForeignLang(lang)
      ? await localizeSchoolPayload(found, `lesson_${req.params.id}`, lang)
      : isBritishLang(lang)
        ? convertSchoolPayloadToBritish(found)
        : found;
    res.setHeader("Vary", "X-UI-Lang");
    res.json(await localizeSchoolPayloadForUiLang(base, `lesson_${req.params.id}`, lang, uiLang));
  });

  app.options("/api/tts", (_req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-UI-Lang");
    res.setHeader("Access-Control-Max-Age", "86400");
    res.sendStatus(204);
  });

  app.get("/api/tts", ttsLimiter, dailyTtsQuota, async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-UI-Lang");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    const text = String(req.query.q ?? req.query.text ?? "").trim();
    const lang = String(req.query.tl ?? req.query.lang ?? "en");
    const rate = Number(req.query.rate ?? 1.0);
    const rawVoice = typeof req.query.voice === "string" ? req.query.voice.trim() : "m1";
    const voice = rawVoice || "m1";
    const style = req.query.style === "podcast" ? "podcast" : "default";
    if (!text) {
      res.status(400).json({ error: "النص مطلوب" });
      return;
    }
    try {
      const baseLang = lang.trim().toLowerCase().replace(/_/g, "-").split("-")[0] || "en";
      const isNonLatinVoice = /^(zh|yue|ja|ko|ru|uk|bg|sr|mk|be|ar|fa|ur|ps|he|el|hi|bn|ta|te|mr|gu|kn|ml|pa|si|ne|th|lo|my|km|ka|hy|am)$/.test(baseLang);
      const latinCount = (text.match(/[A-Za-z]/g) || []).length;
      const nativeCount = (
        text.match(/[\u0370-\u03FF\u0400-\u052F\u0590-\u06FF\u0900-\u0DFF\u0E00-\u0EFF\u1000-\u109F\u1100-\u11FF\u1200-\u137F\u1780-\u17FF\u3040-\u30FF\u3130-\u318F\u3400-\u9FFF\uAC00-\uD7AF]/g) || []
      ).length;
      const effectiveTtsLang =
        isNonLatinVoice &&
        latinCount >= 3 &&
        (nativeCount === 0 || (latinCount >= 6 && nativeCount / (latinCount + nativeCount) < 0.15))
          ? "en-US"
          : lang;
      const { buffer, contentType } = await synthesizeMaleSpeech({
        text,
        lang: effectiveTtsLang,
        rate: Number.isFinite(rate) ? rate : style === "podcast" ? 1.0 : 0.9,
        voice: voice as "m1" | "m2" | "m3" | "f1" | "f2" | "f3" | "a" | "b",
        style,
      });
      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Length", String(buffer.length));
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.send(buffer);
    } catch {
      res.status(503).json({ error: "تعذر توليد الصوت حالياً" });
    }
  });

  app.options("/api/tts/vocab", (_req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-UI-Lang");
    res.setHeader("Access-Control-Max-Age", "86400");
    res.sendStatus(204);
  });

  app.get("/api/tts/vocab", ttsLimiter, dailyTtsQuota, async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-UI-Lang");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    const text = String(req.query.q ?? req.query.text ?? "").trim().slice(0, 240);
    const rawLang = String(req.query.tl ?? req.query.lang ?? "en").trim().toLowerCase().replace(/_/g, "-");
    if (!text) {
      res.status(400).json({ error: "الكلمة مطلوبة" });
      return;
    }
    try {
      const normalizedLang =
        rawLang === "en-gb" || rawLang === "en-uk"
          ? "en-gb"
          : rawLang === "zh-cn" || rawLang === "zh-tw"
            ? rawLang
            : rawLang.split("-")[0] || "en";
      const result =
        normalizedLang === "en" || normalizedLang === "en-gb"
          ? await synthesizeMaleSpeech({
              text,
              lang: normalizedLang,
              rate: 0.94,
              voice: "f1",
            }).catch(() => synthesizeWithGoogleTranslateTts(text, normalizedLang))
          : await synthesizeWithGoogleTranslateTts(text, normalizedLang);
      if (!result) {
        res.status(503).json({ error: "تعذر تحميل نطق الكلمة حالياً" });
        return;
      }
      res.setHeader("Content-Type", result.contentType);
      res.setHeader("Content-Length", String(result.buffer.length));
      res.setHeader("Cache-Control", "public, max-age=604800");
      res.send(result.buffer);
    } catch {
      res.status(503).json({ error: "تعذر تحميل نطق الكلمة حالياً" });
    }
  });

  app.post("/api/ai/evaluate-reading", appCheckMiddleware, aiLimiter, dailyAiQuota, async (req, res) => {
    try {
      const uiLang =
        typeof req.body?.uiLang === "string" ? normalizeUiLang(req.body.uiLang) : getRequestUiLang(req);
      const result = await evaluateStoryLineReading({
        targetLine: String(req.body?.targetLine ?? ""),
        arabicLine:
          typeof req.body?.arabicLine === "string" ? req.body.arabicLine : undefined,
        storyTitle:
          typeof req.body?.storyTitle === "string" ? req.body.storyTitle : undefined,
        liveTranscript:
          typeof req.body?.liveTranscript === "string"
            ? req.body.liveTranscript
            : undefined,
        audioBase64:
          typeof req.body?.audioBase64 === "string" ? req.body.audioBase64 : undefined,
        audioMimeType:
          typeof req.body?.audioMimeType === "string" ? req.body.audioMimeType : undefined,
        lang: typeof req.body?.lang === "string" ? req.body.lang : undefined,
        uiLang,
      });
      res.json(result);
    } catch (error) {
      const mapped = mapGeminiError(error);
      const customStatus = (error as { status?: number })?.status;
      if (customStatus === 400 && error instanceof Error) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/vision-vocab/analyze", appCheckMiddleware, aiLimiter, dailyAiQuota, express.json({ limit: "6mb" }), async (req, res) => {
    try {
      const uiLang =
        typeof req.body?.uiLang === "string" ? normalizeUiLang(req.body.uiLang) : getRequestUiLang(req);
      const focusBoxRaw = Array.isArray(req.body?.focusBox) && req.body.focusBox.length === 4
        ? (req.body.focusBox.map(Number) as [number, number, number, number])
        : undefined;
      const tapPointRaw = Array.isArray(req.body?.tapPoint) && req.body.tapPoint.length === 2
        ? (req.body.tapPoint.map(Number) as [number, number])
        : undefined;

      const result = await analyzeImageVocabulary({
        imageBase64: typeof req.body?.imageBase64 === "string" ? req.body.imageBase64 : "",
        mimeType: typeof req.body?.mimeType === "string" ? req.body.mimeType : undefined,
        contextBase64: typeof req.body?.contextBase64 === "string" ? req.body.contextBase64 : undefined,
        contextMimeType:
          typeof req.body?.contextMimeType === "string" ? req.body.contextMimeType : undefined,
        focusMode: req.body?.focusMode === "single" ? "single" : "scene",
        focusBox: focusBoxRaw,
        tapPoint: tapPointRaw,
        lang: typeof req.body?.lang === "string" ? req.body.lang : "en",
        uiLang,
      });
      res.json(result);
    } catch (error) {
      const mapped = mapGeminiError(error);
      const customStatus = (error as { status?: number })?.status;
      if (customStatus === 400 && error instanceof Error) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/sign-language/interpret", appCheckMiddleware, aiLimiter, dailyAiQuota, express.json({ limit: "6mb" }), async (req, res) => {
    try {
      const result = await interpretCameraSign({
        imageBase64: typeof req.body?.imageBase64 === "string" ? req.body.imageBase64 : "",
        mimeType: typeof req.body?.mimeType === "string" ? req.body.mimeType : undefined,
        captureKind: req.body?.captureKind === "sequence-grid" ? "sequence-grid" : "single",
        signSystemCode: typeof req.body?.signSystemCode === "string" ? req.body.signSystemCode : undefined,
        signSystemName: typeof req.body?.signSystemName === "string" ? req.body.signSystemName : undefined,
        spokenLang: typeof req.body?.spokenLang === "string" ? req.body.spokenLang : undefined,
      });
      res.json(result);
    } catch (error) {
      const mapped = mapGeminiError(error);
      const customStatus = (error as { status?: number })?.status;
      if (customStatus === 400 && error instanceof Error) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/ai/chat", appCheckMiddleware, aiLimiter, dailyAiQuota, async (req, res) => {
    try {
      const uiLang =
        typeof req.body?.uiLang === "string" ? normalizeUiLang(req.body.uiLang) : getRequestUiLang(req);
      const result = await chatWithCoach({
        message: typeof req.body?.message === "string" ? req.body.message : undefined,
        audioBase64:
          typeof req.body?.audioBase64 === "string" ? req.body.audioBase64 : undefined,
        audioMimeType:
          typeof req.body?.audioMimeType === "string" ? req.body.audioMimeType : undefined,
        storyTitle:
          typeof req.body?.storyTitle === "string" ? req.body.storyTitle : undefined,
        currentLine:
          typeof req.body?.currentLine === "string" ? req.body.currentLine : undefined,
        currentArabic:
          typeof req.body?.currentArabic === "string"
            ? req.body.currentArabic
            : undefined,
        lastMistakes: Array.isArray(req.body?.lastMistakes)
          ? req.body.lastMistakes
          : undefined,
        history: Array.isArray(req.body?.history) ? req.body.history : undefined,
        lang: typeof req.body?.lang === "string" ? req.body.lang : undefined,
        uiLang,
      });
      res.json(result);
    } catch (error) {
      const mapped = mapGeminiError(error);
      const customStatus = (error as { status?: number })?.status;
      if (customStatus === 400 && error instanceof Error) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/ai/tts", appCheckMiddleware, ttsLimiter, dailyTtsQuota, async (req, res) => {
    const text = String(req.body?.text ?? "").trim();
    const lang = typeof req.body?.lang === "string" ? req.body.lang : undefined;
    const uiLang =
      typeof req.body?.uiLang === "string" ? normalizeUiLang(req.body.uiLang) : getRequestUiLang(req);
    if (!text) {
      res.status(400).json({ error: "النص مطلوب" });
      return;
    }
    try {
      const { buffer, contentType } = await synthesizeCoachSpeech({
        text,
        lang: lang || uiLang,
        uiLang,
      });
      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Length", String(buffer.length));
      res.send(buffer);
    } catch {
      try {
        const { buffer, contentType } = await synthesizeMaleSpeech({
          text,
          lang: uiLang || lang || "ar",
          rate: 0.96,
        });
        res.setHeader("Content-Type", contentType);
        res.setHeader("Content-Length", String(buffer.length));
        res.send(buffer);
      } catch {
        res.status(503).json({ error: "تعذر توليد صوت المعلم حالياً" });
      }
    }
  });

  app.post("/api/ai/dialogue/turn", appCheckMiddleware, aiLimiter, dailyAiQuota, async (req, res) => {
    try {
      const action = req.body?.action === "start" ? "start" : "reply";
      const uiLang = getRequestUiLang(req);
      const partner =
        req.body?.partner === "na" || req.body?.partner === "duo" ? req.body.partner : "ni";
      const levelMode =
        req.body?.levelMode === "beginner" ||
        req.body?.levelMode === "intermediate" ||
        req.body?.levelMode === "advanced"
          ? req.body.levelMode
          : "auto";
      const rawCtx =
        req.body?.context && typeof req.body.context === "object"
          ? (req.body.context as Record<string, unknown>)
          : {};
      const result = await runVoiceDialogueTurn({
        action,
        partner,
        levelMode,
        topic: typeof req.body?.topic === "string" ? req.body.topic : undefined,
        customTopic: typeof req.body?.customTopic === "string" ? req.body.customTopic : undefined,
        userText: typeof req.body?.userText === "string" ? req.body.userText : undefined,
        audioBase64:
          typeof req.body?.audioBase64 === "string" ? req.body.audioBase64 : undefined,
        audioMimeType:
          typeof req.body?.audioMimeType === "string" ? req.body.audioMimeType : undefined,
        history: Array.isArray(req.body?.history) ? req.body.history : undefined,
        context: {
          ...rawCtx,
          uiLang: typeof rawCtx.uiLang === "string" ? rawCtx.uiLang : uiLang,
        },
      });
      res.json(result);
    } catch (error) {
      const mapped = mapGeminiError(error);
      const customStatus = (error as { status?: number })?.status;
      if (customStatus === 400 && error instanceof Error) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/ni/chat-stream", appCheckMiddleware, aiLimiter, dailyAiQuota, async (req, res) => {
    let headersSent = false;
    const ensureSseHeaders = () => {
      if (headersSent) return;
      headersSent = true;
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders?.();
    };

    try {
      const message = typeof req.body?.message === "string" ? req.body.message : "";
      const mode = typeof req.body?.mode === "string" ? req.body.mode : undefined;
      const persona = req.body?.persona === "na" ? "na" : "ni";
      const history = Array.isArray(req.body?.history) ? req.body.history : undefined;
      const context =
        req.body?.context && typeof req.body.context === "object"
          ? req.body.context
          : undefined;

      const result = await streamChatWithNi({
        message,
        mode,
        persona,
        history,
        context,
        onDelta: (cleanTextSoFar) => {
          ensureSseHeaders();
          res.write(`data: ${JSON.stringify({ text: cleanTextSoFar })}\n\n`);
        },
      });

      ensureSseHeaders();
      res.write(`data: ${JSON.stringify({ done: true, ...result })}\n\n`);
      res.end();
    } catch (error) {
      const mapped = mapGeminiError(error);
      const customStatus = (error as { status?: number })?.status;
      const status = customStatus === 400 ? 400 : mapped.status;
      const msg =
        customStatus === 400 && error instanceof Error ? error.message : mapped.message;

      if (!headersSent && !res.headersSent) {
        res.status(status).json({ error: msg });
        return;
      }
      try {
        res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
        res.end();
      } catch {
        // ignore closed socket
      }
    }
  });

  app.post("/api/ni/plan", appCheckMiddleware, aiLimiter, dailyAiQuota, async (req, res) => {
    try {
      const result = await generateNiStudyPlan({
        level: typeof req.body?.level === "string" ? req.body.level : "مبتدئ",
        scheduleType:
          typeof req.body?.scheduleType === "string"
            ? req.body.scheduleType
            : "جدول أسبوعي متكامل",
        dailyTime:
          typeof req.body?.dailyTime === "string" ? req.body.dailyTime : "30 دقيقة يومياً",
        focus: typeof req.body?.focus === "string" ? req.body.focus : undefined,
        notes: typeof req.body?.notes === "string" ? req.body.notes : undefined,
        persona: req.body?.persona === "na" ? "na" : "ni",
        context:
          req.body?.context && typeof req.body.context === "object"
            ? req.body.context
            : undefined,
      });
      res.json(result);
    } catch (error) {
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/ni/chat", appCheckMiddleware, aiLimiter, dailyAiQuota, async (req, res) => {
    try {
      const result = await chatWithNi({
        message: typeof req.body?.message === "string" ? req.body.message : "",
        mode: typeof req.body?.mode === "string" ? req.body.mode : undefined,
        persona: req.body?.persona === "na" ? "na" : "ni",
        history: Array.isArray(req.body?.history) ? req.body.history : undefined,
        context:
          req.body?.context && typeof req.body.context === "object"
            ? req.body.context
            : undefined,
      });
      res.json(result);
    } catch (error) {
      const mapped = mapGeminiError(error);
      const customStatus = (error as { status?: number })?.status;
      if (customStatus === 400 && error instanceof Error) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/practice/recognize-handwriting", appCheckMiddleware, aiLimiter, dailyAiQuota, async (req, res) => {
    try {
      const imageBase64 =
        typeof req.body?.imageBase64 === "string" ? req.body.imageBase64 : "";
      const lang = typeof req.body?.lang === "string" ? req.body.lang : "en";
      const result = await recognizeHandwritingImage({ imageBase64, lang });
      res.json(result);
    } catch (error) {
      const customStatus = (error as { status?: number })?.status;
      if (customStatus && error instanceof Error) {
        res.status(customStatus).json({ error: error.message });
        return;
      }
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.get("/api/analytics/stats", (req, res) => {
    const dateKey = typeof req.query.date === "string" ? req.query.date : undefined;
    res.setHeader("Cache-Control", "no-store");
    res.json(getAnalyticsStats(dateKey));
  });

  app.post("/api/analytics/visit", analyticsLimiter, (req, res) => {
    const snapshot = recordServerVisit({
      visitorId: typeof req.body?.visitorId === "string" ? req.body.visitorId : undefined,
      dateKey: typeof req.body?.dateKey === "string" ? req.body.dateKey : undefined,
      alreadyRegisteredLocally: Boolean(req.body?.alreadyRegisteredLocally),
      alreadyCheckedInTodayLocally: Boolean(req.body?.alreadyCheckedInTodayLocally),
    });
    res.json(snapshot);
  });

  app.post("/api/analytics/usage", analyticsLimiter, (req, res) => {
    const snapshot = recordServerUsage({
      visitorId: typeof req.body?.visitorId === "string" ? req.body.visitorId : undefined,
      dateKey: typeof req.body?.dateKey === "string" ? req.body.dateKey : undefined,
      deltaSeconds: typeof req.body?.deltaSeconds === "number" ? req.body.deltaSeconds : Number(req.body?.deltaSeconds),
    });
    res.json(snapshot);
  });

  app.post("/api/analytics/sync", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية مزامنة الإحصائيات حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const snapshot = mergeExternalAnalyticsStats({
      dateKey: typeof req.body?.dateKey === "string" ? req.body.dateKey : undefined,
      totalUsers: Number(req.body?.totalUsers),
      dailyUsers: Number(req.body?.dailyUsers),
      totalUsageSeconds: Number(req.body?.totalUsageSeconds),
      dailyUsageSeconds: Number(req.body?.dailyUsageSeconds),
    });
    res.json(snapshot);
  });

  app.post("/api/location/resolve", analyticsLimiter, async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const lat = Number(req.body?.lat);
    const lng = Number(req.body?.lng);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ error: "إحداثيات الموقع الجغرافي غير صالحة." });
      return;
    }
    const resolved = await resolveCoordinatesToLocation(lat, lng);
    res.setHeader("Cache-Control", "no-store");
    res.json(resolved);
  });

  app.post("/api/presence/heartbeat", analyticsLimiter, async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
    const record = upsertLivePresence({
      userId: caller.uid,
      accountType: caller.uid.startsWith("u_") ? "quick" : "google",
      displayName: typeof body.displayName === "string" ? body.displayName : undefined,
      avatarUrl: typeof body.avatarUrl === "string" ? body.avatarUrl : undefined,
      email: caller.email,
      countryCode: typeof body.countryCode === "string" ? body.countryCode : undefined,
      countryNameAr: typeof body.countryNameAr === "string" ? body.countryNameAr : undefined,
      city: typeof body.city === "string" ? body.city : undefined,
      region: typeof body.region === "string" ? body.region : undefined,
      timezone: typeof body.timezone === "string" ? body.timezone : undefined,
      lat: typeof body.lat === "number" ? body.lat : undefined,
      lng: typeof body.lng === "number" ? body.lng : undefined,
      locationSource:
        body.locationSource === "gps" ||
        body.locationSource === "network" ||
        body.locationSource === "timezone"
          ? body.locationSource
          : undefined,
      permissionState:
        body.permissionState === "granted" ||
        body.permissionState === "denied" ||
        body.permissionState === "prompt" ||
        body.permissionState === "unsupported"
          ? body.permissionState
          : undefined,
      currentPath: typeof body.currentPath === "string" ? body.currentPath : "/",
      learningLang: typeof body.learningLang === "string" ? body.learningLang : "en",
      deviceType:
        body.deviceType === "phone" || body.deviceType === "tablet" || body.deviceType === "desktop"
          ? body.deviceType
          : "phone",
      offline: Boolean(body.offline),
    });
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true, countryCode: record.countryCode, lastSeenAt: record.lastSeenAt });
  });

  app.get("/api/admin/live-users", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({
        error: "صلاحية عرض بيانات المتصلين والمواقع حصرية لمطوّر التطبيق فقط.",
      });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json(getAdminLiveUsersSnapshot());
  });

  app.get("/api/app-config/nir-pass", (_req, res) => {
    const flags = getAppFeatureFlags();
    res.setHeader("Cache-Control", "no-store");
    res.json({
      publishedForAll: flags.nirPassPublishedForAll,
      updatedAt: flags.updatedAt,
    });
  });

  app.get("/api/app-config/public-bundle", async (_req, res) => {
    const bundle = await getCachedPublicAppConfigBundle();
    if (!bundle) {
      res.status(503).json({ ok: false });
      return;
    }
    res.setHeader("Cache-Control", "public, max-age=120");
    res.json({ ok: true, ...bundle });
  });

  app.post("/api/admin/app-config/invalidate", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية حصرية للمطوّر فقط." });
      return;
    }
    invalidatePublicAppConfigCache();
    invalidateLeaderboardFsCache();
    res.json({ ok: true });
  });

  app.post("/api/admin/app-config/nir-pass", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      recordSecurityEvent({
        type: "PRIMARY_ADMIN_DENIED",
        severity: "high",
        ip: getClientIpAddress(req),
        path: req.originalUrl,
      });
      res.status(403).json({
        error: "صلاحية نشر أو إخفاء النير باس للجميع حصرية بمطوّر التطبيق فقط.",
      });
      return;
    }
    const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
    if (typeof body.publishedForAll !== "boolean") {
      res.status(400).json({ error: "قيمة التفعيل غير صالحة." });
      return;
    }
    const updated = setNirPassPublishedForAll(body.publishedForAll, admin.uid);
    invalidatePublicAppConfigCache();
    res.setHeader("Cache-Control", "no-store");
    res.json({
      ok: true,
      publishedForAll: updated.nirPassPublishedForAll,
      updatedAt: updated.updatedAt,
    });
  });

  app.get("/api/leaderboard/today", (req, res) => {
    const dateKey =
      typeof req.query.date === "string" ? req.query.date : getTodayDateKeyServer();
    res.setHeader("Cache-Control", "no-store");
    res.json({
      dateKey,
      entries: getPublicLeaderboardToday(dateKey),
    });
  });

  app.get("/api/leaderboard/fs-cache", async (req, res) => {
    const dateKey =
      typeof req.query.date === "string" ? req.query.date.trim() : getTodayDateKeyServer();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      res.status(400).json({ ok: false, error: "Invalid date" });
      return;
    }
    let force = false;
    if (req.query.force === "1" && req.header("authorization")) {
      const admin = await verifyDeveloperAdminRequest(req.header("authorization")).catch(() => null);
      force = Boolean(admin);
    }
    const todayKey = getTodayDateKeyServer();
    const entries = await getCachedFirestoreLeaderboardDay(dateKey, todayKey, force);
    if (entries === null) {
      res.status(503).json({ ok: false });
      return;
    }
    res.setHeader("Cache-Control", dateKey === todayKey ? "public, max-age=180" : "public, max-age=3600");
    res.json({ ok: true, dateKey, entries });
  });

  // ---------- Shared public Firestore caches (0 direct client Firestore reads) ----------
  app.get("/api/public/channel-ads", async (req, res) => {
    let force = false;
    if (req.query.force === "1" && req.header("authorization")) {
      const admin = await verifyDeveloperAdminRequest(req.header("authorization")).catch(() => null);
      force = Boolean(admin);
    }
    const result = await getCachedPublicChannelAds(force);
    if (!result) {
      res.status(503).json({ ok: false });
      return;
    }
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json({ ok: true, fetchedAtMs: result.fetchedAtMs, docs: result.docs });
  });

  app.post("/api/public/channel-ads/invalidate", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization")).catch(() => null);
    if (!admin) {
      res.status(403).json({ ok: false, error: "غير مصرّح." });
      return;
    }
    invalidateChannelAdsServerCache();
    invalidatePublicAppConfigCache();
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true });
  });

  app.get("/api/public/events", async (req, res) => {
    let force = false;
    if (req.query.force === "1" && req.header("authorization")) {
      const admin = await verifyDeveloperAdminRequest(req.header("authorization")).catch(() => null);
      force = Boolean(admin);
    }
    const result = await getCachedPublicAppEvents(force);
    if (!result) {
      res.status(503).json({ ok: false });
      return;
    }
    res.setHeader("Cache-Control", "public, max-age=180");
    res.json({ ok: true, fetchedAtMs: result.fetchedAtMs, docs: result.docs });
  });

  app.post("/api/public/events/invalidate", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization")).catch(() => null);
    if (!admin) {
      res.status(403).json({ ok: false, error: "غير مصرّح." });
      return;
    }
    invalidatePublicEventsServerCache();
    invalidatePublicAppConfigCache();
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true });
  });

  app.get("/api/public/community-stories", async (req, res) => {
    let force = false;
    if (req.query.force === "1" && req.header("authorization")) {
      const admin = await verifyDeveloperAdminRequest(req.header("authorization")).catch(() => null);
      force = Boolean(admin);
    }
    const result = await getCachedPublicCommunityStories(force);
    if (!result) {
      res.status(503).json({ ok: false });
      return;
    }
    res.setHeader("Cache-Control", "public, max-age=180");
    res.json({
      ok: true,
      fetchedAtMs: result.fetchedAtMs,
      googleDocs: result.googleDocs,
      quickDocs: result.quickDocs,
    });
  });

  app.post("/api/public/community-stories/invalidate", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ ok: false, error: caller.error });
      return;
    }
    invalidateCommunityStoriesServerCache(false);
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true });
  });

  // ---------- YouTube Channel RSS Cache (6-hour TTL, 0 Firestore cost) ----------
  const ytFeedCache = new Map<
    string,
    {
      at: number;
      videos: Array<{
        videoId: string;
        title: string;
        link: string;
        published: string;
        thumbnail: string;
        views: number;
        likes: number;
      }>;
    }
  >();
  const YT_FEED_TTL_MS = 6 * 60 * 60 * 1000;
  const ALLOWED_YT_CHANNEL_IDS = new Set(["UCSusr0P7awheNd9vAytW7xw"]);

  const decodeXmlEntities = (raw: string) =>
    raw
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");

  app.get("/api/youtube/channel-feed", async (req, res) => {
    const channelId =
      typeof req.query.channelId === "string"
        ? req.query.channelId.trim()
        : "UCSusr0P7awheNd9vAytW7xw";
    if (!/^UC[a-zA-Z0-9_-]{20,28}$/.test(channelId) || !ALLOWED_YT_CHANNEL_IDS.has(channelId)) {
      res.status(400).json({ ok: false, error: "Invalid channelId" });
      return;
    }
    const force = req.query.force === "1";
    const cached = ytFeedCache.get(channelId);
    if (!force && cached && Date.now() - cached.at < YT_FEED_TTL_MS) {
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.json({ ok: true, videos: cached.videos });
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    try {
      const ytRes = await fetch(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
        { signal: ctrl.signal },
      );
      if (!ytRes.ok) {
        if (cached) {
          res.json({ ok: true, videos: cached.videos });
          return;
        }
        res.status(502).json({ ok: false });
        return;
      }
      const xml = await ytRes.text();
      const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);
      const videos = entries
        .map((entry) => {
          const get = (re: RegExp) => (entry.match(re) || [])[1] || "";
          const videoId = get(/<yt:videoId>([^<]+)<\/yt:videoId>/).trim();
          if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return null;
          return {
            videoId,
            title: decodeXmlEntities(get(/<title>([\s\S]*?)<\/title>/).trim()),
            link: get(/<link rel="alternate" href="([^"]+)"/).trim(),
            published: get(/<published>([^<]+)<\/published>/).trim(),
            thumbnail: get(/<media:thumbnail url="([^"]+)"/).trim(),
            views: Number(get(/views="(\d+)"/) || 0),
            likes: Number(get(/count="(\d+)"/) || 0),
          };
        })
        .filter((v): v is NonNullable<typeof v> => Boolean(v));
      ytFeedCache.set(channelId, { at: Date.now(), videos });
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.json({ ok: true, videos });
    } catch {
      if (cached) {
        res.json({ ok: true, videos: cached.videos });
        return;
      }
      res.status(502).json({ ok: false });
    } finally {
      clearTimeout(timer);
    }
  });

  app.get("/api/leaderboard/range", (req, res) => {
    const rawDays = Number(req.query.days);
    const days = rawDays === 30 ? 30 : 7;
    const dateKey =
      typeof req.query.date === "string" ? req.query.date : getTodayDateKeyServer();
    res.setHeader("Cache-Control", "no-store");
    res.json({
      dateKey,
      days,
      entries: getPublicLeaderboardRange(days, dateKey),
    });
  });

  app.get("/api/leaderboard/me", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const claimedUserId = typeof req.query.userId === "string" ? req.query.userId.trim() : "";
    if (claimedUserId && claimedUserId !== caller.uid) {
      res.status(403).json({ error: "لا تملك صلاحية عرض سجل مستخدم آخر." });
      return;
    }
    const dateKey =
      typeof req.query.date === "string" ? req.query.date : getTodayDateKeyServer();
    res.setHeader("Cache-Control", "no-store");
    const entry = getUserStudyRecord(caller.uid, dateKey);
    res.json({ dateKey, entry });
  });

  app.post("/api/leaderboard/heartbeat", leaderboardLimiter, async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const claimedUserId = typeof req.body?.userId === "string" ? req.body.userId.trim() : "";
    if (claimedUserId && claimedUserId !== caller.uid) {
      res.status(403).json({ error: "لا تملك صلاحية تعديل سجل مستخدم آخر." });
      return;
    }
    const updated = recordLeaderboardHeartbeat({
      userId: caller.uid,
      dateKey: req.body?.dateKey,
      displayName: req.body?.displayName,
      avatarUrl: req.body?.avatarUrl,
      learningLang: req.body?.learningLang,
      deltaSeconds: req.body?.deltaSeconds,
      deltaBreakdown: req.body?.deltaBreakdown,
      isPublic: req.body?.isPublic,
    });
    if (!updated) {
      res.status(400).json({ error: "يتطلب التسجيل بحساب فعلي" });
      return;
    }
    res.json({ ok: true, entry: updated });
  });

  app.post("/api/leaderboard/privacy", leaderboardLimiter, async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const claimedUserId = typeof req.body?.userId === "string" ? req.body.userId.trim() : "";
    if (claimedUserId && claimedUserId !== caller.uid) {
      res.status(403).json({ error: "لا تملك صلاحية تعديل خصوصية مستخدم آخر." });
      return;
    }
    const updated = recordLeaderboardHeartbeat({
      userId: caller.uid,
      dateKey: req.body?.dateKey,
      displayName: req.body?.displayName,
      avatarUrl: req.body?.avatarUrl,
      learningLang: req.body?.learningLang,
      deltaSeconds: 0,
      isPublic: Boolean(req.body?.isPublic),
    });
    if (!updated) {
      res.status(400).json({ error: "يتطلب التسجيل بحساب فعلي" });
      return;
    }
    res.json({ ok: true, entry: updated });
  });

  app.post("/api/progress/save", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const claimedOwnerKey = typeof req.body?.ownerKey === "string" ? req.body.ownerKey.trim() : "";
    if (claimedOwnerKey && claimedOwnerKey !== caller.uid) {
      res.status(403).json({ error: "لا تملك صلاحية حفظ التقدم لحساب آخر." });
      return;
    }
    const snapshot = req.body?.snapshot;
    const generateCode = Boolean(req.body?.generateCode);
    if (!snapshot || typeof snapshot !== "object") {
      res.status(400).json({ error: "بيانات المزامنة غير صالحة" });
      return;
    }
    const result = saveProgressToVault({
      ownerKey: caller.uid,
      snapshot: snapshot as Record<string, unknown>,
      generateCode,
    });
    if (!result.ok) {
      res.status(400).json({ error: "تعذر حفظ النسخة السحابية" });
      return;
    }
    res.json(result);
  });

  app.get("/api/progress/load", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const key = typeof req.query.key === "string" ? req.query.key.trim() : "";
    res.setHeader("Cache-Control", "no-store");
    if (!key) {
      res.status(400).json({ error: "مفتاح الاستعادة مطلوب" });
      return;
    }
    const isTransferCode = SYNC_CODE_PATTERN.test(key);
    if (!isTransferCode && key !== caller.uid) {
      res.status(403).json({ error: "لا تملك صلاحية استعادة بيانات مستخدم آخر." });
      return;
    }
    if (isTransferCode) {
      await new Promise<void>((resolve, reject) => {
        syncCodeLimiter(req, res, (err?: unknown) => {
          if (err) reject(err);
          else resolve();
        });
      });
      if (res.headersSent) return;
    }
    const found = loadProgressFromVault(key);
    if (!found) {
      res.status(404).json({ error: "لم يتم العثور على نسخة محفوظة لهذا الرمز" });
      return;
    }
    res.json({
      ok: true,
      syncCode: found.syncCode,
      updatedAt: found.updatedAt,
      snapshot: found.snapshot,
    });
  });

  app.get("/api/oxford/levels", async (req, res) => {
    const uiLang = getRequestUiLang(req);
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.setHeader("Vary", "X-UI-Lang");
    const overview = getOxfordLevelsOverview();
    res.json(
      uiLang !== "ar"
        ? await localizeOxfordLevelsOverviewForUiLang(overview, uiLang)
        : overview,
    );
  });

  app.get("/api/oxford/level/:levelId", async (req, res) => {
    try {
      const levelId = String(req.params.levelId || "ox-a1");
      const page = Number(req.query.page ?? 0) || 0;
      const pageSize = Number(req.query.pageSize ?? 24) || 24;
      const search = String(req.query.search ?? "");
      const globalSearch = String(req.query.global ?? "") === "1";
      const lang = String(req.query.lang ?? "en");
      const uiLang = getRequestUiLang(req);
      const payload = await getOxfordLevelUnits({
        levelId,
        page,
        pageSize,
        search,
        globalSearch,
        lang,
      });
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.setHeader("Vary", "X-UI-Lang");
      res.json(await localizeOxfordLevelUnitsForUiLang(payload, lang, uiLang));
    } catch {
      res.status(503).json({ error: "تعذّر تحميل وحدات مسار أوكسفورد" });
    }
  });

  app.get("/api/oxford/unit/:unitId", async (req, res) => {
    try {
      const unitId = String(req.params.unitId || "");
      const lang = String(req.query.lang ?? "en");
      const uiLang = getRequestUiLang(req);
      const detail = await getOxfordUnitDetail(unitId, lang);
      if (!detail) {
        res.status(404).json({ error: "الوحدة غير موجودة" });
        return;
      }
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.setHeader("Vary", "X-UI-Lang");
      res.json(await localizeOxfordUnitDetailForUiLang(detail, lang, uiLang));
    } catch {
      res.status(503).json({ error: "تعذّر تحميل بيانات المرحلة" });
    }
  });

  app.get("/api/oxford/review/:levelId/:groupIdx", async (req, res) => {
    try {
      const levelId = String(req.params.levelId || "ox-a1");
      const groupIdx = Math.max(1, Number(req.params.groupIdx) || 1);
      const lang = String(req.query.lang ?? "en");
      const uiLang = getRequestUiLang(req);
      const detail = await getOxfordGroupReviewDetail(levelId, groupIdx, lang);
      if (!detail) {
        res.status(404).json({ error: "المراجعة غير موجودة" });
        return;
      }
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.setHeader("Vary", "X-UI-Lang");
      res.json(await localizeOxfordGroupReviewForUiLang(detail, lang, uiLang));
    } catch {
      res.status(503).json({ error: "تعذّر تحميل المراجعة" });
    }
  });

  app.get("/api/oxford/words", async (req, res) => {
    try {
      const levelRaw = req.query.level !== undefined ? Number(req.query.level) : -1;
      const level = Number.isFinite(levelRaw) ? levelRaw : -1;
      const search = String(req.query.search ?? "");
      const page = Number(req.query.page ?? 0) || 0;
      const pageSize = Number(req.query.pageSize ?? 60) || 60;
      const lang = String(req.query.lang ?? "en");
      const sortRaw = String(req.query.sort ?? "");
      const sort =
        sortRaw === "shortest" || sortRaw === "rank" || sortRaw === "relevance"
          ? sortRaw
          : undefined;
      const mode = req.query.mode === "exact" ? "exact" : "smart";
      const pos = String(req.query.pos ?? "");
      const uiLang = getRequestUiLang(req);
      const payload = await getOxfordWordsCatalog({
        level,
        search,
        page,
        pageSize,
        lang,
        sort,
        mode,
        pos,
      });
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.setHeader("Vary", "X-UI-Lang");
      res.json(await localizeOxfordWordsCatalogForUiLang(payload, lang, uiLang));
    } catch {
      res.status(503).json({ error: "تعذّر تحميل قائمة الكلمات" });
    }
  });

  app.get("/api/oxford/stories", async (req, res) => {
    try {
      const lang = String(req.query.lang ?? "en");
      const uiLang = getRequestUiLang(req);
      const levelRaw = req.query.level !== undefined ? Number(req.query.level) : -1;
      const level = Number.isFinite(levelRaw) ? levelRaw : -1;
      const search = String(req.query.search ?? "").trim();
      res.setHeader("Vary", "X-UI-Lang");
      const list = await getOxfordStoriesCatalog({
        lang,
        uiLang,
        level,
        search,
      });
      res.json(list);
    } catch {
      res.status(503).json({ error: "تعذّر تحميل قصص مسار أوكسفورد" });
    }
  });

  app.get("/api/oxford/stories/:levelId/:groupIdx", async (req, res) => {
    try {
      const levelId = String(req.params.levelId || "ox-a1");
      const groupIdx = Math.max(1, Number(req.params.groupIdx) || 1);
      const lang = String(req.query.lang ?? "en");
      const uiLang = getRequestUiLang(req);
      res.setHeader("Vary", "X-UI-Lang");
      const story = await getOxfordStoryDetail(levelId, groupIdx, lang, uiLang);
      if (!story) {
        res.status(404).json({ error: "قصة هذه الوحدة غير موجودة" });
        return;
      }
      res.json(story);
    } catch {
      res.status(503).json({ error: "تعذّر إعداد قصة وحدة أوكسفورد" });
    }
  });

  app.get("/api/speaking-videos", async (req, res) => {
    try {
      const lang = String(req.query.lang ?? "en");
      const uiLang = getRequestUiLang(req);
      const catalog = await getSpeakingVideosCatalog(lang);
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.setHeader("Vary", "X-UI-Lang");
      res.json(await localizeSpeakingVideosCatalogForUiLang(catalog, lang, uiLang));
    } catch {
      res.status(503).json({ error: "تعذّر تحميل دروس الفيديو التعليمية" });
    }
  });

  app.get("/api/speaking-videos/:videoId", async (req, res) => {
    try {
      const videoId = String(req.params.videoId || "");
      const lang = String(req.query.lang ?? "en");
      const uiLang = getRequestUiLang(req);
      const lesson = await getSpeakingVideoById(videoId, lang);
      if (!lesson) {
        res.status(404).json({ error: "الدرس غير موجود" });
        return;
      }
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.setHeader("Vary", "X-UI-Lang");
      res.json(await localizeSpeakingVideoLessonForUiLang(lesson, lang, uiLang));
    } catch {
      res.status(503).json({ error: "تعذّر تحميل درس الفيديو" });
    }
  });

  app.get("/api/movies", async (req, res) => {
    try {
      const rawGender = String(req.query.gender ?? "").toLowerCase();
      if (rawGender !== "male" && rawGender !== "female") {
        res.status(400).json({ error: "يرجى اختيار القسم (شباب أو بنات)" });
        return;
      }
      const uiLang = getRequestUiLang(req);
      const movieId = String(req.query.movieId ?? "all");
      const level = String(req.query.level ?? "all");
      const genre = String(req.query.genre ?? "all");
      const search = String(req.query.search ?? "");
      const page = Number.parseInt(String(req.query.page ?? "0"), 10);
      const pageSize = Number.parseInt(String(req.query.pageSize ?? "24"), 10);
      const payload = getMoviesList({
        gender: rawGender,
        movieId,
        level,
        genre,
        search,
        page: Number.isFinite(page) ? page : 0,
        pageSize: Number.isFinite(pageSize) ? pageSize : 24,
      });
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.setHeader("Vary", "X-UI-Lang");
      res.json(uiLang !== "ar" ? await localizeMoviesListForUiLang(payload, uiLang) : payload);
    } catch {
      res.status(503).json({ error: "تعذّر تحميل مقاطع الأفلام" });
    }
  });

  app.get("/api/movies/:id/stream", async (req, res) => {
    const baseVideoUrl = getMovieStreamUrlById(String(req.params.id || ""));
    if (!baseVideoUrl) {
      res.status(404).end();
      return;
    }

    await handleAcceleratedCartoonStream(req, res, baseVideoUrl);
  });

  app.get("/api/movies/:id", async (req, res) => {
    try {
      const uiLang = getRequestUiLang(req);
      const clip = await getMovieClipById(String(req.params.id || ""));
      if (!clip) {
        res.status(404).json({ error: "المقطع غير موجود" });
        return;
      }
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.setHeader("Vary", "X-UI-Lang");
      res.json(await localizeMovieClipForUiLang(clip, uiLang));
    } catch {
      res.status(503).json({ error: "تعذّر تحميل تفاصيل المقطع" });
    }
  });

  app.post(
    "/api/translate-media/file",
    appCheckMiddleware,
    aiLimiter,
    dailyTranslateQuota,
    express.raw({ type: "application/octet-stream", limit: "125mb" }),
    async (req, res) => {
      const useStream = String(req.query.stream ?? "") === "1";
      const writeNdjson = (payload: Record<string, unknown>) => {
        if (!useStream || res.writableEnded) return;
        res.write(`${JSON.stringify(payload)}\n`);
      };

      try {
        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        if (buffer.length === 0) {
          res.status(400).json({ error: "لم يتم استلام بيانات الملف." });
          return;
        }
        if (buffer.length > MAX_TRANSLATE_FILE_BYTES) {
          res.status(413).json({ error: "حجم الملف يتجاوز الحد المسموح (1.5 جيجابايت)." });
          return;
        }

        const rawFileName = req.header("x-file-name") || "file";
        let fileName = "file";
        try {
          fileName = decodeURIComponent(rawFileName);
        } catch {
          fileName = rawFileName;
        }

        const mimeType = req.header("x-mime-type") || "application/octet-stream";
        const uploadCheck = validateUploadedFileSecurity({
          fileName,
          mimeType,
          buffer,
          ip: getClientIpAddress(req),
          path: req.path,
        });
        if (!uploadCheck.ok) {
          res.status(uploadCheck.status).json({ code: uploadCheck.code, error: uploadCheck.error });
          return;
        }
        const sourceLang = req.header("x-source-lang") || "auto";
        const targetLang = req.header("x-target-lang") || "ar";
        const rawPageStart = Number(req.header("x-page-start") ?? "");
        const rawPageEnd = Number(req.header("x-page-end") ?? "");
        const pageStart = Number.isFinite(rawPageStart) && rawPageStart >= 1 ? Math.floor(rawPageStart) : undefined;
        const pageEnd = Number.isFinite(rawPageEnd) && rawPageEnd >= 1 ? Math.floor(rawPageEnd) : undefined;

        if (useStream) {
          res.status(200);
          res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
          res.setHeader("Cache-Control", "no-cache, no-transform");
          res.setHeader("X-Accel-Buffering", "no");
          res.flushHeaders?.();
          writeNdjson({ type: "progress", percent: 3, label: "جارِ تجهيز الملف..." });
        }

        const result = await translateUploadedFile({
          buffer,
          fileName,
          mimeType,
          sourceLang,
          targetLang,
          pageRange: pageStart || pageEnd ? { pageStart, pageEnd } : undefined,
          onProgress: (ev) => writeNdjson({ type: "progress", ...ev }),
        });

        if (useStream) {
          writeNdjson({ type: "result", data: result });
          res.end();
        } else {
          res.json(result);
        }
      } catch (error) {
        const mapped = mapTranslateError(error);
        if (useStream && res.headersSent) {
          writeNdjson({ type: "error", error: mapped.message });
          res.end();
        } else {
          res.status(mapped.status).json({ error: mapped.message });
        }
      }
    },
  );

  app.post("/api/translate-media/text", appCheckMiddleware, aiLimiter, dailyTranslateQuota, async (req, res) => {
    const useStream = String(req.query.stream ?? "") === "1";
    const writeNdjson = (payload: Record<string, unknown>) => {
      if (!useStream || res.writableEnded) return;
      res.write(`${JSON.stringify(payload)}\n`);
    };

    try {
      const body = (req.body ?? {}) as {
        text?: string;
        sourceLang?: string;
        targetLang?: string;
      };
      const text = typeof body.text === "string" ? body.text : "";
      const sourceLang = typeof body.sourceLang === "string" ? body.sourceLang : "auto";
      const targetLang = typeof body.targetLang === "string" ? body.targetLang : "ar";

      if (useStream) {
        res.status(200);
        res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("X-Accel-Buffering", "no");
        res.flushHeaders?.();
      }

      const result = await translatePlainText({
        text,
        sourceLang,
        targetLang,
        onProgress: (ev) => writeNdjson({ type: "progress", ...ev }),
      });

      if (useStream) {
        writeNdjson({ type: "result", data: result });
        res.end();
      } else {
        res.json(result);
      }
    } catch (error) {
      const mapped = mapTranslateError(error);
      if (useStream && res.headersSent) {
        writeNdjson({ type: "error", error: mapped.message });
        res.end();
      } else {
        res.status(mapped.status).json({ error: mapped.message });
      }
    }
  });

  app.post("/api/translate-media/url", appCheckMiddleware, aiLimiter, dailyTranslateQuota, async (req, res) => {
    const useStream = String(req.query.stream ?? "") === "1";
    const writeNdjson = (payload: Record<string, unknown>) => {
      if (!useStream || res.writableEnded) return;
      res.write(`${JSON.stringify(payload)}\n`);
    };

    try {
      const body = (req.body ?? {}) as {
        url?: string;
        sourceLang?: string;
        targetLang?: string;
      };
      const url = typeof body.url === "string" ? body.url : "";
      const sourceLang = typeof body.sourceLang === "string" ? body.sourceLang : "auto";
      const targetLang = typeof body.targetLang === "string" ? body.targetLang : "ar";

      if (useStream) {
        res.status(200);
        res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("X-Accel-Buffering", "no");
        res.flushHeaders?.();
        writeNdjson({ type: "progress", percent: 5, label: "جارِ قراءة الرابط..." });
      }

      const result = await translateFromUrl({
        url,
        sourceLang,
        targetLang,
        onProgress: (ev) => writeNdjson({ type: "progress", ...ev }),
      });

      if (useStream) {
        writeNdjson({ type: "result", data: result });
        res.end();
      } else {
        res.json(result);
      }
    } catch (error) {
      const mapped = mapTranslateError(error);
      if (useStream && res.headersSent) {
        writeNdjson({ type: "error", error: mapped.message });
        res.end();
      } else {
        res.status(mapped.status).json({ error: mapped.message });
      }
    }
  });

  // Fast document page-count inspection (PDF / DOCX / TXT) before translation
  app.post(
    "/api/translate-media/inspect",
    appCheckMiddleware,
    aiLimiter,
    express.raw({ type: "application/octet-stream", limit: "25mb" }),
    async (req, res) => {
      try {
        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        if (buffer.length === 0) {
          res.status(400).json({ error: "لم يتم استلام بيانات الملف للفحص." });
          return;
        }
        const rawFileName = req.header("x-file-name") || "file";
        let fileName = "file";
        try {
          fileName = decodeURIComponent(rawFileName);
        } catch {
          fileName = rawFileName;
        }
        const mimeType = req.header("x-mime-type") || "application/octet-stream";
        const uploadCheck = validateUploadedFileSecurity({
          fileName,
          mimeType,
          buffer,
          ip: getClientIpAddress(req),
          path: req.path,
        });
        if (!uploadCheck.ok) {
          res.status(uploadCheck.status).json({ code: uploadCheck.code, error: uploadCheck.error });
          return;
        }
        const info = await inspectUploadedDocument({
          buffer,
          fileName,
          mimeType,
        });
        res.json(info);
      } catch (error) {
        const mapped = mapTranslateError(error);
        res.status(mapped.status).json({ error: mapped.message });
      }
    },
  );

  // Helper to resolve optional caller identity on token-protected job routes.
  // Guests without an Authorization header still proceed via per-job secret header tokens,
  // while an invalid/forged Authorization header is explicitly rejected with 401.
  async function resolveOptionalVerifiedUid(
    req: express.Request,
  ): Promise<{ ok: true; uid?: string } | { ok: false; status: number; error: string }> {
    if (!req.header("authorization")) return { ok: true, uid: undefined };
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      return { ok: false, status: caller.status, error: caller.error };
    }
    return { ok: true, uid: caller.uid };
  }

  // Background translation jobs API (chunked large uploads up to 1.5 GB + per-job authorization)
  app.post("/api/translate-media/jobs/init", appCheckMiddleware, aiLimiter, dailyTranslateQuota, async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        fileName?: string;
        mimeType?: string;
        fileSizeBytes?: number;
        totalChunks?: number;
        sourceLang?: string;
        targetLang?: string;
        pageStart?: number;
        pageEnd?: number;
      };
      const rawStart = Number(body.pageStart);
      const rawEnd = Number(body.pageEnd);
      const pageStart = Number.isFinite(rawStart) && rawStart >= 1 ? Math.floor(rawStart) : undefined;
      const pageEnd = Number.isFinite(rawEnd) && rawEnd >= 1 ? Math.floor(rawEnd) : undefined;
      const identity = await resolveOptionalVerifiedUid(req);
      if (!identity.ok) {
        res.status(identity.status).json({ error: identity.error });
        return;
      }
      const ownerUid = identity.uid;
      const clientIp = getClientIpAddress(req);
      const snap = await initChunkedUploadJob({
        fileName: typeof body.fileName === "string" ? body.fileName : "file",
        mimeType: typeof body.mimeType === "string" ? body.mimeType : "application/octet-stream",
        fileSizeBytes: Number(body.fileSizeBytes ?? 0),
        totalChunks: Number(body.totalChunks ?? 1),
        sourceLang: typeof body.sourceLang === "string" ? body.sourceLang : "auto",
        targetLang: typeof body.targetLang === "string" ? body.targetLang : "ar",
        pageStart,
        pageEnd,
        ownerUid,
        clientIp,
      });
      res.setHeader("Cache-Control", "no-store");
      res.status(201).json(snap);
    } catch (error) {
      const mapped = mapTranslateError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post(
    "/api/translate-media/jobs/:id/chunk",
    aiLimiter,
    express.raw({ type: "application/octet-stream", limit: "25mb" }),
    async (req, res) => {
      try {
        const jobId = String(req.params.id);
        const identity = await resolveOptionalVerifiedUid(req);
        if (!identity.ok) {
          res.status(identity.status).json({ error: identity.error });
          return;
        }
        const verifiedUid = identity.uid;
        const auth = authorizeTranslateJobAccess(jobId, {
          verifiedUid,
          jobToken: req.header("x-job-token") || undefined,
        });
        if (!auth.ok) {
          recordSecurityEvent({
            type: "JOB_AUTH_DENIED",
            severity: "medium",
            ip: getClientIpAddress(req),
            uid: verifiedUid,
            path: req.path,
          });
          res.status(auth.status).json({ error: auth.error });
          return;
        }
        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        const chunkIndex = Number(req.header("x-chunk-index") ?? "-1");
        if (!Number.isInteger(chunkIndex) || chunkIndex < 0) {
          res.status(400).json({ error: "رقم الجزء غير صالح." });
          return;
        }
        const snap = await appendUploadChunk({
          jobId,
          chunkIndex,
          buffer,
        });
        res.json(snap);
      } catch (error) {
        const mapped = mapTranslateError(error);
        res.status(mapped.status).json({ error: mapped.message });
      }
    },
  );

  app.post("/api/translate-media/jobs/:id/start", aiLimiter, dailyTranslateQuota, async (req, res) => {
    try {
      const jobId = String(req.params.id);
      const identity = await resolveOptionalVerifiedUid(req);
      if (!identity.ok) {
        res.status(identity.status).json({ error: identity.error });
        return;
      }
      const verifiedUid = identity.uid;
      const auth = authorizeTranslateJobAccess(jobId, {
        verifiedUid,
        jobToken: req.header("x-job-token") || undefined,
      });
      if (!auth.ok) {
        recordSecurityEvent({
          type: "JOB_AUTH_DENIED",
          severity: "medium",
          ip: getClientIpAddress(req),
          uid: verifiedUid,
          path: req.path,
        });
        res.status(auth.status).json({ error: auth.error });
        return;
      }
      const snap = await startChunkedUploadJob(jobId);
      res.json(snap);
    } catch (error) {
      const mapped = mapTranslateError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post(
    "/api/translate-media/jobs",
    aiLimiter,
    dailyTranslateQuota,
    express.raw({ type: "application/octet-stream", limit: "25mb" }),
    async (req, res) => {
      try {
        const identity = await resolveOptionalVerifiedUid(req);
        if (!identity.ok) {
          res.status(identity.status).json({ error: identity.error });
          return;
        }
        const ownerUid = identity.uid;
        const clientIp = getClientIpAddress(req);
        res.setHeader("Cache-Control", "no-store");

        if (Buffer.isBuffer(req.body) && req.body.length > 0) {
          const rawName = req.header("x-file-name") || "file";
          let fileName = "file";
          try {
            fileName = decodeURIComponent(rawName);
          } catch {
            fileName = rawName;
          }
          const rawPageStart = Number(req.header("x-page-start") ?? "");
          const rawPageEnd = Number(req.header("x-page-end") ?? "");
          const pageStart = Number.isFinite(rawPageStart) && rawPageStart >= 1 ? Math.floor(rawPageStart) : undefined;
          const pageEnd = Number.isFinite(rawPageEnd) && rawPageEnd >= 1 ? Math.floor(rawPageEnd) : undefined;
          const snap = await startDirectBackgroundJob({
            mode: "file",
            fileBuffer: req.body,
            fileName,
            mimeType: req.header("x-mime-type") || "application/octet-stream",
            sourceLang: req.header("x-source-lang") || "auto",
            targetLang: req.header("x-target-lang") || "ar",
            pageStart,
            pageEnd,
            ownerUid,
            clientIp,
          });
          res.status(202).json(snap);
          return;
        }

        const body = (req.body ?? {}) as {
          mode?: "text" | "url";
          text?: string;
          url?: string;
          sourceLang?: string;
          targetLang?: string;
        };
        const mode = body.mode === "url" ? "url" : "text";
        const snap = await startDirectBackgroundJob({
          mode,
          text: typeof body.text === "string" ? body.text : undefined,
          url: typeof body.url === "string" ? body.url : undefined,
          sourceLang: typeof body.sourceLang === "string" ? body.sourceLang : "auto",
          targetLang: typeof body.targetLang === "string" ? body.targetLang : "ar",
          ownerUid,
          clientIp,
        });
        res.status(202).json(snap);
      } catch (error) {
        const mapped = mapTranslateError(error);
        res.status(mapped.status).json({ error: mapped.message });
      }
    },
  );

  app.get("/api/translate-media/jobs", analyticsLimiter, async (req, res) => {
    const rawIds = String(req.query.ids ?? "");
    const ids = rawIds.split(",").map((s) => s.trim()).filter(Boolean);
    const identity = await resolveOptionalVerifiedUid(req);
    if (!identity.ok) {
      res.status(identity.status).json({ error: identity.error });
      return;
    }
    const verifiedUid = identity.uid;
    let tokensById: Record<string, string> | undefined;
    const rawTokensHeader = req.header("x-job-tokens");
    if (rawTokensHeader && rawTokensHeader.length <= 4096) {
      try {
        const parsed = JSON.parse(rawTokensHeader) as unknown;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          tokensById = {};
          for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
            if (typeof v === "string") tokensById[k] = v;
          }
        }
      } catch {
        // ignore invalid header
      }
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({
      jobs: listAuthorizedTranslateJobSnapshots(ids, { verifiedUid, tokensById }),
    });
  });

  app.get("/api/translate-media/jobs/:id", analyticsLimiter, async (req, res) => {
    const jobId = String(req.params.id);
    const identity = await resolveOptionalVerifiedUid(req);
    if (!identity.ok) {
      res.status(identity.status).json({ error: identity.error });
      return;
    }
    const verifiedUid = identity.uid;
    const jobToken = req.header("x-job-token") || undefined;
    const auth = authorizeTranslateJobAccess(jobId, { verifiedUid, jobToken });
    if (!auth.ok) {
      recordSecurityEvent({
        type: "JOB_AUTH_DENIED",
        severity: "medium",
        ip: getClientIpAddress(req),
        uid: verifiedUid,
        path: req.path,
      });
      res.status(auth.status).json({ error: auth.error });
      return;
    }

    const lite = String(req.query.lite ?? "") === "1";
    const snap = getTranslateJobSnapshot(jobId, !lite);
    if (!snap) {
      res.status(404).json({ error: "المهمة غير موجودة أو انتهت صلاحيتها." });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json(snap);
  });

  app.get("/api/translate-media/jobs/:id/stream", analyticsLimiter, async (req, res) => {
    const jobId = String(req.params.id);
    const identity = await resolveOptionalVerifiedUid(req);
    if (!identity.ok) {
      res.status(identity.status).json({ error: identity.error });
      return;
    }
    const verifiedUid = identity.uid;
    const jobToken = req.header("x-job-token") || undefined;
    const auth = authorizeTranslateJobAccess(jobId, { verifiedUid, jobToken });
    if (!auth.ok) {
      recordSecurityEvent({
        type: "JOB_AUTH_DENIED",
        severity: "medium",
        ip: getClientIpAddress(req),
        uid: verifiedUid,
        path: req.path,
      });
      res.status(auth.status).json({ error: auth.error });
      return;
    }

    const current = getTranslateJobSnapshot(jobId, true);
    if (!current) {
      res.status(404).json({ error: "المهمة غير موجودة أو انتهت صلاحيتها." });
      return;
    }

    res.status(200);
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const sendEvent = (snap: ReturnType<typeof getTranslateJobSnapshot>) => {
      if (!snap || res.writableEnded) return;
      res.write(`data: ${JSON.stringify(snap)}\n\n`);
    };

    sendEvent(current);
    if (
      current.status === "completed" ||
      current.status === "failed" ||
      current.status === "cancelled"
    ) {
      res.end();
      return;
    }

    const unsub = subscribeTranslateJob(jobId, (snap) => {
      sendEvent(snap);
      if (snap.status === "completed" || snap.status === "failed" || snap.status === "cancelled") {
        clearInterval(heartbeat);
        unsub?.();
        if (!res.writableEnded) res.end();
      }
    });

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) res.write(": keep-alive\n\n");
    }, 10_000);

    req.on("close", () => {
      clearInterval(heartbeat);
      unsub?.();
    });
  });

  app.post("/api/translate-media/jobs/:id/cancel", aiLimiter, async (req, res) => {
    const jobId = String(req.params.id);
    const identity = await resolveOptionalVerifiedUid(req);
    if (!identity.ok) {
      res.status(identity.status).json({ error: identity.error });
      return;
    }
    const verifiedUid = identity.uid;
    const auth = authorizeTranslateJobAccess(jobId, {
      verifiedUid,
      jobToken: req.header("x-job-token") || undefined,
    });
    if (!auth.ok) {
      recordSecurityEvent({
        type: "JOB_AUTH_DENIED",
        severity: "medium",
        ip: getClientIpAddress(req),
        uid: verifiedUid,
        path: req.path,
      });
      res.status(auth.status).json({ error: auth.error });
      return;
    }

    const snap = cancelTranslateJob(jobId);
    if (!snap) {
      res.status(404).json({ error: "لم يتم العثور على المهمة." });
      return;
    }
    res.json(snap);
  });

  app.get("/api/duel/stats", (req, res) => {
    const lang = typeof req.query.lang === "string" ? req.query.lang : "en";
    res.setHeader("Cache-Control", "no-store");
    res.json(getDuelLobbyStats(lang));
  });

  app.get("/api/ui-translate/bundle", (req, res) => {
    const lang = typeof req.query.lang === "string" ? req.query.lang : "ar";
    res.json({ lang, translations: loadUiBundle(lang) });
  });

  app.post("/api/ui-translate", aiLimiter, dailyTranslateQuota, async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        targetLang?: string;
        targetLangName?: string;
        texts?: unknown[];
      };
      const targetLang = typeof body.targetLang === "string" ? body.targetLang.trim().slice(0, 16) : "en";
      const targetLangName =
        typeof body.targetLangName === "string" ? body.targetLangName.trim().slice(0, 40) : targetLang;
      if (!Array.isArray(body.texts) || body.texts.length > 80) {
        res.status(400).json({ error: "عدد النصوص المطلوبة للترجمة غير صالح أو يتجاوز الحد." });
        return;
      }
      const texts = body.texts.map((t) => String(t ?? "").slice(0, 400));
      const translations = await translateUiBatch(targetLang, targetLangName, texts);
      res.json({ translations });
    } catch {
      res.json({ translations: {} });
    }
  });

  app.post("/api/ui-translate/resolve", aiLimiter, dailyTranslateQuota, async (req, res) => {
    try {
      const q = typeof req.body?.query === "string" ? req.body.query.trim() : "";
      if (!q || q.length > 120) {
        res.status(400).json({ error: "استعلام اللغة غير صالح." });
        return;
      }
      const resolved = await resolveCustomUiLanguage(q);
      if (!resolved) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      res.json(resolved);
    } catch {
      res.status(500).json({ error: "Failed" });
    }
  });

  app.post("/api/level-zero/localize", aiLimiter, dailyTranslateQuota, async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        lang?: unknown;
        uiLang?: unknown;
        cacheTag?: unknown;
        data?: {
          categories?: unknown;
          alphabet?: unknown;
          words?: unknown;
          lessons?: unknown;
        };
      };
      if (JSON.stringify(body).length > 512_000) {
        res.status(413).json({ error: "حجم بيانات التوطين يتجاوز الحد المسموح." });
        return;
      }
      const learningLang = typeof body.lang === "string" ? body.lang.trim().slice(0, 16) || "en" : "en";
      const uiLang = body.uiLang ? normalizeUiLang(body.uiLang) : getRequestUiLang(req);
      const cacheTag =
        typeof body.cacheTag === "string" && body.cacheTag.trim()
          ? body.cacheTag.trim().slice(0, 48)
          : "full";
      const rawData = body.data && typeof body.data === "object" ? body.data : {};

      const payload = {
        ...(Array.isArray(rawData.categories) ? { categories: rawData.categories } : {}),
        ...(Array.isArray(rawData.alphabet) ? { alphabet: rawData.alphabet } : {}),
        ...(Array.isArray(rawData.words) ? { words: rawData.words } : {}),
        ...(Array.isArray(rawData.lessons) ? { lessons: rawData.lessons } : {}),
      } as Parameters<typeof localizeLevelZeroPayloadForUiLang>[0];

      const localized = await localizeLevelZeroPayloadForUiLang(
        payload,
        learningLang,
        uiLang,
        cacheTag,
      );
      res.setHeader("Vary", "X-UI-Lang");
      res.json({ data: localized });
    } catch (error) {
      console.error("level-zero/localize error:", error);
      res.status(500).json({ error: "Failed to localize Level Zero data" });
    }
  });

  app.get("/api/community-stories", async (req, res) => {
    let verifiedAuthorId: string | undefined;
    if (req.header("authorization")) {
      const caller = await resolveVerifiedCaller(req);
      if (caller.ok) verifiedAuthorId = caller.uid;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({ stories: listServerCommunityStories({ authorId: verifiedAuthorId }) });
  });

  app.get("/api/community-stories/ban-status", async (req, res) => {
    const authorId = typeof req.query.authorId === "string" ? req.query.authorId.trim() : "";
    res.setHeader("Cache-Control", "no-store");
    if (!authorId) {
      res.json({ banned: false });
      return;
    }
    const authHeader = req.header("authorization");
    if (!authHeader) {
      res.json({ banned: false });
      return;
    }
    const caller = await resolveVerifiedCaller(req);
    const admin = caller.ok ? null : await verifyDeveloperAdminRequest(authHeader);
    if ((!caller.ok || caller.uid !== authorId) && !admin) {
      res.json({ banned: false });
      return;
    }
    const ban = getServerAuthorBan(authorId);
    res.json(
      ban
        ? { banned: true, reason: ban.reason, bannedAt: ban.updatedAt }
        : { banned: false },
    );
  });

  app.post("/api/community-stories/moderate", aiLimiter, dailyAiQuota, async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({
        approved: false,
        category: "unauthorized",
        reasonAr: caller.error,
        error: caller.error,
      });
      return;
    }
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const claimedAuthorId = String(body.authorId ?? "").trim();
      if (claimedAuthorId && claimedAuthorId !== caller.uid) {
        res.status(403).json({
          approved: false,
          category: "forbidden",
          reasonAr: "لا تملك صلاحية النشر باسم حساب آخر.",
          error: "لا تملك صلاحية النشر باسم حساب آخر.",
        });
        return;
      }
      const authorId = caller.uid;
      const ban = getServerAuthorBan(authorId);
      if (ban) {
        res.status(403).json({
          approved: false,
          category: "banned",
          reasonAr: `تم حظر حسابك من نشر القصص: ${ban.reason}`,
          error: `تم حظر حسابك من نشر القصص: ${ban.reason}`,
        });
        return;
      }

      const modResult = await moderateStoryContent({
        authorId,
        authorName: String(body.authorName ?? ""),
        authorAvatar: typeof body.authorAvatar === "string" ? body.authorAvatar : undefined,
        title: String(body.title ?? ""),
        arabicTitle: typeof body.arabicTitle === "string" ? body.arabicTitle : undefined,
        synopsis: typeof body.synopsis === "string" ? body.synopsis : undefined,
        genre: typeof body.genre === "string" ? body.genre : undefined,
        coverType: String(body.coverType ?? "preset"),
        coverImage: typeof body.coverImage === "string" ? body.coverImage : undefined,
        coverGlyph: typeof body.coverGlyph === "string" ? body.coverGlyph : undefined,
        isPublished: body.isPublished !== false,
        chapters: Array.isArray(body.chapters)
          ? (body.chapters as Array<{ title?: string; content?: string }>)
          : [],
      });

      if (!modResult.approved) {
        const status = modResult.category === "service_unavailable" ? 503 : 422;
        res.status(status).json({ ...modResult, error: modResult.reasonAr });
        return;
      }

      res.json(modResult);
    } catch (err) {
      console.error("/api/community-stories/moderate error:", err);
      res.status(503).json({
        approved: false,
        category: "service_unavailable",
        reasonAr: "تعذر إتمام فحص الأمان التلقائي حالياً. حاول مرة أخرى.",
        error: "تعذر إتمام فحص الأمان التلقائي حالياً. حاول مرة أخرى.",
      });
    }
  });

  app.get("/api/community-stories/:id", async (req, res) => {
    let viewerId: string | undefined;
    if (req.header("authorization")) {
      const caller = await resolveVerifiedCaller(req);
      if (caller.ok) viewerId = caller.uid;
    }
    res.setHeader("Cache-Control", "no-store");
    const story = getServerCommunityStory(req.params.id, { viewerId });
    if (!story) {
      res.status(404).json({ error: "القصة غير موجودة" });
      return;
    }
    res.json({ story });
  });

  app.post("/api/community-stories", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const claimedAuthorId = String(body.authorId ?? "").trim();
    if (claimedAuthorId && claimedAuthorId !== caller.uid) {
      res.status(403).json({ error: "لا تملك صلاحية النشر باسم مستخدم آخر." });
      return;
    }
    const authorId = caller.uid;
    const ownerKey = String(req.header("x-owner-key") || body.ownerKey || "");

    const activeBan = getServerAuthorBan(authorId);
    if (activeBan) {
      res.status(403).json({ error: `تم حظر حسابك من نشر القصص: ${activeBan.reason}` });
      return;
    }

    const modInput = {
      authorId,
      authorName: String(body.authorName ?? ""),
      authorAvatar: typeof body.authorAvatar === "string" ? body.authorAvatar : undefined,
      title: String(body.title ?? ""),
      arabicTitle: typeof body.arabicTitle === "string" ? body.arabicTitle : undefined,
      synopsis: typeof body.synopsis === "string" ? body.synopsis : undefined,
      genre: typeof body.genre === "string" ? body.genre : undefined,
      coverType: String(body.coverType ?? "preset"),
      coverImage: typeof body.coverImage === "string" ? body.coverImage : undefined,
      coverGlyph: typeof body.coverGlyph === "string" ? body.coverGlyph : undefined,
      isPublished: body.isPublished !== false,
      chapters: Array.isArray(body.chapters)
        ? (body.chapters as Array<{ title?: string; content?: string }>)
        : [],
    };

    const proofToken =
      typeof body.moderationProof === "string"
        ? body.moderationProof
        : req.header("x-moderation-proof") || undefined;

    let needsBackgroundAudit = Boolean(body.deferredAiCheck);
    if (!verifyModerationProof(modInput, proofToken)) {
      const modCheck = await moderateStoryContent(modInput, {
        deterministicOnly: Boolean(body.deferredAiCheck),
      });
      if (!modCheck.approved) {
        const status = modCheck.category === "service_unavailable" ? 503 : 422;
        res.status(status).json({ error: modCheck.reasonAr });
        return;
      }
      if (modCheck.deferredAiCheck) needsBackgroundAudit = true;
    }

    const result = saveServerCommunityStory({
      storyId: typeof body.storyId === "string" ? body.storyId : undefined,
      authorId,
      authorName: String(body.authorName ?? ""),
      authorAvatar: typeof body.authorAvatar === "string" ? body.authorAvatar : undefined,
      ownerKey,
      callerVerified: true,
      title: String(body.title ?? ""),
      arabicTitle: typeof body.arabicTitle === "string" ? body.arabicTitle : undefined,
      synopsis: typeof body.synopsis === "string" ? body.synopsis : undefined,
      lang: String(body.lang ?? "en"),
      level: Number(body.level ?? 0),
      genre: typeof body.genre === "string" ? body.genre : undefined,
      coverType: String(body.coverType ?? "preset"),
      coverPreset: String(body.coverPreset ?? "emerald"),
      coverImage: typeof body.coverImage === "string" ? body.coverImage : undefined,
      coverShowTitle: body.coverShowTitle !== false,
      coverGlyph: typeof body.coverGlyph === "string" ? body.coverGlyph : undefined,
      isPublished: body.isPublished !== false,
      chapters: Array.isArray(body.chapters)
        ? (body.chapters as Array<{ title?: string; content?: string }>)
        : [],
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    if (needsBackgroundAudit && modInput.isPublished !== false) {
      const publishedId = result.story.storyId;
      void runBackgroundModerationAudit(modInput)
        .then((audit) => {
          if (audit.violated) {
            console.warn(
              `[StoryModeration] Background audit flagged story ${publishedId} (${audit.category}): removing.`,
            );
            adminDeleteServerStory(publishedId);
          }
        })
        .catch(() => {});
    }

    res.json({ story: result.story });
  });

  // =========================================================================
  // Developer Admin Moderation Routes (Cryptographically verified Google ID Token)
  // =========================================================================
  app.get("/api/admin/moderation/bans", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية الإدارة حصرية لمطوّر التطبيق فقط." });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({ bans: listServerBannedAuthors() });
  });

  app.post("/api/admin/moderation/bans", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية الحظر حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = banServerAuthor({
      authorId: String(body.authorId ?? ""),
      authorName: typeof body.authorName === "string" ? body.authorName : undefined,
      reason: typeof body.reason === "string" ? body.reason : undefined,
      bannedBy: admin.uid,
      bannedByEmail: admin.email,
      removeStories: body.removeStories !== false,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ban: result.ban, removedStoriesCount: result.removedStoriesCount });
  });

  app.delete("/api/admin/moderation/bans/:authorId", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية فك الحظر حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const ok = unbanServerAuthor(req.params.authorId);
    res.json({ ok });
  });

  app.delete("/api/admin/moderation/stories/:storyId", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية حذف قصص المجتمع حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const deleted = adminDeleteServerStory(req.params.storyId);
    res.json({ ok: true, deleted });
  });

  // =========================================================================
  // Developer Support Chat Routes (Dual-layer with Cryptographic Caller Verification)
  // =========================================================================
  app.get("/api/support/my-thread", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const claimed = String(req.query.threadId ?? "").trim();
    if (claimed && claimed !== caller.uid) {
      res.status(403).json({ error: "لا تملك صلاحية قراءة محادثة مستخدم آخر." });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    const data = getServerSupportThread(caller.uid);
    res.json(data);
  });

  app.post("/api/support/messages", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const claimed = String(body.threadId ?? "").trim();
    if (claimed && claimed !== caller.uid) {
      res.status(403).json({ error: "لا تملك صلاحية المراسلة باسم مستخدم آخر." });
      return;
    }
    const ban = getServerAuthorBan(caller.uid);
    if (ban) {
      res.status(403).json({
        error: `حسابك محظور من المراسلة والنشر (${ban.reason || "مخالفة معايير التطبيق"}).`,
      });
      return;
    }
    const detectReqCountry = (): string | undefined => {
      const headerCandidates = [
        req.header("x-appengine-country"),
        req.header("cf-ipcountry"),
        req.header("x-vercel-ip-country"),
        req.header("cloudfront-viewer-country"),
        req.header("x-country-code"),
      ];
      for (const h of headerCandidates) {
        const clean = typeof h === "string" ? h.trim().toUpperCase() : "";
        if (/^[A-Z]{2}$/.test(clean) && clean !== "ZZ" && clean !== "XX" && clean !== "T1") {
          return clean;
        }
      }
      const fromClient =
        typeof body.userCountry === "string" ? body.userCountry.trim().toUpperCase() : "";
      if (/^[A-Z]{2}$/.test(fromClient) && fromClient !== "ZZ" && fromClient !== "XX") {
        return fromClient;
      }
      const acceptLang = req.header("accept-language") ?? "";
      const match = acceptLang.match(/[a-z]{2,3}[-_]([A-Z]{2})\b/);
      if (match && match[1] && match[1] !== "ZZ" && match[1] !== "XX") {
        return match[1];
      }
      return undefined;
    };
    const result = appendServerUserSupportMessage({
      threadId: caller.uid,
      userId: caller.uid,
      userName: String(body.userName ?? "متعلّم nearfa"),
      userAvatar: typeof body.userAvatar === "string" ? body.userAvatar : undefined,
      userLang: typeof body.userLang === "string" ? body.userLang : undefined,
      userCountry: detectReqCountry(),
      accountType: caller.accountType,
      text: String(body.text ?? ""),
      imageDataUrl: typeof body.imageDataUrl === "string" ? body.imageDataUrl : undefined,
      messageId: typeof body.messageId === "string" ? body.messageId : undefined,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, thread: result.thread, message: result.message });
  });

  app.post("/api/support/my-thread/read", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const claimed = String(body.threadId ?? "").trim();
    if (claimed && claimed !== caller.uid) {
      res.status(403).json({ error: "لا تملك صلاحية تعديل محادثة مستخدم آخر." });
      return;
    }
    const updated = updateServerSupportThread(caller.uid, { unreadByUser: false });
    res.json({ ok: true, thread: updated });
  });

  app.get("/api/admin/support/threads", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية عرض رسائل الدعم حصرية لمطوّر التطبيق فقط." });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({ threads: listAllServerSupportThreads() });
  });

  app.get("/api/admin/support/threads/:threadId/messages", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية عرض رسائل الدعم حصرية لمطوّر التطبيق فقط." });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    const data = getServerSupportThread(req.params.threadId);
    res.json(data);
  });

  app.post("/api/admin/support/threads/:threadId/reply", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية الرد حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = appendServerDeveloperReply({
      threadId: req.params.threadId,
      adminUid: admin.uid,
      text: String(body.text ?? ""),
      imageDataUrl: typeof body.imageDataUrl === "string" ? body.imageDataUrl : undefined,
      messageId: typeof body.messageId === "string" ? body.messageId : undefined,
      userName: typeof body.userName === "string" ? body.userName : undefined,
      userAvatar: typeof body.userAvatar === "string" ? body.userAvatar : undefined,
      userLang: typeof body.userLang === "string" ? body.userLang : undefined,
      accountType:
        body.accountType === "google" || body.accountType === "quick" ? body.accountType : undefined,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, thread: result.thread, message: result.message });
  });

  app.post("/api/admin/support/mirror", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية المزامنة حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    let updatedThreads = 0;
    let updatedMessages = 0;
    if (Array.isArray(body.threads)) {
      updatedThreads = upsertMirrorSupportThreads(
        body.threads as Array<Record<string, unknown>>,
      );
    }
    if (typeof body.threadId === "string" && Array.isArray(body.messages)) {
      updatedMessages = upsertMirrorSupportMessages(
        body.threadId,
        body.messages as Array<Record<string, unknown>>,
      );
    }
    res.json({ ok: true, updatedThreads, updatedMessages });
  });

  app.patch("/api/admin/support/threads/:threadId", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية تحديث المحادثات حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated = updateServerSupportThread(req.params.threadId, {
      status:
        body.status === "open" || body.status === "resolved" ? body.status : undefined,
      unreadByAdmin:
        typeof body.unreadByAdmin === "boolean" ? body.unreadByAdmin : undefined,
    });
    res.json({ ok: true, thread: updated });
  });

  app.post("/api/support/messages/:messageId/react", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const claimed = String(body.threadId ?? "").trim();
    if (claimed && claimed !== caller.uid) {
      res.status(403).json({ error: "لا تملك صلاحية التفاعل في محادثة مستخدم آخر." });
      return;
    }
    const result = setServerMessageReaction(
      caller.uid,
      req.params.messageId,
      "user",
      String(body.emoji ?? ""),
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, message: result.message });
  });

  app.post("/api/admin/support/threads/:threadId/messages/:messageId/react", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية التفاعل حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = setServerMessageReaction(
      req.params.threadId,
      req.params.messageId,
      "admin",
      String(body.emoji ?? ""),
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, message: result.message });
  });

  app.delete("/api/admin/support/threads/:threadId", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية حذف المحادثات حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const deleted = deleteServerSupportThread(req.params.threadId);
    res.json({ ok: true, deleted });
  });

  // =========================================================================
  // Story Reports Routes (Any reader can report; Developer Admin reads/manages)
  // =========================================================================
  app.post("/api/story-reports", reportLimiter, async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    let reporterId = "guest";
    if (req.header("authorization")) {
      const caller = await resolveVerifiedCaller(req);
      if (caller.ok) reporterId = caller.uid;
    }
    const result = createServerStoryReport({
      reportId: typeof body.reportId === "string" ? body.reportId : undefined,
      storyKey: String(body.storyKey ?? ""),
      storyId: String(body.storyId ?? ""),
      storyKind: String(body.storyKind ?? "community"),
      storyTitle: String(body.storyTitle ?? ""),
      storyUrl: String(body.storyUrl ?? ""),
      authorName: typeof body.authorName === "string" ? body.authorName : undefined,
      reporterId,
      reporterName: String(body.reporterName ?? "مستخدم nearfa"),
      reason: String(body.reason ?? "other"),
      details: String(body.details ?? ""),
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, report: result.report });
  });

  app.get("/api/admin/story-reports", async (req, res) => {
    const admin = await verifyStoryReportsModeratorRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية عرض البلاغات حصرية لمطوّر التطبيق أو مشرف البلاغات فقط." });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({ reports: listAllServerStoryReports() });
  });

  app.patch("/api/admin/story-reports/:reportId", async (req, res) => {
    const admin = await verifyStoryReportsModeratorRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية تحديث البلاغات حصرية لمطوّر التطبيق أو مشرف البلاغات فقط." });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const nextStatus = body.status === "resolved" ? "resolved" : "open";
    const updated = updateServerStoryReportStatus(req.params.reportId, nextStatus);
    res.json({ ok: true, report: updated });
  });

  app.delete("/api/admin/story-reports/:reportId", async (req, res) => {
    const admin = await verifyStoryReportsModeratorRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية حذف البلاغات حصرية لمطوّر التطبيق أو مشرف البلاغات فقط." });
      return;
    }
    const deleted = deleteServerStoryReport(req.params.reportId);
    res.json({ ok: true, deleted });
  });

  // =========================================================================
  // Cloud Subscriptions Routes (Primary-Admin-Writable Only, Owner-Readable, Signed Entitlement)
  // =========================================================================
  app.get("/api/subscriptions/me", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const claimed = String(req.query.userId ?? "").trim();
    if (claimed && claimed !== caller.uid) {
      res.status(403).json({ error: "لا تملك صلاحية عرض اشتراك مستخدم آخر." });
      return;
    }
    const sub = getServerSubscription(caller.uid);
    const isPro = isServerSubscriptionPro(sub);
    const entitlementToken = issueSubscriptionEntitlementToken(caller.uid, sub);
    res.setHeader("Cache-Control", "no-store");
    res.json({ subscription: sub, isPro, entitlementToken });
  });

  app.get("/api/admin/subscriptions", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      recordSecurityEvent({
        type: "PRIMARY_ADMIN_DENIED",
        severity: "high",
        ip: getClientIpAddress(req),
        path: req.originalUrl,
      });
      res.status(403).json({ error: "صلاحية إدارة الاشتراكات حصرية لمالك التطبيق الأساسي فقط." });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({ subscriptions: listAllServerSubscriptions() });
  });

  app.post("/api/admin/subscriptions/grant", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      recordSecurityEvent({
        type: "PRIMARY_ADMIN_DENIED",
        severity: "high",
        ip: getClientIpAddress(req),
        path: req.originalUrl,
      });
      res.status(403).json({ error: "صلاحية تفعيل الاشتراكات حصرية لمالك التطبيق الأساسي فقط." });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = upsertServerSubscription({
      userId: String(body.userId ?? ""),
      plan: String(body.plan ?? "monthly") as SubscriptionPlan,
      status: String(body.status ?? "active") as SubscriptionStatus,
      expiresAt: Number(body.expiresAt ?? 0),
      userName: typeof body.userName === "string" ? body.userName : undefined,
      note: typeof body.note === "string" ? body.note : undefined,
      grantedBy: admin.uid,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    recordSecurityEvent({
      type: "SUBSCRIPTION_GRANT",
      severity: "info",
      ip: getClientIpAddress(req),
      uid: result.subscription.userId,
      detail: `plan=${result.subscription.plan} by=${admin.uid}`,
    });
    res.json({ ok: true, subscription: result.subscription });
  });

  app.post("/api/admin/subscriptions/:userId/revoke", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      recordSecurityEvent({
        type: "PRIMARY_ADMIN_DENIED",
        severity: "high",
        ip: getClientIpAddress(req),
        path: req.originalUrl,
      });
      res.status(403).json({ error: "صلاحية إلغاء الاشتراكات حصرية لمالك التطبيق الأساسي فقط." });
      return;
    }
    const updated = revokeServerSubscription(req.params.userId, admin.uid);
    recordSecurityEvent({
      type: "SUBSCRIPTION_REVOKE",
      severity: "info",
      ip: getClientIpAddress(req),
      uid: String(req.params.userId),
      detail: `by=${admin.uid}`,
    });
    res.json({ ok: true, subscription: updated });
  });

  // =========================================================================
  // Developer Gift System Routes (Primary Developer Writes, Verified User Claims)
  // =========================================================================
  app.get("/api/admin/gifts/search-users", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية البحث وإرسال الهدايا حصرية لمطوّر التطبيق فقط." });
      return;
    }

    const rawQ = String(req.query.q ?? "").trim().toLowerCase();
    type GiftCandidate = {
      userId: string;
      displayName: string;
      email?: string;
      accountType: "google" | "quick";
      activeLang: string;
      xp: number;
      isPro: boolean;
      lastSeenAt: number;
    };
    const candidates = new Map<string, GiftCandidate>();
    const ensureCandidate = (rawUid: string): GiftCandidate | null => {
      const uid = rawUid.trim();
      if (!uid || uid === "guest" || uid.length > 128) return null;
      let item = candidates.get(uid);
      if (!item) {
        const sub = getServerSubscription(uid);
        item = {
          userId: uid,
          displayName: "متعلّم nearfa",
          accountType: uid.startsWith("u_") ? "quick" : "google",
          activeLang: "en",
          xp: 0,
          isPro: isServerSubscriptionPro(sub),
          lastSeenAt: 0,
        };
        candidates.set(uid, item);
      }
      return item;
    };

    for (const acct of listEmailAccountsForAdmin()) {
      const c = ensureCandidate(acct.uid);
      if (!c) continue;
      c.email = acct.email;
      const nm = sanitizeInspectorName(acct.name);
      if (nm) c.displayName = nm;
      c.lastSeenAt = Math.max(c.lastSeenAt, acct.updatedAt || acct.createdAt || 0);
    }

    for (const t of listAllServerSupportThreads()) {
      const c = ensureCandidate(t.userId);
      if (!c) continue;
      const nm = sanitizeInspectorName(t.userName);
      if (nm && c.displayName === "متعلّم nearfa") c.displayName = nm;
      if (t.userLang) c.activeLang = t.userLang;
      c.lastSeenAt = Math.max(c.lastSeenAt, t.updatedAt || 0);
    }

    for (const lb of listRecentLeaderboardUsers()) {
      const c = ensureCandidate(lb.userId);
      if (!c) continue;
      const nm = sanitizeInspectorName(lb.displayName);
      if (nm && c.displayName === "متعلّم nearfa") c.displayName = nm;
      if (lb.learningLang) c.activeLang = lb.learningLang;
      c.lastSeenAt = Math.max(c.lastSeenAt, lb.updatedAtMs || 0);
    }

    for (const sub of listAllServerSubscriptions()) {
      const c = ensureCandidate(sub.userId);
      if (!c) continue;
      const nm = sanitizeInspectorName(sub.userName);
      if (nm && c.displayName === "متعلّم nearfa") c.displayName = nm;
      c.lastSeenAt = Math.max(c.lastSeenAt, sub.updatedAt || 0);
    }

    for (const v of listAllVaultRecords()) {
      if (!v.key || v.key.startsWith("NF-")) continue;
      const c = ensureCandidate(v.key);
      if (!c) continue;
      const parsed = extractSnapshotSummary(v.snapshot);
      c.activeLang = parsed.activeLang || c.activeLang;
      c.xp = Math.max(c.xp, parsed.xp);
      c.lastSeenAt = Math.max(c.lastSeenAt, v.updatedAt || 0);
    }

    const filtered = Array.from(candidates.values())
      .filter((u) => {
        if (!rawQ) return true;
        return (
          u.displayName.toLowerCase().includes(rawQ) ||
          u.userId.toLowerCase().includes(rawQ) ||
          (u.email?.toLowerCase().includes(rawQ) ?? false)
        );
      })
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt || b.xp - a.xp)
      .slice(0, 20);

    res.setHeader("Cache-Control", "no-store");
    res.json({ users: filtered });
  });

  app.get("/api/admin/gifts", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية عرض الهدايا حصرية لمطوّر التطبيق فقط." });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({ gifts: listAllDeveloperGiftsAdmin() });
  });

  app.post("/api/admin/gifts", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      recordSecurityEvent({
        type: "PRIMARY_ADMIN_DENIED",
        severity: "high",
        ip: getClientIpAddress(req),
        path: req.originalUrl,
      });
      res.status(403).json({ error: "صلاحية إرسال الهدايا حصرية لمطوّر التطبيق فقط." });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    let targetUserId = typeof body.targetUserId === "string" ? body.targetUserId.trim() : "";
    const targetEmail = typeof body.targetEmail === "string" ? body.targetEmail.trim().toLowerCase() : "";
    const targetName = typeof body.targetName === "string" ? body.targetName.trim() : "";

    // Resolve email-account UID automatically if developer entered an email
    if (!targetUserId && targetEmail) {
      const matchedAcct = listEmailAccountsForAdmin().find((a) => a.email === targetEmail);
      if (matchedAcct) targetUserId = matchedAcct.uid;
    }

    const proPlan = String(body.proPlan ?? "none") as GiftProPlan;
    const result = createDeveloperGift({
      targetUserId: targetUserId || undefined,
      targetEmail: targetEmail || undefined,
      targetName: targetName || undefined,
      targetDisplayLabel:
        typeof body.targetDisplayLabel === "string" ? body.targetDisplayLabel : undefined,
      bonusXp: Number(body.bonusXp ?? 0),
      proPlan,
      title: String(body.title ?? ""),
      message: String(body.message ?? ""),
      createdByUid: admin.uid,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    // If UID is already resolved and gift includes Pro, activate it immediately too
    if (result.gift.targetUserId && result.gift.proPlan !== "none") {
      upsertServerSubscription({
        userId: result.gift.targetUserId,
        plan: result.gift.proPlan,
        status: "active",
        expiresAt: computeGiftPlanExpiresAt(result.gift.proPlan),
        userName: result.gift.targetName || result.gift.targetDisplayLabel,
        note: `هدية المطوّر: ${result.gift.title}`,
        grantedBy: admin.uid,
      });
    }

    recordSecurityEvent({
      type: "DEV_GIFT_CREATED",
      severity: "info",
      ip: getClientIpAddress(req),
      uid: result.gift.targetUserId || result.gift.targetEmail || result.gift.targetName || "unknown",
      detail: `xp=${result.gift.bonusXp} plan=${result.gift.proPlan} by=${admin.uid}`,
    });

    res.json({ ok: true, gift: result.gift });
  });

  app.get("/api/gifts/pending", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const emailAcct = !caller.email ? getEmailAccountByUid(caller.uid) : null;
    const effectiveEmail = caller.email || emailAcct?.email || "";
    const displayName =
      String(req.query.name ?? "").trim().slice(0, 60) || emailAcct?.name || "";
    const pending = getPendingGiftsForCaller({
      uid: caller.uid,
      email: effectiveEmail || undefined,
      displayName: displayName || undefined,
    });
    res.setHeader("Cache-Control", "no-store");
    res.json({ gifts: pending });
  });

  app.post("/api/gifts/:giftId/claim", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const emailAcct = !caller.email ? getEmailAccountByUid(caller.uid) : null;
    const effectiveEmail = caller.email || emailAcct?.email || "";
    const displayName =
      (typeof body.displayName === "string" ? body.displayName.trim().slice(0, 60) : "") ||
      emailAcct?.name ||
      "";

    const claim = claimDeveloperGiftForCaller({
      giftId: String(req.params.giftId ?? ""),
      uid: caller.uid,
      email: effectiveEmail || undefined,
      displayName: displayName || undefined,
    });
    if (!claim.ok) {
      res.status(claim.status).json({ error: claim.error });
      return;
    }

    let subscriptionGranted = false;
    if (claim.gift.proPlan !== "none") {
      const subRes = upsertServerSubscription({
        userId: caller.uid,
        plan: claim.gift.proPlan,
        status: "active",
        expiresAt: computeGiftPlanExpiresAt(claim.gift.proPlan),
        userName: displayName || claim.gift.targetName,
        note: `هدية المطوّر: ${claim.gift.title}`,
        grantedBy: claim.gift.createdByUid,
      });
      subscriptionGranted = subRes.ok;
    }

    res.json({
      ok: true,
      gift: claim.gift,
      subscriptionGranted,
    });
  });

  // ---- Strictly Isolated Private Chat: Primary Developer <-> Reports Moderator ----
  app.get("/api/mod-chat/unread", async (req, res) => {
    const auth = await verifyDevOrModChatRequest(req.header("authorization"));
    if (!auth) {
      res.status(403).json({ error: "هذه المحادثة خاصة بالمطوّر ومشرف البلاغات فقط." });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({ unreadCount: getModChatUnreadCount(auth.role), myRole: auth.role });
  });

  app.get("/api/mod-chat/messages", async (req, res) => {
    const auth = await verifyDevOrModChatRequest(req.header("authorization"));
    if (!auth) {
      res.status(403).json({ error: "هذه المحادثة خاصة بالمطوّر ومشرف البلاغات فقط." });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json(getModChatSnapshot(auth.role));
  });

  app.post("/api/mod-chat/messages", async (req, res) => {
    const auth = await verifyDevOrModChatRequest(req.header("authorization"));
    if (!auth) {
      res.status(403).json({ error: "هذه المحادثة خاصة بالمطوّر ومشرف البلاغات فقط." });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = appendModChatMessage({
      senderRole: auth.role,
      senderEmail: auth.user.email,
      senderName: typeof body.senderName === "string" ? body.senderName : "",
      text: body.text,
      imageDataUrl: body.imageDataUrl,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, message: result.message });
  });

  app.post("/api/mod-chat/read", async (req, res) => {
    const auth = await verifyDevOrModChatRequest(req.header("authorization"));
    if (!auth) {
      res.status(403).json({ error: "هذه المحادثة خاصة بالمطوّر ومشرف البلاغات فقط." });
      return;
    }
    res.json(markModChatRead(auth.role));
  });

  // ---- Developer In-App Broadcast Notifications & Optional Polls ----
  app.get("/api/admin/broadcasts", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية إدارة الإشعارات حصرية للمطوّر الأساسي فقط." });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({ broadcasts: listBroadcastsAdmin() });
  });

  app.post("/api/admin/broadcasts", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية إرسال الإشعارات حصرية للمطوّر الأساسي فقط." });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = createBroadcastAdmin({
      title: body.title,
      body: body.body,
      targetMode: body.targetMode,
      targetUserIds: body.targetUserIds,
      targetEmails: body.targetEmails,
      pollQuestion: body.pollQuestion,
      pollOptions: body.pollOptions,
      createdByEmail: admin.email,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, broadcast: result.broadcast });
  });

  app.patch("/api/admin/broadcasts/:id", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية تعديل الإشعارات حصرية للمطوّر الأساسي فقط." });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = setBroadcastActiveAdmin(String(req.params.id ?? ""), Boolean(body.active));
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, broadcast: result.broadcast });
  });

  app.delete("/api/admin/broadcasts/:id", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية حذف الإشعارات حصرية للمطوّر الأساسي فقط." });
      return;
    }
    const deleted = deleteBroadcastAdmin(String(req.params.id ?? ""));
    if (!deleted) {
      res.status(404).json({ error: "الإشعار غير موجود." });
      return;
    }
    res.json({ ok: true });
  });

  app.get("/api/broadcasts/active", async (req, res) => {
    const rawLang = String(req.query.lang ?? "ar").trim().toLowerCase().slice(0, 16) || "ar";
    const baseLang = rawLang.split("-")[0] || "ar";
    let caller: { uid?: string; email?: string } | null = null;
    if (req.header("authorization")) {
      const verified = await resolveVerifiedCaller(req);
      if (verified.ok) {
        const emailAcct = !verified.email ? getEmailAccountByUid(verified.uid) : null;
        caller = { uid: verified.uid, email: verified.email || emailAcct?.email || "" };
      }
    }
    const records = getActiveBroadcastRecordsForCaller(caller);

    if (baseLang !== "ar" && records.length > 0) {
      for (const rec of records) {
        const cached = rec.translations?.[rawLang] ?? rec.translations?.[baseLang];
        if (!cached) {
          try {
            const rawTexts: string[] = [rec.title];
            if (rec.body) rawTexts.push(rec.body);
            if (rec.pollQuestion) rawTexts.push(rec.pollQuestion);
            for (const opt of rec.pollOptions) rawTexts.push(opt.label);
            const targetLangName = String(req.query.langName ?? baseLang).trim().slice(0, 40) || baseLang;
            const trMap = await translateUiBatch(rawLang, targetLangName, rawTexts);
            let cursor = 0;
            const trTitle = trMap[rawTexts[cursor++]] || rec.title;
            const trBody = rec.body ? trMap[rawTexts[cursor++]] || rec.body : "";
            const trPollQuestion = rec.pollQuestion
              ? trMap[rawTexts[cursor++]] || rec.pollQuestion
              : undefined;
            const trPollOptions: Record<string, string> = {};
            for (const opt of rec.pollOptions) {
              trPollOptions[opt.id] = trMap[rawTexts[cursor++]] || opt.label;
            }
            const entry = {
              title: trTitle,
              body: trBody,
              ...(trPollQuestion ? { pollQuestion: trPollQuestion } : {}),
              pollOptions: trPollOptions,
            };
            saveBroadcastTranslation(rec.id, rawLang, entry);
            rec.translations = { ...(rec.translations || {}), [rawLang]: entry };
          } catch {
            // Fall back gracefully to original text if translation service is busy
          }
        }
      }
    }

    res.setHeader("Cache-Control", "no-store");
    res.json({
      broadcasts: records.map((rec) => toPublicBroadcastView(rec, caller?.uid ?? null, rawLang)),
    });
  });

  app.post("/api/broadcasts/:id/dismiss", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const result = dismissBroadcastForUser(String(req.params.id ?? ""), caller.uid);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  app.post("/api/broadcasts/:id/vote", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const emailAcct = !caller.email ? getEmailAccountByUid(caller.uid) : null;
    const effectiveEmail = caller.email || emailAcct?.email || "";
    const body = (req.body ?? {}) as Record<string, unknown>;
    const optionId = typeof body.optionId === "string" ? body.optionId.trim() : "";
    const rawLang = typeof body.lang === "string" ? body.lang.trim().toLowerCase().slice(0, 16) : "ar";

    const result = voteBroadcastForUser({
      broadcastId: String(req.params.id ?? ""),
      uid: caller.uid,
      email: effectiveEmail || undefined,
      optionId,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      ok: true,
      broadcast: toPublicBroadcastView(result.broadcast, caller.uid, rawLang),
    });
  });

  app.get("/api/admin/security-events", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      recordSecurityEvent({
        type: "PRIMARY_ADMIN_DENIED",
        severity: "high",
        ip: getClientIpAddress(req),
        path: req.path,
      });
      res.status(403).json({ error: "صلاحية عرض سجل الأمان حصرية لمالك التطبيق الأساسي فقط." });
      return;
    }
    const limit = Math.max(1, Math.min(300, Number(req.query.limit ?? 100) || 100));
    const typeFilter = typeof req.query.type === "string" && req.query.type.trim() ? req.query.type.trim() : undefined;
    const severityFilter =
      typeof req.query.severity === "string" && req.query.severity.trim()
        ? req.query.severity.trim().toLowerCase()
        : undefined;
    const events = listSecurityEvents(limit, { type: typeFilter, severity: severityFilter });
    res.setHeader("Cache-Control", "no-store");
    res.json({ events, totalReturned: events.length });
  });

  app.post("/api/admin/backup", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      recordSecurityEvent({
        type: "PRIMARY_ADMIN_DENIED",
        severity: "high",
        ip: getClientIpAddress(req),
        path: req.path,
      });
      res.status(403).json({ error: "صلاحية النسخ الاحتياطي حصرية لمالك التطبيق الأساسي فقط." });
      return;
    }
    const result = createDataBackup({ reason: "manual" });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true, backup: result.backup });
  });

  app.get("/api/admin/backups", async (req, res) => {
    const admin = await verifyPrimaryAdminRequest(req.header("authorization"));
    if (!admin) {
      recordSecurityEvent({
        type: "PRIMARY_ADMIN_DENIED",
        severity: "high",
        ip: getClientIpAddress(req),
        path: req.path,
      });
      res.status(403).json({ error: "صلاحية عرض النسخ الاحتياطية حصرية لمالك التطبيق الأساسي فقط." });
      return;
    }
    const backups = listDataBackups();
    res.setHeader("Cache-Control", "no-store");
    res.json({ backups, totalReturned: backups.length });
  });

  // =========================================================================
  // Developer Admin User Progress & Stats Inspector (STRICT ZERO-EMAIL PRIVACY)
  // =========================================================================
  function sanitizeInspectorName(raw: unknown): string {
    if (typeof raw !== "string") return "";
    const cleaned = raw.replace(/@.*/g, "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 40);
    return cleaned;
  }

  function extractSnapshotSummary(
    snapshot: Record<string, unknown> | null | undefined,
    todayKey = getTodayDateKeyServer(),
  ) {
    if (!snapshot || typeof snapshot !== "object") {
      return {
        displayName: "",
        avatarUrl: undefined as string | undefined,
        coverSrc: undefined as string | undefined,
        activeLang: "en",
        learningLangs: [] as string[],
        dailyGoal: 0,
        completedStages: 0,
        totalStars: 0,
        xp: 0,
        level: 1,
        streakDays: 0,
        dailyCheckInStreak: 0,
        dailyCheckInLastDate: null as string | null,
        dailyCheckInTotal: 0,
        reviewCount: 0,
        storiesReadCount: 0,
        activeDaysCount: 0,
        nirPassPoints: 0,
        nirPassTier: 0,
        nirPassClaimedMissions: 0,
        goalsTodayXp: 0,
        goalsTodayStages: 0,
        goalsTodayWordsSentences: 0,
        goalsTodayStoriesPodcasts: 0,
        goalsTodayReviews: 0,
        goalsTotalXp: 0,
        goalsActiveDays: 0,
        languagesDetail: [] as Array<{
          lang: string;
          completedStages: number;
          totalStars: number;
          placementLevel?: string;
          activeDays: number;
        }>,
      };
    }

    const activeLang = typeof snapshot.activeLang === "string" ? snapshot.activeLang : "en";
    const learningLangs = Array.isArray(snapshot.learningLangs)
      ? snapshot.learningLangs.filter((x): x is string => typeof x === "string")
      : [];
    const dailyGoal = Math.max(0, Math.floor(Number(snapshot.dailyGoal) || 0));

    const summary =
      snapshot.summary && typeof snapshot.summary === "object"
        ? (snapshot.summary as Record<string, unknown>)
        : {};
    const profileObj =
      snapshot.profile && typeof snapshot.profile === "object"
        ? (snapshot.profile as Record<string, unknown>)
        : {};
    const displayName =
      sanitizeInspectorName(
        snapshot.displayName ?? snapshot.nameCustom ?? profileObj.name ?? summary.displayName,
      ) || "";
    const rawAvatar =
      typeof snapshot.avatarSrc === "string" && snapshot.avatarSrc
        ? snapshot.avatarSrc
        : typeof profileObj.avatarSrc === "string" && profileObj.avatarSrc
          ? profileObj.avatarSrc
          : undefined;
    const avatarUrl = rawAvatar && rawAvatar.length <= 24000 ? rawAvatar : undefined;
    const rawCover =
      typeof snapshot.coverSrc === "string" && snapshot.coverSrc
        ? snapshot.coverSrc
        : typeof profileObj.coverSrc === "string" && profileObj.coverSrc
          ? profileObj.coverSrc
          : undefined;
    const coverSrc = rawCover && rawCover.length <= 60000 ? rawCover : undefined;
    const pathByLang =
      snapshot.pathByLang && typeof snapshot.pathByLang === "object"
        ? (snapshot.pathByLang as Record<string, Record<string, unknown>>)
        : {};
    const activityDaysByLang =
      snapshot.activityDaysByLang && typeof snapshot.activityDaysByLang === "object"
        ? (snapshot.activityDaysByLang as Record<string, unknown>)
        : {};
    const placementByLang =
      snapshot.placementByLang && typeof snapshot.placementByLang === "object"
        ? (snapshot.placementByLang as Record<string, Record<string, unknown>>)
        : {};
    const reviewItems = Array.isArray(snapshot.reviewItems) ? snapshot.reviewItems : [];
    const storyPositions =
      snapshot.storyPositions && typeof snapshot.storyPositions === "object"
        ? (snapshot.storyPositions as Record<string, unknown>)
        : {};

    const langSet = new Set<string>([
      activeLang,
      ...learningLangs,
      ...Object.keys(pathByLang),
      ...Object.keys(activityDaysByLang),
    ]);

    const allDays = new Set<string>();
    const languagesDetail: Array<{
      lang: string;
      completedStages: number;
      totalStars: number;
      placementLevel?: string;
      activeDays: number;
    }> = [];

    let calcStages = 0;
    let calcStars = 0;

    for (const lang of langSet) {
      if (!lang || typeof lang !== "string") continue;
      const stagesMap = pathByLang[lang];
      let langStages = 0;
      let langStars = 0;
      if (stagesMap && typeof stagesMap === "object") {
        for (const st of Object.values(stagesMap)) {
          if (st && typeof st === "object") {
            const rec = st as Record<string, unknown>;
            const stars = Math.max(0, Math.floor(Number(rec.stars) || 0));
            const completed = Boolean(rec.completed) || stars > 0;
            if (completed) langStages += 1;
            langStars += stars;
          }
        }
      }
      const daysArr = Array.isArray(activityDaysByLang[lang])
        ? (activityDaysByLang[lang] as unknown[]).filter((d): d is string => typeof d === "string")
        : [];
      daysArr.forEach((d) => allDays.add(d));
      const plc = placementByLang[lang];
      const placementLevel =
        plc && typeof plc.level === "string"
          ? plc.level
          : plc && typeof plc.cefr === "string"
            ? plc.cefr
            : undefined;

      calcStages += langStages;
      calcStars += langStars;
      if (lang === activeLang || langStages > 0 || daysArr.length > 0 || learningLangs.includes(lang)) {
        languagesDetail.push({
          lang,
          completedStages: langStages,
          totalStars: langStars,
          ...(placementLevel ? { placementLevel } : {}),
          activeDays: daysArr.length,
        });
      }
    }

    languagesDetail.sort((a, b) => b.completedStages - a.completedStages || b.activeDays - a.activeDays);

    const rawCheckIn =
      snapshot.dailyCheckIn && typeof snapshot.dailyCheckIn === "object"
        ? (snapshot.dailyCheckIn as Record<string, unknown>)
        : {};
    const dailyCheckInStreak = Math.max(0, Math.floor(Number(rawCheckIn.streak) || 0));
    const dailyCheckInTotal = Math.max(0, Math.floor(Number(rawCheckIn.totalClaims) || 0));
    const dailyCheckInLastDate =
      typeof rawCheckIn.lastClaimDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawCheckIn.lastClaimDate)
        ? rawCheckIn.lastClaimDate
        : null;

    const cartoonProgress =
      snapshot.cartoonProgress && typeof snapshot.cartoonProgress === "object"
        ? (snapshot.cartoonProgress as Record<string, unknown>)
        : {};
    const nirPassObj =
      cartoonProgress["nearfa-nir-pass-v1"] &&
      typeof cartoonProgress["nearfa-nir-pass-v1"] === "object"
        ? (cartoonProgress["nearfa-nir-pass-v1"] as Record<string, unknown>)
        : {};
    const nirPassPoints = Math.max(0, Math.floor(Number(nirPassObj.passPoints) || 0));
    const nirPassTier = Math.min(30, Math.floor(nirPassPoints / 1000));
    const nirPassClaimedMissions = Array.isArray(nirPassObj.claimedMissionKeys)
      ? nirPassObj.claimedMissionKeys.length
      : 0;

    const goalsObj =
      cartoonProgress["nearfa-goals-progress-v1"] &&
      typeof cartoonProgress["nearfa-goals-progress-v1"] === "object"
        ? (cartoonProgress["nearfa-goals-progress-v1"] as Record<string, unknown>)
        : {};
    const routineObj =
      snapshot.dailyRoutine && typeof snapshot.dailyRoutine === "object"
        ? (snapshot.dailyRoutine as Record<string, unknown>)
        : {};

    let goalsTodayXp = 0;
    let goalsTodayStages = 0;
    let goalsTodayWordsSentences = 0;
    let goalsTodayStoriesPodcasts = 0;
    let goalsTodayReviews = 0;
    let goalsTotalXp = 0;
    const goalsActiveDates = new Set<string>();

    for (const [gk, rawRec] of Object.entries(goalsObj)) {
      if (!rawRec || typeof rawRec !== "object") continue;
      const rec = rawRec as Record<string, unknown>;
      const dk =
        typeof rec.dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rec.dateKey)
          ? rec.dateKey
          : gk.split("::")[0] || "";
      const gXp = Math.max(0, Math.floor(Number(rec.xp) || 0));
      const gStages = Math.max(0, Math.floor(Number(rec.stages) || 0));
      const gStories = Math.max(0, Math.floor(Number(rec.stories) || 0));
      const gPodcasts = Math.max(0, Math.floor(Number(rec.podcasts) || 0));
      const gWords = Math.max(0, Math.floor(Number(rec.words) || 0));
      const gSentences = Math.max(0, Math.floor(Number(rec.sentences) || 0));
      const gReviews = Math.max(0, Math.floor(Number(rec.reviews) || 0));

      goalsTotalXp += gXp;
      if (
        dk &&
        (gXp > 0 ||
          gStages > 0 ||
          gStories > 0 ||
          gPodcasts > 0 ||
          gWords > 0 ||
          gSentences > 0 ||
          gReviews > 0)
      ) {
        goalsActiveDates.add(dk);
      }
      if (dk === todayKey) {
        goalsTodayXp += gXp;
        goalsTodayStages += gStages;
        goalsTodayWordsSentences += gWords + gSentences;
        goalsTodayStoriesPodcasts += gStories + gPodcasts;
        goalsTodayReviews += gReviews;
      }
    }

    let routineReviewsToday = 0;
    for (const [rk, rawRt] of Object.entries(routineObj)) {
      if (!rawRt || typeof rawRt !== "object") continue;
      const rt = rawRt as Record<string, unknown>;
      const dk =
        typeof rt.dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rt.dateKey)
          ? rt.dateKey
          : rk.split("::")[0] || "";
      const rev = Math.max(0, Math.floor(Number(rt.reviewsCount) || 0));
      if (dk && (Boolean(rt.lessonDone) || Boolean(rt.immersionDone) || rev > 0)) {
        goalsActiveDates.add(dk);
      }
      if (dk === todayKey) {
        routineReviewsToday += rev;
      }
    }
    goalsTodayReviews = Math.max(goalsTodayReviews, routineReviewsToday);

    return {
      displayName,
      avatarUrl,
      coverSrc,
      activeLang,
      learningLangs: Array.from(new Set(learningLangs.length > 0 ? learningLangs : [activeLang])),
      dailyGoal,
      completedStages: Math.max(calcStages, Math.floor(Number(summary.completedStages) || 0)),
      totalStars: Math.max(calcStars, Math.floor(Number(summary.totalStars) || 0)),
      xp: Math.max(Math.floor(Number(snapshot.xp) || 0), Math.floor(Number(summary.xp) || 0)),
      level: Math.max(1, Math.min(50, Math.floor(Number(snapshot.level) || 1))),
      streakDays: Math.max(
        Math.floor(Number(snapshot.streakDays) || 0),
        Math.floor(Number(summary.streakDays) || 0),
      ),
      dailyCheckInStreak,
      dailyCheckInLastDate,
      dailyCheckInTotal,
      reviewCount: Math.max(reviewItems.length, Math.floor(Number(summary.reviewCount) || 0)),
      storiesReadCount: Object.keys(storyPositions).length,
      activeDaysCount: allDays.size,
      nirPassPoints,
      nirPassTier,
      nirPassClaimedMissions,
      goalsTodayXp,
      goalsTodayStages,
      goalsTodayWordsSentences,
      goalsTodayStoriesPodcasts,
      goalsTodayReviews,
      goalsTotalXp,
      goalsActiveDays: goalsActiveDates.size,
      languagesDetail,
    };
  }

  app.get("/api/admin/users", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية عرض حسابات المتعلمين حصرية لمطوّر التطبيق فقط." });
      return;
    }

    const rawDateKey = typeof req.query.dateKey === "string" ? req.query.dateKey.trim() : "";
    const todayKey = /^\d{4}-\d{2}-\d{2}$/.test(rawDateKey)
      ? rawDateKey
      : getTodayDateKeyServer();
    const map = new Map<
      string,
      {
        userId: string;
        displayName: string;
        avatarUrl?: string;
        coverSrc?: string;
        accountType: "google" | "quick";
        activeLang: string;
        xp: number;
        level: number;
        completedStages: number;
        streakDays: number;
        dailyCheckInStreak: number;
        dailyCheckInLastDate: string | null;
        dailyCheckInTotal: number;
        nirPassPoints: number;
        nirPassTier: number;
        nirPassClaimedMissions: number;
        goalsTodayXp: number;
        goalsTodayStages: number;
        goalsTodayWordsSentences: number;
        goalsTodayStoriesPodcasts: number;
        goalsTodayReviews: number;
        goalsTotalXp: number;
        goalsActiveDays: number;
        overrideLevel: number | null;
        unlockAllFeatures: boolean;
        unlockedFeatures: string[];
        todayStudySeconds: number;
        isPro: boolean;
        plan: string;
        isBanned: boolean;
        lastSeenAt: number;
      }
    >();

    const ensure = (rawUid: string) => {
      const uid = rawUid.trim();
      if (!uid || uid === "guest" || uid.length > 128) return null;
      let item = map.get(uid);
      if (!item) {
        const sub = getServerSubscription(uid);
        const isPro = Boolean(
          sub &&
            sub.status === "active" &&
            sub.plan !== "free" &&
            (sub.plan === "lifetime" || sub.expiresAt === 0 || sub.expiresAt > Date.now()),
        );
        const ban = getServerAuthorBan(uid);
        const todayStudy = getUserStudyRecord(uid, todayKey);
        item = {
          userId: uid,
          displayName: "متعلّم nearfa",
          accountType: uid.startsWith("u_") ? "quick" : "google",
          activeLang: todayStudy?.learningLang ?? "en",
          xp: 0,
          level: 1,
          completedStages: 0,
          streakDays: 0,
          dailyCheckInStreak: 0,
          dailyCheckInLastDate: null,
          dailyCheckInTotal: 0,
          nirPassPoints: 0,
          nirPassTier: 0,
          nirPassClaimedMissions: 0,
          goalsTodayXp: 0,
          goalsTodayStages: 0,
          goalsTodayWordsSentences: 0,
          goalsTodayStoriesPodcasts: 0,
          goalsTodayReviews: 0,
          goalsTotalXp: 0,
          goalsActiveDays: 0,
          overrideLevel: null,
          unlockAllFeatures: false,
          unlockedFeatures: [],
          todayStudySeconds: todayStudy?.activeSeconds ?? 0,
          isPro,
          plan: isPro && sub ? sub.plan : "free",
          isBanned: Boolean(ban),
          lastSeenAt: todayStudy?.updatedAtMs ?? 0,
        };
        map.set(uid, item);
      }
      return item;
    };

    for (const lp of listAllLivePresenceRecords()) {
      const u = ensure(lp.userId);
      if (!u) continue;
      const nm = sanitizeInspectorName(lp.displayName);
      if (nm && nm !== "متعلّم nearfa") u.displayName = nm;
      if (lp.avatarUrl && !u.avatarUrl) u.avatarUrl = lp.avatarUrl;
      if (lp.learningLang) u.activeLang = lp.learningLang;
      u.accountType = lp.accountType;
      if (lp.dateKey === todayKey) {
        u.todayStudySeconds = Math.max(u.todayStudySeconds, lp.todayActiveSeconds || 0);
      }
      u.lastSeenAt = Math.max(u.lastSeenAt, lp.lastSeenAt || 0);
    }

    for (const acct of listEmailAccountsForAdmin()) {
      const u = ensure(acct.uid);
      if (!u) continue;
      const nm = sanitizeInspectorName(acct.name);
      if (nm && u.displayName === "متعلّم nearfa") u.displayName = nm;
      u.accountType = "google";
      u.lastSeenAt = Math.max(u.lastSeenAt, acct.createdAt || 0);
    }

    for (const qc of listQuickCredentialUids()) {
      const u = ensure(qc.uid);
      if (!u) continue;
      u.accountType = "quick";
      u.lastSeenAt = Math.max(u.lastSeenAt, qc.updatedAt || qc.createdAt || 0);
    }

    for (const t of listAllServerSupportThreads()) {
      const u = ensure(t.userId);
      if (!u) continue;
      const nm = sanitizeInspectorName(t.userName);
      if (nm && u.displayName === "متعلّم nearfa") u.displayName = nm;
      if (t.userAvatar && !u.avatarUrl) u.avatarUrl = t.userAvatar;
      if (t.userLang) u.activeLang = t.userLang;
      u.accountType = t.accountType;
      u.lastSeenAt = Math.max(u.lastSeenAt, t.updatedAt || 0);
    }

    for (const lb of listRecentLeaderboardUsers()) {
      const u = ensure(lb.userId);
      if (!u) continue;
      const nm = sanitizeInspectorName(lb.displayName);
      if (nm) u.displayName = nm;
      if (lb.avatarUrl && !u.avatarUrl) u.avatarUrl = lb.avatarUrl;
      if (lb.learningLang) u.activeLang = lb.learningLang;
      if (lb.dateKey === todayKey) {
        u.todayStudySeconds = Math.max(u.todayStudySeconds, lb.activeSeconds);
      }
      u.lastSeenAt = Math.max(u.lastSeenAt, lb.updatedAtMs || 0);
    }

    for (const sub of listAllServerSubscriptions()) {
      const u = ensure(sub.userId);
      if (!u) continue;
      const nm = sanitizeInspectorName(sub.userName);
      if (nm && u.displayName === "متعلّم nearfa") u.displayName = nm;
      u.lastSeenAt = Math.max(u.lastSeenAt, sub.updatedAt || 0);
    }

    for (const v of listAllVaultRecords()) {
      if (!v.key || v.key.startsWith("NF-")) continue;
      const u = ensure(v.key);
      if (!u) continue;
      const parsed = extractSnapshotSummary(v.snapshot, todayKey);
      if (parsed.displayName && u.displayName === "متعلّم nearfa") u.displayName = parsed.displayName;
      if (parsed.avatarUrl && !u.avatarUrl) u.avatarUrl = parsed.avatarUrl;
      if (parsed.coverSrc && !u.coverSrc) u.coverSrc = parsed.coverSrc;
      u.activeLang = parsed.activeLang || u.activeLang;
      u.xp = Math.max(u.xp, parsed.xp);
      u.level = Math.max(u.level, parsed.level);
      u.completedStages = Math.max(u.completedStages, parsed.completedStages);
      u.streakDays = Math.max(u.streakDays, parsed.streakDays);
      u.dailyCheckInStreak = Math.max(u.dailyCheckInStreak, parsed.dailyCheckInStreak);
      u.dailyCheckInTotal = Math.max(u.dailyCheckInTotal, parsed.dailyCheckInTotal);
      u.nirPassPoints = Math.max(u.nirPassPoints, parsed.nirPassPoints);
      u.nirPassTier = Math.max(u.nirPassTier, parsed.nirPassTier);
      u.nirPassClaimedMissions = Math.max(u.nirPassClaimedMissions, parsed.nirPassClaimedMissions);
      u.goalsTodayXp = Math.max(u.goalsTodayXp, parsed.goalsTodayXp);
      u.goalsTodayStages = Math.max(u.goalsTodayStages, parsed.goalsTodayStages);
      u.goalsTodayWordsSentences = Math.max(u.goalsTodayWordsSentences, parsed.goalsTodayWordsSentences);
      u.goalsTodayStoriesPodcasts = Math.max(u.goalsTodayStoriesPodcasts, parsed.goalsTodayStoriesPodcasts);
      u.goalsTodayReviews = Math.max(u.goalsTodayReviews, parsed.goalsTodayReviews);
      u.goalsTotalXp = Math.max(u.goalsTotalXp, parsed.goalsTotalXp);
      u.goalsActiveDays = Math.max(u.goalsActiveDays, parsed.goalsActiveDays);
      if (!u.dailyCheckInLastDate && parsed.dailyCheckInLastDate) {
        u.dailyCheckInLastDate = parsed.dailyCheckInLastDate;
      }
      u.lastSeenAt = Math.max(u.lastSeenAt, v.updatedAt || 0);
    }

    const users = Array.from(map.values())
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt || b.xp - a.xp)
      .slice(0, 500);

    res.setHeader("Cache-Control", "no-store");
    res.json({ users });
  });

  app.get("/api/admin/users/:userId/inspect", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية عرض إحصائيات المستخدمين حصرية لمطوّر التطبيق فقط." });
      return;
    }

    const cleanUid = String(req.params.userId ?? "").trim();
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(cleanUid) || cleanUid === "guest") {
      res.status(400).json({ error: "معرّف الحساب غير صالح." });
      return;
    }

    const rawDateKey = typeof req.query.dateKey === "string" ? req.query.dateKey.trim() : "";
    const inspectDateKey = /^\d{4}-\d{2}-\d{2}$/.test(rawDateKey)
      ? rawDateKey
      : getTodayDateKeyServer();
    const vaultRec = loadProgressFromVault(cleanUid);
    const parsed = extractSnapshotSummary(vaultRec?.snapshot, inspectDateKey);
    const study = getUserRecentStudyHistory(cleanUid);
    const sub = getServerSubscription(cleanUid);
    const ban = getServerAuthorBan(cleanUid);
    const support = getServerSupportThread(cleanUid);
    const presence = getLivePresenceByUid(cleanUid);
    const emailAcct = getEmailAccountByUid(cleanUid);
    const stories = listServerCommunityStories({ authorId: cleanUid });

    const displayName =
      sanitizeInspectorName(study.latestRecord?.displayName) ||
      sanitizeInspectorName(presence?.displayName) ||
      sanitizeInspectorName(support.thread?.userName) ||
      sanitizeInspectorName(sub?.userName) ||
      sanitizeInspectorName(emailAcct?.name) ||
      parsed.displayName ||
      "متعلّم nearfa";
    const avatarUrl =
      study.latestRecord?.avatarUrl ||
      presence?.avatarUrl ||
      support.thread?.userAvatar ||
      parsed.avatarUrl;

    res.setHeader("Cache-Control", "no-store");
    res.json({
      userId: cleanUid,
      displayName,
      ...(avatarUrl ? { avatarUrl } : {}),
      ...(parsed.coverSrc ? { coverSrc: parsed.coverSrc } : {}),
      accountType: presence?.accountType ?? (cleanUid.startsWith("u_") ? "quick" : "google"),
      emailHidden: true,
      activeLang:
        parsed.activeLang ||
        study.latestRecord?.learningLang ||
        presence?.learningLang ||
        support.thread?.userLang ||
        "en",
      learningLangs: parsed.learningLangs,
      dailyGoal: parsed.dailyGoal,
      xp: parsed.xp,
      level: parsed.level,
      completedStages: parsed.completedStages,
      totalStars: parsed.totalStars,
      streakDays: parsed.streakDays,
      dailyCheckInStreak: parsed.dailyCheckInStreak,
      dailyCheckInLastDate: parsed.dailyCheckInLastDate,
      dailyCheckInTotal: parsed.dailyCheckInTotal,
      overrideLevel: null,
      unlockAllFeatures: false,
      unlockedFeatures: [],
      reviewCount: parsed.reviewCount,
      storiesReadCount: parsed.storiesReadCount,
      publishedStoriesCount: stories.length,
      activeDaysCount: parsed.activeDaysCount,
      nirPassPoints: parsed.nirPassPoints,
      nirPassTier: parsed.nirPassTier,
      nirPassClaimedMissions: parsed.nirPassClaimedMissions,
      goalsTodayXp: parsed.goalsTodayXp,
      goalsTodayStages: parsed.goalsTodayStages,
      goalsTodayWordsSentences: parsed.goalsTodayWordsSentences,
      goalsTodayStoriesPodcasts: parsed.goalsTodayStoriesPodcasts,
      goalsTodayReviews: parsed.goalsTodayReviews,
      goalsTotalXp: parsed.goalsTotalXp,
      goalsActiveDays: parsed.goalsActiveDays,
      languagesDetail: parsed.languagesDetail,
      todayStudySeconds: Math.max(
        study.todaySeconds,
        presence?.dateKey === getTodayDateKeyServer() ? presence.todayActiveSeconds || 0 : 0,
      ),
      recent7DaysStudySeconds: study.recent7DaysSeconds,
      todayBreakdown: study.todayBreakdown,
      dailyHistory: study.dailyHistory,
      subscription: sub,
      isBanned: Boolean(ban),
      banReason: ban?.reason ?? "",
      supportMessageCount: support.messages.length,
      lastProgressSyncAt: vaultRec?.updatedAt ?? 0,
      lastStudyAt: Math.max(study.latestRecord?.updatedAtMs ?? 0, presence?.lastSeenAt ?? 0),
      lastSupportAt: support.thread?.updatedAt ?? 0,
    });
  });

  app.delete("/api/community-stories/:id", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const claimedAuthorId = String(req.header("x-author-id") || req.query.authorId || req.body?.authorId || "").trim();
    if (claimedAuthorId && claimedAuthorId !== caller.uid) {
      res.status(403).json({ error: "لا تملك صلاحية حذف قصة مستخدم آخر." });
      return;
    }
    const ownerKey = String(req.header("x-owner-key") || req.body?.ownerKey || "");
    const result = deleteServerCommunityStory({
      storyId: req.params.id,
      authorId: caller.uid,
      ownerKey,
      callerVerified: true,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  app.post("/api/community-stories/:id/like", async (req, res) => {
    const caller = await resolveVerifiedCaller(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const result = toggleServerCommunityStoryLike({
      storyId: req.params.id,
      viewerId: caller.uid,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ likesCount: result.likesCount, liked: result.liked });
  });

  app.post("/api/community-stories/translate-segment", aiLimiter, dailyTranslateQuota, async (req, res) => {
    try {
      const text = typeof req.body?.text === "string" ? req.body.text : "";
      const sourceLang = typeof req.body?.sourceLang === "string" ? req.body.sourceLang : "auto";
      const targetLang = typeof req.body?.targetLang === "string" ? req.body.targetLang : "ar";
      if (!text.trim()) {
        res.status(400).json({ error: "النص فارغ." });
        return;
      }
      const out = await translateSegmentQuick({ text, sourceLang, targetLang });
      res.json(out);
    } catch {
      res.status(502).json({ error: "تعذرت ترجمة الفقرة حالياً." });
    }
  });

  // ============================================================================
  // GAME-LIKE EVENTS, CUSTOM COMPANION COSMETICS & DEVELOPER AI IN-APP STUDIO
  // ============================================================================
  async function resolveAnyVerifiedLearnerUid(
    req: express.Request,
  ): Promise<{ ok: true; uid: string; email?: string } | { ok: false; status: number; error: string }> {
    const quickOrGoogle = await resolveVerifiedCaller(req);
    if (quickOrGoogle.ok) {
      return { ok: true, uid: quickOrGoogle.uid, email: quickOrGoogle.email };
    }
    const authHeader = req.header("authorization")?.trim() ?? "";
    if (authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice("Bearer ".length).trim();
      if (token && !token.startsWith("nf_q_")) {
        const fb = await verifyFirebaseIdToken(token);
        if (fb?.uid) {
          return { ok: true, uid: fb.uid, email: fb.email };
        }
      }
    }
    return { ok: false, status: quickOrGoogle.status, error: quickOrGoogle.error };
  }

  app.get("/api/cosmetics", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ items: listPublicCosmetics() });
  });

  app.get("/api/events", async (req, res) => {
    const caller = await resolveAnyVerifiedLearnerUid(req);
    const uid = caller.ok ? caller.uid : null;
    res.setHeader("Cache-Control", "no-store");
    res.json(listEventsForCaller(uid, false));
  });

  app.post("/api/events/:id/checkin", appCheckMiddleware, analyticsLimiter, async (req, res) => {
    const caller = await resolveAnyVerifiedLearnerUid(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const out = checkinEventForUser(String(req.params.id || ""), caller.uid);
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json({ ok: true, event: out.event, checkins: out.checkins });
  });

  app.post("/api/events/:id/claim", appCheckMiddleware, analyticsLimiter, async (req, res) => {
    const caller = await resolveAnyVerifiedLearnerUid(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }
    const metricValue = Math.max(0, Math.floor(Number(req.body?.metricValue ?? 0) || 0));
    const serverStreakDays = getUserServerStudyStreakDays(caller.uid);
    const out = claimEventRewardForUser(String(req.params.id || ""), caller.uid, metricValue, {
      serverStreakDays,
      clientIp: getClientIpAddress(req),
    });
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json({
      ok: true,
      event: out.event,
      reward: out.reward,
      ...(out.cosmeticItem ? { cosmeticItem: out.cosmeticItem } : {}),
    });
  });

  app.get("/api/admin/events", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية إدارة الفعاليات حصرية لمطوّر التطبيق فقط." });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json(listEventsForCaller(admin.uid, true));
  });

  app.post("/api/admin/events", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية إنشاء الفعاليات حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const out = createOrUpdateEventAdmin(body, admin.email);
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json({ ok: true, event: out.event });
  });

  app.patch("/api/admin/events/:id", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية تعديل الفعاليات حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const out = createOrUpdateEventAdmin(body, admin.email, String(req.params.id || ""));
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json({ ok: true, event: out.event });
  });

  app.delete("/api/admin/events/:id", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية حذف الفعاليات حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const deleted = deleteEventAdmin(String(req.params.id || ""));
    if (!deleted) {
      res.status(404).json({ error: "الفعالية غير موجودة." });
      return;
    }
    res.json({ ok: true });
  });

  app.post("/api/admin/cosmetics", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية إضافة عناصر نا وني حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    const createdBy = body.createdBy === "ai" ? "ai" : "developer";
    const out = saveCustomCosmeticAdmin(body, createdBy);
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json({ ok: true, item: out.item });
  });

  app.delete("/api/admin/cosmetics/:id", async (req, res) => {
    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    if (!admin) {
      res.status(403).json({ error: "صلاحية حذف العناصر حصرية لمطوّر التطبيق فقط." });
      return;
    }
    const deleted = deleteCustomCosmeticAdmin(String(req.params.id || ""));
    if (!deleted) {
      res.status(404).json({ error: "العنصر غير موجود." });
      return;
    }
    res.json({ ok: true });
  });

  // ============================================================================
  // COURSES ANTI-PIRACY: SHORT-LIVED SIGNED PLAYBACK TOKENS & DEVICE CAP
  // ============================================================================
  app.post("/api/courses/playback-token", coursePlaybackLimiter, async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const origin = req.header("origin");
    if (!isAllowedPlaybackRequestOrigin(origin, req.header("host"))) {
      recordSecurityEvent(
        {
          type: "CORS_ORIGIN_REJECTED",
          severity: "medium",
          ip: getClientIpAddress(req),
          path: req.path,
          detail: `playback-origin:${origin || "unknown"}`,
        },
        { throttleKey: `cpb-origin:${getClientIpAddress(req)}`, throttleMs: 10_000 },
      );
      res.status(403).json({
        code: "FORBIDDEN_ORIGIN",
        error: "لا يُسمح بطلب تشغيل الفيديو من هذا النطاق.",
      });
      return;
    }

    const caller = await resolveAnyVerifiedLearnerUid(req);
    if (!caller.ok) {
      res.status(caller.status).json({ error: caller.error });
      return;
    }

    const admin = await verifyDeveloperAdminRequest(req.header("authorization"));
    const sub = getServerSubscription(caller.uid);
    const hasActiveSubscription = isServerSubscriptionPro(sub);

    const body =
      req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
    // Strictly ignore any client-supplied fallbackUrl; sources must come from the server registry.
    const out = issueCoursePlaybackLease({
      uid: caller.uid,
      courseId: body.courseId,
      lessonId: body.lessonId,
      deviceId: body.deviceId,
      requestHost: req.header("host"),
      clientIp: getClientIpAddress(req),
      isAdmin: Boolean(admin),
      hasActiveSubscription,
    });
    if (!out.ok) {
      res.status(out.status).json({ code: out.code, error: out.error });
      return;
    }

    res.json({
      ok: true,
      playbackUrl: out.playbackUrl,
      token: out.token,
      expiresAtMs: out.expiresAtMs,
      ttlSec: out.ttlSec,
      deviceCount: out.deviceCount,
      maxDevices: out.maxDevices,
      sourceMode: out.sourceMode,
    });
  });

  app.get("/api/courses/playback-verify", coursePlaybackLimiter, (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const keyCheck = verifyPlaybackVerifyKey(req.header("x-playback-verify-key"));
    if (!keyCheck.ok) {
      recordSecurityEvent(
        {
          type: "COURSE_PLAYBACK_VERIFY_DENIED",
          severity: keyCheck.status === 403 ? "high" : "medium",
          ip: getClientIpAddress(req),
          path: req.path,
          detail: keyCheck.status === 503 ? "verify-secret-unset" : "invalid-verify-key",
        },
        { throttleKey: `cpb-verify:${getClientIpAddress(req)}`, throttleMs: 10_000 },
      );
      res.status(keyCheck.status).json({ ok: false, valid: false, error: keyCheck.error });
      return;
    }

    const token = String(req.header("x-playback-token") || req.query.token || "").trim();
    const lessonId =
      typeof req.query.lessonId === "string" && req.query.lessonId.trim()
        ? req.query.lessonId.trim()
        : undefined;
    const deviceId =
      typeof req.query.deviceId === "string" && req.query.deviceId.trim()
        ? req.query.deviceId.trim()
        : undefined;

    const verified = verifyCoursePlaybackToken(token, { lessonId, deviceId });
    if (!verified.ok) {
      res.status(403).json({ ok: false, valid: false, error: verified.error });
      return;
    }
    res.json({
      ok: true,
      valid: true,
      uid: verified.payload.uid,
      courseId: verified.payload.cid,
      lessonId: verified.payload.lid,
      expiresAtMs: verified.payload.exp,
    });
  });


  const httpServer = http.createServer(app);
  attachLiveCallWebSocket(httpServer);
  attachDuelGameWebSocket(httpServer, {
    rawWords,
    britishWordsCache,
    rawSentences,
    britishSentencesCache,
  });
  const isHmrDisabled =
    process.env.DISABLE_HMR === "true" || Boolean(process.env.CONTROL_PLANE_PORT);
  if (isProd || isHmrDisabled) {
    httpServer.on("upgrade", (req, socket) => {
      const pathname = (req.url || "").split("?")[0];
      if (pathname !== "/api/live-call" && pathname !== "/api/duel-ws") {
        socket.write("HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n");
        socket.destroy();
      }
    });
  }

  // Serve local Draco decoders from Three.js package so Draco-compressed .glb models load offline cleanly
  const DRACO_DIR = path.join(
    __dirname,
    "node_modules",
    "three",
    "examples",
    "jsm",
    "libs",
    "draco",
    "gltf",
  );
  if (fs.existsSync(DRACO_DIR)) {
    app.use(
      ["/draco", "/nearfa22/draco"],
      express.static(DRACO_DIR, { maxAge: "365d", immutable: true }),
    );
  }

  // Serve compressed 3D anatomical and specialty models transparently from data/models or public/models
  const MODELS_DATA_DIR = path.join(__dirname, "data", "models");
  const MODELS_PUBLIC_DIR = path.join(__dirname, "public", "models");
  app.get(["/models/:filename", "/nearfa22/models/:filename"], (req, res, next) => {
    const rawName = path.basename(req.params.filename || "");
    if (!rawName || !/^[a-z0-9._-]+$/i.test(rawName)) {
      next();
      return;
    }
    const candidates = [
      path.join(MODELS_DATA_DIR, `${rawName}.br`),
      path.join(MODELS_PUBLIC_DIR, `${rawName}.br`),
      path.join(MODELS_DATA_DIR, rawName),
      path.join(MODELS_PUBLIC_DIR, rawName),
    ];
    const found = candidates.find((p) => fs.existsSync(p));
    const ext = path.extname(rawName).toLowerCase();
    const contentType =
      ext === ".glb"
        ? "model/gltf-binary"
        : ext === ".md"
          ? "text/markdown; charset=utf-8"
          : "application/octet-stream";

    if (!found) {
      const packedBr = readPackedBuffer(path.join(MODELS_DATA_DIR, `${rawName}.br`));
      const packedRaw = packedBr === null ? readPackedBuffer(path.join(MODELS_DATA_DIR, rawName)) : null;
      if (packedBr === null && packedRaw === null) {
        next();
        return;
      }
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      res.setHeader("Vary", "Accept-Encoding");
      if (packedBr !== null) {
        const acceptEnc = String(req.headers["accept-encoding"] || "");
        if (/\bbr\b/i.test(acceptEnc)) {
          res.setHeader("Content-Encoding", "br");
          res.send(packedBr);
        } else {
          res.send(zlib.brotliDecompressSync(packedBr));
        }
        return;
      }
      res.send(packedRaw);
      return;
    }
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("Vary", "Accept-Encoding");
    if (found.endsWith(".br")) {
      const acceptEnc = String(req.headers["accept-encoding"] || "");
      const brBuf = fs.readFileSync(found);
      if (/\bbr\b/i.test(acceptEnc)) {
        res.setHeader("Content-Encoding", "br");
        res.send(brBuf);
      } else {
        res.send(zlib.brotliDecompressSync(brBuf));
      }
      return;
    }
    res.sendFile(found);
  });

  // Serve packed static assets cleanly from data/*.pack archives
  const MIME_BY_EXT: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".json": "application/json; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
  };
  const sendPackBuf = (
    req: express.Request,
    res: express.Response,
    buf: Buffer,
    contentType: string,
    isBrotli: boolean,
  ) => {
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=604800");
    res.setHeader("Vary", "Accept-Encoding");
    if (isBrotli) {
      const acceptEnc = String(req.headers["accept-encoding"] || "");
      if (/\bbr\b/i.test(acceptEnc)) {
        res.setHeader("Content-Encoding", "br");
        res.send(buf);
      } else {
        res.send(zlib.brotliDecompressSync(buf));
      }
      return;
    }
    res.send(buf);
  };

  const stripBasePrefix = (p: string): string =>
    p.replace(/^\/nearfa22(?=\/)/i, "").replace(/^\/+/, "");

  app.get(["/images/*", "/nearfa22/images/*"], (req, res, next) => {
    const rel = stripBasePrefix(req.path);
    if (!rel || rel.includes("..")) return next();
    const buf = readFromNamedPack("public-images.pack", rel);
    if (!buf) return next();
    const ext = path.extname(rel).toLowerCase();
    sendPackBuf(req, res, buf, MIME_BY_EXT[ext] ?? "application/octet-stream", false);
  });

  app.get(["/assets/*", "/nearfa22/assets/*"], (req, res, next) => {
    const rel = stripBasePrefix(req.path);
    if (!rel || rel.includes("..")) return next();
    const buf = readFromNamedPack("public-assets.pack", rel);
    if (!buf) return next();
    const ext = path.extname(rel).toLowerCase();
    sendPackBuf(req, res, buf, MIME_BY_EXT[ext] ?? "application/octet-stream", false);
  });

  app.get(["/ui-i18n/:filename", "/nearfa22/ui-i18n/:filename"], (req, res, next) => {
    const rawName = path.basename(req.params.filename || "");
    if (!rawName || !/^[a-z0-9._-]+\.json$/i.test(rawName)) return next();
    const staticBr = readFromNamedPack("public-static.pack", `ui-i18n/${rawName}.br`);
    if (staticBr) {
      sendPackBuf(req, res, staticBr, MIME_BY_EXT[".json"], true);
      return;
    }
    const uiBr = readFromNamedPack("ui-i18n.pack", `ui-i18n/${rawName}.br`);
    if (uiBr) {
      sendPackBuf(req, res, uiBr, MIME_BY_EXT[".json"], true);
      return;
    }
    next();
  });

  app.get(["/sentence-attributions.txt", "/nearfa22/sentence-attributions.txt"], (req, res, next) => {
    const br = readFromNamedPack("public-static.pack", "sentence-attributions.txt.br");
    if (!br) return next();
    sendPackBuf(req, res, br, MIME_BY_EXT[".txt"], true);
  });

  const tryServeDiskCurriculumJson = (res: express.Response, kind: "grammar" | "pronunciation", rawName: string): boolean => {
    const candidates = [
      path.join(distDir, kind, rawName),
      path.join(__dirname, "public", kind, rawName),
    ];
    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "public, max-age=3600");
        res.sendFile(filePath);
        return true;
      }
    }
    return false;
  };

  app.get(["/grammar/:filename", "/nearfa22/grammar/:filename"], (req, res, next) => {
    const rawName = path.basename(req.params.filename || "");
    if (!rawName || !/^[a-z0-9-]+\.json$/i.test(rawName)) return next();
    const br = readFromNamedPack("curriculum-packs.pack", `grammar/${rawName}.br`);
    if (br) {
      sendPackBuf(req, res, br, MIME_BY_EXT[".json"], true);
      return;
    }
    if (tryServeDiskCurriculumJson(res, "grammar", rawName)) return;
    return next();
  });

  app.get(["/pronunciation/:filename", "/nearfa22/pronunciation/:filename"], (req, res, next) => {
    const rawName = path.basename(req.params.filename || "");
    if (!rawName || !/^[a-z0-9-]+\.json$/i.test(rawName)) return next();
    const br = readFromNamedPack("curriculum-packs.pack", `pronunciation/${rawName}.br`);
    if (br) {
      sendPackBuf(req, res, br, MIME_BY_EXT[".json"], true);
      return;
    }
    if (tryServeDiskCurriculumJson(res, "pronunciation", rawName)) return;
    return next();
  });

  let cachedAnimIndexPath = "";
  let cachedAnimIndexMtime = 0;
  let cachedAnimIndexRaw: Buffer | null = null;
  let cachedAnimIndexGz: Buffer | null = null;

  app.get(
    /^\/(?:[^/]+\/)*static-api\/animation-index\.json$/i,
    (req, res, next) => {
      const candidates = [
        path.join(__dirname, "public", "static-api", "animation-index.json"),
        path.join(distDir, "static-api", "animation-index.json"),
      ];
      for (const filePath of candidates) {
        if (fs.existsSync(filePath)) {
          try {
            const stat = fs.statSync(filePath);
            if (
              !cachedAnimIndexRaw ||
              !cachedAnimIndexGz ||
              cachedAnimIndexPath !== filePath ||
              cachedAnimIndexMtime !== stat.mtimeMs
            ) {
              const raw = fs.readFileSync(filePath);
              cachedAnimIndexRaw = raw;
              cachedAnimIndexGz = zlib.gzipSync(raw, { level: 6 });
              cachedAnimIndexPath = filePath;
              cachedAnimIndexMtime = stat.mtimeMs;
            }
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Cache-Control", "public, max-age=300");
            res.setHeader("Vary", "Accept-Encoding");
            const acceptEnc = String(req.headers["accept-encoding"] || "");
            if (/\bgzip\b/i.test(acceptEnc)) {
              res.setHeader("Content-Encoding", "gzip");
              res.send(cachedAnimIndexGz);
            } else {
              res.send(cachedAnimIndexRaw);
            }
            return;
          } catch {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Cache-Control", "public, max-age=300");
            res.sendFile(filePath);
            return;
          }
        }
      }
      next();
    },
  );

  app.get(
    /^\/(?:[^/]+\/)*static-api\/animation-clips\.gzbin$/i,
    (_req, res, next) => {
      const candidates = [
        path.join(__dirname, "public", "static-api", "animation-clips.gzbin"),
        path.join(distDir, "static-api", "animation-clips.gzbin"),
      ];
      for (const filePath of candidates) {
        if (fs.existsSync(filePath)) {
          res.setHeader("Content-Type", "application/octet-stream");
          res.setHeader("Cache-Control", "public, max-age=300");
          res.sendFile(filePath);
          return;
        }
      }
      next();
    },
  );

  if (!isProd) {
    app.use("/api", (_req, res) => {
      res.status(404).json({ error: "API route not found" });
    });
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: isHmrDisabled ? false : undefined,
        hmr: isHmrDisabled ? false : { server: httpServer },
        watch: isHmrDisabled ? null : undefined,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const indexHtmlPath = fs.existsSync(path.join(distDir, "index.html"))
      ? path.join(distDir, "index.html")
      : path.join(__dirname, "index.html");

    const staticOpts: Parameters<typeof express.static>[1] = {
      index: "index.html",
      setHeaders(res, filePath) {
        if (filePath.endsWith(`${path.sep}index.html`) || path.basename(filePath) === "index.html") {
          res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
        } else if (
          filePath.includes(`${path.sep}assets${path.sep}`) ||
          filePath.includes(`${path.sep}images${path.sep}`) ||
          /\.(?:webp|png|jpe?g|svg|ico)$/i.test(filePath)
        ) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      },
    };
    app.use("/nearfa22", express.static(distDir, staticOpts));
    app.use(express.static(distDir, staticOpts));

    app.get("/", (_req, res) => {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      res.sendFile(indexHtmlPath);
    });

    app.use("/api", (_req, res) => {
      res.status(404).json({ error: "API route not found" });
    });

    app.get("*", (_req, res) => {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      res.sendFile(indexHtmlPath);
    });
  }

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (res.headersSent) return;
    const statusCandidate =
      typeof err === "object" && err !== null && "status" in err
        ? Number((err as { status?: unknown }).status)
        : 500;
    const status = Number.isInteger(statusCandidate) && statusCandidate >= 400 && statusCandidate < 600
      ? statusCandidate
      : 500;
    res.status(status).json({
      error: status === 400 || status === 413
        ? "صيغة الطلب أو حجمه غير مقبول."
        : "حدث خطأ غير متوقع في الخادم.",
    });
  });

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Lugha server listening on http://0.0.0.0:${PORT}`);
    if (isProd) {
      runStartupSecurityCheck();
    }
    startScheduledDataBackups();
  });
}

startServer();
