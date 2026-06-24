"use client";

import { forwardRef, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface LiveLogEntry {
  id: string;
  timestamp: number;
  message: string;
  type: "info" | "success" | "error" | "query";
}

export interface LiveScreenshot {
  id: string;
  url: string;
  title?: string;
  image: string;
}

export interface LiveFeaturedPreview {
  image: string;
  title?: string;
}

interface LiveExecutionViewProps {
  title: string;
  screenshot?: string | null;
  screenshots?: LiveScreenshot[];
  activeScreenshotIndex?: number;
  onScreenshotSelect?: (index: number) => void;
  featuredPreview?: LiveFeaturedPreview | null;
  awaitingMessage?: string;
  logs: LiveLogEntry[];
  status?: "idle" | "running" | "done" | "error";
  children?: React.ReactNode;
}

export const LiveExecutionView = forwardRef<HTMLDivElement, LiveExecutionViewProps>(function LiveExecutionView({
  title,
  screenshot,
  screenshots = [],
  activeScreenshotIndex,
  onScreenshotSelect,
  featuredPreview,
  awaitingMessage,
  logs,
  status = "idle",
  children,
}, ref) {
  const logRef = useRef<HTMLDivElement>(null);

  const frames: LiveScreenshot[] =
    screenshots.length > 0
      ? screenshots
      : screenshot
        ? [{ id: "legacy", url: "", image: screenshot }]
        : [];

  const activeIndex =
    activeScreenshotIndex !== undefined
      ? Math.min(Math.max(activeScreenshotIndex, 0), Math.max(frames.length - 1, 0))
      : Math.max(frames.length - 1, 0);

  const activeFrame = frames[activeIndex];
  const showFeatured = !activeFrame && featuredPreview?.image;
  const previewImage = activeFrame?.image ?? featuredPreview?.image;
  const previewTitle = activeFrame?.title ?? activeFrame?.url ?? featuredPreview?.title;

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div ref={ref} className="workspace-surface grid gap-px bg-border lg:grid-cols-[1fr_320px]">
      <div className="bg-card">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {title}
          </p>
          <span
            className={cn(
              "font-mono text-[10px] uppercase",
              status === "running" && "text-accent",
              status === "done" && "text-foreground",
              status === "error" && "text-destructive",
              status === "idle" && "text-muted-foreground"
            )}
          >
            {status}
          </span>
        </div>
        <div className="relative aspect-video max-h-[360px] w-full bg-[#0f172a]">
          {previewImage ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewImage}
                alt={previewTitle ?? "Live preview"}
                className="h-full w-full object-contain object-top"
              />
              {previewTitle && (
                <div className="absolute right-2 bottom-2 left-2 truncate rounded-md bg-black/75 px-2 py-1 font-mono text-[10px] text-white/90">
                  {frames.length > 1 && activeFrame && (
                    <span className="text-white/50">
                      {activeIndex + 1}/{frames.length} ·{" "}
                    </span>
                  )}
                  {showFeatured && (
                    <span className="text-white/50">Latest match · </span>
                  )}
                  {previewTitle}
                </div>
              )}
            </>
          ) : (
            <div className="flex h-full min-h-[200px] items-center justify-center">
              <p className="font-mono text-xs text-white/40">
                {status === "running"
                  ? (awaitingMessage ?? "Awaiting browser frame...")
                  : "Live view will appear during execution"}
              </p>
            </div>
          )}
          {status === "running" && (
            <div className="absolute top-2 left-2 flex items-center gap-1.5 rounded-md bg-black/70 px-2 py-1">
              <span className="h-1.5 w-1.5 animate-pulse-dot bg-red-500" />
              <span className="font-mono text-[10px] text-white">LIVE</span>
            </div>
          )}
        </div>
        {frames.length > 1 && (
          <div className="border-t border-border bg-panel px-2 py-2">
            <p className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
              Scraped pages ({frames.length})
            </p>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {frames.map((frame, i) => (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => onScreenshotSelect?.(i)}
                  className={cn(
                    "relative shrink-0 overflow-hidden rounded-md border-2 transition-colors",
                    i === activeIndex
                      ? "border-accent"
                      : "border-border opacity-70 hover:opacity-100"
                  )}
                  title={frame.title ?? frame.url}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={frame.image}
                    alt=""
                    className="h-12 w-20 object-cover object-top"
                  />
                </button>
              ))}
            </div>
          </div>
        )}
        {children}
      </div>

      <div className="flex max-h-[420px] flex-col bg-card">
        <div className="border-b border-border px-3 py-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Execution Log
          </p>
        </div>
        <div ref={logRef} className="flex-1 overflow-y-auto p-2 font-mono text-[11px]">
          {logs.length === 0 ? (
            <p className="text-muted-foreground">—</p>
          ) : (
            logs.map((log) => (
              <div
                key={`${log.id}-${log.timestamp}`}
                className={cn(
                  "mb-1 border-l-2 py-0.5 pl-2",
                  log.type === "error" && "border-destructive text-destructive",
                  log.type === "success" && "border-accent text-foreground",
                  log.type === "query" && "border-accent/50 text-accent",
                  log.type === "info" && "border-border text-muted-foreground"
                )}
              >
                <span className="text-[10px] opacity-50">
                  {new Date(log.timestamp).toLocaleTimeString("en-IN")}
                </span>{" "}
                {log.message}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
});
