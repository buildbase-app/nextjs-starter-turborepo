export interface TestVariant {
  url: string;
  percentage: number;
}

/**
 * Deterministically select a variant based on identity hash.
 * Converts first 8 chars of hex hash to a number [0, 100),
 * then walks the percentage ranges to find the matching variant.
 *
 * This ensures the same visitor always sees the same variant.
 */
export function selectVariant(variants: TestVariant[], identityHash: string): TestVariant | null {
  if (!variants.length) return null;

  const hashNum = parseInt(identityHash.slice(0, 8), 16);
  const bucket = hashNum % 100;

  let cumulative = 0;
  for (const variant of variants) {
    cumulative += variant.percentage;
    if (bucket < cumulative) return variant;
  }

  // Fallback to last variant (handles rounding edge case)
  return variants[variants.length - 1] ?? null;
}
