import { NormalizedPortfolio, PortfolioAnalysis, SessionState } from "@/lib/types";

export function getDemoSeed(sessionId: string): { normalized: NormalizedPortfolio; analysis: PortfolioAnalysis } {
  const normalized: NormalizedPortfolio = {
    session_id: sessionId,
    generated_at: new Date().toISOString(),
    confidence_score: 0.89,
    unresolved_conflicts: ["Possible overlap between Zerodha and Groww screenshots for NIFTY ETF"],
    merge_audit: [
      {
        duplicate_group_id: "dg-1",
        merged_from: ["h1", "h2"],
        reason: "Same source duplicate detected by symbol+account",
        confidence: 0.9,
      },
    ],
    clarification_questions: [
      {
        id: "q1",
        question: "Are Zerodha and Groww screenshots from overlapping accounts or separate portfolios?",
        reason: "Cross-source overlap uncertainty",
        priority: "high",
      },
      {
        id: "q2",
        question: "Are debt, cash, EPF, or real-estate holdings intentionally excluded?",
        reason: "Completeness",
        priority: "medium",
      },
    ],
    holdings: [
      {
        id: "h1",
        asset_name: "Apple Inc",
        ticker: "AAPL",
        asset_class: "Equity",
        quantity: 16,
        current_value: 3139,
        invested_value: 2680,
        pnl: 459,
        account_source: "Interactive Brokers",
        sector_theme: "Technology",
        country_region: "US",
        extraction_confidence: 0.92,
        duplicate_group_id: "dg-1",
      },
      {
        id: "h2",
        asset_name: "Vanguard Total Stock Market ETF",
        ticker: "VTI",
        asset_class: "ETF",
        quantity: 24,
        current_value: 6840,
        invested_value: 5980,
        pnl: 860,
        account_source: "Interactive Brokers",
        sector_theme: "Broad Market ETF",
        country_region: "US",
        extraction_confidence: 0.9,
        duplicate_group_id: "dg-2",
      },
      {
        id: "h3",
        asset_name: "Reliance Industries",
        ticker: "RELIANCE",
        asset_class: "Equity",
        quantity: 22,
        current_value: 64807,
        invested_value: 58100,
        pnl: 6707,
        account_source: "Zerodha",
        sector_theme: "Energy",
        country_region: "India",
        extraction_confidence: 0.87,
        duplicate_group_id: "dg-3",
      },
      {
        id: "h4",
        asset_name: "Nifty 50 ETF",
        ticker: "NIFTYBEES",
        asset_class: "ETF",
        quantity: 120,
        current_value: 29340,
        invested_value: 26100,
        pnl: 3240,
        account_source: "Groww",
        sector_theme: "Broad Market ETF",
        country_region: "India",
        extraction_confidence: 0.85,
        duplicate_group_id: "dg-4",
      },
    ],
  };

  const analysis: PortfolioAnalysis = {
    generated_at: new Date().toISOString(),
    educational_disclaimer:
      "This output is educational portfolio analysis only, not regulated or personalized investment advice.",
    summary: "Demo portfolio shows equity-heavy exposure with strong concentration in technology and India large-cap names.",
    total_visible_value: 104126,
    coverage_notes: [
      "Demo data mode is ON. Replace with live screenshots for real analysis.",
      "Some cross-account overlap assumptions remain unresolved.",
    ],
    sections: [
      { title: "Portfolio Summary", body: "Consolidated multi-source holdings with approximate deduplication checks." },
      { title: "Concentration Risk", body: "Top 3 holdings exceed 75% of visible value; concentration risk is elevated." },
      { title: "Diversification", body: "Portfolio lacks visible debt/cash ballast, increasing drawdown sensitivity." },
      { title: "Liquidity", body: "Large-cap assets appear liquid, but stress liquidity can change during broad selloffs." },
      { title: "Macro Dependencies", body: "Growth and cyclical factors dominate; rate shocks and earnings slowdowns are key risks." },
      { title: "Next Steps", body: "Confirm overlap, include liabilities and cash buckets, and define risk budget before action." },
    ],
    allocations: {
      by_asset_class: [
        { name: "Equity", value: 67946, percent: 65.25 },
        { name: "ETF", value: 36180, percent: 34.75 },
      ],
      by_sector: [
        { name: "Technology", value: 3139, percent: 3.01 },
        { name: "Broad Market ETF", value: 36180, percent: 34.75 },
        { name: "Energy", value: 64807, percent: 62.24 },
      ],
      by_geography: [
        { name: "India", value: 94147, percent: 90.42 },
        { name: "US", value: 9979, percent: 9.58 },
      ],
      by_source: [
        { name: "Interactive Brokers", value: 9979, percent: 9.58 },
        { name: "Zerodha", value: 64807, percent: 62.24 },
        { name: "Groww", value: 29340, percent: 28.18 },
      ],
    },
    top_holdings: [
      { label: "Reliance Industries (RELIANCE)", value: 64807 },
      { label: "Nifty 50 ETF (NIFTYBEES)", value: 29340 },
      { label: "Vanguard Total Stock Market ETF (VTI)", value: 6840 },
      { label: "Apple Inc (AAPL)", value: 3139 },
    ],
    risk_gauges: [
      { label: "Concentration", score: 84 },
      { label: "Data Completeness", score: 72 },
      { label: "Diversification", score: 44 },
      { label: "Liquidity Mix", score: 63 },
    ],
    next_questions: [
      "Is this portfolio intended for long-term compounding or near-term withdrawals?",
      "Are debt funds, bonds, or emergency cash parked elsewhere?",
      "Should we optimize for lower volatility or higher growth?",
    ],
  };

  return { normalized, analysis };
}

export function seedDemoSession(session: SessionState) {
  const demo = getDemoSeed(session.sessionId);
  session.demoMode = true;
  session.normalizedPortfolio = demo.normalized;
  session.analysis = demo.analysis;
}
