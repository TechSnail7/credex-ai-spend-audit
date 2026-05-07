import { NextResponse, type NextRequest } from "next/server";
import { auditSpend } from "@/src/lib/audit-engine";
import { checkRateLimit } from "@/src/lib/rate-limit";
import { getAuditUrl } from "@/src/lib/public-url";
import { saveAudit } from "@/src/lib/storage";
import { generatePersonalizedSummary } from "@/src/lib/summary";
import { parseAuditInput } from "@/src/lib/validation";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const rateLimit = checkRateLimit(request, "audit-create", 12, 60_000);
  if (!rateLimit.ok) {
    return NextResponse.json(
      { error: "Too many audits. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } }
    );
  }

  try {
    const payload = await request.json();
    const input = parseAuditInput(payload);
    const baseResult = auditSpend(input);
    const summary = await generatePersonalizedSummary(input, baseResult);
    const result = { ...baseResult, ...summary };
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    await saveAudit({ id, input, result, createdAt });

    return NextResponse.json(
      {
        id,
        auditUrl: getAuditUrl(id),
        result
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create audit." },
      { status: 400 }
    );
  }
}
