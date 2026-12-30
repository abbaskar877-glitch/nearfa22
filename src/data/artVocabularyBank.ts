import type { MuseumStageDef, VerifiedHotspot } from "./roomBuilderData";
import {
  ALPHABET_BOARD,
  BEGINNER_WORD_BANK,
  LEVEL_ZERO_LESSONS,
} from "../lib/levelZeroData";
import {
  localizeAlphabetBoard,
  localizeBeginnerWordBank,
  localizeLevelZeroLessons,
} from "../lib/langClient";

export interface PieceLearningEntry {
  word: string;
  arabic: string;
  ipa: string;
  /** True when matched directly to a hand-verified visible landmark on Stages 1–10 */
  isVerifiedObject: boolean;
}

export interface CoreVocabItem {
  word: string;
  arabic: string;
  ipa: string;
}

/**
 * 260 genuinely valuable, high-utility real-world English words
 * (mindset, communication, daily life, decision-making, work, travel, fluency & clarity).
 * Zero color names, zero filler labels, zero duplicates.
 * Every painting selects 100 unique words from this bank (with verified landmarks pinned on Stages 1–10).
 */
export const REAL_VOCAB_BANK: readonly CoreVocabItem[] = [
  // Communication & Expression (35)
  { word: "Articulate", arabic: "يُعبّر بوضوح وطلاقة", ipa: "/ɑːˈtɪkjʊlət/" },
  { word: "Clarity", arabic: "وضوح الفكرة", ipa: "/ˈklærəti/" },
  { word: "Persuade", arabic: "يُقنع", ipa: "/pəˈsweɪd/" },
  { word: "Negotiate", arabic: "يتفاوض", ipa: "/nɪˈɡəʊʃieɪt/" },
  { word: "Emphasize", arabic: "يُؤكّد على", ipa: "/ˈemfəsaɪz/" },
  { word: "Summarize", arabic: "يُلخّص", ipa: "/ˈsʌməraɪz/" },
  { word: "Elaborate", arabic: "يشرح بتفصيل", ipa: "/ɪˈlæbəreɪt/" },
  { word: "Convince", arabic: "يُقنع بالحجة", ipa: "/kənˈvɪns/" },
  { word: "Acknowledge", arabic: "يعترف بـ / يقدّر", ipa: "/əkˈnɒlɪdʒ/" },
  { word: "Interpret", arabic: "يفسّر / يترجم المعنى", ipa: "/ɪnˈtɜːprət/" },
  { word: "Convey", arabic: "ينقل فكرة أو شعوراً", ipa: "/kənˈveɪ/" },
  { word: "Clarify", arabic: "يوضّح اللبس", ipa: "/ˈklærəfaɪ/" },
  { word: "Dialogue", arabic: "حوار بنّاء", ipa: "/ˈdaɪəlɒɡ/" },
  { word: "Feedback", arabic: "ملاحظات وتقييم", ipa: "/ˈfiːdbæk/" },
  { word: "Fluency", arabic: "طلاقة لغوية", ipa: "/ˈfluːənsi/" },
  { word: "Concise", arabic: "موجز ووافٍ", ipa: "/kənˈsaɪs/" },
  { word: "Eloquent", arabic: "فصيح وبليغ", ipa: "/ˈeləkwənt/" },
  { word: "Debate", arabic: "نقاش منهجي", ipa: "/dɪˈbeɪt/" },
  { word: "Argument", arabic: "حجة / دليل", ipa: "/ˈɑːɡjʊmənt/" },
  { word: "Perspective", arabic: "وجهة نظر", ipa: "/pəˈspektɪv/" },
  { word: "Context", arabic: "سياق الكلام", ipa: "/ˈkɒntekst/" },
  { word: "Imply", arabic: "يُلمّح إلى", ipa: "/ɪmˈplaɪ/" },
  { word: "Confirm", arabic: "يؤكّد صحة أمر", ipa: "/kənˈfɜːm/" },
  { word: "Respond", arabic: "يستجيب / يردّ", ipa: "/rɪˈspɒnd/" },
  { word: "Interrupt", arabic: "يُقاطع", ipa: "/ˌɪntəˈrʌpt/" },
  { word: "Listen", arabic: "ينصت بتركيز", ipa: "/ˈlɪsən/" },
  { word: "Explain", arabic: "يشرح ببساطة", ipa: "/ɪkˈspleɪn/" },
  { word: "Promise", arabic: "يَعِد / وعد", ipa: "/ˈprɒmɪs/" },
  { word: "Recommend", arabic: "يوصي بـ", ipa: "/ˌrekəˈmend/" },
  { word: "Mention", arabic: "يذكر بإيجاز", ipa: "/ˈmenʃən/" },
  { word: "Announce", arabic: "يُعلن رسمياً", ipa: "/əˈnaʊns/" },
  { word: "Discuss", arabic: "يناقش", ipa: "/dɪˈskʌs/" },
  { word: "Inquire", arabic: "يستفسر", ipa: "/ɪnˈkwaɪə/" },
  { word: "Compliment", arabic: "يمدح بلباقة", ipa: "/ˈkɒmplɪmənt/" },
  { word: "Apologize", arabic: "يعتذر بصدق", ipa: "/əˈpɒlədʒaɪz/" },

  // Character, Mindset & Growth (40)
  { word: "Resilient", arabic: "مرن وقادر على التعافي", ipa: "/rɪˈzɪliənt/" },
  { word: "Integrity", arabic: "نزاهة وصدق المبدأ", ipa: "/ɪnˈteɡrəti/" },
  { word: "Discipline", arabic: "انضباط ذاتي", ipa: "/ˈdɪsəplɪn/" },
  { word: "Patience", arabic: "صبر وثبات", ipa: "/ˈpeɪʃəns/" },
  { word: "Courage", arabic: "شجاعة", ipa: "/ˈkʌrɪdʒ/" },
  { word: "Humility", arabic: "تواضع", ipa: "/hjuːˈmɪləti/" },
  { word: "Gratitude", arabic: "امتنان وتقدير", ipa: "/ˈɡrætɪtjuːd/" },
  { word: "Empathy", arabic: "تعاطف وتفهّم", ipa: "/ˈempəθi/" },
  { word: "Wisdom", arabic: "حكمة وبصيرة", ipa: "/ˈwɪzdəm/" },
  { word: "Curiosity", arabic: "فضول وشغف بالتعلم", ipa: "/ˌkjʊəriˈɒsəti/" },
  { word: "Ambition", arabic: "طموح عالٍ", ipa: "/æmˈbɪʃən/" },
  { word: "Persistence", arabic: "إصرار ومثابرة", ipa: "/pəˈsɪstəns/" },
  { word: "Confidence", arabic: "ثقة بالنفس", ipa: "/ˈkɒnfɪdəns/" },
  { word: "Mindset", arabic: "عقلية / طريقة تفكير", ipa: "/ˈmaɪndset/" },
  { word: "Consistent", arabic: "مستمر وثابت", ipa: "/kənˈsɪstənt/" },
  { word: "Authentic", arabic: "أصيل وحقيقي", ipa: "/ɔːˈθentɪk/" },
  { word: "Adaptable", arabic: "قابل للتكيّف", ipa: "/əˈdæptəbəl/" },
  { word: "Dedicated", arabic: "مخلص ومتفانٍ", ipa: "/ˈdedɪkeɪtɪd/" },
  { word: "Reliable", arabic: "موثوق ويُعتمد عليه", ipa: "/rɪˈlaɪəbəl/" },
  { word: "Generous", arabic: "كريم ومعطاء", ipa: "/ˈdʒenərəs/" },
  { word: "Honest", arabic: "صادق وأمين", ipa: "/ˈɒnɪst/" },
  { word: "Decisive", arabic: "حاسم في قراراته", ipa: "/dɪˈsaɪsɪv/" },
  { word: "Resourceful", arabic: "بارع في إيجاد الحلول", ipa: "/rɪˈzɔːsfəl/" },
  { word: "Diligent", arabic: "مجتهد ودقيق", ipa: "/ˈdɪlɪdʒənt/" },
  { word: "Thoughtful", arabic: "عميق ومراعٍ للآخرين", ipa: "/ˈθɔːtfəl/" },
  { word: "Objective", arabic: "موضوعي ومنصف", ipa: "/əbˈdʒektɪv/" },
  { word: "Optimistic", arabic: "متفائل", ipa: "/ˌɒptɪˈmɪstɪk/" },
  { word: "Humble", arabic: "متواضع", ipa: "/ˈhʌmbəl/" },
  { word: "Respect", arabic: "احترام متبادل", ipa: "/rɪˈspekt/" },
  { word: "Trustworthy", arabic: "جدير بالثقة", ipa: "/ˈtrʌstwɜːði/" },
  { word: "Purpose", arabic: "هدف وغاية", ipa: "/ˈpɜːpəs/" },
  { word: "Passion", arabic: "شغف حقيقي", ipa: "/ˈpæʃən/" },
  { word: "Self-control", arabic: "ضبط النفس", ipa: "/ˌself kənˈtrəʊl/" },
  { word: "Awareness", arabic: "وعي وإدراك", ipa: "/əˈweənəs/" },
  { word: "Character", arabic: "أخلاق وشخصية", ipa: "/ˈkærəktə/" },
  { word: "Dignity", arabic: "كرامة ووقار", ipa: "/ˈdɪɡnəti/" },
  { word: "Compassion", arabic: "رحمة وعطف", ipa: "/kəmˈpæʃən/" },
  { word: "Stability", arabic: "استقرار وتوازن", ipa: "/stəˈbɪləti/" },
  { word: "Growth", arabic: "نمو وتطوّر", ipa: "/ɡrəʊθ/" },
  { word: "Maturity", arabic: "نضج فكري", ipa: "/məˈtjʊərəti/" },

  // Thinking, Strategy & Learning (40)
  { word: "Analyze", arabic: "يحلّل بعمق", ipa: "/ˈænəlaɪz/" },
  { word: "Evaluate", arabic: "يُقيّم بموضوعية", ipa: "/ɪˈvæljueɪt/" },
  { word: "Prioritize", arabic: "يرتّب الأولويات", ipa: "/praɪˈɒrətaɪz/" },
  { word: "Anticipate", arabic: "يتوقّع مسبقاً", ipa: "/ænˈtɪsɪpeɪt/" },
  { word: "Comprehend", arabic: "يستوعب بالكامل", ipa: "/ˌkɒmprɪˈhend/" },
  { word: "Concentrate", arabic: "يركّز انتباهه", ipa: "/ˈkɒnsəntreɪt/" },
  { word: "Distinguish", arabic: "يميّز الفرق بين", ipa: "/dɪˈstɪŋɡwɪʃ/" },
  { word: "Recognize", arabic: "يدرك / يتعرّف على", ipa: "/ˈrekəɡnaɪz/" },
  { word: "Overcome", arabic: "يتغلّب على", ipa: "/ˌəʊvəˈkʌm/" },
  { word: "Determine", arabic: "يحدّد / يعزم على", ipa: "/dɪˈtɜːmɪn/" },
  { word: "Consider", arabic: "يأخذ بعين الاعتبار", ipa: "/kənˈsɪdə/" },
  { word: "Compare", arabic: "يقارن بين", ipa: "/kəmˈpeə/" },
  { word: "Conclude", arabic: "يستنتج", ipa: "/kənˈkluːd/" },
  { word: "Observe", arabic: "يلاحظ بدقة", ipa: "/əbˈzɜːv/" },
  { word: "Investigate", arabic: "يتحقّق ويبحث", ipa: "/ɪnˈvestɪɡeɪt/" },
  { word: "Discover", arabic: "يكتشف", ipa: "/dɪˈskʌvə/" },
  { word: "Solution", arabic: "حلّ عملي", ipa: "/səˈluːʃən/" },
  { word: "Evidence", arabic: "دليل وبرهان", ipa: "/ˈevɪdəns/" },
  { word: "Principle", arabic: "مبدأ أساسي", ipa: "/ˈprɪnsəpəl/" },
  { word: "Concept", arabic: "مفهوم", ipa: "/ˈkɒnsept/" },
  { word: "Insight", arabic: "رؤية عميقة", ipa: "/ˈɪnsaɪt/" },
  { word: "Logic", arabic: "منطق سليم", ipa: "/ˈlɒdʒɪk/" },
  { word: "Judgment", arabic: "حُكم صائب", ipa: "/ˈdʒʌdʒmənt/" },
  { word: "Assumption", arabic: "افتراض", ipa: "/əˈsʌmpʃən/" },
  { word: "Alternative", arabic: "بديل متاح", ipa: "/ɔːlˈtɜːnətɪv/" },
  { word: "Strategy", arabic: "استراتيجية وخطة", ipa: "/ˈstrætədʒi/" },
  { word: "Approach", arabic: "منهج / أسلوب", ipa: "/əˈprəʊtʃ/" },
  { word: "Method", arabic: "طريقة منظّمة", ipa: "/ˈmeθəd/" },
  { word: "Knowledge", arabic: "معرفة وعلم", ipa: "/ˈnɒlɪdʒ/" },
  { word: "Skill", arabic: "مهارة عملية", ipa: "/skɪl/" },
  { word: "Experience", arabic: "خبرة وتجربة", ipa: "/ɪkˈspɪəriəns/" },
  { word: "Memory", arabic: "ذاكرة", ipa: "/ˈmeməri/" },
  { word: "Focus", arabic: "تركيز عميق", ipa: "/ˈfəʊkəs/" },
  { word: "Reflection", arabic: "تأمّل ومراجعة ذاتية", ipa: "/rɪˈflekʃən/" },
  { word: "Curriculum", arabic: "منهج دراسي", ipa: "/kəˈrɪkjʊləm/" },
  { word: "Practice", arabic: "ممارسة مستمرة", ipa: "/ˈpræktɪs/" },
  { word: "Mastery", arabic: "إتقان كامل", ipa: "/ˈmɑːstəri/" },
  { word: "Habit", arabic: "عادة يومية", ipa: "/ˈhæbɪt/" },
  { word: "Routine", arabic: "روتين منظّم", ipa: "/ruːˈtiːn/" },
  { word: "Progress", arabic: "تقدّم ملموس", ipa: "/ˈprəʊɡres/" },

  // Action, Work & Achievement (45)
  { word: "Accomplish", arabic: "يُنجز بنجاح", ipa: "/əˈkʌmplɪʃ/" },
  { word: "Achieve", arabic: "يحقق هدفاً", ipa: "/əˈtʃiːv/" },
  { word: "Collaborate", arabic: "يتعاون كفريق", ipa: "/kəˈlæbəreɪt/" },
  { word: "Coordinate", arabic: "ينسّق الأعمال", ipa: "/kəʊˈɔːdɪneɪt/" },
  { word: "Contribute", arabic: "يساهم في", ipa: "/kənˈtrɪbjuːt/" },
  { word: "Organize", arabic: "ينظّم ويرتّب", ipa: "/ˈɔːɡənaɪz/" },
  { word: "Implement", arabic: "ينفّذ على أرض الواقع", ipa: "/ˈɪmplɪment/" },
  { word: "Establish", arabic: "يؤسّس ويبني", ipa: "/ɪˈstæblɪʃ/" },
  { word: "Maintain", arabic: "يحافظ على", ipa: "/meɪnˈteɪn/" },
  { word: "Improve", arabic: "يحسّن ويطوّر", ipa: "/ɪmˈpruːv/" },
  { word: "Commit", arabic: "يلتزم بـ", ipa: "/kəˈmɪt/" },
  { word: "Demonstrate", arabic: "يُثبت ويوضّح عملياً", ipa: "/ˈdemənstreɪt/" },
  { word: "Delegate", arabic: "يفوّض المهام", ipa: "/ˈdelɪɡeɪt/" },
  { word: "Manage", arabic: "يدير بفاعلية", ipa: "/ˈmænɪdʒ/" },
  { word: "Resolve", arabic: "يحلّ مشكلة جذرياً", ipa: "/rɪˈzɒlv/" },
  { word: "Deliver", arabic: "يسلّم بالوقت المحدد", ipa: "/dɪˈlɪvə/" },
  { word: "Expand", arabic: "يوسّع النطاق", ipa: "/ɪkˈspænd/" },
  { word: "Strengthen", arabic: "يقوّي ويعزّز", ipa: "/ˈstreŋθən/" },
  { word: "Simplify", arabic: "يبسّط الأمور", ipa: "/ˈsɪmplɪfaɪ/" },
  { word: "Verify", arabic: "يتحقّق من الصحة", ipa: "/ˈverɪfaɪ/" },
  { word: "Momentum", arabic: "زخم ودافع مستمر", ipa: "/məˈmentəm/" },
  { word: "Breakthrough", arabic: "إنجاز نوعي", ipa: "/ˈbreɪkθruː/" },
  { word: "Opportunity", arabic: "فرصة ثمينة", ipa: "/ˌɒpəˈtjuːnəti/" },
  { word: "Challenge", arabic: "تحدٍّ", ipa: "/ˈtʃælɪndʒ/" },
  { word: "Responsibility", arabic: "مسؤولية", ipa: "/rɪˌspɒnsəˈbɪləti/" },
  { word: "Commitment", arabic: "التزام ثابت", ipa: "/kəˈmɪtmənt/" },
  { word: "Initiative", arabic: "مبادرة", ipa: "/ɪˈnɪʃətɪv/" },
  { word: "Leadership", arabic: "قيادة", ipa: "/ˈliːdəʃɪp/" },
  { word: "Efficiency", arabic: "كفاءة في الأداء", ipa: "/ɪˈfɪʃənsi/" },
  { word: "Quality", arabic: "جودة عالية", ipa: "/ˈkwɒləti/" },
  { word: "Precision", arabic: "دقة متناهية", ipa: "/prɪˈsɪʒən/" },
  { word: "Outcome", arabic: "نتيجة نهائية", ipa: "/ˈaʊtkʌm/" },
  { word: "Impact", arabic: "أثر ملموس", ipa: "/ˈɪmpækt/" },
  { word: "Contribution", arabic: "مساهمة قيّمة", ipa: "/ˌkɒntrɪˈbjuːʃən/" },
  { word: "Deadline", arabic: "موعد نهائي", ipa: "/ˈdedlaɪn/" },
  { word: "Schedule", arabic: "جدول زمني", ipa: "/ˈʃedjuːl/" },
  { word: "Budget", arabic: "ميزانية", ipa: "/ˈbʌdʒɪt/" },
  { word: "Agreement", arabic: "اتفاق", ipa: "/əˈɡriːmənt/" },
  { word: "Decision", arabic: "قرار", ipa: "/dɪˈsɪʒən/" },
  { word: "Project", arabic: "مشروع", ipa: "/ˈprɒdʒekt/" },
  { word: "Resource", arabic: "مَورد متاح", ipa: "/rɪˈzɔːs/" },
  { word: "Milestone", arabic: "محطة إنجاز مهمة", ipa: "/ˈmaɪlstəʊn/" },
  { word: "Career", arabic: "مسيرة مهنية", ipa: "/kəˈrɪə/" },
  { word: "Success", arabic: "نجاح", ipa: "/səkˈses/" },
  { word: "Effort", arabic: "جهد ومثابرة", ipa: "/ˈefət/" },

  // Everyday High-Value Nouns & Concepts (50)
  { word: "Balance", arabic: "توازن", ipa: "/ˈbæləns/" },
  { word: "Freedom", arabic: "حرية", ipa: "/ˈfriːdəm/" },
  { word: "Security", arabic: "أمان واستقرار", ipa: "/sɪˈkjʊərəti/" },
  { word: "Community", arabic: "مجتمع مترابط", ipa: "/kəˈmjuːnəti/" },
  { word: "Friendship", arabic: "صداقة حقيقية", ipa: "/ˈfrendʃɪp/" },
  { word: "Support", arabic: "دعم ومساندة", ipa: "/səˈpɔːt/" },
  { word: "Influence", arabic: "تأثير", ipa: "/ˈɪnfluəns/" },
  { word: "Reputation", arabic: "سمعة طيبة", ipa: "/ˌrepjʊˈteɪʃən/" },
  { word: "Tradition", arabic: "تقاليد متوارثة", ipa: "/trəˈdɪʃən/" },
  { word: "Culture", arabic: "ثقافة", ipa: "/ˈkʌltʃə/" },
  { word: "Heritage", arabic: "تراث", ipa: "/ˈherɪtɪdʒ/" },
  { word: "Environment", arabic: "بيئة محيطة", ipa: "/ɪnˈvaɪrənmənt/" },
  { word: "Journey", arabic: "رحلة", ipa: "/ˈdʒɜːni/" },
  { word: "Destination", arabic: "وجهة مقصودة", ipa: "/ˌdestɪˈneɪʃən/" },
  { word: "Adventure", arabic: "مغامرة", ipa: "/ədˈventʃə/" },
  { word: "Direction", arabic: "اتجاه", ipa: "/daɪˈrekʃən/" },
  { word: "Horizon", arabic: "أفق واسع", ipa: "/həˈraɪzən/" },
  { word: "Shelter", arabic: "مأوى آمن", ipa: "/ˈʃeltə/" },
  { word: "Comfort", arabic: "راحة واطمئنان", ipa: "/ˈkʌmfət/" },
  { word: "Health", arabic: "صحة وعافية", ipa: "/helθ/" },
  { word: "Energy", arabic: "طاقة وحيوية", ipa: "/ˈenədʒi/" },
  { word: "Strength", arabic: "قوة", ipa: "/streŋθ/" },
  { word: "Silence", arabic: "صمت هادئ", ipa: "/ˈsaɪləns/" },
  { word: "Harmony", arabic: "انسجام", ipa: "/ˈhɑːməni/" },
  { word: "Justice", arabic: "عدل وإنصاف", ipa: "/ˈdʒʌstɪs/" },
  { word: "Truth", arabic: "حقيقة", ipa: "/truːθ/" },
  { word: "Value", arabic: "قيمة حقيقية", ipa: "/ˈvæljuː/" },
  { word: "Choice", arabic: "اختيار", ipa: "/tʃɔɪs/" },
  { word: "Reason", arabic: "سبب منطقي", ipa: "/ˈriːzən/" },
  { word: "Benefit", arabic: "فائدة ومنفعة", ipa: "/ˈbenɪfɪt/" },
  { word: "Advantage", arabic: "ميزة", ipa: "/ədˈvɑːntɪdʒ/" },
  { word: "Barrier", arabic: "عائق أو حاجز", ipa: "/ˈbæriə/" },
  { word: "Lesson", arabic: "درس وعبرة", ipa: "/ˈlesən/" },
  { word: "Difference", arabic: "اختلاف", ipa: "/ˈdɪfərəns/" },
  { word: "Connection", arabic: "صلة وترابط", ipa: "/kəˈnekʃən/" },
  { word: "Safety", arabic: "سلامة", ipa: "/ˈseɪfti/" },
  { word: "Weather", arabic: "طقس", ipa: "/ˈweðə/" },
  { word: "Season", arabic: "موسم / فصل", ipa: "/ˈsiːzən/" },
  { word: "Future", arabic: "مستقبل", ipa: "/ˈfjuːtʃə/" },
  { word: "History", arabic: "تاريخ", ipa: "/ˈhɪstəri/" },
  { word: "Moment", arabic: "لحظة", ipa: "/ˈməʊmənt/" },
  { word: "Century", arabic: "قرن (100 عام)", ipa: "/ˈsentʃəri/" },
  { word: "Neighbor", arabic: "جار", ipa: "/ˈneɪbə/" },
  { word: "Citizen", arabic: "مواطن", ipa: "/ˈsɪtɪzən/" },
  { word: "Visitor", arabic: "زائر", ipa: "/ˈvɪzɪtə/" },
  { word: "Library", arabic: "مكتبة", ipa: "/ˈlaɪbrəri/" },
  { word: "Bridge", arabic: "جسر يربط ضفتين", ipa: "/brɪdʒ/" },
  { word: "Harbor", arabic: "ميناء آمن", ipa: "/ˈhɑːbə/" },
  { word: "Village", arabic: "قرية", ipa: "/ˈvɪlɪdʒ/" },
  { word: "Valley", arabic: "وادي", ipa: "/ˈvæli/" },

  // Strong, Practical Adjectives (50)
  { word: "Essential", arabic: "أساسي وضروري", ipa: "/ɪˈsenʃəl/" },
  { word: "Crucial", arabic: "حاسم ومهم جداً", ipa: "/ˈkruːʃəl/" },
  { word: "Practical", arabic: "عملي وواقعي", ipa: "/ˈpræktɪkəl/" },
  { word: "Effective", arabic: "فعّال ومؤثر", ipa: "/ɪˈfektɪv/" },
  { word: "Valuable", arabic: "قيّم وثمين", ipa: "/ˈvæljʊəbəl/" },
  { word: "Significant", arabic: "مهم وبارز", ipa: "/sɪɡˈnɪfɪkənt/" },
  { word: "Accurate", arabic: "دقيق وصحيح", ipa: "/ˈækjʊrət/" },
  { word: "Relevant", arabic: "ذو صلة بالموضوع", ipa: "/ˈreləvənt/" },
  { word: "Genuine", arabic: "صادق وأصيل", ipa: "/ˈdʒenjuɪn/" },
  { word: "Memorable", arabic: "لا يُنسى", ipa: "/ˈmemərəbəl/" },
  { word: "Remarkable", arabic: "لافت واستثنائي", ipa: "/rɪˈmɑːkəbəl/" },
  { word: "Extraordinary", arabic: "فوق العادة", ipa: "/ɪkˈstrɔːdɪnəri/" },
  { word: "Capable", arabic: "قادر ومتمكّن", ipa: "/ˈkeɪpəbəl/" },
  { word: "Independent", arabic: "مستقل بذاته", ipa: "/ˌɪndɪˈpendənt/" },
  { word: "Flexible", arabic: "مرن وسهل التكيّف", ipa: "/ˈfleksəbəl/" },
  { word: "Responsible", arabic: "مسؤول", ipa: "/rɪˈspɒnsəbəl/" },
  { word: "Grateful", arabic: "ممتنّ وشاكر", ipa: "/ˈɡreɪtfəl/" },
  { word: "Polite", arabic: "مهذّب ولطيف", ipa: "/pəˈlaɪt/" },
  { word: "Considerate", arabic: "مراعٍ لمشاعر الآخرين", ipa: "/kənˈsɪdərət/" },
  { word: "Courteous", arabic: "لبق ومحترم", ipa: "/ˈkɜːtiəs/" },
  { word: "Reasonable", arabic: "معقول ومنطقي", ipa: "/ˈriːzənəbəl/" },
  { word: "Available", arabic: "متاح", ipa: "/əˈveɪləbəl/" },
  { word: "Convenient", arabic: "مناسب ومريح", ipa: "/kənˈviːniənt/" },
  { word: "Necessary", arabic: "لازم وضروري", ipa: "/ˈnesəsəri/" },
  { word: "Urgent", arabic: "عاجل", ipa: "/ˈɜːdʒənt/" },
  { word: "Temporary", arabic: "مؤقّت", ipa: "/ˈtempərəri/" },
  { word: "Permanent", arabic: "دائم", ipa: "/ˈpɜːmənənt/" },
  { word: "Ancient", arabic: "قديم جداً / عريق", ipa: "/ˈeɪnʃənt/" },
  { word: "Modern", arabic: "حديث وعصري", ipa: "/ˈmɒdən/" },
  { word: "Peaceful", arabic: "سلمي وهادئ", ipa: "/ˈpiːsfəl/" },
  { word: "Quiet", arabic: "ساكن وهادئ", ipa: "/ˈkwaɪət/" },
  { word: "Simple", arabic: "بسيط وواضح", ipa: "/ˈsɪmpəl/" },
  { word: "Complex", arabic: "معقّد ومتشابك", ipa: "/ˈkɒmpleks/" },
  { word: "Familiar", arabic: "مألوف", ipa: "/fəˈmɪliə/" },
  { word: "Unique", arabic: "فريد من نوعه", ipa: "/juːˈniːk/" },
  { word: "Common", arabic: "شائع ومنتشر", ipa: "/ˈkɒmən/" },
  { word: "Rare", arabic: "نادر", ipa: "/reə/" },
  { word: "Serious", arabic: "جادّ", ipa: "/ˈsɪəriəs/" },
  { word: "Fair", arabic: "عادل ومنصف", ipa: "/feə/" },
  { word: "Clear", arabic: "واضح", ipa: "/klɪə/" },
  { word: "Brave", arabic: "شجاع ومقدام", ipa: "/breɪv/" },
  { word: "Calm", arabic: "هادئ الأعصاب", ipa: "/kɑːm/" },
  { word: "Wise", arabic: "حكيم", ipa: "/waɪz/" },
  { word: "Eager", arabic: "متحمّس ومشتاق", ipa: "/ˈiːɡə/" },
  { word: "Proud", arabic: "فخور", ipa: "/praʊd/" },
  { word: "Loyal", arabic: "وفيّ ومخلص", ipa: "/ˈlɔɪəl/" },
  { word: "Safe", arabic: "آمن", ipa: "/seɪf/" },
  { word: "Healthy", arabic: "صحّي", ipa: "/ˈhelθi/" },
  { word: "Balanced", arabic: "متوازن", ipa: "/ˈbælənst/" },
  { word: "Worthy", arabic: "جدير ومستحق", ipa: "/ˈwɜːði/" },
];

