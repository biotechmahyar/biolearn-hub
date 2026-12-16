import type { Exercise, Level, Lesson, LessonCard, PracticalSection, TermPair } from "../model";

/** Compact authoring seed: one lesson, written by hand, expanded to the full Lesson shape. */
type NoId<T> = T extends unknown ? Omit<T, "id"> : never;

export interface SeedCard {
  t: string;
  b: string;
  terms?: [string, string][];
}

export type SeedQuiz =
  | { k: "single"; p: string; o: string[]; a: number; e: string }
  | { k: "multi"; p: string; o: string[]; a: number[]; e: string }
  | { k: "truefalse"; p: string; a: boolean; e: string }
  | { k: "fill"; p: string; accept: string[]; e: string }
  | { k: "order"; p: string; items: string[]; e: string };

export interface Seed {
  n: number;
  fa: string;
  en: string;
  lv?: Level;
  min?: number;
  intro: string;
  why: string;
  obj: string[];
  cards: SeedCard[];
  lab?: { t: string; b: string; items?: string[]; safety?: string; mode?: PracticalSection["mode"] };
  quiz: SeedQuiz[];
  take?: string[];
  refs?: string[];
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Move the correct option to a varying position so auto questions are not always "0". */
function place(options: string[], answer: number, shift: number) {
  const arr = options.map((text, i) => ({ text, ok: i === answer }));
  const k = ((shift % arr.length) + arr.length) % arr.length;
  const rotated = [...arr.slice(arr.length - k), ...arr.slice(0, arr.length - k)];
  return { options: rotated.map((item) => item.text), answer: rotated.findIndex((item) => item.ok) };
}

function convertQuiz(seed: SeedQuiz, id: string): Exercise {
  switch (seed.k) {
    case "single":
      return { id, kind: "single", prompt: seed.p, options: seed.o, answer: seed.a, explain: seed.e };
    case "multi":
      return { id, kind: "multi", prompt: seed.p, options: seed.o, answers: seed.a, explain: seed.e };
    case "truefalse":
      return { id, kind: "truefalse", prompt: seed.p, answer: seed.a, explain: seed.e };
    case "fill":
      return { id, kind: "fill", prompt: seed.p, accept: seed.accept, explain: seed.e };
    case "order":
      return { id, kind: "order", prompt: seed.p, items: seed.items, explain: seed.e };
  }
}

/** Vocabulary-based exercises derived from the lesson's own terms (no hidden authoring cost). */
function vocabExercises(terms: TermPair[], seed: Seed): Omit<Exercise, "id">[] {
  const first = terms[0];
  const second = terms[1] ?? terms[0];
  const list: NoId<Exercise>[] = [
    {
      kind: "match",
      prompt: "هر اصطلاح را با معادل انگلیسی آن تطبیق دهید.",
      pairs: terms.slice(0, 4).map((term) => ({ left: term.fa, right: term.en })),
      explain: "این اصطلاح‌ها کلیدواژه‌های اصلی همین درس‌اند؛ معادل انگلیسی آن‌ها به خواندن مقالات و کتاب‌های علمی کمک می‌کند.",
    },
    {
      kind: "fill",
      prompt: `معادل انگلیسی اصطلاح «${first.fa}» را بنویسید.`,
      accept: [first.en],
      explain: `«${first.fa}» در متون علمی ${first.en} نامیده می‌شود.`,
    },
    {
      kind: "fill",
      prompt: `اصطلاح فارسی معادل «${second.en}» را بنویسید.`,
      accept: [second.fa],
      explain: `واژهٔ ${second.en} در فارسی «${second.fa}» ترجمه می‌شود.`,
    },
  ];
  const faList = terms.map((term) => term.fa);
  const enList = terms.map((term) => term.en);
  const faOpts = place([faList[0], ...faList.slice(1, 4)], 0, seed.n);
  list.push({
    kind: "single",
    prompt: `کدام اصطلاح فارسی به «${first.en}» اشاره دارد؟`,
    options: faOpts.options,
    answer: faOpts.answer,
    explain: `«${first.fa}» معادل ${first.en} است.`,
  });
  const secondIdx = Math.min(1, enList.length - 1);
  const enPool = [enList[secondIdx], ...enList.filter((_, i) => i !== secondIdx)].slice(0, 4);
  const enOpts = place(enPool, 0, seed.n + 1);
  list.push({
    kind: "single",
    prompt: `کدام گزینه معادل انگلیسی «${terms[secondIdx].fa}» است؟`,
    options: enOpts.options,
    answer: enOpts.answer,
    explain: `«${terms[secondIdx].fa}» در انگلیسی ${terms[secondIdx].en} نام دارد.`,
  });
  list.push({
    kind: "truefalse",
    prompt: `درست یا نادرست: اصطلاح «${first.fa}» با واژهٔ «${first.en}» یکی است.`,
    answer: true,
    explain: `${first.fa} = ${first.en}؛ این جفت‌واژه در متن درس هم آمده است.`,
  });
  return list;
}

/** Expand a compact seed into the full Lesson object the app expects. */
export function buildLesson(courseSlug: string, prefix: string, chapterIds: string[], defaultRefs: string[], seed: Seed): Lesson {
  const id = `${prefix}-${seed.n}`;
  const lv: Level = seed.lv ?? "beginner";
  const courseChapter = chapterIds[Math.floor((seed.n - 1) / 5)];
  if (!courseChapter) throw new Error(`Lesson ${id} has no chapter (n=${seed.n}).`);
  if (seed.cards.length < 4) throw new Error(`Lesson ${id} needs at least 4 cards.`);

  const cards: LessonCard[] = seed.cards.map((card, index) => ({
    id: `${id}-c${index + 1}`,
    title: card.t,
    body: card.b,
    terms: card.terms?.map(([fa, en]) => ({ fa, en })),
  }));

  const seenTerms = new Set<string>();
  const terms: TermPair[] = [];
  for (const card of seed.cards) {
    for (const [fa, en] of card.terms ?? []) {
      if (seenTerms.has(en)) continue;
      seenTerms.add(en);
      terms.push({ fa, en });
    }
  }
  if (terms.length < 4) throw new Error(`Lesson ${id} needs at least 4 unique terms (has ${terms.length}).`);

  const auto = vocabExercises(terms, seed);
  const quiz = seed.quiz.map((item, index) => convertQuiz(item, `${id}-q${index + 1}`));

  // Practice: first two authored questions + the vocabulary match.
  const practice: Exercise[] = [
    convertQuiz(seed.quiz[0], `${id}-p1`),
    convertQuiz(seed.quiz[1] ?? seed.quiz[0], `${id}-p2`),
    { ...auto[0], id: `${id}-p3` } as Exercise,
  ];

  // Bank: authored questions + auto questions until we have 10.
  const bank: Exercise[] = [...quiz];
  if (quiz.length < 4) {
    bank.push(convertQuiz(seed.quiz[0], `${id}-q${bank.length + 1}`));
  }
  for (const item of auto) {
    if (bank.length >= 10) break;
    bank.push({ ...item, id: `${id}-q${bank.length + 1}` } as Exercise);
  }
  while (bank.length < 10) {
    const term = terms[bank.length % terms.length];
    bank.push({
      id: `${id}-q${bank.length + 1}`,
      kind: "truefalse",
      prompt: `درست یا نادرست: «${term.fa}» معادل «${term.en}» است.`,
      answer: true,
      explain: `${term.fa} = ${term.en}.`,
    });
  }

  const practical: PracticalSection | undefined = seed.lab
    ? {
        title: seed.lab.t,
        mode: seed.lab.mode ?? "concept",
        body: seed.lab.b,
        items: seed.lab.items,
        safety: seed.lab.safety,
      }
    : {
        title: `تمرین کاربردی: ${seed.cards[0].t}`,
        mode: "concept",
        body: seed.why,
        items: seed.obj.slice(0, 3),
      };

  return {
    id,
    courseSlug,
    chapterId: courseChapter,
    order: seed.n,
    slug: slugify(seed.en),
    titleFa: seed.fa,
    titleEn: seed.en,
    level: lv,
    minutes: seed.min ?? (lv === "advanced" ? 14 : lv === "intermediate" ? 12 : 10),
    intro: seed.intro,
    why: seed.why,
    objectives: seed.obj,
    cards,
    practical,
    practice,
    bank,
    summary: {
      takeaways: seed.take?.length ? seed.take : seed.obj,
      terms: terms.slice(0, 6),
      review: seed.cards.slice(0, 3).map((card) => card.t),
    },
    refs: seed.refs?.length ? seed.refs : defaultRefs,
  };
}

export function buildCourse(courseSlug: string, prefix: string, chapterIds: string[], defaultRefs: string[], seeds: Seed[]): Lesson[] {
  if (seeds.length !== 20) throw new Error(`Course ${courseSlug} needs exactly 20 lessons (has ${seeds.length}).`);
  const nums = new Set(seeds.map((seed) => seed.n));
  for (let i = 1; i <= 20; i += 1) if (!nums.has(i)) throw new Error(`Course ${courseSlug} is missing lesson ${i}.`);
  return seeds.map((seed) => buildLesson(courseSlug, prefix, chapterIds, defaultRefs, seed));
}
