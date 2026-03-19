import { Suspense } from "react";
import { CampaignForm } from "@/components/campaigns/CampaignForm";

export default function NewCampaignPage() {
  return (
    <Suspense>
      <CampaignForm />
    </Suspense>
  );
}
