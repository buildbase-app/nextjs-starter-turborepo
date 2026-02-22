import { customAlphabet } from "nanoid";

const ALPHANUMERIC =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const generateAlphanumeric = customAlphabet(ALPHANUMERIC);

/**
 * Generate a random key for a short link
 * @param length - Length of the key (default: 7)
 * @returns Random alphanumeric string
 */
export function generateKey(length: number = 7): string {
  return generateAlphanumeric(length);
}
