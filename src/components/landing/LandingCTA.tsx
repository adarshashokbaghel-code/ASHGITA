import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LandingCTA() {
  return (
    <section className="relative overflow-hidden border-t border-border">
      <div className="landing-cta-mesh absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-[1280px] px-5 py-20 text-center lg:px-8 lg:py-28">
        <h2 className="text-3xl font-semibold md:text-4xl lg:text-5xl">
          Unlock the power of context
          <br />
          <span className="gradient-text-brand">for your YouTube campaigns</span>
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
          Run a full intelligence pipeline — scrape, analyse, discover inventory,
          and get IST-optimised placement recommendations in minutes.
        </p>
        <Link href="/campaign/new" className="mt-8 inline-block">
          <Button size="lg" className="h-12 bg-brand-gradient px-8 text-base text-white hover:brightness-110">
            Book a Demo
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </section>
  );
}
