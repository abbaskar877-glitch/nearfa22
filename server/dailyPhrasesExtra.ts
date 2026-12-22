import type { DailyPhraseCategoryId, DailyPhraseSeed } from "./dailyPhrasesData.ts";
import { DAILY_PHRASES_SEED } from "./dailyPhrasesData.ts";

export interface RawSentenceInput {
  id: number;
  text: string;
  meaning: string;
  pron?: string;
  level: number;
}

export const DAILY_PHRASES_EXTRA: DailyPhraseSeed[] = [
  // 1. GREETINGS & INTRODUCTIONS
  { id: "gr-21", cat: "greetings", en: "Good morning! Did you sleep well last night?", ar: "صباح الخير! هل نمت جيداً الليلة الماضية؟", pronAr: "" },
  { id: "gr-22", cat: "greetings", en: "It's so nice to finally meet you in person.", ar: "يسعدني جداً لقاؤك شخصياً أخيراً.", pronAr: "" },
  { id: "gr-23", cat: "greetings", en: "How has your week been going so far?", ar: "كيف يسير أسبوعك حتى الآن؟", pronAr: "" },
  { id: "gr-24", cat: "greetings", en: "Welcome! Please come in and have a seat.", ar: "أهلاً وسهلاً! تفضل بالدخول واجلس.", pronAr: "" },
  { id: "gr-25", cat: "greetings", en: "How is everyone in your family doing?", ar: "كيف حال الجميع في عائلتك؟", pronAr: "" },
  { id: "gr-26", cat: "greetings", en: "I've heard so many great things about you.", ar: "سمعت الكثير من الأشياء الرائعة عنك.", pronAr: "" },
  { id: "gr-27", cat: "greetings", en: "Do you live around here or are you just visiting?", ar: "هل تسكن هنا أم أنك في زيارة فقط؟", pronAr: "" },
  { id: "gr-28", cat: "greetings", en: "What languages do you speak?", ar: "ما اللغات التي تتحدثها؟", pronAr: "" },
  { id: "gr-29", cat: "greetings", en: "Let's stay in touch! Here is my contact info.", ar: "لنبقَ على تواصل! هذه بيانات التواصل معي.", pronAr: "" },
  { id: "gr-30", cat: "greetings", en: "Have a wonderful weekend with your loved ones.", ar: "أتمنى لك عطلة نهاية أسبوع رائعة مع أحبائك.", pronAr: "" },
  { id: "gr-31", cat: "greetings", en: "It was great catching up with you today.", ar: "كان من الرائع الاطمئنان عليك والحديث معك اليوم.", pronAr: "" },
  { id: "gr-32", cat: "greetings", en: "Please forgive me if I didn't recognize you right away.", ar: "سامحني إن لم أتعرّف عليك فوراً.", pronAr: "" },

  // 2. DAILY LIFE & HOME
  { id: "dl-23", cat: "daily", en: "Did you have breakfast yet this morning?", ar: "هل تناولت الفطور هذا الصباح بعد؟", pronAr: "" },
  { id: "dl-24", cat: "daily", en: "What would you like to have for dinner tonight?", ar: "ماذا تود أن نتناول على العشاء الليلة؟", pronAr: "" },
  { id: "dl-25", cat: "daily", en: "I need to do the laundry and fold my clothes.", ar: "أحتاج أن أغسل الملابس وأطويها.", pronAr: "" },
  { id: "dl-26", cat: "daily", en: "Could you please take out the trash before leaving?", ar: "هل يمكنك إخراج القمامة قبل المغادرة من فضلك؟", pronAr: "" },
  { id: "dl-27", cat: "daily", en: "We ran out of milk and eggs, let's buy some.", ar: "نفد الحليب والبيض لدينا، لنشترِ بعضاً منهما.", pronAr: "" },
  { id: "dl-28", cat: "daily", en: "I'm going to take a quick shower and get ready.", ar: "سآخذ حماماً سريعاً وأستعد للخروج.", pronAr: "" },
  { id: "dl-29", cat: "daily", en: "Could you turn down the TV volume a little?", ar: "هل يمكنك خفض صوت التلفاز قليلاً من فضلك؟", pronAr: "" },
  { id: "dl-30", cat: "daily", en: "I forgot to charge my phone last night.", ar: "نسيت شحن هاتفي الليلة الماضية.", pronAr: "" },
  { id: "dl-31", cat: "daily", en: "Can you close the curtains? The sun is very bright.", ar: "هل يمكنك إغلاق الستائر؟ الشمس ساطعة جداً.", pronAr: "" },
  { id: "dl-32", cat: "daily", en: "Let's go for an evening walk in the neighborhood.", ar: "لنخرج في نزهة مسائية مشياً في الحي.", pronAr: "" },
  { id: "dl-33", cat: "daily", en: "Where did I leave my glasses?", ar: "أين تركت نظارتي؟", pronAr: "" },
  { id: "dl-34", cat: "daily", en: "Please wake me up at seven o'clock sharp.", ar: "من فضلك أيقظني الساعة السابعة تماماً.", pronAr: "" },
  { id: "dl-35", cat: "daily", en: "It looks like it's going to rain later today.", ar: "يبدو أنها ستمطر في وقت لاحق اليوم.", pronAr: "" },
  { id: "dl-36", cat: "daily", en: "Don't forget to take your umbrella with you.", ar: "لا تنسَ أن تأخذ مظلتك معك.", pronAr: "" },

  // 3. WORK & STUDY
  { id: "wk-21", cat: "work", en: "Could you send me the meeting agenda in advance?", ar: "هل يمكنك إرسال جدول أعمال الاجتماع مسبقاً؟", pronAr: "" },
  { id: "wk-22", cat: "work", en: "Let's schedule a quick fifteen-minute call today.", ar: "لنحدد مكالمة سريعة لمدة خمس عشرة دقيقة اليوم.", pronAr: "" },
  { id: "wk-23", cat: "work", en: "I'll follow up with the client first thing tomorrow.", ar: "سأتابع مع العميل أول شيء صباح الغد.", pronAr: "" },
  { id: "wk-24", cat: "work", en: "We need to solve this issue before the end of the day.", ar: "نحتاج إلى حل هذه المشكلة قبل نهاية اليوم.", pronAr: "" },
  { id: "wk-25", cat: "work", en: "Please let me know if you need any additional details.", ar: "أخبرني من فضلك إذا احتجت أي تفاصيل إضافية.", pronAr: "" },
  { id: "wk-26", cat: "work", en: "I'm attending a training workshop this afternoon.", ar: "أحضر ورشة تدريبية بعد ظهر اليوم.", pronAr: "" },
  { id: "wk-27", cat: "work", en: "Where is the main conference room on this floor?", ar: "أين قاعة الاجتماعات الرئيسية في هذا الطابق؟", pronAr: "" },
  { id: "wk-28", cat: "work", en: "Could you sign and stamp this official document?", ar: "هل يمكنك توقيع وختم هذا المستند الرسمي؟", pronAr: "" },
  { id: "wk-29", cat: "work", en: "I'm working remotely from home on Fridays.", ar: "أعمل عن بُعد من المنزل أيام الجمعة.", pronAr: "" },
  { id: "wk-30", cat: "work", en: "I submitted my assignment before the deadline.", ar: "سلّمت واجبي قبل الموعد النهائي.", pronAr: "" },
  { id: "wk-31", cat: "work", en: "Could I borrow your pen for a moment?", ar: "هل يمكنني استعارة قلمك للحظة؟", pronAr: "" },
  { id: "wk-32", cat: "work", en: "Let's take a short coffee break and resume at eleven.", ar: "لنأخذ استراحة قهوة قصيرة ونستأنف الساعة الحادية عشرة.", pronAr: "" },

  // 4. RESTAURANT & CAFE
  { id: "rs-21", cat: "restaurant", en: "Do you have any vegetarian or vegan options?", ar: "هل لديكم خيارات نباتية؟", pronAr: "" },
  { id: "rs-22", cat: "restaurant", en: "Could you recommend a good local traditional dish?", ar: "هل يمكنك ترشيح طبق محلي تقليدي لذيذ؟", pronAr: "" },
  { id: "rs-23", cat: "restaurant", en: "I'd like my steak medium-well, please.", ar: "أريد شريحة اللحم متوسطة النضج إلى كاملة من فضلك.", pronAr: "" },
  { id: "rs-24", cat: "restaurant", en: "Could we get two glasses of fresh orange juice?", ar: "هل يمكننا الحصول على كوبين من عصير البرتقال الطازج؟", pronAr: "" },
  { id: "rs-25", cat: "restaurant", en: "Is the tap water safe to drink here?", ar: "هل ماء الصنبور صالح للشرب هنا؟", pronAr: "" },
  { id: "rs-26", cat: "restaurant", en: "Could you warm this dish up a little bit?", ar: "هل يمكنك تسخين هذا الطبق قليلاً من فضلك؟", pronAr: "" },
  { id: "rs-27", cat: "restaurant", en: "Do you have a kids' menu available?", ar: "هل تتوفر لديكم قائمة طعام للأطفال؟", pronAr: "" },
  { id: "rs-28", cat: "restaurant", en: "Can we sit outside on the patio?", ar: "هل يمكننا الجلوس في الخارج بالجلسة المفتوحة؟", pronAr: "" },
  { id: "rs-29", cat: "restaurant", en: "We have a reservation under the name Sara at eight.", ar: "لدينا حجز باسم سارة الساعة الثامنة.", pronAr: "" },
  { id: "rs-30", cat: "restaurant", en: "Could I get an espresso and a chocolate croissant?", ar: "هل يمكنني الحصول على إسبريسو وكرواسون شوكولاتة؟", pronAr: "" },
  { id: "rs-31", cat: "restaurant", en: "Keep the change, thank you for your great service.", ar: "احتفظ بالباقي، شكراً على خدمتك الرائعة.", pronAr: "" },
  { id: "rs-32", cat: "restaurant", en: "Do you offer home delivery from this restaurant?", ar: "هل توفرون خدمة التوصيل للمنازل من هذا المطعم؟", pronAr: "" },

  // 5. SHOPPING & PRICES
  { id: "sh-21", cat: "shopping", en: "Do you have this shirt in black or navy blue?", ar: "هل يتوفر هذا القميص باللون الأسود أو الكحلي؟", pronAr: "" },
  { id: "sh-22", cat: "shopping", en: "Can I look at that jacket in the display window?", ar: "هل يمكنني رؤية تلك السترة في واجهة العرض؟", pronAr: "" },
  { id: "sh-23", cat: "shopping", en: "Is this material 100% cotton?", ar: "هل هذه الخامة قطن ١٠٠٪؟", pronAr: "" },
  { id: "sh-24", cat: "shopping", en: "Where is the cashier counter to pay?", ar: "أين صندوق الدفع المحاسب؟", pronAr: "" },
  { id: "sh-25", cat: "shopping", en: "How much is one kilogram of apples?", ar: "كم سعر الكيلو الواحد من التفاح؟", pronAr: "" },
  { id: "sh-26", cat: "shopping", en: "Could you weigh these vegetables for me?", ar: "هل يمكنك وزن هذه الخضروات لي؟", pronAr: "" },
  { id: "sh-27", cat: "shopping", en: "Is this the final price after the discount?", ar: "هل هذا هو السعر النهائي بعد الخصم؟", pronAr: "" },
  { id: "sh-28", cat: "shopping", en: "When will the new collection arrive in stock?", ar: "متى ستصل التشكيلة الجديدة للمتجر؟", pronAr: "" },
  { id: "sh-29", cat: "shopping", en: "Do you sell phone chargers and adapters here?", ar: "هل تبيعون شواحن هواتف ومحولات كهرباء هنا؟", pronAr: "" },
  { id: "sh-30", cat: "shopping", en: "I'm looking for a nice souvenir gift for my family.", ar: "أبحث عن هدية تذكارية جميلة لعائلتي.", pronAr: "" },
  { id: "sh-31", cat: "shopping", en: "Can I exchange this within fourteen days if needed?", ar: "هل يمكنني استبدالها خلال أربعة عشر يوماً عند الحاجة؟", pronAr: "" },
  { id: "sh-32", cat: "shopping", en: "Please put the fragile items in a separate bag.", ar: "ضع الأغراض القابلة للكسر في كيس منفصل من فضلك.", pronAr: "" },

  // 6. TRANSPORT & DIRECTIONS
  { id: "tr-19", cat: "transport", en: "How far is the city center from here by taxi?", ar: "كم يبعد وسط المدينة من هنا بالتاكسي؟", pronAr: "" },
  { id: "tr-20", cat: "transport", en: "Excuse me, where is the nearest subway station?", ar: "عذراً، أين أقرب محطة مترو أنفاق؟", pronAr: "" },
  { id: "tr-21", cat: "transport", en: "What time does the last train leave tonight?", ar: "في أي ساعة يغادر آخر قطار الليلة؟", pronAr: "" },
  { id: "tr-22", cat: "transport", en: "Does this bus stop near the central hospital?", ar: "هل يتوقف هذا الباص قرب المستشفى المركزي؟", pronAr: "" },
  { id: "tr-23", cat: "transport", en: "Could you show me on the map where we are right now?", ar: "هل يمكنك أن تريني على الخريطة أين نحن الآن؟", pronAr: "" },
  { id: "tr-24", cat: "transport", en: "Is there a toll fee on this bridge or highway?", ar: "هل توجد رسوم عبور على هذا الجسر أو الطريق السريع؟", pronAr: "" },
  { id: "tr-25", cat: "transport", en: "Turn left after the second intersection.", ar: "انعطف يساراً بعد التقاطع الثاني.", pronAr: "" },
  { id: "tr-26", cat: "transport", en: "It's right across the street from the bank.", ar: "إنه في الجهة المقابلة تماماً للبنك عبر الشارع.", pronAr: "" },
  { id: "tr-27", cat: "transport", en: "Could you please open the trunk for my luggage?", ar: "هل يمكنك فتح صندوق السيارة لحقائبي من فضلك؟", pronAr: "" },
  { id: "tr-28", cat: "transport", en: "I need a round-trip ticket to the main station.", ar: "أحتاج تذكرة ذهاب وعودة إلى المحطة الرئيسية.", pronAr: "" },
  { id: "tr-29", cat: "transport", en: "Which platform does the express train depart from?", ar: "من أي رصيف ينطلق القطار السريع؟", pronAr: "" },
  { id: "tr-30", cat: "transport", en: "Can I pay the taxi fare by card?", ar: "هل يمكنني دفع أجرة التاكسي بالبطاقة؟", pronAr: "" },

  // 7. AIRPORT & HOTEL
  { id: "tv-19", cat: "travel", en: "Where is the passport control and customs area?", ar: "أين منطقة الجوازات والجمارك؟", pronAr: "" },
  { id: "tv-20", cat: "travel", en: "How much luggage weight is allowed on this ticket?", ar: "كم وزن الأمتعة المسموح به في هذه التذكرة؟", pronAr: "" },
  { id: "tv-21", cat: "travel", en: "Is there a shuttle bus between terminals?", ar: "هل توجد حافلة نقل بين صالات المطار؟", pronAr: "" },
  { id: "tv-22", cat: "travel", en: "My connecting flight is in forty minutes, please hurry.", ar: "رحلة الترانزيت الخاصة بي بعد أربعين دقيقة، من فضلك أسرع.", pronAr: "" },
  { id: "tv-23", cat: "travel", en: "Do you have any vacant rooms available for tonight?", ar: "هل لديكم غرف شاغرة متوفرة لهذه الليلة؟", pronAr: "" },
  { id: "tv-24", cat: "travel", en: "Does the room rate include taxes and city fees?", ar: "هل سعر الغرفة يشمل الضرائب ورسوم المدينة؟", pronAr: "" },
  { id: "tv-25", cat: "travel", en: "Could you provide an extra pillow and blanket?", ar: "هل يمكنك توفير وسادة وبطانية إضافية؟", pronAr: "" },
  { id: "tv-26", cat: "travel", en: "Is there a gym or swimming pool in the hotel?", ar: "هل يوجد نادٍ رياضي أو مسبح في الفندق؟", pronAr: "" },
  { id: "tv-27", cat: "travel", en: "Could you book a guided city tour for two people?", ar: "هل يمكنك حجز جولة سياحية في المدينة لشخصين؟", pronAr: "" },
  { id: "tv-28", cat: "travel", en: "Please send someone to help with our suitcases.", ar: "من فضلك أرسل شخصاً للمساعدة في حمل حقائبنا.", pronAr: "" },

  // 8. HEALTH & DOCTOR
  { id: "hl-19", cat: "health", en: "I need to make an appointment with a general doctor.", ar: "أحتاج لحجز موعد مع طبيب عام.", pronAr: "" },
  { id: "hl-20", cat: "health", en: "My child has a high temperature since yesterday night.", ar: "طفلي يعاني من حرارة مرتفعة منذ ليلة أمس.", pronAr: "" },
  { id: "hl-21", cat: "health", en: "Where does it hurt when I press here?", ar: "أين يؤلمك عندما أضغط هنا؟", pronAr: "" },
  { id: "hl-22", cat: "health", en: "I have been feeling short of breath while walking.", ar: "أشعر بضيق في التنفس أثناء المشي.", pronAr: "" },
  { id: "hl-23", cat: "health", en: "Do you have painkillers or cold medicine?", ar: "هل لديكم مسكنات ألم أو دواء للزكام؟", pronAr: "" },
  { id: "hl-24", cat: "health", en: "Could you check my temperature and blood oxygen?", ar: "هل يمكنك قياس حرارتي ونسبة الأكسجين؟", pronAr: "" },
  { id: "hl-25", cat: "health", en: "I need bandages and antiseptic cream for a small cut.", ar: "أحتاج ضمادات وكريماً مطهراً لجرح بسيط.", pronAr: "" },
  { id: "hl-26", cat: "health", en: "I hurt my back lifting something heavy.", ar: "تأذّى ظهري أثناء رفع شيء ثقيل.", pronAr: "" },
  { id: "hl-27", cat: "health", en: "Is there an eye clinic or optician nearby?", ar: "هل توجد عيادة عيون أو محل نظارات قريب؟", pronAr: "" },
  { id: "hl-28", cat: "health", en: "How long will the lab test results take?", ar: "كم سيستغرق ظهور نتائج فحوصات المختبر؟", pronAr: "" },

  // 9. BANK, INTERNET & SERVICES
  { id: "sv-17", cat: "services", en: "Could you scan and email this page to me?", ar: "هل يمكنك مسح هذه الصفحة ضوئياً وإرسالها لبريدي؟", pronAr: "" },
  { id: "sv-18", cat: "services", en: "My SIM card isn't getting any mobile signal.", ar: "شريحة هاتفي لا تلتقط أي إشارة شبكة.", pronAr: "" },
  { id: "sv-19", cat: "services", en: "How can I activate international roaming on my number?", ar: "كيف يمكنني تفعيل التجوال الدولي على رقمي؟", pronAr: "" },
  { id: "sv-20", cat: "services", en: "I need to withdraw cash without extra foreign fees.", ar: "أحتاج سحب نقد دون رسوم تحويل دولية إضافية.", pronAr: "" },
  { id: "sv-21", cat: "services", en: "My package hasn't arrived yet, here is the tracking number.", ar: "طردي لم يصل بعد، هذا رقم التتبع الخاص به.", pronAr: "" },
  { id: "sv-22", cat: "services", en: "Do you need an official translation of this certificate?", ar: "هل تحتاجون ترجمة رسمية لهذه الشهادة؟", pronAr: "" },
  { id: "sv-23", cat: "services", en: "Where can I make a spare copy of this apartment key?", ar: "أين يمكنني عمل نسخة احتياطية لمفتاح الشقة هذا؟", pronAr: "" },
  { id: "sv-24", cat: "services", en: "My laptop needs a quick software repair.", ar: "حاسوبي المحمول يحتاج إصلاحاً سريعاً للنظام.", pronAr: "" },

  // 10. PHONE & APPOINTMENTS
  { id: "ph-17", cat: "phone", en: "Please hold on a moment while I check the schedule.", ar: "انتظر لحظة على الخط بينما أتأكد من الجدول.", pronAr: "" },
  { id: "ph-18", cat: "phone", en: "Could you send me a reminder message an hour before?", ar: "هل يمكنك إرسال رسالة تذكير لي قبل الموعد بساعة؟", pronAr: "" },
  { id: "ph-19", cat: "phone", en: "I'll call you as soon as I finish my work.", ar: "سأتصل بك فور انتهائي من العمل.", pronAr: "" },
  { id: "ph-20", cat: "phone", en: "Can we switch to a video call instead?", ar: "هل يمكننا التحويل إلى مكالمة فيديو بدلاً من ذلك؟", pronAr: "" },
  { id: "ph-21", cat: "phone", en: "I'm sorry, you must have dialed the wrong number.", ar: "آسف، لا بد أنك طلبت رقماً خاطئاً.", pronAr: "" },
  { id: "ph-22", cat: "phone", en: "Let's confirm the exact time and place by text.", ar: "لنؤكد الوقت والمكان بالضبط برسالة نصية.", pronAr: "" },
  { id: "ph-23", cat: "phone", en: "My phone is on silent, I just saw your missed call.", ar: "هاتفي كان على الصامت، للتو رأيت مكالمتك الفائتة.", pronAr: "" },
  { id: "ph-24", cat: "phone", en: "Are you free for a quick chat tomorrow evening?", ar: "هل أنت متفرغ لدردشة سريعة مساء الغد؟", pronAr: "" },

  // 11. FEELINGS & POLITE EXPRESSIONS
  { id: "fl-19", cat: "feelings", en: "That's such wonderful news! I'm so happy for you.", ar: "يا لها من أخبار رائعة! أنا سعيد جداً من أجلك.", pronAr: "" },
  { id: "fl-20", cat: "feelings", en: "Thank you from the bottom of my heart for standing by me.", ar: "شكراً لك من أعماق قلبي على وقوفك بجانبي.", pronAr: "" },
  { id: "fl-21", cat: "feelings", en: "Take your time, there's no rush at all.", ar: "خذ وقتك بالكامل، لا داعي للعجلة أبداً.", pronAr: "" },
  { id: "fl-22", cat: "feelings", en: "That was very thoughtful of you, thank you!", ar: "هذا لفتة لطيفة جداً منك، شكراً لك!", pronAr: "" },
  { id: "fl-23", cat: "feelings", en: "I totally understand how you feel right now.", ar: "أتفهم تماماً كيف تشعر الآن.", pronAr: "" },
  { id: "fl-24", cat: "feelings", en: "Don't give up, you are making great progress.", ar: "لا تستسلم، أنت تحرز تقدماً رائعاً.", pronAr: "" },
  { id: "fl-25", cat: "feelings", en: "May I give you a small piece of friendly advice?", ar: "هل تسمح لي أن أقدم لك نصيحة ودية صغيرة؟", pronAr: "" },
  { id: "fl-26", cat: "feelings", en: "I'm deeply grateful for everything you taught me.", ar: "أنا ممتن بشدة لكل ما علمتني إياه.", pronAr: "" },

  // 12. EMERGENCY & DIFFICULT SITUATIONS
  { id: "em-17", cat: "emergency", urgent: true, en: "Please call for medical help, someone is injured!", ar: "اطلب المساعدة الطبية من فضلك، هناك مصاب!", pronAr: "" },
  { id: "em-18", cat: "emergency", urgent: true, en: "There has been a car accident on this road.", ar: "وقع حادث سير على هذا الطريق.", pronAr: "" },
  { id: "em-19", cat: "emergency", urgent: true, en: "I lost my bag with my documents inside.", ar: "فقدت حقيبتي وبداخلها أوراقي الرسمية.", pronAr: "" },
  { id: "em-20", cat: "emergency", urgent: true, en: "Can someone here speak English or Arabic to help me?", ar: "هل يتحدث أحد هنا الإنجليزية أو العربية ليساعدني؟", pronAr: "" },
  { id: "em-21", cat: "emergency", en: "I missed my last bus and need a safe place to stay.", ar: "فاتني آخر باص وأحتاج مكاناً آمناً للمبيت.", pronAr: "" },
  { id: "em-22", cat: "emergency", en: "The elevator is stuck, please send maintenance.", ar: "المصعد عالق، أرسلوا الصيانة من فضلك.", pronAr: "" },
  { id: "em-23", cat: "emergency", en: "There is a water leak coming from the bathroom ceiling.", ar: "يوجد تسرب مياه من سقف الحمام.", pronAr: "" },
  { id: "em-24", cat: "emergency", en: "My credit card was swallowed by the ATM machine.", ar: "ابتلع جهاز الصراف الآلي بطاقتي البنكية.", pronAr: "" },
];

