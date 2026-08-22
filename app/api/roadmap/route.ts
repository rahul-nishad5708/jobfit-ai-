import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { aiClient } from "@/lib/ai";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    // 1. Auth Guard
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    // NOTE: Free-tier limit check is bypassed for now per instructions.
    // If we want to gate this feature behind Pro later, we can add the check here
    // using checkAndResetUserLimit(session.user.id).

    // 2. Parse request body
    const body = await req.json();
    const { resumeText, missingKeywords, targetRole, analysisId } = body;

    if (!resumeText?.trim() || !targetRole?.trim()) {
      return new Response(
        JSON.stringify({ error: "Resume text and target role are required." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const keywords = Array.isArray(missingKeywords) ? missingKeywords : [];

    console.log("=== ROADMAP GENERATION REQUEST ===");
    console.log("Target Role received:", targetRole);
    console.log("Missing Keywords received:", keywords);
    console.log("==================================");

    // 3. Generate Roadmap using Gemini
    const result = await aiClient.generateRoadmap({
      resumeText: resumeText.trim(),
      missingKeywords: keywords,
      targetRole: targetRole.trim(),
    });

    // 4. Save to Database
    const roadmap = await db.roadmap.create({
      data: {
        userId: session.user.id,
        targetRole: result.targetRole,
        weeksJson: JSON.parse(JSON.stringify(result.weeks)),
        ...(analysisId ? { analysisId } : {}),
      },
    });

    return new Response(JSON.stringify({ roadmap, result }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Roadmap generation error:", error);
    return new Response(
      JSON.stringify({
        error: error.message || "An unexpected error occurred while generating the roadmap.",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
