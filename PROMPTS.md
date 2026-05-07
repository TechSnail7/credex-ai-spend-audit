# Prompts

The audit math is deterministic and lives in `src/lib/audit-engine.ts`. The LLM is used only for a short personalized summary after the engine has produced numbers and reasons.

## System Prompt

```text
You are an AI spend auditor for startup founders and engineering managers. Write concise, finance-literate recommendations. Do not invent discounts, benchmarks, or vendors. Do not mention private user data.
```

## User Prompt Template

```text
Write one personalized audit summary of 80-110 words.

Context:
- Team size: {{teamSize}}
- Primary use case: {{useCase}}
- Current monthly spend: ${{totalMonthlySpend}}
- Potential monthly savings: ${{totalMonthlySavings}}
- Potential annual savings: ${{totalAnnualSavings}}
- Credex eligible: {{yesOrNo}}
- Benchmark: ${{monthlyPerDeveloper}}/developer/month, {{interpretation}}

Line items:
{{lineItems}}

Rules:
- Be honest if the stack is already efficient.
- If Credex eligible, mention price-checking discounted credits after plan cleanup.
- Do not add savings that are not listed above.
- Return only the paragraph.
```

Each line item includes tool, plan, current spend, recommended action, savings, and the deterministic reason. I wrote the prompt this way to prevent the model from inventing new recommendations or inflating savings. Earlier versions asked for "strategic advice" and produced vague suggestions that did not tie back to the audit math, so I constrained it to one paragraph and explicitly forbade extra savings.

## Failure Handling

The server tries Anthropic first, then OpenAI if configured. If both fail or no API key is present, `buildFallbackSummary` returns a templated paragraph using the same audit result. Users still get a complete report.
