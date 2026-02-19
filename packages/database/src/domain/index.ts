// Export all domain service functions
export { createDomain } from "./create-domain";
export { updateDomain } from "./update-domain";
export { deleteDomain } from "./delete-domain";
export { getDomainById, getDomainBySlug, isDomainValidForWorkspace } from "./get-domain";
export { listDomains } from "./list-domains";
export { verifyDomain } from "./verify-domain";

// Export types
export type { CreateDomainInput, UpdateDomainInput, DomainWithDetails, DomainVerificationStatus } from "./types";

// Export DEFAULT_DOMAIN constant (widely needed by other packages)
export { DEFAULT_DOMAIN } from "./constants";
