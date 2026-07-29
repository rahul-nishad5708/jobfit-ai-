import { db } from "@/lib/db";

export interface UserLimitInfo {
  id: string;
  subscriptionTier: string;
  analysesThisMonth: number;
  lastAnalysisReset: Date | null;
  limitReached: boolean;
  limit: number;
}

export const FREE_MONTHLY_LIMIT = 5;

export async function checkAndResetUserLimit(userId: string): Promise<UserLimitInfo | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      subscriptionTier: true,
      analysesThisMonth: true,
      lastAnalysisReset: true,
    },
  });

  if (!user) return null;

  const now = new Date();
  const lastReset = user.lastAnalysisReset ? new Date(user.lastAnalysisReset) : new Date(0);

  const isNewMonth =
    now.getFullYear() !== lastReset.getFullYear() ||
    now.getMonth() !== lastReset.getMonth();

  let analysesThisMonth = user.analysesThisMonth ?? 0;
  let lastAnalysisReset = user.lastAnalysisReset;

  if (isNewMonth) {
    const updated = await db.user.update({
      where: { id: userId },
      data: {
        analysesThisMonth: 0,
        lastAnalysisReset: now,
      },
      select: {
        id: true,
        subscriptionTier: true,
        analysesThisMonth: true,
        lastAnalysisReset: true,
      },
    });
    analysesThisMonth = updated.analysesThisMonth;
    lastAnalysisReset = updated.lastAnalysisReset;
  }

  const isFree = (user.subscriptionTier ?? "free").toLowerCase() === "free";
  const limitReached = isFree && analysesThisMonth >= FREE_MONTHLY_LIMIT;

  return {
    id: user.id,
    subscriptionTier: user.subscriptionTier ?? "free",
    analysesThisMonth,
    lastAnalysisReset,
    limitReached,
    limit: FREE_MONTHLY_LIMIT,
  };
}
