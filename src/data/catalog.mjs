export const FONTS = [
  {
    id: "amiri",
    name: "النسخ الأميري المشكول",
    latinName: "Amiri Naskh",
    className: "font-amiri",
    fontFamily: "'Amiri', Georgia, serif",
    sample:
      "وَمَا نَيْلُ الْمَطَالِبِ بِالتَّمَنِّي وَلَكِنْ تُؤْخَذُ الدُّنْيَا غِلَابَا",
  },
  {
    id: "kufi",
    name: "الكوفي الهندسي (ريم)",
    latinName: "Reem Kufi",
    className: "font-kufi",
    fontFamily: "'Reem Kufi', sans-serif",
    sample:
      "الْخَطُّ الْعَرَبِيُّ هَنْدَسَةٌ رُوحَانِيَّةٌ ظَهَرَتْ بِآلَةٍ جُسْمَانِيَّةٍ",
  },
  {
    id: "ruqaa",
    name: "الرقعة الديوانية (عارف)",
    latinName: "Aref Ruqaa",
    className: "font-ruqaa",
    fontFamily: "'Aref Ruqaa', cursive",
    sample: "عَلَى قَدْرِ أَهْلِ الْعَزْمِ تَأْتِي الْعَزَائِمُ",
  },
];

export const PRESET_TEXTS = [
  { id: "ambition", label: "العزم والطموح", labelEn: "Resolve & Ambition", text: "عَلَى قَدْرِ أَهْلِ الْعَزْمِ تَأْتِي الْعَزَائِمُ" },
  { id: "loyalty", label: "العهد والوفاء", labelEn: "Covenant & Loyalty", text: "وَمَا نَيْلُ الْمَطَالِبِ بِالتَّـمَنِّي وَلَكِنْ تُؤْخَذُ الدُّنْيَا غِلَابَا" },
  { id: "wisdom", label: "الحكمة", labelEn: "Wisdom", text: "مَنْ عَرَفَ قَدْرَ النَّفْسِ عَظُّمَتْ هِمَّتُهُ" },
];

export const PAPER_TYPES = [
  { id: "cotton", label: "ورق قطني فاخر 320 جم", labelEn: "Premium cotton 320gsm" },
  { id: "deckle", label: "ورق يدوي بحواف خشنة", labelEn: "Handmade deckle-edge paper" },
  { id: "obsidian", label: "ورق أسود ملكي فاخر", labelEn: "Royal obsidian stock" },
];

