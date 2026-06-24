import { CampaignHistoryDetail } from "@/components/dashboard/CampaignHistoryDetail";

export default async function CampaignHistoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CampaignHistoryDetail campaignId={id} />;
}
