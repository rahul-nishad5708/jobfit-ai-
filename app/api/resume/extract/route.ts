import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { initPdfPolyfills, repairLigatures } from "@/lib/textUtils";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const ALLOWED_EXTENSIONS = [".pdf", ".docx"];

export async function POST(req: NextRequest) {
  // Auth guard
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Failed to read uploaded data." },
      { status: 400 }
    );
  }

  const file = formData.get("file") as File | null;
  if (!file) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  // --- Validate file size ---
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      {
        error: `File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum allowed size is 5 MB.`,
      },
      { status: 413 }
    );
  }

  // --- Validate file type ---
  const fileName = file.name ?? "";
  const ext = fileName.toLowerCase().slice(fileName.lastIndexOf("."));
  const mimeOk = ALLOWED_TYPES.includes(file.type);
  const extOk = ALLOWED_EXTENSIONS.includes(ext);

  if (!mimeOk || !extOk) {
    return NextResponse.json(
      { error: "Unsupported file type. Please upload a .pdf or .docx file." },
      { status: 415 }
    );
  }

  // --- Convert to buffer ---
  let buffer: Buffer;
  try {
    const arrayBuffer = await file.arrayBuffer();
    buffer = Buffer.from(arrayBuffer);
  } catch {
    return NextResponse.json(
      { error: "Could not read file contents. The file may be corrupted." },
      { status: 422 }
    );
  }

  if (buffer.length === 0) {
    return NextResponse.json(
      { error: "The uploaded file is empty." },
      { status: 422 }
    );
  }

  // --- Extract text ---
  let extractedText = "";

  if (ext === ".pdf") {
    try {
      initPdfPolyfills();

      // unpdf wraps Mozilla's PDF.js with a serverless build that handles
      // a much wider range of font encodings than pdf-parse, including
      // LaTeX/Overleaf PDFs that use OT1 or custom CMR font tables.
      const { getDocumentProxy, extractText } = await import("unpdf");
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const { text } = await extractText(pdf, { mergePages: true });
      extractedText = repairLigatures(text?.trim() ?? "");
    } catch {
      return NextResponse.json(
        {
          error:
            "Could not parse the PDF file. It may be corrupted, password-protected, or contain only scanned images.",
        },
        { status: 422 }
      );
    }
  } else if (ext === ".docx") {
    try {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value?.trim() ?? "";
    } catch {
      return NextResponse.json(
        {
          error:
            "Could not parse the DOCX file. It may be corrupted or in an unsupported format.",
        },
        { status: 422 }
      );
    }
  }

  if (!extractedText) {
    return NextResponse.json(
      {
        error:
          "No text could be extracted from this file. It may be empty, image-only, or have no readable content.",
      },
      { status: 422 }
    );
  }

  return NextResponse.json(
    { text: extractedText, fileName },
    { status: 200 }
  );
}

// Route segment config (App Router)
// `bodyParser: false` from the old Pages Router config is not needed here —
// req.formData() in the App Router handles multipart uploads natively.
export const runtime = "nodejs";
export const maxDuration = 60;

