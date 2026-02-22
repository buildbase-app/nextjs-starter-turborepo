"use client";

import { useCallback } from "react";
import { useDomains } from "@/hooks/use-domains";
import type { IDomain } from "@/services/domain";

const DEFAULT_DOMAIN = "mtiny.link";

interface DomainSelectorProps {
  value: string;
  onChange: (domain: string) => void;
  className?: string;
}

/**
 * Select element for choosing a domain when creating a link.
 * Shows "mtiny.link" as the default option, followed by verified custom domains.
 */
export function DomainSelector({ value, onChange, className }: DomainSelectorProps) {
  const { data: domains, isLoading } = useDomains();

  const verifiedDomains = (domains ?? []).filter((domain: IDomain) => domain.verified && !domain.archived);

  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      onChange(event.target.value);
    },
    [onChange]
  );

  return (
    <select
      value={value}
      onChange={handleChange}
      disabled={isLoading}
      className={`border-input bg-background focus:ring-primary rounded-md border px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 ${className ?? ""}`}
    >
      <option value={DEFAULT_DOMAIN}>{DEFAULT_DOMAIN}</option>
      {verifiedDomains.map((domain: IDomain) => (
        <option key={domain.id} value={domain.slug}>
          {domain.slug}
        </option>
      ))}
    </select>
  );
}
