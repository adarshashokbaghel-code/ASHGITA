"use client";

import { BarChart3, Play, TrendingUp } from "lucide-react";

export function HeroGraphic() {
  return (
    <div className="relative mx-auto hidden h-[420px] w-full max-w-md lg:block">
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className="h-72 w-72 rounded-full border border-dashed border-accent/20 animate-spin-slow"
          aria-hidden="true"
        />
      </div>

      <div className="absolute top-8 right-4 animate-float">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-bg-diagonal shadow-accent">
              <Play className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Match Score</p>
              <p className="text-lg font-semibold">94%</p>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-12 left-0 animate-float-delayed">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-bg-diagonal shadow-accent">
              <TrendingUp className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Videos Found</p>
              <p className="text-lg font-semibold">127</p>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-xl">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl gradient-bg-diagonal shadow-accent-lg">
            <BarChart3 className="h-7 w-7 text-white" />
          </div>
          <p className="font-semibold">Context Engine</p>
          <p className="mt-1 text-sm text-muted-foreground">Live YouTube analysis</p>
          <div className="mt-4 grid grid-cols-3 gap-1.5" aria-hidden="true">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="h-2 w-2 rounded-full bg-accent/20" />
            ))}
          </div>
        </div>
      </div>

      <div className="absolute right-8 bottom-4 h-16 w-16 rounded-2xl gradient-bg-diagonal shadow-accent-lg" aria-hidden="true" />
    </div>
  );
}
