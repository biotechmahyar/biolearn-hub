/**
 * GENOVA LAB — versioned game content and progression rules.
 *
 * Answers stay on the server. `publicQuest()` strips them before content is
 * sent to the browser. All formulas live here so the game can be rebalanced
 * and redeployed without touching UI or database code.
 */

export type LabRarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export type LabQuestPeriod = "daily" | "weekly" | "once";
export type LabQuestKind = "mcq" | "identify" | "equipment" | "sequence" | "image";

export type LabQuestOption = { id: string; label: string; art?: string };
export type LabQuestStep = {
  id: string;
  kind: LabQuestKind;
  prompt: string;
  context?: string;
  visual?: string;
  options: LabQuestOption[];
  correct: string;
  explanation: string;
};

export type LabItemDef = {
  id: string;
  name: string;
  enName: string;
  description: string;
  category: "equipment" | "decor";
  rarity: LabRarity;
  price: number;
  requiredLevel: number;
  skillId: string;
  scientificRelevance: string;
  interaction: string;
  draw: string;
};

export type LabSpecimenDef = {
  id: string;
  name: string;
  scientificName?: string;
  category: string;
  rarity: LabRarity;
  description: string;
  facts: string[];
  discovery: string;
};

export type LabQuestDef = {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: "مقدماتی" | "متوسط" | "پیشرفته";
  period: LabQuestPeriod;
  minLevel: number;
  requiresQuest?: string;
  skills: string[];
  xp: number;
  coins: number;
  rewardItem?: string;
  rewardSpecimens?: string[];
  estimatedMinutes: number;
  steps: LabQuestStep[];
};

export type LabSkillDef = { id: string; name: string; enName: string; description: string; accent: string };

export const LAB_PROGRESSION_DEFAULT = {
  xpBase: 100,
  xpStep: 50,
  maxLevel: 100,
  dailyAttemptLimit: 80,
  startingCoins: 150,
  skillXpPerLevel: 100,
};

export type LabProgression = typeof LAB_PROGRESSION_DEFAULT;

export const LAB_SKILLS: LabSkillDef[] = [
  { id: "microbiology", name: "میکروبیولوژی", enName: "Microbiology", description: "کشت، شناسایی و رفتار میکروارگانیسم‌ها", accent: "emerald" },
  { id: "molecular", name: "زیست‌شناسی مولکولی", enName: "Molecular Biology", description: "DNA، RNA، PCR و تکنیک‌های مولکولی", accent: "sky" },
  { id: "genetics", name: "ژنتیک", enName: "Genetics", description: "ژن، وراثت و بیان اطلاعات ژنتیکی", accent: "violet" },
  { id: "cell", name: "زیست‌شناسی سلولی", enName: "Cell Biology", description: "ساختار و عملکرد سلول و اندامک‌ها", accent: "teal" },
  { id: "biochem", name: "بیوشیمی", enName: "Biochemistry", description: "مولکول‌های زیستی، آنزیم‌ها و اندازه‌گیری", accent: "amber" },
  { id: "techniques", name: "تکنیک‌های آزمایشگاهی", enName: "Lab Techniques", description: "کار استریل، رقت، پیپت‌زنی و ایمنی", accent: "rose" },
  { id: "bioinformatics", name: "بیوانفورماتیک", enName: "Bioinformatics", description: "تحلیل داده‌های زیستی با کامپیوتر", accent: "indigo" },
];

export const LAB_ROOMS = [
  { id: "main", name: "آزمایشگاه اصلی", enName: "Main Laboratory", unlockLabLevel: 1, accent: "#0d9488", description: "میز کار مرکزی، میکروسکوپ و تجهیزات پایه" },
  { id: "micro", name: "آزمایشگاه میکروبیولوژی", enName: "Microbiology Lab", unlockLabLevel: 3, accent: "#059669", description: "کشت، انکوباسیون و بررسی کلنی‌ها" },
  { id: "molecular", name: "آزمایشگاه مولکولی", enName: "Molecular Lab", unlockLabLevel: 5, accent: "#0284c7", description: "PCR، الکتروفورز و کار با اسیدهای نوکلئیک" },
  { id: "cell", name: "آزمایشگاه کشت سلول", enName: "Cell Culture Lab", unlockLabLevel: 8, accent: "#7c3aed", description: "هود لامینار، کشت سلولی و تحلیل میکروسکوپی" },
];

export const LAB_ITEMS: LabItemDef[] = [
  {
    id: "beaker_250", name: "بشر ۲۵۰ میلی‌لیتری", enName: "Beaker 250 mL", category: "equipment", rarity: "common",
    price: 45, requiredLevel: 1, skillId: "techniques",
    description: "ظرف شیشه‌ای مدرج برای همزدن، حل‌کردن و انتقال حجم‌های تقریبی محلول.",
    scientificRelevance: "برای تهیهٔ بافر، محیط کشت و محلول‌های آزمایشگاهی کاربرد روزمره دارد.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات و جابه‌جایی روی میز", draw: "beaker",
  },
  {
    id: "test_tube_rack", name: "استند لوله آزمایش", enName: "Test Tube Rack", category: "equipment", rarity: "common",
    price: 55, requiredLevel: 1, skillId: "techniques",
    description: "نگهدارندهٔ لوله‌های آزمایش برای سازمان‌دهی، رقت‌سازی و واکنش‌های کوچک.",
    scientificRelevance: "جلوگیری از واژگونی و مخلوط‌شدن نمونه‌ها در رقت‌های سریالی.",
    interaction: "انتخاب و جابه‌جایی", draw: "test_tube_rack",
  },
  {
    id: "petri_dish", name: "پلیت پتری", enName: "Petri Dish", category: "equipment", rarity: "common",
    price: 60, requiredLevel: 1, skillId: "microbiology",
    description: "ظرف کم‌عمق با محیط جامد آگار برای کشت و شمارش کلنی‌های میکروبی.",
    scientificRelevance: "ابزار پایه برای کشت، جداسازی و مشاهدهٔ کلنی‌های باکتری و قارچ.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "petri_dish",
  },
  {
    id: "pipette_basic", name: "پیپت پایه", enName: "Basic Pipette", category: "equipment", rarity: "common",
    price: 70, requiredLevel: 1, skillId: "techniques",
    description: "ابزار برداشتن حجم‌های کوچک و دقیق مایع با نوک یک‌بار مصرف.",
    scientificRelevance: "در رقت‌سازی، تلقیح و آماده‌سازی مخلوط واکنش‌ها نقش کلیدی دارد.",
    interaction: "انتخاب و جابه‌جایی", draw: "pipette_basic",
  },
  {
    id: "erlenmeyer_flask", name: "ارلن‌میر", enName: "Erlenmeyer Flask", category: "equipment", rarity: "common",
    price: 65, requiredLevel: 1, skillId: "biochem",
    description: "فلاسک مخروطی برای مخلوط‌کردن محلول‌ها و کشت مایع.",
    scientificRelevance: "برای تهیهٔ محیط مایع و کشت‌های هم‌زده کاربرد دارد.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "erlenmeyer_flask",
  },
  {
    id: "computer_station", name: "ایستگاه کامپیوتر", enName: "Lab Computer Workstation", category: "equipment", rarity: "common",
    price: 90, requiredLevel: 1, skillId: "bioinformatics",
    description: "رایانهٔ آزمایشگاه برای ثبت داده‌ها، تحلیل نتایج و جست‌وجوی توالی‌ها.",
    scientificRelevance: "پل ارتباطی آزمایشگاه با تحلیل‌های بیوانفورماتیکی و دفتر داده‌ها.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "computer_station",
  },
  {
    id: "slide_kit", name: "ست لام و اسلاید", enName: "Microscope Slide Kit", category: "equipment", rarity: "uncommon",
    price: 120, requiredLevel: 1, skillId: "cell",
    description: "لام، لامل و ابزار آماده‌سازی نمونه برای مشاهده با میکروسکوپ نوری.",
    scientificRelevance: "برای بررسی سلول‌های گیاهی و جانوری و ثبت مشاهدات میکروسکوپی.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "slide_kit",
  },
  {
    id: "magnetic_stirrer", name: "همزن مغناطیسی", enName: "Magnetic Stirrer", category: "equipment", rarity: "uncommon",
    price: 130, requiredLevel: 2, skillId: "biochem",
    description: "همزدن یکنواخت محلول‌ها با میلهٔ مغناطیسی بدون تماس مستقیم.",
    scientificRelevance: "برای حل‌کردن کامل بافرها و محیط‌های کشت ضروری است.",
    interaction: "انتخاب و جابه‌جایی", draw: "magnetic_stirrer",
  },
  {
    id: "lab_balance", name: "ترازوی آزمایشگاهی", enName: "Laboratory Balance", category: "equipment", rarity: "uncommon",
    price: 150, requiredLevel: 2, skillId: "biochem",
    description: "اندازه‌گیری دقیق جرم پودرها و مواد شیمیایی آزمایشگاه.",
    scientificRelevance: "غلظت محلول‌ها و محیط‌های کشت به توزین دقیق وابسته است.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "lab_balance",
  },
  {
    id: "centrifuge_basic", name: "سانتریفیوژ پایه", enName: "Basic Centrifuge", category: "equipment", rarity: "uncommon",
    price: 180, requiredLevel: 2, skillId: "techniques",
    description: "جداسازی اجزای نمونه بر اساس چگالی با چرخش سریع.",
    scientificRelevance: "برای ته‌نشینی سلول‌ها و جداسازی رسوب از محلول کاربرد دارد.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "centrifuge_basic",
  },
  {
    id: "microscope", name: "میکروسکوپ نوری", enName: "Light Microscope", category: "equipment", rarity: "uncommon",
    price: 220, requiredLevel: 1, skillId: "cell",
    description: "بزرگ‌نمایی نمونه‌ها با نور عبوری و مجموعه عدسی‌های چشمی و شیئی.",
    scientificRelevance: "مشاهدهٔ سلول‌ها، بافت‌ها و میکروارگانیسم‌ها در سطح میکرومتری.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "microscope",
  },
  {
    id: "incubator", name: "انکوباتور", enName: "Laboratory Incubator", category: "equipment", rarity: "rare",
    price: 380, requiredLevel: 4, skillId: "microbiology",
    description: "نگهداری نمونه‌ها در دما، رطوبت و جو کنترل‌شده برای رشد میکروارگانیسم‌ها.",
    scientificRelevance: "برای کشت باکتری‌ها در دمای مناسب (مثلاً ۳۷ درجهٔ سانتی‌گراد) لازم است.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "incubator",
  },
  {
    id: "electrophoresis_kit", name: "تانک الکتروفورز", enName: "Electrophoresis Kit", category: "equipment", rarity: "rare",
    price: 340, requiredLevel: 4, skillId: "molecular",
    description: "جداسازی قطعات DNA یا پروتئین بر اساس اندازه و بار الکتریکی در ژل.",
    scientificRelevance: "برای بررسی محصول PCR و تحلیل قطعات DNA استفاده می‌شود.",
    interaction: "انتخاب و جابه‌جایی", draw: "electrophoresis_kit",
  },
  {
    id: "spectrophotometer", name: "اسپکتروفتومتر", enName: "Spectrophotometer", category: "equipment", rarity: "rare",
    price: 420, requiredLevel: 5, skillId: "biochem",
    description: "اندازه‌گیری جذب نور نمونه در طول‌موج مشخص برای تعیین غلظت.",
    scientificRelevance: "سنجش غلظت DNA، پروتئین و رشد باکتری با جذب نوری (مثلاً OD600).",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "spectrophotometer",
  },
  {
    id: "pcr_thermocycler", name: "دستگاه PCR", enName: "PCR Thermocycler", category: "equipment", rarity: "epic",
    price: 680, requiredLevel: 8, skillId: "molecular",
    description: "دستگاه برنامه‌پذیر برای اجرای دقیق چرخه‌های دمایی PCR.",
    scientificRelevance: "تکثیر میلیونی یک قطعهٔ DNA هدف در چند ساعت.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "pcr_thermocycler",
  },
  {
    id: "advanced_centrifuge", name: "سانتریفیوژ پیشرفته", enName: "Advanced Centrifuge", category: "equipment", rarity: "epic",
    price: 720, requiredLevel: 9, skillId: "techniques",
    description: "سانتریفیوژ با دور بالا و کنترل دقیق دما برای جداسازی‌های حساس.",
    scientificRelevance: "برای رسوب‌دادن اسیدهای نوکلئیک و جداسازی اجزای سلولی.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "advanced_centrifuge",
  },
  {
    id: "cell_culture_hood", name: "هود کشت سلول", enName: "Cell Culture Hood", category: "equipment", rarity: "epic",
    price: 760, requiredLevel: 10, skillId: "cell",
    description: "محفظهٔ کار استریل با جریان هوای کنترل‌شده برای کشت سلول.",
    scientificRelevance: "جلوگیری از آلودگی کشت‌های سلولی و حفاظت از نمونه و کاربر.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "cell_culture_hood",
  },
  {
    id: "molecular_workstation", name: "ایستگاه مولکولی", enName: "Molecular Workstation", category: "equipment", rarity: "legendary",
    price: 1500, requiredLevel: 18, skillId: "molecular",
    description: "میز کار یکپارچه با پایپت، مانیتور و تجهیزات تحلیل مولکولی.",
    scientificRelevance: "تجمیع طراحی پرایمر، آماده‌سازی واکنش و تحلیل نتایج در یک ایستگاه.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "molecular_workstation",
  },
  {
    id: "sequencer", name: "دستگاه توالی‌یابی", enName: "DNA Sequencer", category: "equipment", rarity: "legendary",
    price: 1400, requiredLevel: 16, skillId: "genetics",
    description: "خوانش توالی نوکلئوتیدها برای مطالعهٔ ژنوم و تغییرات ژنتیکی.",
    scientificRelevance: "از تعیین توالی ژن تا شناسایی جهش‌ها و مطالعهٔ ژنوم‌ها.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "sequencer",
  },
  {
    id: "auto_lab_system", name: "سامانهٔ خودکار آزمایشگاه", enName: "Automated Lab System", category: "equipment", rarity: "legendary",
    price: 1800, requiredLevel: 22, skillId: "bioinformatics",
    description: "بازوی رباتیک و سامانهٔ مدیریت نمونه برای اجرای خودکار مراحل آزمایش.",
    scientificRelevance: "افزایش دقت، تکرارپذیری و سرعت در آزمایش‌های با حجم بالا.",
    interaction: "انتخاب برای مشاهدهٔ جزئیات", draw: "auto_lab_system",
  },
  {
    id: "potted_plant", name: "گیاه آزمایشگاه", enName: "Lab Plant", category: "decor", rarity: "common",
    price: 40, requiredLevel: 1, skillId: "cell",
    description: "گیاه کوچک رومیزی برای فضای سبز و آرامش بیشتر آزمایشگاه.",
    scientificRelevance: "یادآور نقش گیاهان به‌عنوان مدل‌های مطالعهٔ سلول و فتوسنتز.",
    interaction: "چیدمان تزئینی", draw: "potted_plant",
  },
  {
    id: "wall_chart", name: "پوستر علمی دیواری", enName: "Science Wall Chart", category: "decor", rarity: "common",
    price: 50, requiredLevel: 1, skillId: "bioinformatics",
    description: "پوستر چرخهٔ سلولی و ساختار DNA برای دیوار آزمایشگاه.",
    scientificRelevance: "مرور بصری مفاهیم پایه در فضای کار.",
    interaction: "چیدمان تزئینی", draw: "wall_chart",
  },
  {
    id: "storage_shelf", name: "قفسهٔ نگهداری", enName: "Storage Shelf", category: "decor", rarity: "uncommon",
    price: 110, requiredLevel: 2, skillId: "techniques",
    description: "قفسهٔ شیشه‌آلات و ظروف آزمایشگاهی با نظم و دسترسی آسان.",
    scientificRelevance: "سازمان‌دهی تجهیزات و کاهش خطر جابه‌جایی نادرست.",
    interaction: "چیدمان تزئینی", draw: "storage_shelf",
  },
];

