import type { AuditInput, AuditResult } from "./audit-engine";

const SYSTEM_PROMPT =
  "You are an AI spend auditor for startup founders and engineering managers. Write concise, finance-literate recommendations. Do not invent discounts, benchmarks, or vendors. Do not mention private user data.";

export function buildSummaryPrompt(input: AuditInput, result: AuditResult): string {
  const lineItems = result.items
    .map(
      (item) =>
        `- ${item.toolName} ${item.planName}: current $${item.currentSpend}/mo, recommendation "${item.recommendedAction}", savings $${item.monthlySavings}/mo, reason: ${item.reason}`
    )
    .join("\n");

  return `Write one personalized audit summary of 80-110 words.

Context:
- Team size: ${input.teamSize}
- Primary use case: ${input.useCase}
- Current monthly spend: $${result.totalMonthlySpend}
- Potential monthly savings: $${result.totalMonthlySavings}
- Potential annual savings: $${result.totalAnnualSavings}
- Credex eligible: ${result.credexEligible ? "yes" : "no"}
- Benchmark: $${result.benchmark.monthlyPerDeveloper}/developer/month, ${result.benchmark.interpretation}

Line items:
${lineItems}

Rules:
- Be honest if the stack is already efficient.
- If Credex eligible, mention price-checking discounted credits after plan cleanup.
- Do not add savings that are not listed above.
- Return only the paragraph.`;
}

export async function generatePersonalizedSummary(
  input: AuditInput,
  result: AuditResult
): Promise<Pick<AuditResult, "summary" | "summarySource">> {
  const prompt = buildSummaryPrompt(input, result);

  const anthropic = await tryAnthropic(prompt);
  if (anthropic) {
    return { summary: anthropic, summarySource: "anthropic" };
  }

  const openai = await tryOpenAI(prompt);
  if (openai) {
    return { summary: openai, summarySource: "openai" };
  }

  return { summary: result.summary, summarySource: "fallback" };
}

async function tryAnthropic(prompt: string): Promise<string | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return null;
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
        max_tokens: 180,
        temperature: 0.25,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: prompt }]
      })
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as AnthropicResponse;
    const text = data.content
      ?.map((block) => (block.type === "text" && "text" in block ? block.text : ""))
      .join("")
      .trim();

    return normalizeSummary(text);
  } catch {
    return null;
  }
}

async function tryOpenAI(prompt: string): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return null;
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-5.4-mini",
        instructions: SYSTEM_PROMPT,
        input: prompt,
        max_output_tokens: 180
      })
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as OpenAIResponse;
    return normalizeSummary(data.output_text);
  } catch {
    return null;
  }
}

function normalizeSummary(text: string | undefined): string | null {
  const cleaned = text?.replace(/\s+/g, " ").trim();
  if (!cleaned || cleaned.length < 60) {
    return null;
  }

  return cleaned.slice(0, 900);
}

interface AnthropicResponse {
  content?: Array<{ type: "text"; text: string } | { type: string }>;
}

interface OpenAIResponse {
  output_text?: string;
}
