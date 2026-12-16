/**
 * ژن‌آموز (Genotab) — content model
 * ─────────────────────────────────────────────────────────────────────────────
 * The curriculum is versioned code owned by the server, exactly like the
 * Virtual Lab catalog: stable string ids, typed data, no hidden answers in the
 * client. Student progress lives in the `genotab*` tables.
 *
 * Scientific policy for this content:
 *   • Every claim follows an open textbook or a peer-review-level reference
 *     listed in `CELL_BIOLOGY_REFERENCES` (OpenStax Biology 2e, Alberts
 *     Molecular Biology of the Cell, NCBI Bookshelf, Nikon MicroscopyU).
 *   • Explanations are written originally in Persian (no copied textbook text).
 *   • Diagrams are original vector drawings (`diagram` keys) — no unlicensed
 *     third-party images.
 *   • Visuals never replace a real laboratory procedure; simulations are
 *     labelled as simulations.
 */

export type Level = "beginner" | "intermediate" | "advanced";

export type DiagramKey =
  | "life-levels"
  | "cell-overview"
  | "prokaryote-eukaryote"
  | "plant-animal"
  | "microscope"
  | "membrane"
  | "membrane-proteins"
  | "transport"
  | "active-transport"
  | "vesicular"
  | "nucleus"
  | "er-ribosome"
  | "golgi"
  | "mitochondrion"
  | "chloroplast"
  | "cytoskeleton"
  | "cell-cycle"
  | "mitosis"
  | "meiosis"
  | "apoptosis";

export interface TermPair {
  fa: string;
  en: string;
}

export interface LessonCard {
  id: string;
  title: string;
  body: string;
  terms?: TermPair[];
  diagram?: DiagramKey;
  /** What the learner should look at in the diagram / image. */
  caption?: string;
  /** Short laboratory or real-world connection. */
  lab?: string;
}

export type ExerciseKind = "single" | "multi" | "truefalse" | "fill" | "order" | "match";

interface ExerciseBase {
  id: string;
  kind: ExerciseKind;
  prompt: string;
  /** Why the correct answer is correct (shown only after answering). */
  explain: string;
}

export interface SingleExercise extends ExerciseBase {
  kind: "single";
  options: string[];
  answer: number;
}

export interface MultiExercise extends ExerciseBase {
  kind: "multi";
  options: string[];
  answers: number[];
}

export interface TrueFalseExercise extends ExerciseBase {
  kind: "truefalse";
  answer: boolean;
}

export interface FillExercise extends ExerciseBase {
  kind: "fill";
  /** Accepted answers (compared case/space-insensitively). */
  accept: string[];
}

export interface OrderExercise extends ExerciseBase {
  kind: "order";
  /** Items in the CORRECT order; the client shuffles them for display. */
  items: string[];
}

export interface MatchExercise extends ExerciseBase {
  kind: "match";
  /** Left → right pairs; the client shuffles the right column. */
  pairs: { left: string; right: string }[];
}

export type Exercise =
  | SingleExercise
  | MultiExercise
  | TrueFalseExercise
  | FillExercise
  | OrderExercise
  | MatchExercise;

export interface PracticalSection {
  title: string;
  /** `concept` = explanation only, `simulation` = virtual, `protocol` = real lab. */
  mode: "concept" | "simulation" | "protocol";
  body: string;
  items?: string[];
  safety?: string;
}

export interface Lesson {
  id: string;
  courseSlug: string;
  chapterId: string;
  order: number;
  slug: string;
  titleFa: string;
  titleEn: string;
  level: Level;
  minutes: number;
  intro: string;
  why: string;
  objectives: string[];
  cards: LessonCard[];
  practical?: PracticalSection;
  /** Ungraded practice, shown after the cards. At least three per lesson. */
  practice: Exercise[];
  /** Question bank (≥10). Assessments draw randomised subsets from it. */
  bank: Exercise[];
  summary: {
    takeaways: string[];
    terms: TermPair[];
    review: string[];
  };
  /** Reference keys from CELL_BIOLOGY_REFERENCES. */
  refs: string[];
}

export interface Chapter {
  id: string;
  courseSlug: string;
  order: number;
  titleFa: string;
  titleEn: string;
  description: string;
  lessonIds: string[];
}

