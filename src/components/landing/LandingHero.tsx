"use client";

import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { HeroVisual } from "@/components/landing/HeroVisual";
import { useAuth } from "@/components/auth/AuthProvider";
import { fadeInUp, staggerContainer } from "@/lib/motion";

const WORDS = ["Relevant", "Brand-Safe", "High-Impact"];

export function LandingHero() {
  const router = useRouter();
  const { requireAuth, checking } = useAuth();

  function handleLaunchWorkspace() {
    requireAuth(() => router.push("/campaign"));
  }

  return (
    <section className="landing-hero relative overflow-hidden pt-24 pb-16 lg:pt-32 lg:pb-24">
      <div className="landing-mesh pointer-events-none absolute inset-0" aria-hidden />

      <div className="relative mx-auto max-w-[1280px] px-5 lg:px-8">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={staggerContainer}
          className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16"
        >
          <motion.div variants={fadeInUp}>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-blue">
              Context-aware video AI · India
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.08] tracking-tight md:text-5xl lg:text-[3.25rem]">
              Smarter YouTube Ads for{" "}
              <span className="landing-typewriter inline-block min-w-[8ch] gradient-text-brand">
                {WORDS[0]}
              </span>{" "}
              Moments
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
              ASHGITA is a context-aware engine that places your ads in the most
              relevant, brand-safe, high-impact moments on YouTube — with live
              Playwright scraping, mindset scoring, and IST flight planning.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                size="lg"
                className="h-12 bg-brand-gradient px-6 text-base text-white hover:brightness-110"
                onClick={handleLaunchWorkspace}
                disabled={checking}
              >
                Launch Workspace
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>

          <motion.div variants={fadeInUp} className="relative">
            <HeroVisual />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