export const LAB_SPECIMENS: LabSpecimenDef[] = [
  {
    id: "e_coli", name: "اشریشیا کلی", scientificName: "Escherichia coli", category: "microbiology", rarity: "common",
    description: "باکتری گرم‌منفی میله‌ای که در رودهٔ انسان و جانوران خون‌گرم زندگی می‌کند.",
    facts: ["بسیاری از سویه‌ها بی‌خطر و بخشی از میکروبیوتای روده‌اند.", "مدل پژوهشی مهمی در زیست‌شناسی مولکولی است.", "در محیط آگار، کلنی‌های گرد و صاف تشکیل می‌دهد."],
    discovery: "با تکمیل مأموریت «اولین کلنی تو» یا «کلنی‌های میکروبی» کشف می‌شود.",
  },
  {
    id: "s_cerevisiae", name: "مخمر نان", scientificName: "Saccharomyces cerevisiae", category: "microbiology", rarity: "common",
    description: "قارچ تک‌سلولی که در تخمیر و نانوایی کاربرد تاریخی دارد.",
    facts: ["یک قارچ یوکاریوتی تک‌سلولی است.", "در پژوهش‌های ژنتیک و چرخهٔ سلولی مدل است.", "تقسیم آن با جوانه‌زدن انجام می‌شود."],
    discovery: "با تکمیل مأموریت روزانهٔ «رقت و پیپت‌زنی» کشف می‌شود.",
  },
  {
    id: "b_subtilis", name: "باسیلوس سوبتیلیس", scientificName: "Bacillus subtilis", category: "microbiology", rarity: "uncommon",
    description: "باکتری گرم‌مثبت، میله‌ای و اسپورساز ساکن خاک.",
    facts: ["در شرایط سخت اسپور مقاوم می‌سازد.", "در پژوهش‌های زیست‌شناسی مولکولی مدل است.", "در رنگ‌آمیزی گرم بنفش دیده می‌شود."],
    discovery: "با تکمیل مأموریت «شناسایی باکتری‌های مهم» کشف می‌شود.",
  },
  {
    id: "s_aureus", name: "استافیلوکوکوس اورئوس", scientificName: "Staphylococcus aureus", category: "microbiology", rarity: "rare",
    description: "باکتری گرم‌مثبت کروی و خوشه‌ای که می‌تواند عامل عفونت باشد.",
    facts: ["در رنگ‌آمیزی گرم بنفش و کروی دیده می‌شود.", "برخی سویه‌ها به چند آنتی‌بیوتیک مقاوم‌اند.", "روی آگار مانیتول نمکی قابل تشخیص است."],
    discovery: "با تکمیل مأموریت «شناسایی باکتری‌های مهم» کشف می‌شود.",
  },
  {
    id: "plant_cell", name: "سلول گیاهی", scientificName: "Plant cell", category: "cell", rarity: "common",
    description: "سلول یوکاریوتی دارای دیوارهٔ سلولی، کلروپلاست و واکوئل مرکزی بزرگ.",
    facts: ["دیوارهٔ سلولی از سلولز شکل و استحکام می‌دهد.", "کلروپلاست محل فتوسنتز است.", "واکوئل مرکزی بزرگ در حفظ فشار تورژسانس نقش دارد."],
    discovery: "با تکمیل مأموریت «میکروسکوپ و سلول‌ها» کشف می‌شود.",
  },
  {
    id: "animal_cell", name: "سلول جانوری", scientificName: "Animal cell", category: "cell", rarity: "common",
    description: "سلول یوکاریوتی بدون دیوارهٔ سلولی با غشای انعطاف‌پذیر.",
    facts: ["دیوارهٔ سلولی ندارد و شکل متنوعی می‌گیرد.", "میتوکندری، شبکهٔ آندوپلاسمی و دستگاه گلژی دارد.", "برای شکل و حرکت از اسکلت سلولی استفاده می‌کند."],
    discovery: "با تکمیل مأموریت «میکروسکوپ و سلول‌ها» کشف می‌شود.",
  },
  {
    id: "mitochondrion", name: "میتوکندری", scientificName: "Mitochondrion", category: "cell", rarity: "uncommon",
    description: "اندامک دو غشایی که بیشتر ATP سلول را با تنفس هوازی تولید می‌کند.",
    facts: ["غشای داخلی آن چین‌خورده و کریستا نام دارد.", "DNA حلقه‌ای مستقل دارد.", "در سلول‌های پرانرژی فراوان‌تر است."],
    discovery: "با تکمیل مأموریت «میکروسکوپ و سلول‌ها» کشف می‌شود.",
  },
  {
    id: "neuron", name: "نورون", scientificName: "Neuron", category: "cell", rarity: "rare",
    description: "سلول تخصص‌یافتهٔ دستگاه عصبی برای دریافت و انتقال پیام‌های الکتریکی.",
    facts: ["دندریت‌ها ورودی و آکسون خروجی سیگنال را منتقل می‌کنند.", "غلاف میلین سرعت هدایت پیام را بالا می‌برد.", "در دستگاه عصبی محیطی، سلول شوان میلین می‌سازد."],
    discovery: "با تکمیل مأموریت «سلول‌های عصبی» کشف می‌شود.",
  },
  {
    id: "dna_structure", name: "ساختار DNA", scientificName: "DNA double helix", category: "molecular", rarity: "common",
    description: "مارپیچ دوگانه‌ای که اطلاعات ژنتیکی را در توالی بازها ذخیره می‌کند.",
    facts: ["آدنین با تیمین و گوانین با سیتوزین جفت می‌شود.", "دو رشته ماهیت پادموازی دارند.", "پیوند هیدروژنی بین بازها دو رشته را کنار هم نگه می‌دارد."],
    discovery: "با تکمیل مأموریت «DNA و ژنتیک» کشف می‌شود.",
  },
  {
    id: "plasmid", name: "پلاسمید", scientificName: "Plasmid", category: "molecular", rarity: "uncommon",
    description: "قطعهٔ DNA حلقوی و مستقل از کروموزوم که در باکتری‌ها یافت می‌شود.",
    facts: ["می‌تواند ژن‌های مقاومت آنتی‌بیوتیکی را حمل کند.", "در مهندسی ژنتیک برای انتقال ژن استفاده می‌شود.", "به‌طور مستقل تکثیر می‌شود."],
    discovery: "با تکمیل مأموریت هفتگی «کارگاه PCR» کشف می‌شود.",
  },
  {
    id: "protein_structure", name: "ساختار پروتئین", scientificName: "Protein structure", category: "biochem", rarity: "uncommon",
    description: "زنجیرهٔ اسیدهای آمینه که با تاخوردگی به شکل سه‌بعدی فعال می‌رسد.",
    facts: ["ساختار اولیه ترتیب اسیدهای آمینه است.", "ساختار دوم شامل مارپیچ آلفا و صفحهٔ بتاست.", "شکل سه‌بعدی، عملکرد پروتئین را تعیین می‌کند."],
    discovery: "با تکمیل مأموریت «آنزیم‌ها و پروتئین‌ها» کشف می‌شود.",
  },
  {
    id: "bacteriophage", name: "باکتریوفاژ", scientificName: "Bacteriophage", category: "genetics", rarity: "rare",
    description: "ویروسی که فقط باکتری‌ها را آلوده می‌کند و از آن‌ها برای تکثیر استفاده می‌کند.",
    facts: ["از باکتری‌ها بزرگ‌تر نیست و ساختار ساده‌ای دارد.", "در چرخهٔ لیتیک سلول میزبان را می‌شکند.", "در چرخهٔ لیزوژنیک ژنومش در ژنوم باکتری ادغام می‌شود."],
    discovery: "با تکمیل مأموریت «ویروس‌ها و باکتریوفاژها» کشف می‌شود.",
  },
];

