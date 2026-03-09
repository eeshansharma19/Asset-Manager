import { randomUUID } from "crypto";
import { getOpenAIClient, resolveVisionModel } from "@/lib/ai/openai-client";
import { rawExtractionSchema } from "@/lib/schemas";
import { RawExtractionResult } from "@/lib/types";

const EXTRACTION_PROMPT = `You extract portfolio holdings from investment screenshots.
Return strict JSON only.
Include holdings with best-effort fields:
asset_name, ticker, asset_class, quantity, average_cost, current_value, invested_value, pnl,
account_source, portfolio_bucket, sector_theme, country_region, notes, extraction_confidence.
When uncertain, lower extraction_confidence and add quality_flags.`;

function parseJsonSafely(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function extractFromImage(file: File): Promise<RawExtractionResult> {
  const arrayBuffer = await file.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  const client = getOpenAIClient();

  if (!client) {
    return {
      extraction_id: randomUUID(),
      source_file: file.name,
      extracted_at: new Date().toISOString(),
      source_app: "Demo App",
      quality_flags: ["OPENAI_API_KEY missing; demo extraction used"],
      holdings: [
        {
          asset_name: "Apple Inc",
          ticker: "AAPL",
          asset_class: "Equity",
          quantity: 12,
          current_value: 2354.52,
          invested_value: 2100,
          pnl: 254.52,
          account_source: "Demo Brokerage",
          sector_theme: "Technology",
          country_region: "US",
          extraction_confidence: 0.72,
          notes: "Demo fallback extraction",
        },
      ],
    };
  }

  const response = await client.responses.create({
    model: resolveVisionModel(),
    input: [
      {
        role: "system",
        content: [{ type: "input_text", text: EXTRACTION_PROMPT }],
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: "Extract holdings from this portfolio screenshot.",
          },
          {
            type: "input_image",
            image_url: `data:${file.type};base64,${base64}`,
            detail: "auto",
          },
        ],
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "portfolio_extraction",
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            source_app: { type: "string" },
            statement_date: { type: "string" },
            quality_flags: {
              type: "array",
              items: { type: "string" },
            },
            holdings: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  asset_name: { type: "string" },
                  ticker: { type: "string" },
                  asset_class: { type: "string" },
                  quantity: { type: "number" },
                  average_cost: { type: "number" },
                  current_value: { type: "number" },
                  invested_value: { type: "number" },
                  pnl: { type: "number" },
                  account_source: { type: "string" },
                  portfolio_bucket: { type: "string" },
                  sector_theme: { type: "string" },
                  country_region: { type: "string" },
                  notes: { type: "string" },
                  extraction_confidence: { type: "number" },
                },
                required: ["asset_name", "extraction_confidence"],
              },
            },
          },
          required: ["holdings", "quality_flags"],
        },
        strict: true,
      },
    },
  });

  const content = response.output_text || "{}";
  const parsed = parseJsonSafely(content);
  const safe = rawExtractionSchema.parse(parsed ?? { holdings: [], quality_flags: ["Invalid JSON from model"] });

  return {
    extraction_id: randomUUID(),
    source_file: file.name,
    source_app: safe.source_app,
    extracted_at: new Date().toISOString(),
    statement_date: safe.statement_date,
    quality_flags: safe.quality_flags,
    holdings: safe.holdings.map((holding) => ({
      ...holding,
      quantity: holding.quantity ?? undefined,
      average_cost: holding.average_cost ?? undefined,
      current_value: holding.current_value ?? undefined,
      invested_value: holding.invested_value ?? undefined,
      pnl: holding.pnl ?? undefined,
    })),
  };
}
