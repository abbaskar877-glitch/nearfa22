import type { CartoonAction, RealCartoonCue } from "./cartoons";

export interface FallbackCueSeed {
  en: string;
  ar: string;
  speaker: "a" | "b";
  action: CartoonAction;
  presets?: Partial<Record<string, { text: string; pron?: string }>>;
}

const FALLBACK_SCENE_SCRIPTS: FallbackCueSeed[][] = [
  // Script 0: Heroic Morning Rescue & Friendship (great for Anpanman / Adventure / Hero series)
  [
    {
      en: "Good morning! Look at the bright sky today.",
      ar: "صباح الخير! انظر إلى السماء الصافية اليوم.",
      speaker: "a",
      action: "wave",
      presets: {
        ja: { text: "おはよう！今日はいい天気だね。", pron: "ohayou! kyou wa ii tenki da ne." },
        fr: { text: "Bonjour ! Regarde comme le ciel est clair aujourd'hui.", pron: "بونجور! روغارد كوم لو سييل إي كلير أوجوردوي." },
        es: { text: "¡Buenos días! Mira qué cielo tan despejado hay hoy.", pron: "بوينوس دياس! ميرا كي ثييلو تان ديسبخادو آي أوي." },
        de: { text: "Guten Morgen! Schau dir heute den hellen Himmel an.", pron: "غوتن مورغن! شاو دير هويته دين هيلن هيمل آن." },
        ko: { text: "좋은 아침이야! 오늘 하늘이 정말 맑다.", pron: "jo-eun achim-iya! oneul haneul-i jeongmal makda." },
        zh: { text: "早上好！看今天的天空多晴朗。", pron: "Zǎoshang hǎo! Kàn jīntiān de tiānkōng duō qínglǎng." },
      },
    },
    {
      en: "Is everyone ready to help our friends in town?",
      ar: "هل الجميع مستعد لمساعدة أصدقائنا في المدينة؟",
      speaker: "b",
      action: "point",
      presets: {
        ja: { text: "みんな、町のみんなを助ける準備はできた？", pron: "minna, machi no minna o tasukeru junbi wa dekita?" },
        fr: { text: "Tout le monde est prêt à aider nos amis en ville ?", pron: "تو لو موند إي بري أ إيديه نوزامي أون فيل؟" },
        es: { text: "¿Están todos listos para ayudar a nuestros amigos?", pron: "إستان تودوس ليستوس بارا أيودار أ نويستروس أميغوس؟" },
        de: { text: "Sind alle bereit, unseren Freunden in der Stadt zu helfen?", pron: "زينت آله بيرايت، أونزرن فرويندن إن دير شتات تسو هيلفن؟" },
        ko: { text: "모두 마을 친구들을 도울 준비 됐어?", pron: "modu ma-eul chingudeul-eul doul junbi dwaesseo?" },
        zh: { text: "大家都准备好帮助镇上的朋友了吗？", pron: "Dàjiā dōu zhǔnbèi hǎo bāngzhù zhèn shàng de péngyou le ma?" },
      },
    },
    {
      en: "Yes! Let us hurry before anyone gets into trouble.",
      ar: "نعم! لنُسرع قبل أن يقع أحد في مشكلة.",
      speaker: "a",
      action: "talk",
      presets: {
        ja: { text: "うん！誰かが困る前に急いで行こう。", pron: "un! dareka ga komaru mae ni isoide ikou." },
        fr: { text: "Oui ! Dépêchons-nous avant que quelqu'un ait des ennuis.", pron: "وي! ديبيشون نو أفون كو كيلكان إيه ديزانوي." },
        es: { text: "¡Sí! Apresurémonos antes de que alguien tenga problemas.", pron: "سي! أبريسوريمونوس أنتس دي كي ألغيين تينغا بروبليماس." },
        de: { text: "Ja! Beeilen wir uns, bevor jemand in Schwierigkeiten gerät.", pron: "يا! بي آيلن فير أونس، بيفور ييمانت إن شفيريغكايتن غيرايت." },
        ko: { text: "응! 누군가 곤란해지기 전에 서둘러 가자.", pron: "eung! nugunga gollanhaejigi jeone seodulleo gaja." },
        zh: { text: "是的！趁大家还没遇到麻烦，我们快走吧。", pron: "Shì de! Chèn dàjiā hái méi yùdào máfan, wǒmen kuài zǒu ba." },
      },
    },
    {
      en: "Don't worry, we will share warm bread and courage with you.",
      ar: "لا تقلق، سنشاركك الخبز الدافئ والشجاعة.",
      speaker: "b",
      action: "wave",
      presets: {
        ja: { text: "心配しないで、温かいパンと勇気を分けるよ。", pron: "shinpai shinaide, atatakai pan to yuuki o wakeru yo." },
        fr: { text: "Ne t'inquiète pas, nous partageons du pain chaud et du courage.", pron: "نو تانكييت با، نو بارتاجون دو بان شو إي دو كوراج." },
        es: { text: "No te preocupes, compartiremos pan caliente y valor contigo.", pron: "نو تي بريوكوبيس، كومبارتيريموس بان كاليينتي إي فالور كونتيغو." },
        de: { text: "Keine Sorge, wir teilen warmes Brot und Mut mit dir.", pron: "كاينه زورغه، فير تايلن فارمس بروت أونت موت ميت دير." },
        ko: { text: "걱정 마, 따뜻한 빵과 용기를 나눠 줄게.", pron: "geokjeong ma, ttatteuthan ppanggwa yonggi-reul nanwo julge." },
        zh: { text: "别担心，我们会和你分享热面包和勇气。", pron: "Bié dānxīn, wǒmen huì hé nǐ fēnxiǎng rè miànbāo hé yǒngqì." },
      },
    },
    {
      en: "Thank you so much! Together we can always smile again.",
      ar: "شكراً جزيلاً لكم! معاً نستطيع دائماً أن نبتسم من جديد.",
      speaker: "a",
      action: "happy",
      presets: {
        ja: { text: "本当にありがとう！一緒ならまた笑顔になれるね。", pron: "hontou ni arigatou! issho nara mata egao ni nareru ne." },
        fr: { text: "Merci beaucoup ! Ensemble, nous retrouvons toujours le sourire.", pron: "ميرسي بوكو! أونسومبل نو روتروفون توجور لو سورير." },
        es: { text: "¡Muchas gracias! Juntos siempre podemos volver a sonreír.", pron: "موتشاس غراسياس! خونتوس سيمبري بوديموس بولفير أ سونريير." },
        de: { text: "Vielen Dank! Gemeinsam können wir immer wieder lächeln.", pron: "فيلن دانك! غيماينزام كونن فير إيمر فيدر ليشلن." },
        ko: { text: "정말 고마워! 함께라면 언제든 다시 웃을 수 있어.", pron: "jeongmal gomawo! hamkkeramyeon eonjedeun dasi useul su isseo." },
        zh: { text: "非常感谢！只要在一起，我们就能再次微笑。", pron: "Fēicháng gǎnxiè! Zhǐyào zài yìqǐ, wǒmen jiù néng zàicì wēixiào." },
      },
    },
  ],
  // Script 1: Curiosity, Clue & Discovery
  [
    {
      en: "Wait a second, did you hear that sound near the door?",
      ar: "انتظر لحظة، هل سمعت ذلك الصوت قرب الباب؟",
      speaker: "a",
      action: "think",
      presets: {
        ja: { text: "ちょっと待って、ドアの近くで音が聞こえなかった？", pron: "chotto matte, doa no chikaku de oto ga kikoenakatta?" },
        fr: { text: "Attends une seconde, tu as entendu ce bruit près de la porte ?", pron: "أتان أون سوغوند، تو آ أونتان دو سو بروي بري دو لا بورت؟" },
        es: { text: "Espera un segundo, ¿escuchaste ese ruido cerca de la puerta?", pron: "إيسبيرا أون سيغوندو، إيسكوتشاستي إيسي رويدو ثيركا دي لا بويرتا؟" },
        de: { text: "Warte kurz, hast du das Geräusch an der Tür gehört?", pron: "فارته كورتس، هاست دو داس غيراوش آن دير تور غيهورت؟" },
        ko: { text: "잠깐만, 문 근처에서 소리 들리지 않았어?", pron: "jamkkanman, mun geuncheo-eseo sori deulliji anasseo?" },
        zh: { text: "等一下，你听到门附近的声音了吗？", pron: "Děng yíxià, nǐ tīngdào mén fùjìn de shēngyīn le ma?" },
      },
    },
    {
      en: "Yes! Let's look carefully and see what happened outside.",
      ar: "نعم! لننظر بحذر ونرى ما الذي حدث في الخارج.",
      speaker: "b",
      action: "point",
      presets: {
        ja: { text: "うん！外で何が起きたかよく見てみよう。", pron: "un! soto de nani ga okita ka yoku mite miyou." },
        fr: { text: "Oui ! Regardons attentivement ce qui se passe dehors.", pron: "وي! روغاردون أتانتيفمون سو كي سو باس دو أور." },
        es: { text: "¡Sí! Miremos con cuidado qué está pasando afuera.", pron: "سي! ميريموس كون كويدادو كي إستا باساندو أفويرا." },
        de: { text: "Ja! Schauen wir genau nach, was draußen passiert ist.", pron: "يا! شاون فير غيناو ناخ، فاس دراوسن باسيرت إيست." },
        ko: { text: "응! 밖에서 무슨 일이 있는지 자세히 보자.", pron: "eung! bakkeseo museun il-i inneunji jasehi boja." },
        zh: { text: "嗯！我们仔细看看外面发生了什么事。", pron: "Ńg! Wǒmen zǐxì kànkan wàimiàn fāshēngle shénme shì." },
      },
    },
    {
      en: "Look over there! Someone left a small map on the bench.",
      ar: "انظر هناك! شخص ما ترك خريطة صغيرة على المقعد.",
      speaker: "a",
      action: "point",
      presets: {
        ja: { text: "あそこを見て！ベンチに小さな地図が置いてあるよ。", pron: "asoko o mite! benchi ni chiisana chizu ga oite aru yo." },
        fr: { text: "Regarde là-bas ! Quelqu'un a laissé une petite carte sur le banc.", pron: "روغارد لا با! كيلكان آ ليسيه أون بوتيت كارت سور لو بان." },
        es: { text: "¡Mira allá! Alguien dejó un pequeño mapa en el banco.", pron: "ميرا أيا! ألغيين ديخو أون بيكينيو مابا إن إل بانكو." },
        de: { text: "Schau dort drüben! Jemand hat eine kleine Karte auf der Bank gelassen.", pron: "شاو دورت دروبن! ييمانت هات آينه كلاينه كارته أوف دير بانك غيلاسن." },
        ko: { text: "저기 봐! 누군가 벤치에 작은 지도를 남겨 뒀어.", pron: "jeogi bwa! nugunga benchi-e jageun jido-reul namgyeo dwosseo." },
        zh: { text: "看那边！有人在长椅上留下了一张小地图。", pron: "Kàn nàbiān! Yǒurén zài chángyǐ shàng liúxiàle yì zhāng xiǎo dìtú." },
      },
    },
    {
      en: "That must be an important clue for our next adventure!",
      ar: "لا بد أن هذا دليل مهم لمغامرتنا القادمة!",
      speaker: "b",
      action: "talk",
      presets: {
        ja: { text: "きっと次の冒険への大切な手がかりだね！", pron: "kitto tsugi no bouken e no taisetsu na tegakari da ne!" },
        fr: { text: "C'est sûrement un indice précieux pour notre prochaine aventure !", pron: "سي سورمون أن أنديس بريسيو بور نوتر بروشين أفانتور!" },
        es: { text: "¡Seguro que es una pista importante para nuestra aventura!", pron: "سيغورو كي إيس أونا بيستا إمبورتانتي بارا نويسترا أفينتورا!" },
        de: { text: "Das ist bestimmt ein wichtiger Hinweis für unser Abenteuer!", pron: "داس إيست بيشتيمت آين فيشتيغر هينفايس فور أونزر أبنتوير!" },
        ko: { text: "분명 다음 모험을 위한 중요한 단서일 거야!", pron: "bunmyeong da-eum moheom-eul wihan jungyohan danseo-il geoya!" },
        zh: { text: "这一定是我们下次冒险的重要线索！", pron: "Zhè yídìng shì wǒmen xiàcì màoxiǎn de zhòngyào xiànsuǒ!" },
      },
    },
    {
      en: "Come on, stay close to me and we will follow the path.",
      ar: "هيّا، ابقَ قريباً مني وسنتبع الطريق معاً.",
      speaker: "a",
      action: "wave",
      presets: {
        ja: { text: "さあ、はぐれないように一緒に道を進もう。", pron: "saa, hagurenai you ni issho ni michi o susumou." },
        fr: { text: "Allez, reste près de moi et suivons ce chemin.", pron: "أليه، ريست بري دو موا إي سويفون سو شومان." },
        es: { text: "Vamos, quédate cerca de mí y sigamos el camino.", pron: "فاموس، كيداتي ثيركا دي مي إي سيغاموس إل كامينو." },
        de: { text: "Komm, bleib nah bei mir und wir folgen dem Weg.", pron: "كوم، بلايب نا باي مير أونت فير فولغن ديم فيغ." },
        ko: { text: "자, 내 옆에 꼭 붙어서 같이 길을 따라가자.", pron: "ja, nae yeop-e kkok buteoseo gachi gir-eul ttaragaja." },
        zh: { text: "来吧，跟紧我，我们沿着这条路走。", pron: "Lái ba, gēnjǐn wǒ, wǒmen yánzhe zhè tiáo lù zǒu." },
      },
    },
  ],
  // Script 2: Daily Meal & Kindness
  [
    {
      en: "I am so hungry after walking all morning!",
      ar: "أنا جائع جداً بعد المشي طوال الصباح!",
      speaker: "a",
      action: "talk",
      presets: {
        ja: { text: "午前中ずっと歩いて、お腹がぺこぺこだよ！", pron: "gozenchuu zutto aruite, onaka ga pekopeko da yo!" },
        fr: { text: "J'ai tellement faim après avoir marché toute la matinée !", pron: "جي تيلمون فان أبريه أفوار مارشيه توت لا ماتينيه!" },
        es: { text: "¡Tengo tanta hambre después de caminar toda la mañana!", pron: "تينغو تانتا أمبري ديسبيويس دي كامينار تودا لا مانيانا!" },
        de: { text: "Ich habe solchen Hunger, nachdem wir den ganzen Morgen gelaufen sind!", pron: "إيش هابه زولشن هونغر، ناخديم فير دين غانتسن مورغن غيلاوفن زينت!" },
        ko: { text: "오전 내내 걸었더니 정말 배고파!", pron: "ojeon naenae georeotdeoni jeongmal baegopa!" },
        zh: { text: "走了一上午，我现在好饿啊！", pron: "Zǒule yí shàngwǔ, wǒ xiànzài hǎo è a!" },
      },
    },
    {
      en: "Let's sit at that table and enjoy some warm soup.",
      ar: "لنجلس عند تلك الطاولة ونستمتع ببعض الحساء الدافئ.",
      speaker: "b",
      action: "point",
      presets: {
        ja: { text: "あのテーブルに座って温かいスープを飲もう。", pron: "ano teeburu ni suwatte atatakai suupu o nomou." },
        fr: { text: "Asseyons-nous à cette table pour boire une soupe chaude.", pron: "أسويون نو أ سيت تابل بور بوار أون سوب شود." },
        es: { text: "Sentémonos en esa mesa a disfrutar de una sopa caliente.", pron: "سينتيمونوس إن إيسا ميسا أ ديسفروتار دي أونا سوبا كاليينتي." },
        de: { text: "Setzen wir uns an den Tisch und genießen eine warme Suppe.", pron: "زيتسن فير أونس آن دين تيش أونت غينيسن آينه فارمه زوبه." },
        ko: { text: "저 식탁에 앉아서 따뜻한 수프를 먹자.", pron: "jeo siktak-e anjaseo ttatteuthan supeu-reul meokja." },
        zh: { text: "我们坐到那张桌子旁，喝点热汤吧。", pron: "Wǒmen zuò dào nà zhāng zhuōzi páng, hē diǎn rètāng ba." },
      },
    },
    {
      en: "This smells delicious! Who cooked this for us?",
      ar: "رائحته شهية جداً! من الذي طها هذا لنا؟",
      speaker: "a",
      action: "think",
      presets: {
        ja: { text: "すごくいい匂い！誰が作ってくれたのかな？", pron: "sugoku ii nioi! dare ga tsukutte kureta no kana?" },
        fr: { text: "Ça sent délicieusement bon ! Qui a préparé ça pour nous ?", pron: "سا سان ديليسيوزمون بون! كي آ بريباريه سا بور نو؟" },
        es: { text: "¡Huele delicioso! ¿Quién preparó esto para nosotros?", pron: "ويلي ديليثيوسو! كيين بريبارو إيستو بارا نوسوتروس؟" },
        de: { text: "Das riecht köstlich! Wer hat das für uns gekocht?", pron: "داس ريشت كوستليش! فير هات داس فور أونس غيكوخت؟" },
        ko: { text: "정말 맛있는 냄새야! 누가 이걸 만들어 줬을까?", pron: "jeongmal masinneun naemsaeya! nuga igeol mandeureo jwosseulkka?" },
        zh: { text: "闻起来真香！这是谁为我们做的呀？", pron: "Wén qǐlái zhēn xiāng! Zhè shì shéi wèi wǒmen zuò de ya?" },
      },
    },
    {
      en: "Our kind baker prepared fresh food for everyone here.",
      ar: "خبّازنا اللطيف أعدّ طعاماً طازجاً للجميع هنا.",
      speaker: "b",
      action: "happy",
      presets: {
        ja: { text: "優しいパン屋さんがみんなのために作ってくれたんだよ。", pron: "yasashii pan'ya-san ga minna no tame ni tsukutte kureta nda yo." },
        fr: { text: "Notre gentil boulanger a préparé un bon repas pour tout le monde.", pron: "نوتر جانتي بولانجيه آ بريباريه أن بون روبا بور تو لو موند." },
        es: { text: "Nuestro amable panadero preparó comida fresca para todos.", pron: "نويسترو أمابلي باناديرو بريبارو كوميدا فريسكا بارا تودوس." },
        de: { text: "Unser freundlicher Bäcker hat für alle frisches Essen gemacht.", pron: "أونزر فروينتليشر بيكر هات فور آله فريشس إسن غيماخت." },
        ko: { text: "친절한 제빵사 아저씨가 모두를 위해 만들어 주셨어.", pron: "chinjeolhan jeppangsa ajeossi-ga modu-reul wihae mandeureo jusyeosseo." },
        zh: { text: "亲切的面包师为大家准备了新鲜的食物。", pron: "Qīnqiè de miànbāoshī wèi dàjiā zhǔnbèile xīnxiān de shíwù." },
      },
    },
    {
      en: "Now we have plenty of energy to continue our journey!",
      ar: "الآن لدينا الكثير من الطاقة لنواصل رحلتنا!",
      speaker: "a",
      action: "wave",
      presets: {
        ja: { text: "これで元気がいっぱいになったから、旅を続けよう！", pron: "kore de genki ga ippai ni natta kara, tabi o tsuzukeyou!" },
        fr: { text: "Maintenant nous avons plein d'énergie pour continuer notre voyage !", pron: "مانتونان نوزافون بلان دينيرجي بور كونتينويه نوتر فواياج!" },
        es: { text: "¡Ahora tenemos mucha energía para seguir nuestro viaje!", pron: "أورا تينيموس موتشا إينيرخيا بارا سيغير نويسترو بياخي!" },
        de: { text: "Jetzt haben wir genug Energie, um unsere Reise fortzusetzen!", pron: "يتست هابن فير غينوغ إينرغي، أوم أونزره رايزه فورتتسوزيتسن!" },
        ko: { text: "이제 힘이 가득 났으니 여행을 계속하자!", pron: "ije him-i gadeuk nasseuni yeohaeng-eul gyesokhaja!" },
        zh: { text: "现在我们充满活力，可以继续旅程了！", pron: "Xiànzài wǒmen chōngmǎn huólì, kěyǐ jìxù lǚchéng le!" },
      },
    },
  ],
  // Script 3: Practice, Encouragement & Teamwork
  [
    {
      en: "Do not give up yet! You are getting better every day.",
      ar: "لا تستسلم بعد! أنت تتحسن يوماً بعد يوم.",
      speaker: "a",
      action: "talk",
      presets: {
        ja: { text: "まだ諦めないで！毎日少しずつ上手になっているよ。", pron: "mada akiramenaide! mainichi sukoshizutsu jouzu ni natte iru yo." },
        fr: { text: "N'abandonne pas encore ! Tu progresses chaque jour.", pron: "ناباندون با أونكور! تو بروغريس شاك جور." },
        es: { text: "¡No te rindas todavía! Cada día mejoras un poco más.", pron: "نو تي رينداس تودابيا! كادا ديا ميخوراس أون بوكو ماس." },
        de: { text: "Gib noch nicht auf! Du wirst jeden Tag besser.", pron: "غيب نوخ نيشت أوف! دو فيرست ييدن تاغ بيسر." },
        ko: { text: "아직 포기하지 마! 매일 조금씩 나아지고 있어.", pron: "ajik pogihaji ma! maeil jogeumssik naajigo isseo." },
        zh: { text: "先别放弃！你每天都在变得更好。", pron: "Xiān bié fàngqì! Nǐ měitiān dōu zài biàndé gèng hǎo." },
      },
    },
    {
      en: "Wait, really? Even when I make a mistake?",
      ar: "حقاً؟ حتى عندما أرتكب خطأً؟",
      speaker: "b",
      action: "think",
      presets: {
        ja: { text: "えっ、本当？間違えたときでも大丈夫なの？", pron: "e, hontou? machigaeta toki demo daijoubu na no?" },
        fr: { text: "Vraiment ? Même quand je fais une erreur ?", pron: "فريمون؟ ميم كون جو في أون إيرور؟" },
        es: { text: "¿En serio? ¿Incluso cuando cometo un error?", pron: "إن سيريو؟ إنكلوسو كواندو كوميتو أون إيرور؟" },
        de: { text: "Wirklich? Auch wenn mir ein Fehler passiert?", pron: "فيركليش؟ أوخ فين مير آين فيلر باسيرت؟" },
        ko: { text: "정말이야? 내가 실수를 할 때도 괜찮을까?", pron: "jeongmariya? naega silsu-reul hal ttaedo gwaenchaneulkka?" },
        zh: { text: "真的吗？即使我犯错的时候也是吗？", pron: "Zhēn de ma? Jíshǐ wǒ fàncuò de shíhou yě shì ma?" },
      },
    },
    {
      en: "Of course! Mistakes help us learn faster and grow stronger.",
      ar: "بالطبع! الأخطاء تساعدنا على التعلّم أسرع وتجعلنا أقوى.",
      speaker: "a",
      action: "point",
      presets: {
        ja: { text: "もちろん！失敗するたびに早く学んで強くなれるんだ。", pron: "mochiron! shippai suru tabi ni hayaku manande tsuyoku nareru nda." },
        fr: { text: "Bien sûr ! Les erreurs nous aident à apprendre plus vite.", pron: "بيان سور! ليزيرور نوزيد أ أبروندر بلو فيت." },
        es: { text: "¡Por supuesto! Los errores nos ayudan a aprender más rápido.", pron: "بور سوبويستو! لوس إيروريس نوس أيودان أ أبريندر ماس رابيدو." },
        de: { text: "Natürlich! Fehler helfen uns, schneller zu lernen.", pron: "ناتورليش! فيلر هيلفن أونس، شنيلر تسو ليرنن." },
        ko: { text: "물론이지! 실수를 통해 더 빨리 배우고 강해져.", pron: "mulloniji! silsu-reul tonghae deo ppalli baeugo ganghaejyeo." },
        zh: { text: "当然啦！错误能帮助我们学得更快、更坚强。", pron: "Dāngrán la! Cuòwù néng bāngzhù wǒmen xué de gèng kuài, gèng jiānqiáng." },
      },
    },
    {
      en: "Alright then, let's try one more time together!",
      ar: "حسناً إذاً، لنجرب مرةً أخرى معاً!",
      speaker: "b",
      action: "wave",
      presets: {
        ja: { text: "よし、それじゃあ一緒にもう一度やってみよう！", pron: "yoshi, sorejaa issho ni mou ichido yatte miyou!" },
        fr: { text: "Très bien, alors essayons encore une fois ensemble !", pron: "تريه بيان، ألور إيسيون أونكور أون فوا أونسومبل!" },
        es: { text: "Muy bien, ¡entonces intentémoslo una vez más juntos!", pron: "موي بيان، إنتونثيس إنتينتيموسلو أونا بيث ماس خونتوس!" },
        de: { text: "Na gut, dann versuchen wir es gemeinsam noch einmal!", pron: "نا غوت، دان فيرزوخن فير إس غيماينزام نوخ أينمال!" },
        ko: { text: "좋아, 그럼 같이 한 번 더 해 보자!", pron: "joa, geureom gachi han beon deo hae boja!" },
        zh: { text: "好呀，那我们一起再试一次吧！", pron: "Hǎo ya, nà wǒmen yìqǐ zài shì yí cì ba!" },
      },
    },
    {
      en: "You did it! I knew you could do anything with practice.",
      ar: "لقد فعلتها! كنت أعلم أنك تستطيع فعل أي شيء بالتدريب.",
      speaker: "a",
      action: "happy",
      presets: {
        ja: { text: "やったね！練習すれば何でもできるって信じてたよ。", pron: "yatta ne! renshuu sureba nandemo dekiru tte shinjiteta yo." },
        fr: { text: "Bravo ! Je savais que tu réussirais avec de l'entraînement.", pron: "برافو! جو سافيه كو تو ريوسيريه أفيك دو لونتريينمون." },
        es: { text: "¡Lo lograste! Sabía que podías hacerlo con práctica.", pron: "لو لوغراستي! سابيا كي بودياس أثيرلو كون براكتيكا." },
        de: { text: "Du hast es geschafft! Mit Übung kannst du alles schaffen.", pron: "دو هاست إس غيشافت! ميت أوبونغ كانست دو آلس شافن." },
        ko: { text: "해냈구나! 연습하면 무엇이든 할 수 있을 줄 알았어.", pron: "haenaetguna! yeonseuphamyeon mueosideun hal su isseul jul arasseo." },
        zh: { text: "你做到了！我就知道只要练习什么都能成功。", pron: "Nǐ zuòdào le! Wǒ jiù zhīdào zhǐyào liànxí shénme dōu néng chénggōng." },
      },
    },
  ],
];

