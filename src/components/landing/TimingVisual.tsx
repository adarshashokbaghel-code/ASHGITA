"use client";

import Image from "next/image";
import { useRef } from "react";
import { motion, useInView } from "framer-motion";

const AD_MARKERS = [
  { x: "22%", label: "Hook", time: "0:42" },
  { x: "58%", label: "Peak", time: "3:18" },
  { x: "82%", label: "Close", time: "5:04" },
];

const DAYPARTS = [
  { slot: "6–9 AM", width: "45%" },
  { slot: "12–2 PM", width: "62%" },
  { slot: "7–10 PM", width: "95%" },
];

export function TimingVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });

  return (
    <div ref={ref} className="relative aspect-[4/3] border border-white/10 bg-[#0f172a] shadow-xl">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
        <span className="h-2 w-2 bg-brand-red/80" />
        <span className="h-2 w-2 bg-white/20" />
        <span className="h-2 w-2 bg-white/20" />
        <span className="ml-2 font-mono text-[9px] text-white/40">ashgita · moment targeting · IST</span>
      </div>

      <div className="relative p-3">
        <div className="relative aspect-video overflow-hidden border border-white/10">
          <Image
            src="/images/features/timing-video.jpg"
            alt="Video content with optimal ad placement moments highlighted"
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 480px"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0f1a] via-transparent to-[#0a0f1a]/40" />

          <motion.div
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="absolute bottom-0 left-0 right-0 p-2"
          >
            <svg viewBox="0 0 320 48" className="mb-1 w-full" aria-hidden>
              <defs>
                <linearGradient id="engageFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0052ff" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#0052ff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0 40 L30 36 L60 28 L90 30 L120 18 L150 14 L180 20 L210 8 L240 12 L270 6 L320 4 L320 48 L0 48 Z"
                fill="url(#engageFill)"
                className={inView ? "landing-chart-area" : ""}
              />
              <path
                d="M0 40 L30 34 L60 22 L90 26 L120 14 L150 10 L180 16 L210 6 L240 10 L270 4 L320 2"
                fill="none"
                stroke="url(#engageLine)"
                strokeWidth="2"
                className={inView ? "landing-chart-line" : ""}
              />
              <defs>
                <linearGradient id="engageLine" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0052ff" />
                  <stop offset="100%" stopColor="#e7131a" />
                </linearGradient>
              </defs>
            </svg>

            <div className="relative h-1 bg-white/20">
              {AD_MARKERS.map((m, i) => (
                <motion.div
                  key={m.label}
                  initial={{ opacity: 0, scaleY: 0 }}
                  animate={inView ? { opacity: 1, scaleY: 1 } : {}}
                  transition={{ delay: 0.6 + i * 0.15, duration: 0.4 }}
                  className="absolute -top-3 flex flex-col items-center"
                  style={{ left: m.x, transform: "translateX(-50%)" }}
                >
                  <span className="mb-0.5 whitespace-nowrap border border-brand-red/50 bg-brand-red/20 px-1 py-px font-mono text-[6px] text-brand-red">
                    AD · {m.label}
                  </span>
                  <span className="h-3 w-px bg-brand-red" />
                </motion.div>
              ))}
              <motion.div
                initial={{ width: 0 }}
                animate={inView ? { width: "58%" } : {}}
                transition={{ delay: 0.4, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                className="absolute top-0 left-0 h-1 bg-brand-blue/60"
              />
            </div>
          </motion.div>
        </div>

        <div className="mt-2 space-y-1.5">
          <p className="font-mono text-[8px] uppercase tracking-wider text-white/40">IST daypart engagement</p>
          {DAYPARTS.map((d, i) => (
            <div key={d.slot} className="flex items-center gap-2">
              <span className="w-14 font-mono text-[8px] text-white/50">{d.slot}</span>
              <div className="h-1.5 flex-1 bg-white/10">
                <div
                  className="h-1.5 landing-timeline-grow"
                  style={{
                    width: d.width,
                    background: i === 2 ? "#e7131a" : "#0052ff",
                    animationDelay: `${0.8 + i * 0.2}s`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
