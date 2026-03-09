export type Role = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  timestamp: string;
}

export interface UploadedFileState {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  status: "queued" | "processing" | "processed" | "failed";
  sourceApp?: string;
  confidence?: number;
  error?: string;
}

export interface RawExtractedHolding {
  asset_name: string;
  ticker?: string;
  asset_class?: string;
  quantity?: number;
  average_cost?: number;
  current_value?: number;
  invested_value?: number;
  pnl?: number;
  account_source?: string;
  portfolio_bucket?: string;
  sector_theme?: string;
  country_region?: string;
  notes?: string;
  extraction_confidence: number;
}

export interface RawExtractionResult {
  extraction_id: string;
  source_file: string;
  source_app?: string;
  extracted_at: string;
  statement_date?: string;
  holdings: RawExtractedHolding[];
  quality_flags: string[];
}

export interface ConsolidatedHolding {
  id: string;
  asset_name: string;
  ticker?: string;
  asset_class: string;
  quantity?: number;
  average_cost?: number;
  current_value?: number;
  invested_value?: number;
  pnl?: number;
  account_source: string;
  portfolio_bucket?: string;
  sector_theme?: string;
  country_region?: string;
  notes?: string;
  extraction_confidence: number;
  duplicate_group_id: string;
}

export interface MergeAuditTrail {
  duplicate_group_id: string;
  merged_from: string[];
  reason: string;
  confidence: number;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  reason: string;
  priority: "high" | "medium" | "low";
}

export interface NormalizedPortfolio {
  session_id: string;
  generated_at: string;
  holdings: ConsolidatedHolding[];
  merge_audit: MergeAuditTrail[];
  unresolved_conflicts: string[];
  clarification_questions: ClarificationQuestion[];
  confidence_score: number;
}

export interface AnalysisBlock {
  title: string;
  body: string;
}

export interface AllocationRow {
  name: string;
  value: number;
  percent: number;
}

export interface TopHoldingRow {
  label: string;
  value: number;
}

export interface RiskGauge {
  label: string;
  score: number;
}

export interface PortfolioAnalysis {
  generated_at: string;
  educational_disclaimer: string;
  summary: string;
  total_visible_value: number;
  coverage_notes: string[];
  sections: AnalysisBlock[];
  allocations: {
    by_asset_class: AllocationRow[];
    by_sector: AllocationRow[];
    by_geography: AllocationRow[];
    by_source: AllocationRow[];
  };
  top_holdings: TopHoldingRow[];
  risk_gauges: RiskGauge[];
  next_questions: string[];
}

export interface SessionState {
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
  files: UploadedFileState[];
  rawExtractions: RawExtractionResult[];
  normalizedPortfolio?: NormalizedPortfolio;
  analysis?: PortfolioAnalysis;
  demoMode: boolean;
}

export interface ChatResponsePayload {
  session: SessionState;
  assistantMessage: ChatMessage;
}
