export interface RegisteredDomainDetails {
  id: string;
  domain: string;
  isDefault: boolean;
  isBlocked: boolean;
  reservedKeys: string[];
  blockedKeys: string[];
  premiumKeys: string[];
  allowedKeyPrefixes: string[];
  blockedExtensions: string[];
}
