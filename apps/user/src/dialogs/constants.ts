/**
 * Dialog Keys Constants
 *
 * This file contains all dialog keys for the user app.
 * Use these constants instead of hardcoding strings to ensure type safety.
 */

import { COMMON_DIALOG_KEYS } from "@cms/dialog-manager";
import { MEDIA_LIBRARY_DIALOG_KEYS } from "@cms/dialog-manager/media-library";

/**
 * Contact dialog keys.
 */
export const CONTACT_DIALOG_KEYS = {
  ADD_CONTACT: "add-contact",
  CREATE_CONTACT_LIST: "create-contact-list",
} as const;

/**
 * User app specific dialog keys.
 */
export const USER_DIALOG_KEYS = {
  ...CONTACT_DIALOG_KEYS,
} as const;

/**
 * Type representing all user app dialog keys.
 */
export type UserDialogKey = (typeof USER_DIALOG_KEYS)[keyof typeof USER_DIALOG_KEYS];

/**
 * Combined dialog keys (common + media-library + app-specific).
 */
export const ALL_DIALOG_KEYS = {
  ...COMMON_DIALOG_KEYS,
  ...MEDIA_LIBRARY_DIALOG_KEYS,
  ...USER_DIALOG_KEYS,
} as const;

/**
 * Type representing all available dialog keys.
 */
export type AllDialogKey = (typeof ALL_DIALOG_KEYS)[keyof typeof ALL_DIALOG_KEYS];

// Re-export for convenience
export { COMMON_DIALOG_KEYS, MEDIA_LIBRARY_DIALOG_KEYS, CONTACT_DIALOG_KEYS };