export function buildFallbackSceneSeeds(
  episodeIndex: number,
  partNumber: number,
): FallbackCueSeed[] {
  const safeIdx = Math.abs((episodeIndex || 1) + (partNumber || 1) - 1);
  return FALLBACK_SCENE_SCRIPTS[safeIdx % FALLBACK_SCENE_SCRIPTS.length];
}

export function buildTimedFallbackCues(opts: {
  episodeIndex: number;
  partNumber: number;
  startSec: number;
  endSec: number;
  lang: string;
  uiLang?: string;
  translateLine?: (en: string) => { text: string; pron?: string } | null;
}): RealCartoonCue[] {
  const seeds = buildFallbackSceneSeeds(opts.episodeIndex, opts.partNumber);
  const start = Number(opts.startSec) || 0;
  const rawEnd = Number(opts.endSec) || start + 60;
  const span = Math.max(12, rawEnd - start);
  const slot = span / Math.max(1, seeds.length);
  const baseLang = (opts.lang || "en").split("-")[0].toLowerCase();
  const uiBase = (opts.uiLang || "ar").split("-")[0].toLowerCase();
  const isArabicLearning = baseLang === "ar";

  return seeds.map((seed, idx) => {
    const cStart = Number((start + idx * slot + 0.4).toFixed(2));
    const cEnd = Number((start + (idx + 1) * slot - 0.35).toFixed(2));
    const preset = seed.presets?.[baseLang] ?? seed.presets?.[opts.lang];
    const dictHit = !preset && opts.translateLine ? opts.translateLine(seed.en) : null;
    const targetText = preset?.text || dictHit?.text || seed.en;
    const translation = isArabicLearning
      ? seed.en
      : uiBase === "en"
        ? seed.en
        : seed.ar;
    return {
      startSec: cStart,
      endSec: Math.max(cStart + 1.5, cEnd),
      en: targetText,
      ar: translation,
      pron: isArabicLearning ? "" : preset?.pron || dictHit?.pron || "",
      speaker: seed.speaker,
      action: seed.action,
    };
  });
}
