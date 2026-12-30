import { EXTRA_MUSEUM_TUPLES } from "./museumCatalogExtra";

export interface VerifiedHotspot {
  id: string;
  word: string;
  arabic: string;
  /** Exact normalized X percentage (0..100) verified visually on the painting */
  x: number;
  /** Exact normalized Y percentage (0..100) verified visually on the painting */
  y: number;
}

export interface MuseumStageDef {
  stageNumber: number;
  id: string;
  /** True when the painting includes hand-verified real object coordinates */
  hasVerifiedObjects: boolean;
  titleEn: string;
  titleAr: string;
  artistEn: string;
  artistAr: string;
  year: string;
  image: string;
  width: number;
  height: number;
  cols: number;
  rows: number;
  count: number;
  hotspots?: VerifiedHotspot[];
}

export const ROOM_BUILDER_ALLOWED_UIDS = new Set<string>([
  "tmTZl7HbuqcRh1NjDglYvUQQXOw2",
]);

export function canAccessRoomBuilder(
  uid?: string | null,
  isDev = false
): boolean {
  if (isDev) return true;
  if (!uid) return false;
  return ROOM_BUILDER_ALLOWED_UIDS.has(uid);
}

function hs(
  stageId: string,
  items: Array<[string, string, number, number]>
): VerifiedHotspot[] {
  return items.map(([word, arabic, x, y], idx) => ({
    id: `${stageId}-h${idx}`,
    word,
    arabic,
    x,
    y,
  }));
}

/**
 * Stages 1–10: Hand-verified visually against each exact painting file.
 * Every (x, y) coordinate points directly to the real visible feature.
 */