const OPT = {
  petri: { id: "petri_dish", label: "پلیت پتری" },
  flask: { id: "erlenmeyer_flask", label: "ارلن‌میر" },
  pcr: { id: "pcr_thermocycler", label: "دستگاه PCR" },
  centrifuge: { id: "centrifuge_basic", label: "سانتریفیوژ پایه" },
  spectro: { id: "spectrophotometer", label: "اسپکتروفتومتر" },
  pipette: { id: "pipette_basic", label: "پیپت پایه" },
  beaker: { id: "beaker_250", label: "بشر ۲۵۰ میلی‌لیتری" },
  stirrer: { id: "magnetic_stirrer", label: "همزن مغناطیسی" },
  incubator: { id: "incubator", label: "انکوباتور" },
  electro: { id: "electrophoresis_kit", label: "تانک الکتروفورز" },
};

export const LAB_QUESTS: LabQuestDef[] = [
  // ── Daily quests ──────────────────────────────────────────────────────
  {
    id: "daily_colony",
    title: "کلنی‌های میکروبی",
    description: "کلنی‌ها را روی پلیت آگار تفسیر کن، ابزار کشت را انتخاب کن و یک محاسبهٔ CFU انجام بده.",
    category: "مأموریت روزانه",
    difficulty: "مقدماتی",
    period: "daily",
    minLevel: 1,
    skills: ["microbiology", "techniques"],
    xp: 60,
    coins: 25,
    rewardItem: "petri_dish",
    rewardSpecimens: ["e_coli"],
    estimatedMinutes: 5,
    steps: [
      {
        id: "colony_interpret",
        kind: "image",
        visual: "colonies",
        context: "روی پلیت آگار، هر کلنی از یک سلول یا یک واحد تشکیل‌دهندهٔ کلنی (CFU) رشد می‌کند.",
        prompt: "در تصویر، کلنی‌های جدا و گرد روی محیط کشت دیده می‌شود. کدام تفسیر درست‌تر است؟",
        options: [
          { id: "a", label: "هر کلنی از یک سلول یا یک واحد تشکیل‌دهندهٔ کلنی (CFU) رشد کرده است." },
          { id: "b", label: "هر کلنی از تجمع تصادفی گرد و غبار روی پلیت است." },
          { id: "c", label: "وجود کلنی روی پلیت همیشه نشانهٔ آلودگی است." },
          { id: "d", label: "شمارش کلنی دقیقاً برابر تعداد همهٔ سلول‌های زنده است." },
        ],
        correct: "a",
        explanation: "هر کلنی از تکثیر یک سلول یا یک واحد تشکیل‌دهندهٔ کلنی پدید می‌آید؛ به همین دلیل نتیجه را به‌صورت CFU گزارش می‌کنیم، نه تعداد دقیق سلول‌ها.",
      },
      {
        id: "colony_tool",
        kind: "equipment",
        prompt: "برای کشت میکروارگانیسم روی محیط جامد آگار، کدام ابزار را انتخاب می‌کنی؟",
        options: [OPT.petri, OPT.pcr, OPT.centrifuge, OPT.spectro],
        correct: "petri_dish",
        explanation: "پلیت پتری ظرف کم‌عمق حاوی آگار است و برای کشت، جداسازی و شمارش کلنی‌ها استفاده می‌شود.",
      },
      {
        id: "cfu_math",
        kind: "mcq",
        context: "فرمول: CFU/mL = تعداد کلنی ÷ (حجم تلقیح بر حسب میلی‌لیتر × ضریب رقت)",
        prompt: "اگر ۰٫۱ میلی‌لیتر از رقت ۱۰⁻⁴ روی پلیت ۴۸ کلنی بدهد، غلظت اولیه چند CFU/mL است؟",
        options: [
          { id: "a", label: "۴٫۸ × ۱۰⁶" },
          { id: "b", label: "۴٫۸ × ۱۰⁵" },
          { id: "c", label: "۴٫۸ × ۱۰⁷" },
          { id: "d", label: "۴٫۸ × ۱۰⁴" },
        ],
        correct: "a",
        explanation: "۴۸ ÷ (۰٫۱ × ۱۰⁻⁴) = ۴۸ ÷ ۱۰⁻⁵ = ۴٫۸ × ۱۰⁶ CFU/mL.",
      },
    ],
  },
  {
    id: "daily_dilution",
    title: "رقت و پیپت‌زنی",
    description: "یک محلول رقیق بساز، مراحل رقت سریالی را مرتب کن و ابزار دقیق را انتخاب کن.",
    category: "مأموریت روزانه",
    difficulty: "مقدماتی",
    period: "daily",
    minLevel: 1,
    skills: ["techniques", "biochem"],
    xp: 55,
    coins: 20,
    rewardSpecimens: ["s_cerevisiae"],
    estimatedMinutes: 5,
    steps: [
      {
        id: "dilution_math",
        kind: "mcq",
        context: "رابطهٔ رقت: C₁V₁ = C₂V₂",
        prompt: "برای تهیهٔ ۱۰ میلی‌لیتر محلول ۲۰٪ از محلول ذخیرهٔ ۱۰۰٪، به چند میلی‌لیتر از محلول ذخیره نیاز داری؟",
        options: [
          { id: "a", label: "۰٫۲ میلی‌لیتر" },
          { id: "b", label: "۲ میلی‌لیتر" },
          { id: "c", label: "۵ میلی‌لیتر" },
          { id: "d", label: "۸ میلی‌لیتر" },
        ],
        correct: "b",
        explanation: "C₁V₁ = C₂V₂ ⇒ ۱۰۰ × V₁ = ۲۰ × ۱۰ ⇒ V₁ = ۲ میلی‌لیتر. سپس حجم را با رقیق‌کننده به ۱۰ میلی‌لیتر می‌رسانیم.",
      },
      {
        id: "dilution_sequence",
        kind: "sequence",
        prompt: "مراحل رقت سریالی را به ترتیب درست مرتب کن. گزینه‌ها را به ترتیب کلیک کن.",
        options: [
          { id: "s1", label: "تکرار رقت با نوک پیپت تازه" },
          { id: "s2", label: "برچسب‌گذاری لوله‌های رقیق‌کننده" },
          { id: "s3", label: "انتقال حجم مشخص به لوله و مخلوط‌کردن کامل" },
          { id: "s4", label: "برداشتن حجم مشخص از نمونه با پیپت استریل" },
        ],
        correct: "s2,s4,s3,s1",
        explanation: "ابتدا لوله‌ها را برچسب می‌زنیم، سپس از نمونه پیپت می‌کنیم، به رقیق‌کننده منتقل و مخلوط می‌کنیم و برای رقت بعدی از نوک تازه استفاده می‌کنیم تا خطای انتقال کاهش یابد.",
      },
      {
        id: "dilution_tool",
        kind: "equipment",
        prompt: "برای برداشتن حجم دقیق و استریل از محلول، کدام ابزار مناسب‌تر است؟",
        options: [OPT.pipette, OPT.flask, OPT.beaker, OPT.stirrer],
        correct: "pipette_basic",
        explanation: "پیپت با نوک استریل، حجم‌های کوچک و دقیق را بدون آلودگی منتقل می‌کند.",
      },
    ],
  },
  {
    id: "daily_genetics",
    title: "از ژن به پروتئین",
    description: "رونویسی را تمرین کن، مراحل بیان ژن را مرتب کن و جایگاه مادهٔ ژنتیکی را بشناس.",
    category: "مأموریت روزانه",
    difficulty: "مقدماتی",
    period: "daily",
    minLevel: 1,
    skills: ["genetics", "molecular"],
    xp: 65,
    coins: 25,
    rewardItem: "erlenmeyer_flask",
    estimatedMinutes: 6,
    steps: [
      {
        id: "transcription",
        kind: "mcq",
        prompt: "در رونویسی، توالی 5'-ATG-3' در رشتهٔ mRNA چه کدونی می‌سازد؟",
        options: [
          { id: "a", label: "5'-AUG-3'" },
          { id: "b", label: "5'-TAC-3'" },
          { id: "c", label: "5'-UAC-3'" },
          { id: "d", label: "5'-ATG-3'" },
        ],
        correct: "a",
        explanation: "در RNA باز تیمین با اوراسیل جایگزین می‌شود؛ بنابراین 5'-ATG-3' در mRNA به 5'-AUG-3' رونویسی می‌شود. AUG کدون آغاز ترجمه است.",
      },
      {
        id: "expression_sequence",
        kind: "sequence",
        prompt: "مراحل بیان ژن در یک سلول یوکاریوتی را به ترتیب درست مرتب کن.",
        options: [
          { id: "g1", label: "ترجمه روی ریبوزوم" },
          { id: "g2", label: "رونویسی در هسته" },
          { id: "g3", label: "خروج mRNA از هسته" },
          { id: "g4", label: "پردازش mRNA (پوشاندن و پیرایش)" },
        ],
        correct: "g2,g4,g3,g1",
        explanation: "ابتدا رونویسی در هسته انجام می‌شود، سپس mRNA پردازش می‌شود، از منافذ هسته خارج می‌شود و در سیتوپلاسم روی ریبوزوم ترجمه می‌شود.",
      },
      {
        id: "genetic_material",
        kind: "identify",
        prompt: "کدام ساختار، بخش اصلی مادهٔ ژنتیکی سلول یوکاریوتی را در خود نگه می‌دارد؟",
        options: [
          { id: "a", label: "هسته (Nucleus)", art: "nucleus" },
          { id: "b", label: "میتوکندری", art: "mitochondrion" },
          { id: "c", label: "ریبوزوم", art: "ribosome" },
          { id: "d", label: "دستگاه گلژی", art: "golgi" },
        ],
        correct: "a",
        explanation: "بیشتر DNA سلول یوکاریوتی در هسته قرار دارد. میتوکندری هم DNA حلقه‌ای خودش را دارد، اما بخش اصلی مادهٔ ژنتیکی در هسته است.",
      },
    ],
  },

  // ── Weekly quest ──────────────────────────────────────────────────────
  {
    id: "weekly_pcr",
    title: "کارگاه PCR",
    description: "چرخهٔ دمایی PCR را بچین، نقش آنزیم و پرایمر را توضیح بده و دستگاه مناسب را بشناس.",
    category: "مأموریت هفتگی",
    difficulty: "متوسط",
    period: "weekly",
    minLevel: 2,
    skills: ["molecular", "techniques"],
    xp: 180,
    coins: 80,
    rewardItem: "pipette_basic",
    rewardSpecimens: ["plasmid"],
    estimatedMinutes: 10,
    steps: [
      {
        id: "pcr_cycle",
        kind: "sequence",
        prompt: "مراحل چرخهٔ استاندارد PCR را به ترتیب درست مرتب کن.",
        options: [
          { id: "p1", label: "گسترش (۷۲ درجهٔ سانتی‌گراد)" },
          { id: "p2", label: "دناتوراسیون (۹۴ تا ۹۸ درجهٔ سانتی‌گراد)" },
          { id: "p3", label: "اتصال پرایمر (۵۰ تا ۶۵ درجهٔ سانتی‌گراد)" },
        ],
        correct: "p2,p3,p1",
        explanation: "در هر چرخه ابتدا دو رشتهٔ DNA با گرما از هم جدا می‌شوند، سپس پرایمرها به رشته‌های الگو متصل می‌شوند و در پایان DNA پلیمراز رشتهٔ جدید را می‌سازد.",
      },
      {
        id: "taq_role",
        kind: "mcq",
        prompt: "نقش آنزیم Taq DNA polymerase در PCR چیست؟",
        options: [
          { id: "a", label: "سنتز رشتهٔ مکمل DNA با تحمل دماهای بالا" },
          { id: "b", label: "برش DNA در جایگاه‌های خاص" },
          { id: "c", label: "اتصال دو رشتهٔ DNA به یکدیگر" },
          { id: "d", label: "تجزیهٔ RNA به نوکلئوتیدها" },
        ],
        correct: "a",
        explanation: "Taq DNA polymerase از باکتری Thermus aquaticus گرفته شده و در دمای بالا پایدار است؛ بنابراین در مرحلهٔ گسترش، رشتهٔ مکمل را می‌سازد.",
      },
      {
        id: "pcr_device",
        kind: "equipment",
        prompt: "کدام دستگاه چرخه‌های دمایی PCR را با دقت اجرا می‌کند؟",
        options: [OPT.pcr, OPT.spectro, OPT.incubator, OPT.centrifuge],
        correct: "pcr_thermocycler",
        explanation: "ترموسایکلر دمای بلوک نمونه را در هر چرخه به‌طور خودکار بین مراحل دناتوراسیون، اتصال و گسترش تغییر می‌دهد.",
      },
      {
        id: "primer_role",
        kind: "mcq",
        prompt: "پرایمرها در واکنش PCR چه نقشی دارند؟",
        options: [
          { id: "a", label: "شروع سنتز DNA در ناحیهٔ هدف موردنظر" },
          { id: "b", label: "تأمین انرژی برای آنزیم" },
          { id: "c", label: "جدا کردن دو رشتهٔ DNA با گرما" },
          { id: "d", label: "رنگ‌آمیزی محصول برای مشاهده با چشم" },
        ],
        correct: "a",
        explanation: "پرایمرها قطعات کوتاه تک‌رشته‌ای DNA هستند که به ابتدا و انتهای ناحیهٔ هدف متصل می‌شوند و نقطهٔ شروع ساخت رشتهٔ جدید را تعیین می‌کنند.",
      },
    ],
  },

  // ── One-time scientific quests ────────────────────────────────────────
  {
    id: "sci_first_colony",
    title: "اولین کلنی تو",
    description: "مبانی کشت میکروبی را تمرین کن و اولین نمونهٔ مجموعه‌ات را کشف کن.",
    category: "مأموریت علمی",
    difficulty: "مقدماتی",
    period: "once",
    minLevel: 1,
    skills: ["microbiology", "techniques"],
    xp: 80,
    coins: 30,
    rewardItem: "petri_dish",
    rewardSpecimens: ["e_coli"],
    estimatedMinutes: 6,
    steps: [
      {
        id: "first_colony_meaning",
        kind: "image",
        visual: "colonies",
        context: "در کشت روی آگار، سلول‌های جدا روی سطح پلیت هرکدام با تقسیم ساخته‌شده کلنی‌های قابل مشاهده می‌سازند.",
        prompt: "کدام گزینه دربارهٔ کلنی‌های جدا روی آگار درست است؟",
        options: [
          { id: "a", label: "هر کلنی از یک سلول یا یک واحد تشکیل‌دهندهٔ کلنی رشد می‌کند." },
          { id: "b", label: "هر کلنی همیشه از چند نوع میکروارگانیسم متفاوت ساخته می‌شود." },
          { id: "c", label: "کلنی فقط وقتی دیده می‌شود که باکتری بیماری‌زا باشد." },
          { id: "d", label: "کلنی‌ها ساختارهایی از جنس کاغذ هستند که به آگار اضافه می‌شوند." },
        ],
        correct: "a",
        explanation: "هر کلنی از تکثیر یک سلول یا یک واحد تشکیل‌دهندهٔ کلنی روی محیط جامد تشکیل می‌شود؛ به همین دلیل می‌توانیم کلنی‌ها را بشماریم.",
      },
      {
        id: "first_colony_tool",
        kind: "equipment",
        prompt: "برای شروع کشت روی محیط جامد، کدام ابزار پایه را برمی‌داری؟",
        options: [OPT.petri, OPT.electro, OPT.pcr, OPT.centrifuge],
        correct: "petri_dish",
        explanation: "پلیت پتری ظرف کم‌عمق حاوی محیط آگار است و رایج‌ترین ابزار کشت و جداسازی کلنی‌هاست.",
      },
      {
        id: "first_colony_organism",
        kind: "identify",
        prompt: "کدام گزینه یک باکتری گرم‌منفی میله‌ای است که در رودهٔ انسان و در آزمایشگاه مدل پژوهشی مهمی است؟",
        options: [
          { id: "a", label: "اشریشیا کلی", art: "e_coli" },
          { id: "b", label: "ساکارومایسس سرویزیه", art: "s_cerevisiae" },
          { id: "c", label: "باسیلوس سوبتیلیس", art: "b_subtilis" },
          { id: "d", label: "باکتریوفاژ T4", art: "bacteriophage" },
        ],
        correct: "a",
        explanation: "E. coli یک باکتری گرم‌منفی میله‌ای است؛ ساکارومایسس مخمر (قارچ) و باکتریوفاژ یک ویروس است و باسیلوس سوبتیلیس گرم‌مثبت است.",
      },
    ],
  },
  {
    id: "sci_microscopy",
    title: "میکروسکوپ و سلول‌ها",
    description: "با میکروسکوپ نوری کار کن، بزرگ‌نمایی را حساب کن و سلول‌ها و اندامک‌ها را بشناس.",
    category: "مأموریت علمی",
    difficulty: "مقدماتی",
    period: "once",
    minLevel: 1,
    skills: ["cell", "techniques"],
    xp: 100,
    coins: 35,
    rewardItem: "slide_kit",
    rewardSpecimens: ["plant_cell", "animal_cell", "mitochondrion"],
    estimatedMinutes: 8,
    steps: [
      {
        id: "chloroplast",
        kind: "identify",
        prompt: "در سلول گیاهی، کدام ساختار برای فتوسنتز تخصص یافته و در سلول جانوری وجود ندارد؟",
        options: [
          { id: "a", label: "کلروپلاست", art: "chloroplast" },
          { id: "b", label: "میتوکندری", art: "mitochondrion" },
          { id: "c", label: "هسته", art: "nucleus" },
          { id: "d", label: "ریبوزوم", art: "ribosome" },
        ],
        correct: "a",
        explanation: "کلروپلاست اندامک فتوسنتز در سلول‌های گیاهی و جلبک‌هاست و در سلول جانوری وجود ندارد.",
      },
      {
        id: "magnification",
        kind: "mcq",
        context: "بزرگ‌نمایی کل = بزرگ‌نمایی عدسی چشمی × بزرگ‌نمایی عدسی شیئی",
        prompt: "بزرگ‌نمایی کل میکروسکوپ با عدسی چشمی ۱۰× و عدسی شیئی ۴۰× چقدر است؟",
        options: [
          { id: "a", label: "۴۰۰ برابر" },
          { id: "b", label: "۵۰ برابر" },
          { id: "c", label: "۴۰۰۰ برابر" },
          { id: "d", label: "۱۰۴ برابر" },
        ],
        correct: "a",
        explanation: "۱۰ × ۴۰ = ۴۰۰؛ یعنی تصویر ۴۰۰ برابر بزرگ‌تر از نمونه دیده می‌شود.",
      },
      {
        id: "cell_wall",
        kind: "image",
        visual: "microscope_cells",
        prompt: "در تصویر میکروسکوپی سلول گیاهی، کدام گزینه بهترین توصیف برای دیوارهٔ سلولی است؟",
        options: [
          { id: "a", label: "لایه‌ای نسبتاً سخت در بیرون غشا که شکل سلول را حفظ می‌کند." },
          { id: "b", label: "غشای دو لایه‌ای دور هسته که DNA را نگه می‌دارد." },
          { id: "c", label: "اندامکی برای تولید بیشتر ATP سلول." },
          { id: "d", label: "شبکه‌ای از ریبوزوم‌ها برای ساخت پروتئین." },
        ],
        correct: "a",
        explanation: "دیوارهٔ سلولی گیاهی از سلولز ساخته شده، بیرون غشای سلولی قرار دارد و به سلول شکل و استحکام می‌دهد.",
      },
      {
        id: "mitochondrion_identify",
        kind: "identify",
        prompt: "کدام اندامک را «نیروگاه سلول» می‌نامند زیرا بیشتر ATP را تولید می‌کند؟",
        options: [
          { id: "a", label: "میتوکندری", art: "mitochondrion" },
          { id: "b", label: "هسته", art: "nucleus" },
          { id: "c", label: "دستگاه گلژی", art: "golgi" },
          { id: "d", label: "لیزوزوم", art: "lysosome" },
        ],
        correct: "a",
        explanation: "میتوکندری با تنفس هوازی و زنجیرهٔ انتقال الکترون بیشتر ATP سلول را می‌سازد.",
      },
    ],
  },
  {
    id: "sci_dna",
    title: "DNA و ژنتیک",
    description: "جفت‌شدن بازها، مکمل معکوس، استخراج DNA و منطق ژل الکتروفورز را تمرین کن.",
    category: "مأموریت علمی",
    difficulty: "متوسط",
    period: "once",
    minLevel: 2,
    skills: ["molecular", "genetics"],
    xp: 130,
    coins: 45,
    rewardItem: "electrophoresis_kit",
    rewardSpecimens: ["dna_structure"],
    estimatedMinutes: 9,
    steps: [
      {
        id: "base_pair",
        kind: "identify",
        prompt: "در مولکول DNA، آدنین (A) با کدام باز جفت می‌شود؟",
        options: [
          { id: "a", label: "تیمین (T)", art: "base_t" },
          { id: "b", label: "گوانین (G)", art: "base_g" },
          { id: "c", label: "سیتوزین (C)", art: "base_c" },
          { id: "d", label: "اوراسیل (U)", art: "base_u" },
        ],
        correct: "a",
        explanation: "در DNA، آدنین با تیمین (دو پیوند هیدروژنی) و گوانین با سیتوزین (سه پیوند هیدروژنی) جفت می‌شوند. اوراسیل در RNA جای تیمین را می‌گیرد.",
      },
      {
        id: "rev_comp",
        kind: "mcq",
        context: "مکمل معکوس: ابتدا باز مکمل هر باز را بنویس، سپس ترتیب رشته را برعکس کن.",
        prompt: "اگر یک رشتهٔ DNA برابر 5'-GATTACA-3' باشد، مکمل معکوس آن کدام است؟",
        options: [
          { id: "a", label: "5'-TGTAATC-3'" },
          { id: "b", label: "5'-CTAATGT-3'" },
          { id: "c", label: "5'-GATTACA-3'" },
          { id: "d", label: "5'-ACATTAG-3'" },
        ],
        correct: "a",
        explanation: "مکمل GATTACA می‌شود CTAATGT (به سمت 3' تا 5')؛ با برعکس‌کردن آن، مکمل معکوس به شکل 5'-TGTAATC-3' به دست می‌آید.",
      },
      {
        id: "dna_extraction_sequence",
        kind: "sequence",
        prompt: "مراحل کلی استخراج DNA به روش رسوبی را به ترتیب درست مرتب کن.",
        options: [
          { id: "d1", label: "رسوب DNA با الکل سرد" },
          { id: "d2", label: "لیز سلول‌ها برای آزادسازی محتوا" },
          { id: "d3", label: "شست‌وشو و حل‌کردن DNA" },
          { id: "d4", label: "رسوب‌دادن پروتئین‌ها و جداسازی آن‌ها" },
        ],
        correct: "d2,d4,d1,d3",
        explanation: "ابتدا سلول‌ها لیز می‌شوند، سپس پروتئین‌ها رسوب داده و جدا می‌شوند، DNA با الکل سرد رسوب می‌کند و در پایان شسته و در بافر حل می‌شود.",
      },
      {
        id: "gel_logic",
        kind: "image",
        visual: "gel",
        prompt: "در ژل الکتروفورز، قطعات کوچک‌تر DNA چه رفتاری دارند؟",
        options: [
          { id: "a", label: "سریع‌تر در ژل حرکت می‌کنند و دورتر از چاهک (پایین‌تر) دیده می‌شوند." },
          { id: "b", label: "کندتر حرکت می‌کنند و نزدیک چاهک باقی می‌مانند." },
          { id: "c", label: "با بار مثبت به سمت قطب مثبت حرکت می‌کنند." },
          { id: "d", label: "در ژل حرکت نمی‌کنند و فقط با نور دیده می‌شوند." },
        ],
        correct: "a",
        explanation: "DNA به‌دلیل گروه‌های فسفات بار منفی دارد و به سمت قطب مثبت حرکت می‌کند. شبکهٔ ژل قطعات کوچک‌تر را راحت‌تر عبور می‌دهد، پس آن‌ها دورتر حرکت می‌کنند.",
      },
    ],
  },
  {
    id: "sci_enzyme",
    title: "آنزیم‌ها و پروتئین‌ها",
    description: "ویژگی آنزیم‌ها، سطوح ساختار پروتئین و کار اسپکتروفتومتر را یاد بگیر.",
    category: "مأموریت علمی",
    difficulty: "متوسط",
    period: "once",
    minLevel: 3,
    requiresQuest: "sci_microscopy",
    skills: ["biochem", "techniques"],
    xp: 150,
    coins: 55,
    rewardItem: "spectrophotometer",
    rewardSpecimens: ["protein_structure"],
    estimatedMinutes: 9,
    steps: [
      {
        id: "enzyme_specificity",
        kind: "mcq",
        prompt: "چه ویژگی‌ای باعث می‌شود هر آنزیم فقط واکنش خاصی را کاتالیز کند؟",
        options: [
          { id: "a", label: "شکل سه‌بعدی جایگاه فعال و تطابق آن با سوبسترا" },
          { id: "b", label: "وجود کربن در ساختار آنزیم" },
          { id: "c", label: "قرار گرفتن آنزیم در دمای اتاق" },
          { id: "d", label: "توانایی آنزیم در تغییر pH محلول" },
        ],
        correct: "a",
        explanation: "جایگاه فعال آنزیم شکل سه‌بعدی ویژه‌ای دارد که فقط سوبسترای سازگار با آن می‌تواند در آن قرار گیرد و واکنش را سریع‌تر کند.",
      },
      {
        id: "protein_levels",
        kind: "image",
        visual: "protein",
        prompt: "کدام سطح ساختار پروتئین به ترتیب دقیق اسیدهای آمینه در زنجیرهٔ پلی‌پپتیدی اشاره دارد؟",
        options: [
          { id: "a", label: "ساختار اولیه" },
          { id: "b", label: "ساختار ثانویه" },
          { id: "c", label: "ساختار سوم" },
          { id: "d", label: "ساختار چهارم" },
        ],
        correct: "a",
        explanation: "ساختار اولیه همان توالی اسیدهای آمینه است. ساختارهای ثانویه (مارپیچ آلفا و صفحهٔ بتا)، سوم و چهارم به ترتیب به خم‌شدن‌های بعدی و کنار هم قرار گرفتن زیرواحدها مربوط‌اند.",
      },
      {
        id: "spectro_use",
        kind: "equipment",
        prompt: "برای اندازه‌گیری جذب نور نمونه در طول‌موج مشخص، کدام دستگاه را انتخاب می‌کنی؟",
        options: [OPT.spectro, OPT.centrifuge, OPT.incubator, OPT.pcr],
        correct: "spectrophotometer",
        explanation: "اسپکتروفتومتر شدت نور عبوری از نمونه را در طول‌موج انتخاب‌شده می‌سنجد و از روی جذب نور، غلظت یا چگالی نمونه را تخمین می‌زند.",
      },
    ],
  },
  {
    id: "sci_microbes",
    title: "شناسایی باکتری‌های مهم",
    description: "رنگ‌آمیزی گرم، باسیلوس سوبتیلیس، استافیلوکوکوس اورئوس و محیط انتخابی را بشناس.",
    category: "مأموریت علمی",
    difficulty: "متوسط",
    period: "once",
    minLevel: 4,
    requiresQuest: "sci_first_colony",
    skills: ["microbiology", "techniques"],
    xp: 170,
    coins: 60,
    rewardItem: "incubator",
    rewardSpecimens: ["b_subtilis", "s_aureus"],
    estimatedMinutes: 10,
    steps: [
      {
        id: "gram_color",
        kind: "mcq",
        prompt: "باکتری‌های گرم‌مثبت در رنگ‌آمیزی گرم به چه رنگی دیده می‌شوند؟",
        options: [
          { id: "a", label: "بنفش" },
          { id: "b", label: "صورتی تا قرمز" },
          { id: "c", label: "آبی روشن" },
          { id: "d", label: "بی‌رنگ" },
        ],
        correct: "a",
        explanation: "لایهٔ ضخیم پپتیدوگلیکان در دیوارهٔ باکتری‌های گرم‌مثبت رنگ کریستال ویوله را نگه می‌دارد و آن‌ها بنفش دیده می‌شوند؛ گرم‌منفی‌ها با رنگ سافرانین صورتی تا قرمز می‌شوند.",
      },
      {
        id: "bacillus_identify",
        kind: "identify",
        prompt: "کدام گزینه یک باکتری گرم‌مثبت، میله‌ای و اسپورساز است که در خاک و آزمایشگاه‌های میکروبیولوژی رایج است؟",
        options: [
          { id: "a", label: "باسیلوس سوبتیلیس", art: "b_subtilis" },
          { id: "b", label: "اشریشیا کلی", art: "e_coli" },
          { id: "c", label: "استافیلوکوکوس اورئوس", art: "s_aureus" },
          { id: "d", label: "ساکارومایسس سرویزیه", art: "s_cerevisiae" },
        ],
        correct: "a",
        explanation: "Bacillus subtilis گرم‌مثبت، میله‌ای و اسپورساز است. E. coli گرم‌منفی، S. aureus کروی و S. cerevisiae یک مخمر است.",
      },
      {
        id: "mans",
        kind: "mcq",
        prompt: "کدام محیط کشت برای جداسازی و تشخیص استافیلوکوکوس اورئوس بر پایهٔ تحمل نمک استفاده می‌شود؟",
        options: [
          { id: "a", label: "آگار مانیتول نمکی (Mannitol Salt Agar)" },
          { id: "b", label: "آگار مغذی ساده" },
          { id: "c", label: "محیط مک‌کانکی" },
          { id: "d", label: "آب پپتون بدون نمک" },
        ],
        correct: "a",
        explanation: "آگار مانیتول نمکی دارای نمک زیاد است؛ استافیلوکوک‌ها نمک را تحمل می‌کنند و S. aureus مانیتول را تخمیر کرده و محیط را زرد می‌کند.",
      },
      {
        id: "incubator_use",
        kind: "equipment",
        prompt: "برای نگهداری پلیت‌های کشت‌شده در دمای ثابت ۳۷ درجهٔ سانتی‌گراد، کدام دستگاه را انتخاب می‌کنی؟",
        options: [OPT.incubator, OPT.spectro, OPT.electro, OPT.stirrer],
        correct: "incubator",
        explanation: "انکوباتور دمای ثابت و مناسب را برای رشد باکتری‌ها فراهم می‌کند؛ ۳۷ درجه برای بسیاری از باکتری‌های بیماری‌زا و مدل مناسب است.",
      },
    ],
  },
  {
    id: "sci_virology",
    title: "ویروس‌ها و باکتریوفاژها",
    description: "باکتریوفاژها، چرخهٔ لیتیک و چرخهٔ لیزوژنیک را بررسی کن.",
    category: "مأموریت علمی",
    difficulty: "پیشرفته",
    period: "once",
    minLevel: 6,
    requiresQuest: "sci_microbes",
    skills: ["microbiology", "genetics", "molecular"],
    xp: 200,
    coins: 70,
    rewardItem: "advanced_centrifuge",
    rewardSpecimens: ["bacteriophage"],
    estimatedMinutes: 10,
    steps: [
      {
        id: "phage_identity",
        kind: "identify",
        prompt: "باکتریوفاژها کدام نوع عامل زیستی هستند؟",
        options: [
          { id: "a", label: "ویروس‌هایی که باکتری‌ها را آلوده می‌کنند.", art: "bacteriophage" },
          { id: "b", label: "باکتری‌های گرم‌مثبت میله‌ای.", art: "b_subtilis" },
          { id: "c", label: "قارچ‌های تک‌سلولی.", art: "s_cerevisiae" },
          { id: "d", label: "انگل‌های تک‌سلولی.", art: "e_coli" },
        ],
        correct: "a",
        explanation: "باکتریوفاژها ویروس‌هایی هستند که فقط سلول‌های باکتری را آلوده می‌کنند و برای تکثیر به میزبان باکتری نیاز دارند.",
      },
      {
        id: "lytic_cycle",
        kind: "sequence",
        prompt: "مراحل چرخهٔ لیتیک باکتریوفاژ را به ترتیب درست مرتب کن.",
        options: [
          { id: "v1", label: "ساخت قطعات ویروس و تکثیر مادهٔ ژنتیکی" },
          { id: "v2", label: "اتصال فاژ به سطح باکتری" },
          { id: "v3", label: "لیز سلول میزبان و آزادشدن فاژهای جدید" },
          { id: "v4", label: "تزریق مادهٔ ژنتیکی به داخل باکتری" },
        ],
        correct: "v2,v4,v1,v3",
        explanation: "فاژ ابتدا به گیرنده‌های سطح باکتری می‌چسبد، مادهٔ ژنتیکی را تزریق می‌کند، با امکانات میزبان قطعات جدید را می‌سازد و در پایان سلول را می‌شکند.",
      },
      {
        id: "lysogenic",
        kind: "mcq",
        prompt: "در چرخهٔ لیزوژنیک، ژنوم باکتریوفاژ چه اتفاقی می‌افتد؟",
        options: [
          { id: "a", label: "در ژنوم باکتری ادغام می‌شود و می‌تواند همراه آن تکثیر شود." },
          { id: "b", label: "فوراً سلول باکتری را از بین می‌برد." },
          { id: "c", label: "از باکتری خارج می‌شود و توسط آنزیم‌ها تجزیه می‌گردد." },
          { id: "d", label: "به یک باکتری جدید تبدیل می‌شود." },
        ],
        correct: "a",
        explanation: "در چرخهٔ لیزوژنیک، ژنوم فاژ (پروفاژ) در کروموزوم باکتری ادغام می‌شود و هنگام تقسیم باکتری همراه آن به سلول‌های دختر منتقل می‌شود.",
      },
    ],
  },
  {
    id: "sci_neuro",
    title: "سلول‌های عصبی",
    description: "ساختار نورون، غلاف میلین و آغاز پتانسیل عمل را یاد بگیر.",
    category: "مأموریت علمی",
    difficulty: "پیشرفته",
    period: "once",
    minLevel: 8,
    requiresQuest: "sci_microscopy",
    skills: ["cell", "biochem"],
    xp: 220,
    coins: 75,
    rewardItem: "cell_culture_hood",
    rewardSpecimens: ["neuron"],
    estimatedMinutes: 10,
    steps: [
      {
        id: "neuron_identify",
        kind: "identify",
        prompt: "کدام سلول برای انتقال سریع پیام‌های الکتریکی در دستگاه عصبی تخصص یافته است؟",
        options: [
          { id: "a", label: "نورون", art: "neuron" },
          { id: "b", label: "گلبول قرمز", art: "animal_cell" },
          { id: "c", label: "سلول ماهیچهٔ صاف", art: "cell_muscle" },
          { id: "d", label: "فیبروبلاست", art: "cell_fibroblast" },
        ],
        correct: "a",
        explanation: "نورون سلول تحریک‌پذیر دستگاه عصبی است که پیام‌ها را به‌صورت پتانسیل الکتریکی دریافت، پردازش و منتقل می‌کند.",
      },
      {
        id: "myelin",
        kind: "mcq",
        prompt: "غلاف میلین در نورون‌های دستگاه عصبی محیطی توسط کدام سلول ساخته می‌شود؟",
        options: [
          { id: "a", label: "سلول شوان" },
          { id: "b", label: "آستروسیت" },
          { id: "c", label: "میکروگلیا" },
          { id: "d", label: "سلول اپندیم" },
        ],
        correct: "a",
        explanation: "در دستگاه عصبی محیطی، سلول‌های شوان با پیچیدن دور آکسون غلاف میلین می‌سازند. در دستگاه عصبی مرکزی این کار را الیگودندروسیت‌ها انجام می‌دهند.",
      },
      {
        id: "action_potential",
        kind: "mcq",
        prompt: "کدام گزینه دربارهٔ شروع پتانسیل عمل در نورون درست است؟",
        options: [
          { id: "a", label: "با باز شدن کانال‌های سدیمی و ورود یون‌های Na⁺ به داخل سلول آغاز می‌شود." },
          { id: "b", label: "با خروج یون‌های Na⁺ از سلول آغاز می‌شود." },
          { id: "c", label: "فقط زمانی رخ می‌دهد که غشای نورون به پتانسیل استراحت برسد." },
          { id: "d", label: "با ورود یون‌های کلر به داخل سلول شروع می‌شود." },
        ],
        correct: "a",
        explanation: "در آغاز پتانسیل عمل، کانال‌های سدیمی حساس به ولتاژ باز می‌شوند، Na⁺ وارد سلول می‌شود و داخل سلول نسبت به بیرون مثبت‌تر می‌شود (دپلاریزاسیون).",
      },
    ],
  },
];

