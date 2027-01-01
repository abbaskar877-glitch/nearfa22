import { type ComponentType } from "react";
import { lazyWithRetry, retryDynamicImport } from "./lazyRetry";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = ComponentType<any>;
type PageLoader<T extends AnyComponent = AnyComponent> = () => Promise<{
  default: T;
}>;

const loadedSet = new Set<string>();

function makeNamedLoader<K extends string, M extends Record<K, AnyComponent>>(
  importer: () => Promise<M>,
  exportName: K,
): PageLoader<M[K]> {
  return () => retryDynamicImport(importer, { autoReload: false }).then((m) => ({ default: m[exportName] }));
}

export const ROUTE_LOADERS = {
  "/paths": makeNamedLoader(() => import("../pages/PathsHubPage"), "PathsHubPage"),
  "/vocab-sentences": makeNamedLoader(
    () => import("../pages/VocabSentencesHubPage"),
    "VocabSentencesHubPage",
  ),
  "/reading-listening": makeNamedLoader(
    () => import("../pages/ReadingListeningPage"),
    "ReadingListeningPage",
  ),
  "/learn": makeNamedLoader(() => import("../pages/LearnPage"), "LearnPage"),
  "/learn/vocab": makeNamedLoader(() => import("../pages/LearnVocabPage"), "LearnVocabPage"),
  "/level-zero": makeNamedLoader(() => import("../pages/LevelZeroPage"), "LevelZeroPage"),
  "/level-zero/lesson": makeNamedLoader(
    () => import("../pages/LevelZeroLessonPage"),
    "LevelZeroLessonPage",
  ),
  "/lesson": makeNamedLoader(() => import("../pages/LessonPage"), "LessonPage"),
  "/words": makeNamedLoader(() => import("../pages/WordsPage"), "WordsPage"),
  "/sentences": makeNamedLoader(() => import("../pages/SentencesPage"), "SentencesPage"),
  "/specialties": makeNamedLoader(() => import("../pages/MedicalHubPage"), "MedicalHubPage"),
  "/specialties/detail": makeNamedLoader(
    () => import("../pages/MedicalSpecialtyPage"),
    "MedicalSpecialtyPage",
  ),
  "/specialties/lesson": makeNamedLoader(
    () => import("../pages/MedicalLessonPage"),
    "MedicalLessonPage",
  ),
  "/stories": makeNamedLoader(() => import("../pages/StoriesPage"), "StoriesPage"),
  "/stories-path": makeNamedLoader(() => import("../pages/StoryPathPage"), "StoryPathPage"),
  "/stories-path/quiz": makeNamedLoader(() => import("../pages/StoryQuizPage"), "StoryQuizPage"),
  "/stories/write": makeNamedLoader(
    () => import("../pages/UserStoryComposerPage"),
    "UserStoryComposerPage",
  ),
  "/stories/community": makeNamedLoader(
    () => import("../pages/CommunityStoryReaderPage"),
    "CommunityStoryReaderPage",
  ),
  "/illustrated-stories/detail": makeNamedLoader(
    () => import("../pages/IllustratedStoryReaderPage"),
    "IllustratedStoryReaderPage",
  ),
  "/story": makeNamedLoader(() => import("../pages/StoryReaderPage"), "StoryReaderPage"),
  "/path-story": makeNamedLoader(() => import("../pages/PathStoryReaderPage"), "PathStoryReaderPage"),
  "/listening": makeNamedLoader(() => import("../pages/ListeningPage"), "ListeningPage"),
  "/listening/detail": makeNamedLoader(
    () => import("../pages/ListeningPlayerPage"),
    "ListeningPlayerPage",
  ),
  "/podcasts": makeNamedLoader(() => import("../pages/PodcastsPage"), "PodcastsPage"),
  "/podcasts/detail": makeNamedLoader(
    () => import("../pages/PodcastPlayerPage"),
    "PodcastPlayerPage",
  ),
  "/cartoons": makeNamedLoader(() => import("../pages/CartoonsPage"), "CartoonsPage"),
  "/real-cartoon": makeNamedLoader(
    () => import("../pages/RealCartoonPlayerPage"),
    "RealCartoonPlayerPage",
  ),
  "/animation": makeNamedLoader(() => import("../pages/AnimationPage"), "AnimationPage"),
  "/animation/detail": makeNamedLoader(
    () => import("../pages/AnimationPlayerPage"),
    "AnimationPlayerPage",
  ),
  "/school": makeNamedLoader(() => import("../pages/SchoolHubPage"), "SchoolHubPage"),
  "/school/grade": makeNamedLoader(() => import("../pages/SchoolGradePage"), "SchoolGradePage"),
  "/school/lesson": makeNamedLoader(() => import("../pages/SchoolLessonPage"), "SchoolLessonPage"),
  "/review": makeNamedLoader(() => import("../pages/ReviewPage"), "ReviewPage"),
  "/ai-coach": makeNamedLoader(() => import("../pages/AiStoryCoachPage"), "AiStoryCoachPage"),
  "/ni-na-call": makeNamedLoader(() => import("../pages/NiNaDialoguePage"), "NiNaDialoguePage"),
  "/duel": makeNamedLoader(() => import("../pages/DuelArenaPage"), "DuelArenaPage"),
  "/top-300": makeNamedLoader(() => import("../pages/Top300Page"), "Top300Page"),
  "/placement": makeNamedLoader(() => import("../pages/PlacementTestPage"), "PlacementTestPage"),
  "/oxford-path": makeNamedLoader(() => import("../pages/OxfordPathPage"), "OxfordPathPage"),
  "/oxford/lesson": makeNamedLoader(() => import("../pages/OxfordLessonPage"), "OxfordLessonPage"),
  "/oxford/story": makeNamedLoader(
    () => import("../pages/OxfordStoryReaderPage"),
    "OxfordStoryReaderPage",
  ),
  "/sign-language": makeNamedLoader(() => import("../pages/SignLanguagePage"), "SignLanguagePage"),
  "/sign-language/lesson": makeNamedLoader(
    () => import("../pages/SignLessonPage"),
    "SignLessonPage",
  ),
  "/tracing": makeNamedLoader(() => import("../pages/TracingPracticePage"), "TracingPracticePage"),
  "/spelling": makeNamedLoader(() => import("../pages/SpellingPracticePage"), "SpellingPracticePage"),
  "/translate": makeNamedLoader(() => import("../pages/TranslatePage"), "TranslatePage"),
  "/vision-vocab": makeNamedLoader(() => import("../pages/VisionVocabPage"), "VisionVocabPage"),
  "/anatomy": makeNamedLoader(() => import("../pages/Anatomy3DPage"), "Anatomy3DPage"),
  "/grammar": makeNamedLoader(() => import("../pages/GrammarPage"), "GrammarPage"),
  "/kids": makeNamedLoader(() => import("../pages/KidsLearningPage"), "KidsLearningPage"),
  "/kids-path": makeNamedLoader(() => import("../pages/KidsPathPage"), "KidsPathPage"),
  "/kids-path/stage": makeNamedLoader(() => import("../pages/KidsPathStagePage"), "KidsPathStagePage"),
  "/notebook": makeNamedLoader(() => import("../pages/NotebookPage"), "NotebookPage"),
  "/survival": makeNamedLoader(
    () => import("../pages/SurvivalPhrasebookPage"),
    "SurvivalPhrasebookPage",
  ),
  "/verbs-lab": makeNamedLoader(() => import("../pages/VerbsMasterLabPage"), "VerbsMasterLabPage"),
  "/confusables": makeNamedLoader(() => import("../pages/ConfusablesPage"), "ConfusablesPage"),
  "/dictation": makeNamedLoader(() => import("../pages/QuickDictationPage"), "QuickDictationPage"),
  "/places": makeNamedLoader(() => import("../pages/PlacesHubPage"), "PlacesHubPage"),
  "/places/detail": makeNamedLoader(() => import("../pages/PlaceDetailPage"), "PlaceDetailPage"),
  "/roleplay": makeNamedLoader(() => import("../pages/RoleplayPage"), "RoleplayPage"),
  "/idioms": makeNamedLoader(() => import("../pages/IdiomsPage"), "IdiomsPage"),
  "/sentence-builder": makeNamedLoader(
    () => import("../pages/SentenceBuilderPage"),
    "SentenceBuilderPage",
  ),
  "/profile": makeNamedLoader(() => import("../pages/ProfilePage"), "ProfilePage"),
  "/settings": makeNamedLoader(() => import("../pages/SettingsPage"), "SettingsPage"),
  "/guide": makeNamedLoader(() => import("../pages/DaliniGuidePage"), "DaliniGuidePage"),
  "/nir-pass": makeNamedLoader(() => import("../pages/NirPassPage"), "NirPassPage"),
  "/events": makeNamedLoader(() => import("../pages/EventsPage"), "EventsPage"),
  "/dev/events": makeNamedLoader(() => import("../pages/DevEventsPage"), "DevEventsPage"),
  "/dev/nir-pass": makeNamedLoader(() => import("../pages/DevNirPassPage"), "DevNirPassPage"),
  "/courses": makeNamedLoader(() => import("../pages/CoursesPage"), "CoursesPage"),
  "/courses/detail": makeNamedLoader(() => import("../pages/CourseDetailPage"), "CourseDetailPage"),
  "/youtube-videos": makeNamedLoader(() => import("../pages/YoutubeVideosPage"), "YoutubeVideosPage"),
  "/youtube-videos/detail": makeNamedLoader(
    () => import("../pages/YoutubeVideoPlayerPage"),
    "YoutubeVideoPlayerPage",
  ),
  "/store": makeNamedLoader(() => import("../pages/DevStorePage"), "DevStorePage"),
  "/goals": makeNamedLoader(() => import("../pages/GoalsPage"), "GoalsPage"),
  "/movies": makeNamedLoader(() => import("../pages/MoviesPage"), "MoviesPage"),
  "/movies/detail": makeNamedLoader(() => import("../pages/MoviePlayerPage"), "MoviePlayerPage"),
  "/speaking-videos": makeNamedLoader(
    () => import("../pages/SpeakingVideosPage"),
    "SpeakingVideosPage",
  ),
  "/speaking-videos/detail": makeNamedLoader(
    () => import("../pages/SpeakingVideoPlayerPage"),
    "SpeakingVideoPlayerPage",
  ),
  "/ielts-mastery": makeNamedLoader(() => import("../pages/IeltsMasteryPage"), "IeltsMasteryPage"),
  "/ielts-mastery/stage": makeNamedLoader(() => import("../pages/IeltsStagePage"), "IeltsStagePage"),
  "/exams": makeNamedLoader(() => import("../pages/ExamsHubPage"), "ExamsHubPage"),
  "/exam-mastery": makeNamedLoader(() => import("../pages/ExamMasteryPage"), "ExamMasteryPage"),
  "/exam-mastery/stage": makeNamedLoader(() => import("../pages/ExamStagePage"), "ExamStagePage"),
  "/listen-analyze": makeNamedLoader(() => import("../pages/ListenAnalyzePage"), "ListenAnalyzePage"),
  "/listen-analyze/session": makeNamedLoader(
    () => import("../pages/ListenAnalyzeSessionPage"),
    "ListenAnalyzeSessionPage",
  ),
  "/room-builder": makeNamedLoader(() => import("../pages/RoomBuilderPage"), "RoomBuilderPage"),
  "/channels/detail": makeNamedLoader(() => import("../pages/ChannelDetailPage"), "ChannelDetailPage"),
} as const;

