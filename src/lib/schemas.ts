import { z } from "zod";

export const extractedHoldingSchema = z.object({
  asset_name: z.string().min(1),
  ticker: z.string().optional(),
  asset_class: z.string().optional(),
  quantity: z.number().nullable().optional(),
  average_cost: z.number().nullable().optional(),
  current_value: z.number().nullable().optional(),
  invested_value: z.number().nullable().optional(),
  pnl: z.number().nullable().optional(),
  account_source: z.string().optional(),
  portfolio_bucket: z.string().optional(),
  sector_theme: z.string().optional(),
  country_region: z.string().optional(),
  notes: z.string().optional(),
  extraction_confidence: z.number().min(0).max(1),
});

export const rawExtractionSchema = z.object({
  source_app: z.string().optional(),
  statement_date: z.string().optional(),
  quality_flags: z.array(z.string()).default([]),
  holdings: z.array(extractedHoldingSchema),
});

export type ExtractedHoldingInput = z.infer<typeof extractedHoldingSchema>;
export type RawExtractionInput = z.infer<typeof rawExtractionSchema>;
