import { useEffect, useState } from "react";
import { computeCourseStats, getCourseProgress, type Course } from "./coursesStore";
import {
  COURSE_TEXT_LIMITS,
  assertCoursesAdminAccess,
  assertCoursesLearnerAccess,
  isPlainObject,
  sanitizeCourseLessonKey,
  sanitizeFiniteNumber,
  sanitizeHexColor,
  sanitizeId,
  sanitizeInt,
  sanitizeSafeMediaUrl,
  sanitizeText,
} from "./coursesSecurity";

// ============================================================
// Types
// ============================================================

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: "easy" | "medium" | "hard";
}

export interface QuizAttempt {
  id: string;
  courseId: string;
  score: number;
  total: number;
  percent: number;
  answers: number[];
  createdAtMs: number;
}

export interface CourseFlashcard {
  id: string;
  courseId: string;
  front: string;
  back: string;
  phonetic?: string;
  example?: string;
  box: 0 | 1 | 2 | 3; // 0: new, 1: learning, 2: review, 3: mastered
  updatedAtMs: number;
}

export interface CourseAssignment {
  id: string;
  courseId: string;
  title: string;
  instructions: string;
  dueLabel: string;
  rubric: string[];
  status: "pending" | "submitted" | "graded";
  submissionText?: string;
  submissionLink?: string;
  submittedAtMs?: number;
  grade?: number;
  instructorFeedback?: string;
}

export interface CourseQaReply {
  id: string;
  author: string;
  isInstructor: boolean;
  text: string;
  likes?: number;
  likedByMe?: boolean;
  createdAtMs: number;
}

export interface CourseQaPost {
  id: string;
  courseId: string;
  lessonId?: string;
  lessonTitle?: string;
  timestampSec?: number;
  category?: "question" | "tip" | "discussion";
  author: string;
  question: string;
  upvotes: number;
  upvotedByMe?: boolean;
  pinned?: boolean;
  resolved?: boolean;
  answeredByInstructor: boolean;
  replies: CourseQaReply[];
  createdAtMs: number;
}

export interface CourseResourceItem {
  id: string;
  courseId: string;
  title: string;
  kind: "summary" | "cheatsheet" | "vocab" | "template";
  sizeLabel: string;
  content: string;
}

export interface CourseReview {
  id: string;
  courseId: string;
  author: string;
  rating: number;
  comment: string;
  helpfulCount: number;
  helpfulByMe?: boolean;
  createdAtMs: number;
}

export interface LearningTrack {
  id: string;
  title: string;
  subtitle: string;
  level: string;
  weeksLabel: string;
  enrolledCount: number;
  courseIds: string[];
  badgeTitle: string;
  accentFrom: string;
  accentTo: string;
  enrolled?: boolean;
}

export interface LiveSessionItem {
  id: string;
  title: string;
  instructor: string;
  courseTitle: string;
  dateLabel: string;
  timeLabel: string;
  durationMin: number;
  seatsTaken: number;
  seatsTotal: number;
  topic: string;
  booked?: boolean;
  reminderOn?: boolean;
}

export interface StudyPlaylist {
  id: string;
  name: string;
  lessonKeys: string[]; // "courseId::lessonId"
  createdAtMs: number;
}

export interface CourseCoupon {
  id: string;
  code: string;
  discountPercent: number;
  usedCount: number;
  maxUses: number;
  active: boolean;
  expiresLabel: string;
}

export interface WeeklyPlanTask {
  id: string;
  dayIndex: number; // 0 = السبت .. 6 = الجمعة
  title: string;
  minutes: number;
  done: boolean;
}

export interface StudyGoalState {
  dailyMinutesTarget: number;
  minutesToday: number;
  streakDays: number;
  weeklyMinutes: number[]; // 7 days (السبت .. الجمعة)
  pomodoroSessionsCompleted: number;
}

export interface IssuedCertificate {
  id: string;
  serial: string;
  courseId: string;
  courseTitle: string;
  instructor: string;
  studentName: string;
  issuedAtMs: number;
  quizPercent?: number;
}

export interface CoursesSuperState {
  quizzes: Record<string, QuizQuestion[]>;
  quizAttempts: QuizAttempt[];
  flashcards: CourseFlashcard[];
  assignments: CourseAssignment[];
  qaPosts: CourseQaPost[];
  resources: CourseResourceItem[];
  reviews: CourseReview[];
  tracks: LearningTrack[];
  liveSessions: LiveSessionItem[];
  playlists: StudyPlaylist[];
  coupons: CourseCoupon[];
  weeklyTasks: WeeklyPlanTask[];
  studyGoal: StudyGoalState;
  certificates: IssuedCertificate[];
}

// ============================================================
// Storage & Events
// ============================================================

const SUPER_STORAGE_KEY = "nearfa-courses-super-v1";
const SUPER_UPDATED_EVENT = "nearfa-courses-super-updated-v1";

function createUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function buildSeedState(courses: Course[]): CoursesSuperState {
  const now = Date.now();
  const c0 = courses[0]?.id ?? "course-demo-speaking-mastery";
  const c1 = courses[1]?.id ?? "course-demo-grammar-architecture";
  const c2 = courses[2]?.id ?? "course-demo-listening-lab";
  const c3 = courses[3]?.id ?? c0;

  const quizzes: Record<string, QuizQuestion[]> = {
    [c0]: [
      {
        id: "q-s1",
        question: "ما الخطوة الأولى لتجاوز الترجمة الذهنية أثناء المحادثة؟",
        options: [
          "ربط الكلمات بصور ومواقف مباشرة داخل الذهن",
          "حفظ القاموس بالترتيب الأبجدي",
          "قراءة القواعد بصمت لساعتين قبل التحدث",
          "تجنب استخدام الجمل القصيرة",
        ],
        correctIndex: 0,
        explanation:
          "ربط المفردة بالصورة أو الموقف اليومي يبني مساراً ذهنياً مباشراً دون المرور بلغة وسيطة.",
        difficulty: "easy",
      },
      {
        id: "q-s2",
        question: "أي من العبارات التالية تُعد الألطف لفتح حوار مع شخص جديد؟",
        options: [
          "Why are you here?",
          "Hi, I noticed you like coffee too — is this your first time here?",
          "Tell me your name right now.",
          "Do you speak English correctly?",
        ],
        correctIndex: 1,
        explanation:
          "الملاحظة اللطيفة المشتركة المتبوعة بسؤال خفيف تفتح الحوار بسلاسة دون إحراج.",
        difficulty: "easy",
      },
      {
        id: "q-s3",
        question: "أي أداة ربط تضيف فكرة تالية بسلاسة داخل السرد اليومي؟",
        options: ["Nevertheless", "On the contrary", "And on top of that", "Heretofore"],
        correctIndex: 2,
        explanation:
          "«And on top of that» رابط محادثة طبيعي وحي يُستخدم لإضافة تفصيل داعم أثناء الحديث.",
        difficulty: "medium",
      },
      {
        id: "q-s4",
        question: "عند التحدث عن خطة مؤكدة غداً مع صديق، أي تركيب يبدو أكثر طبيعية؟",
        options: [
          "I shall proceed to meet him.",
          "I'm meeting him tomorrow at six.",
          "I met him tomorrow.",
          "I have been meeting him tomorrow.",
        ],
        correctIndex: 1,
        explanation:
          "المضارع المستمر للخطط الشخصية المرتبة (I'm meeting him) هو الخيار الأكثر طبيعية عند المتحدثين الأصليين.",
        difficulty: "medium",
      },
      {
        id: "q-s5",
        question: "ماذا يُقصد بـ «التشديد الصوتي» (Sentence Stress) في الإنجليزية؟",
        options: [
          "رفع الصوت في جميع كلمات الجملة بالتساوي",
          "التركيز على الكلمات الحاملة للمعنى وإضعاف الأدوات الوظيفية",
          "التوقف بعد كل كلمة لمدة ثانية",
          "تغيير جميع الحروف الصوتية إلى طويلة",
        ],
        correctIndex: 1,
        explanation:
          "التركيز على الكلمات الأساسية (الأسماء والأفعال والصفات) يعطي الجملة إيقاعها الموسيقي الطبيعي.",
        difficulty: "hard",
      },
    ],
    [c1]: [
      {
        id: "q-g1",
        question: "أي زمن نستخدمه لوصف تجربة حياتية دون تحديد وقت وقوعها؟",
        options: [
          "Past Simple",
          "Present Perfect",
          "Future Continuous",
          "Past Continuous",
        ],
        correctIndex: 1,
        explanation:
          "المضارع التام (Present Perfect) يركز على الخبرة أو الأثر الحاضر دون تحديد زمن ماضٍ معين.",
        difficulty: "easy",
      },
      {
        id: "q-g2",
        question: "اختر الجملة الشرطية الثانية (Second Conditional) الصحيحة:",
        options: [
          "If I have time, I would call you.",
          "If I had more time, I would learn Japanese.",
          "If I will have time, I call you.",
          "If I had time, I will call you.",
        ],
        correctIndex: 1,
        explanation:
          "الشرط الثاني للمواقف الخيالية أو غير المحتملة حالياً يتبع الصيغة: If + Past Simple, would + base verb.",
        difficulty: "medium",
      },
      {
        id: "q-g3",
        question: "ما الوظيفة الأساسية لـ Relative Clause غير المحددة (Non-defining)؟",
        options: [
          "إضافة معلومة إضافية بين فاصلتين يمكن حذفها دون فساد المعنى",
          "تغيير زمن الفعل الرئيسي",
          "تحويل الجملة إلى سؤال",
          "استبدال الفاعل بالمفعول به",
        ],
        correctIndex: 0,
        explanation:
          "الجملة الوصفية غير المحددة توضع بين فاصلتين وتقدم تفصيلاً إضافياً غير ضروري لتحديد الاسم.",
        difficulty: "hard",
      },
    ],
    [c2]: [
      {
        id: "q-l1",
        question: "كيف تتصرف عند سماع كلمة جديدة في وسط مقطع صوتي سريع؟",
        options: [
          "التوقف فوراً عن الاستماع وإعادة المقطع عشر مرات",
          "التركيز على السياق العام والكلمات المحيطة ثم الرجوع لاحقاً",
          "ترجمة كل حرف على حدة",
          "إغلاق المقطع فوراً",
        ],
        correctIndex: 1,
        explanation:
          "التقاط المعنى الكلي من السياق يحافظ على تدفق الفهم ويمنع تفويت بقية الحوار.",
        difficulty: "easy",
      },
      {
        id: "q-l2",
        question: "ماذا يحدث عادةً في عبارة «want to» أثناء الكلام الطبيعي السريع؟",
        options: [
          "تُدمج وتُخفف لتقترب من «wanna»",
          "تُفصل بوقفة طويلة",
          "يُشدد الحرف الأخير t بقوة زائدة",
          "تُحذف الكلمة الأولى تماماً",
        ],
        correctIndex: 0,
        explanation:
          "الدمج الصوتي (Connected Speech) مثل wanna و gonna شائع جداً في المحادثة السريعة وغير الرسمية.",
        difficulty: "medium",
      },
    ],
  };

  if (c3 !== c0 && !quizzes[c3]) {
    quizzes[c3] = [
      {
        id: "q-b1",
        question: "أي أسلوب يبدو أكثر احترافية عند الاعتذار عن تأخير الرد في بريد رسمي؟",
        options: [
          "Sorry I forgot your mail!",
          "Thank you for your patience — apologies for the delayed response.",
          "I was busy, don't worry.",
          "Whatever, here is the file.",
        ],
        correctIndex: 1,
        explanation:
          "شكر المستلم على صبره قبل الاعتذار الموجز يعكس احترافية ولباقة مهنية عالية.",
        difficulty: "easy",
      },
    ];
  }

  const flashcards: CourseFlashcard[] = [
    {
      id: "fc-1",
      courseId: c0,
      front: "Break the ice",
      back: "كسر الجمود وبدء الحوار بلطف",
      phonetic: "/breɪk ði aɪs/",
      example: "A warm smile always helps break the ice in a new group.",
      box: 2,
      updatedAtMs: now - 3600_000,
    },
    {
      id: "fc-2",
      courseId: c0,
      front: "On the same page",
      back: "متفقون وعلى نفس الفهم",
      phonetic: "/ɒn ðə seɪm peɪdʒ/",
      example: "Let's review the plan so we're all on the same page.",
      box: 1,
      updatedAtMs: now - 7200_000,
    },
    {
      id: "fc-3",
      courseId: c0,
      front: "Think on your feet",
      back: "سرعة البديهة واتخاذ القرار فوراً",
      phonetic: "/θɪŋk ɒn jɔː fiːt/",
      example: "Good speakers learn to think on their feet during Q&A.",
      box: 0,
      updatedAtMs: now - 10_000,
    },
    {
      id: "fc-4",
      courseId: c0,
      front: "Catch up",
      back: "تبادل آخر الأخبار بعد غياب",
      phonetic: "/kætʃ ʌp/",
      example: "Let's grab coffee this weekend and catch up.",
      box: 3,
      updatedAtMs: now - 86400_000,
    },
    {
      id: "fc-5",
      courseId: c1,
      front: "Notwithstanding",
      back: "على الرغم من (رسمي)",
      phonetic: "/ˌnɒtwɪθˈstændɪŋ/",
      example: "Notwithstanding the rain, the seminar started on time.",
      box: 1,
      updatedAtMs: now - 5400_000,
    },
    {
      id: "fc-6",
      courseId: c1,
      front: "Albeit",
      back: "وإن كان / رغم أن",
      phonetic: "/ɔːlˈbiːɪt/",
      example: "The solution worked well, albeit a little slowly.",
      box: 0,
      updatedAtMs: now - 1200_000,
    },
    {
      id: "fc-7",
      courseId: c2,
      front: "Read between the lines",
      back: "فهم المعنى الضمني خلف الكلمات",
      phonetic: "/riːd bɪˈtwiːn ðə laɪnz/",
      example: "Try to read between the lines during the interview.",
      box: 2,
      updatedAtMs: now - 4000_000,
    },
    {
      id: "fc-8",
      courseId: c2,
      front: "Get the gist",
      back: "التقاط الفكرة العامة للمقطع",
      phonetic: "/ɡet ðə dʒɪst/",
      example: "You don't need every word to get the gist of the podcast.",
      box: 3,
      updatedAtMs: now - 90_000_000,
    },
  ];

  const assignments: CourseAssignment[] = [
    {
      id: "asg-1",
      courseId: c0,
      title: "تسجيل حوار تعارف مدته 60 ثانية",
      instructions:
        "اكتب نص حوار قصير بين شخصين يلتقيان لأول مرة في مقهى، مستخدماً ثلاث عبارات ربط طبيعية من الدرس الثالث، ثم أرفق النص أو رابط التسجيل الصوتي.",
      dueLabel: "خلال 3 أيام",
      rubric: [
        "استخدام تحية طبيعية وملاحظة لافتتاح الحوار",
        "توظيف 3 روابط محادثة سليمة",
        "خلو النص من الترجمة الحرفية الركيكة",
      ],
      status: "pending",
    },
    {
      id: "asg-2",
      courseId: c0,
      title: "إعادة صياغة 5 جمل رسمية إلى أسلوب يومي",
      instructions:
        "حوّل خمس جمل جامدة من لغة الكتب إلى صيغ يومية طبيعية يُمكن استخدامها في المحادثة الحقيقية.",
      dueLabel: "تم التسليم",
      rubric: ["وضوح المعنى", "سلامة النبرة اليومية", "تنوع المفردات"],
      status: "graded",
      submissionText:
        "1. I am departing now -> I'm heading out. 2. Could you assist me? -> Mind giving me a hand?",
      submittedAtMs: now - 172_800_000,
      grade: 94,
      instructorFeedback:
        "عمل رائع جداً! اختياراتك للعبارات اليومية دقيقة وطبيعية. حاول إضافة أمثلة صوتية في الواجب القادم.",
    },
    {
      id: "asg-3",
      courseId: c1,
      title: "بناء فقرة من 8 أسطر بالشرط الثاني والثالث",
      instructions:
        "صف قراراً مهماً في حياتك وكيف كان يمكن أن تختلف النتائج باستخدام تراكيب If Conditionals بدقة.",
      dueLabel: "خلال 5 أيام",
      rubric: ["دقة الأزمنة", "تنويع الروابط", "تماسك الفقرة"],
      status: "pending",
    },
    {
      id: "asg-4",
      courseId: c2,
      title: "تلخيص بودكاست من 3 دقائق بـ 5 نقاط",
      instructions:
        "استمع لمقطع أخبار أو بودكاست سريع دون ترجمة، ثم دوّن الفكرة العامة وأهم 5 نقاط التقطتها.",
      dueLabel: "الأسبوع القادم",
      rubric: ["التركيز على الفكرة الأساسية", "رصد تعبيرين اصطلاحيين", "دقة التلخيص"],
      status: "pending",
    },
  ];

  const qaPosts: CourseQaPost[] = [
    {
      id: "qa-1",
      courseId: c0,
      lessonTitle: "الدرس 1: التفكير المباشر",
      author: "سارة المنصور",
      question: "هل أتوقف عن استخدام الترجمة العربية تماماً عند حفظ الكلمات الجديدة؟",
      upvotes: 18,
      answeredByInstructor: true,
      createdAtMs: now - 86_400_000 * 2,
      replies: [
        {
          id: "qar-1",
          author: courses[0]?.instructor ?? "أ. ليلى العاني",
          isInstructor: true,
          text: "في البداية استخدمي العربية لمرة واحدة لفهم المعنى الدقيق فقط، ثم اربطي الكلمة فوراً بصورة ومثال بسيط من يومك حتى يثبت المسار المباشر.",
          createdAtMs: now - 86_400_000 * 1.8,
        },
      ],
    },
    {
      id: "qa-2",
      courseId: c0,
      lessonTitle: "الدرس 2: إيقاع الجملة",
      author: "مصطفى الجبوري",
      question: "ما أفضل تمرين يومي لمدة 5 دقائق لتحسين التشديد الصوتي؟",
      upvotes: 11,
      answeredByInstructor: false,
      createdAtMs: now - 43_200_000,
      replies: [
        {
          id: "qar-2",
          author: "نور الهدى",
          isInstructor: false,
          text: "جرّب تقليد جملة واحدة (Shadowing) مباشرة خلف المتحدث 3 مرات يومياً مع تسجيل صوتك ومقارنته.",
          createdAtMs: now - 21_600_000,
        },
      ],
    },
    {
      id: "qa-3",
      courseId: c1,
      lessonTitle: "الشرط الثاني والثالث",
      author: "زينب كريم",
      question: "متى نستخدم were بدلاً من was بعد if I؟",
      upvotes: 9,
      answeredByInstructor: true,
      createdAtMs: now - 100_000_000,
      replies: [
        {
          id: "qar-3",
          author: courses[1]?.instructor ?? "أ. طارق السامرائي",
          isInstructor: true,
          text: "في الكتابة الرسمية والاختبارات نفضّل were لجميع الضمائر في الشرط الثاني (If I were you). في المحادثة اليومية غير الرسمية يُسمع كلاهما.",
          createdAtMs: now - 90_000_000,
        },
      ],
    },
  ];

  const resources: CourseResourceItem[] = [
    {
      id: "res-1",
      courseId: c0,
      title: "ملخص أدوات الربط اليومية (40 عبارة)",
      kind: "cheatsheet",
      sizeLabel: "ملف مرجعي · 4 صفحات",
      content: `دليل روابط المحادثة الطبيعية:\n\n1. لإضافة فكرة:\n• On top of that — وفوق ذلك\n• Plus — بالإضافة إلى\n• Not to mention — ناهيك عن\n\n2. لتوضيح رأيك:\n• To be honest — بصراحة\n• From my point of view — من وجهة نظري\n• The way I see it — كما أراها\n\n3. للانتقال بسلاسة:\n• Speaking of which — على ذكر ذلك\n• By the way — بالمناسبة\n• Long story short — باختصار شديد\n\nتمرين اليوم: اختر 3 عبارات فقط ووظّفها في 3 رسائل أو جمل مسجّلة بصوتك.`,
    },
    {
      id: "res-2",
      courseId: c0,
      title: "بنك مواقف المقهى والسفر والمقابلات",
      kind: "template",
      sizeLabel: "قوالب حوار · 18 موقفاً",
      content: `قوالب افتتاح الحوار السريع:\n\n• في المقهى: "Excuse me, is this seat taken?" / "I love that book, would you recommend it?"\n• في المطار: "Could you point me toward gate B4?"\n• في بيئة العمل: "Thanks for making time today — I'll keep this brief."\n• عند طلب الإعادة بلباقة: "Sorry, I missed that last part — could you say it once more?"`,
    },
    {
      id: "res-3",
      courseId: c1,
      title: "خريطة الأزمنة الإنجليزية الـ 12",
      kind: "summary",
      sizeLabel: "مخطط ذهني · شامل",
      content: `ملخص الأزمنة حسب الوظيفة:\n\n• عادات وحقائق: Present Simple (I work)\n• الآن / خطة قريبة: Present Continuous (I'm working)\n• خبرة أو أثر حاضر: Present Perfect (I have worked)\n• حدث منتهٍ في زمن محدد: Past Simple (I worked yesterday)\n• حدث مستمر قاطعه آخر: Past Continuous (I was working when...)\n• قرار سريع / وعد: will + base verb\n• نية أو خطة مسبقة: going to + base verb`,
    },
    {
      id: "res-4",
      courseId: c2,
      title: "قائمة أشهر الاختصارات الصوتية السريعة",
      kind: "vocab",
      sizeLabel: "دليل نطق · 32 اختصاراً",
      content: `اختصارات الكلام السريع:\n• want to → wanna\n• going to → gonna\n• kind of → kinda\n• out of → outta\n• got to → gotta\n• let me → lemme\n• give me → gimme\n• did you → didja\nملاحظة: افهمها عند الاستماع لكن استخدم الصيغ الكاملة في الكتابة الرسمية.`,
    },
  ];

  const reviews: CourseReview[] = [
    {
      id: "rev-1",
      courseId: c0,
      author: "حيدر الساعدي",
      rating: 5,
      comment: "أول كورس يركز فعلياً على إزالة التردد بدل حشو قواعد نظرية جافة. فرّق معي خلال أسبوعين.",
      helpfulCount: 24,
      createdAtMs: now - 86_400_000 * 5,
    },
    {
      id: "rev-2",
      courseId: c0,
      author: "مريم الدليمي",
      rating: 5,
      comment: "طريقة الأستاذة هادئة ومرتبة جداً، والبطاقات والاختبارات تثبّت الكلام مباشرة.",
      helpfulCount: 15,
      createdAtMs: now - 86_400_000 * 3,
    },
    {
      id: "rev-3",
      courseId: c0,
      author: "عمر فاروق",
      rating: 4,
      comment: "محتوى ممتاز وتمارين عملية رائعة، أتمنى إضافة المزيد من حوارات المقابلات.",
      helpfulCount: 6,
      createdAtMs: now - 86_400_000 * 1,
    },
    {
      id: "rev-4",
      courseId: c1,
      author: "رنا العبيدي",
      rating: 5,
      comment: "خريطة الأزمنة اختصرت عليّ شهوراً من التشتّت! شرح واضح ومباشر.",
      helpfulCount: 19,
      createdAtMs: now - 86_400_000 * 4,
    },
  ];

  const tracks: LearningTrack[] = [
    {
      id: "trk-fluency",
      title: "مسار الطلاقة الشامل من الصفر للثقة",
      subtitle: "يجمع المحادثة اليومية، عمارة القواعد، والأذن الواعية بخطة متدرجة.",
      level: "A2 → B2",
      weeksLabel: "8 أسابيع",
      enrolledCount: 4280,
      courseIds: [c0, c1, c2].filter(Boolean),
      badgeTitle: "سفير الطلاقة",
      accentFrom: "#2C1D15",
      accentTo: "#8A4D2A",
      enrolled: true,
    },
    {
      id: "trk-career",
      title: "مسار التواصل المهني والمقابلات",
      subtitle: "تأهيل كامل لاجتماعات العمل، العروض التقديمية، والمراسلات الاحترافية.",
      level: "B1 → C1",
      weeksLabel: "6 أسابيع",
      enrolledCount: 2910,
      courseIds: [c3, c0].filter((id, i, arr) => id && arr.indexOf(id) === i),
      badgeTitle: "محترف الأعمال",
      accentFrom: "#1F4F4A",
      accentTo: "#3C887F",
      enrolled: false,
    },
    {
      id: "trk-listening",
      title: "مسار الفهم السمعي ومشاهدة الأفلام بلا ترجمة",
      subtitle: "تدريب مكثّف على الدمج الصوتي، اللهجات، وسرعة الكلام الطبيعي.",
      level: "A2 → C1",
      weeksLabel: "5 أسابيع",
      enrolledCount: 3640,
      courseIds: [c2, c0].filter((id, i, arr) => id && arr.indexOf(id) === i),
      badgeTitle: "الأذن الواعية",
      accentFrom: "#9C4A3A",
      accentTo: "#D98A60",
      enrolled: false,
    },
  ];

  const liveSessions: LiveSessionItem[] = [
    {
      id: "live-1",
      title: "ورشة كسر حاجز الخوف في المحادثة المباشرة",
      instructor: courses[0]?.instructor ?? "أ. ليلى العاني",
      courseTitle: courses[0]?.title ?? "هندسة المحادثة اليومية",
      dateLabel: "اليوم",
      timeLabel: "08:00 مساءً",
      durationMin: 60,
      seatsTaken: 84,
      seatsTotal: 100,
      topic: "تمارين ثنائية حيّة وتصحيح نطق فوري مع الطلاب",
      booked: true,
      reminderOn: true,
    },
    {
      id: "live-2",
      title: "مختبر تصحيح الأخطاء الشائعة في الأزمنة",
      instructor: courses[1]?.instructor ?? "أ. طارق السامرائي",
      courseTitle: courses[1]?.title ?? "عمارة القواعد المعاصرة",
      dateLabel: "غداً",
      timeLabel: "07:00 مساءً",
      durationMin: 75,
      seatsTaken: 59,
      seatsTotal: 100,
      topic: "حل 20 سؤالاً امتحانياً مباشراً مع شرح كل فكرة",
      booked: false,
      reminderOn: false,
    },
    {
      id: "live-3",
      title: "جلسة استماع حيّة لمقتطفات بودكاست سريعة",
      instructor: courses[2]?.instructor ?? "أ. ريم الخالدي",
      courseTitle: courses[2]?.title ?? "الأذن الواعية والاستماع النشط",
      dateLabel: "الخميس القادم",
      timeLabel: "09:00 مساءً",
      durationMin: 50,
      seatsTaken: 42,
      seatsTotal: 80,
      topic: "تفكيك الاختصارات الصوتية والتقاط الفكرة العامة بسرعة",
      booked: false,
      reminderOn: false,
    },
  ];

  const playlists: StudyPlaylist[] = [
    {
      id: "pl-commute",
      name: "مراجعة سريعة أثناء التنقل",
      lessonKeys: courses[0]?.lessons.slice(0, 2).map((l) => `${c0}::${l.id}`) ?? [],
      createdAtMs: now - 86_400_000 * 3,
    },
    {
      id: "pl-weekend",
      name: "جلسة نهاية الأسبوع المركّزة",
      lessonKeys: courses[1]?.lessons.slice(0, 2).map((l) => `${c1}::${l.id}`) ?? [],
      createdAtMs: now - 86_400_000,
    },
  ];

  const coupons: CourseCoupon[] = [
    {
      id: "cpn-1",
      code: "NEAR50",
      discountPercent: 50,
      usedCount: 142,
      maxUses: 300,
      active: true,
      expiresLabel: "حتى نهاية الشهر",
    },
    {
      id: "cpn-2",
      code: "WELCOME25",
      discountPercent: 25,
      usedCount: 89,
      maxUses: 200,
      active: true,
      expiresLabel: "مفتوح للطلاب الجدد",
    },
  ];

  const weeklyTasks: WeeklyPlanTask[] = [
    { id: "wt-1", dayIndex: 0, title: "مشاهدة الدرس 1 + تدوين 3 ملاحظات", minutes: 25, done: true },
    { id: "wt-2", dayIndex: 1, title: "مراجعة 8 بطاقات ذكية (SRS)", minutes: 15, done: true },
    { id: "wt-3", dayIndex: 2, title: "حل الاختبار السريع في المحادثة", minutes: 20, done: false },
    { id: "wt-4", dayIndex: 3, title: "حضور البث المباشر الأسبوعي", minutes: 45, done: false },
    { id: "wt-5", dayIndex: 4, title: "تسليم واجب حوار المقهى", minutes: 30, done: false },
  ];

  const studyGoal: StudyGoalState = {
    dailyMinutesTarget: 30,
    minutesToday: 22,
    streakDays: 9,
    weeklyMinutes: [35, 28, 42, 30, 18, 45, 22],
    pomodoroSessionsCompleted: 6,
  };

  return {
    quizzes,
    quizAttempts: [
      {
        id: "att-seed-1",
        courseId: c0,
        score: 4,
        total: 5,
        percent: 80,
        answers: [0, 1, 2, 1, 0],
        createdAtMs: now - 86_400_000 * 2,
      },
    ],
    flashcards,
    assignments,
    qaPosts,
    resources,
    reviews,
    tracks,
    liveSessions,
    playlists,
    coupons,
    weeklyTasks,
    studyGoal,
    certificates: [],
  };
}