// ── Quick Shift (شیفت سریع) — timed rapid-fire mini game ────────────────
// Answers stay on the server; `publicQuickQuestion` strips them before the
// question reaches the browser.
export type LabQuickQuestionDef = {
  id: string;
  skill: string;
  difficulty: "مقدماتی" | "متوسط" | "پیشرفته";
  prompt: string;
  options: LabQuestOption[];
  correct: string;
  explanation: string;
};

export const LAB_SHIFT = {
  questionCount: 6,
  secondsPerQuestion: 12,
  dailyLimit: 3,
  xpPerCorrect: 6,
  coinsPerCorrect: 2,
  comboBonusXp: 3,
  allCorrectBonusXp: 10,
  allCorrectBonusCoins: 6,
  skillXpPerCorrect: 8,
  ttlMs: 20 * 60 * 1000,
};

export const LAB_QUICK_QUESTIONS: LabQuickQuestionDef[] = [
  {
    id: "shift_gp_stain", skill: "microbiology", difficulty: "مقدماتی",
    prompt: "باکتری گرم مثبت در رنگ‌آمیزی گرم با چه رنگی دیده می‌شود؟",
    options: [
      { id: "a", label: "صورتی تا قرمز" },
      { id: "b", label: "بنفش تیره" },
      { id: "c", label: "سبز روشن" },
      { id: "d", label: "بی‌رنگ" },
    ],
    correct: "b",
    explanation: "گرم مثبت‌ها رنگ کریستال ویوله را نگه می‌دارند و بنفش دیده می‌شوند؛ گرم منفی‌ها با سافرانین صورتی تا قرمز می‌شوند.",
  },
  {
    id: "shift_agar", skill: "microbiology", difficulty: "مقدماتی",
    prompt: "برای ساخت محیط کشت جامد در پلیت پتری از کدام ماده استفاده می‌شود؟",
    options: [
      { id: "a", label: "آگار" },
      { id: "b", label: "گلوکز" },
      { id: "c", label: "سدیم کلرید" },
      { id: "d", label: "اتانول" },
    ],
    correct: "a",
    explanation: "آگار یک پلی‌ساکارید است که در آب حل و ژل می‌شود و محیط جامد مناسب کشت می‌سازد؛ بیشتر باکتری‌ها آن را تجزیه نمی‌کنند.",
  },
  {
    id: "shift_autoclave", skill: "techniques", difficulty: "مقدماتی",
    prompt: "روش معمول استریل‌سازی محیط کشت و ظروف شیشه‌ای کدام است؟",
    options: [
      { id: "a", label: "اتوکلاو با بخار ۱۲۱ درجهٔ سانتی‌گراد" },
      { id: "b", label: "نگهداری در فریزر ۲۰- درجه" },
      { id: "c", label: "تابش UV به مدت ۱۰ ثانیه" },
      { id: "d", label: "شست‌وشو با آب سرد" },
    ],
    correct: "a",
    explanation: "اتوکلاو با بخار تحت فشار در ۱۲۱ درجه به مدت ۱۵ تا ۲۰ دقیقه اسپور باکتری‌ها را هم از بین می‌برد.",
  },
  {
    id: "shift_pipette", skill: "techniques", difficulty: "مقدماتی",
    prompt: "برای برداشتن دقیق ۲۵۰ میکرولیتر محلول کدام ابزار مناسب‌تر است؟",
    options: [
      { id: "a", label: "پیپت پاستور" },
      { id: "b", label: "میکروپیپت با محدودهٔ ۱۰۰ تا ۱۰۰۰ میکرولیتر" },
      { id: "c", label: "بشر ۲۵۰ میلی‌لیتری" },
      { id: "d", label: "لولهٔ آزمایش بدون درجه" },
    ],
    correct: "b",
    explanation: "میکروپیپت ۱۰۰ تا ۱۰۰۰ میکرولیتر برای حجم ۲۵۰ میکرولیتر دقیق است؛ همیشه محدودهٔ مناسب را انتخاب کن.",
  },
  {
    id: "shift_pcr_anneal", skill: "molecular", difficulty: "متوسط",
    prompt: "مرحلهٔ اتصال (Annealing) در PCR معمولاً در چه محدودهٔ دمایی انجام می‌شود؟",
    options: [
      { id: "a", label: "۹۴ تا ۹۸ درجه" },
      { id: "b", label: "۵۰ تا ۶۵ درجه" },
      { id: "c", label: "۷۲ درجه" },
      { id: "d", label: "۴ درجه" },
    ],
    correct: "b",
    explanation: "در مرحلهٔ اتصال، دما به حدود ۵۰ تا ۶۵ درجه می‌رسد تا پرایمرها به توالی مکمل خود بچسبند.",
  },
  {
    id: "shift_pcr_denature", skill: "molecular", difficulty: "مقدماتی",
    prompt: "گرم‌کردن DNA تا ۹۴ درجه در PCR چه نتیجه‌ای دارد؟",
    options: [
      { id: "a", label: "دو رشتهٔ DNA از هم جدا می‌شوند" },
      { id: "b", label: "پرایمرها به هم متصل می‌شوند" },
      { id: "c", label: "رشتهٔ جدید DNA ساخته می‌شود" },
      { id: "d", label: "آنزیم DNA پلیمراز فعال‌تر می‌شود" },
    ],
    correct: "a",
    explanation: "مرحلهٔ دناتوراسیون با شکستن پیوندهای هیدروژنی، دو رشتهٔ DNA را برای اتصال پرایمرها از هم جدا می‌کند.",
  },
  {
    id: "shift_dna_pair", skill: "genetics", difficulty: "مقدماتی",
    prompt: "در مولکول DNA، آدنین با کدام باز جفت می‌شود؟",
    options: [
      { id: "a", label: "تیمین" },
      { id: "b", label: "گوانین" },
      { id: "c", label: "سیتوزین" },
      { id: "d", label: "یوراسیل" },
    ],
    correct: "a",
    explanation: "در DNA آدنین با تیمین (دو پیوند هیدروژنی) و گوانین با سیتوزین (سه پیوند) جفت می‌شود.",
  },
  {
    id: "shift_rna_base", skill: "genetics", difficulty: "مقدماتی",
    prompt: "در RNA به جای تیمین کدام باز وجود دارد؟",
    options: [
      { id: "a", label: "آدنین" },
      { id: "b", label: "یوراسیل" },
      { id: "c", label: "گوانین" },
      { id: "d", label: "سیتوزین" },
    ],
    correct: "b",
    explanation: "در RNA بازهای آدنین، گوانین، سیتوزین و یوراسیل وجود دارند؛ یوراسیل جای تیمین را می‌گیرد.",
  },
  {
    id: "shift_mrna", skill: "molecular", difficulty: "مقدماتی",
    prompt: "کدام مولکول پیام ژنتیکی را از هسته به ریبوزوم می‌برد؟",
    options: [
      { id: "a", label: "tRNA" },
      { id: "b", label: "mRNA" },
      { id: "c", label: "rRNA" },
      { id: "d", label: "DNA" },
    ],
    correct: "b",
    explanation: "mRNA نسخهٔ ژن را از هسته به سیتوپلاسم می‌آورد و ریبوزوم بر اساس آن پروتئین می‌سازد.",
  },
  {
    id: "shift_mito", skill: "cell", difficulty: "مقدماتی",
    prompt: "بخش اصلی ATP سلول در کدام اندامک ساخته می‌شود؟",
    options: [
      { id: "a", label: "میتوکندری" },
      { id: "b", label: "لیزوزوم" },
      { id: "c", label: "دستگاه گلژی" },
      { id: "d", label: "هسته" },
    ],
    correct: "a",
    explanation: "میتوکندری با زنجیرهٔ انتقال الکترون و فسفریلاسیون اکسایشی بیشتر ATP سلول را تولید می‌کند.",
  },
  {
    id: "shift_ribosome", skill: "cell", difficulty: "مقدماتی",
    prompt: "وظیفهٔ اصلی ریبوزوم چیست؟",
    options: [
      { id: "a", label: "تولید انرژی" },
      { id: "b", label: "ساخت پروتئین" },
      { id: "c", label: "تجزیهٔ چربی‌ها" },
      { id: "d", label: "ذخیرهٔ DNA" },
    ],
    correct: "b",
    explanation: "ریبوزوم با خواندن mRNA و اتصال اسیدهای آمینه، زنجیرهٔ پروتئینی را می‌سازد.",
  },
  {
    id: "shift_bact_wall", skill: "microbiology", difficulty: "مقدماتی",
    prompt: "کدام ساختار در باکتری وجود دارد اما در سلول جانوری نیست؟",
    options: [
      { id: "a", label: "دیوارهٔ سلولی پپتیدوگلیکانی" },
      { id: "b", label: "غشای پلاسمایی" },
      { id: "c", label: "ریبوزوم" },
      { id: "d", label: "DNA" },
    ],
    correct: "a",
    explanation: "باکتری‌ها دیوارهٔ پپتیدوگلیکانی دارند که شکل سلول را حفظ می‌کند؛ سلول جانوری دیوارهٔ سلولی ندارد.",
  },
  {
    id: "shift_ph", skill: "biochem", difficulty: "متوسط",
    prompt: "اگر غلظت یون هیدروژن محلولی ۱۰⁻³ مولار باشد، pH آن چند است؟",
    options: [
      { id: "a", label: "۳" },
      { id: "b", label: "۷" },
      { id: "c", label: "۱۱" },
      { id: "d", label: "۲" },
    ],
    correct: "a",
    explanation: "pH برابر منفی لگاریتم غلظت H⁺ است: ‎-log(10⁻³) = ۳؛ پس محلول اسیدی است.",
  },
  {
    id: "shift_enzyme", skill: "biochem", difficulty: "متوسط",
    prompt: "آنزیم‌ها سرعت واکنش را چگونه افزایش می‌دهند؟",
    options: [
      { id: "a", label: "با افزایش انرژی فعال‌سازی" },
      { id: "b", label: "با کاهش انرژی فعال‌سازی" },
      { id: "c", label: "با مصرف شدن در واکنش" },
      { id: "d", label: "با تغییر محصول نهایی" },
    ],
    correct: "b",
    explanation: "آنزیم‌ها با تثبیت حالت گذار، انرژی فعال‌سازی را کم می‌کنند و واکنش سریع‌تر پیش می‌رود؛ خودشان مصرف نمی‌شوند.",
  },
  {
    id: "shift_centrifuge", skill: "techniques", difficulty: "مقدماتی",
    prompt: "کاربرد اصلی سانتریفیوژ در آزمایشگاه چیست؟",
    options: [
      { id: "a", label: "جداسازی اجزا بر اساس چگالی با نیروی گریز از مرکز" },
      { id: "b", label: "استریل‌کردن محیط کشت با بخار" },
      { id: "c", label: "اندازه‌گیری جذب نور محلول" },
      { id: "d", label: "تکثیر قطعهٔ DNA" },
    ],
    correct: "a",
    explanation: "سانتریفیوژ با چرخش سریع، ذرات سنگین‌تر مثل سلول‌ها را از مایع کم‌چگال‌تر جدا می‌کند.",
  },
  {
    id: "shift_microscope", skill: "techniques", difficulty: "مقدماتی",
    prompt: "برای مشاهدهٔ باکتری با میکروسکوپ نوری معمولاً کدام عدسی شیئی استفاده می‌شود؟",
    options: [
      { id: "a", label: "۴x" },
      { id: "b", label: "۱۰x" },
      { id: "c", label: "۱۰۰x (روغنی)" },
      { id: "d", label: "۱x" },
    ],
    correct: "c",
    explanation: "باکتری‌ها بسیار کوچک‌اند و برای دیدنشان معمولاً از عدسی ۱۰۰x همراه روغن غوطه‌وری استفاده می‌شود.",
  },
  {
    id: "shift_dilution", skill: "techniques", difficulty: "متوسط",
    prompt: "رقت ۱۰⁻² یعنی یک بخش نمونه با چند بخش رقیق‌کننده مخلوط شده است؟",
    options: [
      { id: "a", label: "۹ بخش" },
      { id: "b", label: "۹۹ بخش" },
      { id: "c", label: "۱۰ بخش" },
      { id: "d", label: "۱۰۰ بخش" },
    ],
    correct: "b",
    explanation: "رقت ۱۰⁻² یعنی نسبت ۱ به ۱۰۰؛ پس ۱ بخش نمونه با ۹۹ بخش رقیق‌کننده مخلوط می‌شود.",
  },
  {
    id: "shift_mutation", skill: "genetics", difficulty: "متوسط",
    prompt: "نقش جهش‌ها در جمعیت‌های زیستی چیست؟",
    options: [
      { id: "a", label: "ایجاد تنوع ژنتیکی به‌عنوان مادهٔ خام انتخاب طبیعی" },
      { id: "b", label: "حذف کامل همهٔ تنوع‌ها" },
      { id: "c", label: "تضمین بقای همهٔ افراد" },
      { id: "d", label: "جلوگیری از تکامل" },
    ],
    correct: "a",
    explanation: "جهش‌ها تغییرات تصادفی در DNA ایجاد می‌کنند؛ این تنوع به انتخاب طبیعی فرصت می‌دهد و موتور تکامل است.",
  },
  {
    id: "shift_peptide", skill: "biochem", difficulty: "مقدماتی",
    prompt: "پیوند میان اسیدهای آمینه در زنجیرهٔ پروتئینی چه نام دارد؟",
    options: [
      { id: "a", label: "پیوند هیدروژنی" },
      { id: "b", label: "پیوند پپتیدی" },
      { id: "c", label: "پیوند گلیکوزیدی" },
      { id: "d", label: "پیوند فسفودی‌استر" },
    ],
    correct: "b",
    explanation: "بین گروه کربوکسیل یک اسید آمینه و گروه آمین اسید آمینهٔ بعدی پیوند پپتیدی ساخته می‌شود.",
  },
  {
    id: "shift_electro", skill: "molecular", difficulty: "متوسط",
    prompt: "در الکتروفورز ژل آگارز، قطعات کوچک‌تر DNA چه حرکتی دارند؟",
    options: [
      { id: "a", label: "سریع‌تر حرکت می‌کنند و دورتر از چاهک می‌روند" },
      { id: "b", label: "آهسته‌تر حرکت می‌کنند و نزدیک چاهک می‌مانند" },
      { id: "c", label: "به سمت قطب منفی برمی‌گردند" },
      { id: "d", label: "در ژل حرکت نمی‌کنند" },
    ],
    correct: "a",
    explanation: "شبکهٔ ژل برای قطعات کوچک‌تر مانع کمتری است؛ آن‌ها سریع‌تر پیش می‌روند و باندشان پایین‌تر دیده می‌شود.",
  },
  {
    id: "shift_biosafety", skill: "techniques", difficulty: "مقدماتی",
    prompt: "کدام مورد بخش ضروری کار ایمن با نمونهٔ بیولوژیک است؟",
    options: [
      { id: "a", label: "خوردن و آشامیدن کنار میز کار" },
      { id: "b", label: "شست‌وشوی دست، تمیزکاری سطح و دفع ایمن زباله" },
      { id: "c", label: "گذاشتن سرپیپت روی میز" },
      { id: "d", label: "ریختن نمونه در سینک معمولی" },
    ],
    correct: "b",
    explanation: "ایمنی زیستی با شست‌وشوی دست، رعایت لباس و سطح مناسب و دفع درست زباله‌های زیستی حفظ می‌شود.",
  },
  {
    id: "shift_blast", skill: "bioinformatics", difficulty: "متوسط",
    prompt: "ابزار BLAST در بیوانفورماتیک برای چه کاری است؟",
    options: [
      { id: "a", label: "جست‌وجوی شباهت توالی‌ها در پایگاه داده" },
      { id: "b", label: "رسم ساختار سه‌بعدی پروتئین از صفر" },
      { id: "c", label: "شمارش دستی کلنی‌ها روی پلیت" },
      { id: "d", label: "ساخت پرایمر برای PCR" },
    ],
    correct: "a",
    explanation: "BLAST توالی پرس‌وجو را با توالی‌های پایگاه داده مقایسه می‌کند و مشابهت‌ها را با امتیاز و E-value نشان می‌دهد.",
  },
  {
    id: "shift_gel_percent", skill: "molecular", difficulty: "متوسط",
    prompt: "برای جداسازی قطعات ۵۰۰ تا ۳۰۰۰ جفت‌باز در الکتروفورز، کدام درصد ژل آگارز مناسب است؟",
    options: [
      { id: "a", label: "۰٫۲ درصد" },
      { id: "b", label: "۱ درصد" },
      { id: "c", label: "۳ درصد" },
      { id: "d", label: "۵ درصد" },
    ],
    correct: "b",
    explanation: "ژل ۱٪ آگارز برای قطعات ۵۰۰ تا ۳۰۰۰ جفت‌باز جداسازی خوبی می‌دهد؛ ژل غلیظ‌تر برای قطعات کوچک‌تر است.",
  },
  {
    id: "shift_gram_neg", skill: "microbiology", difficulty: "مقدماتی",
    prompt: "باکتری گرم منفی در رنگ‌آمیزی گرم چه رنگی دیده می‌شود؟",
    options: [
      { id: "a", label: "صورتی تا قرمز" },
      { id: "b", label: "بنفش تیره" },
      { id: "c", label: "سبز متالیک" },
      { id: "d", label: "سیاه" },
    ],
    correct: "a",
    explanation: "گرم منفی‌ها در مرحلهٔ رنگ‌زدایی کریستال ویوله را از دست می‌دهند و با سافرانین صورتی تا قرمز می‌شوند.",
  },
];

