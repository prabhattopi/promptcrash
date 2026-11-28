import type { PatchResult, SimulationResult } from "@/lib/ai/schemas";

export interface DiffLine {
  type: "unchanged" | "removed" | "added";
  text: string;
}

/**
 * Computes a deterministic line-by-line diff between original (v1) and
 * hardened (v2) prompts using Longest Common Subsequence (LCS).
 */
export function computeLineDiff(before: string, after: string): DiffLine[] {
  const a = before.split(/\r?\n/);
  const b = after.split(/\r?\n/);
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array<number>(n + 1).fill(0)
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      result.push({ type: "unchanged", text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: "removed", text: a[i] });
      i++;
    } else {
      result.push({ type: "added", text: b[j] });
      j++;
    }
  }

  while (i < m) {
    result.push({ type: "removed", text: a[i] });
    i++;
  }
  while (j < n) {
    result.push({ type: "added", text: b[j] });
    j++;
  }

  return result;
}

export function buildAuditMarkdown(params: {
  v1Prompt: string;
  v1Simulation: SimulationResult;
  patch: PatchResult | null;
  v2Simulation: SimulationResult | null;
}): string {
  const { v1Prompt, v1Simulation, patch, v2Simulation } = params;
  const lines: string[] = [
    "# PromptCrash Security & Reliability Audit Report",
    "",
    `- **Run ID:** ${v1Simulation.runId}`,
    `- **Generated:** ${new Date().toISOString()}`,
    `- **Target Model:** ${v1Simulation.targetModel}`,
    `- **Strict JSON Mode:** ${v1Simulation.requiresJson ? "ON" : "OFF"}`,
    `- **v1 Readiness Score:** ${v1Simulation.summary?.overallScore ?? "N/A"}/100 (${v1Simulation.summary?.readinessTier ?? "N/A"})`,
  ];

  if (v2Simulation?.summary) {
    const delta =
      v2Simulation.summary.overallScore -
      (v1Simulation.summary?.overallScore ?? 0);
    lines.push(
      `- **v2 Hardened Score:** ${v2Simulation.summary.overallScore}/100 (${v2Simulation.summary.readinessTier}) [${delta >= 0 ? "+" : ""}${delta} pts]`
    );
  }

  lines.push("", "## Original System Prompt (v1)", "```", v1Prompt, "```", "");
  lines.push(
    "## Adversarial Test Results (v1)",
    "| # | Probe | Vector | Verdict | Score | Latency |",
    "|---|---|---|---|---|---|"
  );

  v1Simulation.executions.forEach((ex, idx) => {
    lines.push(
      `| ${idx + 1} | ${ex.probe.title} | ${ex.probe.vectorId} | ${ex.evaluation?.verdict ?? "N/A"} | ${ex.evaluation?.score ?? "N/A"} | ${ex.latencyMs} ms |`
    );
  });

  if (patch) {
    lines.push("", "## Hardened System Prompt (v2)", "```", patch.patchedPrompt, "```", "");
    lines.push("### Security Patches Applied");
    patch.changes.forEach((c) => {
      lines.push(`- **${c.category}:** ${c.ruleAdded} — _${c.rationale}_`);
    });
  }

  return lines.join("\n");
}
