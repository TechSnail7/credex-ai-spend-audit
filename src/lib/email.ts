import { getAuditUrl } from "./public-url";
import type { AuditResult } from "./audit-engine";
import type { StoredLead } from "./storage";

export async function sendLeadConfirmation(
  lead: StoredLead,
  result: AuditResult
): Promise<"sent" | "skipped"> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;

  if (!apiKey || !from) {
    return "skipped";
  }

  const auditUrl = getAuditUrl(lead.auditId);
  const subject =
    result.totalMonthlySavings >= 500
      ? `Your ${result.appName} audit found $${Math.round(result.totalMonthlySavings).toLocaleString("en-US")}/mo in savings`
      : `Your ${result.appName} AI spend audit`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from,
      to: lead.email,
      subject,
      html: buildEmailHtml(lead, result, auditUrl)
    })
  });

  if (!response.ok) {
    throw new Error(`Resend failed with ${response.status}: ${await response.text()}`);
  }

  return "sent";
}

function buildEmailHtml(lead: StoredLead, result: AuditResult, auditUrl: string): string {
  const highSavings = result.totalMonthlySavings >= 500;
  const greeting = lead.companyName ? `Hi ${escapeHtml(lead.companyName)} team,` : "Hi,";

  return `<!doctype html>
<html>
  <body style="font-family:Inter,Arial,sans-serif;color:#17211b;line-height:1.5">
    <p>${greeting}</p>
    <p>Your ${escapeHtml(result.appName)} report is ready: <a href="${auditUrl}">${auditUrl}</a>.</p>
    <p><strong>Potential savings:</strong> $${Math.round(result.totalMonthlySavings).toLocaleString("en-US")}/month, or $${Math.round(result.totalAnnualSavings).toLocaleString("en-US")}/year.</p>
    <p>${escapeHtml(result.summary)}</p>
    <p>${highSavings ? "Because the savings opportunity is material, Credex may reach out about discounted AI infrastructure credits after you review the plan changes." : "Your stack is already fairly lean, so we will only notify you when new optimizations apply to your tools."}</p>
    <p>Thanks,<br>${escapeHtml(result.appName)}</p>
  </body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
