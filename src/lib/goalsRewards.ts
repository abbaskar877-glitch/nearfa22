import { useCallback, useEffect, useMemo, useState } from "react";
import { getTodayDateKey } from "./analytics";
import { addAccountBonusXp } from "./levelSystem";
import { addNormalKeys, addVouchers } from "./stageKeys";

const DAILY_CLAIMS_KEY = "nearfa-daily-mission-claims-v1";
const DAILY_CLAIMS_EVENT = "nearfa-daily-mission-claims-change";

export interface DailyMissionClaimState {
  dateKey: string;
  claimedTaskKeys: string[];
  claimedMilestoneIds: string[];
}

export interface DailyMilestoneDef {
  id: string;
  tasksRequired: number;
  labelAr: string;
  xp: number;
  bonusKind: "none" | "normalKey" | "cardGreen";
  bonusAmount: number;
}

export const DAILY_TASK_MILESTONES: DailyMilestoneDef[] = [
  {
    id: "dm_1",
    tasksRequired: 1,
    labelAr: "+15 XP",
    xp: 15,
    bonusKind: "none",
    bonusAmount: 0,
  },
  {
    id: "dm_2",
    tasksRequired: 2,
    labelAr: "مفتاح عادي",
    xp: 20,
    bonusKind: "normalKey",
    bonusAmount: 1,
  },
  {
    id: "dm_3",
    tasksRequired: 3,
    labelAr: "بطاقة خضراء",
    xp: 35,
    bonusKind: "cardGreen",
    bonusAmount: 1,
  },
];

export const DAILY_TASK_XP_BY_KEY: Record<string, number> = {
  stages: 25,
  stories: 20,
  podcasts: 15,
  words: 20,
  sentences: 15,
};

function readClaims(dateKey = getTodayDateKey()): DailyMissionClaimState {
  try {
    const raw = localStorage.getItem(DAILY_CLAIMS_KEY);
    if (!raw) {
      return { dateKey, claimedTaskKeys: [], claimedMilestoneIds: [] };
    }
    const parsed = JSON.parse(raw) as Partial<DailyMissionClaimState>;
    if (parsed.dateKey !== dateKey) {
      return { dateKey, claimedTaskKeys: [], claimedMilestoneIds: [] };
    }
    return {
      dateKey,
      claimedTaskKeys: Array.isArray(parsed.claimedTaskKeys) ? parsed.claimedTaskKeys : [],
      claimedMilestoneIds: Array.isArray(parsed.claimedMilestoneIds)
        ? parsed.claimedMilestoneIds
        : [],
    };
  } catch {
    return { dateKey, claimedTaskKeys: [], claimedMilestoneIds: [] };
  }
}

function writeClaims(state: DailyMissionClaimState): void {
  try {
    localStorage.setItem(DAILY_CLAIMS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(DAILY_CLAIMS_EVENT));
  }
}

export function getTaskXpReward(taskKey: string): number {
  return DAILY_TASK_XP_BY_KEY[taskKey] ?? 15;
}

export function claimDailyTaskReward(taskKey: string): number {
  const cur = readClaims();
  if (cur.claimedTaskKeys.includes(taskKey)) return 0;
  const xp = getTaskXpReward(taskKey);
  addAccountBonusXp(xp);
  writeClaims({
    ...cur,
    claimedTaskKeys: [...cur.claimedTaskKeys, taskKey],
  });
  return xp;
}

export function claimDailyMilestoneReward(
  ms: DailyMilestoneDef,
): { xp: number; bonusLabelAr: string } {
  const cur = readClaims();
  if (cur.claimedMilestoneIds.includes(ms.id)) {
    return { xp: 0, bonusLabelAr: "" };
  }
  if (ms.xp > 0) addAccountBonusXp(ms.xp);
  let bonusLabelAr = "";
  if (ms.bonusKind === "normalKey" && ms.bonusAmount > 0) {
    addNormalKeys(ms.bonusAmount);
    bonusLabelAr = "+1 مفتاح";
  } else if (ms.bonusKind === "cardGreen" && ms.bonusAmount > 0) {
    addVouchers(ms.bonusAmount);
    bonusLabelAr = "+1 بطاقة";
  }
  writeClaims({
    ...cur,
    claimedMilestoneIds: [...cur.claimedMilestoneIds, ms.id],
  });
  return { xp: ms.xp, bonusLabelAr };
}

export function useDailyMissionClaims(
  taskItems: Array<{ key: string; done: boolean }>,
) {
  const [state, setState] = useState<DailyMissionClaimState>(() => readClaims());

  const refresh = useCallback(() => setState(readClaims()), []);

  useEffect(() => {
    refresh();
    window.addEventListener(DAILY_CLAIMS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(DAILY_CLAIMS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  const completedCount = useMemo(
    () => taskItems.filter((t) => t.done).length,
    [taskItems],
  );

  const claimableTasks = useMemo(
    () =>
      taskItems.filter(
        (t) => t.done && !state.claimedTaskKeys.includes(t.key),
      ),
    [taskItems, state.claimedTaskKeys],
  );

  const claimableMilestones = useMemo(
    () =>
      DAILY_TASK_MILESTONES.filter(
        (ms) =>
          completedCount >= ms.tasksRequired &&
          !state.claimedMilestoneIds.includes(ms.id),
      ),
    [completedCount, state.claimedMilestoneIds],
  );

  const claimableTotalXp = useMemo(() => {
    const taskXp = claimableTasks.reduce(
      (sum, t) => sum + getTaskXpReward(t.key),
      0,
    );
    const msXp = claimableMilestones.reduce((sum, m) => sum + m.xp, 0);
    return taskXp + msXp;
  }, [claimableTasks, claimableMilestones]);

  return {
    claimedTaskKeys: state.claimedTaskKeys,
    claimedMilestoneIds: state.claimedMilestoneIds,
    completedCount,
    claimableTasks,
    claimableMilestones,
    claimableTotalXp,
    hasClaimable: claimableTasks.length > 0 || claimableMilestones.length > 0,
    claimTask: (key: string) => {
      const xp = claimDailyTaskReward(key);
      refresh();
      return xp;
    },
    claimMilestone: (ms: DailyMilestoneDef) => {
      const res = claimDailyMilestoneReward(ms);
      refresh();
      return res;
    },
  };
}
