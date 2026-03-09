import { ConsolidatedHolding } from "@/lib/types";

export interface MarketQuote {
  symbol: string;
  price?: number;
  sector?: string;
  region?: string;
  source: "live" | "demo";
}

export interface MarketDataProvider {
  providerName: string;
  mode: "live" | "demo";
  quote(symbol: string): Promise<MarketQuote | null>;
}

class DemoMarketDataProvider implements MarketDataProvider {
  providerName = "Demo Seed Market Data";
  mode = "demo" as const;

  private static DEMO: Record<string, MarketQuote> = {
    AAPL: { symbol: "AAPL", price: 196.21, sector: "Technology", region: "US", source: "demo" },
    MSFT: { symbol: "MSFT", price: 412.18, sector: "Technology", region: "US", source: "demo" },
    NVDA: { symbol: "NVDA", price: 852.42, sector: "Technology", region: "US", source: "demo" },
    VTI: { symbol: "VTI", price: 285.01, sector: "Broad Market ETF", region: "US", source: "demo" },
    TSLA: { symbol: "TSLA", price: 208.35, sector: "Automotive", region: "US", source: "demo" },
    RELIANCE: { symbol: "RELIANCE", price: 2945.8, sector: "Energy", region: "India", source: "demo" },
  };

  async quote(symbol: string): Promise<MarketQuote | null> {
    const normalized = symbol.trim().toUpperCase();
    return DemoMarketDataProvider.DEMO[normalized] ?? { symbol: normalized, source: "demo" };
  }
}

class PlaceholderLiveProvider implements MarketDataProvider {
  providerName = "Pluggable Live Provider";
  mode = "live" as const;

  async quote(symbol: string): Promise<MarketQuote | null> {
    // Hook for future provider integration.
    return { symbol: symbol.toUpperCase(), source: "live" };
  }
}

export function getMarketDataProvider() {
  const provider = process.env.MARKET_DATA_PROVIDER ?? "demo";
  if (provider === "live" && process.env.MARKET_DATA_API_KEY) {
    return new PlaceholderLiveProvider();
  }
  return new DemoMarketDataProvider();
}

export async function enrichHoldingsWithMarketData(holdings: ConsolidatedHolding[]) {
  const marketProvider = getMarketDataProvider();
  const enriched = await Promise.all(
    holdings.map(async (holding) => {
      if (!holding.ticker) {
        return { ...holding, market_source: marketProvider.providerName };
      }
      const quote = await marketProvider.quote(holding.ticker);
      const inferredValue = holding.quantity && quote?.price ? holding.quantity * quote.price : undefined;
      return {
        ...holding,
        current_value: holding.current_value ?? inferredValue,
        sector_theme: holding.sector_theme ?? quote?.sector,
        country_region: holding.country_region ?? quote?.region,
        market_source: marketProvider.providerName,
      };
    }),
  );

  return { enriched, marketProvider };
}
