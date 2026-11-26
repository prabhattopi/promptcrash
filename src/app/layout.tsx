import type { Metadata } from "next";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: "PromptCrash — AI Agent Flight Simulator",
  description:
    "Adversarial Red-Teaming, Stress-Testing & Auto-Hardening Flight Simulator for LLM Prompts and AI Agents.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
