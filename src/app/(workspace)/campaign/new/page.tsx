import { Suspense } from "react";
import { CampaignWizard } from "@/components/campaign/CampaignWizard";
import { Loader2 } from "lucide-react";

function WizardFallback() {
  return (
    <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      Loading analysis workspace…
    </div>
  );
}

export default function NewCampaignPage() {
  return (
    <Suspense fallback={<WizardFallback />}>
      <CampaignWizard />
    </Suspense>
  );
}
