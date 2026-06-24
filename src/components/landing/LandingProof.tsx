"use client";

import { motion } from "framer-motion";
import { fadeInUp, staggerContainer, viewportOnce } from "@/lib/motion";

const TABS = [
  {
    id: "context",
    label: "Real Context",
    title: "Context is everything",
    desc: "Beyond pixels and metadata, ASHGITA understands the story arc to place your brand in its natural habitat on YouTube.",
  },
  {
    id: "safety",
    label: "Safety Standard",
    title: "Trusted placements",
    desc: "GARM-aligned filtering and real-time moderation keep your campaigns away from harmful or off-brand environments.",
  },
  {
    id: "results",
    label: "Driven Results",
    title: "Measurable outcomes",
    desc: "Mindset scores, IST scheduling, and placement rationale — every decision backed by structured intelligence.",
  },
  {
    id: "targeting",
    label: "Smart Targeting",
    title: "India-first precision",
    desc: "INR budgets, region IN inventory, and IST dayparts optimised for how India watches YouTube.",
  },
];

const CASE_STUDIES = [
  { brand: "Ed-Tech", metric: "25%", label: "decrease in bounce rate" },
  { brand: "Consumer Electronics", metric: "54%", label: "increase in 30s VTR" },
  { brand: "Test Prep", metric: "3×", label: "CTR vs benchmark" },
];

export function LandingProof() {
  return (
    <section className="px-5 py-20 lg:px-8 lg:py-28">
      <div className="mx-auto max-w-[1280px]">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          variants={staggerContainer}
        >
          <motion.div variants={fadeInUp} className="text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-blue">
              Why we exist
            </p>
            <h2 className="mt-3 text-3xl font-semibold md:text-4xl">
              Precise targeting. Trusted placements. Better outcomes.
            </h2>
          </motion.div>

          <motion.div
            variants={fadeInUp}
            className="mt-12 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-4"
          >
            {TABS.map((t) => (
              <div key={t.id} className="bg-card p-5 lg:p-6">
                <p className="font-mono text-[10px] uppercase tracking-wider text-brand-red">
                  {t.label}
                </p>
                <h3 className="mt-2 font-semibold">{t.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.desc}</p>
              </div>
            ))}
          </motion.div>

          <motion.div variants={fadeInUp} className="mt-20">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              Impact benchmarks
            </p>
            <h3 className="mt-2 text-2xl font-semibold">Trusted categories. Powerful impact.</h3>
            <div className="mt-8 grid gap-px border border-border bg-border md:grid-cols-3">
              {CASE_STUDIES.map((c) => (
                <div key={c.brand} className="bg-card p-6 lg:p-8">
                  <p className="text-sm text-muted-foreground">{c.brand}</p>
                  <p className="mt-3 text-4xl font-semibold gradient-text-brand">{c.metric}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{c.label}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