function classifySentenceToDailyCat(en: string, index: number): DailyPhraseCategoryId {
  const s = en.toLowerCase();
  if (/(ambulance|police|emergency|accident|stolen|fire|danger|help me|lost my|injured|hurt|security|urgent)/.test(s)) {
    return "emergency";
  }
  if (/(doctor|hospital|medicine|pharmacy|sick|fever|headache|pain|dentist|health|clinic|allergic|blood|cough|sleep|rest)/.test(s)) {
    return "health";
  }
  if (/(airport|flight|hotel|passport|luggage|boarding|ticket|room|check-in|check out|reservation|suitcase|visa|vacation|travel)/.test(s)) {
    return "travel";
  }
  if (/(train|bus|taxi|metro|station|street|road|turn left|turn right|traffic|drive|car|parking|walk|map|direction|corner)/.test(s)) {
    return "transport";
  }
  if (/(restaurant|menu|food|eat|drink|coffee|tea|water|breakfast|lunch|dinner|delicious|table|waiter|bill|cook|kitchen|meal|hungry|thirsty)/.test(s)) {
    return "restaurant";
  }
  if (/(buy|price|cost|shop|store|pay|cash|card|size|color|cheap|expensive|discount|sale|receipt|bag|clothes|shirt|shoes|market)/.test(s)) {
    return "shopping";
  }
  if (/(bank|atm|wifi|wi-fi|internet|password|sim|phone|battery|charge|account|transfer|money|exchange|mail|package|post)/.test(s)) {
    return "services";
  }
  if (/(call|message|text|appointment|schedule|meeting|meet|whatsapp|email|reply|wait|late|soon|tomorrow|tonight|clock|time)/.test(s)) {
    return "phone";
  }
  if (/(work|job|office|project|deadline|study|school|class|exam|teacher|student|learn|practice|book|read|write|report|company|manager)/.test(s)) {
    return "work";
  }
  if (/(happy|sad|sorry|thank|thanks|please|agree|opinion|feel|excited|proud|welcome|kind|nice|love|hope|worry|afraid|glad)/.test(s)) {
    return "feelings";
  }
  if (/(morning|evening|night|hello|hi |name|from|nice to meet|how are|friend|family|brother|sister|parents|neighbor)/.test(s)) {
    return "greetings";
  }
  const fallbackCats: DailyPhraseCategoryId[] = [
    "daily",
    "greetings",
    "feelings",
    "work",
    "shopping",
    "restaurant",
    "transport",
    "phone",
  ];
  return fallbackCats[index % fallbackCats.length];
}

