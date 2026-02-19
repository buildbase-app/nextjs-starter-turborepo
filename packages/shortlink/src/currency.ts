/**
 * Currency conversion utilities for sale tracking.
 * Converts amounts to USD cents for consistent storage.
 */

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
 * Convert an amount from a given currency to USD cents.
 * Returns the amount in cents (integer).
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
