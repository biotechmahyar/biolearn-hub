export type LabRarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export type LabPeriod = "daily" | "weekly" | "once";
export type LabQuestKind = "mcq" | "identify" | "equipment" | "sequence" | "image";

export type Placement = { id: string; itemId: string; x: number; y: number; rotation: number };

export type LabItem = {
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
  owned: number;
  placed: number;
  locked: boolean;
  canAfford: boolean;
};

export type QuestOption = { id: string; label: string; art: string | null };
export type QuestStep = {
  id: string;
  kind: LabQuestKind;
  prompt: string;
  context: string | null;
  visual: string | null;
  options: QuestOption[];
};
export type LabQuest = {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  period: LabPeriod;
  minLevel: number;
  requiresQuest: string | null;
  skills: string[];
  xp: number;
  coins: number;
  rewardItem: string | null;
  rewardSpecimens: string[];
  estimatedMinutes: number;
  steps: QuestStep[];
  stepCount: number;
  periodKey: string;
  progress: { step: number; status: "in_progress" | "completed"; attempts: number };
  unlocked: boolean;
  completed: boolean;
  lockReason: string | null;
};

export type LabSkill = {
  id: string;
  name: string;
  enName: string;
  description: string;
  accent: string;
  xp: number;
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
};
export type LabSpecimen = {
  id: string;
  name: string;
  scientificName?: string;
  category: string;
  rarity: LabRarity;
  description: string;
  facts: string[];
  discovery: string;
  discovered: boolean;
};
export type LabRoom = {
  id: string;
  name: string;
  enName: string;
  unlockLabLevel: number;
  accent: string;
  description: string;
  unlocked: boolean;
};
export type LabAchievement = { id: string; title: string; description: string; icon: string; unlocked: boolean };
export type LabNotification = {
  _id: string;
  title: string;
  body: string;
  tone: string;
  read: boolean;
  createdAt: number;
};

export type LabProgression = {
  xpBase: number;
  xpStep: number;
  maxLevel: number;
  dailyAttemptLimit: number;
  startingCoins: number;
  skillXpPerLevel: number;
};

export type LabState = {
  authenticated: true;
  hasPlayer: true;
  isAdmin: boolean;
  config: LabProgression;
  periodKeys: { dayKey: string; weekKey: string };
  player: {
    _id: string;
    displayName: string;
    xp: number;
    xpNeeded: number;
    totalXp: number;
    level: number;
    title: { fa: string; en: string };
    coins: number;
    labLevel: number;
    labSlots: number;
    activeRoom: string;
    soundEnabled: boolean;
    questsCompleted: number;
    specimensCount: number;
    nextLabUpgradeCost: number | null;
    nextLabSlots: number;
    maxLabLevel: number;
  };
  quests: LabQuest[];
  items: LabItem[];
  skills: LabSkill[];
  specimens: LabSpecimen[];
  layout: { roomId: string; placements: Placement[]; floorTheme: string; wallTheme: string };
  rooms: LabRoom[];
  achievements: LabAchievement[];
  inventory: { itemId: string; quantity: number; placed: number }[];
  notifications: LabNotification[];
  unreadCount: number;
};

export type QuickQuestion = {
  id: string;
  skill: string;
  skillName: string;
  difficulty: string;
  prompt: string;
  options: { id: string; label: string }[];
};

export type StartChallengeResult = {
  challengeId: string;
  questions: QuickQuestion[];
  secondsPerQuestion: number;
  dailyLimit: number;
  usedToday: number;
  index: number;
  correct: number;
  combo: number;
  bestCombo: number;
  resumed: boolean;
};

export type AnswerChallengeResult =
  | {
      correct: boolean;
      done: false;
      correctOptionId: string;
      explanation: string;
      index: number;
      combo: number;
      bestCombo: number;
    }
  | {
      correct: boolean;
      done: true;
      correctOptionId: string;
      explanation: string;
      index: number;
      combo: number;
      bestCombo: number;
      rewards: {
        xp: number;
        coins: number;
        levelUp: boolean;
        oldLevel: number;
        newLevel: number;
        newTitle: string;
        allCorrect: boolean;
        correctCount: number;
        totalQuestions: number;
        bestCombo: number;
      };
      player: { level: number; xp: number; xpNeeded: number; totalXp: number; coins: number };
    };

export type SubmitResult =
  | {
      correct: false;
      done: false;
      explanation: string;
      attemptsLeft: number;
    }
  | {
      correct: true;
      done: false;
      step: number;
      explanation: string;
      stepCount: number;
    }
  | {
      correct: true;
      done: true;
      explanation: string;
      rewards: {
        xp: number;
        coins: number;
        levelUp: boolean;
        oldLevel: number;
        newLevel: number;
        newTitle: string;
        item: { id: string; name: string; rarity: LabRarity } | null;
        newSpecimens: { id: string; name: string; scientificName: string | null; category: string; rarity: LabRarity }[];
        newAchievements: { id: string; title: string; description: string }[];
        leveledSkills: { skillId: string; name: string; level: number }[];
      };
      player: { level: number; xp: number; xpNeeded: number; totalXp: number; coins: number; questsCompleted: number };
    };
