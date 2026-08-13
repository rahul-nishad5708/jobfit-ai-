import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Analysis } from "@prisma/client";
import HistoryPageClient, { AnalysisRecord } from "./HistoryPageClient";

export default async function HistoryPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  const rawAnalyses = await db.analysis.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  const analyses: AnalysisRecord[] = rawAnalyses.map((item: Analysis) => ({
    id: item.id,
    resumeFileName: item.resumeFileName,
    jobTitle: item.jobTitle,
    matchScore: item.matchScore,
    fullResultJson: item.fullResultJson as AnalysisRecord["fullResultJson"],
    createdAt: item.createdAt.toISOString(),
  }));

  return (
    <HistoryPageClient
      userName={session.user.name ?? session.user.email ?? "there"}
      analyses={analyses}
    />
  );
}