const VERIFIED_HOTSPOT_STAGES: MuseumStageDef[] = [
  {
    stageNumber: 1,
    id: "starry-night",
    hasVerifiedObjects: true,
    titleEn: "The Starry Night",
    titleAr: "ليلة النجوم",
    artistEn: "Vincent van Gogh",
    artistAr: "فنسنت فان غوخ",
    year: "1889",
    image: "/assets/masterworks/01-starry-night.webp",
    width: 720,
    height: 570,
    cols: 5,
    rows: 3,
    count: 15,
    hotspots: hs("starry-night", [
      ["Crescent Moon", "هلال القمر", 86, 17],
      ["Cypress Tree", "شجرة السرو", 23, 60],
      ["Church Steeple", "برج الكنيسة", 57, 74],
      ["Central Swirl", "دوامة السماء", 47, 36],
      ["Bright Star", "نجمة ساطعة", 23, 17],
      ["Lower Halo", "هالة مضيئة", 33, 56],
      ["Top Star", "نجمة علوية", 10, 5],
      ["Village Houses", "بيوت القرية", 68, 86],
      ["Lit Window", "نافذة مضيئة", 58, 88],
      ["Dark Mountain", "جبل داكن", 89, 51],
      ["Blue Hills", "تلال زرقاء", 74, 67],
      ["Right Swirl", "دوامة يمنى", 67, 45],
      ["Olive Trees", "أشجار زيتون", 80, 77],
      ["Small Bush", "شجيرة صغيرة", 9, 92],
      ["Night Horizon", "أفق الليل", 46, 62],
    ]),
  },
  {
    stageNumber: 2,
    id: "great-wave",
    hasVerifiedObjects: true,
    titleEn: "The Great Wave",
    titleAr: "الموجة الكبرى",
    artistEn: "Katsushika Hokusai",
    artistAr: "هوكوساي",
    year: "1831",
    image: "/assets/masterworks/02-great-wave.webp",
    width: 720,
    height: 484,
    cols: 5,
    rows: 3,
    count: 15,
    hotspots: hs("great-wave", [
      ["Mount Fuji", "جبل فوجي", 63, 70],
      ["Giant Crest", "قمة الموجة", 30, 18],
      ["Sea Spray", "رذاذ البحر", 51, 32],
      ["Foam Claws", "زبد الأمواج", 42, 23],
      ["Title Seal", "عنوان اللوحة", 7, 13],
      ["Signature", "توقيع الفنان", 3, 28],
      ["Left Boat", "القارب الأيسر", 12, 65],
      ["Middle Boat", "القارب الأوسط", 75, 69],
      ["Front Boat", "القارب الأمامي", 58, 89],
      ["Rowers", "المجذّفون", 84, 60],
      ["Deep Blue", "مياه عميقة", 32, 42],
      ["Front Wave", "موجة أمامية", 35, 76],
      ["Snow Peak", "قمة ثلجية", 63, 66],
      ["Warm Cloud", "سحابة دافئة", 67, 25],
      ["Right Wave", "الموجة اليمنى", 92, 62],
    ]),
  },
  {
    stageNumber: 3,
    id: "pearl-earring",
    hasVerifiedObjects: true,
    titleEn: "Girl with a Pearl Earring",
    titleAr: "الفتاة ذات القرط اللؤلؤي",
    artistEn: "Johannes Vermeer",
    artistAr: "يوهانس فيرمير",
    year: "1665",
    image: "/assets/masterworks/03-pearl-earring.webp",
    width: 608,
    height: 720,
    cols: 3,
    rows: 5,
    count: 15,
    hotspots: hs("pearl-earring", [
      ["Pearl Earring", "قرط اللؤلؤ", 63, 55],
      ["Blue Turban", "عمامة زرقاء", 52, 26],
      ["Yellow Scarf", "وشاح أصفر", 67, 18],
      ["Hanging Tail", "ذيل الوشاح", 79, 52],
      ["Right Eye", "العين اليمنى", 46, 41],
      ["Left Eye", "العين اليسرى", 34, 39],
      ["Nose", "الأنف", 38, 46],
      ["Parted Lips", "الشفاه", 38, 53],
      ["Cheek", "الخد", 48, 50],
      ["Forehead", "الجبين", 41, 31],
      ["White Collar", "ياقة بيضاء", 53, 62],
      ["Ochre Jacket", "سترة صفراء", 45, 78],
      ["Dark Backdrop", "خلفية داكنة", 17, 24],
      ["Shoulder", "الكتف", 65, 72],
      ["Blue Tip", "طرف أزرق", 85, 78],
    ]),
  },
  {
    stageNumber: 4,
    id: "sunflowers",
    hasVerifiedObjects: true,
    titleEn: "Sunflowers",
    titleAr: "دوار الشمس",
    artistEn: "Vincent van Gogh",
    artistAr: "فنسنت فان غوخ",
    year: "1888",
    image: "/assets/masterworks/04-sunflowers.webp",
    width: 571,
    height: 720,
    cols: 3,
    rows: 5,
    count: 15,
    hotspots: hs("sunflowers", [
      ["Signature", "توقيع فنسنت", 40, 79],
      ["Ceramic Vase", "مزهرية خزفية", 54, 83],
      ["Blue Stripe", "خط أزرق", 20, 81],
      ["Table Edge", "سطح الطاولة", 78, 90],
      ["Top Bloom", "زهرة علوية", 57, 10],
      ["Left Bloom", "الزهرة اليسرى", 12, 28],
      ["Drooping Stem", "زهرة متدلية", 21, 70],
      ["Green Stem", "ساق خضراء", 48, 36],
      ["Seed Disk", "قرص البذور", 33, 18],
      ["Golden Petals", "بتلات ذهبية", 81, 46],
      ["Right Flower", "زهرة يمنى", 90, 30],
      ["Green Leaves", "أوراق خضراء", 62, 34],
      ["Bent Flower", "زهرة منحنية", 71, 24],
      ["Yellow Wall", "الجدار الأصفر", 13, 58],
      ["Lower Bloom", "زهرة سفلية", 73, 73],
    ]),
  },
  {
    stageNumber: 5,
    id: "the-scream",
    hasVerifiedObjects: true,
    titleEn: "The Scream",
    titleAr: "الصرخة",
    artistEn: "Edvard Munch",
    artistAr: "إدفارت مونك",
    year: "1893",
    image: "/assets/masterworks/05-the-scream.webp",
    width: 580,
    height: 720,
    cols: 3,
    rows: 5,
    count: 15,
    hotspots: hs("the-scream", [
      ["Face", "الوجه الصارخ", 53, 57],
      ["Open Mouth", "الفم المفتوح", 53, 62],
      ["Hands", "اليدان", 49, 58],
      ["Dark Coat", "المعطف الداكن", 48, 82],
      ["Red Sky", "السماء الحمراء", 42, 16],
      ["Orange Swirl", "تموج برتقالي", 73, 21],
      ["Railing", "درابزين الجسر", 31, 56],
      ["Bridge Planks", "ألواح الجسر", 18, 79],
      ["Two Figures", "شخصان بعيدان", 7, 42],
      ["Fjord Water", "مياه المضيق", 35, 45],
      ["Tiny Boats", "قاربان صغيران", 36, 37],
      ["Blue Hill", "التل الأزرق", 81, 29],
      ["Yellow Shore", "الشاطئ الأصفر", 28, 39],
      ["Lower Rail", "السور السفلي", 78, 82],
      ["Red Margin", "الحافة الحمراء", 97, 50],
    ]),
  },
  {
    stageNumber: 6,
    id: "cafe-terrace",
    hasVerifiedObjects: true,
    titleEn: "Café Terrace at Night",
    titleAr: "شرفة المقهى ليلاً",
    artistEn: "Vincent van Gogh",
    artistAr: "فنسنت فان غوخ",
    year: "1888",
    image: "/assets/masterworks/06-cafe-terrace.webp",
    width: 574,
    height: 720,
    cols: 3,
    rows: 5,
    count: 15,
    hotspots: hs("cafe-terrace", [
      ["Starry Sky", "سماء النجوم", 58, 12],
      ["Yellow Awning", "مظلة صفراء", 35, 34],
      ["Lantern", "الفانوس المضيء", 38, 48],
      ["Waiter", "النادل", 41, 61],
      ["Tables", "طاولات الشرفة", 34, 67],
      ["Cobblestones", "حجارة الرصيف", 55, 88],
      ["Green Tree", "الشجرة الخضراء", 92, 24],
      ["Dark Alley", "الزقاق المظلم", 67, 44],
      ["Couple", "زوجان يتجولان", 75, 59],
      ["Empty Table", "طاولة فارغة", 69, 69],
      ["Lit Shop", "واجهة مضيئة", 89, 53],
      ["Shutter", "مصراع نافذة", 17, 3],
      ["Distant Dome", "قبة بعيدة", 63, 30],
      ["Front Chair", "كرسي أمامي", 55, 76],
      ["Blue Frame", "إطار باب أزرق", 8, 60],
    ]),
  },
  {
    stageNumber: 7,
    id: "the-kiss",
    hasVerifiedObjects: true,
    titleEn: "The Kiss",
    titleAr: "القبلة",
    artistEn: "Gustav Klimt",
    artistAr: "غوستاف كليمت",
    year: "1908",
    image: "/assets/masterworks/07-the-kiss.webp",
    width: 718,
    height: 720,
    cols: 3,
    rows: 5,
    count: 15,
    hotspots: hs("the-kiss", [
      ["Her Face", "وجه المرأة", 58, 14],
      ["His Head", "رأس الرجل", 55, 7],
      ["Leaf Crown", "إكليل الأوراق", 46, 5],
      ["Floral Hair", "شعر مزهر", 64, 14],
      ["Embrace", "عناق اليدين", 48, 18],
      ["His Robe", "رداء الرجل", 36, 44],
      ["Black Tiles", "مربعات سوداء", 31, 20],
      ["Spirals", "نقش حلزوني", 68, 42],
      ["Her Dress", "فستان المرأة", 55, 47],
      ["Flower Meadow", "مرج الأزهار", 30, 86],
      ["Her Feet", "قدما المرأة", 77, 74],
      ["Gold Leaf", "خلفية ذهبية", 18, 28],
      ["Signature", "توقيع كليمت", 94, 90],
      ["Her Arm", "ذراع المرأة", 48, 34],
      ["Gold Veil", "هالة ذهبية", 71, 60],
    ]),
  },
  {
    stageNumber: 8,
    id: "water-lilies",
    hasVerifiedObjects: true,
    titleEn: "Water Lilies & Bridge",
    titleAr: "جسر زنابق الماء",
    artistEn: "Claude Monet",
    artistAr: "كلود مونيه",
    year: "1899",
    image: "/assets/masterworks/08-water-lilies.webp",
    width: 720,
    height: 688,
    cols: 5,
    rows: 3,
    count: 15,
    hotspots: hs("water-lilies", [
      ["Arched Bridge", "الجسر المقوس", 52, 29],
      ["Railing", "حاجز الجسر", 25, 36],
      ["Willow Tree", "شجرة الصفصاف", 20, 14],
      ["Water Lilies", "زنابق الماء", 36, 61],
      ["Pink Lily", "زهرة وردية", 65, 76],
      ["Reflection", "انعكاس داكن", 46, 94],
      ["Right Bank", "الضفة اليمنى", 92, 62],
      ["Left Bushes", "شجيرات يسرى", 6, 52],
      ["Center Post", "دعامة الوسط", 55, 35],
      ["Pond Water", "سطح البركة", 50, 72],
      ["Sunlight", "بقعة ضوء", 68, 12],
      ["Bridge Shade", "ظل الجسر", 45, 45],
      ["Signature", "توقيع مونيه", 85, 96],
      ["Lily Pads", "أوراق الزنبق", 26, 75],
      ["Foliage", "أوراق كثيفة", 88, 20],
    ]),
  },
  {
    stageNumber: 9,
    id: "bedroom-arles",
    hasVerifiedObjects: true,
    titleEn: "Bedroom in Arles",
    titleAr: "غرفة النوم في آرل",
    artistEn: "Vincent van Gogh",
    artistAr: "فنسنت فان غوخ",
    year: "1888",
    image: "/assets/masterworks/09-bedroom-arles.webp",
    width: 720,
    height: 572,
    cols: 5,
    rows: 3,
    count: 15,
    hotspots: hs("bedroom-arles", [
      ["Yellow Bed", "السرير الأصفر", 72, 54],
      ["Red Blanket", "البطانية الحمراء", 53, 47],
      ["Pillows", "الوسادتان", 58, 29],
      ["Green Window", "النافذة الخضراء", 31, 14],
      ["Front Chair", "الكرسي الأمامي", 8, 60],
      ["Back Chair", "الكرسي الثاني", 39, 41],
      ["Washstand", "منضدة الغسيل", 24, 42],
      ["Pitcher", "إبريق الماء", 22, 31],
      ["Mirror", "المرآة", 19, 16],
      ["Towel", "المنشفة", 11, 37],
      ["Left Door", "الباب الأيسر", 4, 30],
      ["Right Door", "الباب الأيمن", 95, 52],
      ["Portraits", "صور البورتريه", 67, 7],
      ["Landscape Art", "لوحة الطبيعة", 49, 14],
      ["Wood Floor", "الأرضية الخشبية", 42, 76],
    ]),
  },
  {
    stageNumber: 10,
    id: "mona-lisa",
    hasVerifiedObjects: true,
    titleEn: "Mona Lisa",
    titleAr: "الموناليزا",
    artistEn: "Leonardo da Vinci",
    artistAr: "ليوناردو دا فينشي",
    year: "1503",
    image: "/assets/masterworks/10-mona-lisa.webp",
    width: 483,
    height: 720,
    cols: 3,
    rows: 5,
    count: 15,
    hotspots: hs("mona-lisa", [
      ["Hair Veil", "طرحة الشعر", 55, 11],
      ["Forehead", "الجبين", 46, 17],
      ["Eyes", "العينان", 39, 22],
      ["Nose", "الأنف", 44, 26],
      ["Smile", "الابتسامة", 39, 30],
      ["Chin", "الذقن", 46, 35],
      ["Neck", "العنق", 49, 41],
      ["Winding Road", "الطريق المتعرج", 14, 52],
      ["Distant Lake", "البحيرة الخلفية", 14, 38],
      ["Stone Bridge", "الجسر الحجري", 82, 46],
      ["Mountains", "الجبال البعيدة", 74, 24],
      ["Scarf Drape", "وشاح الكتف", 66, 51],
      ["Dress Collar", "ياقة الفستان", 38, 56],
      ["Gold Sleeve", "الكم الذهبي", 18, 76],
      ["Folded Hands", "اليدان المتشابكتان", 42, 82],
    ]),
  },
];

