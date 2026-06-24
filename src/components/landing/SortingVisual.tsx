"use client";

import Image from "next/image";
import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Check, X } from "lucide-react";

const APPROVED = [
  { src: "/images/features/sort-1.jpg", score: 94, theme: "Product review" },
  { src: "/images/features/sort-2.jpg", score: 91, theme: "Tutorial" },
  { src: "/images/features/sort-3.jpg", score: 88, theme: "Comparison" },
];

const REJECTED = [
  { src: "/images/features/sort-reject-1.jpg", label: "AI slop" },
  { src: "/images/features/sort-reject-2.jpg", label: "Low quality" },
];

export function SortingVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });

  return (
    <div ref={ref} className="relative aspect-[4/3] border border-white/10 bg-[#0f172a] shadow-xl">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
        <span className="h-2 w-2 bg-brand-red/80" />
        <span className="h-2 w-2 bg-white/20" />
        <span className="h-2 w-2 bg-white/20" />
        <span className="ml-2 font-mono text-[9px] text-white/40">ashgita · inventory sorting</span>
      </div>

      <div className="p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="font-mono text-[9px] uppercase tracking-wider text-white/40">Brand-aligned inventory</p>
          <p className="font-mono text-[9px] text-brand-blue">6 scanned · 3 approved</p>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {APPROVED.map((v, i) => (
            <motion.div
              key={v.src}
              initial={{ opacity: 0, y: 12 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.15 + i * 0.1, duration: 0.5 }}
              className="group relative aspect-video overflow-hidden border border-brand-blue/40"
            >
              <Image src={v.src} alt="" fill className="object-cover" sizes="160px" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center bg-brand-blue">
                <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-1.5">
                <p className="font-mono text-[7px] text-white/60">{v.theme}</p>
                <p className="text-[10px] font-semibold text-white">{v.score}% match</p>
              </div>
            </motion.div>
          ))}

          {REJECTED.map((v, i) => (
            <motion.div
              key={v.src}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={inView ? { opacity: 1, scale: 1 } : {}}
              transition={{ delay: 0.5 + i * 0.1, duration: 0.5 }}
              className="relative aspect-video overflow-hidden border border-brand-red/30 opacity-60"
            >
              <Image src={v.src} alt="" fill className="object-cover grayscale" sizes="160px" />
              <div className="absolute inset-0 bg-brand-red/20" />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                <div className="flex h-6 w-6 items-center justify-center border border-brand-red bg-black/60">
                  <X className="h-3.5 w-3.5 text-brand-red" strokeWidth={3} />
                </div>
                <span className="font-mono text-[7px] uppercase tracking-wider text-brand-red">{v.label}</span>
              </div>
            </motion.div>
          ))}

          <motion.div
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ delay: 0.7, duration: 0.5 }}
            className="relative aspect-video overflow-hidden border border-dashed border-white/15 bg-white/5"
          >
            <div className="flex h-full flex-col items-center justify-center gap-1 p-2 text-center">
              <span className="font-mono text-[7px] uppercase text-white/30">Filtered out</span>
              <span className="text-[10px] font-semibold text-white/50">Synthetic content</span>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.85, duration: 0.5 }}
          className="mt-2 flex items-center gap-2 border border-white/10 bg-[#131c2e] px-2.5 py-2"
        >
          <div className="h-1.5 flex-1 bg-white/10">
            <div className="h-1.5 w-[72%] bg-brand-gradient landing-timeline-grow" />
          </div>
          <p className="shrink-0 font-mono text-[8px] text-white/50">
            Reach quality <span className="text-brand-blue">+2.4×</span>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
