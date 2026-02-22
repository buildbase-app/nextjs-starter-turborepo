// Export all link service functions
export { createLink } from "./create-link";
export { updateLink } from "./update-link";
export { deleteLink } from "./delete-link";
export { transferLink } from "./transfer-link";
export { syncLinks } from "./sync-links";
export { getLinkById, getLinkByIdPublic, getLinkByDomainKey, getLinkByExternalId } from "./get-link";
export { listLinks, listLinksForExport } from "./list-links";

// Export types
export type { CreateLinkInput, UpdateLinkInput, ListLinksOptions, PaginatedLinks, LinkWithDetails } from "./types";
export type { TransferLinkInput } from "./transfer-link";
export type { SyncLinksInput, SyncLinksResult } from "./sync-links";

// Export cleanup functions
export { getLinksForRetentionCleanup, bulkDeleteLinks } from "./cleanup-links";

// Export only unique constants
export { MAX_TAGS_PER_LINK, DEFAULT_KEY_LENGTH, MAX_KEY_LENGTH, KEY_PATTERN, ROOT_LINK_KEY } from "./constants";