export type PrefetchRouteKey = keyof typeof ROUTE_LOADERS;

export const LazyPages = {
  PathsHubPage: lazyWithRetry(ROUTE_LOADERS["/paths"]),
  VocabSentencesHubPage: lazyWithRetry(ROUTE_LOADERS["/vocab-sentences"]),
  ReadingListeningPage: lazyWithRetry(ROUTE_LOADERS["/reading-listening"]),
  LearnPage: lazyWithRetry(ROUTE_LOADERS["/learn"]),
  LearnVocabPage: lazyWithRetry(ROUTE_LOADERS["/learn/vocab"]),
  LevelZeroPage: lazyWithRetry(ROUTE_LOADERS["/level-zero"]),
  LevelZeroLessonPage: lazyWithRetry(ROUTE_LOADERS["/level-zero/lesson"]),
  LessonPage: lazyWithRetry(ROUTE_LOADERS["/lesson"]),
  WordsPage: lazyWithRetry(ROUTE_LOADERS["/words"]),
  SentencesPage: lazyWithRetry(ROUTE_LOADERS["/sentences"]),
  MedicalHubPage: lazyWithRetry(ROUTE_LOADERS["/specialties"]),
  MedicalSpecialtyPage: lazyWithRetry(ROUTE_LOADERS["/specialties/detail"]),
  MedicalLessonPage: lazyWithRetry(ROUTE_LOADERS["/specialties/lesson"]),
  StoriesPage: lazyWithRetry(ROUTE_LOADERS["/stories"]),
  StoryPathPage: lazyWithRetry(ROUTE_LOADERS["/stories-path"]),
  StoryQuizPage: lazyWithRetry(ROUTE_LOADERS["/stories-path/quiz"]),
  UserStoryComposerPage: lazyWithRetry(ROUTE_LOADERS["/stories/write"]),
  CommunityStoryReaderPage: lazyWithRetry(ROUTE_LOADERS["/stories/community"]),
  IllustratedStoryReaderPage: lazyWithRetry(ROUTE_LOADERS["/illustrated-stories/detail"]),
  StoryReaderPage: lazyWithRetry(ROUTE_LOADERS["/story"]),
  PathStoryReaderPage: lazyWithRetry(ROUTE_LOADERS["/path-story"]),
  ListeningPage: lazyWithRetry(ROUTE_LOADERS["/listening"]),
  ListeningPlayerPage: lazyWithRetry(ROUTE_LOADERS["/listening/detail"]),
  PodcastsPage: lazyWithRetry(ROUTE_LOADERS["/podcasts"]),
  PodcastPlayerPage: lazyWithRetry(ROUTE_LOADERS["/podcasts/detail"]),
  CartoonsPage: lazyWithRetry(ROUTE_LOADERS["/cartoons"]),
  RealCartoonPlayerPage: lazyWithRetry(ROUTE_LOADERS["/real-cartoon"]),
  AnimationPage: lazyWithRetry(ROUTE_LOADERS["/animation"]),
  AnimationPlayerPage: lazyWithRetry(ROUTE_LOADERS["/animation/detail"]),
  SchoolHubPage: lazyWithRetry(ROUTE_LOADERS["/school"]),
  SchoolGradePage: lazyWithRetry(ROUTE_LOADERS["/school/grade"]),
  SchoolLessonPage: lazyWithRetry(ROUTE_LOADERS["/school/lesson"]),
  ReviewPage: lazyWithRetry(ROUTE_LOADERS["/review"]),
  AiStoryCoachPage: lazyWithRetry(ROUTE_LOADERS["/ai-coach"]),
  NiNaDialoguePage: lazyWithRetry(ROUTE_LOADERS["/ni-na-call"]),
  DuelArenaPage: lazyWithRetry(ROUTE_LOADERS["/duel"]),
  Top300Page: lazyWithRetry(ROUTE_LOADERS["/top-300"]),
  PlacementTestPage: lazyWithRetry(ROUTE_LOADERS["/placement"]),
  OxfordPathPage: lazyWithRetry(ROUTE_LOADERS["/oxford-path"]),
  OxfordLessonPage: lazyWithRetry(ROUTE_LOADERS["/oxford/lesson"]),
  OxfordStoryReaderPage: lazyWithRetry(ROUTE_LOADERS["/oxford/story"]),
  SignLanguagePage: lazyWithRetry(ROUTE_LOADERS["/sign-language"]),
  SignLessonPage: lazyWithRetry(ROUTE_LOADERS["/sign-language/lesson"]),
  TracingPracticePage: lazyWithRetry(ROUTE_LOADERS["/tracing"]),
  SpellingPracticePage: lazyWithRetry(ROUTE_LOADERS["/spelling"]),
  TranslatePage: lazyWithRetry(ROUTE_LOADERS["/translate"]),
  VisionVocabPage: lazyWithRetry(ROUTE_LOADERS["/vision-vocab"]),
  Anatomy3DPage: lazyWithRetry(ROUTE_LOADERS["/anatomy"]),
  GrammarPage: lazyWithRetry(ROUTE_LOADERS["/grammar"]),
  KidsLearningPage: lazyWithRetry(ROUTE_LOADERS["/kids"]),
  KidsPathPage: lazyWithRetry(ROUTE_LOADERS["/kids-path"]),
  KidsPathStagePage: lazyWithRetry(ROUTE_LOADERS["/kids-path/stage"]),
  NotebookPage: lazyWithRetry(ROUTE_LOADERS["/notebook"]),
  SurvivalPhrasebookPage: lazyWithRetry(ROUTE_LOADERS["/survival"]),
  VerbsMasterLabPage: lazyWithRetry(ROUTE_LOADERS["/verbs-lab"]),
  ConfusablesPage: lazyWithRetry(ROUTE_LOADERS["/confusables"]),
  QuickDictationPage: lazyWithRetry(ROUTE_LOADERS["/dictation"]),
  PlacesHubPage: lazyWithRetry(ROUTE_LOADERS["/places"]),
  PlaceDetailPage: lazyWithRetry(ROUTE_LOADERS["/places/detail"]),
  RoleplayPage: lazyWithRetry(ROUTE_LOADERS["/roleplay"]),
  IdiomsPage: lazyWithRetry(ROUTE_LOADERS["/idioms"]),
  SentenceBuilderPage: lazyWithRetry(ROUTE_LOADERS["/sentence-builder"]),
  ProfilePage: lazyWithRetry(ROUTE_LOADERS["/profile"]),
  SettingsPage: lazyWithRetry(ROUTE_LOADERS["/settings"]),
  DaliniGuidePage: lazyWithRetry(ROUTE_LOADERS["/guide"]),
  NirPassPage: lazyWithRetry(ROUTE_LOADERS["/nir-pass"]),
  EventsPage: lazyWithRetry(ROUTE_LOADERS["/events"]),
  DevEventsPage: lazyWithRetry(ROUTE_LOADERS["/dev/events"]),
  DevNirPassPage: lazyWithRetry(ROUTE_LOADERS["/dev/nir-pass"]),
  CoursesPage: lazyWithRetry(ROUTE_LOADERS["/courses"]),
  CourseDetailPage: lazyWithRetry(ROUTE_LOADERS["/courses/detail"]),
  YoutubeVideosPage: lazyWithRetry(ROUTE_LOADERS["/youtube-videos"]),
  YoutubeVideoPlayerPage: lazyWithRetry(ROUTE_LOADERS["/youtube-videos/detail"]),
  DevStorePage: lazyWithRetry(ROUTE_LOADERS["/store"]),
  GoalsPage: lazyWithRetry(ROUTE_LOADERS["/goals"]),
  MoviesPage: lazyWithRetry(ROUTE_LOADERS["/movies"]),
  MoviePlayerPage: lazyWithRetry(ROUTE_LOADERS["/movies/detail"]),
  SpeakingVideosPage: lazyWithRetry(ROUTE_LOADERS["/speaking-videos"]),
  SpeakingVideoPlayerPage: lazyWithRetry(ROUTE_LOADERS["/speaking-videos/detail"]),
  IeltsMasteryPage: lazyWithRetry(ROUTE_LOADERS["/ielts-mastery"]),
  IeltsStagePage: lazyWithRetry(ROUTE_LOADERS["/ielts-mastery/stage"]),
  ExamsHubPage: lazyWithRetry(ROUTE_LOADERS["/exams"]),
  ExamMasteryPage: lazyWithRetry(ROUTE_LOADERS["/exam-mastery"]),
  ExamStagePage: lazyWithRetry(ROUTE_LOADERS["/exam-mastery/stage"]),
  ListenAnalyzePage: lazyWithRetry(ROUTE_LOADERS["/listen-analyze"]),
  ListenAnalyzeSessionPage: lazyWithRetry(ROUTE_LOADERS["/listen-analyze/session"]),
  RoomBuilderPage: lazyWithRetry(ROUTE_LOADERS["/room-builder"]),
  ChannelDetailPage: lazyWithRetry(ROUTE_LOADERS["/channels/detail"]),
};