export const INITIAL_PRODUCTS = [
  {
    id: "prod-01",
    title: "معلقة المتنبي — على قدر أهل العزم",
    titleEn: "Al-Mutanabbi — Resolve & Ambition",
    category: "معلقات شعرية",
    script: "النسخ الأميري المشكول",
    year: "2026",
    basePrice: 340,
    dimensions: "50 × 70 سم",
    paper: "ورق قطني فاخر 320 جم",
    ink: "حبر كربوني أسود مع تحمير الزنجفر",
    edition: "إصدار مرقّم (1 / 50)",
    excerpt:
      "عَلَى قَدْرِ أَهْلِ الْعَزْمِ تَأْتِي الْعَزَائِمُ • وَتَأْتِي عَلَى قَدْرِ الْكِرَامِ الْمَكَارِمُ",
    fontClass: "font-amiri",
    description:
      "مطبوعة يدوية على ورق قطني خالٍ من الأحماض مع ضبط التشكيل بالحبر الأحمر القاني على طريقة مطابع بولاق.",
    descriptionEn:
      "Hand-pressed on acid-free 320gsm cotton rag paper with vermilion rubricated diacritics.",
    isActive: true,
  },
  {
    id: "prod-02",
    title: "لوحة الهندسة الروحانية — الكوفي المشرقي",
    titleEn: "Spiritual Geometry — Kufic Edition",
    category: "إصدارات محدودة",
    script: "الكوفي الهندسي (ريم)",
    year: "2026",
    basePrice: 420,
    dimensions: "70 × 100 سم",
    paper: "ورق أسود ملكي فاخر",
    ink: "حبر ذهبي معدني",
    edition: "إصدار محدود (25 نسخة)",
    excerpt:
      "الْخَطُّ هَنْدَسَةٌ رُوحَانِيَّةٌ ظَهَرَتْ بِآلَةٍ جُسْمَانِيَّةٍ",
    fontClass: "font-kufi",
    description:
      "تكوين كوفي معماري مستلهم من نقوش المحاريب الأثرية مع توازن بصري صارم.",
    descriptionEn:
      "Architectural Kufic composition inspired by classical monumental inscriptions.",
    isActive: true,
  },
  {
    id: "prod-03",
    title: "وثيقة عهد ووفاء — ديواني الرقعة",
    titleEn: "Covenant of Loyalty — Ruqaa Script",
    category: "معلقات شعرية",
    script: "الرقعة الديوانية (عارف)",
    year: "2026",
    basePrice: 290,
    dimensions: "40 × 50 سم",
    paper: "ورق يدوي بحواف خشنة",
    ink: "حبر الجوز الطبيعي",
    edition: "نسخة مفتوحة",
    excerpt:
      "وَمَا نَيْلُ الْمَطَالِبِ بِالتَّمَنِّي وَلَكِنْ تُؤْخَذُ الدُّنْيَا غِلَابَا",
    fontClass: "font-ruqaa",
    description:
      "خط رقعة رشيق يحاكي مخطوطات الدواوين العثمانية والمصرية القديمة بحواف ورقية طبيعية.",
    descriptionEn:
      "Fluid Ruqaa calligraphy echoing classical chancery manuscripts on deckle-edge stock.",
    isActive: true,
  },
  {
    id: "prod-04",
    title: "منظومة الهوية الخطية للمؤسسات الثقافية",
    titleEn: "Bespoke Cultural Brand Logotype",
    category: "هويات بصرية",
    script: "الكوفي الهندسي (ريم)",
    year: "2026",
    basePrice: 950,
    dimensions: "ملفات متجهة + لوحة تأسيسية",
    paper: "ورق قطني فاخر 320 جم",
    ink: "حبر كربوني أسود",
    edition: "تصميم حصري",
    excerpt: "أَصَالَةُ الْحَرْفِ وَرُوحُ الْعَصْرِ",
    fontClass: "font-kufi",
    description:
      "تصميم شعار خطي مرسوم يدوياً ومحوّل بدقة هندسية للاستخدام التجاري والمطبوعات الفاخرة.",
    descriptionEn:
      "Hand-lettered and vectorized bespoke Arabic logotype for cultural and luxury brands.",
    isActive: true,
  },
];

export const ORDER_STATUS_META = {
  pending_review: {
    step: 1,
    label: "قيد المراجعة الفنية",
    labelEn: "Under Review",
    badgeClass: "bg-amber-100 text-amber-900 border border-amber-300",
  },
  in_production: {
    step: 2,
    label: "جاري التخطيط والطباعة",
    labelEn: "In Calligraphy & Press",
    badgeClass: "bg-sky-100 text-sky-900 border border-sky-300",
  },
  shipped: {
    step: 3,
    label: "تم الشحن المؤمّن",
    labelEn: "Shipped",
    badgeClass: "bg-indigo-100 text-indigo-900 border border-indigo-300",
  },
  completed: {
    step: 4,
    label: "تم التسليم بنجاح",
    labelEn: "Delivered",
    badgeClass: "bg-emerald-100 text-emerald-900 border border-emerald-300",
  },
  cancelled: {
    step: 0,
    label: "ملغي",
    labelEn: "Cancelled",
    badgeClass: "bg-rose-100 text-rose-900 border border-rose-300",
  },
};
