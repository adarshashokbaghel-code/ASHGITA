"use client";

import { motion } from "framer-motion";
import { fadeInUp, viewportOnce } from "@/lib/motion";
import { FeatureVisual } from "@/components/landing/FeatureVisual";
import { FeaturesHeroVisual } from "@/components/landing/FeaturesHeroVisual";

const FEATURES = [
  {
    id: "technology",
    tag: "Contextual Analysis",
    title: "Frame-by-Frame Intent Detection",
    desc: "Analyses visual and audio signals to generate a real-time mindset score for every placement candidate.",
    bullets: [
      "Detect actions, emotions, and objects for physical relevance",
      "Match your ad brief with each video's contextual DNA",
      "Decode tone and sentiment from spoken content",
    ],
    visual: "waveform" as const,
  },
  {
    id: "sorting",
    tag: "Intelligent Sorting",
    title: "Superior Reach. Zero AI Slop.",
    desc: "After identifying relevant content, ASHGITA sorts inventory into brand-aligned themes for sharper targeting.",
    bullets: [
      "Connect video context to your brand-relevant themes",
      "Turn interruption into conversation",
      "Eliminate synthetic and low-quality content",
    ],
    visual: "grid" as const,
    reverse: true,
  },
  {
    id: "safety",
    tag: "GARM Standards",
    title: "99.7% Brand Safety Target",
    desc: "Visual and transcript analysis ensures your brand is never associated with harmful or off-brief themes.",
    bullets: [
      "Block violence, adult content, and hate speech categories",
      "Prioritise positive, brand-safe placements",
      "Real-time safety checks across every campaign run",
    ],
    visual: "shield" as const,
  },
  {
    tag: "Precision Placement",
    title: "Maximum Impact at Key Moments",
    desc: "Ads appear when audiences are most engaged — with IST daypart recommendations and per-video placement timing.",
    bullets: [
      "Place ads at contextually suitable moments",
      "Superior cost per minute of engagement",
      "Compounded recall through extended immersion",
    ],
    visual: "timeline" as const,
    reverse: true,
  },
];

export function LandingFeatures() {
  return (
    <section className="bg-[#0a0f1a] px-5 py-20 text-white lg:px-8 lg:py-28">
      <div className="mx-auto max-w-[1280px]">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          variants={fadeInUp}
          className="mb-16 text-center"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-red">
            Beyond the Impression
          </p>
          <h2 className="mt-3 text-3xl font-semibold md:text-4xl">
            How ASHGITA boosts your YouTube ads
          </h2>
        </motion.div>

        <FeaturesHeroVisual />

        <div className="space-y-20 lg:space-y-28">
          {FEATURES.map((f, i) => (
            <motion.article
              key={f.title}
              id={"id" in f ? f.id : undefined}
              className={`scroll-mt-24 grid items-center gap-10 lg:grid-cols-2 lg:gap-16 ${
                f.reverse ? "" : ""
              }`}
              initial="hidden"
              whileInView="visible"
              viewport={viewportOnce}
              variants={fadeInUp}
            >
              <div className={f.reverse ? "lg:order-2" : ""}>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
                  {f.tag}
                </p>
                <h3 className="mt-2 text-2xl font-semibold leading-tight md:text-3xl">
                  {f.title}
                </h3>
                <p className="mt-4 text-sm leading-relaxed text-white/60">{f.desc}</p>
                <ul className="mt-6 space-y-2.5">
                  {f.bullets.map((b) => (
                    <li key={b} className="flex gap-2 text-sm text-white/80">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-brand-red" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={f.reverse ? "lg:order-1" : ""}>
                <FeatureVisual type={f.visual} index={i} />
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