/** Current daily quest ids do not rotate; each daily quest resets each day. */
export const LAB_ACHIEVEMENTS = [
  { id: "first_steps", title: "اولین قدم علمی", description: "اولین مأموریت علمی را کامل کن.", icon: "sparkles" },
  { id: "level_5", title: "دستیار آزمایشگاه", description: "به سطح ۵ برس.", icon: "award" },
  { id: "level_10", title: "تکنسین آزمایشگاه", description: "به سطح ۱۰ برس.", icon: "microscope" },
  { id: "quests_5", title: "پژوهشگر کوشا", description: "۵ مأموریت را کامل کن.", icon: "clipboard" },
  { id: "specimens_5", title: "کلکسیونر نمونه‌ها", description: "۵ نمونه را کشف کن.", icon: "dna" },
  { id: "lab_level_3", title: "توسعه‌دهندهٔ آزمایشگاه", description: "آزمایشگاه را به سطح ۳ برسان.", icon: "flask" },
  { id: "lab_level_6", title: " معمار آزمایشگاه", description: "آزمایشگاه را به سطح ۶ برسان.", icon: "building" },
  { id: "all_daily", title: "روز پرکار", description: "هر سه مأموریت روزانه را در یک روز کامل کن.", icon: "sun" },
];

export function xpForLevel(level: number, cfg: LabProgression) {
  return cfg.xpBase + cfg.xpStep * Math.max(0, level - 1);
}

