import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Roadmap } from "@prisma/client";
import RoadmapListClient, { RoadmapRecord } from "./RoadmapListClient";

export default async function RoadmapsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  const rawRoadmaps = await db.roadmap.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  const roadmaps: RoadmapRecord[] = rawRoadmaps.map((item: Roadmap) => ({
    id: item.id,
    targetRole: item.targetRole,
    weeksJson: item.weeksJson as RoadmapRecord["weeksJson"],
    createdAt: item.createdAt.toISOString(),
  }));

  return (
    <RoadmapListClient
      userName={session.user.name ?? session.user.email ?? "there"}
      roadmaps={roadmaps}
    />
  );
}