function sanitizeSuperState(raw: unknown, fallback: CoursesSuperState): CoursesSuperState {
  if (!isPlainObject(raw)) return fallback;

  // quizzes
  const quizzes: Record<string, QuizQuestion[]> = {};
  if (isPlainObject(raw.quizzes)) {
    for (const [cid, list] of Object.entries(raw.quizzes)) {
      const cleanCid = sanitizeId(cid);
      if (!cleanCid || !Array.isArray(list)) continue;
      quizzes[cleanCid] = list
        .slice(0, 60)
        .filter(isPlainObject)
        .map((q) => {
          const options = Array.isArray(q.options)
            ? q.options
                .slice(0, 6)
                .map((o) => sanitizeText(o, 220))
                .filter(Boolean)
            : [];
          const diff: QuizQuestion["difficulty"] =
            q.difficulty === "easy" || q.difficulty === "hard" ? q.difficulty : "medium";
          return {
            id: sanitizeId(q.id) || createUid("q"),
            question: sanitizeText(q.question, COURSE_TEXT_LIMITS.QA_TITLE),
            options,
            correctIndex: sanitizeInt(q.correctIndex, 0, Math.max(0, options.length - 1), 0),
            explanation: sanitizeText(q.explanation, 500),
            difficulty: diff,
          };
        })
        .filter((q) => Boolean(q.question) && q.options.length >= 2);
    }
  } else {
    Object.assign(quizzes, fallback.quizzes);
  }

  // quizAttempts
  const quizAttempts: QuizAttempt[] = Array.isArray(raw.quizAttempts)
    ? raw.quizAttempts
        .slice(0, 40)
        .filter(isPlainObject)
        .map((a) => {
          const total = sanitizeInt(a.total, 0, 200, 0);
          const score = sanitizeInt(a.score, 0, total || 200, 0);
          return {
            id: sanitizeId(a.id) || createUid("att"),
            courseId: sanitizeId(a.courseId),
            score,
            total,
            percent: sanitizeInt(a.percent, 0, 100, total > 0 ? Math.round((score / total) * 100) : 0),
            answers: Array.isArray(a.answers)
              ? a.answers.slice(0, 200).map((ans) => sanitizeInt(ans, -1, 10, -1))
              : [],
            createdAtMs: sanitizeFiniteNumber(a.createdAtMs, 0, Date.now() + 86_400_000, Date.now()),
          };
        })
        .filter((a) => Boolean(a.courseId))
    : fallback.quizAttempts;

  // flashcards
  const flashcards: CourseFlashcard[] = Array.isArray(raw.flashcards)
    ? raw.flashcards
        .slice(0, 300)
        .filter(isPlainObject)
        .map((c) => {
          const box = sanitizeInt(c.box, 0, 3, 0) as 0 | 1 | 2 | 3;
          return {
            id: sanitizeId(c.id) || createUid("fc"),
            courseId: sanitizeId(c.courseId),
            front: sanitizeText(c.front, 240),
            back: sanitizeText(c.back, 400),
            phonetic: sanitizeText(c.phonetic, 120) || undefined,
            example: sanitizeText(c.example, 300) || undefined,
            box,
            updatedAtMs: sanitizeFiniteNumber(c.updatedAtMs, 0, Date.now() + 86_400_000, Date.now()),
          };
        })
        .filter((c) => Boolean(c.courseId && c.front && c.back))
    : fallback.flashcards;

  // assignments
  const assignments: CourseAssignment[] = Array.isArray(raw.assignments)
    ? raw.assignments
        .slice(0, 100)
        .filter(isPlainObject)
        .map((a) => {
          const status: CourseAssignment["status"] =
            a.status === "submitted" || a.status === "graded" ? a.status : "pending";
          const safeLink = a.submissionLink
            ? sanitizeSafeMediaUrl(a.submissionLink, "", { allowAnyHttps: true }) || undefined
            : undefined;
          const rubric = Array.isArray(a.rubric)
            ? a.rubric.slice(0, 20).map((item) => sanitizeText(item, 200)).filter(Boolean)
            : [];
          return {
            id: sanitizeId(a.id) || createUid("asg"),
            courseId: sanitizeId(a.courseId),
            title: sanitizeText(a.title, COURSE_TEXT_LIMITS.TITLE, "واجب تطبيقي"),
            instructions: sanitizeText(a.instructions, COURSE_TEXT_LIMITS.DESCRIPTION),
            rubric,
            dueLabel: sanitizeText(a.dueLabel, 60, "مفتوح"),
            status,
            submissionText: sanitizeText(a.submissionText, COURSE_TEXT_LIMITS.SUBMISSION_NOTE) || undefined,
            submissionLink: safeLink,
            grade: a.grade !== undefined ? sanitizeInt(a.grade, 0, 100, 0) : undefined,
            instructorFeedback: sanitizeText(a.instructorFeedback, 600) || undefined,
            submittedAtMs:
              a.submittedAtMs !== undefined
                ? sanitizeFiniteNumber(a.submittedAtMs, 0, Date.now() + 86_400_000, Date.now())
                : undefined,
          };
        })
        .filter((a) => Boolean(a.courseId))
    : fallback.assignments;

  // qaPosts
  const qaPosts: CourseQaPost[] = Array.isArray(raw.qaPosts)
    ? raw.qaPosts
        .slice(0, 200)
        .filter(isPlainObject)
        .map((p) => {
          const category: CourseQaPost["category"] =
            p.category === "tip" || p.category === "discussion" ? p.category : "question";
          const replies: CourseQaReply[] = Array.isArray(p.replies)
            ? p.replies
                .slice(0, 100)
                .filter(isPlainObject)
                .map((r) => ({
                  id: sanitizeId(r.id) || createUid("qar"),
                  author: sanitizeText(r.author, COURSE_TEXT_LIMITS.INSTRUCTOR, "متعلّم"),
                  isInstructor: Boolean(r.isInstructor),
                  text: sanitizeText(r.text, COURSE_TEXT_LIMITS.QA_BODY),
                  likes: sanitizeInt(r.likes, 0, 100_000, 0),
                  likedByMe: Boolean(r.likedByMe),
                  createdAtMs: sanitizeFiniteNumber(r.createdAtMs, 0, Date.now() + 86_400_000, Date.now()),
                }))
                .filter((r) => Boolean(r.text))
            : [];
          return {
            id: sanitizeId(p.id) || createUid("qa"),
            courseId: sanitizeId(p.courseId),
            lessonId: sanitizeId(p.lessonId) || undefined,
            lessonTitle: sanitizeText(p.lessonTitle, COURSE_TEXT_LIMITS.LESSON_TITLE) || undefined,
            timestampSec:
              p.timestampSec !== undefined ? sanitizeInt(p.timestampSec, 0, 86_400, 0) : undefined,
            category,
            author: sanitizeText(p.author, COURSE_TEXT_LIMITS.INSTRUCTOR, "متعلّم"),
            question: sanitizeText(p.question, COURSE_TEXT_LIMITS.QA_BODY),
            upvotes: sanitizeInt(p.upvotes, 0, 100_000, 0),
            upvotedByMe: Boolean(p.upvotedByMe),
            pinned: Boolean(p.pinned),
            resolved: Boolean(p.resolved),
            answeredByInstructor: Boolean(p.answeredByInstructor),
            replies,
            createdAtMs: sanitizeFiniteNumber(p.createdAtMs, 0, Date.now() + 86_400_000, Date.now()),
          };
        })
        .filter((p) => Boolean(p.courseId && p.question))
    : fallback.qaPosts;

  // resources
  const resources: CourseResourceItem[] = Array.isArray(raw.resources)
    ? raw.resources
        .slice(0, 120)
        .filter(isPlainObject)
        .map((r) => {
          const kind: CourseResourceItem["kind"] =
            r.kind === "cheatsheet" || r.kind === "vocab" || r.kind === "template"
              ? r.kind
              : "summary";
          return {
            id: sanitizeId(r.id) || createUid("res"),
            courseId: sanitizeId(r.courseId),
            title: sanitizeText(r.title, COURSE_TEXT_LIMITS.TITLE, "ملف تعليمي"),
            kind,
            sizeLabel: sanitizeText(r.sizeLabel, 40, "1 MB"),
            content: sanitizeText(r.content, 4000),
          };
        })
        .filter((r) => Boolean(r.courseId))
    : fallback.resources;

  // reviews
  const reviews: CourseReview[] = Array.isArray(raw.reviews)
    ? raw.reviews
        .slice(0, 200)
        .filter(isPlainObject)
        .map((r) => ({
          id: sanitizeId(r.id) || createUid("rev"),
          courseId: sanitizeId(r.courseId),
          author: sanitizeText(r.author, COURSE_TEXT_LIMITS.INSTRUCTOR, "متعلّم"),
          rating: sanitizeInt(r.rating, 1, 5, 5),
          comment: sanitizeText(r.comment, COURSE_TEXT_LIMITS.REVIEW),
          helpfulCount: sanitizeInt(r.helpfulCount, 0, 100_000, 0),
          helpfulByMe: Boolean(r.helpfulByMe),
          createdAtMs: sanitizeFiniteNumber(r.createdAtMs, 0, Date.now() + 86_400_000, Date.now()),
        }))
        .filter((r) => Boolean(r.courseId && r.comment))
    : fallback.reviews;

  // tracks (strict hex colors to prevent CSS injection)
  const tracks: LearningTrack[] = Array.isArray(raw.tracks)
    ? raw.tracks
        .slice(0, 40)
        .filter(isPlainObject)
        .map((t) => ({
          id: sanitizeId(t.id) || createUid("trk"),
          title: sanitizeText(t.title, COURSE_TEXT_LIMITS.TITLE, "مسار تعليمي"),
          subtitle: sanitizeText(t.subtitle, COURSE_TEXT_LIMITS.SUBTITLE),
          level: sanitizeText(t.level, 40, "A2"),
          weeksLabel: sanitizeText(t.weeksLabel, 40, "4 أسابيع"),
          courseIds: Array.isArray(t.courseIds)
            ? t.courseIds.slice(0, 40).map((cid) => sanitizeId(cid)).filter(Boolean)
            : [],
          badgeTitle: sanitizeText(t.badgeTitle, 80, "وسام المسار"),
          enrolledCount: sanitizeInt(t.enrolledCount, 0, 10_000_000, 0),
          enrolled: Boolean(t.enrolled),
          accentFrom: sanitizeHexColor(t.accentFrom, "#2C1E17"),
          accentTo: sanitizeHexColor(t.accentTo, "#6B4229"),
        }))
    : fallback.tracks;

  // liveSessions (clamp seatsTotal >= 1 to prevent division by zero)
  const liveSessions: LiveSessionItem[] = Array.isArray(raw.liveSessions)
    ? raw.liveSessions
        .slice(0, 50)
        .filter(isPlainObject)
        .map((s) => {
          const seatsTotal = sanitizeInt(s.seatsTotal, 1, 10_000, 50);
          return {
            id: sanitizeId(s.id) || createUid("live"),
            title: sanitizeText(s.title, COURSE_TEXT_LIMITS.TITLE, "جلسة مباشرة"),
            instructor: sanitizeText(s.instructor, COURSE_TEXT_LIMITS.INSTRUCTOR, "فريق نيرفا"),
            courseTitle: sanitizeText(s.courseTitle, COURSE_TEXT_LIMITS.TITLE, "دورة تعليمية"),
            dateLabel: sanitizeText(s.dateLabel, 60, "قريباً"),
            timeLabel: sanitizeText(s.timeLabel, 40, "8:00 م"),
            durationMin: sanitizeInt(s.durationMin, 5, 360, 45),
            seatsTaken: sanitizeInt(s.seatsTaken, 0, seatsTotal, 0),
            seatsTotal,
            booked: Boolean(s.booked),
            reminderOn: Boolean(s.reminderOn),
            topic: sanitizeText(s.topic, 80, "مباشر"),
          };
        })
    : fallback.liveSessions;

  // playlists
  const playlists: StudyPlaylist[] = Array.isArray(raw.playlists)
    ? raw.playlists
        .slice(0, 50)
        .filter(isPlainObject)
        .map((p) => ({
          id: sanitizeId(p.id) || createUid("pl"),
          name: sanitizeText(p.name, COURSE_TEXT_LIMITS.PLAYLIST_NAME, "قائمة دراسية"),
          lessonKeys: Array.isArray(p.lessonKeys)
            ? p.lessonKeys
                .slice(0, 200)
                .map((k) => sanitizeCourseLessonKey(k))
                .filter((k): k is string => k !== null)
            : [],
          createdAtMs: sanitizeFiniteNumber(p.createdAtMs, 0, Date.now() + 86_400_000, Date.now()),
        }))
    : fallback.playlists;

  // coupons
  const coupons: CourseCoupon[] = Array.isArray(raw.coupons)
    ? raw.coupons
        .slice(0, 60)
        .filter(isPlainObject)
        .map((c) => {
          const maxUses = sanitizeInt(c.maxUses, 1, 1_000_000, 100);
          return {
            id: sanitizeId(c.id) || createUid("cpn"),
            code: sanitizeText(c.code, COURSE_TEXT_LIMITS.COUPON_CODE).toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
            discountPercent: sanitizeInt(c.discountPercent, 5, 90, 10),
            usedCount: sanitizeInt(c.usedCount, 0, maxUses, 0),
            maxUses,
            active: Boolean(c.active),
            expiresLabel: sanitizeText(c.expiresLabel, 60, "مفتوح حالياً"),
          };
        })
        .filter((c) => Boolean(c.code))
    : fallback.coupons;

  // weeklyTasks
  const weeklyTasks: WeeklyPlanTask[] = Array.isArray(raw.weeklyTasks)
    ? raw.weeklyTasks
        .slice(0, 100)
        .filter(isPlainObject)
        .map((t) => ({
          id: sanitizeId(t.id) || createUid("wt"),
          dayIndex: sanitizeInt(t.dayIndex, 0, 6, 0),
          title: sanitizeText(t.title, COURSE_TEXT_LIMITS.TASK_TITLE, "مهمة دراسية"),
          minutes: sanitizeInt(t.minutes, 5, 240, 20),
          done: Boolean(t.done),
        }))
    : fallback.weeklyTasks;

  // studyGoal (clamp dailyMinutesTarget >= 10 to prevent division by zero)
  const rawGoal = isPlainObject(raw.studyGoal) ? raw.studyGoal : fallback.studyGoal;
  const rawWeekly = Array.isArray(rawGoal.weeklyMinutes) ? rawGoal.weeklyMinutes : fallback.studyGoal.weeklyMinutes;
  const weeklyMinutes = Array.from({ length: 7 }, (_, i) =>
    sanitizeInt(rawWeekly[i], 0, 1_440, fallback.studyGoal.weeklyMinutes[i] ?? 0),
  );
  const studyGoal: StudyGoalState = {
    dailyMinutesTarget: sanitizeInt(rawGoal.dailyMinutesTarget, 10, 180, 30),
    minutesToday: sanitizeInt(rawGoal.minutesToday, 0, 1_440, 0),
    streakDays: sanitizeInt(rawGoal.streakDays, 0, 3_650, 0),
    pomodoroSessionsCompleted: sanitizeInt(rawGoal.pomodoroSessionsCompleted, 0, 100_000, 0),
    weeklyMinutes,
  };

  // certificates
  const certificates: IssuedCertificate[] = Array.isArray(raw.certificates)
    ? raw.certificates
        .slice(0, 100)
        .filter(isPlainObject)
        .map((c) => ({
          id: sanitizeId(c.id) || createUid("cert"),
          serial: sanitizeText(c.serial, COURSE_TEXT_LIMITS.SERIAL).replace(/[^a-zA-Z0-9_-]/g, "") || "NFA-0000",
          courseId: sanitizeId(c.courseId),
          courseTitle: sanitizeText(c.courseTitle, COURSE_TEXT_LIMITS.TITLE, "دورة تعليمية"),
          instructor: sanitizeText(c.instructor, COURSE_TEXT_LIMITS.INSTRUCTOR, "فريق نيرفا"),
          studentName: sanitizeText(c.studentName, COURSE_TEXT_LIMITS.INSTRUCTOR, "متعلّم نيرفا"),
          issuedAtMs: sanitizeFiniteNumber(c.issuedAtMs, 0, Date.now() + 86_400_000, Date.now()),
          quizPercent:
            c.quizPercent !== undefined ? sanitizeInt(c.quizPercent, 0, 100, 0) : undefined,
        }))
        .filter((c) => Boolean(c.courseId))
    : fallback.certificates;

  return {
    quizzes,
    quizAttempts,
    flashcards,
    assignments,
    qaPosts,
    resources,
    reviews,
    tracks,
    liveSessions,
    playlists,
    coupons,
    weeklyTasks,
    studyGoal,
    certificates,
  };
}

