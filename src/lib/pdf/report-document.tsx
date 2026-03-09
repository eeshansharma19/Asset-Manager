import React from "react";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { NormalizedPortfolio, PortfolioAnalysis } from "@/lib/types";

const styles = StyleSheet.create({
  page: {
    paddingTop: 32,
    paddingBottom: 36,
    paddingHorizontal: 34,
    fontSize: 10,
    color: "#0f172a",
  },
  cover: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    height: "100%",
  },
  brand: { fontSize: 28, fontWeight: 700, color: "#0f172a" },
  subtitle: { fontSize: 12, color: "#334155", marginTop: 8 },
  timestamp: { fontSize: 10, color: "#475569" },
  h1: { fontSize: 16, fontWeight: 700, marginBottom: 8, color: "#0f172a" },
  h2: { fontSize: 12, fontWeight: 700, marginBottom: 6, marginTop: 12, color: "#0f172a" },
  p: { lineHeight: 1.5, color: "#1e293b" },
  card: {
    backgroundColor: "#f8fafc",
    border: "1 solid #e2e8f0",
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  row: { display: "flex", flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  tiny: { color: "#475569", fontSize: 9 },
  tableHeader: {
    display: "flex",
    flexDirection: "row",
    fontSize: 9,
    backgroundColor: "#e2e8f0",
    padding: 6,
    marginTop: 6,
  },
  tableRow: {
    display: "flex",
    flexDirection: "row",
    fontSize: 9,
    padding: 6,
    borderBottom: "1 solid #e2e8f0",
  },
  colLg: { width: "34%" },
  colMd: { width: "22%" },
  colSm: { width: "22%", textAlign: "right" },
  gaugeTrack: {
    width: "100%",
    height: 8,
    borderRadius: 4,
    backgroundColor: "#e2e8f0",
    marginTop: 4,
    marginBottom: 8,
  },
  gaugeFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "#1d4ed8",
  },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 34,
    right: 34,
    fontSize: 8,
    color: "#64748b",
    textAlign: "center",
  },
});

export function ReportDocument({
  normalized,
  analysis,
}: {
  normalized: NormalizedPortfolio;
  analysis: PortfolioAnalysis;
}) {
  return (
    <Document title="Asset Manager Portfolio Report" author="Asset Manager">
      <Page size="A4" style={styles.page}>
        <View style={styles.cover}>
          <View>
            <Text style={styles.brand}>Asset Manager</Text>
            <Text style={styles.subtitle}>Conversational portfolio intelligence from your uploaded holdings</Text>
          </View>
          <View>
            <Text style={styles.h1}>Portfolio Analysis Report</Text>
            <Text style={styles.p}>{analysis.summary}</Text>
            <Text style={[styles.tiny, { marginTop: 8 }]}>Generated: {new Date(analysis.generated_at).toLocaleString()}</Text>
          </View>
          <Text style={styles.timestamp}>{analysis.educational_disclaimer}</Text>
        </View>
      </Page>

      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>Executive Summary</Text>
        <View style={styles.card}>
          <Text style={styles.p}>Total visible portfolio value: {analysis.total_visible_value.toLocaleString()}</Text>
          {analysis.coverage_notes.map((note) => (
            <Text style={styles.tiny} key={note}>
              • {note}
            </Text>
          ))}
        </View>

        {analysis.sections.map((section) => (
          <View key={section.title} style={styles.card}>
            <Text style={styles.h2}>{section.title}</Text>
            <Text style={styles.p}>{section.body}</Text>
          </View>
        ))}

        <Text style={styles.footer}>Asset Manager | Educational analysis only, not regulated investment advice.</Text>
      </Page>

      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>Holdings Snapshot</Text>
        <View style={styles.tableHeader}>
          <Text style={styles.colLg}>Holding</Text>
          <Text style={styles.colMd}>Source</Text>
          <Text style={styles.colSm}>Value</Text>
          <Text style={styles.colSm}>Confidence</Text>
        </View>
        {normalized.holdings.slice(0, 20).map((holding) => (
          <View style={styles.tableRow} key={holding.id}>
            <Text style={styles.colLg}>{holding.ticker ? `${holding.asset_name} (${holding.ticker})` : holding.asset_name}</Text>
            <Text style={styles.colMd}>{holding.account_source}</Text>
            <Text style={styles.colSm}>{(holding.current_value ?? 0).toLocaleString()}</Text>
            <Text style={styles.colSm}>{Math.round(holding.extraction_confidence * 100)}%</Text>
          </View>
        ))}

        <Text style={styles.h2}>Risk Summary</Text>
        {analysis.risk_gauges.map((gauge) => (
          <View key={gauge.label}>
            <View style={styles.row}>
              <Text>{gauge.label}</Text>
              <Text>{Math.round(gauge.score)} / 100</Text>
            </View>
            <View style={styles.gaugeTrack}>
              <View style={[styles.gaugeFill, { width: `${Math.min(100, Math.max(0, gauge.score))}%` }]} />
            </View>
          </View>
        ))}

        <Text style={styles.h2}>Limitations & Disclaimer</Text>
        <Text style={styles.p}>{analysis.educational_disclaimer}</Text>
        <Text style={styles.p}>Data quality depends on screenshot completeness and readability; verify before financial decisions.</Text>

        <Text style={styles.footer}>Asset Manager | Generated at {new Date().toLocaleString()}</Text>
      </Page>
    </Document>
  );
}
