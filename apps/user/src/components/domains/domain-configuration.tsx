"use client";

import { useState, useCallback } from "react";

interface DomainConfigurationProps {
  slug: string;
}

/**
 * Determine whether a domain slug is an apex domain (no subdomain).
 * e.g. "example.com" -> true, "links.example.com" -> false
 */
function isApexDomain(slug: string): boolean {
  return slug.split(".").length === 2;
}

const DNS_A_RECORD_VALUE = "76.76.21.21";
const DNS_CNAME_VALUE = "cname.vercel-dns.com";

/**
 * Shows DNS setup instructions for a domain that is not yet verified.
 * Apex domains get A record instructions; subdomains get CNAME instructions.
 */
export function DomainConfiguration({ slug }: DomainConfigurationProps) {
  const apex = isApexDomain(slug);
  const dnsType = apex ? "A" : "CNAME";
  const dnsName = apex ? "@" : (slug.split(".")[0] ?? slug);
  const dnsValue = apex ? DNS_A_RECORD_VALUE : DNS_CNAME_VALUE;

  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = useCallback(async (value: string, field: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }, []);

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
      <h4 className="mb-2 text-sm font-semibold text-amber-900">DNS Configuration Required</h4>
      <p className="mb-4 text-sm text-amber-800">
        {apex
          ? `Add the following A record to your DNS provider for "${slug}":`
          : `Add the following CNAME record to your DNS provider for "${slug}":`}
      </p>

      <div className="overflow-hidden rounded-md border border-amber-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-amber-100 bg-amber-50/50">
              <th className="px-4 py-2 font-medium text-amber-900">Type</th>
              <th className="px-4 py-2 font-medium text-amber-900">Name</th>
              <th className="px-4 py-2 font-medium text-amber-900">Value</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="px-4 py-3 font-mono text-sm text-gray-700">{dnsType}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <code className="rounded bg-gray-100 px-2 py-0.5 text-sm text-gray-800">{dnsName}</code>
                  <button
                    type="button"
                    onClick={() => handleCopy(dnsName, "name")}
                    className="rounded px-2 py-1 text-xs text-amber-700 transition-colors hover:bg-amber-100"
                  >
                    {copiedField === "name" ? "Copied" : "Copy"}
                  </button>
                </div>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <code className="rounded bg-gray-100 px-2 py-0.5 text-sm text-gray-800">{dnsValue}</code>
                  <button
                    type="button"
                    onClick={() => handleCopy(dnsValue, "value")}
                    className="rounded px-2 py-1 text-xs text-amber-700 transition-colors hover:bg-amber-100"
                  >
                    {copiedField === "value" ? "Copied" : "Copy"}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-amber-700">
        DNS changes can take up to 24-48 hours to propagate. After updating your DNS records, click the "Verify" button
        to check the configuration.
      </p>
    </div>
  );
}