function readSuperState(courses: Course[]): CoursesSuperState {
  if (typeof window === "undefined") return buildSeedState(courses);
  try {
    const raw = localStorage.getItem(SUPER_STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeedState(courses);
      localStorage.setItem(SUPER_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as unknown;
    const fallback = buildSeedState(courses);
    return sanitizeSuperState(parsed, fallback);
  } catch {
    return buildSeedState(courses);
  }
}

function writeSuperState(next: CoursesSuperState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SUPER_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(SUPER_UPDATED_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

function mutateSuperState(
  courses: Course[],
  updater: (prev: CoursesSuperState) => CoursesSuperState,
): CoursesSuperState {
  const prev = readSuperState(courses);
  const next = updater(prev);
  writeSuperState(next);
  return next;
}

// ============================================================
// React Hook
// ============================================================

export function useCoursesSuperState(courses: Course[]) {
  const [state, setState] = useState<CoursesSuperState>(() => readSuperState(courses));

  useEffect(() => {
    setState(readSuperState(courses));
    const onUpdate = () => setState(readSuperState(courses));
    window.addEventListener(SUPER_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(SUPER_UPDATED_EVENT, onUpdate);
  }, [courses.length]);

  return state;
}

// ============================================================
// Mutations (clean, immediate, persisted)
// ============================================================

export function recordQuizAttempt(
  courses: Course[],
  courseId: string,
  answers: number[],
): QuizAttempt {
  const questions = readSuperState(courses).quizzes[courseId] ?? [];
  const total = questions.length;
  const score = questions.reduce(
    (sum, q, idx) => (answers[idx] === q.correctIndex ? sum + 1 : sum),
    0,
  );
  const percent = total > 0 ? Math.round((score / total) * 100) : 0;
  const attempt: QuizAttempt = {
    id: createUid("att"),
    courseId,
    score,
    total,
    percent,
    answers,
    createdAtMs: Date.now(),
  };
  mutateSuperState(courses, (prev) => ({
    ...prev,
    quizAttempts: [attempt, ...prev.quizAttempts].slice(0, 40),
    studyGoal: {
      ...prev.studyGoal,
      minutesToday: prev.studyGoal.minutesToday + 5,
      weeklyMinutes: prev.studyGoal.weeklyMinutes.map((m, i, a) =>
        i === a.length - 1 ? m + 5 : m,
      ),
    },
  }));
  return attempt;
}

export function addQuizQuestion(
  courses: Course[],
  courseId: string,
  q: Omit<QuizQuestion, "id">,
) {
  if (!assertCoursesAdminAccess()) return;
  const cleanCourseId = sanitizeId(courseId);
  const question = sanitizeText(q.question, COURSE_TEXT_LIMITS.QA_TITLE);
  const options = Array.isArray(q.options)
    ? q.options.slice(0, 6).map((o) => sanitizeText(o, 220)).filter(Boolean)
    : [];
  if (!cleanCourseId || !question || options.length < 2) return;
  mutateSuperState(courses, (prev) => {
    const existing = prev.quizzes[cleanCourseId] ?? [];
    return {
      ...prev,
      quizzes: {
        ...prev.quizzes,
        [cleanCourseId]: [
          ...existing.slice(0, 59),
          {
            id: createUid("q"),
            question,
            options,
            correctIndex: sanitizeInt(q.correctIndex, 0, options.length - 1, 0),
            explanation: sanitizeText(q.explanation, 500),
            difficulty: q.difficulty === "easy" || q.difficulty === "hard" ? q.difficulty : "medium",
          },
        ],
      },
    };
  });
}

export function deleteQuizQuestion(
  courses: Course[],
  courseId: string,
  questionId: string,
) {
  if (!assertCoursesAdminAccess()) return;
  const cleanCourseId = sanitizeId(courseId);
  const cleanQuestionId = sanitizeId(questionId);
  if (!cleanCourseId || !cleanQuestionId) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    quizzes: {
      ...prev.quizzes,
      [cleanCourseId]: (prev.quizzes[cleanCourseId] ?? []).filter((q) => q.id !== cleanQuestionId),
    },
  }));
}

export function rateFlashcard(
  courses: Course[],
  cardId: string,
  rating: "hard" | "good" | "easy",
) {
  if (!assertCoursesLearnerAccess()) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    flashcards: prev.flashcards.map((c) => {
      if (c.id !== cardId) return c;
      let nextBox: 0 | 1 | 2 | 3 = c.box;
      if (rating === "hard") nextBox = 1;
      else if (rating === "good") nextBox = Math.min(3, c.box + 1) as 0 | 1 | 2 | 3;
      else nextBox = 3;
      return { ...c, box: nextBox, updatedAtMs: Date.now() };
    }),
  }));
}