let cachedPool: DailyPhraseSeed[] | null = null;

export function getExpandedDailyPhrases(rawSentences: RawSentenceInput[]): DailyPhraseSeed[] {
  if (cachedPool) return cachedPool;

  const TARGET_TOTAL = 1000;
  const seen = new Set<string>();
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");

  const pool: DailyPhraseSeed[] = [];

  for (const item of [...DAILY_PHRASES_SEED, ...DAILY_PHRASES_EXTRA]) {
    const k = norm(item.en);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    pool.push(item);
  }

  // Pick crisp, everyday, high-utility sentences from rawSentences ordered from beginner -> intermediate
  const sorted = [...rawSentences]
    .filter((s) => {
      const en = s.text?.trim() ?? "";
      const ar = s.meaning?.trim() ?? "";
      if (!en || ar.length < 3 || en.length < 10 || en.length > 92) return false;
      if (!/^[A-Z][A-Za-z0-9\s,'?.!-]+[.?!]$/.test(en)) return false;
      const wc = en.split(/\s+/).length;
      if (wc < 3 || wc > 15) return false;
      // Exclude noisy trivia/historical/abstract lines
      if (/\b(19\d\d|20\d\d|century|ancient|empire|planet|galaxy|dinosaur|parliament)\b/i.test(en)) {
        return false;
      }
      return true;
    })
    .sort((a, b) => a.level - b.level || a.id - b.id);

  let idx = 0;
  for (const s of sorted) {
    if (pool.length >= TARGET_TOTAL) break;
    const en = s.text.trim();
    const k = norm(en);
    if (!k || seen.has(k)) continue;
    seen.add(k);

    pool.push({
      id: `dp-x-${s.id}`,
      cat: classifySentenceToDailyCat(en, idx),
      en,
      ar: s.meaning.trim(),
      pronAr: s.pron?.trim() || "",
    });
    idx += 1;
  }

  cachedPool = pool;
  return cachedPool;
}
