import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { analyzeJobFit } from "@/lib/ai";
import { db } from "@/lib/db";
import { checkAndResetUserLimit } from "@/lib/userLimit";

export async function POST(req: NextRequest) {
  // Auth guard
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check free tier usage limit
  const limitInfo = await checkAndResetUserLimit(session.user.id);
  if (limitInfo && limitInfo.limitReached) {
    return NextResponse.json(
      {
        error:
          "Monthly analysis limit reached (5/5 analyses used on Free plan). Upgrade to Pro for unlimited analyses.",
        limitReached: true,
      },
      { status: 403 }
    );
  }

  let body: { resumeText?: string; jobDescription?: string; fileName?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const { resumeText, jobDescription, fileName } = body;

  if (!resumeText || !resumeText.trim()) {
    return NextResponse.json(
      { error: "Resume text is missing or empty." },
      { status: 400 }
    );
  }

  if (!jobDescription || !jobDescription.trim()) {
    return NextResponse.json(
      { error: "Job description is missing or empty." },
      { status: 400 }
    );
  }

  try {
    const result = await analyzeJobFit({
      resumeText: resumeText.trim(),
      jobDescription: jobDescription.trim(),
    });

    // Try to extract a title from job description (e.g. first line or first 50 chars)
    let extractedJobTitle: string | null = null;
    const lines = jobDescription.trim().split("\n");
    if (lines.length > 0 && lines[0].trim().length < 80) {
      extractedJobTitle = lines[0].trim().replace(/^#*\s*/, "");
    }

    // Persist analysis to database
    await db.analysis.create({
      data: {
        userId: session.user.id,
        resumeFileName: fileName || "Resume",
        jobTitle: extractedJobTitle,
        matchScore: result.matchScore,
        fullResultJson: JSON.parse(JSON.stringify(result)),
      },
    });

    // Increment user's monthly analysis counter
    await db.user.update({
      where: { id: session.user.id },
      data: {
        analysesThisMonth: { increment: 1 },
      },
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err: any) {
    console.error("Analysis API error:", err);
    return NextResponse.json(
      { error: err?.message || "An unexpected error occurred during analysis." },
      { status: 500 }
    );
  }
}