export function addFlashcard(
  courses: Course[],
  card: Omit<CourseFlashcard, "id" | "box" | "updatedAtMs">,
) {
  if (!assertCoursesLearnerAccess()) return;
  const front = sanitizeText(card.front, 240);
  const back = sanitizeText(card.back, 400);
  if (!front || !back) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    flashcards: [
      {
        courseId: sanitizeId(card.courseId),
        front,
        back,
        phonetic: sanitizeText(card.phonetic, 120) || undefined,
        example: sanitizeText(card.example, 300) || undefined,
        id: createUid("fc"),
        box: 0,
        updatedAtMs: Date.now(),
      },
      ...prev.flashcards.slice(0, 299),
    ],
  }));
}

export function deleteFlashcard(courses: Course[], cardId: string) {
  if (!assertCoursesLearnerAccess()) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    flashcards: prev.flashcards.filter((c) => c.id !== cardId),
  }));
}

export function submitCourseAssignment(
  courses: Course[],
  assignmentId: string,
  submissionText: string,
  submissionLink?: string,
) {
  if (!assertCoursesLearnerAccess()) return;
  const safeText = sanitizeText(submissionText, COURSE_TEXT_LIMITS.SUBMISSION_NOTE);
  const safeLink = submissionLink?.trim()
    ? sanitizeSafeMediaUrl(submissionLink, "", { allowAnyHttps: true }) || undefined
    : undefined;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    assignments: prev.assignments.map((a) =>
      a.id === assignmentId
        ? {
            ...a,
            status: "submitted",
            submissionText: safeText,
            submissionLink: safeLink,
            submittedAtMs: Date.now(),
            dueLabel: "تم التسليم",
          }
        : a,
    ),
  }));
}

