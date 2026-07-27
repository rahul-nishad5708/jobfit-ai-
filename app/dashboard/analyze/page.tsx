import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import ResumeAnalyzePage from "./ResumeAnalyzePage";

export default async function AnalyzePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/login");
  }

  return <ResumeAnalyzePage userName={session.user.name ?? session.user.email ?? "there"} />;
}