export function skillLevelFor(xp: number, cfg: LabProgression) {
  return Math.floor(Math.max(0, xp) / cfg.skillXpPerLevel) + 1;
}

export function levelTitle(level: number) {
  if (level <= 5) return { fa: "کارآموز", en: "Trainee" };
  if (level <= 10) return { fa: "دستیار آزمایشگاه", en: "Lab Assistant" };
  if (level <= 20) return { fa: "تکنسین", en: "Technician" };
  if (level <= 35) return { fa: "پژوهشگر", en: "Researcher" };
  if (level <= 50) return { fa: "متخصص", en: "Specialist" };
  if (level <= 75) return { fa: "دانشمند ارشد", en: "Senior Scientist" };
  return { fa: "پژوهشگر برجسته", en: "Principal Scientist" };
}

export function labSlotsFor(level: number) {
  return Math.min(18, 6 + Math.max(0, level - 1) * 2 + (level >= 5 ? 2 : 0));
}

export function labUpgradeCost(level: number) {
  // level -> level+1
  return 180 + Math.max(0, level - 1) * 140;
}

export function labLevelTitle(level: number) {
  if (level <= 1) return "آزمایشگاه پایه";
  if (level <= 2) return "آزمایشگاه مجهز";
  if (level <= 4) return "آزمایشگاه پیشرفته";
  if (level <= 5) return "آزمایشگاه تخصصی";
  return "آزمایشگاه جامع";
}