function resolveLoaderKey(path: string): PrefetchRouteKey | null {
  const clean = path.split("?")[0].split("#")[0];
  if (clean in ROUTE_LOADERS) return clean as PrefetchRouteKey;
  if (clean.startsWith("/lesson/")) return "/lesson";
  if (clean.startsWith("/specialties/") || clean.startsWith("/medical/")) {
    return clean.includes("/lesson/") ? "/specialties/lesson" : "/specialties/detail";
  }
  if (clean.startsWith("/story/")) return "/story";
  if (clean.startsWith("/oxford/lesson/")) return "/oxford/lesson";
  if (clean.startsWith("/school/grade/")) return "/school/grade";
  if (clean.startsWith("/school/lesson/")) return "/school/lesson";
  if (clean.startsWith("/places/")) return "/places/detail";
  if (clean.startsWith("/movies/")) return "/movies/detail";
  if (clean.startsWith("/events/")) return "/events";
  if (clean.startsWith("/courses/")) return "/courses/detail";
  if (clean.startsWith("/youtube-videos/")) return "/youtube-videos/detail";
  if (clean.startsWith("/speaking-videos/")) return "/speaking-videos/detail";
  if (clean.startsWith("/ielts-mastery/")) return "/ielts-mastery/stage";
  if (clean.startsWith("/exam-mastery/")) {
    const parts = clean.split("/").filter(Boolean);
    return parts.length >= 3 ? "/exam-mastery/stage" : "/exam-mastery";
  }
  if (clean.startsWith("/listen-analyze/")) {
    const parts = clean.split("/").filter(Boolean);
    return parts.length >= 3 ? "/listen-analyze/session" : "/listen-analyze";
  }
  if (clean.startsWith("/kids-path/")) return "/kids-path/stage";
  if (clean.startsWith("/channels/")) return "/channels/detail";
  return null;
}

export function prefetchRoute(path: string): void {
  const key = resolveLoaderKey(path);
  if (!key || loadedSet.has(key)) return;
  loadedSet.add(key);
  void ROUTE_LOADERS[key]().catch(() => {
    loadedSet.delete(key);
  });
}

let prewarmed = false;

export function prewarmCoreRoutes(): void {
  if (prewarmed || typeof window === "undefined") return;
  prewarmed = true;

  // Skip aggressive background prewarming on data-saver or slow mobile networks
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (nav.connection?.saveData || /2g/.test(nav.connection?.effectiveType || "")) {
    return;
  }

  // Gently prewarm only primary tabs well after initial render so mobile boot stays snappy
  const targets: PrefetchRouteKey[] = [
    "/paths",
    "/reading-listening",
    "/vocab-sentences",
    "/settings",
  ];

  const run = () => {
    targets.forEach((key, idx) => {
      window.setTimeout(() => prefetchRoute(key), idx * 900);
    });
  };

  const ric = (
    window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void;
    }
  ).requestIdleCallback;

  if (typeof ric === "function") {
    window.setTimeout(() => ric(run, { timeout: 2500 }), 2800);
  } else {
    globalThis.setTimeout(run, 3500);
  }
}
