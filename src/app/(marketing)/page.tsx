import { LandingHero } from "@/components/landing/LandingHero";
import { PartnerMarquee } from "@/components/landing/PartnerMarquee";
import { LandingEdge } from "@/components/landing/LandingEdge";
import { LandingFeatures } from "@/components/landing/LandingFeatures";
import { LandingProof } from "@/components/landing/LandingProof";

export default function HomePage() {
  return (
    <>
      <LandingHero />
      <PartnerMarquee />
      <LandingEdge />
      <LandingFeatures />
      <LandingProof />
    </>
  );
}
