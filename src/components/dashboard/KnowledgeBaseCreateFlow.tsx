"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  FileText,
  Globe,
  Loader2,
  Save,
  Sparkles,
  Upload,
} from "lucide-react";
import { ContextBriefPanel } from "@/components/campaign/ContextBriefPanel";
import {
  LiveExecutionView,
  type LiveLogEntry,
  type LiveScreenshot,
} from "@/components/campaign/LiveExecutionView";
import { Panel, SectionLabel } from "@/components/design-system";
import { WorkspaceCard } from "@/components/dashboard/workspace-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { buildKbPayloadFromAnalysis, entryToFormValues } from "@/lib/knowledge-base/form";
import { normalizeSearchQueriesForUI } from "@/lib/search/query-planner";
import { consumeSSE } from "@/lib/sse/client";
import type {
  AdScheduleRecommendation,
  ContextAnalysis,
  RawContextInput,
} from "@/lib/types/context";
import type { KnowledgeBaseEntry } from "@/lib/types/knowledge-base";
import { cn } from "@/lib/utils";

type KbFlowStep = "intake" | "review";

interface KnowledgeBaseCreateFlowProps {
  mode: "create" | "refresh";
  existingEntry?: KnowledgeBaseEntry | null;
  onSaved: (entry: KnowledgeBaseEntry) => void;
  onCancel: () => void;
}

