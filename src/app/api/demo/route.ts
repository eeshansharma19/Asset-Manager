import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { seedDemoSession } from "@/lib/demo-data";
import { getSession, updateSession } from "@/lib/server/session-store";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : randomUUID();

  getSession(sessionId);
  const session = updateSession(sessionId, (existing) => {
    seedDemoSession(existing);
    existing.messages.push({
      id: randomUUID(),
      role: "assistant",
      content:
        "Demo portfolio loaded. You can now explore charts, ask follow-up questions, and export a PDF report.",
      timestamp: new Date().toISOString(),
    });
  });

  return NextResponse.json({ session });
}
