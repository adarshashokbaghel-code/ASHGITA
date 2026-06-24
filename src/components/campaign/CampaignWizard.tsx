"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FileText,
  Globe,
  Loader2,
  Save,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import { Panel, SectionLabel } from "@/components/design-system";
import { ContextBriefPanel } from "@/components/campaign/ContextBriefPanel";
import { LiveExecutionView, type LiveLogEntry, type LiveScreenshot } from "@/components/campaign/LiveExecutionView";
import { formatINR } from "@/lib/format/india";
import { normalizeSearchQueriesForUI } from "@/lib/search/query-planner";
import { consumeSSE } from "@/lib/sse/client";
import { PipelineProgress } from "@/components/campaign/PipelineProgress";
import { VideoResultsList } from "@/components/campaign/VideoResults";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fadeInUp, staggerContainer } from "@/lib/motion";
import type {
  AdScheduleRecommendation,
  CampaignConfig,
  ContextAnalysis,
  EnrichedVideoResult,
  PipelineStepStatus,
  RawContextInput,
} from "@/lib/types/context";
import type { YouTubeVideo } from "@/lib/types/campaign";
import type { KnowledgeBaseEntry } from "@/lib/types/knowledge-base";
import { cn } from "@/lib/utils";

type WizardStep = "input" | "review" | "configure" | "pipeline" | "results";

const STEP_LABELS: Record<WizardStep, string> = {
  input: "01 · Context Intake",
  review: "02 · Intelligence Brief",
  configure: "03 · Campaign Parameters",
  pipeline: "04 · Pipeline Execution",
  results: "05 · Placement Report",
};

const INITIAL_PIPELINE: PipelineStepStatus[] = [
  {
    id: "youtube_search",
    label: "Placement Discovery",
    description: "Multi-lane search: conquest channels, comparison, intent, and adjacent inventory",
    status: "pending",
  },
  {
    id: "transcript",
    label: "Transcript Analysis",
    description: "Reading video transcripts for topics and intent",
    status: "pending",
  },
  {
    id: "brand_safety",
    label: "Brand Safety Check",
    description: "Filtering unsafe or off-brand content",
    status: "pending",
  },
  {
    id: "context_match",
    label: "Context Matching",
    description: "Embedding-based similarity between your context and each video",
    status: "pending",
  },
  {
    id: "suitability",
    label: "Placement Suitability",
    description: "AI explains why each video fits and when to run ads",
    status: "pending",
  },
  {
    id: "frame_analysis",
    label: "Frame Analysis",
    description: "Visual intent detection and placement moment mapping",
    status: "pending",
  },
  {
    id: "comments",
    label: "Comment Intelligence",
    description: "Transcript tone and audience sentiment from comment analysis",
    status: "pending",
  },
];

