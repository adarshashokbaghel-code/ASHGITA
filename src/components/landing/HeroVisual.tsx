"use client";

/** Original SVG/CSS hero illustration — no third-party assets */
export function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[520px]">
      <div className="landing-glow-red absolute -top-8 -left-8 h-40 w-40 opacity-60" aria-hidden />
      <div className="landing-glow-blue absolute -right-4 bottom-0 h-48 w-48 opacity-70" aria-hidden />

      {/* Laptop frame */}
      <div className="relative border border-border bg-[#0f172a] shadow-2xl">
        <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
          <span className="h-2 w-2 bg-brand-red/80" />
          <span className="h-2 w-2 bg-white/20" />
          <span className="h-2 w-2 bg-white/20" />
          <span className="ml-2 font-mono text-[9px] text-white/40">ashgita · placement analytics</span>
        </div>

        <div className="grid gap-px bg-white/5 p-3 sm:grid-cols-[1fr_140px]">
          <div className="bg-[#131c2e] p-3">
            <p className="font-mono text-[9px] uppercase tracking-wider text-white/40">
              Engagement curve
            </p>
            <svg viewBox="0 0 280 120" className="mt-2 w-full" aria-hidden>
              <defs>
                <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0052ff" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#0052ff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0 95 L40 88 L80 72 L120 65 L160 48 L200 38 L240 28 L280 18"
                fill="none"
                stroke="rgba(255,255,255,0.15)"
                strokeWidth="1.5"
              />
              <path
                className="landing-chart-line"
                d="M0 95 L40 82 L80 58 L120 52 L160 32 L200 22 L240 14 L280 8"
                fill="none"
                stroke="url(#lineGrad)"
                strokeWidth="2.5"
                strokeLinecap="square"
              />
              <defs>
                <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0052ff" />
                  <stop offset="100%" stopColor="#e7131a" />
                </linearGradient>
              </defs>
              <path
                className="landing-chart-area"
                d="M0 95 L40 82 L80 58 L120 52 L160 32 L200 22 L240 14 L280 8 L280 120 L0 120 Z"
                fill="url(#chartFill)"
              />
            </svg>
          </div>

          <div className="flex flex-col gap-2">
            <div className="border border-white/10 bg-[#131c2e] p-2.5">
              <p className="font-mono text-[8px] uppercase text-white/40">Mindset score</p>
              <p className="mt-1 text-xl font-semibold text-white">94</p>
              <div className="mt-1 h-1 bg-white/10">
                <div className="h-1 w-[94%] bg-brand-gradient animate-pulse-dot" />
              </div>
            </div>
            <div className="border border-white/10 bg-[#131c2e] p-2.5">
              <p className="font-mono text-[8px] uppercase text-white/40">CP engaged min</p>
              <p className="mt-1 text-lg font-semibold text-brand-red">2×</p>
            </div>
          </div>
        </div>
      </div>

      {/* Phone mockup */}
      <div className="absolute -right-2 -bottom-6 w-[130px] border-2 border-[#1e293b] bg-[#0a0f1a] shadow-xl sm:-right-6 sm:w-[150px] landing-float-delayed">
        <div className="mx-auto mt-2 h-1 w-10 bg-white/20" />
        <div className="p-2">
          <div className="aspect-[9/14] bg-[#131c2e]">
            <div className="h-1/2 bg-gradient-to-b from-brand-blue/30 to-transparent" />
            <div className="px-2 pb-2">
              <div className="h-1 w-full bg-white/10" />
              <div className="mt-1 h-1 w-2/3 bg-white/10" />
              <div className="mt-3 border border-brand-red/40 bg-brand-red/10 px-1 py-1">
                <p className="font-mono text-[7px] text-brand-red">AD · CONTEXT MATCH</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating stat */}
      <div className="absolute -left-4 top-1/4 border border-border bg-card px-3 py-2 shadow-lg landing-float sm:-left-8">
        <p className="font-mono text-[9px] uppercase text-muted-foreground">Brand recall</p>
        <p className="text-lg font-semibold gradient-text-brand">Up to 3×</p>
      </div>
    </div>
  );
}
