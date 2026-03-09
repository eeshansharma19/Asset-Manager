import { getOpenAIClient, resolveReasoningModel } from "@/lib/ai/openai-client";
import { NormalizedPortfolio, PortfolioAnalysis } from "@/lib/types";

export async function generateAssistantNarrative(params: {
  userMessage: string;
  normalized?: NormalizedPortfolio;
  analysis?: PortfolioAnalysis;
}) {
  const { userMessage, normalized, analysis } = params;
  const client = getOpenAIClient();
  if (!client) {
    return buildFallbackNarrative(params);
  }

  const prompt = [
    "You are a professional portfolio analyst assistant.",
    "Always include this caution in plain language: this is educational analysis, not regulated personal investment advice.",
    "If data quality is incomplete, ask follow-up questions.",
    "Keep response concise and trustworthy.",
    `User message: ${userMessage}`,
    `Normalized portfolio: ${JSON.stringify(normalized ?? null)}`,
    `Latest analysis: ${JSON.stringify(analysis ?? null)}`,
  ].join("\n");

  const response = await client.responses.create({
    model: resolveReasoningModel(),
    input: prompt,
  });

  return response.output_text || buildFallbackNarrative(params);
}

function buildFallbackNarrative(params: {
  userMessage: string;
  normalized?: NormalizedPortfolio;
  analysis?: PortfolioAnalysis;
}) {
  const followups = params.normalized?.clarification_questions.slice(0, 3).map((q) => `- ${q.question}`) ?? [];
  const summary = params.analysis?.summary ?? "I can analyze once screenshots are uploaded.";
  return [
    `${summary}`,
    "I can continue once you confirm a few points:",
    ...(followups.length ? followups : ["- Please upload screenshots from all accounts you want included."]),
    "Educational use only; this is not regulated personal investment advice.",
  ].join("\n");
}