/** Concise IPA map for the 150 hand-verified landmark words on Stages 1–10 */
const HOTSPOT_IPA: Record<string, string> = {
  "Crescent Moon": "/ˈkresənt muːn/",
  "Cypress Tree": "/ˈsaɪprəs triː/",
  "Church Steeple": "/tʃɜːtʃ ˈstiːpəl/",
  "Central Swirl": "/ˈsentrəl swɜːl/",
  "Bright Star": "/braɪt stɑː/",
  "Lower Halo": "/ˈləʊə ˈheɪləʊ/",
  "Top Star": "/tɒp stɑː/",
  "Village Houses": "/ˈvɪlɪdʒ ˈhaʊzɪz/",
  "Lit Window": "/lɪt ˈwɪndəʊ/",
  "Dark Mountain": "/dɑːk ˈmaʊntɪn/",
  "Blue Hills": "/bluː hɪlz/",
  "Right Swirl": "/raɪt swɜːl/",
  "Olive Trees": "/ˈɒlɪv triːz/",
  "Small Bush": "/smɔːl bʊʃ/",
  "Night Horizon": "/naɪt həˈraɪzən/",
  "Mount Fuji": "/maʊnt ˈfuːdʒi/",
  "Giant Crest": "/ˈdʒaɪənt krest/",
  "Sea Spray": "/siː spreɪ/",
  "Foam Claws": "/fəʊm klɔːz/",
  "Title Seal": "/ˈtaɪtəl siːl/",
  "Signature": "/ˈsɪɡnətʃə/",
  "Left Boat": "/left bəʊt/",
  "Middle Boat": "/ˈmɪdəl bəʊt/",
  "Front Boat": "/frʌnt bəʊt/",
  "Rowers": "/ˈrəʊəz/",
  "Deep Blue": "/diːp bluː/",
  "Front Wave": "/frʌnt weɪv/",
  "Snow Peak": "/snəʊ piːk/",
  "Warm Cloud": "/wɔːm klaʊd/",
  "Right Wave": "/raɪt weɪv/",
  "Pearl Earring": "/pɜːl ˈɪərɪŋ/",
  "Blue Turban": "/bluː ˈtɜːbən/",
  "Yellow Scarf": "/ˈjeləʊ skɑːf/",
  "Hanging Tail": "/ˈhæŋɪŋ teɪl/",
  "Right Eye": "/raɪt aɪ/",
  "Left Eye": "/left aɪ/",
  "Nose": "/nəʊz/",
  "Parted Lips": "/ˈpɑːtɪd lɪps/",
  "Cheek": "/tʃiːk/",
  "Forehead": "/ˈfɔːhed/",
  "White Collar": "/waɪt ˈkɒlə/",
  "Ochre Jacket": "/ˈəʊkə ˈdʒækɪt/",
  "Dark Backdrop": "/dɑːk ˈbækdrɒp/",
  "Shoulder": "/ˈʃəʊldə/",
  "Blue Tip": "/bluː tɪp/",
  "Ceramic Vase": "/səˈræmɪk vɑːz/",
  "Blue Stripe": "/bluː straɪp/",
  "Table Edge": "/ˈteɪbəl edʒ/",
  "Top Bloom": "/tɒp bluːm/",
  "Left Bloom": "/left bluːm/",
  "Drooping Stem": "/ˈdruːpɪŋ stem/",
  "Green Stem": "/ɡriːn stem/",
  "Seed Disk": "/siːd dɪsk/",
  "Golden Petals": "/ˈɡəʊldən ˈpetəlz/",
  "Right Flower": "/raɪt ˈflaʊə/",
  "Green Leaves": "/ɡriːn liːvz/",
  "Bent Flower": "/bent ˈflaʊə/",
  "Yellow Wall": "/ˈjeləʊ wɔːl/",
  "Lower Bloom": "/ˈləʊə bluːm/",
  "Face": "/feɪs/",
  "Open Mouth": "/ˈəʊpən maʊθ/",
  "Hands": "/hændz/",
  "Dark Coat": "/dɑːk kəʊt/",
  "Red Sky": "/red skaɪ/",
  "Orange Swirl": "/ˈɒrɪndʒ swɜːl/",
  "Railing": "/ˈreɪlɪŋ/",
  "Bridge Planks": "/brɪdʒ plæŋks/",
  "Two Figures": "/tuː ˈfɪɡəz/",
  "Fjord Water": "/fjɔːd ˈwɔːtə/",
  "Tiny Boats": "/ˈtaɪni bəʊts/",
  "Blue Hill": "/bluː hɪl/",
  "Yellow Shore": "/ˈjeləʊ ʃɔː/",
  "Lower Rail": "/ˈləʊə reɪl/",
  "Red Margin": "/red ˈmɑːdʒɪn/",
  "Starry Sky": "/ˈstɑːri skaɪ/",
  "Yellow Awning": "/ˈjeləʊ ˈɔːnɪŋ/",
  "Lantern": "/ˈlæntən/",
  "Waiter": "/ˈweɪtə/",
  "Tables": "/ˈteɪbəlz/",
  "Cobblestones": "/ˈkɒbəlstəʊnz/",
  "Green Tree": "/ɡriːn triː/",
  "Dark Alley": "/dɑːk ˈæli/",
  "Couple": "/ˈkʌpəl/",
  "Empty Table": "/ˈempti ˈteɪbəl/",
  "Lit Shop": "/lɪt ʃɒp/",
  "Shutter": "/ˈʃʌtə/",
  "Distant Dome": "/ˈdɪstənt dəʊm/",
  "Front Chair": "/frʌnt tʃeə/",
  "Blue Frame": "/bluː freɪm/",
  "Her Face": "/hɜː feɪs/",
  "His Head": "/hɪz hed/",
  "Leaf Crown": "/liːf kraʊn/",
  "Floral Hair": "/ˈflɔːrəl heə/",
  "Embrace": "/ɪmˈbreɪs/",
  "His Robe": "/hɪz rəʊb/",
  "Black Tiles": "/blæk taɪlz/",
  "Spirals": "/ˈspaɪərəlz/",
  "Her Dress": "/hɜː dres/",
  "Flower Meadow": "/ˈflaʊə ˈmedəʊ/",
  "Her Feet": "/hɜː fiːt/",
  "Gold Leaf": "/ɡəʊld liːf/",
  "Her Arm": "/hɜː ɑːm/",
  "Gold Veil": "/ɡəʊld veɪl/",
  "Arched Bridge": "/ɑːtʃt brɪdʒ/",
  "Willow Tree": "/ˈwɪləʊ triː/",
  "Water Lilies": "/ˈwɔːtə ˈlɪliz/",
  "Pink Lily": "/pɪŋk ˈlɪli/",
  "Reflection": "/rɪˈflekʃən/",
  "Right Bank": "/raɪt bæŋk/",
  "Left Bushes": "/left ˈbʊʃɪz/",
  "Center Post": "/ˈsentə pəʊst/",
  "Pond Water": "/pɒnd ˈwɔːtə/",
  "Sunlight": "/ˈsʌnlaɪt/",
  "Bridge Shade": "/brɪdʒ ʃeɪd/",
  "Lily Pads": "/ˈlɪli pædz/",
  "Foliage": "/ˈfəʊliɪdʒ/",
  "Yellow Bed": "/ˈjeləʊ bed/",
  "Red Blanket": "/red ˈblæŋkɪt/",
  "Pillows": "/ˈpɪləʊz/",
  "Green Window": "/ɡriːn ˈwɪndəʊ/",
  "Back Chair": "/bæk tʃeə/",
  "Washstand": "/ˈwɒʃstænd/",
  "Pitcher": "/ˈpɪtʃə/",
  "Mirror": "/ˈmɪrə/",
  "Towel": "/ˈtaʊəl/",
  "Left Door": "/left dɔː/",
  "Right Door": "/raɪt dɔː/",
  "Portraits": "/ˈpɔːtrəts/",
  "Landscape Art": "/ˈlændskeɪp ɑːt/",
  "Wood Floor": "/wʊd flɔː/",
  "Hair Veil": "/heə veɪl/",
  "Eyes": "/aɪz/",
  "Smile": "/smaɪl/",
  "Chin": "/tʃɪn/",
  "Neck": "/nek/",
  "Winding Road": "/ˈwaɪndɪŋ rəʊd/",
  "Distant Lake": "/ˈdɪstənt leɪk/",
  "Stone Bridge": "/stəʊn brɪdʒ/",
  "Mountains": "/ˈmaʊntɪnz/",
  "Scarf Drape": "/skɑːf dreɪp/",
  "Dress Collar": "/dres ˈkɒlə/",
  "Gold Sleeve": "/ɡəʊld sliːv/",
  "Folded Hands": "/ˈfəʊldɪd hændz/",
};

