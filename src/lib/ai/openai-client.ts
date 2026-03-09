import OpenAI from "openai";

let singleton: OpenAI | null = null;

export function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  if (!singleton) {
    singleton = new OpenAI({ apiKey });
  }
  return singleton;
}

export function resolveVisionModel() {
  return process.env.OPENAI_VISION_MODEL ?? "gpt-4.1";
}

export function resolveReasoningModel() {
  return process.env.OPENAI_REASONING_MODEL ?? "gpt-4.1";
}
