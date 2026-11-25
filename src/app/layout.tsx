import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PromptCrash — AI Agent Flight Simulator",
  description:
    "Adversarial Red-Teaming, Stress-Testing & Auto-Hardening Flight Simulator for LLM Prompts and AI Agents.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 font-sans">
        {children}
      </body>
    </html>
  );
}
