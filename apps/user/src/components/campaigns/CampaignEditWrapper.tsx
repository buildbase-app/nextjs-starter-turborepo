"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { CampaignForm } from "./CampaignForm";

interface Campaign {
  id: string;
  name: string;
  subject: string;
  fromName?: string;
  replyTo?: string;
  templateId?: string;
  trackingType: string;
  scheduledAt?: string;
  status: string;
}

export function CampaignEditWrapper({ campaignId }: { campaignId: string }) {
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch(`/api/campaigns/${campaignId}`);
        const json = (await res.json()) as Campaign;
        setCampaign(json);
      } finally {
        setLoading(false);
      }
    })();
  }, [campaignId]);

  if (loading) {
    return (
      <div className="text-muted-foreground flex items-center justify-center gap-2 py-24">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading…
      </div>
    );
  }

  if (!campaign) {
    return <div className="text-muted-foreground py-24 text-center">Campaign not found.</div>;
  }

  if (!["DRAFT", "SCHEDULED"].includes(campaign.status)) {
    return (
      <div className="text-muted-foreground py-24 text-center">Only draft or scheduled campaigns can be edited.</div>
    );
  }

  return (
    <CampaignForm
      campaignId={campaignId}
      initialData={{
        name: campaign.name,
        subject: campaign.subject,
        fromName: campaign.fromName ?? "",
        replyTo: campaign.replyTo ?? "",
        templateId: campaign.templateId ?? "",
        trackingType: campaign.trackingType,
        scheduledAt: campaign.scheduledAt ? new Date(campaign.scheduledAt).toISOString().slice(0, 16) : "",
      }}
    />
  );
}
