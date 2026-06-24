"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useInView } from "framer-motion";
import { fadeInUp, viewportOnce } from "@/lib/motion";

export function FeaturesHeroVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      whileInView="visible"
      viewport={viewportOnce}
      variants={fadeInUp}
      className="relative mx-auto mb-20 max-w-[640px] lg:mb-28"
    >
      <div className="landing-glow-blue pointer-events-none absolute -top-10 left-1/4 h-48 w-48 opacity-50" aria-hidden />
      <div className="landing-glow-red pointer-events-none absolute -right-6 bottom-0 h-40 w-40 opacity-40" aria-hidden />

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative"
      >
        <Image
          src="/images/placement-analytics.png"
          alt="ASHGITA placement analytics dashboard showing brand recall up to 3x and context-matched YouTube ad placement"
          width={1040}
          height={780}
          className="w-full drop-shadow-2xl"
          priority={false}
        />

        {/* Animated shimmer over chart area */}
        <div
          className={`pointer-events-none absolute inset-0 overflow-hidden rounded-sm ${inView ? "features-shimmer-active" : ""}`}
          aria-hidden
        >
          <div className="features-shimmer-bar absolute top-[28%] left-[8%] h-[38%] w-[55%] opacity-0" />
        </div>

        {/* Pulsing glow on brand recall badge */}
        <motion.div
          className="pointer-events-none absolute top-[22%] left-[2%] h-[18%] w-[28%] rounded-sm border border-brand-blue/20 bg-brand-blue/5"
          animate={inView ? { boxShadow: ["0 0 0px rgba(0,82,255,0)", "0 0 24px rgba(0,82,255,0.25)", "0 0 0px rgba(0,82,255,0)"] } : {}}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          aria-hidden
        />

        {/* Floating phone emphasis */}
        <motion.div
          className="pointer-events-none absolute right-[2%] bottom-[4%] h-[52%] w-[22%] rounded-md border border-white/10"
          animate={inView ? { y: [0, -8, 0] } : {}}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
          aria-hidden
        />
      </motion.div>
    </motion.div>
  );
}