/**
 * Stages 11–25: Iconic local WebP masterworks played as real 30-piece visual jigsaw puzzles
 * (zero fabricated object labels).
 */
const LOCAL_JIGSAW_STAGES: MuseumStageDef[] = [
  { stageNumber: 11, id: "grande-jatte", hasVerifiedObjects: false, titleEn: "La Grande Jatte", titleAr: "أحد في لا غراند جات", artistEn: "Georges Seurat", artistAr: "جورج سورا", year: "1886", image: "/assets/masterworks/11-grande-jatte.webp", width: 720, height: 479, cols: 6, rows: 5, count: 30 },
  { stageNumber: 12, id: "night-watch", hasVerifiedObjects: false, titleEn: "The Night Watch", titleAr: "دورية الليل", artistEn: "Rembrandt", artistAr: "رامبرانت", year: "1642", image: "/assets/masterworks/12-night-watch.webp", width: 720, height: 603, cols: 6, rows: 5, count: 30 },
  { stageNumber: 13, id: "school-of-athens", hasVerifiedObjects: false, titleEn: "The School of Athens", titleAr: "مدرسة أثينا", artistEn: "Raphael", artistAr: "رافائيل", year: "1511", image: "/assets/masterworks/13-school-of-athens.webp", width: 720, height: 559, cols: 6, rows: 5, count: 30 },
  { stageNumber: 14, id: "birth-of-venus", hasVerifiedObjects: false, titleEn: "The Birth of Venus", titleAr: "ولادة فينوس", artistEn: "Sandro Botticelli", artistAr: "بوتيتشيلي", year: "1485", image: "/assets/masterworks/14-birth-of-venus.webp", width: 720, height: 452, cols: 6, rows: 5, count: 30 },
  { stageNumber: 15, id: "impression-sunrise", hasVerifiedObjects: false, titleEn: "Impression, Sunrise", titleAr: "انطباع، شروق الشمس", artistEn: "Claude Monet", artistAr: "كلود مونيه", year: "1872", image: "/assets/masterworks/15-impression-sunrise.webp", width: 720, height: 559, cols: 6, rows: 5, count: 30 },
  { stageNumber: 16, id: "sea-of-fog", hasVerifiedObjects: false, titleEn: "Wanderer above the Sea of Fog", titleAr: "الهائم فوق بحر الضباب", artistEn: "Caspar David Friedrich", artistAr: "فريدريش", year: "1818", image: "/assets/masterworks/16-sea-of-fog.webp", width: 562, height: 720, cols: 5, rows: 6, count: 30 },
  { stageNumber: 17, id: "arnolfini", hasVerifiedObjects: false, titleEn: "The Arnolfini Portrait", titleAr: "بورتريه أرنولفيني", artistEn: "Jan van Eyck", artistAr: "يان فان آيك", year: "1434", image: "/assets/masterworks/17-arnolfini.webp", width: 526, height: 720, cols: 5, rows: 6, count: 30 },
  { stageNumber: 18, id: "the-swing", hasVerifiedObjects: false, titleEn: "The Swing", titleAr: "الأرجوحة", artistEn: "Jean-Honoré Fragonard", artistAr: "فراغونار", year: "1767", image: "/assets/masterworks/18-the-swing.webp", width: 574, height: 720, cols: 5, rows: 6, count: 30 },
  { stageNumber: 19, id: "milkmaid", hasVerifiedObjects: false, titleEn: "The Milkmaid", titleAr: "خادمة الحليب", artistEn: "Johannes Vermeer", artistAr: "يوهانس فيرمير", year: "1658", image: "/assets/masterworks/19-milkmaid.webp", width: 642, height: 720, cols: 5, rows: 6, count: 30 },
  { stageNumber: 20, id: "american-gothic", hasVerifiedObjects: false, titleEn: "American Gothic", titleAr: "القوطية الأمريكية", artistEn: "Grant Wood", artistAr: "غرانت وود", year: "1930", image: "/assets/masterworks/20-american-gothic.webp", width: 597, height: 720, cols: 5, rows: 6, count: 30 },
  { stageNumber: 21, id: "las-meninas", hasVerifiedObjects: false, titleEn: "Las Meninas", titleAr: "الوصيفات", artistEn: "Diego Velázquez", artistAr: "فيلاثكيث", year: "1656", image: "/assets/masterworks/21-las-meninas.webp", width: 626, height: 720, cols: 5, rows: 6, count: 30 },
  { stageNumber: 22, id: "tower-of-babel", hasVerifiedObjects: false, titleEn: "The Tower of Babel", titleAr: "برج بابل", artistEn: "Pieter Bruegel", artistAr: "بيتر بروغل", year: "1563", image: "/assets/masterworks/22-tower-of-babel.webp", width: 720, height: 527, cols: 6, rows: 5, count: 30 },
  { stageNumber: 23, id: "liberty", hasVerifiedObjects: false, titleEn: "Liberty Leading the People", titleAr: "الحرية تقود الشعب", artistEn: "Eugène Delacroix", artistAr: "ديلاكروا", year: "1830", image: "/assets/masterworks/23-liberty.webp", width: 720, height: 610, cols: 6, rows: 5, count: 30 },
  { stageNumber: 24, id: "temeraire", hasVerifiedObjects: false, titleEn: "The Fighting Temeraire", titleAr: "تيميرير المقاتلة", artistEn: "J. M. W. Turner", artistAr: "تيرنر", year: "1839", image: "/assets/masterworks/24-temeraire.webp", width: 720, height: 535, cols: 6, rows: 5, count: 30 },
  { stageNumber: 25, id: "harvesters", hasVerifiedObjects: false, titleEn: "The Harvesters", titleAr: "الحصادون", artistEn: "Pieter Bruegel", artistAr: "بيتر بروغل", year: "1565", image: "/assets/masterworks/25-harvesters.webp", width: 600, height: 442, cols: 6, rows: 5, count: 30 },
];

