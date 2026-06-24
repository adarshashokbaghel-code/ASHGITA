"use client";

import { Panel, StatBlock } from "@/components/design-system";
import { formatINR } from "@/lib/format/india";
import type { AdScheduleRecommendation, ContextAnalysis } from "@/lib/types/context";

export function ContextBriefPanel({
  analysis,
  adSchedule,
}: {
  analysis: ContextAnalysis;
  adSchedule?: AdScheduleRecommendation | null;
}) {
  const pd = analysis.product_details;

  return (
    <div className="workspace-surface space-y-px bg-border">
      <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
        <StatBlock label="Entity" value={analysis.entity_name} hint={analysis.entity_type} />
        <StatBlock label="Industry" value={analysis.industry} hint={analysis.category} />
        <StatBlock label="Intent" value={analysis.intent_level} accent />
        <StatBlock
          label="Sources Scraped"
          value={String(analysis.scraped_sources.length)}
          hint="Playwright pages"
        />
      </div>

      <Panel title="Executive Summary">
        <p className="text-xs leading-relaxed">{analysis.summary}</p>
      </Panel>

      <div className="grid gap-px bg-border lg:grid-cols-2">
        <Panel title="Product Intelligence" subtitle={pd.brand_name}>
          <div className="space-y-3 text-xs">
            {pd.tagline && (
              <p className="font-medium text-accent">{pd.tagline}</p>
            )}
            <p className="leading-relaxed text-muted-foreground">{pd.full_description}</p>
            {pd.pricing && (
              <div>
                <p className="data-label">Pricing</p>
                <p className="mt-1">{pd.pricing}</p>
              </div>
            )}
            {pd.pricing_plans && pd.pricing_plans.length > 0 && (
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="table-head">Plan</th>
                    <th className="table-head">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {pd.pricing_plans.map((p) => (
                    <tr key={p.name}>
                      <td className="table-cell">{p.name}</td>
                      <td className="table-cell">{p.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Panel>

        <Panel title="Offerings & Features">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="data-label">Offerings</p>
              <ul className="mt-1 space-y-0.5 text-xs">
                {pd.offerings.map((o) => (
                  <li key={o}>· {o}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="data-label">Features</p>
              <ul className="mt-1 space-y-0.5 text-xs">
                {pd.features.map((f) => (
                  <li key={f}>· {f}</li>
                ))}
              </ul>
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-px bg-border lg:grid-cols-3">
        <Panel title="Target Customers">
          <ul className="space-y-0.5 text-xs">
            {pd.target_customers.map((t) => (
              <li key={t}>· {t}</li>
            ))}
          </ul>
        </Panel>
        <Panel title="Differentiators">
          <ul className="space-y-0.5 text-xs">
            {pd.differentiators.map((d) => (
              <li key={d}>· {d}</li>
            ))}
          </ul>
        </Panel>
        <Panel title="Competitors">
          <ul className="space-y-0.5 text-xs">
            {analysis.competitors.map((c) => (
              <li key={c}>· {c}</li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-px bg-border lg:grid-cols-2">
        <Panel title="Pain Points · Value Props">
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <ul className="space-y-0.5">
              {analysis.pain_points.map((p) => (
                <li key={p}>· {p}</li>
              ))}
            </ul>
            <ul className="space-y-0.5">
              {analysis.value_propositions.map((v) => (
                <li key={v}>· {v}</li>
              ))}
            </ul>
          </div>
        </Panel>
        <Panel title="Mindset Signals · Brand Safety Themes">
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div>
              <p className="data-label">Viewer Mindsets</p>
              <ul className="mt-1 space-y-0.5">
                {analysis.mindset_signals.map((m) => (
                  <li key={m}>· {m}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="data-label">GARM-Aligned Themes</p>
              <ul className="mt-1 space-y-0.5">
                {analysis.brand_safety_themes.map((t) => (
                  <li key={t}>· {t}</li>
                ))}
              </ul>
            </div>
          </div>
        </Panel>
      </div>

      {analysis.scraped_sources.length > 0 && (
        <Panel title="Scraped Sources" noPadding>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="table-head">Page</th>
                <th className="table-head">URL</th>
                <th className="table-head">Chars</th>
              </tr>
            </thead>
            <tbody>
              {analysis.scraped_sources.map((s) => (
                <tr key={s.url}>
                  <td className="table-cell font-medium">{s.title}</td>
                  <td className="table-cell max-w-[200px] truncate text-xs text-muted-foreground">
                    {s.url}
                  </td>
                  <td className="table-cell font-mono text-xs">
                    {s.char_count.toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      {adSchedule && (
        <Panel title="Campaign Ad Schedule (IST)" subtitle="India-optimised flight recommendation">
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
              <p className="data-label">Flight Duration</p>
              <p className="mt-1">{adSchedule.campaign_flight_weeks} weeks</p>
            </div>
            <div>
              <p className="data-label">Primary Format</p>
              <p className="mt-1 font-medium">{adSchedule.primary_ad_format}</p>
            </div>
            <div>
              <p className="data-label">Creative Length</p>
              <p className="mt-1">{adSchedule.recommended_creative_length}</p>
            </div>
            <div>
              <p className="data-label">Frequency Cap</p>
              <p className="mt-1">{adSchedule.frequency_cap}</p>
            </div>
            {adSchedule.recommended_daily_budget_inr && (
              <div>
                <p className="data-label">Suggested Daily Budget</p>
                <p className="mt-1 font-medium">
                  {formatINR(adSchedule.recommended_daily_budget_inr)}
                </p>
              </div>
            )}
            <div className="sm:col-span-2">
              <p className="data-label">Run Duration</p>
              <p className="mt-1">{adSchedule.optimal_run_duration}</p>
            </div>
          </div>
          <p className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
            {adSchedule.rationale}
          </p>
        </Panel>
      )}
    </div>
  );
}
