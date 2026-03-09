import { randomUUID } from "crypto";
import {
  ClarificationQuestion,
  ConsolidatedHolding,
  MergeAuditTrail,
  NormalizedPortfolio,
  PortfolioAnalysis,
  RawExtractionResult,
} from "@/lib/types";
import { enrichHoldingsWithMarketData } from "@/lib/market-data";

function normalizeTicker(ticker?: string) {
  return ticker?.trim().toUpperCase();
}

function normalizeAssetName(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function avg(numbers: number[]) {
  if (!numbers.length) return 0;
  return numbers.reduce((a, b) => a + b, 0) / numbers.length;
}

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

export function dedupeAndNormalize(sessionId: string, extractions: RawExtractionResult[]): NormalizedPortfolio {
  const raw: ConsolidatedHolding[] = [];

  for (const extraction of extractions) {
    for (const holding of extraction.holdings) {
      raw.push({
        id: randomUUID(),
        asset_name: holding.asset_name,
        ticker: normalizeTicker(holding.ticker),
        asset_class: holding.asset_class ?? "Unknown",
        quantity: holding.quantity,
        average_cost: holding.average_cost,
        current_value: holding.current_value,
        invested_value: holding.invested_value,
        pnl: holding.pnl,
        account_source: holding.account_source ?? extraction.source_app ?? "Unknown source",
        portfolio_bucket: holding.portfolio_bucket,
        sector_theme: holding.sector_theme,
        country_region: holding.country_region,
        notes: holding.notes,
        extraction_confidence: holding.extraction_confidence,
        duplicate_group_id: randomUUID(),
      });
    }
  }

  const grouped = new Map<string, ConsolidatedHolding[]>();
  for (const holding of raw) {
    const key = `${normalizeTicker(holding.ticker) ?? ""}|${normalizeAssetName(holding.asset_name)}|${holding.account_source.toLowerCase()}`;
    const existing = grouped.get(key) ?? [];
    existing.push(holding);
    grouped.set(key, existing);
  }

  const merged: ConsolidatedHolding[] = [];
  const audit: MergeAuditTrail[] = [];
  const unresolved: string[] = [];
  const clarificationQuestions: ClarificationQuestion[] = [];

  for (const group of grouped.values()) {
    if (group.length === 1) {
      merged.push(group[0]);
      continue;
    }

    const duplicateGroupId = randomUUID();
    const acrossSources = new Set(group.map((item) => item.account_source.toLowerCase())).size > 1;

    if (acrossSources) {
      unresolved.push(`Potential overlap across multiple sources for ${group[0].asset_name}`);
      clarificationQuestions.push({
        id: randomUUID(),
        question: `I found ${group[0].asset_name} in multiple sources. Are these overlapping accounts or separate portfolios?`,
        reason: "Cross-source duplicate ambiguity",
        priority: "high",
      });
    }

    const best = {
      ...group[0],
      duplicate_group_id: duplicateGroupId,
      quantity: round2(avg(group.map((item) => item.quantity).filter((n): n is number => typeof n === "number"))),
      average_cost: round2(avg(group.map((item) => item.average_cost).filter((n): n is number => typeof n === "number"))),
      current_value: round2(avg(group.map((item) => item.current_value).filter((n): n is number => typeof n === "number"))),
      invested_value: round2(avg(group.map((item) => item.invested_value).filter((n): n is number => typeof n === "number"))),
      pnl: round2(avg(group.map((item) => item.pnl).filter((n): n is number => typeof n === "number"))),
      extraction_confidence: round2(avg(group.map((item) => item.extraction_confidence))),
      notes: acrossSources ? "Merged with caution across sources" : "Merged duplicates from same source",
    };

    merged.push(best);
    audit.push({
      duplicate_group_id: duplicateGroupId,
      merged_from: group.map((item) => item.id),
      reason: acrossSources
        ? "Possible cross-account duplicate; requires user confirmation"
        : "Same source duplicate consolidated",
      confidence: acrossSources ? 0.55 : 0.88,
    });
  }

  const lowConfidenceCount = merged.filter((holding) => holding.extraction_confidence < 0.65).length;
  if (lowConfidenceCount > 0) {
    clarificationQuestions.push({
      id: randomUUID(),
      question: "A few holdings had low extraction confidence. Can you confirm quantities and symbols for ambiguous entries?",
      reason: "Low confidence OCR/vision extraction",
      priority: "medium",
    });
  }

  clarificationQuestions.push(
    {
      id: randomUUID(),
      question: "Are there mutual funds, debt, cash, ESOPs, or other assets not visible in these screenshots?",
      reason: "Portfolio completeness check",
      priority: "medium",
    },
    {
      id: randomUUID(),
      question: "Is this analysis for short-term review or long-term planning?",
      reason: "Risk framing horizon",
      priority: "low",
    },
  );

  const confidenceScore = merged.length
    ? round2(avg(merged.map((holding) => holding.extraction_confidence)))
    : 0;

  return {
    session_id: sessionId,
    generated_at: new Date().toISOString(),
    holdings: merged,
    merge_audit: audit,
    unresolved_conflicts: unresolved,
    clarification_questions: clarificationQuestions,
    confidence_score: confidenceScore,
  };
}

function createAllocation(rows: { name: string; value: number }[]) {
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  return rows
    .filter((row) => row.value > 0)
    .map((row) => ({
      ...row,
      percent: total > 0 ? round2((row.value / total) * 100) : 0,
    }))
    .sort((a, b) => b.value - a.value);
}

export async function generatePortfolioAnalysis(normalized: NormalizedPortfolio): Promise<PortfolioAnalysis> {
  const { enriched, marketProvider } = await enrichHoldingsWithMarketData(normalized.holdings);
  const totalVisibleValue = round2(
    enriched.reduce((sum, holding) => sum + (holding.current_value ?? 0), 0),
  );

  const byClassMap = new Map<string, number>();
  const bySectorMap = new Map<string, number>();
  const byGeoMap = new Map<string, number>();
  const bySourceMap = new Map<string, number>();

  for (const holding of enriched) {
    const value = holding.current_value ?? 0;
    byClassMap.set(holding.asset_class || "Unknown", (byClassMap.get(holding.asset_class || "Unknown") ?? 0) + value);
    bySectorMap.set(holding.sector_theme || "Unclassified", (bySectorMap.get(holding.sector_theme || "Unclassified") ?? 0) + value);
    byGeoMap.set(holding.country_region || "Unknown", (byGeoMap.get(holding.country_region || "Unknown") ?? 0) + value);
    bySourceMap.set(holding.account_source, (bySourceMap.get(holding.account_source) ?? 0) + value);
  }

  const topHoldings = [...enriched]
    .map((holding) => ({
      label: holding.ticker ? `${holding.asset_name} (${holding.ticker})` : holding.asset_name,
      value: round2(holding.current_value ?? 0),
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const topWeight = totalVisibleValue > 0 && topHoldings[0] ? (topHoldings[0].value / totalVisibleValue) * 100 : 0;
  const top3Weight =
    totalVisibleValue > 0
      ? (topHoldings.slice(0, 3).reduce((sum, row) => sum + row.value, 0) / totalVisibleValue) * 100
      : 0;

  return {
    generated_at: new Date().toISOString(),
    educational_disclaimer:
      "This report is educational and analytical support only, not regulated personalized investment advice.",
    summary:
      totalVisibleValue > 0
        ? `Visible portfolio value is approximately ${totalVisibleValue.toLocaleString()}. Concentration and completeness checks are included below.`
        : "Portfolio value could not be fully inferred from the screenshots. Additional context is required.",
    total_visible_value: totalVisibleValue,
    coverage_notes: [
      `Extraction confidence score: ${Math.round(normalized.confidence_score * 100)}%`,
      `Market data source: ${marketProvider.providerName} (${marketProvider.mode.toUpperCase()})`,
      "Missing or obscured values were not assumed as certainties.",
    ],
    sections: [
      {
        title: "Portfolio Summary",
        body: "This snapshot consolidates uploaded holdings and removes likely same-account duplicates while preserving merge audit trails.",
      },
      {
        title: "Concentration Risk",
        body: `Top holding concentration is ${round2(topWeight)}%. Top 3 holdings account for ${round2(top3Weight)}% of visible value.`,
      },
      {
        title: "Diversification and Liquidity",
        body: "Assess whether non-equity assets, debt, emergency cash, and global exposure are represented. If screenshots are equity-only, risk may be understated.",
      },
      {
        title: "Macro and Drawdown Sensitivity",
        body: "High single-sector concentration can increase volatility during macro shocks. Stress-test for rates, inflation, and earnings slowdown scenarios.",
      },
      {
        title: "Rebalancing Ideas",
        body: "Consider position-size guardrails, periodic rebalancing triggers, and adding low-correlation exposures. Validate tax implications before action.",
      },
      {
        title: "Limitations",
        body: "Analysis quality depends on screenshot completeness and readability. Hidden liabilities and off-platform assets can materially change conclusions.",
      },
    ],
    allocations: {
      by_asset_class: createAllocation(Array.from(byClassMap.entries()).map(([name, value]) => ({ name, value: round2(value) }))),
      by_sector: createAllocation(Array.from(bySectorMap.entries()).map(([name, value]) => ({ name, value: round2(value) }))),
      by_geography: createAllocation(Array.from(byGeoMap.entries()).map(([name, value]) => ({ name, value: round2(value) }))),
      by_source: createAllocation(Array.from(bySourceMap.entries()).map(([name, value]) => ({ name, value: round2(value) }))),
    },
    top_holdings: topHoldings,
    risk_gauges: [
      { label: "Concentration", score: Math.min(100, round2(top3Weight * 1.2)) },
      { label: "Data Completeness", score: Math.max(10, round2(normalized.confidence_score * 100)) },
      { label: "Diversification", score: Math.max(10, 100 - Math.min(90, round2(top3Weight))) },
      { label: "Liquidity Mix", score: 58 },
    ],
    next_questions: normalized.clarification_questions.map((item) => item.question).slice(0, 6),
  };
}