export interface Course {
  slug: string;
  subjectId: string;
  titleFa: string;
  titleEn: string;
  description: string;
  level: Level | "mixed";
  hours: number;
  prerequisites: string;
  status: "published" | "in_production";
  chapterIds: string[];
}

export interface Subject {
  id: string;
  order: number;
  titleFa: string;
  titleEn: string;
  phase: 1 | 2;
  blurb: string;
  icon: string;
  status: "published" | "in_production";
  courseSlugs: string[];
}

export interface Reference {
  key: string;
  label: string;
  url: string;
  note?: string;
}

/** Citation registry — the only URLs the lessons may point to. */
export const CELL_BIOLOGY_REFERENCES: Record<string, Reference> = {
  "openstax-studying-cells": {
    key: "openstax-studying-cells",
    label: "OpenStax Biology 2e — Studying Cells (4.1)",
    url: "https://openstax.org/books/biology-2e/pages/4-1-studying-cells",
  },
  "openstax-prokaryotic": {
    key: "openstax-prokaryotic",
    label: "OpenStax Biology 2e — Prokaryotic Cells (4.2)",
    url: "https://openstax.org/books/biology-2e/pages/4-2-prokaryotic-cells",
  },
  "openstax-eukaryotic": {
    key: "openstax-eukaryotic",
    label: "OpenStax Biology 2e — Eukaryotic Cells (4.3)",
    url: "https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells",
  },
  "openstax-endomembrane": {
    key: "openstax-endomembrane",
    label: "OpenStax Biology 2e — Endomembrane System (4.4)",
    url: "https://openstax.org/books/biology-2e/pages/4-4-the-endomembrane-system-and-proteins",
  },
  "openstax-membrane": {
    key: "openstax-membrane",
    label: "OpenStax Biology 2e — Components and Structure of Membranes (5.1)",
    url: "https://openstax.org/books/biology-2e/pages/5-1-components-and-structure",
  },
  "openstax-passive": {
    key: "openstax-passive",
    label: "OpenStax Biology 2e — Passive Transport (5.2)",
    url: "https://openstax.org/books/biology-2e/pages/5-2-passive-transport",
  },
  "openstax-active": {
    key: "openstax-active",
    label: "OpenStax Biology 2e — Active Transport (5.3)",
    url: "https://openstax.org/books/biology-2e/pages/5-3-active-transport",
  },
  "openstax-cell-cycle": {
    key: "openstax-cell-cycle",
    label: "OpenStax Biology 2e — The Cell Cycle (10.2)",
    url: "https://openstax.org/books/biology-2e/pages/10-2-the-cell-cycle",
  },
  "openstax-cycle-control": {
    key: "openstax-cycle-control",
    label: "OpenStax Biology 2e — Control of the Cell Cycle (10.3)",
    url: "https://openstax.org/books/biology-2e/pages/10-3-control-of-the-cell-cycle",
  },
  "openstax-cancer": {
    key: "openstax-cancer",
    label: "OpenStax Biology 2e — Cancer and the Cell Cycle (10.4)",
    url: "https://openstax.org/books/biology-2e/pages/10-4-cancer-and-the-cell-cycle",
  },
  "alberts-visualizing": {
    key: "alberts-visualizing",
    label: "Alberts et al., Molecular Biology of the Cell — Visualizing Cells",
    url: "https://www.ncbi.nlm.nih.gov/books/NBK21048/",
    note: "NCBI Bookshelf, 4th edition",
  },
  "alberts-mboc": {
    key: "alberts-mboc",
    label: "Alberts et al., Molecular Biology of the Cell (NCBI Bookshelf)",
    url: "https://www.ncbi.nlm.nih.gov/books/NBK21054/",
  },
  "ncbi-bookshelf": {
    key: "ncbi-bookshelf",
    label: "NCBI Bookshelf",
    url: "https://www.ncbi.nlm.nih.gov/books/",
  },
  "nikon-micrscopyu": {
    key: "nikon-micrscopyu",
    label: "Nikon MicroscopyU — Microscopy concepts and optics",
    url: "https://www.microscopyu.com/",
  },
  "hhmi-biointeractive": {
    key: "hhmi-biointeractive",
    label: "HHMI BioInteractive — animations and classroom activities",
    url: "https://www.biointeractive.org/",
  },

  "openstax-dna": {
    key: "openstax-dna",
    label: "OpenStax Biology 2e — DNA Structure and Function (14.1)",
    url: "https://openstax.org/books/biology-2e/pages/14-1-dna-structure-and-function",
  },
  "openstax-genetics": {
    key: "openstax-genetics",
    label: "OpenStax Biology 2e — Mendel's Experiments and Heredity (12.1)",
    url: "https://openstax.org/books/biology-2e/pages/12-1-mendels-experiments-and-heredity",
  },
  "openstax-biochem": {
    key: "openstax-biochem",
    label: "OpenStax Biology 2e — Metabolism (6.1–6.5)",
    url: "https://openstax.org/books/biology-2e/pages/6-1-energy-and-metabolism",
  },
  "openstax-microbiology": {
    key: "openstax-microbiology",
    label: "OpenStax Microbiology",
    url: "https://openstax.org/books/microbiology/pages/1-introduction",
  },
  "lehnninger-biochem": {
    key: "lehnninger-biochem",
    label: "Lehninger Principles of Biochemistry (NCBI Bookshelf)",
    url: "https://www.ncbi.nlm.nih.gov/books/NBK21581/",
  },
  "cdc-microbiology": {
    key: "cdc-microbiology",
    label: "CDC — Microbiology and infectious disease resources",
    url: "https://www.cdc.gov/",
  },
  "janeway-immunobiology": {
    key: "janeway-immunobiology",
    label: "Janeway's Immunobiology (NCBI Bookshelf)",
    url: "https://www.ncbi.nlm.nih.gov/books/NBK10757/",
  },
  "openstax-immunology": {
    key: "openstax-immunology",
    label: "OpenStax Biology 2e — The Immune System (42.1–42.3)",
    url: "https://openstax.org/books/biology-2e/pages/42-1-innate-immune-responses",
  },
  "fields-virology": {
    key: "fields-virology",
    label: "Fields Virology (NCBI Bookshelf)",
    url: "https://www.ncbi.nlm.nih.gov/books/NBK20829/",
  },
  "who-virology": {
    key: "who-virology",
    label: "World Health Organization — Viral disease fact sheets",
    url: "https://www.who.int/health-topics",
  },
  "glick-biotechnology": {
    key: "glick-biotechnology",
    label: "Glick & Patten, Molecular Biotechnology (NCBI Bookshelf)",
    url: "https://www.ncbi.nlm.nih.gov/books/NBK21616/",
  },
  "biotechnology-ethics": {
    key: "biotechnology-ethics",
    label: "WHO — Human genome editing: recommendations and governance",
    url: "https://www.who.int/publications/i/item/9789240036703",
  },
  "bioinformatics-algorithms": {
    key: "bioinformatics-algorithms",
    label: "NCBI — Bioinformatics & sequence analysis resources",
    url: "https://www.ncbi.nlm.nih.gov/guide/",
  },
  "ensembl": {
    key: "ensembl",
    label: "Ensembl Genome Browser",
    url: "https://www.ensembl.org/",
  },
};

