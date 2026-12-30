import type { MuseumStageDef, VerifiedHotspot } from "./roomBuilderData";

export interface PieceLearningEntry {
  word: string;
  arabic: string;
  ipa: string;
  /** True when matched directly to a hand-verified visible object on Stages 1–10 */
  isVerifiedObject: boolean;
  /** Real sampled average pigment tone from the painting's exact tile pixels (if readable) */
  pigment?: PigmentTone | null;
}

export interface ArtVocabItem {
  word: string;
  arabic: string;
  ipa: string;
}

export interface PigmentTone {
  nameEn: string;
  nameAr: string;
  ipa: string;
  hex: string;
}

/**
 * 100 real, high-value Fine-Art, Light, Color, Composition & Nature vocabulary words.
 * Every single piece (1..100) in any 10x10 jigsaw stage maps to a UNIQUE word from this bank
 * (or to an exact hand-verified visible object on Stages 1–10).
 * Zero fabricated object claims on paintings!
 */
export const ART_VOCAB_BANK_100: readonly ArtVocabItem[] = [
  // Composition & Form (20)
  { word: "Composition", arabic: "تكوين اللوحة", ipa: "/ˌkɒmpəˈzɪʃən/" },
  { word: "Perspective", arabic: "منظور بصري", ipa: "/pəˈspektɪv/" },
  { word: "Horizon", arabic: "خط الأفق", ipa: "/həˈraɪzən/" },
  { word: "Foreground", arabic: "المقدمة", ipa: "/ˈfɔːɡraʊnd/" },
  { word: "Background", arabic: "الخلفية", ipa: "/ˈbækɡraʊnd/" },
  { word: "Midground", arabic: "العمق الأوسط", ipa: "/ˈmɪdɡraʊnd/" },
  { word: "Silhouette", arabic: "ظلّ محدّد", ipa: "/ˌsɪluˈet/" },
  { word: "Contour", arabic: "خط محيطي", ipa: "/ˈkɒntʊə/" },
  { word: "Proportion", arabic: "تناسب الأبعاد", ipa: "/prəˈpɔːʃən/" },
  { word: "Symmetry", arabic: "تناظر متوازن", ipa: "/ˈsɪmətri/" },
  { word: "Balance", arabic: "توازن بصري", ipa: "/ˈbæləns/" },
  { word: "Harmony", arabic: "انسجام لوني", ipa: "/ˈhɑːməni/" },
  { word: "Focal Point", arabic: "نقطة التركيز", ipa: "/ˈfəʊkəl pɔɪnt/" },
  { word: "Depth", arabic: "عمق المشهد", ipa: "/depθ/" },
  { word: "Scale", arabic: "مقياس الرسم", ipa: "/skeɪl/" },
  { word: "Geometry", arabic: "هندسة الشكل", ipa: "/dʒiˈɒmətri/" },
  { word: "Curve", arabic: "انحناء ناعم", ipa: "/kɜːv/" },
  { word: "Diagonal", arabic: "خط قطري", ipa: "/daɪˈæɡənəl/" },
  { word: "Framing", arabic: "تأطير بصري", ipa: "/ˈfreɪmɪŋ/" },
  { word: "Vanishing Point", arabic: "نقطة التلاشي", ipa: "/ˈvænɪʃɪŋ pɔɪnt/" },

  // Light, Shadow & Atmosphere (20)
  { word: "Chiaroscuro", arabic: "تباين الضوء والظل", ipa: "/ˌkjɑːrəˈskʊərəʊ/" },
  { word: "Luminosity", arabic: "إشراق الضوء", ipa: "/ˌluːmɪˈnɒsəti/" },
  { word: "Atmosphere", arabic: "أجواء المشهد", ipa: "/ˈætməsfɪə/" },
  { word: "Radiance", arabic: "توهّج ناعم", ipa: "/ˈreɪdiəns/" },
  { word: "Twilight", arabic: "الشفق", ipa: "/ˈtwaɪlaɪt/" },
  { word: "Dusk", arabic: "الغسق", ipa: "/dʌsk/" },
  { word: "Dawn", arabic: "الفجر", ipa: "/dɔːn/" },
  { word: "Glow", arabic: "بريق دافئ", ipa: "/ɡləʊ/" },
  { word: "Reflection", arabic: "انعكاس الضوء", ipa: "/rɪˈflekʃən/" },
  { word: "Shimmer", arabic: "تألّق متموج", ipa: "/ˈʃɪmə/" },
  { word: "Glare", arabic: "وهج ساطع", ipa: "/ɡleə/" },
  { word: "Haze", arabic: "ضبابية خفيفة", ipa: "/heɪz/" },
  { word: "Mist", arabic: "ضباب ناعم", ipa: "/mɪst/" },
  { word: "Shadow", arabic: "الظل", ipa: "/ˈʃædəʊ/" },
  { word: "Highlight", arabic: "لمسة ضوء", ipa: "/ˈhaɪlaɪt/" },
  { word: "Penumbra", arabic: "شبه الظل", ipa: "/pɪˈnʌmbrə/" },
  { word: "Backlight", arabic: "إضاءة خلفية", ipa: "/ˈbæklaɪt/" },
  { word: "Sunbeam", arabic: "شعاع شمس", ipa: "/ˈsʌnbiːm/" },
  { word: "Overcast", arabic: "سماء غائمة", ipa: "/ˌəʊvəˈkɑːst/" },
  { word: "Stillness", arabic: "سكون المشهد", ipa: "/ˈstɪlnəs/" },

  // Color & Pigments (20)
  { word: "Pigment", arabic: "صبغة لونية", ipa: "/ˈpɪɡmənt/" },
  { word: "Palette", arabic: "لوحة الألوان", ipa: "/ˈpælət/" },
  { word: "Hue", arabic: "درجة اللون", ipa: "/hjuː/" },
  { word: "Tint", arabic: "ظل فاتح", ipa: "/tɪnt/" },
  { word: "Shade", arabic: "ظل داكن", ipa: "/ʃeɪd/" },
  { word: "Tone", arabic: "نغمة لونية", ipa: "/təʊn/" },
  { word: "Contrast", arabic: "تباين لوني", ipa: "/ˈkɒntrɑːst/" },
  { word: "Saturation", arabic: "تَشبُّع اللون", ipa: "/ˌsætʃəˈreɪʃən/" },
  { word: "Warmth", arabic: "دفء اللون", ipa: "/wɔːmθ/" },
  { word: "Ochre", arabic: "مغرة ذهبية", ipa: "/ˈəʊkə/" },
  { word: "Sienna", arabic: "سيينا محروقة", ipa: "/siˈenə/" },
  { word: "Umber", arabic: "بنّي أرضي", ipa: "/ˈʌmbə/" },
  { word: "Cobalt", arabic: "أزرق كوبالت", ipa: "/ˈkəʊbɒlt/" },
  { word: "Cerulean", arabic: "أزرق سماوي صافي", ipa: "/səˈruːliən/" },
  { word: "Ultramarine", arabic: "لازوردي عميق", ipa: "/ˌʌltrəməˈriːn/" },
  { word: "Vermilion", arabic: "أحمر قرمزي مشرق", ipa: "/vəˈmɪljən/" },
  { word: "Crimson", arabic: "قرمزي داكن", ipa: "/ˈkrɪmzən/" },
  { word: "Emerald", arabic: "زمردي", ipa: "/ˈemərəld/" },
  { word: "Ivory", arabic: "عاجي ناعم", ipa: "/ˈaɪvəri/" },
  { word: "Sepia", arabic: "بني عتيق", ipa: "/ˈsiːpiə/" },

  // Technique & Texture (20)
  { word: "Brushstroke", arabic: "ضربة فرشاة", ipa: "/ˈbrʌʃstrəʊk/" },
  { word: "Impasto", arabic: "طبقة طلاء سميكة", ipa: "/ɪmˈpæstəʊ/" },
  { word: "Glaze", arabic: "طبقة لونية شفافة", ipa: "/ɡleɪz/" },
  { word: "Canvas", arabic: "قماش اللوحة", ipa: "/ˈkænvəs/" },
  { word: "Texture", arabic: "ملمس السطح", ipa: "/ˈtekstʃə/" },
  { word: "Layering", arabic: "تراكم الطبقات", ipa: "/ˈleɪərɪŋ/" },
  { word: "Blending", arabic: "دمج الألوان", ipa: "/ˈblendɪŋ/" },
  { word: "Gradient", arabic: "تدرّج لوني", ipa: "/ˈɡreɪdiənt/" },
  { word: "Stroke", arabic: "لمسة رسم", ipa: "/strəʊk/" },
  { word: "Wash", arabic: "غسيل لوني خفيف", ipa: "/wɒʃ/" },
  { word: "Stipple", arabic: "تنقيط فني", ipa: "/ˈstɪpəl/" },
  { word: "Varnish", arabic: "ورنيش الحماية", ipa: "/ˈvɑːnɪʃ/" },
  { word: "Medium", arabic: "وسيط الرسم", ipa: "/ˈmiːdiəm/" },
  { word: "Pigmentation", arabic: "تصبّغ غني", ipa: "/ˌpɪɡmenˈteɪʃən/" },
  { word: "Underpainting", arabic: "طبقة تأسيسية", ipa: "/ˈʌndəpeɪntɪŋ/" },
  { word: "Masterpiece", arabic: "تحفة فنية", ipa: "/ˈmɑːstəpiːs/" },
  { word: "Gallery", arabic: "معرض فني", ipa: "/ˈɡæləri/" },
  { word: "Museum", arabic: "متحف", ipa: "/mjuːˈziːəm/" },
  { word: "Curator", arabic: "أمين المعرض", ipa: "/kjʊəˈreɪtə/" },
  { word: "Heritage", arabic: "تراث فني", ipa: "/ˈherɪtɪdʒ/" },

  // Mood, Craft & Aesthetic (20)
  { word: "Serenity", arabic: "سكينة وصفاء", ipa: "/səˈrenəti/" },
  { word: "Tranquility", arabic: "هدوء عميق", ipa: "/træŋˈkwɪləti/" },
  { word: "Poise", arabic: "اتزان وأناقة", ipa: "/pɔɪz/" },
  { word: "Elegance", arabic: "رُقي بصري", ipa: "/ˈelɪɡəns/" },
  { word: "Subtlety", arabic: "دقّة ورهافة", ipa: "/ˈsʌtəlti/" },
  { word: "Grace", arabic: "رشاقة فنية", ipa: "/ɡreɪs/" },
  { word: "Solitude", arabic: "عزلة هادئة", ipa: "/ˈsɒlɪtjuːd/" },
  { word: "Nostalgia", arabic: "حنين للماضي", ipa: "/nɒˈstældʒə/" },
  { word: "Timeless", arabic: "خالد عبر الزمن", ipa: "/ˈtaɪmləs/" },
  { word: "Vivid", arabic: "حيوي ومشرق", ipa: "/ˈvɪvɪd/" },
  { word: "Muted", arabic: "هادئ ومنخفض الحدة", ipa: "/ˈmjuːtɪd/" },
  { word: "Delicate", arabic: "رقيق ودقيق", ipa: "/ˈdelɪkət/" },
  { word: "Expressive", arabic: "تعبيري", ipa: "/ɪkˈspresɪv/" },
  { word: "Refined", arabic: "مُتقن وراقٍ", ipa: "/rɪˈfaɪnd/" },
  { word: "Organic", arabic: "طبيعي وعضوي", ipa: "/ɔːˈɡænɪk/" },
  { word: "Fluidity", arabic: "انسيابية الحركة", ipa: "/fluːˈɪdəti/" },
  { word: "Rhythm", arabic: "إيقاع بصري", ipa: "/ˈrɪðəm/" },
  { word: "Impression", arabic: "انطباع فني", ipa: "/ɪmˈpreʃən/" },
  { word: "Resonance", arabic: "صدى شعوري", ipa: "/ˈrezənəns/" },
  { word: "Craftsmanship", arabic: "حرفية متقنة", ipa: "/ˈkrɑːftsmənʃɪp/" },
];