export function roomUnlocked(roomId: string, labLevel: number) {
  const room = LAB_ROOMS.find((r) => r.id === roomId);
  return !!room && labLevel >= room.unlockLabLevel;
}

/** Tehran-local day and ISO week keys (server authoritative). */
export function periodKeys(now = Date.now()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(now));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const y = get("year");
  const m = get("month");
  const d = get("day");
  const dayKey = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  // ISO week from the Tehran calendar date (treated as UTC midnight to avoid TZ drift).
  const date = new Date(Date.UTC(y, m - 1, d));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  const weekKey = `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
  return { dayKey, weekKey };
}

export function questPeriodKey(period: LabQuestPeriod, keys: { dayKey: string; weekKey: string }) {
  if (period === "daily") return keys.dayKey;
  if (period === "weekly") return keys.weekKey;
  return "once";
}

export function publicQuest(quest: LabQuestDef) {
  return {
    id: quest.id,
    title: quest.title,
    description: quest.description,
    category: quest.category,
    difficulty: quest.difficulty,
    period: quest.period,
    minLevel: quest.minLevel,
    requiresQuest: quest.requiresQuest ?? null,
    skills: quest.skills,
    xp: quest.xp,
    coins: quest.coins,
    rewardItem: quest.rewardItem ?? null,
    rewardSpecimens: quest.rewardSpecimens ?? [],
    estimatedMinutes: quest.estimatedMinutes,
    steps: quest.steps.map((s) => ({
      id: s.id,
      kind: s.kind,
      prompt: s.prompt,
      context: s.context ?? null,
      visual: s.visual ?? null,
      options: s.options.map((o) => ({ id: o.id, label: o.label, art: o.art ?? null })),
    })),
    stepCount: quest.steps.length,
  };
}

export function publicItem(item: LabItemDef) {
  return { ...item };
}

export function findQuest(id: string) {
  return LAB_QUESTS.find((q) => q.id === id);
}

export function findItem(id: string) {
  return LAB_ITEMS.find((i) => i.id === id);
}

export function findSpecimen(id: string) {
  return LAB_SPECIMENS.find((s) => s.id === id);
}

export function findQuickQuestion(id: string) {
  return LAB_QUICK_QUESTIONS.find((q) => q.id === id);
}

export function publicQuickQuestion(question: LabQuickQuestionDef) {
  const skill = LAB_SKILLS.find((s) => s.id === question.skill);
  return {
    id: question.id,
    skill: question.skill,
    skillName: skill?.name ?? question.skill,
    difficulty: question.difficulty,
    prompt: question.prompt,
    options: question.options.map((o) => ({ id: o.id, label: o.label })),
  };
}
