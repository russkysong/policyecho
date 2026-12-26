/**
 * Predicted "not-yet" echoes — governance trends other countries have codified
 * that Korea hasn't yet, but likely will. These are FORECASTS, not confirmed law.
 *
 * Source of truth: data/predicted-patterns.json, imported here so the 25-record set ships as a static module (no runtime fetch).
 */
import predictedPatternsJson from '@/data/predicted-patterns.json';

export type PredictedLikelihood = 'very high' | 'high' | 'medium';

export interface PredictedPrediction {
  likelihood: PredictedLikelihood;
  rationale: string;
  expectedVector: string;
  watchSignals: string[];
  estimatedWindow: string;
}

export interface PredictedPattern {
  id: string;
  topic: string;
  status: 'predicted';
  echoCategory: string;
  globalTrend: string;
  globalEvidence: string[];
  echoOrigin: string[];
  defactoAdoption: string;
  defactoEvidence: string[];
  domesticGapText: string;
  domesticGapEvidence: string[];
  prediction: PredictedPrediction;
}

export const predictedPatterns: PredictedPattern[] = predictedPatternsJson as PredictedPattern[];

/** Rank for likelihood sorting — very high first. */
export const LIKELIHOOD_RANK: Record<PredictedLikelihood, number> = {
  'very high': 0,
  high: 1,
  medium: 2,
};

/**
 * Category labels for the predicted set. The prediction JSON uses a mix of the
 * standard echo-category ids and forecast-specific ones (regulatory-emulation,
 * standard-adoption), so this map is self-contained rather than importing
 * ECHO_CATEGORIES.
 */
export const PREDICTED_CATEGORY_LABELS: Record<string, { en: string; ko: string }> = {
  ai: { en: 'AI & Digital', ko: 'AI·디지털' },
  finance: { en: 'Finance', ko: '금융' },
  esg: { en: 'ESG & Disclosure', ko: 'ESG·공시' },
  'digital-id': { en: 'Digital ID / DPI', ko: '디지털 신원·DPI' },
  'regulatory-emulation': { en: 'Regulatory Emulation', ko: '규제 모방' },
  'standard-adoption': { en: 'Standard Adoption', ko: '표준 채택' },
};

export function predictedCategoryLabel(id: string, isEnglish: boolean): string {
  const c = PREDICTED_CATEGORY_LABELS[id];
  return c ? (isEnglish ? c.en : c.ko) : id;
}
