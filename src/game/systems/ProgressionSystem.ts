import {
  ACHIEVEMENT_DEFINITIONS,
  CAREER_LADDER,
} from "@/config/progression.config";
import { AchievementStatusItem, ProgressionSummary } from "@/types/game.types";

export interface ProgressionInputMetrics {
  completedTasksCount: number;
  servedCount: number;
  totalTipsIdr: number;
  reputation: number;
  wagesPaidCount: number;
}

export class ProgressionSystem {
  private lastSignature = "";

  public evaluate(metrics: ProgressionInputMetrics): ProgressionSummary {
    const rawXp =
      metrics.completedTasksCount * 25 +
      metrics.servedCount * 35 +
      Math.floor(metrics.totalTipsIdr / 500) * 15 +
      metrics.wagesPaidCount * 20;

    const xpPerLevel = 100;
    const level = Math.max(1, Math.floor(rawXp / xpPerLevel) + 1);
    const nextLevelXp = level * xpPerLevel;

    let currentCareer = CAREER_LADDER[0] ?? {
      minLevel: 1,
      minReputation: 0,
      title: "Petugas Kebersihan Magang",
    };
    let nextCareerTitle: string | null = null;

    for (let i = 0; i < CAREER_LADDER.length; i++) {
      const tier = CAREER_LADDER[i];
      if (
        tier &&
        level >= tier.minLevel &&
        metrics.reputation >= tier.minReputation
      ) {
        currentCareer = tier;
        nextCareerTitle = CAREER_LADDER[i + 1]?.title ?? null;
      } else if (!nextCareerTitle && tier) {
        nextCareerTitle = tier.title;
      }
    }

    const achievements: AchievementStatusItem[] = ACHIEVEMENT_DEFINITIONS.map(
      (def) => {
        let currentVal = 0;
        if (def.metricKey === "tasks") {
          currentVal = metrics.completedTasksCount;
        } else if (def.metricKey === "served") {
          currentVal = metrics.servedCount;
        } else if (def.metricKey === "tipsIdr") {
          currentVal = metrics.totalTipsIdr;
        } else if (def.metricKey === "reputation") {
          currentVal = metrics.reputation;
        }

        const unlocked = currentVal >= def.targetValue;
        const progressLabel =
          def.metricKey === "tipsIdr"
            ? `Rp${Math.min(currentVal, def.targetValue).toLocaleString("id-ID")} / Rp${def.targetValue.toLocaleString("id-ID")}`
            : `${Math.min(currentVal, def.targetValue)} / ${def.targetValue}`;

        return {
          id: def.id,
          title: def.title,
          description: def.description,
          unlocked,
          progressLabel,
        };
      }
    );

    const unlockedCount = achievements.filter((a) => a.unlocked).length;

    const summary: ProgressionSummary = {
      level,
      xp: rawXp,
      nextLevelXp,
      reputation: metrics.reputation,
      careerTitle: currentCareer.title,
      nextCareerTitle,
      unlockedAchievementsCount: unlockedCount,
      totalAchievementsCount: achievements.length,
      achievements,
    };

    const sig = `${summary.level}:${summary.xp}:${summary.reputation}:${summary.careerTitle}:${unlockedCount}`;
    if (sig !== this.lastSignature && typeof window !== "undefined") {
      this.lastSignature = sig;
      window.dispatchEvent(
        new CustomEvent<ProgressionSummary>("ttst:progression-summary", {
          detail: summary,
        })
      );
    }

    return summary;
  }
}
