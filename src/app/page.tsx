export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-6 text-zinc-100">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-900/70 p-8 shadow-2xl">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Phase 1 Ready • Next.js 16.4 + Turbopack + Tailwind v4
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-white">
          PromptCrash
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          AI Agent Flight Simulator — Adversarial Stress-Tester &amp; Prompt
          Hardening Lab.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3 text-xs text-zinc-300">
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
            <span className="block font-semibold text-white">Framework</span>
            Next.js 16 App Router
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
            <span className="block font-semibold text-white">Styling</span>
            Tailwind CSS v4 + Geist
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
            <span className="block font-semibold text-white">Security</span>
            .gitignore + .env.example
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
            <span className="block font-semibold text-white">Next Phase</span>
            shadcn/ui Mission Control
          </div>
        </div>
      </div>
    </main>
  );
}
