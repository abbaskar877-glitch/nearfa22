import type { KidsWorldId } from "./types";

export interface KidsLexiconEntry {
  artId: string;
  world: KidsWorldId;
  accentHex: string;
  ar: string;
  en: string;
  fr: string;
  de: string;
  es: string;
  it: string;
  pt: string;
  ru: string;
  tr: string;
  fa: string;
  zh: string;
  ja: string;
  ko: string;
  hi: string;
}

export const KIDS_LEXICON: KidsLexiconEntry[] = [
  // 1. ANIMALS (13 items)
  { artId: "cat", world: "animals", accentHex: "#F59E0B", ar: "قطة", en: "Cat", fr: "Chat", de: "Katze", es: "Gato", it: "Gatto", pt: "Gato", ru: "Кот", tr: "Kedi", fa: "گربه", zh: "猫", ja: "ねこ", ko: "고양이", hi: "बिल्ली" },
  { artId: "dog", world: "animals", accentHex: "#D97706", ar: "كلب", en: "Dog", fr: "Chien", de: "Hund", es: "Perro", it: "Cane", pt: "Cachorro", ru: "Собака", tr: "Köpek", fa: "سگ", zh: "狗", ja: "いぬ", ko: "강아지", hi: "कुत्ता" },
  { artId: "lion", world: "animals", accentHex: "#B45309", ar: "أسد", en: "Lion", fr: "Lion", de: "Löwe", es: "León", it: "Leone", pt: "Leão", ru: "Лев", tr: "Aslan", fa: "شیر", zh: "狮子", ja: "ライオン", ko: "사자", hi: "शेर" },
  { artId: "duck", world: "animals", accentHex: "#EAB308", ar: "بطة", en: "Duck", fr: "Canard", de: "Ente", es: "Pato", it: "Anatra", pt: "Pato", ru: "Утка", tr: "Ördek", fa: "اردک", zh: "鸭子", ja: "あひる", ko: "오리", hi: "बत्तख" },
  { artId: "sheep", world: "animals", accentHex: "#64748B", ar: "خروف", en: "Sheep", fr: "Mouton", de: "Schaf", es: "Oveja", it: "Pecora", pt: "Ovelha", ru: "Овца", tr: "Koyun", fa: "گوسفند", zh: "羊", ja: "ひつじ", ko: "양", hi: "भेड़" },
  { artId: "rabbit", world: "animals", accentHex: "#EC4899", ar: "أرنب", en: "Rabbit", fr: "Lapin", de: "Hase", es: "Conejo", it: "Coniglio", pt: "Coelho", ru: "Кролик", tr: "Tavşan", fa: "خرگوش", zh: "兔子", ja: "うさぎ", ko: "토끼", hi: "खरगोश" },
  { artId: "cow", world: "animals", accentHex: "#475569", ar: "بقرة", en: "Cow", fr: "Vache", de: "Kuh", es: "Vaca", it: "Mucca", pt: "Vaca", ru: "Корова", tr: "İnek", fa: "گاو", zh: "奶牛", ja: "うし", ko: "소", hi: "गाय" },
  { artId: "bird", world: "animals", accentHex: "#0EA5E9", ar: "عصفور", en: "Bird", fr: "Oiseau", de: "Vogel", es: "Pájaro", it: "Uccello", pt: "Pássaro", ru: "Птица", tr: "Kuş", fa: "پرنده", zh: "小鸟", ja: "とり", ko: "새", hi: "पक्षी" },
  { artId: "elephant", world: "animals", accentHex: "#6366F1", ar: "فيل", en: "Elephant", fr: "Éléphant", de: "Elefant", es: "Elefante", it: "Elefante", pt: "Elefante", ru: "Слон", tr: "Fil", fa: "فیل", zh: "大象", ja: "ぞう", ko: "코끼리", hi: "हाथी" },
  { artId: "fish", world: "animals", accentHex: "#06B6D4", ar: "سمكة", en: "Fish", fr: "Poisson", de: "Fisch", es: "Pez", it: "Pesce", pt: "Peixe", ru: "Рыба", tr: "Balık", fa: "ماهی", zh: "鱼", ja: "さかな", ko: "물고기", hi: "मछली" },
  { artId: "butterfly", world: "animals", accentHex: "#A855F7", ar: "فراشة", en: "Butterfly", fr: "Papillon", de: "Schmetterling", es: "Mariposa", it: "Farfalla", pt: "Borboleta", ru: "Бабочка", tr: "Kelebek", fa: "پروانه", zh: "蝴蝶", ja: "ちょうちょ", ko: "나비", hi: "तितली" },
  { artId: "frog", world: "animals", accentHex: "#22C55E", ar: "ضفدع", en: "Frog", fr: "Grenouille", de: "Frosch", es: "Rana", it: "Rana", pt: "Sapo", ru: "Лягушка", tr: "Kurbağa", fa: "قورباغه", zh: "青蛙", ja: "かえる", ko: "개구리", hi: "मेंढक" },
  { artId: "fox", world: "animals", accentHex: "#EA580C", ar: "ثعلب", en: "Fox", fr: "Renard", de: "Fuchs", es: "Zorro", it: "Volpe", pt: "Raposa", ru: "Лиса", tr: "Tilki", fa: "روباه", zh: "狐狸", ja: "きつね", ko: "여우", hi: "लोमड़ी" },

  // 2. FOOD (10 items)
  { artId: "apple", world: "food", accentHex: "#EF4444", ar: "تفاحة", en: "Apple", fr: "Pomme", de: "Apfel", es: "Manzana", it: "Mela", pt: "Maçã", ru: "Яблоко", tr: "Elma", fa: "سیب", zh: "苹果", ja: "りんご", ko: "사과", hi: "सेब" },
  { artId: "banana", world: "food", accentHex: "#EAB308", ar: "موزة", en: "Banana", fr: "Banane", de: "Banane", es: "Plátano", it: "Banana", pt: "Banana", ru: "Банан", tr: "Muz", fa: "موز", zh: "香蕉", ja: "バナナ", ko: "바나나", hi: "केला" },
  { artId: "orange", world: "food", accentHex: "#F97316", ar: "برتقالة", en: "Orange", fr: "Orange", de: "Orange", es: "Naranja", it: "Arancia", pt: "Laranja", ru: "Апельсин", tr: "Portakal", fa: "پرتقال", zh: "橙子", ja: "オレンジ", ko: "오렌지", hi: "संतरा" },
  { artId: "lemon", world: "food", accentHex: "#FACC15", ar: "ليمون", en: "Lemon", fr: "Citron", de: "Zitrone", es: "Limón", it: "Limone", pt: "Limão", ru: "Лимон", tr: "Limon", fa: "لیمو", zh: "柠檬", ja: "レモン", ko: "레몬", hi: "नींबू" },
  { artId: "strawberry", world: "food", accentHex: "#E11D48", ar: "فراولة", en: "Strawberry", fr: "Fraise", de: "Erdbeere", es: "Fresa", it: "Fragola", pt: "Morango", ru: "Клубника", tr: "Çilek", fa: "توت‌فرنگی", zh: "草莓", ja: "いちご", ko: "딸기", hi: "स्ट्रॉबेरी" },
  { artId: "carrot", world: "food", accentHex: "#EA580C", ar: "جزر", en: "Carrot", fr: "Carotte", de: "Karotte", es: "Zanahoria", it: "Carota", pt: "Cenoura", ru: "Морковь", tr: "Havuç", fa: "هویج", zh: "胡萝卜", ja: "にんじん", ko: "당근", hi: "गाजर" },
  { artId: "corn", world: "food", accentHex: "#CA8A04", ar: "ذرة", en: "Corn", fr: "Maïs", de: "Mais", es: "Maíz", it: "Mais", pt: "Milho", ru: "Кукуруза", tr: "Mısır", fa: "ذرت", zh: "玉米", ja: "とうもろこし", ko: "옥수수", hi: "मक्का" },
  { artId: "milk", world: "food", accentHex: "#38BDF8", ar: "حليب", en: "Milk", fr: "Lait", de: "Milch", es: "Leche", it: "Latte", pt: "Leite", ru: "Молоко", tr: "Süt", fa: "شیر", zh: "牛奶", ja: "ぎゅうにゅう", ko: "우유", hi: "दूध" },
  { artId: "water", world: "food", accentHex: "#0EA5E9", ar: "ماء", en: "Water", fr: "Eau", de: "Wasser", es: "Agua", it: "Acqua", pt: "Água", ru: "Вода", tr: "Su", fa: "آب", zh: "水", ja: "みず", ko: "물", hi: "पानी" },
  { artId: "bread", world: "food", accentHex: "#B45309", ar: "خبز", en: "Bread", fr: "Pain", de: "Brot", es: "Pan", it: "Pane", pt: "Pão", ru: "Хлеб", tr: "Ekmek", fa: "نان", zh: "面包", ja: "パン", ko: "빵", hi: "रोटी" },

  // 3. FAMILY & BODY & HOME (17 items)
  { artId: "mama", world: "family", accentHex: "#EC4899", ar: "ماما", en: "Mom", fr: "Maman", de: "Mama", es: "Mamá", it: "Mamma", pt: "Mamãe", ru: "Мама", tr: "Anne", fa: "مامان", zh: "妈妈", ja: "ママ", ko: "엄마", hi: "माँ" },
  { artId: "papa", world: "family", accentHex: "#3B82F6", ar: "بابا", en: "Dad", fr: "Papa", de: "Papa", es: "Papá", it: "Papà", pt: "Papai", ru: "Папа", tr: "Baba", fa: "بابا", zh: "爸爸", ja: "パパ", ko: "아빠", hi: "पापा" },
  { artId: "baby", world: "family", accentHex: "#F472B6", ar: "طفل", en: "Baby", fr: "Bébé", de: "Baby", es: "Bebé", it: "Bebè", pt: "Bebê", ru: "Малыш", tr: "Bebek", fa: "نوزاد", zh: "宝宝", ja: "あかちゃん", ko: "아기", hi: "बच्चा" },
  { artId: "girl", world: "family", accentHex: "#E879F9", ar: "بنت", en: "Girl", fr: "Fille", de: "Mädchen", es: "Niña", it: "Bambina", pt: "Menina", ru: "Девочка", tr: "Kız", fa: "دختر", zh: "女孩", ja: "おんなのこ", ko: "소녀", hi: "लड़की" },
  { artId: "boy", world: "family", accentHex: "#0EA5E9", ar: "ولد", en: "Boy", fr: "Garçon", de: "Junge", es: "Niño", it: "Bambino", pt: "Menino", ru: "Мальчик", tr: "Erkek", fa: "پسر", zh: "男孩", ja: "おとこのこ", ko: "소년", hi: "लड़का" },
  { artId: "grandma", world: "family", accentHex: "#A855F7", ar: "جدة", en: "Grandma", fr: "Mamie", de: "Oma", es: "Abuela", it: "Nonna", pt: "Vovó", ru: "Бабушка", tr: "Nine", fa: "مادربزرگ", zh: "奶奶", ja: "おばあちゃん", ko: "할머니", hi: "दादी" },
  { artId: "grandpa", world: "family", accentHex: "#64748B", ar: "جد", en: "Grandpa", fr: "Papi", de: "Opa", es: "Abuelo", it: "Nonno", pt: "Vovô", ru: "Дедушка", tr: "Dede", fa: "پدربزرگ", zh: "爷爷", ja: "おじいちゃん", ko: "할아버지", hi: "दादा" },
  { artId: "eyes", world: "family", accentHex: "#2563EB", ar: "عين", en: "Eyes", fr: "Yeux", de: "Augen", es: "Ojos", it: "Occhi", pt: "Olhos", ru: "Глаза", tr: "Gözler", fa: "چشم", zh: "眼睛", ja: "め", ko: "눈", hi: "आँखें" },
  { artId: "nose", world: "family", accentHex: "#F97316", ar: "أنف", en: "Nose", fr: "Nez", de: "Nase", es: "Nariz", it: "Naso", pt: "Nariz", ru: "Нос", tr: "Burun", fa: "بینی", zh: "鼻子", ja: "はな", ko: "코", hi: "नाक" },
  { artId: "ear", world: "family", accentHex: "#F59E0B", ar: "أذن", en: "Ear", fr: "Oreille", de: "Ohr", es: "Oreja", it: "Orecchio", pt: "Orelha", ru: "Ухо", tr: "Kulak", fa: "گوش", zh: "耳朵", ja: "みみ", ko: "귀", hi: "कान" },
  { artId: "smile", world: "family", accentHex: "#F43F5E", ar: "ابتسامة", en: "Smile", fr: "Sourire", de: "Lächeln", es: "Sonrisa", it: "Sorriso", pt: "Sorriso", ru: "Улыбка", tr: "Gülümseme", fa: "لبخند", zh: "微笑", ja: "えがお", ko: "미소", hi: "मुस्कान" },
  { artId: "hand", world: "family", accentHex: "#D97706", ar: "يد", en: "Hand", fr: "Main", de: "Hand", es: "Mano", it: "Mano", pt: "Mão", ru: "Рука", tr: "El", fa: "دست", zh: "手", ja: "て", ko: "손", hi: "हाथ" },
  { artId: "house", world: "family", accentHex: "#DC2626", ar: "بيت", en: "House", fr: "Maison", de: "Haus", es: "Casa", it: "Casa", pt: "Casa", ru: "Дом", tr: "Ev", fa: "خانه", zh: "房子", ja: "いえ", ko: "집", hi: "घर" },
  { artId: "bed", world: "family", accentHex: "#6366F1", ar: "سرير", en: "Bed", fr: "Lit", de: "Bett", es: "Cama", it: "Letto", pt: "Cama", ru: "Кровать", tr: "Yatak", fa: "تخت", zh: "床", ja: "ベッド", ko: "침대", hi: "बिस्तर" },
  { artId: "teddy", world: "family", accentHex: "#92400E", ar: "دبدوب", en: "Teddy", fr: "Nounours", de: "Teddy", es: "Osito", it: "Orsacchiotto", pt: "Ursinho", ru: "Мишка", tr: "Ayıcık", fa: "خرس عروسکی", zh: "泰迪熊", ja: "くま", ko: "곰인형", hi: "टेडी" },
  { artId: "ball", world: "family", accentHex: "#0284C7", ar: "كرة", en: "Ball", fr: "Ballon", de: "Ball", es: "Pelota", it: "Palla", pt: "Bola", ru: "Мяч", tr: "Top", fa: "توپ", zh: "球", ja: "ボール", ko: "공", hi: "गेंद" },
  { artId: "book", world: "family", accentHex: "#0D9488", ar: "كتاب", en: "Book", fr: "Livre", de: "Buch", es: "Libro", it: "Libro", pt: "Livro", ru: "Книга", tr: "Kitap", fa: "کتاب", zh: "书", ja: "ほん", ko: "책", hi: "किताब" },

  // 4. NATURE (6 items)
  { artId: "sun", world: "nature", accentHex: "#F59E0B", ar: "شمس", en: "Sun", fr: "Soleil", de: "Sonne", es: "Sol", it: "Sole", pt: "Sol", ru: "Солнце", tr: "Güneş", fa: "خورشید", zh: "太阳", ja: "たいよう", ko: "태양", hi: "सूरज" },
  { artId: "moon", world: "nature", accentHex: "#6366F1", ar: "قمر", en: "Moon", fr: "Lune", de: "Mond", es: "Luna", it: "Luna", pt: "Lua", ru: "Луна", tr: "Ay", fa: "ماه", zh: "月亮", ja: "つき", ko: "달", hi: "चाँद" },
  { artId: "cloud", world: "nature", accentHex: "#38BDF8", ar: "غيمة", en: "Cloud", fr: "Nuage", de: "Wolke", es: "Nube", it: "Nuvola", pt: "Nuvem", ru: "Облако", tr: "Bulut", fa: "ابر", zh: "云", ja: "くも", ko: "구름", hi: "बादल" },
  { artId: "rainbow", world: "nature", accentHex: "#EC4899", ar: "قوس قزح", en: "Rainbow", fr: "Arc-en-ciel", de: "Regenbogen", es: "Arcoíris", it: "Arcobaleno", pt: "Arco-íris", ru: "Радуга", tr: "Gökkuşağı", fa: "رنگین‌کمان", zh: "彩虹", ja: "にじ", ko: "무지개", hi: "इंद्रधनुष" },
  { artId: "flower", world: "nature", accentHex: "#F43F5E", ar: "وردة", en: "Flower", fr: "Fleur", de: "Blume", es: "Flor", it: "Fiore", pt: "Flor", ru: "Цветок", tr: "Çiçek", fa: "گل", zh: "花", ja: "はな", ko: "꽃", hi: "फूल" },
  { artId: "tree", world: "nature", accentHex: "#16A34A", ar: "شجرة", en: "Tree", fr: "Arbre", de: "Baum", es: "Árbol", it: "Albero", pt: "Árvore", ru: "Дерево", tr: "Ağaç", fa: "درخت", zh: "树", ja: "き", ko: "나무", hi: "पेड़" },

  // 5. VEHICLES (5 items)
  { artId: "car", world: "vehicles", accentHex: "#EF4444", ar: "سيارة", en: "Car", fr: "Voiture", de: "Auto", es: "Coche", it: "Auto", pt: "Carro", ru: "Машина", tr: "Araba", fa: "ماشین", zh: "汽车", ja: "くるま", ko: "자동차", hi: "कार" },
  { artId: "bus", world: "vehicles", accentHex: "#EAB308", ar: "حافلة", en: "Bus", fr: "Bus", de: "Bus", es: "Autobús", it: "Autobus", pt: "Ônibus", ru: "Автобус", tr: "Otobüs", fa: "اتوبوس", zh: "公交车", ja: "バス", ko: "버스", hi: "बस" },
  { artId: "train", world: "vehicles", accentHex: "#2563EB", ar: "قطار", en: "Train", fr: "Train", de: "Zug", es: "Tren", it: "Treno", pt: "Trem", ru: "Поезд", tr: "Tren", fa: "قطار", zh: "火车", ja: "でんしゃ", ko: "기차", hi: "ट्रेन" },
  { artId: "airplane", world: "vehicles", accentHex: "#0EA5E9", ar: "طائرة", en: "Airplane", fr: "Avion", de: "Flugzeug", es: "Avión", it: "Aereo", pt: "Avião", ru: "Самолёт", tr: "Uçak", fa: "هواپیما", zh: "飞机", ja: "ひこうき", ko: "비행기", hi: "हवाई जहाज़" },
  { artId: "rocket", world: "vehicles", accentHex: "#F97316", ar: "صاروخ", en: "Rocket", fr: "Fusée", de: "Rakete", es: "Cohete", it: "Razzo", pt: "Foguete", ru: "Ракета", tr: "Roket", fa: "موشک", zh: "火箭", ja: "ロケット", ko: "로켓", hi: "रॉकेट" },

  // 6. SHAPES & STARS (6 items)
  { artId: "star", world: "colors", accentHex: "#F59E0B", ar: "نجمة", en: "Star", fr: "Étoile", de: "Stern", es: "Estrella", it: "Stella", pt: "Estrela", ru: "Звезда", tr: "Yıldız", fa: "ستاره", zh: "星星", ja: "ほし", ko: "별", hi: "तारा" },
  { artId: "heart", world: "colors", accentHex: "#F43F5E", ar: "قلب", en: "Heart", fr: "Cœur", de: "Herz", es: "Corazón", it: "Cuore", pt: "Coração", ru: "Сердце", tr: "Kalp", fa: "قلب", zh: "爱心", ja: "ハート", ko: "하트", hi: "दिल" },
  { artId: "circle", world: "colors", accentHex: "#3B82F6", ar: "دائرة", en: "Circle", fr: "Cercle", de: "Kreis", es: "Círculo", it: "Cerchio", pt: "Círculo", ru: "Круг", tr: "Daire", fa: "دایره", zh: "圆形", ja: "まる", ko: "동그라미", hi: "गोला" },
  { artId: "square", world: "colors", accentHex: "#22C55E", ar: "مربع", en: "Square", fr: "Carré", de: "Quadrat", es: "Cuadrado", it: "Quadrato", pt: "Quadrado", ru: "Квадрат", tr: "Kare", fa: "مربع", zh: "正方形", ja: "しかく", ko: "네모", hi: "वर्ग" },
  { artId: "triangle", world: "colors", accentHex: "#A855F7", ar: "مثلث", en: "Triangle", fr: "Triangle", de: "Dreieck", es: "Triángulo", it: "Triangolo", pt: "Triângulo", ru: "Треугольник", tr: "Üçgen", fa: "مثلث", zh: "三角形", ja: "さんかく", ko: "세모", hi: "त्रिभुज" },
  { artId: "rectangle", world: "colors", accentHex: "#06B6D4", ar: "مستطيل", en: "Rectangle", fr: "Rectangle", de: "Rechteck", es: "Rectángulo", it: "Rettangolo", pt: "Retângulo", ru: "Прямоугольник", tr: "Dikdörtgen", fa: "مستطیل", zh: "长方形", ja: "ながしかく", ko: "직사각형", hi: "आयत" },

  // 7. NEW ANIMALS (10 items -> total 23 animals)
  { artId: "bear", world: "animals", accentHex: "#92400E", ar: "دب", en: "Bear", fr: "Ours", de: "Bär", es: "Oso", it: "Orso", pt: "Urso", ru: "Медведь", tr: "Ayı", fa: "خرس", zh: "熊", ja: "くま", ko: "곰", hi: "भालू" },
  { artId: "monkey", world: "animals", accentHex: "#B45309", ar: "قرد", en: "Monkey", fr: "Singe", de: "Affe", es: "Mono", it: "Scimmia", pt: "Macaco", ru: "Обезьяна", tr: "Maymun", fa: "میمون", zh: "猴子", ja: "さる", ko: "원숭이", hi: "बंदर" },
  { artId: "tiger", world: "animals", accentHex: "#F97316", ar: "نمر", en: "Tiger", fr: "Tigre", de: "Tiger", es: "Tigre", it: "Tigre", pt: "Tigre", ru: "Тигр", tr: "Kaplan", fa: "ببر", zh: "老虎", ja: "とら", ko: "호랑이", hi: "बाघ" },
  { artId: "giraffe", world: "animals", accentHex: "#EAB308", ar: "زرافة", en: "Giraffe", fr: "Girafe", de: "Giraffe", es: "Jirafa", it: "Giraffa", pt: "Girafa", ru: "Жираф", tr: "Zürafa", fa: "زرافه", zh: "长颈鹿", ja: "きりん", ko: "기린", hi: "जिराफ़" },
  { artId: "turtle", world: "animals", accentHex: "#16A34A", ar: "سلحفاة", en: "Turtle", fr: "Tortue", de: "Schildkröte", es: "Tortuga", it: "Tartaruga", pt: "Tartaruga", ru: "Черепаха", tr: "Kaplumbağa", fa: "لاک‌پشت", zh: "乌龟", ja: "かめ", ko: "거북이", hi: "कछुआ" },
  { artId: "bee", world: "animals", accentHex: "#FACC15", ar: "نحلة", en: "Bee", fr: "Abeille", de: "Biene", es: "Abeja", it: "Ape", pt: "Abelha", ru: "Пчела", tr: "Arı", fa: "زنبور", zh: "蜜蜂", ja: "はち", ko: "벌", hi: "मधुमक्खी" },
  { artId: "penguin", world: "animals", accentHex: "#1F2937", ar: "بطريق", en: "Penguin", fr: "Pingouin", de: "Pinguin", es: "Pingüino", it: "Pinguino", pt: "Pinguim", ru: "Пингвин", tr: "Penguen", fa: "پنگوئن", zh: "企鹅", ja: "ペンギン", ko: "펭귄", hi: "पेंगुइन" },
  { artId: "whale", world: "animals", accentHex: "#3B82F6", ar: "حوت", en: "Whale", fr: "Baleine", de: "Wal", es: "Ballena", it: "Balena", pt: "Baleia", ru: "Кит", tr: "Balina", fa: "نهنگ", zh: "鲸鱼", ja: "くじら", ko: "고래", hi: "व्हेल" },
  { artId: "snail", world: "animals", accentHex: "#EC4899", ar: "حلزون", en: "Snail", fr: "Escargot", de: "Schnecke", es: "Caracol", it: "Lumaca", pt: "Caracol", ru: "Улитка", tr: "Salyangoz", fa: "حلزون", zh: "蜗牛", ja: "かたつむり", ko: "달팽이", hi: "घोंघा" },
  { artId: "owl", world: "animals", accentHex: "#7C3AED", ar: "بومة", en: "Owl", fr: "Hibou", de: "Eule", es: "Búho", it: "Gufo", pt: "Coruja", ru: "Сова", tr: "Baykuş", fa: "جغد", zh: "猫头鹰", ja: "ふくろう", ko: "부엉이", hi: "उल्लू" },

  // 8. NEW FOOD (10 items -> total 20 food)
  { artId: "grapes", world: "food", accentHex: "#9333EA", ar: "عنب", en: "Grapes", fr: "Raisin", de: "Trauben", es: "Uvas", it: "Uva", pt: "Uvas", ru: "Виноград", tr: "Üzüm", fa: "انگور", zh: "葡萄", ja: "ぶどう", ko: "포도", hi: "अंगूर" },
  { artId: "watermelon", world: "food", accentHex: "#F43F5E", ar: "بطيخ", en: "Watermelon", fr: "Pastèque", de: "Wassermelone", es: "Sandía", it: "Anguria", pt: "Melancia", ru: "Арбуз", tr: "Karpuz", fa: "هندوانه", zh: "西瓜", ja: "すいか", ko: "수박", hi: "तरबूज" },
  { artId: "pizza", world: "food", accentHex: "#F59E0B", ar: "بيتزا", en: "Pizza", fr: "Pizza", de: "Pizza", es: "Pizza", it: "Pizza", pt: "Pizza", ru: "Пицца", tr: "Pizza", fa: "پیتزا", zh: "披萨", ja: "ピザ", ko: "피자", hi: "पिज़्ज़ा" },
  { artId: "cake", world: "food", accentHex: "#EC4899", ar: "كعكة", en: "Cake", fr: "Gâteau", de: "Kuchen", es: "Pastel", it: "Torta", pt: "Bolo", ru: "Торт", tr: "Pasta", fa: "کیک", zh: "蛋糕", ja: "ケーキ", ko: "케이크", hi: "केक" },
  { artId: "cookie", world: "food", accentHex: "#D97706", ar: "بسكويت", en: "Cookie", fr: "Cookie", de: "Keks", es: "Galleta", it: "Biscotto", pt: "Biscoito", ru: "Печенье", tr: "Kurabiye", fa: "بیسکویت", zh: "饼干", ja: "クッキー", ko: "쿠키", hi: "कुकी" },
  { artId: "icecream", world: "food", accentHex: "#F472B6", ar: "مثلجات", en: "Ice cream", fr: "Glace", de: "Eis", es: "Helado", it: "Gelato", pt: "Sorvete", ru: "Мороженое", tr: "Dondurma", fa: "بستنی", zh: "冰淇淋", ja: "アイス", ko: "아이스크림", hi: "आइसक्रीम" },
  { artId: "cherry", world: "food", accentHex: "#EF4444", ar: "كرز", en: "Cherry", fr: "Cerise", de: "Kirsche", es: "Cereza", it: "Ciliegia", pt: "Cereja", ru: "Вишня", tr: "Kiraz", fa: "گیلاس", zh: "樱桃", ja: "さくらんぼ", ko: "체리", hi: "चेरी" },
  { artId: "pear", world: "food", accentHex: "#84CC16", ar: "كمثرى", en: "Pear", fr: "Poire", de: "Birne", es: "Pera", it: "Pera", pt: "Pera", ru: "Груша", tr: "Armut", fa: "گلابی", zh: "梨", ja: "なし", ko: "배", hi: "नाशपाती" },
  { artId: "egg", world: "food", accentHex: "#F59E0B", ar: "بيضة", en: "Egg", fr: "Œuf", de: "Ei", es: "Huevo", it: "Uovo", pt: "Ovo", ru: "Яйцо", tr: "Yumurta", fa: "تخم‌مرغ", zh: "鸡蛋", ja: "たまご", ko: "달걀", hi: "अंडा" },
  { artId: "cheese", world: "food", accentHex: "#FACC15", ar: "جبن", en: "Cheese", fr: "Fromage", de: "Käse", es: "Queso", it: "Formaggio", pt: "Queijo", ru: "Сыр", tr: "Peynir", fa: "پنیر", zh: "奶酪", ja: "チーズ", ko: "치즈", hi: "पनीर" },

  // 9. NEW HOME / SCHOOL / EVERYDAY (10 items -> total 27 family)
  { artId: "pencil", world: "family", accentHex: "#EAB308", ar: "قلم", en: "Pencil", fr: "Crayon", de: "Bleistift", es: "Lápiz", it: "Matita", pt: "Lápis", ru: "Карандаш", tr: "Kalem", fa: "مداد", zh: "铅笔", ja: "えんぴつ", ko: "연필", hi: "पेंसिल" },
  { artId: "backpack", world: "family", accentHex: "#EF4444", ar: "حقيبة", en: "Backpack", fr: "Sac", de: "Rucksack", es: "Mochila", it: "Zaino", pt: "Mochila", ru: "Рюкзак", tr: "Çanta", fa: "کوله‌پشتی", zh: "书包", ja: "りゅっく", ko: "가방", hi: "बस्ता" },
  { artId: "drum", world: "family", accentHex: "#DC2626", ar: "طبلة", en: "Drum", fr: "Tambour", de: "Trommel", es: "Tambor", it: "Tamburo", pt: "Tambor", ru: "Барабан", tr: "Davul", fa: "طبل", zh: "鼓", ja: "たいこ", ko: "북", hi: "ढोल" },
  { artId: "guitar", world: "family", accentHex: "#D97706", ar: "غيتار", en: "Guitar", fr: "Guitare", de: "Gitarre", es: "Guitarra", it: "Chitarra", pt: "Violão", ru: "Гитара", tr: "Gitar", fa: "گیتار", zh: "吉他", ja: "ギター", ko: "기타", hi: "गिटार" },
  { artId: "crown", world: "family", accentHex: "#F59E0B", ar: "تاج", en: "Crown", fr: "Couronne", de: "Krone", es: "Corona", it: "Corona", pt: "Coroa", ru: "Корона", tr: "Taç", fa: "تاج", zh: "皇冠", ja: "おうかん", ko: "왕관", hi: "ताज" },
  { artId: "gift", world: "family", accentHex: "#F43F5E", ar: "هدية", en: "Gift", fr: "Cadeau", de: "Geschenk", es: "Regalo", it: "Regalo", pt: "Presente", ru: "Подарок", tr: "Hediye", fa: "هدیه", zh: "礼物", ja: "ぷれぜんと", ko: "선물", hi: "उपहार" },
  { artId: "clock", world: "family", accentHex: "#0284C7", ar: "ساعة", en: "Clock", fr: "Horloge", de: "Uhr", es: "Reloj", it: "Orologio", pt: "Relógio", ru: "Часы", tr: "Saat", fa: "ساعت", zh: "时钟", ja: "とけい", ko: "시계", hi: "घड़ी" },
  { artId: "key", world: "family", accentHex: "#EAB308", ar: "مفتاح", en: "Key", fr: "Clé", de: "Schlüssel", es: "Llave", it: "Chiave", pt: "Chave", ru: "Ключ", tr: "Anahtar", fa: "کلید", zh: "钥匙", ja: "かぎ", ko: "열쇠", hi: "चाबी" },
  { artId: "umbrella", world: "family", accentHex: "#9333EA", ar: "مظلة", en: "Umbrella", fr: "Parapluie", de: "Regenschirm", es: "Paraguas", it: "Ombrello", pt: "Guarda-chuva", ru: "Зонт", tr: "Şemsiye", fa: "چتر", zh: "雨伞", ja: "かさ", ko: "우산", hi: "छाता" },
  { artId: "hat", world: "family", accentHex: "#2563EB", ar: "قبعة", en: "Hat", fr: "Chapeau", de: "Hut", es: "Sombrero", it: "Cappello", pt: "Chapéu", ru: "Шляпа", tr: "Şapka", fa: "کلاه", zh: "帽子", ja: "ぼうし", ko: "모자", hi: "टोपी" },

  // 10. NEW NATURE (6 items -> total 12 nature)
  { artId: "rain", world: "nature", accentHex: "#0EA5E9", ar: "مطر", en: "Rain", fr: "Pluie", de: "Regen", es: "Lluvia", it: "Pioggia", pt: "Chuva", ru: "Дождь", tr: "Yağmur", fa: "باران", zh: "雨", ja: "あめ", ko: "비", hi: "बारिश" },
  { artId: "snow", world: "nature", accentHex: "#38BDF8", ar: "ثلج", en: "Snow", fr: "Neige", de: "Schnee", es: "Nieve", it: "Neve", pt: "Neve", ru: "Снег", tr: "Kar", fa: "برف", zh: "雪", ja: "ゆき", ko: "눈", hi: "बर्फ़" },
  { artId: "mountain", world: "nature", accentHex: "#64748B", ar: "جبل", en: "Mountain", fr: "Montagne", de: "Berg", es: "Montaña", it: "Montagna", pt: "Montanha", ru: "Гора", tr: "Dağ", fa: "کوه", zh: "山", ja: "やま", ko: "산", hi: "पहाड़" },
  { artId: "leaf", world: "nature", accentHex: "#16A34A", ar: "ورقة", en: "Leaf", fr: "Feuille", de: "Blatt", es: "Hoja", it: "Foglia", pt: "Folha", ru: "Лист", tr: "Yaprak", fa: "برگ", zh: "叶子", ja: "はっぱ", ko: "잎", hi: "पत्ती" },
  { artId: "mushroom", world: "nature", accentHex: "#EF4444", ar: "فطر", en: "Mushroom", fr: "Champignon", de: "Pilz", es: "Hongo", it: "Fungo", pt: "Cogumelo", ru: "Гриб", tr: "Mantar", fa: "قارچ", zh: "蘑菇", ja: "きのこ", ko: "버섯", hi: "मशरूम" },
  { artId: "wave", world: "nature", accentHex: "#0284C7", ar: "موجة", en: "Wave", fr: "Vague", de: "Welle", es: "Ola", it: "Onda", pt: "Onda", ru: "Волна", tr: "Dalga", fa: "موج", zh: "海浪", ja: "なみ", ko: "파도", hi: "लहर" },

  // 11. NEW VEHICLES / PLAY (4 items -> total 9 vehicles)
  { artId: "bicycle", world: "vehicles", accentHex: "#EF4444", ar: "دراجة", en: "Bicycle", fr: "Vélo", de: "Fahrrad", es: "Bicicleta", it: "Bicicletta", pt: "Bicicleta", ru: "Велосипед", tr: "Bisiklet", fa: "دوچرخه", zh: "自行车", ja: "じてんしゃ", ko: "자전거", hi: "साइकिल" },
  { artId: "boat", world: "vehicles", accentHex: "#2563EB", ar: "قارب", en: "Boat", fr: "Bateau", de: "Boot", es: "Barco", it: "Barca", pt: "Barco", ru: "Лодка", tr: "Tekne", fa: "قایق", zh: "小船", ja: "ふね", ko: "배", hi: "नाव" },
  { artId: "kite", world: "vehicles", accentHex: "#F59E0B", ar: "طائرة ورقية", en: "Kite", fr: "Cerf-volant", de: "Drachen", es: "Cometa", it: "Aquilone", pt: "Pipa", ru: "Змей", tr: "Uçurtma", fa: "بادبادک", zh: "风筝", ja: "たこ", ko: "연", hi: "पतंग" },
  { artId: "balloon", world: "vehicles", accentHex: "#EC4899", ar: "بالون", en: "Balloon", fr: "Ballon", de: "Ballon", es: "Globo", it: "Palloncino", pt: "Balão", ru: "Шарик", tr: "Balon", fa: "بادکنک", zh: "气球", ja: "ふうせん", ko: "풍선", hi: "गुब्बारा" },

  // 12. BRIGHT COLORS (10 items -> total 16 colors & shapes)
  { artId: "color_red", world: "colors", accentHex: "#EF4444", ar: "أحمر", en: "Red", fr: "Rouge", de: "Rot", es: "Rojo", it: "Rosso", pt: "Vermelho", ru: "Красный", tr: "Kırmızı", fa: "قرمز", zh: "红色", ja: "あか", ko: "빨강", hi: "लाल" },
  { artId: "color_blue", world: "colors", accentHex: "#3B82F6", ar: "أزرق", en: "Blue", fr: "Bleu", de: "Blau", es: "Azul", it: "Blu", pt: "Azul", ru: "Синий", tr: "Mavi", fa: "آبی", zh: "蓝色", ja: "あお", ko: "파랑", hi: "नीला" },
  { artId: "color_green", world: "colors", accentHex: "#22C55E", ar: "أخضر", en: "Green", fr: "Vert", de: "Grün", es: "Verde", it: "Verde", pt: "Verde", ru: "Зелёный", tr: "Yeşil", fa: "سبز", zh: "绿色", ja: "みどり", ko: "초록", hi: "हरा" },
  { artId: "color_yellow", world: "colors", accentHex: "#EAB308", ar: "أصفر", en: "Yellow", fr: "Jaune", de: "Gelb", es: "Amarillo", it: "Giallo", pt: "Amarelo", ru: "Жёлтый", tr: "Sarı", fa: "زرد", zh: "黄色", ja: "きいろ", ko: "노랑", hi: "पीला" },
  { artId: "color_orange", world: "colors", accentHex: "#F97316", ar: "برتقالي", en: "Orange", fr: "Orange", de: "Orange", es: "Naranja", it: "Arancione", pt: "Laranja", ru: "Оранжевый", tr: "Turuncu", fa: "نارنجی", zh: "橙色", ja: "オレンジ", ko: "주황", hi: "नारंगी" },
  { artId: "color_purple", world: "colors", accentHex: "#A855F7", ar: "بنفسجي", en: "Purple", fr: "Violet", de: "Lila", es: "Morado", it: "Viola", pt: "Roxo", ru: "Фиолетовый", tr: "Mor", fa: "بنفش", zh: "紫色", ja: "むらさき", ko: "보라", hi: "बैंगनी" },
  { artId: "color_pink", world: "colors", accentHex: "#EC4899", ar: "وردي", en: "Pink", fr: "Rose", de: "Rosa", es: "Rosa", it: "Rosa", pt: "Rosa", ru: "Розовый", tr: "Pembe", fa: "صورتی", zh: "粉色", ja: "ピンク", ko: "분홍", hi: "गुलाबी" },
  { artId: "color_brown", world: "colors", accentHex: "#92400E", ar: "بني", en: "Brown", fr: "Marron", de: "Braun", es: "Marrón", it: "Marrone", pt: "Marrom", ru: "Коричневый", tr: "Kahverengi", fa: "قهوه‌ای", zh: "棕色", ja: "ちゃいろ", ko: "갈색", hi: "भूरा" },
  { artId: "color_black", world: "colors", accentHex: "#1F2937", ar: "أسود", en: "Black", fr: "Noir", de: "Schwarz", es: "Negro", it: "Nero", pt: "Preto", ru: "Чёрный", tr: "Siyah", fa: "سیاه", zh: "黑色", ja: "くろ", ko: "검정", hi: "काला" },
  { artId: "color_white", world: "colors", accentHex: "#64748B", ar: "أبيض", en: "White", fr: "Blanc", de: "Weiß", es: "Blanco", it: "Bianco", pt: "Branco", ru: "Белый", tr: "Beyaz", fa: "سفید", zh: "白色", ja: "しろ", ko: "하양", hi: "सफ़ेद" },
];

export function pickWordForLang(entry: KidsLexiconEntry, langCode: string): string {
  const base = langCode === "en-gb" ? "en" : langCode.split("-")[0];
  switch (base) {
    case "ar": return entry.ar;
    case "en": return entry.en;
    case "fr": return entry.fr;
    case "de": return entry.de;
    case "es": return entry.es;
    case "it": return entry.it;
    case "pt": return entry.pt;
    case "ru": return entry.ru;
    case "tr": return entry.tr;
    case "fa": return entry.fa;
    case "zh":
    case "yue": return entry.zh;
    case "ja": return entry.ja;
    case "ko": return entry.ko;
    case "hi": return entry.hi;
    default: return entry.en;
  }
}

export const NUMBER_WORDS_AR = [
  "",
  "واحد",
  "اثنان",
  "ثلاثة",
  "أربعة",
  "خمسة",
  "ستة",
  "سبعة",
  "ثمانية",
  "تسعة",
];