export function KnowledgeBaseCreateFlow({
  mode,
  existingEntry,
  onSaved,
  onCancel,
}: KnowledgeBaseCreateFlowProps) {
  const [step, setStep] = useState<KbFlowStep>("intake");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initial = existingEntry ? entryToFormValues(existingEntry) : null;

  const [rawText, setRawText] = useState(initial?.raw_text ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(initial?.website_url ?? "");
  const [inputType, setInputType] = useState<RawContextInput["input_type"]>(
    initial?.input_type ?? "mixed"
  );

  const [entryName, setEntryName] = useState(existingEntry?.name ?? "");
  const [contextAnalysis, setContextAnalysis] = useState<ContextAnalysis | null>(null);
  const [adSchedule, setAdSchedule] = useState<AdScheduleRecommendation | null>(null);
  const [editableQueries, setEditableQueries] = useState<string[]>([]);

  const [liveScreenshot, setLiveScreenshot] = useState<string | null>(null);
  const [liveScreenshots, setLiveScreenshots] = useState<LiveScreenshot[]>([]);
  const [activeScreenshotIndex, setActiveScreenshotIndex] = useState(0);
  const [liveLogs, setLiveLogs] = useState<LiveLogEntry[]>([]);
  const [liveStatus, setLiveStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const logSeq = useRef(0);
  const liveViewRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (liveStatus !== "running") return;
    const timer = window.setTimeout(() => {
      liveViewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [liveStatus]);

  const addLog = useCallback((message: string, type: LiveLogEntry["type"] = "info") => {
    logSeq.current += 1;
    setLiveLogs((prev) => [
      ...prev,
      { id: `${Date.now()}-${logSeq.current}`, timestamp: Date.now(), message, type },
    ]);
  }, []);

  const addScreenshot = useCallback((url: string, title: string | undefined, image: string) => {
    setLiveScreenshots((prev) => {
      const id = `${url}-${prev.length}`;
      const next = [...prev, { id, url, title, image }];
      setActiveScreenshotIndex(next.length - 1);
      return next;
    });
    setLiveScreenshot(image);
  }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawText((prev) => (prev ? `${prev}\n\n${text}` : text));
    setInputType("document");
  }

  async function handleAnalyzeContext() {
    setLoading(true);
    setError(null);
    setLiveLogs([]);
    setLiveScreenshots([]);
    setActiveScreenshotIndex(0);
    setLiveScreenshot(null);
    setLiveStatus("running");
    logSeq.current = 0;

    let finalAnalysis: ContextAnalysis | null = null;
    let finalSchedule: AdScheduleRecommendation | null = null;

    try {
      addLog("Starting context agent pipeline", "info");

      await consumeSSE(
        "/api/context/analyze-stream",
        {
          raw_text: rawText,
          website_url: websiteUrl || undefined,
          input_type: inputType,
        },
        (event, data) => {
          const d = data as Record<string, unknown>;

          if (event === "scrape_sitemap") {
            addLog(
              `Sitemap: ${(d.sources as string[]).join(", ")} — ${d.url_count} URLs found`,
              "success"
            );
          }
          if (event === "scrape_log") addLog(String(d.message), "info");
          if (event === "scrape_screenshot") {
            addScreenshot(
              String(d.url ?? ""),
              d.title ? String(d.title) : undefined,
              String(d.image)
            );
            addLog(`Screenshot: ${d.title ?? d.url}`, "success");
          }
          if (event === "scrape_page") {
            addLog(`Scraped "${d.title}" — ${d.char_count} chars`, "success");
          }
          if (event === "agent_step") {
            addLog(
              `${d.label}: ${d.status}${d.detail ? ` — ${d.detail}` : ""}`,
              d.status === "done" ? "success" : "info"
            );
          }
          if (event === "analysis_complete") {
            finalAnalysis = d.analysis as ContextAnalysis;
            finalSchedule = d.ad_schedule as AdScheduleRecommendation;
          }
          if (event === "error") addLog(String(d.message), "error");
        }
      );

      if (!finalAnalysis) throw new Error("Context analysis did not complete");

      const analysis: ContextAnalysis = finalAnalysis;
      setContextAnalysis(analysis);
      setAdSchedule(finalSchedule);
      setEntryName(
        (prev) =>
          prev ||
          existingEntry?.name ||
          `${analysis.entity_name} — ${new Date().toLocaleDateString("en-IN")}`
      );
      setEditableQueries(normalizeSearchQueriesForUI(analysis.youtube_search_queries));
      setLiveStatus("done");
      addLog("Intelligence brief ready — review and save to Knowledge Base", "success");
      setStep("review");
    } catch (err) {
      setLiveStatus("error");
      setError(err instanceof Error ? err.message : "Failed to analyze context");
      addLog(err instanceof Error ? err.message : "Failed", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!contextAnalysis) return;
    setSaving(true);
    setError(null);

    try {
      const payload = buildKbPayloadFromAnalysis({
        name: entryName,
        context: contextAnalysis,
        ad_schedule: adSchedule,
        raw_text: rawText,
        website_url: websiteUrl,
        input_type: inputType,
        youtube_search_queries: editableQueries,
      });

      const isUpdate = mode === "refresh" && existingEntry;
      const res = await fetch(
        isUpdate ? `/api/knowledge-base/${existingEntry.kb_id}` : "/api/knowledge-base",
        {
          method: isUpdate ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = (await res.json()) as { entry?: KnowledgeBaseEntry; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed to save");

      if (data.entry) {
        toast({
          title: mode === "refresh" ? "Knowledge base updated" : "Saved to Knowledge Base",
          description: data.entry.name,
          variant: "success",
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
        onSaved(data.entry);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <WorkspaceCard
        title={mode === "create" ? "Build Knowledge Base Entry" : "Refresh from Source"}
        subtitle="Same pipeline as YouTube Placement Intelligence — scrape, AI brief, save (no video search)"
        accent="violet"
      >
        <div className="mb-6 flex flex-wrap gap-3 rounded-xl border border-violet-100 bg-violet-50/40 p-3">
          {(["intake", "review"] as const).map((s, i) => {
            const active = step === s;
            const done = s === "intake" && step === "review";
            return (
              <div key={s} className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold shadow-sm",
                    active && "bg-gradient-to-br from-violet-600 to-accent text-white",
                    done && "bg-emerald-500/15 text-emerald-700",
                    !active && !done && "bg-white text-muted-foreground ring-1 ring-border"
                  )}
                >
                  {done ? "✓" : i + 1}
                </span>
                <span
                  className={cn(
                    "text-sm font-medium",
                    active ? "text-violet-700" : "text-muted-foreground"
                  )}
                >
                  {s === "intake" ? "Context Intake" : "Review & Save"}
                </span>
                {i === 0 && <span className="mx-1 text-muted-foreground/60">→</span>}
              </div>
            );
          })}
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/[0.05] px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {step === "intake" && (
          <div className="space-y-6">
            <div>
              <SectionLabel>Context Intake</SectionLabel>
              <h3 className="mt-2 text-sm font-semibold">
                Submit brand context for Playwright scrape + AI intelligence
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Identical to the first step in New Analysis — website scrape, document upload, or brief text.
              </p>
            </div>

            <Panel title="Source Material" subtitle="Text, website URL, or document upload">
              <div className="mb-4 flex flex-wrap gap-2">
                {(
                  [
                    { id: "description", icon: FileText, label: "Brief" },
                    { id: "website", icon: Globe, label: "Website" },
                    { id: "document", icon: Upload, label: "Document" },
                    { id: "mixed", icon: Sparkles, label: "Combined" },
                  ] as const
                ).map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setInputType(id)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all",
                      inputType === id
                        ? "border-violet-300 bg-violet-50 text-violet-700 shadow-sm"
                        : "border-border bg-white text-muted-foreground hover:border-violet-200 hover:text-foreground"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                <div>
                  <Label htmlFor="kb_raw_text">Campaign / Brand Context</Label>
                  <Textarea
                    id="kb_raw_text"
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder="e.g. UpGrad performance marketing campaign for working professionals..."
                    className="rounded-lg"
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <Label htmlFor="kb_website">Website URL</Label>
                    <Input
                      id="kb_website"
                      type="url"
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      placeholder="https://example.in"
                      className="rounded-lg"
                    />
                  </div>
                  <div>
                    <Label htmlFor="kb_file">Document (.txt, .md, .csv)</Label>
                    <Input
                      id="kb_file"
                      type="file"
                      accept=".txt,.md,.csv"
                      onChange={handleFileUpload}
                      className="cursor-pointer rounded-lg"
                    />
                  </div>
                </div>
              </div>
            </Panel>

            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" className="rounded-xl" onClick={onCancel}>
                Cancel
              </Button>
              <Button
                type="button"
                className="rounded-xl bg-gradient-to-r from-violet-600 to-accent text-white hover:brightness-110"
                onClick={handleAnalyzeContext}
                disabled={loading || (!rawText.trim() && !websiteUrl.trim())}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Running Context Engine…
                  </>
                ) : (
                  <>Run Context Engine</>
                )}
              </Button>
            </div>

            {(loading || liveLogs.length > 0) && (
              <LiveExecutionView
                ref={liveViewRef}
                title="Playwright Browser Agent · Live View"
                screenshot={liveScreenshot}
                screenshots={liveScreenshots}
                activeScreenshotIndex={activeScreenshotIndex}
                onScreenshotSelect={setActiveScreenshotIndex}
                logs={liveLogs}
                status={liveStatus}
              />
            )}
          </div>
        )}

        {step === "review" && contextAnalysis && (
          <div className="space-y-5">
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
              <div className="space-y-5 min-w-0">
                <div>
                  <SectionLabel>Intelligence Brief</SectionLabel>
                  <h3 className="mt-2 text-sm font-semibold">
                    Review AI-generated product intelligence before saving
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Scraped via Playwright, extracted by context agent — same output as a live campaign run.
                  </p>
                </div>

                <ContextBriefPanel analysis={contextAnalysis} adSchedule={adSchedule} />
              </div>

              <div className="space-y-4">
                <div className="rounded-xl border border-violet-100 bg-violet-50/50 p-4">
                  <Label htmlFor="kb_entry_name">Knowledge Base entry name</Label>
                  <Input
                    id="kb_entry_name"
                    value={entryName}
                    onChange={(e) => setEntryName(e.target.value)}
                    placeholder="e.g. UpGrad Product KT"
                    className="mt-2 rounded-xl bg-white"
                  />
                </div>

                <Panel title="YouTube Search Queries" subtitle="Stored with this entry for future analyses">
                  <div className="space-y-2">
                    {editableQueries.map((q, i) => (
                      <Input
                        key={i}
                        value={q}
                        onChange={(e) => {
                          const next = [...editableQueries];
                          next[i] = e.target.value;
                          setEditableQueries(next);
                        }}
                        className="rounded-xl font-mono text-xs"
                      />
                    ))}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 rounded-xl"
                    type="button"
                    onClick={() => setEditableQueries([...editableQueries, ""])}
                  >
                    Add query
                  </Button>
                </Panel>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 border-t border-border/80 pt-4">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                onClick={() => setStep("intake")}
              >
                <ArrowLeft className="h-4 w-4" />
                Back to intake
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" className="rounded-xl" onClick={onCancel}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-accent text-white hover:brightness-110"
                  disabled={saving || !entryName.trim()}
                  onClick={handleSave}
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save to Knowledge Base
                </Button>
              </div>
            </div>
          </div>
        )}
      </WorkspaceCard>
    </div>
  );
}