// ── Curriculum: nine subjects (spec §3) ─────────────────────────────────────

export const SUBJECTS: Subject[] = [
  {
    id: "cell-biology",
    order: 1,
    titleFa: "زیست‌شناسی سلولی",
    titleEn: "Cell Biology",
    phase: 1,
    blurb: "ساختار و عملکرد سلول؛ از غشا و اندامک‌ها تا چرخه سلولی و مرگ برنامه‌ریزی‌شده.",
    icon: "cell",
    status: "published",
    courseSlugs: ["cell-biology-intro"],
  },
  {
    id: "molecular-biology",
    order: 2,
    titleFa: "زیست‌شناسی مولکولی",
    titleEn: "Molecular Biology",
    phase: 1,
    blurb: "DNA، رونویسی، ترجمه و تنظیم بیان ژن در سطح مولکولی.",
    icon: "dna",
    status: "published",
    courseSlugs: ["molecular-biology"],
  },
  {
    id: "genetics",
    order: 3,
    titleFa: "ژنتیک و ژنومیکس",
    titleEn: "Genetics & Genomics",
    phase: 1,
    blurb: "وراثت مندلی، ژنوم، جهش و ابزارهای ژنومیک.",
    icon: "chromosome",
    status: "published",
    courseSlugs: ["genetics-genomics"],
  },
  {
    id: "biochemistry",
    order: 4,
    titleFa: "بیوشیمی",
    titleEn: "Biochemistry",
    phase: 1,
    blurb: "ماکرومولکول‌ها، آنزیم‌ها و مسیرهای تولید انرژی.",
    icon: "molecule",
    status: "published",
    courseSlugs: ["biochemistry"],
  },
  {
    id: "microbiology",
    order: 5,
    titleFa: "میکروبیولوژی",
    titleEn: "Microbiology",
    phase: 1,
    blurb: "باکتری، قارچ و ویروس؛ کشت، رنگ‌آمیزی و کنترل رشد.",
    icon: "microbe",
    status: "published",
    courseSlugs: ["microbiology"],
  },
  {
    id: "immunology",
    order: 6,
    titleFa: "ایمونولوژی",
    titleEn: "Immunology",
    phase: 1,
    blurb: "ایمنی ذاتی و اکتسابی، آنتی‌بادی و پاسخ ایمنی.",
    icon: "shield",
    status: "published",
    courseSlugs: ["immunology"],
  },
  {
    id: "virology",
    order: 7,
    titleFa: "ویروس‌شناسی",
    titleEn: "Virology",
    phase: 2,
    blurb: "ساختار ویروس، چرخه تکثیر و ویروس‌های مهم انسانی.",
    icon: "virus",
    status: "published",
    courseSlugs: ["virology"],
  },
  {
    id: "biotechnology",
    order: 8,
    titleFa: "بیوتکنولوژی",
    titleEn: "Biotechnology",
    phase: 2,
    blurb: "DNA نوترکیب، PCR، بیان پروتئین و کاربردهای صنعتی.",
    icon: "flask",
    status: "published",
    courseSlugs: ["biotechnology"],
  },
  {
    id: "bioinformatics",
    order: 9,
    titleFa: "بیوانفورماتیک",
    titleEn: "Bioinformatics",
    phase: 2,
    blurb: "همترازی توالی، بانک‌های زیستی و تحلیل داده‌های زیستی.",
    icon: "laptop",
    status: "published",
    courseSlugs: ["bioinformatics"],
  },
];

