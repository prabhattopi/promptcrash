import { NextResponse } from "next/server";
import { generateHardenedPrompt } from "@/lib/ai/patcher-engine";
import { AppAIError } from "@/lib/ai/resilience";
import { PatchRequestSchema } from "@/lib/ai/schemas";

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = PatchRequestSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          error: parsed.error.issues
            .map((i) => `${i.path.join(".") || "input"}: ${i.message}`)
            .join(" | "),
        },
        { status: 400 }
      );
    }

    const patch = await generateHardenedPrompt(parsed.data);

    return NextResponse.json(
      {
        ok: true,
        patch,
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
            : "Unexpected error compiling hardened prompt.",
      },
      { status: 500 }
    );
  }
}