export function gradeCourseAssignment(
  courses: Course[],
  assignmentId: string,
  grade: number,
  feedback: string,
) {
  if (!assertCoursesAdminAccess()) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    assignments: prev.assignments.map((a) =>
      a.id === assignmentId
        ? {
            ...a,
            status: "graded",
            grade: sanitizeInt(grade, 0, 100, 0),
            instructorFeedback: sanitizeText(feedback, 600),
          }
        : a,
    ),
  }));
}

export function addQaPost(
  courses: Course[],
  payload: {
    courseId: string;
    lessonId?: string;
    lessonTitle?: string;
    timestampSec?: number;
    category?: "question" | "tip" | "discussion";
    author: string;
    question: string;
  },
) {
  if (!assertCoursesLearnerAccess()) return;
  const cleanQuestion = sanitizeText(payload.question, COURSE_TEXT_LIMITS.QA_BODY);
  if (!cleanQuestion) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    qaPosts: [
      {
        id: createUid("qa"),
        courseId: sanitizeId(payload.courseId),
        lessonId: sanitizeId(payload.lessonId) || undefined,
        lessonTitle: sanitizeText(payload.lessonTitle, COURSE_TEXT_LIMITS.LESSON_TITLE) || undefined,
        timestampSec:
          payload.timestampSec !== undefined ? sanitizeInt(payload.timestampSec, 0, 86_400, 0) : undefined,
        category: payload.category ?? "question",
        author: sanitizeText(payload.author, COURSE_TEXT_LIMITS.INSTRUCTOR, "متعلّم"),
        question: cleanQuestion,
        upvotes: 1,
        upvotedByMe: true,
        pinned: false,
        resolved: false,
        answeredByInstructor: false,
        replies: [],
        createdAtMs: Date.now(),
      },
      ...prev.qaPosts.slice(0, 199),
    ],
  }));
}

