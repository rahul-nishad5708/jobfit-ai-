import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { analyzeJobFit } from "@/lib/ai";

export async function POST(req: NextRequest) {
  // Auth guard
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { resumeText?: string; jobDescription?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const { resumeText, jobDescription } = body;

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

    return NextResponse.json(result, { status: 200 });
  } catch (err: any) {
    console.error("Analysis API error:", err);
    return NextResponse.json(
      { error: err?.message || "An unexpected error occurred during analysis." },
      { status: 500 }
    );
  }
}
