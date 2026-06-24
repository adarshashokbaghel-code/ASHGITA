import { WorkspaceShell } from "@/components/dashboard/WorkspaceShell";

export default function CampaignLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