export const CELL_BIOLOGY_COURSE: Course = {
  slug: "cell-biology-intro",
  subjectId: "cell-biology",
  titleFa: "زیست‌شناسی سلولی",
  titleEn: "Cell Biology",
  description:
    "مقدمه‌ای تعاملی بر ساختار، سازمان‌دهی و عملکرد سلول‌های زنده: نظریه سلولی، میکروسکوپ، غشا، انتقال مواد، اندامک‌ها، چرخه سلولی و مرگ برنامه‌ریزی‌شده — همراه با پیوند مفاهیم به کار آزمایشگاهی.",
  level: "mixed",
  hours: 8,
  prerequisites: "بدون پیش‌نیاز",
  status: "published",
  chapterIds: ["cb-ch1", "cb-ch2", "cb-ch3", "cb-ch4"],
};

export const CELL_BIOLOGY_CHAPTERS: Chapter[] = [
  {
    id: "cb-ch1",
    courseSlug: "cell-biology-intro",
    order: 1,
    titleFa: "مبانی زیست‌شناسی سلولی",
    titleEn: "Foundations of Cell Biology",
    description: "حیات چیست، سلول چگونه کشف شد و چگونه آن را می‌بینیم.",
    lessonIds: ["cb-1", "cb-2", "cb-3", "cb-4", "cb-5"],
  },
  {
    id: "cb-ch2",
    courseSlug: "cell-biology-intro",
    order: 2,
    titleFa: "غشای سلولی و انتقال مواد",
    titleEn: "Cell Membrane and Transport",
    description: "مرز سلول: ساختار غشا و راه‌هایی که مواد از آن عبور می‌کنند.",
    lessonIds: ["cb-6", "cb-7", "cb-8", "cb-9", "cb-10"],
  },
  {
    id: "cb-ch3",
    courseSlug: "cell-biology-intro",
    order: 3,
    titleFa: "اندامک‌ها و سازمان‌دهی سلولی",
    titleEn: "Cellular Organelles and Organization",
    description: "تقسیم کار درون سلول: هسته، ریبوزوم، ER، گلژی، میتوکندری و اسکلت سلولی.",
    lessonIds: ["cb-11", "cb-12", "cb-13", "cb-14", "cb-15"],
  },
  {
    id: "cb-ch4",
    courseSlug: "cell-biology-intro",
    order: 4,
    titleFa: "چرخه سلولی، تقسیم و مرگ سلولی",
    titleEn: "Cell Cycle, Division and Cell Death",
    description: "سلول چگونه تکثیر می‌شود، چگونه مهار می‌شود و چگونه می‌میرد.",
    lessonIds: ["cb-16", "cb-17", "cb-18", "cb-19", "cb-20"],
  },
];

