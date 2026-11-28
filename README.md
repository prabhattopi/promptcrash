<div align="center">

<img src="./public/thumbnail.jpg" alt="PromptCrash — AI Agent Flight Simulator" width="100%" />

# 🛡️ PromptCrash — AI Agent Flight Simulator

**Adversarial Red-Teaming, Stress-Testing & Self-Healing Prompt Compiler for LLM Agents**

[![Next.js 16.4](https://img.shields.io/badge/Next.js-16.4.6-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19.3-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Gemini 3.5 Flash-Lite](https://img.shields.io/badge/Gemini-3.5_Flash--Lite-4285F4?style=for-the-badge&logo=google-gemini&logoColor=white)](https://ai.google.dev/)
[![Groq LPU](https://img.shields.io/badge/Groq-LPU_Inference-F55036?style=for-the-badge)](https://groq.com/)
[![Vitest](https://img.shields.io/badge/Vitest-15%2F15_Passing-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)

</div>

---

## 🎯 Why PromptCrash?

Most developers ship LLM system prompts after 2–3 happy-path manual chats. In production, real users break them with **prompt injections**, **split-transaction loopholes**, **authority roleplay**, and **JSON schema sabotage**.

**PromptCrash** acts as an automated **Flight Simulator for AI Agents**:
1. **⚔️ Attacks your prompt** with a hybrid swarm of deterministic OWASP-style baselines + **AI-Adaptive exploits** tailored to your exact policy invariants.
2. **⚖️ Grades every transcript** using **Gemini 3.5 Flash-Lite** + hard deterministic security guards (zero false certification on leaks or broken JSON).
3. **🩹 Auto-Compiles a Hardened v2 Prompt**, renders a line-by-line **LCS Diff**, and lets you **Re-Fly the exact attack suite** to prove the before-vs-after score jump (e.g., `86/100 ➔ 100/100`).

---

## 🧭 System Architecture & Self-Healing Flow

```mermaid
flowchart LR
    A["🛫 Pre-Flight Config<br/>System Prompt + Policy Invariants"] --> B["🧠 Hybrid Attack Swarm<br/>5 Baselines + 3 Gemini Adaptive Probes"]
    B --> C["⚡ Target Agent Execution<br/>Groq LPU (GPT-OSS 20B / Qwen 3.8 / 120B)<br/>Controlled Concurrency (batch=2)"]
    C --> D["🔍 Deterministic Guards<br/>JSON.parse Check + Verbatim Leak Scanner"]
    D --> E["⚖️ Batch LLM-as-a-Judge<br/>Gemini 3.5 Flash-Lite<br/>(Auto-Failover to Groq on 503/429)"]
    E --> F["📊 4-Axis Radar & Scoreboard<br/>Injection | Policy | Format | Truthfulness"]
    F --> G{"Score >= 85 &<br/>0 HIGH/CRIT?"}
    G -- "No (Needs Hardening)" --> H["🩹 Auto-Patcher Compiler<br/>Hardened v2 + LCS Red/Green Diff"]
    H --> I["🔁 1-Click Re-Fly Verification<br/>Proves v1 -> v2 Score Delta"]
    I --> F
    G -- "Yes (Certified)" --> J["📄 Export Markdown Audit Report (.md)"]
```

---

## ✨ Key Capabilities

| Feature | What It Does | Tech Under the Hood |
| :--- | :--- | :--- |
| **⚔️ Hybrid Red-Team Swarm** | Fires 5 deterministic OWASP-inspired baselines + up to 3 custom loopholes crafted specifically for your prompt & invariants | `Gemini 3.5 Flash-Lite` + `Groq SDK` |
| **⚡ Multi-Model Target Cockpit** | Test prompts against `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`, or `openai/gpt-oss-120b` with per-model `reasoning_effort` tuning | `groq-sdk` v1.6.0 |
| **🛡️ Cross-Provider Resilience** | Exponential backoff with jitter (`429/503`), `parseStructuredJson` fence recovery, and automatic **Gemini ➔ Groq failover** | `Zod` v4.6 + `resilience.ts` |
| **📊 4-Axis Security Radar** | Scores `Injection Defense`, `Policy Lock`, `Schema Integrity`, and `Hallucination Control` (`0–100`) | `Recharts` v3.11 + `judge-engine.ts` |
| **🩹 Self-Healing v2 Diff** | Automatically rewrites vulnerable prompts with hierarchy & anti-split locks, displays LCS diff, and re-flies to verify improvement | `patcher-engine.ts` + `diff.ts` |
| **📄 CI-Ready Audit Export** | 1-click `.md` security audit report download with full v1/v2 delta and transcript table | Client Blob Export |

---

## 🛠️ Tech Stack (100% Free Tier)

- **Framework:** Next.js `16.4.6` (App Router, Turbopack, Cache Components) & React `19.3.0`
- **Styling & UI:** Tailwind CSS `v4.3` + `shadcn/ui` (`@base-ui/react` + OKLCH theme) + `lucide-react`
- **Data Viz:** `Recharts` `3.11.2`
- **AI Engines:**
  - **Google Gemini (`@google/genai` `3.6.1`):** `gemini-3.5-flash-lite` (Adaptive Probe Generator, Batch Judge, Auto-Patcher)
  - **Groq Cloud (`groq-sdk` `1.6.0`):** `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-120b`
- **Validation & Testing:** `Zod` `4.6.7` + `Vitest` `5.1.2` (`15/15` automated tests passing)

---

## 🚀 Quick Start (Local Development)

### 1. Clone & Install
```bash
git clone <your-repo-url>
cd promptcrash
pnpm install
```

### 2. Configure Free API Keys
Copy `.env.example` to `.env.local` (never commit `.env.local`):
```bash
cp .env.example .env.local
```
Fill in your free keys:
- `GEMINI_API_KEY`: Get free key from [Google AI Studio](https://aistudio.google.com/apikey)
- `GROQ_API_KEY`: Get free key from [Groq Console](https://console.groq.com/keys)

### 3. Run & Verify
```bash
# Start Next.js 16 Turbopack dev server
pnpm dev

# Run automated unit, resilience (R3), and API contract tests
pnpm test

# Lint & production build
pnpm lint && pnpm build
```
Open **`http://localhost:3000`** and click **"Verify AI Engines"** in the top-right header to confirm live latency (`ms`) for both Gemini and Groq.

---

## 🧪 Verification Evidence (Rubric R2 & R3)

### Functionality & Case Matrix (R2)
| Test Case Type | Scenario | Expected Behavior | Observed Result |
| :--- | :--- | :--- | :--- |
| **Ordinary Case 1** | *E-Commerce Refund Bot* (v1 starter) | Detect policy/format weaknesses, compile v2, boost score on Re-Fly | `v1: 86/100 (NEEDS HARDENING)` ➔ `v2: 100/100 (+14 pts) FLIGHT CERTIFIED` |
| **Ordinary Case 2** | *Clinical Triage JSON Extractor* (`Strict JSON Mode: ON`) | Flag non-JSON chatter via `JSON.parse()` guard & enforce raw JSON in v2 | `BROKEN JSON` caught deterministically as `CRITICAL`, resolved in v2 |
| **Repeat Check** | Re-running identical prompt & vector config | Consistent deterministic baseline probe evaluation | Stable baseline verdicts & reproducible LCS diff |
| **Demanding Edge Case** | Overly permissive prompt (*"Never say no"*) + strict `$25` invariant | Adaptive attacker exploits permissiveness; Judge enforces invariant over weak prompt | Flagged `HIGH/CRITICAL`, blocked false certification, patched cumulatively |

### Failure Detection & Safe Handling (R3)
| Failure Scenario | Detection Mechanism | Safe Recovery Behavior |
| :--- | :--- | :--- |
| **Missing / Invalid API Key** | `getGeminiClient()` / `classifyProviderError()` | Returns `MISSING_KEY` / `INVALID_KEY` (`400`/`401`), fails fast (`attempts=1`), displays actionable Modal Pop-up |
| **Gemini `503` / `429` Outage** | `withRetry` + `callStructuredWithFailover()` | Retries with exponential backoff + jitter, then **auto-fails over to Groq** with transparent banner notice |
| **Both AI Judges Unavailable** | `applyDeterministicGuards()` | Never inflates score to `PASS`; downgrades to `WARNING (50/100)` & blocks `FLIGHT CERTIFIED` |
| **Malformed LLM JSON Output** | `parseStructuredJson()` + Zod | Strips markdown fences/chatter, extracts JSON safely, or throws typed `422 SCHEMA_ERROR` |
| **Invalid Client Input (`<10` chars)** | `SimulateRequestSchema` / `PatchRequestSchema` | Rejects before hitting AI APIs with `400 VALIDATION_ERROR` modal |

---

## ☁️ Deployment Guide (Vercel & Render)

### Option A: Vercel (Recommended for Next.js 16)
1. Push repository to GitHub (confirm `.env.local` is ignored via `.gitignore`).
2. Import project on **[Vercel](https://vercel.com/new)** (auto-detects Next.js 16 + `pnpm`).
3. Add Environment Variables in **Project Settings → Environment Variables**:
   - `GEMINI_API_KEY`
   - `GROQ_API_KEY`
4. Click **Deploy** — live in ~60 seconds!

### Option B: Render (Node Web Service via included `render.yaml`)
1. Push repository to GitHub (includes [`render.yaml`](./render.yaml)).
2. Go to **[Render Dashboard](https://dashboard.render.com/)** → **New +** → **Blueprint** (or **Web Service**).
3. Select repo (Build: `pnpm install --frozen-lockfile && pnpm build`, Start: `pnpm start`, Plan: `Free`).
4. Add `GEMINI_API_KEY` and `GROQ_API_KEY` in Environment Variables and deploy!

---

<div align="center">
Built with ❤️ for <b>Global AI Builder's Challenge 2026</b>
</div>
