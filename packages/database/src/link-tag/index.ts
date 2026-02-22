// Export all link tag service functions
export { createLinkTag } from "./create-link-tag";
export { updateLinkTag } from "./update-link-tag";
export { deleteLinkTag } from "./delete-link-tag";
export { getLinkTagById } from "./get-link-tag";
export { listLinkTags } from "./list-link-tags";

// Export types
export type {
  CreateLinkTagInput,
  UpdateLinkTagInput,
  ListLinkTagsOptions,
  PaginatedLinkTags,
  LinkTagWithDetails,
} from "./types";

// Constants are not exported to avoid conflicts - import directly from "./constants" if needed
