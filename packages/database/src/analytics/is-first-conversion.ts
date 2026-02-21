/**
 * @cms/database - Is First Conversion
 */

/**
 * Check if a sale event represents a first conversion for a customer
 * A first conversion is:
 * 1. The customer's first sale (sales === 0), OR
 * 2. The customer's original referral link is different from the current link
 */
export function isFirstConversion({
  customer,
  linkId,
}: {
  customer: { sales: number; linkId: string | null };
  linkId?: string;
}): boolean {
  // If this is the first sale for the customer, it's a first conversion
  if (customer.sales === 0) {
    return true;
  }

  // If customer has sales, but the original referral link is not the same as the current link
  // it is most likely a first conversion
  if (linkId && customer.linkId !== linkId) {
    return true;
  }

  return false;
}
