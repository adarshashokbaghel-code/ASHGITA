"use client";

import Image from "next/image";
import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Shield, ShieldCheck, ShieldX } from "lucide-react";

const GARM_CHECKS = [
  { label: "Violence", status: "blocked" as const },
  { label: "Adult content", status: "blocked" as const },
  { label: "Hate speech", status: "blocked" as const },
  { label: "Product review", status: "passed" as const },
  { label: "Education", status: "passed" as const },
  { label: "Tech tutorial", status: "passed" as const },
];

export function BrandSafetyVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });

  return (
    <div ref={ref} className="relative aspect-[4/3] border border-white/10 bg-[#0f172a] shadow-xl">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
        <span className="h-2 w-2 bg-brand-red/80" />
        <span className="h-2 w-2 bg-white/20" />
        <span className="h-2 w-2 bg-white/20" />
        <span className="ml-2 font-mono text-[9px] text-white/40">ashgita · GARM brand safety</span>
      </div>

      <div className="relative p-3">
        <div className="relative aspect-video overflow-hidden border border-white/10">
          <Image
            src="/images/features/brand-safety-dashboard.jpg"
            alt="Brand safety analytics dashboard monitoring YouTube content suitability"
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 480px"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0f1a] via-[#0a0f1a]/50 to-transparent" />

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={inView ? { opacity: 1, scale: 1 } : {}}
            transition={{ delay: 0.25, duration: 0.5 }}
            className="absolute top-2 right-2 flex items-center gap-2 border border-brand-blue/40 bg-black/70 px-2.5 py-2 backdrop-blur-sm"
          >
            <Shield className="h-4 w-4 text-brand-blue" />
            <div>
              <p className="font-mono text-[7px] uppercase tracking-wider text-white/50">Safety score</p>
              <p className="text-lg font-semibold leading-none text-white">99.7%</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 0.45, duration: 0.5 }}
            className="absolute bottom-2 left-2 overflow-hidden border border-white/15 bg-black/60 backdrop-blur-sm"
          >
            <Image
              src="/images/features/brand-safety-shield.jpg"
              alt=""
              width={72}
              height={48}
              className="h-12 w-[4.5rem] object-cover opacity-80"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-brand-blue/30">
              <ShieldCheck className="h-5 w-5 text-white" strokeWidth={2.5} />
            </div>
          </motion.div>
        </div>

        <div className="mt-2 space-y-1.5">
          <p className="font-mono text-[8px] uppercase tracking-wider text-white/40">
            GARM category scan · real-time
          </p>
          <div className="grid grid-cols-2 gap-1">
            {GARM_CHECKS.map((item, i) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 6 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: 0.55 + i * 0.06, duration: 0.35 }}
                className={`flex items-center gap-1.5 border px-2 py-1 ${
                  item.status === "passed"
                    ? "border-brand-blue/30 bg-brand-blue/10"
                    : "border-brand-red/30 bg-brand-red/10"
                }`}
              >
                {item.status === "passed" ? (
                  <ShieldCheck className="h-3 w-3 shrink-0 text-brand-blue" strokeWidth={2.5} />
                ) : (
                  <ShieldX className="h-3 w-3 shrink-0 text-brand-red" strokeWidth={2.5} />
                )}
                <span className="truncate font-mono text-[7px] text-white/70">{item.label}</span>
              </motion.div>
            ))}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.95, duration: 0.5 }}
          className="mt-2 flex items-center gap-2 border border-white/10 bg-[#131c2e] px-2.5 py-2"
        >
          <div className="h-1.5 flex-1 bg-white/10">
            <div className="h-1.5 w-[99.7%] bg-brand-gradient landing-timeline-grow" />
          </div>
          <p className="shrink-0 font-mono text-[8px] text-white/50">
            Floor passed · <span className="text-brand-blue">GARM</span>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
