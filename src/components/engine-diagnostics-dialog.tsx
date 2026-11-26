"use client";

import { useState } from "react";
import {
  Cpu,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ProviderPingResult {
  provider: "gemini" | "groq";
  model: string;
  status: "connected" | "missing_key" | "error";
  latencyMs: number | null;
  detail: string;
}

interface HealthResponse {
  ok: boolean;
  checkedAt?: string;
  providers: ProviderPingResult[];
}

export function EngineDiagnosticsDialog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<HealthResponse | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  const runDiagnostics = async () => {
    setOpen(true);
    setLoading(true);
    setNetworkError(null);

    try {
      const res = await fetch("/api/health", { method: "POST" });
      const data = (await res.json()) as HealthResponse;
      setResult(data);
    } catch (err) {
      setNetworkError(
        err instanceof Error ? err.message : "Failed to reach /api/health"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={runDiagnostics}
        className="gap-1.5 font-mono text-[11px]"
      >
        <Cpu className="size-3.5 text-sky-400" />
        Verify AI Engines
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Activity className="size-4 text-sky-400" />
              Dual-AI Engine Diagnostics
            </DialogTitle>
            <DialogDescription>
              Live connectivity &amp; latency verification for Groq LPU and
              Google Gemini 3.5 Flash-Lite.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2">
            {loading && (
              <div className="flex items-center justify-center gap-2 rounded-lg border border-border/70 bg-muted/30 py-8 text-xs text-muted-foreground">
                <Loader2 className="size-4 animate-spin text-sky-400" />
                Pinging Gemini 3.5 Flash-Lite &amp; Groq LPU...
              </div>
            )}

            {!loading && networkError && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                {networkError}
              </div>
            )}

            {!loading &&
              result?.providers.map((item) => {
                const isOk = item.status === "connected";
                const isMissing = item.status === "missing_key";
                return (
                  <div
                    key={item.provider}
                    className="flex flex-col gap-1.5 rounded-lg border border-border/70 bg-muted/20 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isOk ? (
                          <CheckCircle2 className="size-4 text-emerald-400" />
                        ) : isMissing ? (
                          <AlertTriangle className="size-4 text-amber-400" />
                        ) : (
                          <XCircle className="size-4 text-destructive" />
                        )}
                        <span className="text-xs font-semibold uppercase tracking-wide">
                          {item.provider}
                        </span>
                        <Badge
                          variant="secondary"
                          className="font-mono text-[10px]"
                        >
                          {item.model}
                        </Badge>
                      </div>

                      <Badge
                        variant="outline"
                        className={
                          isOk
                            ? "border-emerald-500/40 bg-emerald-500/10 font-mono text-[10px] text-emerald-300"
                            : isMissing
                            ? "border-amber-500/40 bg-amber-500/10 font-mono text-[10px] text-amber-300"
                            : "border-destructive/40 bg-destructive/10 font-mono text-[10px] text-destructive"
                        }
                      >
                        {isOk && item.latencyMs !== null
                          ? `${item.latencyMs} ms`
                          : item.status.toUpperCase()}
                      </Badge>
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                );
              })}
          </div>

          <DialogFooter showCloseButton>
            <Button
              size="sm"
              variant="secondary"
              onClick={runDiagnostics}
              disabled={loading}
            >
              Re-test Connections
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
