import { db } from "@/lib/db";

export interface UserLimitInfo {
  id: string;
  subscriptionTier: string;
  subscriptionStatus: string;
  proExpiresAt: Date | null;
  analysesThisMonth: number;
  lastAnalysisReset: Date | null;
  limitReached: boolean;
  limit: number;
  isPro: boolean;
}

export const FREE_MONTHLY_LIMIT = 5;

export async function checkAndResetUserLimit(userId: string): Promise<UserLimitInfo | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      subscriptionTier: true,
      subscriptionStatus: true,
      proExpiresAt: true,
      analysesThisMonth: true,
      lastAnalysisReset: true,
    },
  });

  if (!user) return null;

  // Pro users (proExpiresAt exists and is in the future) bypass limits
  const isPro = !!user.proExpiresAt && new Date(user.proExpiresAt) > new Date();

  const now = new Date();
  const lastReset = user.lastAnalysisReset ? new Date(user.lastAnalysisReset) : new Date(0);

  const isNewMonth =
    now.getFullYear() !== lastReset.getFullYear() ||
    now.getMonth() !== lastReset.getMonth();

  let analysesThisMonth = user.analysesThisMonth ?? 0;
  let lastAnalysisReset = user.lastAnalysisReset;

  // Reset counter at the start of a new calendar month (still do this for Pro
  // so the count stays clean if they ever downgrade)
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
        subscriptionStatus: true,
        analysesThisMonth: true,
        lastAnalysisReset: true,
      },
    });
    analysesThisMonth = updated.analysesThisMonth;
    lastAnalysisReset = updated.lastAnalysisReset;
  }

  // Pro users: never block
  const limitReached = !isPro && analysesThisMonth >= FREE_MONTHLY_LIMIT;

  return {
    id: user.id,
    subscriptionTier: user.subscriptionTier ?? "free",
    subscriptionStatus: user.subscriptionStatus ?? "none",
    proExpiresAt: user.proExpiresAt,
    analysesThisMonth,
    lastAnalysisReset,
    limitReached,
    limit: FREE_MONTHLY_LIMIT,
    isPro,
  };
}
