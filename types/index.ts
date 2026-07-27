export type SubscriptionTier = "free" | "pro";

export interface User {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  createdAt: Date;
  subscriptionTier: SubscriptionTier;
  analysesThisMonth: number;
}

export interface Analysis {
  id: string;
  userId: string;
  resumeText: string;
  jobDescription: string;
  score: number;
  matchPercentage: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  createdAt: Date;
}
