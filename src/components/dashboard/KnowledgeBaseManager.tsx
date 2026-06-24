"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { ContextBriefPanel } from "@/components/campaign/ContextBriefPanel";
import { KnowledgeBaseCreateFlow } from "@/components/dashboard/KnowledgeBaseCreateFlow";
import { Button } from "@/components/ui/button";
import type { KnowledgeBaseEntry } from "@/lib/types/knowledge-base";
import {
  EmptyState,
  LoadingState,
  PageHeader,
  WorkspaceCard,
} from "@/components/dashboard/workspace-ui";
import { formatISTDateShort } from "@/lib/format/india";
import { cn } from "@/lib/utils";

type PanelMode = "empty" | "view" | "create" | "refresh";

export function KnowledgeBaseManager() {
  const [entries, setEntries] = useState<KnowledgeBaseEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<KnowledgeBaseEntry | null>(null);
  const [panelMode, setPanelMode] = useState<PanelMode>("empty");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/knowledge-base")
      .then((r) => r.json())
      .then((data: { entries?: KnowledgeBaseEntry[] }) => {
        setEntries(data.entries ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setSelected(null);
    setPanelMode("create");
  }

  function openView(entry: KnowledgeBaseEntry) {
    setSelected(entry);
    setPanelMode("view");
  }

  function openRefresh() {
    if (!selected) return;
    setPanelMode("refresh");
  }

  function handleSaved(entry: KnowledgeBaseEntry) {
    setEntries((prev) => {
      const rest = prev.filter((e) => e.kb_id !== entry.kb_id);
      return [entry, ...rest];
    });
    setSelected(entry);
    setPanelMode("view");
  }

  function handleCancelFlow() {
    setPanelMode(selected ? "view" : "empty");
  }

  async function handleDelete(kbId: string) {
    if (!confirm("Delete this knowledge base entry?")) return;
    setDeleting(kbId);
    try {
      const res = await fetch(`/api/knowledge-base/${kbId}`, { method: "DELETE" });
      if (res.ok) {
        setEntries((prev) => prev.filter((e) => e.kb_id !== kbId));
        if (selected?.kb_id === kbId) {
          setSelected(null);
          setPanelMode("empty");
        }
      }
    } finally {
      setDeleting(null);
    }
  }

  const filtered = entries.filter((e) => {
    const q = search.toLowerCase();
    if (!q) return true;
    return (
      e.name.toLowerCase().includes(q) ||
      e.entity_name.toLowerCase().includes(q) ||
      e.context?.summary?.toLowerCase().includes(q) ||
      e.description?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader
        banner
        eyebrow="Data"
        title="Knowledge Base"
        description="Build product context with the same scrape + AI pipeline as New Analysis. Save here for reuse — no YouTube search on this page."
        action={
          <Button
            type="button"
            onClick={openCreate}
            className="h-11 rounded-xl bg-gradient-to-r from-violet-600 to-accent px-5 text-white shadow-lg shadow-violet-500/20 hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            Add Entry
          </Button>
        }
      />

      {(panelMode === "create" || panelMode === "refresh") && (
        <KnowledgeBaseCreateFlow
          mode={panelMode}
          existingEntry={panelMode === "refresh" ? selected ?? undefined : undefined}
          onSaved={handleSaved}
          onCancel={handleCancelFlow}
        />
      )}

      {panelMode !== "create" && panelMode !== "refresh" && (
        <div className="grid gap-6 xl:grid-cols-[minmax(300px,380px)_1fr]">
          <WorkspaceCard
            title="Saved Contexts"
            subtitle={`${entries.length} entries`}
            accent="violet"
            action={
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <button
                  type="button"
                  onClick={openCreate}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-200 bg-violet-50 text-violet-600 transition-colors hover:bg-violet-100 xl:hidden"
                  aria-label="Add entry"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <div className="relative min-w-0 flex-1 sm:min-w-[160px]">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="search"
                    placeholder="Search…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-9 w-full rounded-xl border border-border bg-white pl-8 pr-2 text-xs shadow-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
                  />
                </div>
              </div>
            }
            noPadding
          >
          {loading ? (
            <LoadingState label="Loading contexts…" />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title={entries.length === 0 ? "No contexts saved" : "No matches"}
              description="Add an entry — scrape a website or upload a brief, then save the AI intelligence brief."
              action={
                entries.length === 0 ? (
                  <Button
                    type="button"
                    onClick={openCreate}
                    className="rounded-xl bg-gradient-to-r from-violet-600 to-accent text-white hover:brightness-110"
                  >
                    <Plus className="h-4 w-4" />
                    Add first entry
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="max-h-[calc(100vh-280px)] overflow-y-auto p-2">
              {filtered.map((entry) => (
                <button
                  key={entry.kb_id}
                  type="button"
                  onClick={() => openView(entry)}
                  className={cn(
                    "mb-2 w-full rounded-xl border px-3.5 py-3.5 text-left transition-all",
                    selected?.kb_id === entry.kb_id && panelMode === "view"
                      ? "border-violet-300 bg-gradient-to-br from-violet-50 to-white shadow-sm"
                      : "border-transparent bg-white/60 hover:border-border hover:bg-white hover:shadow-sm"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-sm font-bold text-violet-600">
                      {(entry.context?.entity_name ?? entry.name).charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{entry.name}</p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {entry.context?.entity_name ?? entry.entity_name}
                      </p>
                      <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                        {entry.context?.summary?.slice(0, 100) ?? entry.description ?? "—"}
                      </p>
                      <p className="mt-1.5 text-[10px] text-muted-foreground">
                        {formatISTDateShort(entry.updated_at)}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </WorkspaceCard>

        <div className="min-w-0">
          {selected && panelMode === "view" && (
            <div className="space-y-5">
              <WorkspaceCard
                title={selected.name}
                subtitle={
                  selected.context?.entity_name
                    ? `${selected.context.entity_name} · ${selected.context.industry || "—"} · ${selected.context.intent_level} intent`
                    : selected.entity_name
                }
                accent="violet"
                action={
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/campaign/new?kb=${selected.kb_id}`}>
                      <Button
                        size="sm"
                        className="rounded-xl bg-gradient-to-r from-accent to-[#4d7cff] text-white hover:brightness-110"
                      >
                        Use in Analysis
                      </Button>
                    </Link>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-xl"
                      onClick={openRefresh}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Re-scrape
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-xl"
                      disabled={deleting === selected.kb_id}
                      onClick={() => handleDelete(selected.kb_id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                }
              />

              {selected.context?.scraped_sources && selected.context.scraped_sources.length > 0 && (
                <WorkspaceCard title="Scraped Sources" subtitle="Pages ingested by Playwright" accent="blue">
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {selected.context.scraped_sources.map((s) => (
                      <li
                        key={s.url}
                        className="truncate rounded-lg border border-border/60 bg-slate-50/80 px-3 py-2 text-xs text-muted-foreground"
                      >
                        <span className="font-medium text-foreground">{s.title}</span>
                        <span className="mx-1">·</span>
                        {s.char_count.toLocaleString()} chars
                      </li>
                    ))}
                  </ul>
                </WorkspaceCard>
              )}

              <WorkspaceCard title="Product Intelligence" accent="neutral" noPadding>
                <div className="p-1">
                  <ContextBriefPanel
                    analysis={selected.context}
                    adSchedule={selected.ad_schedule}
                  />
                </div>
              </WorkspaceCard>
            </div>
          )}

          {panelMode === "empty" && (
            <WorkspaceCard accent="violet">
              <EmptyState
                icon={BookOpen}
                title="Add or select a context"
                description="Run the same context engine as New Analysis — scrape, generate an intelligence brief, and save it here."
                action={
                  <Button
                    type="button"
                    onClick={openCreate}
                    className="rounded-xl bg-gradient-to-r from-violet-600 to-accent text-white hover:brightness-110"
                  >
                    <Plus className="h-4 w-4" />
                    Add Entry
                  </Button>
                }
              />
            </WorkspaceCard>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
