"use client";

import { useState, useRef, useCallback, useEffect, DragEvent, ChangeEvent } from "react";
import { AnalysisResponse, RoadmapResponse } from "@/lib/ai";

interface Props {
  userName: string;
}

type UploadState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; text: string; fileName: string }
  | { status: "error"; message: string };

type AnalysisState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "streaming"; raw: string }
  | { status: "success"; result: AnalysisResponse }
  | { status: "error"; message: string };

type RoadmapState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; result: RoadmapResponse }
  | { status: "error"; message: string };

interface UserLimitData {
  analysesThisMonth: number;
  limitReached: boolean;
  subscriptionTier: string;
  limit: number;
}

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = [".pdf", ".docx"];
const ALLOWED_MIMES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export default function ResumeAnalyzePage({ userName }: Props) {
  const [state, setState] = useState<UploadState>({ status: "idle" });
  const [jobDescription, setJobDescription] = useState("");
  const [analysisState, setAnalysisState] = useState<AnalysisState>({
    status: "idle",
  });
  const [roadmapState, setRoadmapState] = useState<RoadmapState>({
    status: "idle",
  });
  const [targetRole, setTargetRole] = useState("Same as analyzed role");
  const [limitData, setLimitData] = useState<UserLimitData | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const firstName = userName.split(" ")[0];

  const fetchUserLimit = useCallback(async () => {
    try {
      const res = await fetch("/api/user/limit");
      if (res.ok) {
        const json = await res.json();
        setLimitData(json);
      }
    } catch (err) {
      console.error("Failed to fetch user limit info:", err);
    }
  }, []);

  useEffect(() => {
    fetchUserLimit();
  }, [fetchUserLimit]);

  const validateFile = (file: File): string | null => {
    if (file.size === 0) return "The file appears to be empty.";
    if (file.size > MAX_SIZE_BYTES)
      return `File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum allowed is 5 MB.`;
    const ext = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
    if (!ALLOWED_EXTS.includes(ext) || !ALLOWED_MIMES.includes(file.type))
      return "Unsupported file type. Please upload a .pdf or .docx file.";
    return null;
  };

  const processFile = useCallback(async (file: File) => {
    const clientError = validateFile(file);
    if (clientError) {
      setState({ status: "error", message: clientError });
      return;
    }

    setState({ status: "loading" });
    setAnalysisState({ status: "idle" });

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/resume/extract", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();

      if (!res.ok || json.error) {
        setState({
          status: "error",
          message: json.error ?? "An unexpected error occurred.",
        });
        return;
      }

      setState({
        status: "success",
        text: json.text,
        fileName: json.fileName,
      });
    } catch {
      setState({
        status: "error",
        message: "Network error — could not reach the server. Please try again.",
      });
    }
  }, []);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const reset = () => {
    setState({ status: "idle" });
    setAnalysisState({ status: "idle" });
    if (inputRef.current) inputRef.current.value = "";
  };

  const canAnalyze =
    state.status === "success" &&
    state.text.trim().length > 0 &&
    jobDescription.trim().length > 0 &&
    !limitData?.limitReached;

  // ── SSE line parser ───────────────────────────────────────────────────────
  // The backend emits lines like:
  //   event: chunk\ndata: {"text":"..."}\n\n
  //   event: done\ndata: {...full result...}\n\n
  //   event: error\ndata: {"error":"..."}\n\n
  // We parse these out of a raw text buffer.
  function parseSseBuffer(
    buffer: string
  ): { events: { event: string; data: string }[]; remainder: string } {
    const events: { event: string; data: string }[] = [];
    // Split on double-newline (message boundary)
    const parts = buffer.split(/\n\n/);
    // The last element is an incomplete frame — keep it
    const remainder = parts.pop() ?? "";
    for (const part of parts) {
      if (!part.trim()) continue;
      let event = "message";
      let data = "";
      for (const line of part.split("\n")) {
        if (line.startsWith("event:")) {
          event = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          data = line.slice(5).trim();
        }
      }
      if (data) events.push({ event, data });
    }
    return { events, remainder };
  }

  const handleAnalyze = async () => {
    if (limitData?.limitReached) {
      setAnalysisState({
        status: "error",
        message:
          "Monthly analysis limit reached (5/5 analyses used on Free plan). Upgrade to Pro for unlimited analyses.",
      });
      return;
    }

    if (!canAnalyze || state.status !== "success") return;

    setAnalysisState({ status: "loading" });

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText: state.text,
          jobDescription: jobDescription.trim(),
          fileName: state.fileName,
        }),
      });

      // The server may reject (auth / limit / validation) before opening the
      // stream — those responses are plain JSON.
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        if (json.limitReached) {
          setLimitData((prev) => (prev ? { ...prev, limitReached: true } : prev));
        }
        setAnalysisState({
          status: "error",
          message: json.error ?? "Analysis failed. Please try again.",
        });
        return;
      }

      // Switch to streaming phase — user will see text appear in real time.
      setAnalysisState({ status: "streaming", raw: "" });

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body to read.");

      const decoder = new TextDecoder();
      let sseBuffer = "";

      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const { events, remainder } = parseSseBuffer(sseBuffer);
        sseBuffer = remainder;

        for (const { event, data } of events) {
          try {
            const payload = JSON.parse(data);

            if (event === "chunk") {
              setAnalysisState((prev) =>
                prev.status === "streaming"
                  ? { status: "streaming", raw: prev.raw + (payload.text ?? "") }
                  : prev
              );
            } else if (event === "done") {
              // The full parsed AnalysisResponse object is delivered here.
              setAnalysisState({ status: "success", result: payload });
              fetchUserLimit();
            } else if (event === "error") {
              setAnalysisState({
                status: "error",
                message: payload.error ?? "Analysis failed. Please try again.",
              });
            }
          } catch {
            // Malformed JSON in a single SSE frame — skip it.
          }
        }
      }
    } catch {
      setAnalysisState({
        status: "error",
        message:
          "Network error or stream connection dropped. Please try again.",
      });
    }
  };

  const handleGenerateRoadmap = async () => {
    if (analysisState.status !== "success" || state.status !== "success") return;
    
    setRoadmapState({ status: "loading" });
    
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText: state.text,
          missingKeywords: analysisState.result.missingKeywords,
          targetRole: targetRole === "Same as analyzed role" 
            ? (jobDescription.trim().split("\\n")[0].replace(/^#*\\s*/, "") || "Software Engineer")
            : targetRole
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setRoadmapState({ status: "error", message: json.error || "Failed to generate roadmap." });
        return;
      }
      
      setRoadmapState({ status: "success", result: json.result });
    } catch (err) {
      setRoadmapState({ status: "error", message: "Network error. Please try again." });
    }
  };

  // Helper styling for score ring & badge
  const getScoreBadgeStyles = (score: number) => {
    if (score >= 70) {
      return {
        bg: "bg-emerald-50 dark:bg-emerald-950/30",
        border: "border-emerald-500",
        text: "text-emerald-700 dark:text-emerald-400",
        badgeBg: "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800",
        label: "Strong Fit",
        ringColor: "#10b981",
      };
    }
    if (score >= 40) {
      return {
        bg: "bg-amber-50 dark:bg-amber-950/30",
        border: "border-amber-500",
        text: "text-amber-700 dark:text-amber-400",
        badgeBg: "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800",
        label: "Moderate Fit",
        ringColor: "#f59e0b",
      };
    }
    return {
      bg: "bg-red-50 dark:bg-red-950/30",
      border: "border-red-500",
      text: "text-red-700 dark:text-red-400",
      badgeBg: "bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200 border-red-200 dark:border-red-800",
      label: "Low Fit",
      ringColor: "#ef4444",
    };
  };

  return (
    <div className="min-h-screen bg-background radial-grid">
      {/* Header */}
      <header className="border-b border-[var(--border)] bg-[var(--card)] glass sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
              J
            </span>
            <span className="font-semibold text-xl tracking-tight">
              JobFit<span className="text-brand-500 font-normal">.ai</span>
            </span>
          </a>
          <div className="flex items-center gap-4">
            <a
              href="/dashboard/history"
              className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >
              History
            </a>
            <a
              href="/dashboard"
              className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >
              ← Dashboard
            </a>
            <a
              href="/api/auth/signout"
              className="text-sm font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-4 py-2 rounded-lg transition-colors"
              id="btn-logout"
            >
              Logout
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-8">
        {/* Page title */}
        <div className="animate-slide-up flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Analyze Your Resume, {firstName} 👋
            </h1>
            <p className="text-[var(--muted-foreground)] mt-1">
              Upload your resume, paste the target job description, and get instant AI-powered match feedback.
            </p>
          </div>

          {limitData && (
            limitData.subscriptionTier === "pro" ? (
              <div className="px-3.5 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-xs flex items-center gap-1.5 font-medium">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 flex-shrink-0"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 1a.75.75 0 0 1 .67.415l2.008 3.895 4.286.623a.75.75 0 0 1 .416 1.279l-3.103 3.023.732 4.269a.75.75 0 0 1-1.088.791L10 13.347l-3.921 2.062a.75.75 0 0 1-1.088-.79l.732-4.27L2.62 7.212a.75.75 0 0 1 .416-1.28l4.286-.622L9.33 1.415A.75.75 0 0 1 10 1Z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="font-bold text-amber-700 dark:text-amber-300">Pro</span>
                <span className="text-amber-600 dark:text-amber-400">— Unlimited</span>
              </div>
            ) : (
              <div className="px-3.5 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] text-xs flex items-center gap-2 font-medium">
                <span className="text-[var(--muted-foreground)]">Monthly Usage:</span>
                <span className="font-bold text-[var(--foreground)]">
                  {limitData.analysesThisMonth} / {limitData.limit}
                </span>
              </div>
            )
          )}
        </div>

        {/* Free-tier limit reached warning banner */}
        {limitData?.limitReached && (
          <div
            id="limit-reached-banner"
            className="flex items-start justify-between gap-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-5 animate-fade-in shadow-sm"
          >
            <div className="flex items-start gap-3">
              <span className="text-amber-500 mt-0.5 flex-shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-6 h-6"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                  />
                </svg>
              </span>
              <div>
                <h3 className="text-sm font-bold text-amber-800 dark:text-amber-300">
                  Monthly Free Limit Reached (5/5 Analyses Used)
                </h3>
                <p className="text-xs text-amber-700 dark:text-amber-400 mt-1 leading-relaxed max-w-lg">
                  You have used all 5 free analyses for this month. Upgrade to Pro for unlimited resume scans and deeper ATS insights.
                </p>
              </div>
            </div>
            <a
              href="/#pricing"
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex-shrink-0"
            >
              Upgrade to Pro →
            </a>
          </div>
        )}

        {/* Upload zone */}
        <div className="animate-fade-in">
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => inputRef.current?.click()}
            id="upload-dropzone"
            className={[
              "relative border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all duration-200 select-none",
              isDragging
                ? "border-brand-500 bg-brand-50/60 dark:bg-brand-950/20 scale-[1.01]"
                : "border-[var(--border)] bg-[var(--card)] hover:border-brand-400 hover:bg-zinc-50 dark:hover:bg-zinc-900/50",
              state.status === "loading" ? "pointer-events-none opacity-70" : "",
            ].join(" ")}
          >
            {/* Hidden real input */}
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              id="resume-file-input"
              onChange={handleFileChange}
            />

            {/* Upload icon */}
            <div
              className={`h-14 w-14 rounded-full flex items-center justify-center transition-colors ${
                isDragging
                  ? "bg-brand-100 dark:bg-brand-900/40 text-brand-600"
                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-7 h-7"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"
                />
              </svg>
            </div>

            <div className="text-center">
              <p className="font-semibold text-[var(--foreground)]">
                {isDragging ? "Drop your resume here" : "Drag & drop or click to upload"}
              </p>
              <p className="text-sm text-[var(--muted-foreground)] mt-1">
                Accepts <span className="font-medium">.pdf</span> and{" "}
                <span className="font-medium">.docx</span> &nbsp;·&nbsp; Max{" "}
                <span className="font-medium">5 MB</span>
              </p>
            </div>
          </div>
        </div>

        {/* --- Loading spinner for file upload --- */}
        {state.status === "loading" && (
          <div className="flex flex-col items-center justify-center gap-4 py-6 animate-fade-in">
            <div className="relative h-12 w-12">
              <div className="absolute inset-0 rounded-full border-4 border-[var(--border)]" />
              <div className="absolute inset-0 rounded-full border-4 border-brand-500 border-t-transparent animate-spin" />
            </div>
            <p className="text-sm text-[var(--muted-foreground)]">
              Extracting text from your resume…
            </p>
          </div>
        )}

        {/* --- Error message for file upload --- */}
        {state.status === "error" && (
          <div
            id="upload-error"
            className="flex items-start gap-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-xl px-5 py-4 animate-fade-in"
          >
            <span className="text-red-500 mt-0.5 flex-shrink-0">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                />
              </svg>
            </span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                Upload failed
              </p>
              <p className="text-sm text-red-600 dark:text-red-300 mt-0.5">
                {state.message}
              </p>
            </div>
            <button
              onClick={reset}
              className="text-red-400 hover:text-red-600 dark:hover:text-red-300 transition-colors flex-shrink-0"
              aria-label="Dismiss error"
              id="btn-dismiss-error"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18 18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        )}

        {/* --- Success: extracted text preview --- */}
        {state.status === "success" && (
          <div className="flex flex-col gap-4 animate-slide-up">
            {/* Success banner */}
            <div className="flex items-center justify-between gap-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-xl px-5 py-3">
              <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-5 h-5 flex-shrink-0"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m4.5 12.75 6 6 9-13.5"
                  />
                </svg>
                <span className="text-sm font-semibold">
                  Text extracted from{" "}
                  <span className="font-mono">{state.fileName}</span>
                </span>
              </div>
              <button
                onClick={reset}
                id="btn-upload-new"
                className="text-xs font-medium text-green-700 dark:text-green-400 hover:underline flex-shrink-0"
              >
                Upload new file
              </button>
            </div>

            {/* Preview box */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-[var(--foreground)]">
                  Extracted Resume Text
                </label>
                <span className="text-xs text-[var(--muted-foreground)]">
                  {state.text.length.toLocaleString()} characters
                </span>
              </div>
              <textarea
                id="extracted-text-preview"
                readOnly
                value={state.text}
                className="w-full h-48 resize-none rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] text-sm font-mono leading-relaxed p-4 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent scrollbar-thin overflow-y-auto"
                aria-label="Extracted resume text"
              />
            </div>
          </div>
        )}

        {/* --- Job Description Textarea & Analyze Action Section --- */}
        <div className="flex flex-col gap-4 animate-slide-up border-t border-[var(--border)] pt-8 mt-2">
          <div>
            <label
              htmlFor="job-description-input"
              className="text-base font-semibold text-[var(--foreground)] flex items-center gap-2"
            >
              Job Description
              <span className="text-xs font-normal text-[var(--muted-foreground)]">
                (Required for fit analysis)
              </span>
            </label>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              Paste the full job posting or description below to compare against your resume.
            </p>
          </div>

          <textarea
            id="job-description-input"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job description here (responsibilities, required qualifications, key skills)..."
            rows={6}
            className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] text-sm leading-relaxed p-4 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
          />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-[var(--muted-foreground)]">
              {limitData?.limitReached
                ? "Monthly limit reached (5/5). Upgrade to Pro to perform more analyses."
                : state.status !== "success" && !jobDescription.trim()
                ? "Upload a resume and paste a job description to activate analysis."
                : state.status !== "success"
                ? "Please upload a resume first."
                : !jobDescription.trim()
                ? "Please paste a job description."
                : "Ready to analyze!"}
            </p>

            <button
              id="btn-analyze"
              onClick={handleAnalyze}
              disabled={!canAnalyze || analysisState.status === "loading" || analysisState.status === "streaming"}
              className={[
                "w-full sm:w-auto px-8 py-3 rounded-xl font-semibold text-sm shadow-sm transition-all duration-200 flex items-center justify-center gap-2",
                canAnalyze && analysisState.status !== "loading" && analysisState.status !== "streaming"
                  ? "bg-brand-600 hover:bg-brand-700 active:scale-[0.99] text-white cursor-pointer"
                  : "bg-zinc-200 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 cursor-not-allowed opacity-70",
              ].join(" ")}
            >
              {analysisState.status === "loading" || analysisState.status === "streaming" ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>Analyzing Match...</span>
                </>
              ) : (
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="w-4 h-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"
                    />
                  </svg>
                  <span>Analyze Fit</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* --- Streaming View: live raw text from Gemini --- */}
        {analysisState.status === "streaming" && (
          <div
            id="analysis-streaming"
            className="flex flex-col gap-3 animate-fade-in mt-4"
          >
            {/* Header */}
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-500" />
              </span>
              <span className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                Gemini is analyzing your resume…
              </span>
            </div>

            {/* Terminal-style streaming box */}
            <div className="relative rounded-xl border border-[var(--border)] bg-zinc-950 dark:bg-zinc-950 overflow-hidden shadow-md">
              {/* Fake terminal bar */}
              <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-zinc-800 bg-zinc-900">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
                <span className="ml-3 text-[10px] text-zinc-500 font-mono">
                  gemini · streaming response
                </span>
              </div>

              {/* Scrollable raw text */}
              <pre
                className="p-4 text-[11px] leading-relaxed font-mono text-emerald-300 overflow-y-auto max-h-52 whitespace-pre-wrap break-all"
                aria-live="polite"
                aria-label="Streaming analysis output"
              >
                {analysisState.raw || " "}
                {/* blinking cursor */}
                <span className="inline-block w-1.5 h-3 bg-emerald-400 ml-0.5 align-middle animate-pulse" />
              </pre>
            </div>

            <p className="text-xs text-[var(--muted-foreground)]">
              Results will appear automatically when generation is complete.
            </p>
          </div>
        )}

        {/* --- Analysis Error Banner with Try Again --- */}
        {analysisState.status === "error" && (
          <div
            id="analysis-error"
            className="flex items-start gap-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-xl p-5 animate-fade-in mt-4"
          >
            <span className="text-red-500 mt-0.5 flex-shrink-0">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-6 h-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                />
              </svg>
            </span>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-red-800 dark:text-red-300">
                Analysis Error
              </h3>
              <p className="text-sm text-red-600 dark:text-red-400 mt-1 leading-relaxed">
                {analysisState.message}
              </p>
            </div>
            {!limitData?.limitReached && (
              <button
                id="btn-retry-analysis"
                onClick={handleAnalyze}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex-shrink-0"
              >
                Try again
              </button>
            )}
          </div>
        )}

        {/* --- Analysis Results Section --- */}
        {analysisState.status === "success" && (
          <div
            id="analysis-results"
            className="animate-slide-up flex flex-col gap-8 border-t border-[var(--border)] pt-8 mt-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  Analysis Results
                </h2>
                <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                  Detailed evaluation of your resume against the target role (Saved to history).
                </p>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href="/dashboard/history"
                  className="text-xs text-brand-600 dark:text-brand-400 font-semibold hover:underline"
                >
                  View All History →
                </a>
                <button
                  onClick={() => setAnalysisState({ status: "idle" })}
                  className="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline"
                >
                  Clear results
                </button>
              </div>
            </div>

            {/* 1. Overall Match Score & ATS Banner */}
            {(() => {
              const styles = getScoreBadgeStyles(
                analysisState.result.matchScore
              );
              const circumference = 2 * Math.PI * 40;
              const strokeDashoffset =
                circumference -
                (analysisState.result.matchScore / 100) * circumference;

              return (
                <div
                  className={`rounded-2xl p-6 border ${styles.border} ${styles.bg} flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm`}
                >
                  <div className="flex items-center gap-6">
                    {/* Ring progress chart */}
                    <div className="relative w-24 h-24 flex items-center justify-center flex-shrink-0">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        <circle
                          cx="50"
                          cy="50"
                          r="40"
                          className="stroke-zinc-200 dark:stroke-zinc-800"
                          strokeWidth="8"
                          fill="transparent"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="40"
                          stroke={styles.ringColor}
                          strokeWidth="8"
                          strokeDasharray={circumference}
                          strokeDashoffset={strokeDashoffset}
                          strokeLinecap="round"
                          fill="transparent"
                          className="transition-all duration-1000 ease-out"
                        />
                      </svg>
                      <span className={`absolute text-2xl font-extrabold ${styles.text}`}>
                        {analysisState.result.matchScore}%
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${styles.badgeBg}`}
                        >
                          {styles.label}
                        </span>
                        <span className="text-xs text-[var(--muted-foreground)] font-medium">
                          Match Score
                        </span>
                      </div>
                      <h3 className="text-xl font-bold mt-1 text-[var(--foreground)]">
                        {analysisState.result.matchScore >= 70
                          ? "Great Alignment with Job Role"
                          : analysisState.result.matchScore >= 40
                          ? "Moderate Alignment — Key Gaps Found"
                          : "Significant Alignment Gaps"}
                      </h3>
                      <p className="text-xs text-[var(--muted-foreground)] mt-1 max-w-md">
                        {analysisState.result.matchScore >= 70
                          ? "Your experience and technical skills match the majority of job requirements."
                          : analysisState.result.matchScore >= 40
                          ? "You possess core foundations, but missing key skills and bullet point tweaks can improve your fit."
                          : "Consider tailoring bullet points and incorporating essential keywords to boost your match score."}
                      </p>
                    </div>
                  </div>

                  {/* ATS Pill */}
                  <div className="flex sm:flex-col items-center sm:items-end gap-2 border-t sm:border-t-0 sm:border-l border-[var(--border)] pt-4 sm:pt-0 sm:pl-6 w-full sm:w-auto justify-between">
                    <span className="text-xs text-[var(--muted-foreground)] font-medium">
                      ATS Readability
                    </span>
                    {analysisState.result.atsFriendly ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                          className="w-4 h-4 text-emerald-600 dark:text-emerald-400"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="m4.5 12.75 6 6 9-13.5"
                          />
                        </svg>
                        ATS Friendly
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                          className="w-4 h-4 text-red-600 dark:text-red-400"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
                          />
                        </svg>
                        ATS Issues Detected
                      </span>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* 2. Missing Keywords */}
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <span className="h-7 w-7 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center text-sm font-bold">
                  🔑
                </span>
                <div>
                  <h3 className="font-bold text-base text-[var(--foreground)]">
                    Missing Keywords
                  </h3>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Adding these skills or terms to your resume can significantly improve ATS screening filters.
                  </p>
                </div>
              </div>

              {analysisState.result.missingKeywords.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-2">
                  {analysisState.result.missingKeywords.map((keyword, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 shadow-2xs"
                    >
                      + {keyword}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 text-xs text-[var(--muted-foreground)]">
                  🎉 No critical keywords missing! Your resume covers key terminology from the job description.
                </div>
              )}
            </div>

            {/* 3. Weak Bullet Points Comparison Cards */}
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <span className="h-7 w-7 rounded-lg bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 flex items-center justify-center text-sm font-bold">
                  ✍️
                </span>
                <div>
                  <h3 className="font-bold text-base text-[var(--foreground)]">
                    Bullet Point Enhancements
                  </h3>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Before and after suggestions to transform passive bullet points into impactful achievements.
                  </p>
                </div>
              </div>

              {analysisState.result.weakBulletPoints.length > 0 ? (
                <div className="flex flex-col gap-4 pt-2">
                  {analysisState.result.weakBulletPoints.map((item, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/40 border border-[var(--border)]"
                    >
                      {/* Original */}
                      <div className="flex flex-col gap-1.5 bg-red-50/50 dark:bg-red-950/20 border border-red-200/60 dark:border-red-900/30 p-3.5 rounded-lg">
                        <span className="text-[10px] font-bold tracking-wider uppercase text-red-600 dark:text-red-400 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                          Original Bullet
                        </span>
                        <p className="text-xs text-[var(--foreground)] leading-relaxed italic">
                          &ldquo;{item.original}&rdquo;
                        </p>
                      </div>

                      {/* Suggestion */}
                      <div className="flex flex-col gap-1.5 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/30 p-3.5 rounded-lg">
                        <span className="text-[10px] font-bold tracking-wider uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Suggested Enhancement
                        </span>
                        <p className="text-xs text-[var(--foreground)] leading-relaxed font-medium">
                          &ldquo;{item.suggestion}&rdquo;
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 text-xs text-[var(--muted-foreground)]">
                  ✨ No weak bullet points detected! Your resume bullets are action-oriented and clear.
                </div>
              )}
            </div>

            {/* 4. ATS Issues Warning List */}
            {(!analysisState.result.atsFriendly ||
              analysisState.result.atsIssues.length > 0) && (
              <div className="bg-red-50/50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <span className="h-7 w-7 rounded-lg bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 flex items-center justify-center text-sm font-bold">
                    ⚠️
                  </span>
                  <div>
                    <h3 className="font-bold text-base text-red-800 dark:text-red-300">
                      ATS Formatting & Parser Warnings
                    </h3>
                    <p className="text-xs text-red-600 dark:text-red-400">
                      Fix these formatting issues to ensure automated systems process your resume accurately.
                    </p>
                  </div>
                </div>

                <ul className="flex flex-col gap-2 pt-1">
                  {analysisState.result.atsIssues.map((issue, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300 leading-relaxed bg-white/60 dark:bg-zinc-900/40 p-3 rounded-xl border border-red-100 dark:border-red-900/40"
                    >
                      <span className="text-red-500 font-bold mt-0.5">•</span>
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 5. Generate Roadmap Section */}
            <div className="bg-[var(--card)] border border-brand-200 dark:border-brand-900/40 rounded-2xl p-6 shadow-sm flex flex-col gap-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <span className="text-6xl">🗺️</span>
              </div>
              <div className="flex items-center gap-2 relative z-10">
                <span className="h-7 w-7 rounded-lg bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 flex items-center justify-center text-sm font-bold">
                  🚀
                </span>
                <div>
                  <h3 className="font-bold text-base text-[var(--foreground)]">
                    Skill Gap Roadmap
                  </h3>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Bridge your skill gaps with a customized week-by-week learning plan based on missing keywords.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-end mt-2 relative z-10">
                <div className="flex-1 w-full">
                  <label htmlFor="target-role" className="block text-xs font-semibold text-[var(--foreground)] mb-1.5">
                    Target Role for Roadmap
                  </label>
                  <select
                    id="target-role"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="w-full h-10 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="Same as analyzed role">Same as analyzed role</option>
                    <option value="SDE">Software Engineer (SDE)</option>
                    <option value="AI/ML">AI / Machine Learning Engineer</option>
                    <option value="Data Science">Data Scientist</option>
                    <option value="DevOps">DevOps Engineer</option>
                    <option value="Product Manager">Product Manager</option>
                  </select>
                </div>
                <button
                  onClick={handleGenerateRoadmap}
                  disabled={roadmapState.status === "loading"}
                  className="w-full sm:w-auto h-10 px-6 rounded-xl font-semibold text-sm bg-brand-600 hover:bg-brand-700 text-white transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
                >
                  {roadmapState.status === "loading" ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Generating...
                    </>
                  ) : (
                    "Generate Roadmap"
                  )}
                </button>
              </div>

              {roadmapState.status === "error" && (
                <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 rounded-xl mt-2 relative z-10">
                  {roadmapState.message}
                </div>
              )}

              {roadmapState.status === "success" && (
                <div className="mt-4 pt-6 border-t border-[var(--border)] relative z-10 animate-slide-up">
                  <div className="mb-4">
                    <h4 className="font-bold text-lg text-[var(--foreground)]">
                      {roadmapState.result.targetRole} Roadmap
                    </h4>
                    <p className="text-sm text-[var(--muted-foreground)] mt-1 italic">
                      &quot;{roadmapState.result.currentLevel}&quot;
                    </p>
                  </div>
                  <div className="space-y-4">
                    {roadmapState.result.weeks.map((week) => (
                      <div key={week.weekNumber} className="border border-[var(--border)] rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-900/30">
                        <div className="px-4 py-3 bg-[var(--card)] border-b border-[var(--border)] flex items-center justify-between">
                          <span className="font-semibold text-brand-600 dark:text-brand-400">
                            Week {week.weekNumber}: {week.focus}
                          </span>
                        </div>
                        <div className="p-4 space-y-4">
                          <div>
                            <h5 className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-wider mb-2">Topics</h5>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {week.topics.map((t, idx) => (
                                <li key={idx} className="flex items-start gap-2 text-sm text-[var(--foreground)]">
                                  <span className="text-emerald-500 mt-0.5 flex-shrink-0">✓</span> {t}
                                </li>
                              ))}
                            </ul>
                          </div>
                          
                          <div>
                            <h5 className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-wider mb-2">Resources</h5>
                            <div className="flex flex-col gap-2">
                              {week.resources.map((r, idx) => (
                                <a key={idx} href={r.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:underline">
                                  <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider">
                                    {r.type}
                                  </span>
                                  {r.name}
                                </a>
                              ))}
                            </div>
                          </div>

                          <div>
                            <h5 className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-wider mb-1.5">Mini-Project</h5>
                            <p className="text-sm text-[var(--foreground)] bg-white dark:bg-zinc-950 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-2xs">
                              {week.miniProject}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-6 flex justify-end">
                    <a href="/dashboard/roadmaps" className="text-sm font-semibold text-brand-600 hover:underline flex items-center gap-1">
                      View all saved roadmaps <span>→</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