const COURSE_META: { slug: string; subjectId: string; titleFa: string; titleEn: string; description: string; phaseNote: string }[] = [
  { slug: "molecular-biology", subjectId: "molecular-biology", titleFa: "زیست‌شناسی مولکولی", titleEn: "Molecular Biology", description: "DNA، همانندسازی، رونویسی، ترجمه و تنظیم بیان ژن — از ساختار ژنوم تا فناوری‌های مهندسی ژنتیک.", phaseNote: "بدون پیش‌نیاز" },
  { slug: "genetics-genomics", subjectId: "genetics", titleFa: "ژنتیک و ژنومیکس", titleEn: "Genetics & Genomics", description: "وراثت مندلی و غیرمندلی، کروموزوم‌ها، جهش و بیماری‌های ژنتیکی، و ژنومیکس در پزشکی شخصی.", phaseNote: "آشنایی با مفاهیم پایهٔ سلولی مفید است" },
  { slug: "biochemistry", subjectId: "biochemistry", titleFa: "بیوشیمی", titleEn: "Biochemistry", description: "اسیدهای آمینه و آنزیم‌ها، کربوهیدرات‌ها و لیپیدها، و مسیرهای تولید انرژی از گلیکولیز تا فسفریلاسیون اکسیداتیو.", phaseNote: "بدون پیش‌نیاز" },
  { slug: "microbiology", subjectId: "microbiology", titleFa: "میکروبیولوژی", titleEn: "Microbiology", description: "ساختار باکتری‌ها، قارچ‌ها و ویروس‌ها، رشد و کنترل میکروبی، بیماری‌های عفونی و ایمنی زیستی.", phaseNote: "بدون پیش‌نیاز" },
  { slug: "immunology", subjectId: "immunology", titleFa: "ایمونولوژی", titleEn: "Immunology", description: "ایمنی ذاتی و اکتسابی، لنفوسیت‌ها و آنتی‌بادی‌ها، نقص ایمنی، سرطان و واکسن‌ها.", phaseNote: "آشنایی با زیست‌شناسی سلولی مفید است" },
  { slug: "virology", subjectId: "virology", titleFa: "ویروس‌شناسی", titleEn: "Virology", description: "ساختار و طبقه‌بندی ویروس‌ها، چرخهٔ تکثیر، ویروس‌های مهم انسانی و راه‌های درمان و پیشگیری.", phaseNote: "آشنایی با زیست‌شناسی مولکولی مفید است" },
  { slug: "biotechnology", subjectId: "biotechnology", titleFa: "بیوتکنولوژی", titleEn: "Biotechnology", description: "ابزارهای DNA نوترکیب، PCR و کلونینگ، بیان پروتئین، بیوتکنولوژی صنعتی و اخلاق زیستی.", phaseNote: "آشنایی با زیست‌شناسی مولکولی مفید است" },
  { slug: "bioinformatics", subjectId: "bioinformatics", titleFa: "بیوانفورماتیک", titleEn: "Bioinformatics", description: "بانک‌های دادهٔ زیستی، BLAST و هم‌ترازی، مونتاژ ژنوم، ساختار پروتئین، فیلوژنتیک و یادگیری ماشین در زیست‌شناسی.", phaseNote: "آشنایی با زیست‌شناسی مولکولی و آمار مفید است" },
];

