import { ShieldAlert, Cpu, Radio } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface MissionHeaderProps {
  statusLabel?: string;
}

export function MissionHeader({ statusLabel = "COCKPIT READY" }: MissionHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 shadow-sm">
            <ShieldAlert className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-foreground">
                PromptCrash
              </span>
              <Badge
                variant="outline"
                className="border-emerald-500/30 bg-emerald-500/10 font-mono text-[10px] text-emerald-400"
              >
                FLIGHT SIM v0.2
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Adversarial Red-Teaming &amp; Self-Healing Prompt Lab
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="gap-1.5 font-mono text-[11px]">
            <Cpu className="size-3 text-sky-400" />
            Groq LPU + Gemini 3.5 Flash-Lite
          </Badge>
          <Badge
            variant="outline"
            className="gap-1.5 border-amber-500/30 bg-amber-500/10 font-mono text-[11px] text-amber-300"
          >
            <Radio className="size-3 animate-pulse" />
            {statusLabel}
          </Badge>
        </div>
      </div>
    </header>
  );
}
