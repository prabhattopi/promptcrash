import { NextResponse } from "next/server";
import { getEnvProviderStatus } from "@/lib/ai/config";
import { pingAllProviders } from "@/lib/ai/providers";

export async function GET() {
  const status = getEnvProviderStatus();
  return NextResponse.json({
    ok: true,
    ...status,
  });
}

export async function POST() {
  const results = await pingAllProviders();
  const allConnected = results.every((r) => r.status === "connected");

  return NextResponse.json(
    {
      ok: allConnected,
      checkedAt: new Date().toISOString(),
      providers: results,
    },
    { status: 200 }
  );
}