const CHAPTER_META: Record<string, [string, string, string][]> = {
  "molecular-biology": [
    ["مبانی DNA و همانندسازی", "DNA Basics and Replication", "ساختار DNA، ژنوم و مکانیسم‌های همانندسازی."],
    ["رونویسی و پردازش RNA", "Transcription and RNA Processing", "از رونویسی ژن تا پردازش و بلوغ RNA."],
    ["ترجمه و سرنوشت پروتئین", "Translation and Protein Fate", "کد ژنتیکی، ریبوزوم و تغییرات پروتئین."],
    ["تنظیم بیان ژن و فناوری‌ها", "Gene Regulation and Technologies", "کنترل بیان ژن و ابزارهای مولکولی."],
  ],
  "genetics-genomics": [
    ["وراثت مندلی و الگوهای وراثت", "Mendelian and Non-Mendelian Inheritance", "قوانین مندل، احتمالات و الگوهای پیچیدهٔ وراثت."],
    ["کروموزوم‌ها و سیتوژنتیک", "Chromosomes and Cytogenetics", "کروموزوم، نقشه‌های ژنتیکی و ناهنجاری‌های کروموزومی."],
    ["جهش، ترمیم و بیماری‌های ژنتیکی", "Mutation, Repair and Genetic Disease", "انواع جهش، مکانیسم‌های ترمیم و بیماری‌های تک‌ژنی."],
    ["ژنومیکس و پزشکی ژنتیک", "Genomics and Genomic Medicine", "توالی‌یابی نسل جدید، واریانت‌ها و پزشکی شخصی."],
  ],
  "biochemistry": [
    ["اسیدهای آمینه، پروتئین و آنزیم", "Amino Acids, Proteins and Enzymes", "ساختار پروتئین، آنزیم‌ها و سینتیک آنزیمی."],
    ["کربوهیدرات‌ها و لیپیدها", "Carbohydrates and Lipids", "ساختار و نقش قندها، چربی‌ها و غشا."],
    ["متابولیسم و تولید انرژی", "Metabolism and Energy Production", "گلیکولیز، چرخهٔ کربس و فسفریلاسیون اکسیداتیو."],
    ["مسیرهای ویژه و تنظیم متابولیسم", "Specialized Pathways and Regulation", "متابولیسم نیتروژن، فتوسنتز و پیام‌رسانی."],
  ],
  "microbiology": [
    ["ساختار و طبقه‌بندی میکروب‌ها", "Microbial Structure and Classification", "باکتری، قارچ و ویروس؛ ساختار و رده‌بندی."],
    ["رشد و کنترل میکروبی", "Microbial Growth and Control", "منحنی رشد، استریلیزاسیون و آنتی‌بیوتیک‌ها."],
    ["میکروب‌ها و بیماری", "Microbes and Disease", "بیماری‌زایی، عفونت‌های مهم و پاسخ میزبان."],
    ["میکروبیولوژی کاربردی و ایمنی زیستی", "Applied Microbiology and Biosafety", "میکروب‌های صنعتی، میکروبیوم و کار در آزمایشگاه."],
  ],
  "immunology": [
    ["مبانی ایمنی و ایمنی ذاتی", "Immunology Basics and Innate Immunity", "دفاع ذاتی، التهاب و سلول‌های ایمنی."],
    ["ایمنی اکتسابی و لنفوسیت‌ها", "Adaptive Immunity and Lymphocytes", "لنفوسیت B و T، MHC و انتخاب کلونال."],
    ["آنتی‌بادی‌ها و کاربردهای آن‌ها", "Antibodies and Their Applications", "ساختار آنتی‌بادی، پاسخ هومورال و کاربردهای آزمایشگاهی."],
    ["نقص ایمنی، سرطان و واکسن", "Immunodeficiency, Cancer and Vaccines", "بیماری‌های ایمنی، ایمونوتراپی و واکسن‌ها."],
  ],
  "virology": [
    ["ساختار و طبقه‌بندی ویروس‌ها", "Virus Structure and Classification", "ساختار، ژنوم و رده‌بندی ویروس‌ها."],
    ["چرخه‌های تکثیر ویروس", "Viral Replication Cycles", "ورود، رونویسی، تکثیر و خروج ویروس."],
    ["ویروس‌های مهم انسانی", "Important Human Viruses", "رتروویروس‌ها، ویروس‌های تنفسی، کبدی و خونریزی‌دهنده."],
    ["درمان، واکسن و همه‌گیری‌ها", "Treatment, Vaccines and Epidemics", "داروهای ضدویروسی، واکسن‌ها و پایش همه‌گیری."],
  ],
  "biotechnology": [
    ["ابزارهای DNA نوترکیب", "Recombinant DNA Tools", "آنزیم‌های برش، وکتورها و PCR."],
    ["کلونینگ و مهندسی ژنتیک", "Cloning and Genetic Engineering", "کلونینگ ژن، CRISPR و میزبان‌های بیانی."],
    ["بیوتکنولوژی صنعتی و دارویی", "Industrial and Pharmaceutical Biotechnology", "تولید پروتئین نوترکیب، آنتی‌بادی مونوکلونال و زیست‌سوخت."],
    ["کاربردهای پزشکی و اخلاق زیستی", "Medical Applications and Bioethics", "ژن‌درمانی، کشاورزی زیستی و اخلاق و ایمنی زیستی."],
  ],
  "bioinformatics": [
    ["مبانی و بانک‌های داده", "Foundations and Databases", "بیوانفورماتیک، بانک‌های داده، فرمت‌ها و BLAST."],
    ["الگوریتم‌ها و ژنوم", "Algorithms and Genomes", "هم‌ترازی، ماتریس‌ها، مونتاژ و شناسایی واریانت."],
    ["ساختار و تکامل", "Structure and Evolution", "ساختار پروتئین، هوش مصنوعی، فیلوژنتیک و MSA."],
    ["کاربردها و یادگیری ماشین", "Applications and Machine Learning", "بیان ژن، پروتئومیکس، پرایمر، یادگیری ماشین و پزشکی دقیق."],
  ],
};

