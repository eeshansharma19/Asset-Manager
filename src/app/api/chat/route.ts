import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { extractFromImage } from "@/lib/ai/extraction";
import { generateAssistantNarrative } from "@/lib/ai/assistant";
import { dedupeAndNormalize, generatePortfolioAnalysis } from "@/lib/portfolio";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { getSession, updateSession } from "@/lib/server/session-store";
import { ChatMessage, UploadedFileState } from "@/lib/types";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_FILES = 10;

function safeError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rate = checkRateLimit(ip);
  if (!rate.ok) {
    return NextResponse.json(
      { error: "Too many requests. Please retry shortly." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)) } },
    );
  }

  const formData = await request.formData();
  const sessionId = String(formData.get("sessionId") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const files = formData.getAll("files").filter((value): value is File => value instanceof File);

  if (!sessionId) {
    return safeError("Missing sessionId");
  }

  if (!message && files.length === 0) {
    return safeError("Please send a message or upload at least one image.");
  }

  if (files.length > MAX_FILES) {
    return safeError(`Maximum ${MAX_FILES} files are allowed per request.`);
  }

  const fileErrors: string[] = [];
  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      fileErrors.push(`${file.name}: only image files are accepted`);
    }
    if (file.size > MAX_FILE_SIZE) {
      fileErrors.push(`${file.name}: file exceeds 8MB limit`);
    }
  }

  if (fileErrors.length) {
    return safeError(fileErrors.join("; "));
  }

  const userMessage: ChatMessage = {
    id: randomUUID(),
    role: "user",
    content: message || `Uploaded ${files.length} screenshot(s) for extraction.`,
    timestamp: new Date().toISOString(),
  };

  updateSession(sessionId, (session) => {
    session.messages.push(userMessage);
  });

  let extractedCount = 0;
  const uploadedState: UploadedFileState[] = files.map((file) => ({
    id: randomUUID(),
    name: file.name,
    size: file.size,
    mimeType: file.type,
    status: "processing",
  }));

  updateSession(sessionId, (session) => {
    session.files.push(...uploadedState);
  });

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const state = uploadedState[index];

    try {
      const extraction = await extractFromImage(file);
      updateSession(sessionId, (session) => {
        session.rawExtractions.push(extraction);
        const fileRef = session.files.find((item) => item.id === state.id);
        if (fileRef) {
          fileRef.status = "processed";
          fileRef.sourceApp = extraction.source_app;
          fileRef.confidence = extraction.holdings.length
            ? extraction.holdings.reduce((sum, item) => sum + item.extraction_confidence, 0) / extraction.holdings.length
            : 0;
        }
      });
      extractedCount += 1;
    } catch {
      updateSession(sessionId, (session) => {
        const fileRef = session.files.find((item) => item.id === state.id);
        if (fileRef) {
          fileRef.status = "failed";
          fileRef.error = "Failed to parse screenshot";
        }
      });
    }
  }

  const session = getSession(sessionId);
  const normalized = dedupeAndNormalize(sessionId, session.rawExtractions);
  const analysis = await generatePortfolioAnalysis(normalized);

  const assistantNarrative = await generateAssistantNarrative({
    userMessage: message,
    normalized,
    analysis,
  });

  const assistantMessage: ChatMessage = {
    id: randomUUID(),
    role: "assistant",
    content:
      extractedCount > 0
        ? `${assistantNarrative}\n\nProcessed ${extractedCount} screenshot(s) in this step.`
        : assistantNarrative,
    timestamp: new Date().toISOString(),
  };

  const updated = updateSession(sessionId, (next) => {
    next.normalizedPortfolio = normalized;
    next.analysis = analysis;
    next.messages.push(assistantMessage);
  });

  return NextResponse.json({
    session: updated,
    assistantMessage,
  });
}
