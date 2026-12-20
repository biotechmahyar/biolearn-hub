import { describe, expect, test } from "bun:test";
import {
  LAB_ITEMS,
  LAB_PROGRESSION_DEFAULT,
  LAB_QUESTS,
  LAB_QUICK_QUESTIONS,
  LAB_ROOMS,
  LAB_SHIFT,
  LAB_SKILLS,
  LAB_SPECIMENS,
  labSlotsFor,
  labUpgradeCost,
  levelTitle,
  periodKeys,
  publicQuest,
  publicQuickQuestion,
  skillLevelFor,
  xpForLevel,
} from "../src/convex/genovaLabData";

describe("GENOVA LAB content integrity", () => {
  test("ids are unique across catalogues", () => {
    const itemIds = LAB_ITEMS.map((i) => i.id);
    const specimenIds = LAB_SPECIMENS.map((s) => s.id);
    const questIds = LAB_QUESTS.map((q) => q.id);
    expect(new Set(itemIds).size).toBe(itemIds.length);
    expect(new Set(specimenIds).size).toBe(specimenIds.length);
    expect(new Set(questIds).size).toBe(questIds.length);
  });

  test("every quest step has a valid answer and explanation", () => {
    const itemIds = new Set(LAB_ITEMS.map((i) => i.id));
    const specimenIds = new Set(LAB_SPECIMENS.map((s) => s.id));
    const skillIds = new Set(LAB_SKILLS.map((s) => s.id));
    const questIds = new Set(LAB_QUESTS.map((q) => q.id));

    for (const quest of LAB_QUESTS) {
      expect(quest.steps.length).toBeGreaterThanOrEqual(3);
      expect(quest.xp).toBeGreaterThan(0);
      expect(quest.coins).toBeGreaterThan(0);
      if (quest.rewardItem) expect(itemIds.has(quest.rewardItem)).toBe(true);
      for (const specimenId of quest.rewardSpecimens ?? []) expect(specimenIds.has(specimenId)).toBe(true);
      for (const skillId of quest.skills) expect(skillIds.has(skillId)).toBe(true);
      if (quest.requiresQuest) {
        expect(quest.requiresQuest).not.toBe(quest.id);
        expect(questIds.has(quest.requiresQuest)).toBe(true);
      }

      for (const step of quest.steps) {
        expect(step.prompt.length).toBeGreaterThan(10);
        expect(step.explanation.length).toBeGreaterThan(10);
        const optionIds = step.options.map((o) => o.id);
        expect(new Set(optionIds).size).toBe(optionIds.length);
        if (step.kind === "sequence") {
          const answerIds = step.correct.split(",");
          expect(answerIds.length).toBe(step.options.length);
          expect([...answerIds].sort()).toEqual([...optionIds].sort());
        } else {
          expect(optionIds).toContain(step.correct);
          expect(step.options.length).toBeGreaterThanOrEqual(3);
        }
        if (step.kind === "equipment") {
          for (const id of optionIds) expect(itemIds.has(id)).toBe(true);
        }
      }
    }
  });

  test("all specimens can be discovered through quests", () => {
    const rewardable = new Set(LAB_QUESTS.flatMap((q) => q.rewardSpecimens ?? []));
    for (const specimen of LAB_SPECIMENS) expect(rewardable.has(specimen.id)).toBe(true);
  });

  test("publicQuest hides answers and explanations", () => {
    for (const quest of LAB_QUESTS) {
      const json = JSON.stringify(publicQuest(quest));
      expect(json).not.toContain("\"correct\"");
      expect(json).not.toContain("\"explanation\"");
    }
  });

  test("rooms and lab levels are reachable", () => {
    for (const room of LAB_ROOMS) {
      expect(room.unlockLabLevel).toBeGreaterThanOrEqual(1);
      expect(room.unlockLabLevel).toBeLessThanOrEqual(10);
    }
    expect(labSlotsFor(1)).toBe(6);
    expect(labSlotsFor(2)).toBe(8);
    expect(labSlotsFor(6)).toBe(18);
    expect(labSlotsFor(10)).toBe(18);
    expect(labUpgradeCost(1)).toBe(180);
    expect(labUpgradeCost(2)).toBeGreaterThan(labUpgradeCost(1));
  });
});