function buildCourseAndChapters(): { courses: Course[]; chapters: Chapter[] } {
  const prefixes: Record<string, string> = {
    "molecular-biology": "mb",
    "genetics-genomics": "ge",
    "biochemistry": "bc",
    "microbiology": "mi",
    "immunology": "im",
    "virology": "vi",
    "biotechnology": "bt",
    "bioinformatics": "bf",
  };
  const courses: Course[] = [];
  const chapters: Chapter[] = [];
  for (const meta of COURSE_META) {
    const prefix = prefixes[meta.slug];
    const chapterIds = [1, 2, 3, 4].map((i) => `${prefix}-ch${i}`);
    courses.push({
      slug: meta.slug,
      subjectId: meta.subjectId,
      titleFa: meta.titleFa,
      titleEn: meta.titleEn,
      description: meta.description,
      level: "mixed",
      hours: 8,
      prerequisites: meta.phaseNote,
      status: "published",
      chapterIds,
    });
    CHAPTER_META[meta.slug].forEach(([titleFa, titleEn, description], index) => {
      chapters.push({
        id: `${prefix}-ch${index + 1}`,
        courseSlug: meta.slug,
        order: index + 1,
        titleFa,
        titleEn,
        description,
        lessonIds: [0, 1, 2, 3, 4].map((k) => `${prefix}-${index * 5 + k + 1}`),
      });
    });
  }
  return { courses, chapters };
}

const BUILT = buildCourseAndChapters();
export const ALL_COURSES: Course[] = [CELL_BIOLOGY_COURSE, ...BUILT.courses];
export const ALL_CHAPTERS: Chapter[] = [...CELL_BIOLOGY_CHAPTERS, ...BUILT.chapters];

/** Plan-level totals shown in the UI, derived from the curriculum below. */
export const CURRICULUM_TOTALS = {
  subjects: SUBJECTS.length,
  plannedCourses: SUBJECTS.length,
  lessonsPerCourse: 20,
  plannedLessons: SUBJECTS.length * 20,
};