export function addQaReply(
  courses: Course[],
  postId: string,
  reply: { author: string; isInstructor: boolean; text: string },
) {
  if (!assertCoursesLearnerAccess()) return;
  const cleanText = sanitizeText(reply.text, COURSE_TEXT_LIMITS.QA_BODY);
  if (!cleanText) return;
  const verifiedInstructor = Boolean(reply.isInstructor && assertCoursesAdminAccess());
  mutateSuperState(courses, (prev) => ({
    ...prev,
    qaPosts: prev.qaPosts.map((p) => {
      if (p.id !== postId) return p;
      return {
        ...p,
        answeredByInstructor: p.answeredByInstructor || verifiedInstructor,
        replies: [
          ...p.replies.slice(-99),
          {
            id: createUid("qar"),
            author: sanitizeText(reply.author, COURSE_TEXT_LIMITS.INSTRUCTOR, "متعلّم"),
            isInstructor: verifiedInstructor,
            text: cleanText,
            likes: 0,
            likedByMe: false,
            createdAtMs: Date.now(),
          },
        ],
      };
    }),
  }));
}

export function toggleQaUpvote(courses: Course[], postId: string) {
  if (!assertCoursesLearnerAccess()) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    qaPosts: prev.qaPosts.map((p) => {
      if (p.id !== postId) return p;
      const nextUp = !p.upvotedByMe;
      return {
        ...p,
        upvotedByMe: nextUp,
        upvotes: Math.max(0, p.upvotes + (nextUp ? 1 : -1)),
      };
    }),
  }));
}

export function toggleQaPin(courses: Course[], postId: string) {
  if (!assertCoursesAdminAccess()) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    qaPosts: prev.qaPosts.map((p) =>
      p.id === postId ? { ...p, pinned: !p.pinned } : p,
    ),
  }));
}

export function toggleQaResolved(courses: Course[], postId: string) {
  if (!assertCoursesAdminAccess()) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    qaPosts: prev.qaPosts.map((p) =>
      p.id === postId ? { ...p, resolved: !p.resolved } : p,
    ),
  }));
}

export function deleteQaPost(courses: Course[], postId: string) {
  if (!assertCoursesAdminAccess()) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    qaPosts: prev.qaPosts.filter((p) => p.id !== postId),
  }));
}

export function toggleQaReplyLike(
  courses: Course[],
  postId: string,
  replyId: string,
) {
  if (!assertCoursesLearnerAccess()) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    qaPosts: prev.qaPosts.map((p) => {
      if (p.id !== postId) return p;
      return {
        ...p,
        replies: p.replies.map((r) => {
          if (r.id !== replyId) return r;
          const next = !r.likedByMe;
          return {
            ...r,
            likedByMe: next,
            likes: Math.max(0, (r.likes ?? 0) + (next ? 1 : -1)),
          };
        }),
      };
    }),
  }));
}

export function addCourseReview(
  courses: Course[],
  review: { courseId: string; author: string; rating: number; comment: string },
) {
  if (!assertCoursesLearnerAccess()) return;
  const cleanComment = sanitizeText(review.comment, COURSE_TEXT_LIMITS.REVIEW);
  if (!cleanComment) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    reviews: [
      {
        id: createUid("rev"),
        courseId: sanitizeId(review.courseId),
        author: sanitizeText(review.author, COURSE_TEXT_LIMITS.INSTRUCTOR, "متعلّم"),
        rating: sanitizeInt(review.rating, 1, 5, 5),
        comment: cleanComment,
        helpfulCount: 0,
        createdAtMs: Date.now(),
      },
      ...prev.reviews.slice(0, 199),
    ],
  }));
}