/** Concise IPA map for the 150 hand-verified object words on Stages 1–10 */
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

/**
 * Builds an exact 100-item mapping for a 10x10 jigsaw stage.
 * - On Stages 1–10, any cell containing a hand-verified (x, y) hotspot uses THAT true visible object!
 * - All remaining cells receive a UNIQUE word from the 100-word Fine-Art Vocabulary Bank.
 */
export function buildStagePieceWordMap(
  stage: MuseumStageDef
): PieceLearningEntry[] {
  const total = stage.cols * stage.rows;
  const result: Array<PieceLearningEntry | null> = new Array(total).fill(null);
  const usedWords = new Set<string>();

  // 1) Pin every hand-verified object directly onto the jigsaw cell that contains its exact (x, y)
  if (stage.hotspots && stage.hotspots.length > 0) {
    const pickBestIndex = (hs: VerifiedHotspot): number => {
      const targetCol = Math.min(stage.cols - 1, Math.max(0, Math.floor((hs.x / 100) * stage.cols)));
      const targetRow = Math.min(stage.rows - 1, Math.max(0, Math.floor((hs.y / 100) * stage.rows)));
      const direct = targetRow * stage.cols + targetCol;
      if (!result[direct]) return direct;

      // Nearest unoccupied cell (e.g. two features slightly close together)
      let bestIdx = direct;
      let bestDist = Infinity;
      for (let r = 0; r < stage.rows; r++) {
        for (let c = 0; c < stage.cols; c++) {
          const idx = r * stage.cols + c;
          if (result[idx]) continue;
          const dist = Math.hypot(c - targetCol, r - targetRow);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = idx;
          }
        }
      }
      return bestIdx;
    };

    for (const hs of stage.hotspots) {
      const idx = pickBestIndex(hs);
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

  // 2) Fill remaining tiles uniquely from the 100-word Fine-Art vocabulary bank
  const shuffledBank = seededShuffle(ART_VOCAB_BANK_100, stage.stageNumber * 41 + 19).filter(
    (item) => !usedWords.has(item.word.toLowerCase())
  );
  let cursor = 0;
  for (let i = 0; i < total; i++) {
    if (result[i]) continue;
    const item = shuffledBank[cursor % shuffledBank.length];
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

// ================= ON-DEVICE CANVAS PIGMENT SAMPLER =================

function rgbToHex(r: number, g: number, b: number): string {
  const toH = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function describePigment(r: number, g: number, b: number): PigmentTone {
  const [h, s, l] = rgbToHsl(r, g, b);
  const hex = rgbToHex(r, g, b);

  // Neutral / low saturation tones
  if (s < 0.13) {
    if (l < 0.16) return { nameEn: "Obsidian Shadow", nameAr: "ظل أسود عميق", ipa: "/əbˈsɪdiən/", hex };
    if (l < 0.34) return { nameEn: "Charcoal Gray", nameAr: "رمادي فحمي", ipa: "/ˈtʃɑːkəʊl/", hex };
    if (l < 0.62) return { nameEn: "Stone Gray", nameAr: "رمادي حجري", ipa: "/stəʊn ɡreɪ/", hex };
    if (l < 0.84) return { nameEn: "Warm Linen", nameAr: "كتّاني دافئ", ipa: "/wɔːm ˈlɪnɪn/", hex };
    return { nameEn: "Soft Ivory", nameAr: "عاجي ناعم", ipa: "/sɒft ˈaɪvəri/", hex };
  }

  // Chromatic museum pigments
  if (h < 18 || h >= 342) {
    if (l < 0.36) return { nameEn: "Deep Crimson", nameAr: "قرمزي عميق", ipa: "/diːp ˈkrɪmzən/", hex };
    if (s > 0.42) return { nameEn: "Terracotta Red", nameAr: "أحمر طيني دافئ", ipa: "/ˌterəˈkɒtə/", hex };
    return { nameEn: "Muted Rose", nameAr: "وردي هادئ", ipa: "/ˈmjuːtɪd rəʊz/", hex };
  }
  if (h < 42) {
    if (l < 0.32) return { nameEn: "Dark Umber", nameAr: "بنّي أرضي داكن", ipa: "/dɑːk ˈʌmbə/", hex };
    if (l < 0.56) return { nameEn: "Burnt Sienna", nameAr: "سيينا محروقة", ipa: "/bɜːnt siˈenə/", hex };
    return { nameEn: "Warm Amber", nameAr: "عنبري دافئ", ipa: "/wɔːm ˈæmbə/", hex };
  }
  if (h < 68) {
    if (l < 0.42) return { nameEn: "Antique Olive", nameAr: "زيتوني عتيق", ipa: "/ænˈtiːk ˈɒlɪv/", hex };
    if (l > 0.72) return { nameEn: "Cream Gold", nameAr: "ذهبي كريمي", ipa: "/kriːm ɡəʊld/", hex };
    return { nameEn: "Warm Ochre", nameAr: "مغرة ذهبية دافئة", ipa: "/wɔːm ˈəʊkə/", hex };
  }
  if (h < 158) {
    if (l < 0.28) return { nameEn: "Forest Pine", nameAr: "أخضر غابات داكن", ipa: "/ˈfɒrɪst paɪn/", hex };
    if (s < 0.32) return { nameEn: "Muted Sage", nameAr: "مريمي هادئ", ipa: "/ˈmjuːtɪd seɪdʒ/", hex };
    return { nameEn: "Meadow Green", nameAr: "أخضر المرج", ipa: "/ˈmedəʊ ɡriːn/", hex };
  }
  if (h < 205) {
    if (l < 0.34) return { nameEn: "Deep Teal", nameAr: "فيروزي عميق", ipa: "/diːp tiːl/", hex };
    return { nameEn: "Soft Cerulean", nameAr: "أزرق سماوي ناعم", ipa: "/sɒft səˈruːliən/", hex };
  }
  if (h < 252) {
    if (l < 0.28) return { nameEn: "Prussian Blue", nameAr: "أزرق بروسي داكن", ipa: "/ˈprʌʃən bluː/", hex };
    if (l > 0.66) return { nameEn: "Pale Sky", nameAr: "سماوي فاتح", ipa: "/peɪl skaɪ/", hex };
    return { nameEn: "Deep Cobalt", nameAr: "أزرق كوبالت عميق", ipa: "/diːp ˈkəʊbɒlt/", hex };
  }
  if (h < 295) {
    return { nameEn: "Twilight Indigo", nameAr: "نيلي الشفق", ipa: "/ˈtwaɪlaɪt ˈɪndɪɡəʊ/", hex };
  }
  return { nameEn: "Dusty Plum", nameAr: "أرجواني هادئ", ipa: "/ˈdʌsti plʌm/", hex };
}

const sampledCache = new Map<string, ImageData | null>();
let lastCacheUrl = "";

/**
 * Safely samples the real average RGB/HSL pigment of a single tile on a museum painting.
 * Gracefully returns null if CORS prevents reading pixels on an external host.
 */
export async function sampleTilePigment(
  imageUrl: string,
  col: number,
  row: number,
  cols: number,
  rows: number
): Promise<PigmentTone | null> {
  if (typeof window === "undefined") return null;
  try {
    let imgData = sampledCache.get(imageUrl);
    if (imgData === undefined) {
      if (lastCacheUrl && lastCacheUrl !== imageUrl) {
        sampledCache.delete(lastCacheUrl);
      }
      lastCacheUrl = imageUrl;

      imgData = await new Promise<ImageData | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.referrerPolicy = "no-referrer";
        img.onload = () => {
          try {
            const w = 100;
            const h = 100;
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (!ctx) return resolve(null);
            ctx.drawImage(img, 0, 0, w, h);
            resolve(ctx.getImageData(0, 0, w, h));
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = imageUrl;
      });
      sampledCache.set(imageUrl, imgData);
    }

    if (!imgData) return null;
    const w = imgData.width;
    const h = imgData.height;
    const x0 = Math.floor((col / cols) * w);
    const x1 = Math.max(x0 + 1, Math.floor(((col + 1) / cols) * w));
    const y0 = Math.floor((row / rows) * h);
    const y1 = Math.max(y0 + 1, Math.floor(((row + 1) / rows) * h));

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;
    const d = imgData.data;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * w + x) * 4;
        rSum += d[i];
        gSum += d[i + 1];
        bSum += d[i + 2];
        count += 1;
      }
    }
    if (count === 0) return null;
    return describePigment(rSum / count, gSum / count, bSum / count);
  } catch {
    return null;
  }
}