export function CampaignWizard() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState<WizardStep>("input");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [campaignName, setCampaignName] = useState("");
  const [knowledgeBaseId, setKnowledgeBaseId] = useState<string | undefined>();
  const [kbEntries, setKbEntries] = useState<KnowledgeBaseEntry[]>([]);
  const [savingKb, setSavingKb] = useState(false);
  const [kbImporting, setKbImporting] = useState(false);

  const [rawText, setRawText] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [inputType, setInputType] = useState<RawContextInput["input_type"]>("mixed");

  const [contextAnalysis, setContextAnalysis] = useState<ContextAnalysis | null>(null);
  const [adSchedule, setAdSchedule] = useState<AdScheduleRecommendation | null>(null);
  const [editableQueries, setEditableQueries] = useState<string[]>([]);

  const [liveScreenshot, setLiveScreenshot] = useState<string | null>(null);
  const [liveScreenshots, setLiveScreenshots] = useState<LiveScreenshot[]>([]);
  const [activeScreenshotIndex, setActiveScreenshotIndex] = useState(0);
  const [liveLogs, setLiveLogs] = useState<LiveLogEntry[]>([]);
  const [liveStatus, setLiveStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const [liveVideos, setLiveVideos] = useState<YouTubeVideo[]>([]);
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
    const id = `${Date.now()}-${logSeq.current}`;
    setLiveLogs((prev) => [
      ...prev,
      { id, timestamp: Date.now(), message, type },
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

  useEffect(() => {
    fetch("/api/knowledge-base")
      .then((r) => r.json())
      .then((data: { entries?: KnowledgeBaseEntry[] }) => {
        setKbEntries(data.entries ?? []);
      })
      .catch(() => {});
  }, []);

  async function importFromKnowledgeBase(kbId: string) {
    setKbImporting(true);
    setError(null);
    try {
      const res = await fetch(`/api/knowledge-base/${kbId}`);
      const data = (await res.json()) as { entry?: KnowledgeBaseEntry; error?: string };
      if (!data.entry) throw new Error(data.error ?? "Knowledge base entry not found");

      const entry = data.entry;
      setContextAnalysis(entry.context);
      setAdSchedule(entry.ad_schedule ?? null);
      setEditableQueries(
        entry.youtube_search_queries.length > 0
          ? entry.youtube_search_queries
          : normalizeSearchQueriesForUI(entry.context.youtube_search_queries)
      );
      setCampaignName(entry.name);
      setKnowledgeBaseId(entry.kb_id);
      if (entry.raw_input?.raw_text) setRawText(entry.raw_input.raw_text);
      if (entry.raw_input?.website_url) setWebsiteUrl(entry.raw_input.website_url);
      if (entry.raw_input?.input_type) {
        setInputType(entry.raw_input.input_type as RawContextInput["input_type"]);
      }
      setStep("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to import knowledge base");
    } finally {
      setKbImporting(false);
    }
  }

  useEffect(() => {
    const kbId = searchParams.get("kb");
    if (kbId && !contextAnalysis) {
      importFromKnowledgeBase(kbId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  async function saveToKnowledgeBase() {
    if (!contextAnalysis) return;
    const name =
      campaignName.trim() ||
      contextAnalysis.entity_name ||
      `Context ${new Date().toLocaleDateString("en-IN")}`;
    setSavingKb(true);
    setError(null);
    try {
      const res = await fetch("/api/knowledge-base", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: contextAnalysis.summary?.slice(0, 200),
          context: contextAnalysis,
          ad_schedule: adSchedule ?? undefined,
          raw_input: {
            raw_text: rawText || undefined,
            website_url: websiteUrl || undefined,
            input_type: inputType,
          },
          youtube_search_queries: editableQueries.filter(Boolean),
        }),
      });
      const data = (await res.json()) as { entry?: KnowledgeBaseEntry; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed to save");
      if (data.entry) {
        setKnowledgeBaseId(data.entry.kb_id);
        setKbEntries((prev) => [data.entry!, ...prev.filter((e) => e.kb_id !== data.entry!.kb_id)]);
        toast({
          title: "Saved to Knowledge Base",
          description: data.entry.name,
          variant: "success",
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save to knowledge base");
    } finally {
      setSavingKb(false);
    }
  }

  const [config, setConfig] = useState<CampaignConfig>({
    goal: "Lead Generation",
    market: "India",
    budget: 500000,
    age_range: "18-34",
    gender: "All",
    interests: [],
    selected_personas: [],
    videos_to_search: 40,
    videos_to_analyze: 10,
    region_code: "IN",
  });
  const [interestsInput, setInterestsInput] = useState("");

  const [pipelineSteps, setPipelineSteps] = useState<PipelineStepStatus[]>(INITIAL_PIPELINE);
  const [overallProgress, setOverallProgress] = useState(0);
  const [currentDetail, setCurrentDetail] = useState("");
  const [results, setResults] = useState<EnrichedVideoResult[]>([]);
  const [queriesUsed, setQueriesUsed] = useState<string[]>([]);
  const [campaignId, setCampaignId] = useState<string | null>(null);

  const updatePipelineStep = useCallback(
    (id: PipelineStepStatus["id"], patch: Partial<PipelineStepStatus>) => {
      setPipelineSteps((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
      );
    },
    []
  );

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
          if (event === "scrape_log") {
            addLog(String(d.message), "info");
          }
          if (event === "scrape_screenshot") {
            addScreenshot(
              String(d.url ?? ""),
              d.title ? String(d.title) : undefined,
              String(d.image)
            );
            addLog(`Screenshot: ${d.title ?? d.url}`, "success");
          }
          if (event === "scrape_page") {
            addLog(
              `Scraped "${d.title}" — ${d.char_count} chars`,
              "success"
            );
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
          if (event === "error") {
            addLog(String(d.message), "error");
          }
        }
      );

      if (!finalAnalysis) throw new Error("Context analysis did not complete");

      const analysis: ContextAnalysis = finalAnalysis;
      setContextAnalysis(analysis);
      setAdSchedule(finalSchedule);
      setCampaignName((prev) => prev || `${analysis.entity_name} — ${new Date().toLocaleDateString("en-IN")}`);
      setEditableQueries(normalizeSearchQueriesForUI(analysis.youtube_search_queries));
      setConfig((c) => ({
        ...c,
        selected_personas:
          analysis.suggested_personas?.map((p) => p.name) ?? [],
        interests: analysis.suggested_personas?.[0]?.interests ?? [],
      }));
      setInterestsInput(
        analysis.suggested_personas?.[0]?.interests?.join(", ") ?? ""
      );
      setLiveStatus("done");
      addLog("Intelligence brief ready for review", "success");
      setStep("review");
    } catch (err) {
      setLiveStatus("error");
      setError(err instanceof Error ? err.message : "Failed to analyze context");
      addLog(err instanceof Error ? err.message : "Failed", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawText((prev) => (prev ? `${prev}\n\n${text}` : text));
    setInputType("document");
  }

  async function runPipeline() {
    if (!contextAnalysis) return;

    setStep("pipeline");
    setPipelineSteps(INITIAL_PIPELINE.map((s) => ({ ...s, status: "pending" })));
    setOverallProgress(0);
    setResults([]);
    setError(null);

    const interests = interestsInput
      .split(",")
      .map((i) => i.trim())
      .filter(Boolean);

    const finalConfig = { ...config, interests };

    setLiveVideos([]);
    setLiveLogs([]);
    setLiveScreenshots([]);
    setActiveScreenshotIndex(0);
    setLiveScreenshot(null);
    setLiveStatus("running");
    logSeq.current = 0;

    try {
      addLog("Starting server-side discovery pipeline", "info");
      updatePipelineStep("youtube_search", { status: "running" });
      setCurrentDetail(`Planning queries from context + ${editableQueries.length} user edits...`);
      setOverallProgress(5);

      let finalResults: EnrichedVideoResult[] = [];
      let discoveredCount = 0;

      await consumeSSE(
        "/api/campaign/discover-stream",
        {
          contextAnalysis,
          campaignConfig: finalConfig,
          queries: editableQueries,
          campaignName: campaignName.trim() || contextAnalysis.entity_name,
          adSchedule: adSchedule ?? undefined,
          knowledgeBaseId,
          rawInput: {
            raw_text: rawText || undefined,
            website_url: websiteUrl || undefined,
            input_type: inputType,
          },
        },
        (event, data) => {
          const d = data as Record<string, unknown>;

          if (event === "pipeline_start") {
            const queries = d.queries as string[];
            const lanes = d.lanes as Array<{ archetype: string; query_count: number }> | undefined;
            setQueriesUsed(queries);
            addLog(`Pipeline started — ${queries.length} planned queries`, "info");
            if (lanes?.length) {
              addLog(
                `Placement lanes: ${lanes.map((l) => `${l.archetype} (${l.query_count})`).join(", ")}`,
                "info"
              );
            }
          }

          if (event === "lane_start") {
            addLog(
              `Lane [${d.archetype}]: ${d.label ?? "starting"}`,
              "query"
            );
            setCurrentDetail(String(d.label ?? `Running ${d.archetype} lane`));
          }

          if (event === "lane_complete") {
            addLog(
              `Lane [${d.archetype}] complete — ${d.found} videos via ${d.source}`,
              "success"
            );
          }

          if (event === "channel_start") {
            addLog(`Conquest channel lookup: ${d.target}`, "query");
            setCurrentDetail(`Resolving competitor channel: ${d.target}`);
          }

          if (event === "channel_resolved") {
            addLog(
              `Channel resolved: ${d.channelTitle} (${d.target})`,
              "success"
            );
          }

          if (event === "tier_complete") {
            addLog(
              `Tier ${d.tier} complete — ${d.passed}/${d.total} passed`,
              "info"
            );
          }

          if (event === "query_start") {
            const lane = d.lane ? `[${d.lane}] ` : "";
            addLog(`${lane}Query [${d.bucket}]: "${d.query}"`, "query");
            setCurrentDetail(`Searching: ${d.query}`);
          }

          if (event === "query_done") {
            addLog(`Query done: "${d.query}" — ${d.found} raw hits`, "info");
          }

          if (event === "search_error") {
            addLog(
              `Search skipped [${d.strategy}] "${d.query}": ${d.message}`,
              "error"
            );
          }

          if (event === "video_found") {
            discoveredCount += 1;
            const v = d.video as YouTubeVideo;
            const lane = d.lane ? ` [${d.lane}]` : "";
            addLog(`Found${lane}: ${v.title.slice(0, 60)}`, "success");
            setLiveVideos((prev) => {
              if (prev.some((x) => x.video_id === v.video_id)) return prev;
              return [...prev, v];
            });
          }

          if (event === "discovery_complete") {
            updatePipelineStep("youtube_search", {
              status: "done",
              detail: `Found ${d.total} candidates`,
            });
            setOverallProgress(20);
            addLog(`Discovery complete — ${d.total} candidates ranked`, "success");
          }

          if (event === "video_enriching") {
            const tier = d.tier ? ` (${d.tier})` : "";
            updatePipelineStep("transcript", {
              status: "running",
              detail: `Enriching${tier} ${d.index}/${d.total}: ${String(d.title).slice(0, 45)}...`,
            });
            updatePipelineStep("comments", { status: "running" });
            updatePipelineStep("frame_analysis", { status: "running" });
            updatePipelineStep("brand_safety", { status: "running" });
            updatePipelineStep("context_match", { status: "running" });
            updatePipelineStep("suitability", { status: "running" });
            const pct = 25 + Math.round((Number(d.index) / Number(d.total)) * 70);
            setOverallProgress(pct);
            setCurrentDetail(`Analyzing video ${d.index}/${d.total}...`);
          }

          if (event === "video_scored") {
            const result = d.result as EnrichedVideoResult;
            updatePipelineStep("transcript", {
              status: "done",
              detail: `${result.transcript_topics[0] ?? "—"} · ${result.transcript_sentiment ?? "Neutral"} tone`,
            });
            updatePipelineStep("comments", {
              status: "done",
              detail: `${result.comments?.sentiment ?? "Neutral"} audience sentiment`,
            });
            updatePipelineStep("frame_analysis", {
              status: "done",
              detail: `Mindset ${result.frame_analysis?.mindset_score ?? "—"}%`,
            });
            updatePipelineStep("brand_safety", { status: "done", detail: "Passed" });
            updatePipelineStep("context_match", {
              status: "done",
              detail: `Match ${result.match_score}%`,
            });
            updatePipelineStep("suitability", {
              status: "done",
              detail: `${result.suitability.suitability_label} · placement ${result.placement_score}%`,
            });
            addLog(
              `Scored [${result.placement_archetype ?? "—"}]: ${result.title.slice(0, 50)} → ${result.placement_score}%`,
              "success"
            );
          }

          if (event === "video_rejected") {
            addLog(`Filtered: ${String(d.title).slice(0, 40)} — ${d.reason}`, "error");
          }

          if (event === "pipeline_complete") {
            finalResults = d.results as EnrichedVideoResult[];
            setCampaignId(String(d.campaign_id));
          }

          if (event === "error") {
            addLog(String(d.message), "error");
          }
        }
      );

      if (finalResults.length === 0) {
        throw new Error(
          discoveredCount === 0
            ? "No videos found. Try different search queries or increase search count."
            : "No videos passed enrichment thresholds. Try broader queries or lower analyze count."
        );
      }

      setResults(finalResults);
      setOverallProgress(100);
      setLiveStatus("done");
      setCurrentDetail(
        `Complete — ${finalResults.length} placements ranked by placement score`
      );
      setStep("results");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pipeline failed");
      setPipelineSteps((prev) =>
        prev.map((s) =>
          s.status === "running" ? { ...s, status: "error" } : s
        )
      );
    }
  }

  const stepIndex = Object.keys(STEP_LABELS).indexOf(step);
  const stepKeys = Object.keys(STEP_LABELS) as WizardStep[];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-blue-200/60 bg-gradient-to-r from-[#eef3ff] via-white to-[#fff5f5] p-6 shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-blue-400/10 blur-2xl" aria-hidden />
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
          Analysis Wizard
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          YouTube Placement Intelligence
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Context scrape → inventory discovery → sentiment scoring → ranked placement report
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border/70 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex min-w-[640px] items-center gap-0">
          {stepKeys.map((key, i) => {
            const done = i < stepIndex;
            const active = step === key;
            const label = STEP_LABELS[key].replace(/^\d+\s*·\s*/, "");
            return (
              <div key={key} className="flex flex-1 items-center">
                <div className="flex flex-col items-center gap-2 px-1">
                  <div
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all",
                      active && "bg-accent text-white shadow-md shadow-accent/30",
                      done && !active && "bg-accent/15 text-accent",
                      !done && !active && "bg-muted text-muted-foreground"
                    )}
                  >
                    {done && !active ? "✓" : i + 1}
                  </div>
                  <span
                    className={cn(
                      "max-w-[88px] text-center text-[10px] font-medium leading-tight",
                      active ? "text-accent" : "text-muted-foreground"
                    )}
                  >
                    {label}
                  </span>
                </div>
                {i < stepKeys.length - 1 && (
                  <div
                    className={cn(
                      "mb-5 h-0.5 flex-1 rounded-full",
                      i < stepIndex ? "bg-accent/40" : "bg-border"
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/[0.05] px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <AnimatePresence mode="wait">
        {step === "input" && (
          <motion.div
            key="input"
            initial="hidden"
            animate="visible"
            exit="hidden"
            variants={staggerContainer}
            className="space-y-6"
          >
            <motion.div variants={fadeInUp}>
              <SectionLabel>Context Intake</SectionLabel>
              <h2 className="mt-2 text-base font-semibold">
                Submit campaign context for intelligence processing
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Supports ed-tech, D2C, performance marketing, SaaS, and service brands operating in India.
              </p>
            </motion.div>

            <motion.div variants={fadeInUp}>
              <Panel
                title="Import from Knowledge Base"
                subtitle="Load saved product context instead of re-scraping"
              >
                {kbEntries.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No saved contexts yet. Run an analysis and save to Knowledge Base from the review step.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {kbEntries.map((entry) => (
                      <Button
                        key={entry.kb_id}
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={kbImporting}
                        onClick={() => importFromKnowledgeBase(entry.kb_id)}
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        {entry.name}
                      </Button>
                    ))}
                  </div>
                )}
                {kbImporting && (
                  <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Loading knowledge base…
                  </p>
                )}
              </Panel>
            </motion.div>

            <motion.div variants={fadeInUp}>
              <Panel title="Source Material" subtitle="Text, website URL, or document upload">
                <div className="mb-4 flex flex-wrap gap-2 overflow-hidden rounded-xl border border-border bg-card p-1">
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
                        "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                        inputType === id
                          ? "bg-accent/[0.08] text-accent"
                          : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  <div>
                    <Label htmlFor="raw_text">Campaign / Brand Context</Label>
                    <Textarea
                      id="raw_text"
                      value={rawText}
                      onChange={(e) => setRawText(e.target.value)}
                      placeholder="e.g. UpGrad performance marketing campaign for working professionals in Tier 1 cities. Objective: course enrollments. Competitors: Simplilearn, Coursera India..."
                    />
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div>
                      <Label htmlFor="website">Website URL</Label>
                      <Input
                        id="website"
                        type="url"
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                        placeholder="https://example.in"
                      />
                    </div>
                    <div>
                      <Label htmlFor="file">Document (.txt, .md, .csv)</Label>
                      <Input
                        id="file"
                        type="file"
                        accept=".txt,.md,.csv"
                        onChange={handleFileUpload}
                        className="cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </Panel>
            </motion.div>

            <motion.div variants={fadeInUp} className="flex justify-end">
              <Button
                onClick={handleAnalyzeContext}
                disabled={loading || (!rawText.trim() && !websiteUrl.trim())}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Running Context Agent...
                  </>
                ) : (
                  <>Run Context Engine</>
                )}
              </Button>
            </motion.div>

            {(loading || liveLogs.length > 0) && (
              <motion.div variants={fadeInUp}>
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
              </motion.div>
            )}
          </motion.div>
        )}

        {step === "review" && contextAnalysis && (
          <motion.div
            key="review"
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="space-y-4"
          >
            <motion.div variants={fadeInUp}>
              <SectionLabel>Intelligence Brief</SectionLabel>
              <h2 className="mt-2 text-base font-semibold">
                Full product intelligence — review before YouTube inventory search
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Scraped via Playwright, extracted by context agent. Confirm details before proceeding.
              </p>
            </motion.div>

            <motion.div variants={fadeInUp}>
              <ContextBriefPanel analysis={contextAnalysis} adSchedule={adSchedule} />
            </motion.div>

            <motion.div variants={fadeInUp}>
              <Panel title="YouTube Search Queries" subtitle="Edit before inventory pull">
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
                    />
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => setEditableQueries([...editableQueries, ""])}
                >
                  Add query
                </Button>
              </Panel>
            </motion.div>

            <motion.div variants={fadeInUp} className="flex flex-wrap justify-between gap-2">
              <Button variant="outline" onClick={() => setStep("input")}>
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  disabled={savingKb || !contextAnalysis}
                  onClick={saveToKnowledgeBase}
                >
                  {savingKb ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save to Knowledge Base
                </Button>
                <Button onClick={() => setStep("configure")}>
                  Configure Search
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {step === "configure" && (
          <motion.div
            key="configure"
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="space-y-6"
          >
            <motion.div variants={fadeInUp}>
              <SectionLabel>Campaign Parameters</SectionLabel>
              <h2 className="mt-2 text-base font-semibold">
                Configure targeting and inventory depth
              </h2>
            </motion.div>

            <motion.div variants={fadeInUp}>
              <Panel title="Campaign Identity" subtitle="Stored in analysis history">
                <div className="max-w-md">
                  <Label htmlFor="campaign_name">Campaign Name</Label>
                  <Input
                    id="campaign_name"
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="e.g. UpGrad Q2 Enrollment Push"
                  />
                </div>
              </Panel>
            </motion.div>

            <motion.div variants={fadeInUp}>
              <Panel title="Targeting & Budget" subtitle="Defaults optimised for Indian YouTube inventory (region: IN)">
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <Label>Campaign Goal</Label>
                    <Select
                      value={config.goal}
                      onValueChange={(v) =>
                        v && setConfig({ ...config, goal: v as CampaignConfig["goal"] })
                      }
                    >
                      <SelectTrigger className="h-9 w-full border border-border bg-card">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Sales">Sales</SelectItem>
                        <SelectItem value="Awareness">Awareness</SelectItem>
                        <SelectItem value="Consideration">Consideration</SelectItem>
                        <SelectItem value="Lead Generation">Lead Generation</SelectItem>
                        <SelectItem value="Enrollment">Enrollment</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Market</Label>
                    <Input
                      value={config.market}
                      onChange={(e) => setConfig({ ...config, market: e.target.value })}
                      placeholder="India — Metro / Tier 1 / Pan-India"
                    />
                  </div>
                  <div>
                    <Label>Budget (INR)</Label>
                    <Input
                      type="number"
                      value={config.budget}
                      onChange={(e) =>
                        setConfig({ ...config, budget: Number(e.target.value) })
                      }
                    />
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {formatINR(config.budget)}
                    </p>
                  </div>
                  <div>
                    <Label>YouTube Region Code</Label>
                    <Input
                      value={config.region_code}
                      onChange={(e) =>
                        setConfig({ ...config, region_code: e.target.value })
                      }
                      placeholder="IN"
                    />
                  </div>
                  <div>
                    <Label>Age Range</Label>
                    <Input
                      value={config.age_range}
                      onChange={(e) =>
                        setConfig({ ...config, age_range: e.target.value })
                      }
                      placeholder="18-34, 25-44..."
                    />
                  </div>
                  <div>
                    <Label>Gender</Label>
                    <Input
                      value={config.gender}
                      onChange={(e) =>
                        setConfig({ ...config, gender: e.target.value })
                      }
                      placeholder="All, Male, Female..."
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Interests (comma-separated)</Label>
                    <Input
                      value={interestsInput}
                      onChange={(e) => setInterestsInput(e.target.value)}
                      placeholder="JEE, UPSC, MBA, Tech, Finance..."
                    />
                  </div>
                  <div>
                    <Label>Videos to search on YouTube</Label>
                    <Input
                      type="number"
                      min={5}
                      max={100}
                      value={config.videos_to_search}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          videos_to_search: Number(e.target.value),
                        })
                      }
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      How many candidate videos to fetch (5–100)
                    </p>
                  </div>
                  <div>
                    <Label>Videos to deep-analyze</Label>
                    <Input
                      type="number"
                      min={1}
                      max={30}
                      value={config.videos_to_analyze}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          videos_to_analyze: Number(e.target.value),
                        })
                      }
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      Transcript + match analysis per video (1–30)
                    </p>
                  </div>
                </div>
              </Panel>
            </motion.div>

            <motion.div variants={fadeInUp} className="flex justify-between">
              <Button variant="outline" onClick={() => setStep("review")}>
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button
                onClick={runPipeline}
                disabled={!config.market.trim()}
              >
                <Search className="h-4 w-4" />
                Execute Inventory Search
              </Button>
            </motion.div>
          </motion.div>
        )}

        {step === "pipeline" && (
          <motion.div
            key="pipeline"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            <PipelineProgress
              steps={pipelineSteps}
              overallProgress={overallProgress}
              currentDetail={currentDetail}
            />
            <LiveExecutionView
              title="YouTube Discovery · Live Inventory Feed"
              screenshot={liveScreenshot}
              screenshots={liveScreenshots}
              activeScreenshotIndex={activeScreenshotIndex}
              onScreenshotSelect={setActiveScreenshotIndex}
              featuredPreview={
                liveVideos.length > 0 && liveVideos[liveVideos.length - 1].thumbnail_url
                  ? {
                      image: liveVideos[liveVideos.length - 1].thumbnail_url!,
                      title: liveVideos[liveVideos.length - 1].title,
                    }
                  : null
              }
              awaitingMessage="Scanning YouTube inventory..."
              logs={liveLogs}
              status={liveStatus}
            >
              {liveVideos.length > 0 && (
                <div className="border-t border-border p-2">
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    Candidates Found ({liveVideos.length})
                  </p>
                  <div className="flex gap-1 overflow-x-auto pb-1">
                    {liveVideos.map((v) => (
                      <div
                        key={v.video_id}
                        className="shrink-0 overflow-hidden rounded-md border border-border bg-muted/30"
                        title={v.title}
                      >
                        {v.thumbnail_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={v.thumbnail_url}
                            alt=""
                            className="h-12 w-20 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-20 items-center justify-center text-[10px] text-muted-foreground">
                            —
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </LiveExecutionView>
          </motion.div>
        )}

        {step === "results" && (
          <motion.div
            key="results"
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="space-y-6"
          >
            <motion.div variants={fadeInUp}>
              <SectionLabel>Placement Report</SectionLabel>
              <h2 className="mt-2 text-base font-semibold">
                Ranked YouTube inventory — context-matched for {contextAnalysis?.entity_name ?? "campaign"}
              </h2>
              {queriesUsed.length > 0 && (
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  QUERIES: {queriesUsed.join(" | ")}
                </p>
              )}
            </motion.div>

            {adSchedule && (
              <motion.div variants={fadeInUp}>
                <Panel
                  title="Campaign Ad Schedule (IST)"
                  subtitle="Recommended flight, dayparts, and creative length for India"
                >
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                    <div>
                      <p className="data-label">Dayparts (IST)</p>
                      <p className="mt-1">{adSchedule.primary_dayparts_ist.join(" · ")}</p>
                    </div>
                    <div>
                      <p className="data-label">Best Days</p>
                      <p className="mt-1">{adSchedule.best_days.join(" · ")}</p>
                    </div>
                    <div>
                      <p className="data-label">Flight</p>
                      <p className="mt-1">{adSchedule.campaign_flight_weeks} weeks</p>
                    </div>
                    <div>
                      <p className="data-label">Format</p>
                      <p className="mt-1 font-medium">{adSchedule.primary_ad_format}</p>
                    </div>
                    <div>
                      <p className="data-label">Creative Length</p>
                      <p className="mt-1">{adSchedule.recommended_creative_length}</p>
                    </div>
                    <div>
                      <p className="data-label">Run Duration</p>
                      <p className="mt-1">{adSchedule.optimal_run_duration}</p>
                    </div>
                  </div>
                  <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
                    {adSchedule.rationale}
                  </p>
                </Panel>
              </motion.div>
            )}

            <motion.div variants={fadeInUp}>
              <VideoResultsList videos={results} budgetInr={config.budget} />
            </motion.div>

            <motion.div variants={fadeInUp} className="flex flex-wrap justify-between gap-2">
              <Button variant="outline" onClick={() => setStep("configure")}>
                <ArrowLeft className="h-4 w-4" />
                Reconfigure
              </Button>
              <div className="flex flex-wrap gap-2">
                {campaignId && (
                  <Link href={`/campaign/history/${campaignId}`}>
                    <Button variant="outline">View in History</Button>
                  </Link>
                )}
                <Button variant="outline" onClick={() => setStep("input")}>
                  New Analysis
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
