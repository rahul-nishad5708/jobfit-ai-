"use client";

import { useState, useRef, useCallback, DragEvent, ChangeEvent } from "react";

interface Props {
  userName: string;
}

type UploadState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; text: string; fileName: string }
  | { status: "error"; message: string };

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = [".pdf", ".docx"];
const ALLOWED_MIMES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export default function ResumeAnalyzePage({ userName }: Props) {
  const [state, setState] = useState<UploadState>({ status: "idle" });
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const firstName = userName.split(" ")[0];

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
    // Reset input so same file can be re-uploaded if user clears and re-tries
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
    if (inputRef.current) inputRef.current.value = "";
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

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-8">
        {/* Page title */}
        <div className="animate-slide-up">
          <h1 className="text-3xl font-bold tracking-tight">
            Analyze Your Resume, {firstName} 👋
          </h1>
          <p className="text-[var(--muted-foreground)] mt-1">
            Upload your resume and we&apos;ll extract the text to check it parsed correctly.
          </p>
        </div>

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

        {/* --- Loading spinner --- */}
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

        {/* --- Error message --- */}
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
                  Extracted Text Preview
                </label>
                <span className="text-xs text-[var(--muted-foreground)]">
                  {state.text.length.toLocaleString()} characters
                </span>
              </div>
              <textarea
                id="extracted-text-preview"
                readOnly
                value={state.text}
                className="w-full h-96 resize-none rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] text-sm font-mono leading-relaxed p-4 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent scrollbar-thin overflow-y-auto"
                aria-label="Extracted resume text"
              />
              <p className="text-xs text-[var(--muted-foreground)]">
                This is the raw text parsed from your resume. If it looks correct, you&apos;re ready for the next step.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
