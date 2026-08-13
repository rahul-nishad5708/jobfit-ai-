import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { analyzeJobFitStream, parseAIResponse } from "@/lib/ai";
import { db } from "@/lib/db";
import { checkAndResetUserLimit } from "@/lib/userLimit";

// Helper: format a Server-Sent Event frame.
function sseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(req: NextRequest) {
  // ── Auth guard ──────────────────────────────────────────────────────────────
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  // ── Free-tier limit check ───────────────────────────────────────────────────
  const limitInfo = await checkAndResetUserLimit(session.user.id);
  if (limitInfo?.limitReached) {
    return new Response(
      JSON.stringify({
        error:
          "Monthly analysis limit reached (5/5 analyses used on Free plan). Upgrade to Pro for unlimited analyses.",
        limitReached: true,
      }),
      {
        status: 403,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  // ── Parse request body ──────────────────────────────────────────────────────
  let body: { resumeText?: string; jobDescription?: string; fileName?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(
      JSON.stringify({ error: "Invalid JSON request body." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const { resumeText, jobDescription, fileName } = body;

  if (!resumeText?.trim()) {
    return new Response(
      JSON.stringify({ error: "Resume text is missing or empty." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  if (!jobDescription?.trim()) {
    return new Response(
      JSON.stringify({ error: "Job description is missing or empty." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  // ── Open SSE stream ─────────────────────────────────────────────────────────
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(sseEvent(event, data)));
      };

      try {
        const chunks: string[] = [];

        // Stream chunks from Gemini and forward each one to the client.
        for await (const chunk of analyzeJobFitStream({
          resumeText: resumeText.trim(),
          jobDescription: jobDescription.trim(),
        })) {
          chunks.push(chunk);
          send("chunk", { text: chunk });
        }

        // Full raw text assembled from all chunks.
        const fullText = chunks.join("");

        // Parse the complete JSON once streaming is done.
        const result = parseAIResponse(fullText);

        // ── Persist to DB ─────────────────────────────────────────────────────
        let extractedJobTitle: string | null = null;
        const lines = jobDescription.trim().split("\n");
        if (lines.length > 0 && lines[0].trim().length < 80) {
          extractedJobTitle = lines[0].trim().replace(/^#*\s*/, "");
        }

        await db.analysis.create({
          data: {
            userId: session.user.id,
            resumeFileName: fileName || "Resume",
            jobTitle: extractedJobTitle,
            matchScore: result.matchScore,
            fullResultJson: JSON.parse(JSON.stringify(result)),
          },
        });

        // Increment monthly usage counter.
        await db.user.update({
          where: { id: session.user.id },
          data: { analysesThisMonth: { increment: 1 } },
        });

        // Send the fully parsed result as the terminal event.
        send("done", result);
      } catch (err: unknown) {
        console.error("Analysis stream error:", err);
        send("error", {
          error: err instanceof Error ? err.message : "An unexpected error occurred during analysis.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      // Allow cross-origin requests from the same app (Next.js dev/prod).
      "X-Accel-Buffering": "no",
    },
  });
}