function seededShuffle<T>(arr: readonly T[], seed: number): T[] {
  const out = [...arr];
  let s = Math.abs(seed * 9301 + 49297);
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const LOCALIZED_POOL_CACHE = new Map<string, CoreVocabItem[]>();

function normalizeLangCode(lang?: string): string {
  const clean = (lang || "en").trim().toLowerCase();
  return clean || "en";
}

function getLocalizedVocabPool(lang: string): CoreVocabItem[] {
  const key = normalizeLangCode(lang);
  const cached = LOCALIZED_POOL_CACHE.get(key);
  if (cached) return cached;

  const seen = new Set<string>();
  const primary: CoreVocabItem[] = [];
  const colorFallback: CoreVocabItem[] = [];

  const pushUnique = (
    targetList: CoreVocabItem[],
    rawWord?: string,
    rawAr?: string,
    rawPhon?: string
  ) => {
    const word = (rawWord || "").trim();
    const arabic = (rawAr || "").trim();
    const ipa = (rawPhon || "").trim();
    if (!word || !arabic) return;
    const norm = word.toLowerCase();
    if (seen.has(norm)) return;
    seen.add(norm);
    targetList.push({ word, arabic, ipa });
  };

  try {
    const bank = localizeBeginnerWordBank(BEGINNER_WORD_BANK, key);
    for (const item of bank) {
      if (item.category === "colors") {
        pushUnique(colorFallback, item.en, item.ar, item.phonetic);
      } else {
        pushUnique(primary, item.en, item.ar, item.phonetic);
      }
    }
  } catch {
    // fallback below
  }

  try {
    const board = localizeAlphabetBoard(ALPHABET_BOARD, key);
    for (const entry of board) {
      for (const w of entry.words ?? []) {
        pushUnique(primary, w.en, w.ar, w.phonetic);
      }
    }
  } catch {
    // ignore
  }

  try {
    const lessons = localizeLevelZeroLessons(LEVEL_ZERO_LESSONS, key);
    for (const lesson of lessons) {
      for (const item of lesson.items ?? []) {
        if (item.kind === "word" || item.kind === "sentence" || item.kind === "number") {
          pushUnique(primary, item.main || item.speechText, item.meaningAr, item.arabicPhonetic);
        }
        if (item.extraWords) {
          for (const ew of item.extraWords) {
            pushUnique(primary, ew.en, ew.ar, ew.phonetic);
          }
        }
      }
    }
  } catch {
    // ignore
  }

  // Prefer crisp single words / short expressions so tiles & cards stay calm and readable
  const shortPrimary = primary.filter((it) => it.word.length <= 32);
  const longPrimary = primary.filter((it) => it.word.length > 32);
  let combined = shortPrimary.length >= 100
    ? shortPrimary
    : [...shortPrimary, ...longPrimary];

  if (combined.length < 100 && colorFallback.length > 0) {
    combined = [...combined, ...colorFallback];
  }
  if (combined.length === 0) {
    combined = [...REAL_VOCAB_BANK];
  }

  LOCALIZED_POOL_CACHE.set(key, combined);
  return combined;
}

/**
 * Assigns 100 unique, high-value real-world words to every 10x10 jigsaw stage
 * in the user's active learning language (supports ALL 60 languages in Nearfa).
 * - For English (en / en-gb), Stages 1–10 keep all 15 hand-verified real landmarks
 *   pinned on their exact cells + remaining slots from REAL_VOCAB_BANK.
 * - For all other 58 languages, draws 100 localized native words with Arabic meaning,
 *   pronunciation guide, and native TTS playback.
 */
export function buildStagePieceWordMap(
  stage: MuseumStageDef,
  lang = "en"
): PieceLearningEntry[] {
  const normLang = normalizeLangCode(lang);
  const isEnglish = normLang === "en" || normLang === "en-gb";
  const total = stage.cols * stage.rows;
  const result: Array<PieceLearningEntry | null> = new Array(total).fill(null);
  const usedWords = new Set<string>();

  if (isEnglish && stage.hotspots && stage.hotspots.length > 0) {
    const pickCell = (hs: VerifiedHotspot): number => {
      const col = Math.min(stage.cols - 1, Math.max(0, Math.floor((hs.x / 100) * stage.cols)));
      const row = Math.min(stage.rows - 1, Math.max(0, Math.floor((hs.y / 100) * stage.rows)));
      const idx = row * stage.cols + col;
      if (!result[idx]) return idx;

      let bestIdx = idx;
      let bestDist = Infinity;
      for (let r = 0; r < stage.rows; r++) {
        for (let c = 0; c < stage.cols; c++) {
          const cand = r * stage.cols + c;
          if (result[cand]) continue;
          const d = Math.hypot(c - col, r - row);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = cand;
          }
        }
      }
      return bestIdx;
    };

    for (const hs of stage.hotspots) {
      const idx = pickCell(hs);
      if (!result[idx] && !usedWords.has(hs.word.toLowerCase())) {
        usedWords.add(hs.word.toLowerCase());
        result[idx] = {
          word: hs.word,
          arabic: hs.arabic,
          ipa: HOTSPOT_IPA[hs.word] ?? "",
          isVerifiedObject: true,
        };
      }
    }
  }

  const baseBank = isEnglish ? REAL_VOCAB_BANK : getLocalizedVocabPool(normLang);
  const pool = seededShuffle(baseBank, stage.stageNumber * 53 + 17).filter(
    (item) => !usedWords.has(item.word.toLowerCase())
  );
  const safePool = pool.length > 0 ? pool : baseBank;
  const offset = (stage.stageNumber * 29) % safePool.length;

  let cursor = 0;
  for (let i = 0; i < total; i++) {
    if (result[i]) continue;
    const item = safePool[(offset + cursor) % safePool.length];
    cursor += 1;
    result[i] = {
      word: item.word,
      arabic: item.arabic,
      ipa: item.ipa,
      isVerifiedObject: false,
    };
  }

  return result as PieceLearningEntry[];
}

