"use client";

import { CheckCircle2, Circle, Loader2, XCircle } from "lucide-react";
import { Panel } from "@/components/design-system";
import { Progress } from "@/components/ui/progress";
import type { PipelineStepStatus } from "@/lib/types/context";
import { cn } from "@/lib/utils";

export function PipelineProgress({
  steps,
  overallProgress,
  currentDetail,
}: {
  steps: PipelineStepStatus[];
  overallProgress: number;
  currentDetail?: string;
}) {
  return (
    <Panel
      title="Analysis Pipeline"
      subtitle="Live execution log — all steps run against YouTube Data API"
      action={
        <span className="font-mono text-xs font-semibold text-accent">
          {overallProgress}%
        </span>
      }
    >
      <Progress value={overallProgress} className="mb-4 h-1" />
      {currentDetail && (
        <p className="mb-4 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          {currentDetail}
        </p>
      )}

      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            <th className="table-head w-10">St</th>
            <th className="table-head">Module</th>
            <th className="table-head hidden md:table-cell">Operation</th>
            <th className="table-head">Output</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((step) => (
            <tr
              key={step.id}
              className={cn(
                step.status === "running" && "bg-accent/[0.04]",
                step.status === "error" && "bg-destructive/[0.04]"
              )}
            >
              <td className="table-cell">
                {step.status === "running" && (
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                )}
                {step.status === "done" && (
                  <CheckCircle2 className="h-4 w-4 text-accent" />
                )}
                {step.status === "error" && (
                  <XCircle className="h-4 w-4 text-destructive" />
                )}
                {step.status === "pending" && (
                  <Circle className="h-4 w-4 text-muted-foreground/30" />
                )}
              </td>
              <td className="table-cell font-medium">{step.label}</td>
              <td className="table-cell hidden text-muted-foreground md:table-cell">
                {step.description}
              </td>
              <td className="table-cell text-xs text-accent">
                {step.detail ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
