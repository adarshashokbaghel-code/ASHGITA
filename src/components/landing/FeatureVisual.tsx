/** Original abstract visuals per feature block */
import { BrandSafetyVisual } from "@/components/landing/BrandSafetyVisual";
import { SortingVisual } from "@/components/landing/SortingVisual";
import { TimingVisual } from "@/components/landing/TimingVisual";

export function FeatureVisual({
  type,
  index,
}: {
  type: "waveform" | "grid" | "shield" | "timeline";
  index: number;
}) {
  const accent = index % 2 === 0 ? "#0052ff" : "#e7131a";

  if (type === "grid") {
    return <SortingVisual />;
  }

  if (type === "timeline") {
    return <TimingVisual />;
  }

  if (type === "shield") {
    return <BrandSafetyVisual />;
  }

  if (type === "waveform") {
    return (
      <div className="relative aspect-[4/3] border border-white/10 bg-[#131c2e] p-6">
        <svg viewBox="0 0 400 200" className="h-full w-full" aria-hidden>
          {Array.from({ length: 40 }).map((_, i) => {
            const h = 30 + Math.sin(i * 0.5) * 25 + Math.cos(i * 0.3) * 15;
            return (
              <rect
                key={i}
                x={i * 10}
                y={100 - h / 2}
                width={6}
                height={h}
                fill={i % 3 === 0 ? "#e7131a" : "#0052ff"}
                opacity={0.4 + (i % 5) * 0.1}
                className="landing-bar-pulse"
                style={{ animationDelay: `${i * 0.05}s` }}
              />
            );
          })}
        </svg>
        <div className="absolute bottom-4 left-4 border border-white/10 bg-black/40 px-3 py-2">
          <p className="font-mono text-[9px] text-white/50">MINDSET SCORE</p>
          <p className="text-2xl font-semibold" style={{ color: accent }}>
            87
          </p>
        </div>
      </div>
    );
  }

  return null;
}
