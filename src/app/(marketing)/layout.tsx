import { Suspense } from "react";
import { MarketingHeader } from "@/components/landing/MarketingHeader";
import { MarketingFooter } from "@/components/landing/MarketingFooter";
import { AuthProvider } from "@/components/auth/AuthProvider";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <AuthProvider>
        <MarketingHeader />
        <main id="main-content">{children}</main>
        <MarketingFooter />
      </AuthProvider>
    </Suspense>
  );
}
