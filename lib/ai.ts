import { GoogleGenAI } from "@google/genai";

export interface AnalysisOptions {
  jobDescription: string;
  resumeText: string;
}

export interface AnalysisResponse {
  matchScore: number;
  missingKeywords: string[];
  weakBulletPoints: { original: string; suggestion: string }[];
  atsFriendly: boolean;
  atsIssues: string[];
}

export function parseAIResponse(text: string): AnalysisResponse {
  if (!text || typeof text !== "string") {
    throw new Error("Empty AI response received.");
  }

  let cleaned = text.trim();

  // Strip markdown code fences if model included ```json ... ```
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  }

  // Find outermost JSON object
  const startIdx = cleaned.indexOf("{");
  const endIdx = cleaned.lastIndexOf("}");
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    cleaned = cleaned.slice(startIdx, endIdx + 1);
  }

  let parsed: any;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    throw new Error(`Invalid JSON output: ${(err as Error).message}`);
  }

  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("Parsed JSON is not an object.");
  }

  const matchScore =
    typeof parsed.matchScore === "number" && !isNaN(parsed.matchScore)
      ? Math.min(100, Math.max(0, Math.round(parsed.matchScore)))
      : 0;

  const missingKeywords = Array.isArray(parsed.missingKeywords)
    ? parsed.missingKeywords.map((k: any) => String(k).trim()).filter(Boolean)
    : [];

  const weakBulletPoints = Array.isArray(parsed.weakBulletPoints)
    ? parsed.weakBulletPoints
        .filter((item: any) => item && typeof item === "object")
        .map((item: any) => ({
          original: String(item.original ?? "").trim(),
          suggestion: String(item.suggestion ?? "").trim(),
        }))
        .filter((item: { original: string; suggestion: string }) => item.original || item.suggestion)
    : [];

  const atsFriendly =
    typeof parsed.atsFriendly === "boolean" ? parsed.atsFriendly : true;

  const atsIssues = Array.isArray(parsed.atsIssues)
    ? parsed.atsIssues.map((i: any) => String(i).trim()).filter(Boolean)
    : [];

  return {
    matchScore,
    missingKeywords,
    weakBulletPoints,
    atsFriendly,
    atsIssues,
  };
}

const SYSTEM_PROMPT = `You are an expert AI resume reviewer and ATS (Applicant Tracking System) scanner.
Analyze the provided candidate's resume against the given job description.

You MUST evaluate:
1. matchScore: An overall match percentage integer between 0 and 100 based on qualification, skill fit, and experience.
2. missingKeywords: An array of important skills, technologies, certifications, or terms present in the job description but missing or weak in the resume.
3. weakBulletPoints: An array of objects with "original" (a weak, generic, or poorly formatted bullet point from the resume) and "suggestion" (an improved, impactful, action-driven bullet point tailored to the job description).
4. atsFriendly: A boolean indicating whether the resume text/structure is ATS-friendly.
5. atsIssues: An array of specific issues found that may harm ATS parsing or formatting (e.g. missing contact info, unparseable tables/headers, non-standard section titles, lack of measurable metrics). If atsFriendly is true and no issues exist, return an empty array [].

CRITICAL: Return ONLY valid JSON with this exact structure, nothing else. No markdown formatting, no explanatory preamble, no trailing comments:
{
  "matchScore": 85,
  "missingKeywords": ["TypeScript", "Docker"],
  "weakBulletPoints": [
    {
      "original": "Worked on web app",
      "suggestion": "Developed responsive web application using React and TypeScript, improving user engagement by 25%"
    }
  ],
  "atsFriendly": true,
  "atsIssues": []
}`;

function getApiKey(): string {
  const apiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GOOGLE_AI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured in environment variables. Please set GEMINI_API_KEY in your .env file."
    );
  }
  return apiKey;
}

const MODEL_NAME = "gemini-3.5-flash-lite";

export async function analyzeJobFit(options: AnalysisOptions): Promise<AnalysisResponse> {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });

  const promptContent = `${SYSTEM_PROMPT}\n\nJOB DESCRIPTION:\n${options.jobDescription}\n\nEXTRACTED RESUME TEXT:\n${options.resumeText}`;

  // Attempt 1
  let rawResponseText = "";
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: promptContent,
      config: {
        responseMimeType: "application/json",
      },
    });
    rawResponseText = response.text ?? "";
    return parseAIResponse(rawResponseText);
  } catch (attempt1Error) {
    console.warn(
      "First attempt to parse Gemini response failed, retrying once...",
      attempt1Error,
      "Raw output:",
      rawResponseText
    );

    // Attempt 2 (Retry once)
    try {
      const retryPrompt = `IMPORTANT: Your previous output was not valid JSON or violated schema requirements.
Return ONLY raw valid JSON with no markdown wrapping or text.

${SYSTEM_PROMPT}\n\nJOB DESCRIPTION:\n${options.jobDescription}\n\nEXTRACTED RESUME TEXT:\n${options.resumeText}`;

      const retryResponse = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: retryPrompt,
        config: {
          responseMimeType: "application/json",
        },
      });
      const retryResponseText = retryResponse.text ?? "";
      return parseAIResponse(retryResponseText);
    } catch (attempt2Error) {
      console.error("Retry attempt to call/parse Gemini response also failed:", attempt2Error);
      throw new Error(
        "Failed to receive valid JSON analysis from AI after retrying. " +
          ((attempt2Error as Error)?.message ?? "")
      );
    }
  }
}

/**
 * Streams raw text chunks from Gemini using generateContentStream.
 * Yields each text chunk as it arrives so the caller can forward it
 * to the client via Server-Sent Events.
 */
export async function* analyzeJobFitStream(
  options: AnalysisOptions
): AsyncGenerator<string> {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });

  const promptContent = `${SYSTEM_PROMPT}\n\nJOB DESCRIPTION:\n${options.jobDescription}\n\nEXTRACTED RESUME TEXT:\n${options.resumeText}`;

  const stream = await ai.models.generateContentStream({
    model: MODEL_NAME,
    contents: promptContent,
    config: {
      responseMimeType: "application/json",
    },
  });

  for await (const chunk of stream) {
    const text = chunk.text ?? "";
    if (text) {
      yield text;
    }
  }
}

export const aiClient = {
  analyzeJobFit,
  analyzeJobFitStream,
};