describe("GENOVA LAB Quick Shift questions", () => {
  test("question pool is large enough and ids are unique", () => {
    const ids = LAB_QUICK_QUESTIONS.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(LAB_QUICK_QUESTIONS.length).toBeGreaterThanOrEqual(LAB_SHIFT.questionCount * 3);
    expect(LAB_SHIFT.questionCount).toBeGreaterThan(0);
  });

  test("each question has a valid answer, options and skill", () => {
    const skillIds = new Set(LAB_SKILLS.map((s) => s.id));
    for (const q of LAB_QUICK_QUESTIONS) {
      expect(skillIds.has(q.skill)).toBe(true);
      expect(q.options.length).toBe(4);
      const optionIds = q.options.map((o) => o.id);
      expect(new Set(optionIds).size).toBe(optionIds.length);
      expect(optionIds).toContain(q.correct);
      expect(q.explanation.length).toBeGreaterThan(15);
    }
  });

  test("publicQuickQuestion hides answers and explanations", () => {
    for (const q of LAB_QUICK_QUESTIONS) {
      const json = JSON.stringify(publicQuickQuestion(q));
      expect(json).not.toContain("\"correct\"");
      expect(json).not.toContain("\"explanation\"");
      expect(json).toContain("\"prompt\"");
    }
  });
});

describe("GENOVA LAB progression formulas", () => {
  const cfg = LAB_PROGRESSION_DEFAULT;

  test("XP needed per level follows base + step * (level - 1)", () => {
    expect(xpForLevel(1, cfg)).toBe(100);
    expect(xpForLevel(2, cfg)).toBe(150);
    expect(xpForLevel(5, cfg)).toBe(300);
    expect(xpForLevel(1, { ...cfg, xpBase: 120, xpStep: 30 })).toBe(120);
    expect(xpForLevel(4, { ...cfg, xpBase: 120, xpStep: 30 })).toBe(210);
  });

  test("level titles follow the design table", () => {
    expect(levelTitle(1).en).toBe("Trainee");
    expect(levelTitle(5).en).toBe("Trainee");
    expect(levelTitle(6).en).toBe("Lab Assistant");
    expect(levelTitle(10).en).toBe("Lab Assistant");
    expect(levelTitle(11).en).toBe("Technician");
    expect(levelTitle(21).en).toBe("Researcher");
    expect(levelTitle(36).en).toBe("Specialist");
    expect(levelTitle(51).en).toBe("Senior Scientist");
    expect(levelTitle(76).en).toBe("Principal Scientist");
    expect(levelTitle(100).en).toBe("Principal Scientist");
  });

  test("skill levels grow every 100 XP by default", () => {
    expect(skillLevelFor(0, cfg)).toBe(1);
    expect(skillLevelFor(99, cfg)).toBe(1);
    expect(skillLevelFor(100, cfg)).toBe(2);
    expect(skillLevelFor(350, cfg)).toBe(4);
    expect(skillLevelFor(0, { ...cfg, skillXpPerLevel: 50 })).toBe(1);
    expect(skillLevelFor(50, { ...cfg, skillXpPerLevel: 50 })).toBe(2);
  });

  test("period keys use the Tehran calendar day", () => {
    expect(periodKeys(Date.UTC(2026, 2, 20, 20, 29, 0)).dayKey).toBe("2026-03-20");
    expect(periodKeys(Date.UTC(2026, 2, 20, 20, 30, 0)).dayKey).toBe("2026-03-21");
    const a = periodKeys(Date.UTC(2026, 0, 5, 10, 0, 0));
    const b = periodKeys(Date.UTC(2026, 0, 8, 10, 0, 0));
    expect(a.weekKey).toMatch(/^\d{4}-W\d{2}$/);
    expect(a.weekKey).toBe(b.weekKey);
    expect(a.weekKey).not.toBe(periodKeys(Date.UTC(2026, 0, 12, 10, 0, 0)).weekKey);
  });
});
