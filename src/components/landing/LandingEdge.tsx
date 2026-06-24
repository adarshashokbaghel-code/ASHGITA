"use client";

import { motion } from "framer-motion";
import { Eye, ShieldCheck, Zap } from "lucide-react";
import { fadeInUp, staggerContainer, viewportOnce } from "@/lib/motion";

const PILLARS = [
  {
    icon: Eye,
    title: "Visual Relevancy",
    desc: "Prevents ads from appearing in mismatched environments — only content that aligns with your product purpose.",
  },
  {
    icon: ShieldCheck,
    title: "Zero Ad Spend Waste",
    desc: "Pay for attention that matters. Filters low-quality, synthetic, and irrelevant inventory before you buy.",
  },
  {
    icon: Zap,
    title: "High-Value Engagement",
    desc: "Pinpoint relevancy and deeper resonance — driving more time on site and stronger brand recall.",
  },
];

export function LandingEdge() {
  return (
    <section id="edge" className="scroll-mt-24 px-5 py-20 lg:px-8 lg:py-28">
      <div className="mx-auto max-w-[1280px]">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          variants={staggerContainer}
        >
          <motion.p variants={fadeInUp} className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-blue">
            Inside ASHGITA
          </motion.p>
          <motion.h2
            variants={fadeInUp}
            className="mt-3 max-w-2xl text-3xl font-semibold leading-tight md:text-4xl"
          >
            AI-powered contextual targeting for YouTube
          </motion.h2>
          <motion.p variants={fadeInUp} className="mt-3 max-w-xl text-muted-foreground">
            Stop buying demographics. Start aligning with viewer mindsets.
          </motion.p>

          <div className="mt-14 grid gap-px border border-border bg-border md:grid-cols-3">
            {PILLARS.map((p) => (
              <motion.div
                key={p.title}
                variants={fadeInUp}
                className="group bg-card p-6 transition-colors hover:bg-panel lg:p-8"
              >
                <div className="flex h-11 w-11 items-center justify-center border border-brand-blue/20 bg-brand-blue/5">
                  <p.icon className="h-5 w-5 text-brand-blue" />
                </div>
                <h3 className="mt-5 text-lg font-semibold">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
