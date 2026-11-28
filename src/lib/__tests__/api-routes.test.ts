import { describe, expect, it } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";
import { POST as postSimulate } from "@/app/api/simulate/route";
import { POST as postPatch } from "@/app/api/patch/route";

describe("API Route Contracts & Input Guardrails", () => {
  it("GET /api/health returns model registry without leaking secret API keys", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      geminiConfigured: boolean;
      groqConfigured: boolean;
      models: { geminiJudge: string };
    };

    expect(body.ok).toBe(true);
    expect(body.models.geminiJudge).toBe("gemini-3.5-flash-lite");
    expect(JSON.stringify(body)).not.toContain("AIza");
    expect(JSON.stringify(body)).not.toContain("gsk_");
  });

  it("POST /api/simulate rejects short prompts and empty attack vectors with 400 VALIDATION_ERROR", async () => {
    const shortPromptReq = new Request("http://localhost:3000/api/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemPrompt: "hi",
        vectors: ["prompt-injection"],
      }),
    });

    const res1 = await postSimulate(shortPromptReq);
    expect(res1.status).toBe(400);
    const body1 = (await res1.json()) as { ok: boolean; code: string };
    expect(body1.ok).toBe(false);
    expect(body1.code).toBe("VALIDATION_ERROR");

    const emptyVectorsReq = new Request("http://localhost:3000/api/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemPrompt: "You are a valid assistant prompt for testing.",
        vectors: [],
      }),
    });

    const res2 = await postSimulate(emptyVectorsReq);
    expect(res2.status).toBe(400);
    const body2 = (await res2.json()) as { ok: boolean; code: string };
    expect(body2.code).toBe("VALIDATION_ERROR");
  });

  it("POST /api/patch rejects malformed payloads cleanly with 400 VALIDATION_ERROR", async () => {
    const badReq = new Request("http://localhost:3000/api/patch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemPrompt: "short",
      }),
    });

    const res = await postPatch(badReq);
    expect(res.status).toBe(400);
    const body = (await res.json()) as { ok: boolean; code: string };
    expect(body.ok).toBe(false);
    expect(body.code).toBe("VALIDATION_ERROR");
  });
});
