import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { NormalizedPortfolio, PortfolioAnalysis } from "@/lib/types";
import { ReportDocument } from "@/lib/pdf/report-document";

export async function buildPortfolioPdf(params: {
  normalized: NormalizedPortfolio;
  analysis: PortfolioAnalysis;
}) {
  return renderToBuffer(
    React.createElement(ReportDocument, {
      normalized: params.normalized,
      analysis: params.analysis,
    }) as any,
  );
}