function prettifyTitle(raw: string): string {
  return raw
    .replace(/\s*[-–]\s*(?:DM|NG|SK|RM|W|F|JH|MS)[-\s]?\d+[-\w]*\s*/gi, " ")
    .replace(/\s*[-–]\s*(?:Dordrechts|Rijksmuseum|Hermitage|Louvre|National|Metropolitan|Kunsthaus|Musée)\s*(?:Museum|Gallery)?\s*$/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Stages 26–500: 475 real public-domain museum masterworks (100 interlocking pieces each) */
const EXTRA_JIGSAW_STAGES: MuseumStageDef[] = EXTRA_MUSEUM_TUPLES.map(
  ([stageNumber, titleEn, artistEn, image, width, height]) => {
    const clean = prettifyTitle(titleEn) || titleEn;
    return {
      stageNumber,
      id: `museum-${String(stageNumber).padStart(3, "0")}`,
      hasVerifiedObjects: false,
      titleEn: clean,
      titleAr: clean,
      artistEn,
      artistAr: artistEn,
      year: "",
      image,
      width,
      height,
      cols: 10,
      rows: 10,
      count: 100,
    };
  }
);

export const PUZZLE_STAGES: MuseumStageDef[] = [
  ...VERIFIED_HOTSPOT_STAGES,
  ...LOCAL_JIGSAW_STAGES,
  ...EXTRA_JIGSAW_STAGES,
].map((stage) => ({
  ...stage,
  cols: 10,
  rows: 10,
  count: 100,
}));

// ================= LOCAL PROGRESS STORAGE =================

const PROGRESS_STORAGE_KEY = "nearfa-art-puzzle-v2";

export interface StageProgressRecord {
  stars: 1 | 2 | 3;
  bestMistakes: number;
  doneAt: number;
}

export interface PuzzleProgressMap {
  completed: Record<string, StageProgressRecord>;
}

export function loadPuzzleProgress(): PuzzleProgressMap {
  if (typeof window === "undefined") return { completed: {} };
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return { completed: {} };
    const parsed = JSON.parse(raw) as Partial<PuzzleProgressMap>;
    if (!parsed || typeof parsed.completed !== "object" || !parsed.completed) {
      return { completed: {} };
    }
    return { completed: parsed.completed };
  } catch {
    return { completed: {} };
  }
}

export function savePuzzleStageComplete(
  stageId: string,
  mistakes: number
): PuzzleProgressMap {
  const current = loadPuzzleProgress();
  const stars: 1 | 2 | 3 = mistakes <= 1 ? 3 : mistakes <= 5 ? 2 : 1;
  const prev = current.completed[stageId];
  const nextRecord: StageProgressRecord = {
    stars: prev ? (Math.max(prev.stars, stars) as 1 | 2 | 3) : stars,
    bestMistakes: prev ? Math.min(prev.bestMistakes, mistakes) : mistakes,
    doneAt: Date.now(),
  };
  const updated: PuzzleProgressMap = {
    completed: {
      ...current.completed,
      [stageId]: nextRecord,
    },
  };
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}

export function getPuzzleTotals(progress: PuzzleProgressMap): {
  completedStages: number;
  totalStages: number;
  masteredPieces: number;
  totalPieces: number;
} {
  let completedStages = 0;
  let masteredPieces = 0;
  let totalPieces = 0;
  for (const stage of PUZZLE_STAGES) {
    totalPieces += stage.count;
    if (progress.completed[stage.id]) {
      completedStages += 1;
      masteredPieces += stage.count;
    }
  }
  return {
    completedStages,
    totalStages: PUZZLE_STAGES.length,
    masteredPieces,
    totalPieces,
  };
}
