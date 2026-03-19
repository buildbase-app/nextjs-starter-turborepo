import { CampaignEditWrapper } from "@/components/campaigns/CampaignEditWrapper";

export default async function EditCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CampaignEditWrapper campaignId={id} />;
}
