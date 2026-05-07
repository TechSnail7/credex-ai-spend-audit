import { NextResponse, type NextRequest } from "next/server";
import { sendLeadConfirmation } from "@/src/lib/email";
import { checkRateLimit } from "@/src/lib/rate-limit";
import { getAudit, saveLead, type StoredLead } from "@/src/lib/storage";
import { parseLeadInput } from "@/src/lib/validation";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const rateLimit = checkRateLimit(request, "lead-capture", 8, 60_000);
  if (!rateLimit.ok) {
    return NextResponse.json(
      { error: "Too many signup attempts. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } }
    );
  }

  try {
    const payload = await request.json();
    const input = parseLeadInput(payload);

    if (input.website) {
      return NextResponse.json({ ok: true, trapped: true });
    }

    const audit = await getAudit(input.auditId);
    if (!audit) {
      return NextResponse.json({ error: "Audit not found." }, { status: 404 });
    }

    const lead: StoredLead = {
      id: crypto.randomUUID(),
      auditId: input.auditId,
      email: input.email,
      companyName: input.companyName,
      role: input.role,
      teamSize: input.teamSize,
      createdAt: new Date().toISOString()
    };

    await saveLead(lead);
    const emailStatus = await sendLeadConfirmation(lead, audit.result);

    return NextResponse.json({ ok: true, emailStatus });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to save lead." },
      { status: 400 }
    );
  }
}
