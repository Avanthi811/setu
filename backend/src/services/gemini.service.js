import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

/**
 * Builds a deterministic rule-based situation summary when Gemini is unavailable.
 */
export function buildRuleBasedSummary(snapshot) {
  const {
    criticalZones = 0,
    activeHazards = 0,
    pendingNeeds = 0,
    pendingApprovals = 0,
    activeDeliveries = 0,
  } = snapshot;

  return (
    `Situation Summary (Deterministic): ${activeHazards} active hazard(s) across ${criticalZones} high/critical zone(s). ` +
    `${pendingNeeds} need request(s) in queue, ${activeDeliveries} active delivery(ies) in transit, ` +
    `and ${pendingApprovals} high-value order(s) awaiting coordinator approval.`
  );
}

/**
 * Generates an AI situation summary using Gemini API with automatic rule-based fallback.
 * @param {object} snapshot
 */
export async function generateSituationSummary(snapshot) {
  if (!env.GEMINI_API_KEY) {
    return {
      summary: buildRuleBasedSummary(snapshot),
      provider: 'fallback',
      model: 'rule-based',
    };
  }

  const prompt =
    `You are the Setu Emergency Logistics Orchestrator. Summarize the operational situation in 2-3 concise sentences ` +
    `for a human coordinator using this JSON snapshot:\n${JSON.stringify(snapshot)}`;

  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent` +
    `?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 180 },
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const json = await res.json();
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) {
      throw new Error('Empty Gemini response');
    }

    return {
      summary: text,
      provider: 'gemini',
      model: env.GEMINI_MODEL,
    };
  } catch (err) {
    logger.warn('Gemini unavailable, using deterministic fallback', { error: err.message });
    return {
      summary: buildRuleBasedSummary(snapshot),
      provider: 'fallback',
      model: 'rule-based',
    };
  }
}