export function toggleReviewHelpful(courses: Course[], reviewId: string) {
  mutateSuperState(courses, (prev) => ({
    ...prev,
    reviews: prev.reviews.map((r) => {
      if (r.id !== reviewId) return r;
      const next = !r.helpfulByMe;
      return {
        ...r,
        helpfulByMe: next,
        helpfulCount: Math.max(0, r.helpfulCount + (next ? 1 : -1)),
      };
    }),
  }));
}

export function toggleTrackEnrollment(courses: Course[], trackId: string) {
  mutateSuperState(courses, (prev) => ({
    ...prev,
    tracks: prev.tracks.map((t) =>
      t.id === trackId
        ? {
            ...t,
            enrolled: !t.enrolled,
            enrolledCount: t.enrolled ? Math.max(0, t.enrolledCount - 1) : t.enrolledCount + 1,
          }
        : t,
    ),
  }));
}

export function toggleLiveSessionBooking(courses: Course[], sessionId: string) {
  mutateSuperState(courses, (prev) => ({
    ...prev,
    liveSessions: prev.liveSessions.map((s) => {
      if (s.id !== sessionId) return s;
      const nextBooked = !s.booked;
      return {
        ...s,
        booked: nextBooked,
        reminderOn: nextBooked ? true : s.reminderOn,
        seatsTaken: Math.min(
          s.seatsTotal,
          Math.max(0, s.seatsTaken + (nextBooked ? 1 : -1)),
        ),
      };
    }),
  }));
}

export function toggleLiveSessionReminder(courses: Course[], sessionId: string) {
  mutateSuperState(courses, (prev) => ({
    ...prev,
    liveSessions: prev.liveSessions.map((s) =>
      s.id === sessionId ? { ...s, reminderOn: !s.reminderOn } : s,
    ),
  }));
}

export function createStudyPlaylist(courses: Course[], name: string) {
  if (!assertCoursesLearnerAccess()) return;
  const clean = sanitizeText(name, COURSE_TEXT_LIMITS.PLAYLIST_NAME);
  if (!clean) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    playlists: [
      { id: createUid("pl"), name: clean, lessonKeys: [], createdAtMs: Date.now() },
      ...prev.playlists.slice(0, 49),
    ],
  }));
}

export function deleteStudyPlaylist(courses: Course[], playlistId: string) {
  if (!assertCoursesLearnerAccess()) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    playlists: prev.playlists.filter((p) => p.id !== playlistId),
  }));
}

export function toggleLessonInPlaylist(
  courses: Course[],
  playlistId: string,
  lessonKey: string,
) {
  if (!assertCoursesLearnerAccess()) return;
  const cleanKey = sanitizeCourseLessonKey(lessonKey);
  if (!cleanKey) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    playlists: prev.playlists.map((p) => {
      if (p.id !== playlistId) return p;
      const has = p.lessonKeys.includes(cleanKey);
      return {
        ...p,
        lessonKeys: has
          ? p.lessonKeys.filter((k) => k !== cleanKey)
          : [cleanKey, ...p.lessonKeys].slice(0, 200),
      };
    }),
  }));
}

export function addCourseCoupon(
  courses: Course[],
  coupon: { code: string; discountPercent: number; maxUses: number; expiresLabel: string },
) {
  if (!assertCoursesAdminAccess()) return;
  const code = sanitizeText(coupon.code, COURSE_TEXT_LIMITS.COUPON_CODE)
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");
  if (!code) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    coupons: [
      {
        id: createUid("cpn"),
        code,
        discountPercent: sanitizeInt(coupon.discountPercent, 5, 90, 10),
        usedCount: 0,
        maxUses: sanitizeInt(coupon.maxUses, 1, 1_000_000, 100),
        active: true,
        expiresLabel: sanitizeText(coupon.expiresLabel, 60, "مفتوح حالياً"),
      },
      ...prev.coupons.slice(0, 59),
    ],
  }));
}

export function toggleCourseCoupon(courses: Course[], couponId: string) {
  if (!assertCoursesAdminAccess()) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    coupons: prev.coupons.map((c) =>
      c.id === couponId ? { ...c, active: !c.active } : c,
    ),
  }));
}

export function deleteCourseCoupon(courses: Course[], couponId: string) {
  if (!assertCoursesAdminAccess()) return;
  mutateSuperState(courses, (prev) => ({
    ...prev,
    coupons: prev.coupons.filter((c) => c.id !== couponId),
  }));
}

export function addWeeklyTask(
  courses: Course[],
  task: { dayIndex: number; title: string; minutes: number },
) {
  mutateSuperState(courses, (prev) => ({
    ...prev,
    weeklyTasks: [
      ...prev.weeklyTasks,
      {
        id: createUid("wt"),
        dayIndex: Math.max(0, Math.min(6, task.dayIndex)),
        title: task.title.trim(),
        minutes: Math.max(5, Math.min(180, Math.round(task.minutes))),
        done: false,
      },
    ],
  }));
}

export function toggleWeeklyTask(courses: Course[], taskId: string) {
  mutateSuperState(courses, (prev) => ({
    ...prev,
    weeklyTasks: prev.weeklyTasks.map((t) =>
      t.id === taskId ? { ...t, done: !t.done } : t,
    ),
  }));
}

export function deleteWeeklyTask(courses: Course[], taskId: string) {
  mutateSuperState(courses, (prev) => ({
    ...prev,
    weeklyTasks: prev.weeklyTasks.filter((t) => t.id !== taskId),
  }));
}

export function updateDailyStudyTarget(courses: Course[], minutes: number) {
  mutateSuperState(courses, (prev) => ({
    ...prev,
    studyGoal: {
      ...prev.studyGoal,
      dailyMinutesTarget: Math.max(10, Math.min(180, Math.round(minutes))),
    },
  }));
}

export function logPomodoroMinutes(courses: Course[], minutes: number) {
  mutateSuperState(courses, (prev) => ({
    ...prev,
    studyGoal: {
      ...prev.studyGoal,
      minutesToday: prev.studyGoal.minutesToday + minutes,
      pomodoroSessionsCompleted: prev.studyGoal.pomodoroSessionsCompleted + 1,
      weeklyMinutes: prev.studyGoal.weeklyMinutes.map((m, i, arr) =>
        i === arr.length - 1 ? m + minutes : m,
      ),
    },
  }));
}

export function issueCourseCertificate(
  courses: Course[],
  payload: {
    courseId: string;
    courseTitle: string;
    instructor: string;
    studentName: string;
    quizPercent?: number;
  },
): IssuedCertificate | null {
  if (!assertCoursesLearnerAccess()) return null;
  const cleanCourseId = sanitizeId(payload.courseId);
  if (!cleanCourseId) return null;

  const prev = readSuperState(courses);
  const existing = prev.certificates.find((c) => c.courseId === cleanCourseId);
  if (existing) return existing;

  const targetCourse = courses.find((c) => c.id === cleanCourseId);
  if (!targetCourse) return null;
  const stats = computeCourseStats(targetCourse, getCourseProgress(cleanCourseId));
  if (stats.totalLessons === 0 || stats.percent < 100) return null;

  const serial = `NFA-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const cert: IssuedCertificate = {
    id: createUid("cert"),
    serial,
    courseId: cleanCourseId,
    courseTitle: sanitizeText(payload.courseTitle, COURSE_TEXT_LIMITS.TITLE, targetCourse.title),
    instructor: sanitizeText(payload.instructor, COURSE_TEXT_LIMITS.INSTRUCTOR, targetCourse.instructor),
    studentName: sanitizeText(payload.studentName, COURSE_TEXT_LIMITS.INSTRUCTOR, "متعلّم نيرفا"),
    issuedAtMs: Date.now(),
    quizPercent:
      payload.quizPercent !== undefined ? sanitizeInt(payload.quizPercent, 0, 100, 0) : undefined,
  };
  writeSuperState({
    ...prev,
    certificates: [cert, ...prev.certificates.slice(0, 99)],
  });
  return cert;
}
