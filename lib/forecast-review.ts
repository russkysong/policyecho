/**
 * Editorial check of each forecast against the site's own record and, where the
 * record is silent, against published Korean law (December 2026).
 * Home shows only `passed`. A forecast with no entry here counts as unreviewed.
 */
export type ForecastReview = 'passed' | 'contradicted' | 'adopted' | 'unsupported';

export const FORECAST_REVIEW: Record<string, ForecastReview> = {
  'pred-stablecoin-framework': 'passed',
  'pred-esg-supply-chain': 'passed',
  'pred-digital-product-passport': 'passed',
  'pred-cbam': 'passed',
  'pred-platform-work': 'passed',
  'pred-who-ihr': 'passed',
  'pred-cyber-resilience': 'passed',

  'pred-digital-id-wallet': 'contradicted',
  'pred-algorithmic-transparency': 'contradicted',
  'pred-open-banking-psd3': 'contradicted',
  'pred-cbdc-cross-border': 'contradicted',
  'pred-greenwashing-regulation': 'contradicted',
  'pred-ai-training-transparency': 'contradicted',
  'pred-tnfd': 'contradicted',
  'pred-age-verification': 'contradicted',
  'pred-ai-liability': 'contradicted',
  'pred-automated-decision-optout': 'contradicted',

  'pred-ai-content-labeling': 'adopted',
  'pred-ai-medical-device': 'adopted',
  'pred-ai-safety-redteaming': 'adopted',
  'pred-crypto-tax-carf': 'adopted',
  'pred-tokenized-securities': 'adopted',
  'pred-quantum-safe-crypto': 'adopted',

  'pred-biometric-kyc': 'unsupported',
  'pred-ai-training-optout': 'unsupported',
  'pred-defi-regulation': 'unsupported',
  'pred-defi-kyc-aml': 'unsupported',
  'pred-digital-inheritance': 'unsupported',
  'pred-ai-workplace-surveillance': 'unsupported',
  'pred-digital-euro-won-interop': 'unsupported',
  'pred-neurorights': 'unsupported',
};

export function passedForecasts<T extends { id: string }>(forecasts: T[]): T[] {
  return forecasts.filter((f) => FORECAST_REVIEW[f.id] === 'passed');
}
