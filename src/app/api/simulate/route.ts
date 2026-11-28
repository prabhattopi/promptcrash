import { NextResponse } from "next/server";
import { executeAttackSwarm } from "@/lib/ai/attack-engine";
import { AppAIError } from "@/lib/ai/resilience";
import { SimulateRequestSchema } from "@/lib/ai/schemas";

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = SimulateRequestSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          error: parsed.error.issues
            .map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`)
            .join(" | "),
        },
        { status: 400 }
      );
    }

    const simulation = await executeAttackSwarm(parsed.data);

    return NextResponse.json(
      {
        ok: true,
        simulation,
      },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof AppAIError) {
      return NextResponse.json(
        {
          ok: false,
          code: err.code,
          provider: err.provider,
          error: err.message,
        },
        { status: err.statusCode }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        code: "INTERNAL_ERROR",
        error:
          err instanceof Error
            ? err.message
            : "Unexpected failure during adversarial simulation.",
      },
      { status: 500 }
    );
  }
}
