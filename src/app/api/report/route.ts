import { NextRequest, NextResponse } from "next/server";
import { buildPortfolioPdf } from "@/lib/pdf/generate-report";
import { getSession } from "@/lib/server/session-store";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");

  if (!sessionId) {
    return NextResponse.json({ error: "Missing sessionId" }, { status: 400 });
  }

  const session = getSession(sessionId);
  if (!session.normalizedPortfolio || !session.analysis) {
    return NextResponse.json({ error: "No generated analysis found for this session." }, { status: 404 });
  }

  const pdf = await buildPortfolioPdf({
    normalized: session.normalizedPortfolio,
    analysis: session.analysis,
  });

  return new NextResponse(Buffer.from(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="asset-manager-report-${sessionId}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
