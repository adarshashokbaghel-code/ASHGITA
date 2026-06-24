import { redirect } from "next/navigation";

export default async function CampaignResultsRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/campaign/history/${id}`);
}
