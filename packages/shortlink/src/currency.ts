/**
 * Currency conversion utilities for sale tracking.
 * Converts amounts to USD cents for consistent storage.
 */

// Zero-decimal currencies (amounts are already in smallest unit, no cents)
const ZERO_DECIMAL_CURRENCIES = [
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "JPY",
  "KMF",
  "KRW",
  "MGA",
  "PYG",
  "RWF",
  "UGX",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
];

// Static fallback rates (used when cache is unavailable)
const CURRENCY_RATES: Record<string, number> = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  CAD: 0.74,
  AUD: 0.65,
  JPY: 0.0067,
  CNY: 0.14,
  INR: 0.012,
  BRL: 0.2,
  MXN: 0.058,
  KRW: 0.00075,
  SGD: 0.74,
  HKD: 0.13,
  SEK: 0.095,
  NOK: 0.092,
  DKK: 0.145,
  CHF: 1.13,
  NZD: 0.61,
  PLN: 0.25,
  CZK: 0.044,
  TRY: 0.031,
  ZAR: 0.055,
  THB: 0.028,
  TWD: 0.031,
  PHP: 0.018,
  IDR: 0.000063,
  MYR: 0.22,
  VND: 0.00004,
  AED: 0.27,
  SAR: 0.27,
  ILS: 0.27,
};

/**
 * Check if a currency is a zero-decimal currency
 */
export function isZeroDecimalCurrency(currency: string): boolean {
  return ZERO_DECIMAL_CURRENCIES.includes(currency.toUpperCase());
}

/**
 * Convert an amount from a given currency to USD cents.
 * Returns the amount in cents (integer).
 * @deprecated Use convertCurrency instead for better FX rate support
 */
export function convertToCents(amount: number, currency: string): number {
  const upper = currency.toUpperCase();
  const rate = CURRENCY_RATES[upper];
  if (!rate) {
    throw new Error(`Unsupported currency: ${currency}`);
  }
  return Math.round(amount * rate * 100);
}

/**
 * Convert an amount from USD cents to a display amount in the target currency.
 */
export function convertFromCents(cents: number, currency: string): number {
  const upper = currency.toUpperCase();
  const rate = CURRENCY_RATES[upper];
  if (!rate) {
    throw new Error(`Unsupported currency: ${currency}`);
  }
  return Math.round((cents / (rate * 100)) * 100) / 100;
}

/**
 * Get the list of supported currency codes.
 */
export function getSupportedCurrencies(): string[] {
  return Object.keys(CURRENCY_RATES);
}

/**
 * Check if a currency is supported.
 */
export function isSupportedCurrency(currency: string): boolean {
  return currency.toUpperCase() in CURRENCY_RATES;
}

/**
 * Convert currency to USD cents using FX rates from cache or fallback to static rates.
 * Similar to dub's convertCurrency function.
 *
 * @param currency - ISO 4217 currency code
 * @param amount - Amount in the source currency (in cents for zero-decimal currencies, in smallest unit otherwise)
 * @param cacheService - Optional cache service to fetch FX rates from
 * @returns Object with converted currency ("usd") and amount in USD cents
 */
export async function convertCurrency({
  currency,
  amount,
  cacheService,
}: {
  currency: string;
  amount: number;
  cacheService?: {
    get<T>(key: string): Promise<{ data: T | null; cached: boolean }>;
  };
}): Promise<{ currency: string; amount: number }> {
  const currencyCode = currency.toUpperCase();

  // If already USD, return as-is
  if (currencyCode === "USD") {
    return { currency: "usd", amount: Math.round(amount) };
  }

  let fxRate: number | null = null;

  // Try to get FX rate from cache first
  if (cacheService) {
    try {
      const cachedRate = await cacheService.get<number>(`fxRate:usd:${currencyCode}`);
      if (cachedRate.data !== null) {
        fxRate = cachedRate.data;
      }
    } catch (error) {
      // Cache failure is non-fatal, fall back to static rates
      console.warn(`Failed to fetch FX rate from cache for ${currencyCode}:`, error);
    }
  }

  // Fall back to static rates if cache doesn't have the rate
  if (fxRate === null) {
    const staticRate = CURRENCY_RATES[currencyCode];
    if (staticRate !== undefined) {
      fxRate = staticRate;
    } else {
      // If currency is not supported, return original amount
      return { currency, amount: Math.round(amount) };
    }
  }

  // Convert amount to USD based on the FX rate
  // For zero-decimal currencies, the amount is already in the smallest unit
  // For other currencies, we need to divide by the rate to get USD
  let convertedAmount = amount / fxRate;

  // If the currency is a zero-decimal currency, we need to multiply the converted amount by 100
  // because zero-decimal currencies are already in smallest unit, but USD needs cents
  if (isZeroDecimalCurrency(currencyCode)) {
    convertedAmount = convertedAmount * 100;
  }

  return {
    currency: "usd",
    // Round the final converted amount to 0 decimal places (USD in cents)
    amount: Math.round(convertedAmount),
  };
}
