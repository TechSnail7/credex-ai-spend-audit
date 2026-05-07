import {
  TOOL_CATALOG,
  USE_CASES,
  blendedApiCost,
  expectedListSpend,
  getPlan,
  getTool,
  isToolId,
  type ToolCategory,
  type ToolId,
  type ToolPlan,
  type UseCase
} from "./pricing";

export const APP_NAME = "StackTrim";

export interface SpendItemInput {
  id: string;
  tool: ToolId;
  plan: string;
  monthlySpend: number;
  seats: number;
}

export interface AuditInput {
  teamSize: number;
  useCase: UseCase;
  items: SpendItemInput[];
}

export type AuditSeverity = "save" | "watch" | "optimal";
export type AuditConfidence = "high" | "medium" | "low";

export interface AuditLine {
  id: string;
  toolId: ToolId;
  toolName: string;
  toolCategory: ToolCategory;
  planId: string;
  planName: string;
  seats: number;
  currentSpend: number;
  benchmarkSpend: number | null;
  recommendedAction: string;
  recommendedPlan: string;
  recommendedSpend: number | null;
  monthlySavings: number;
  annualSavings: number;
  reason: string;
  confidence: AuditConfidence;
  severity: AuditSeverity;
  sourceUrls: string[];
  creditReviewFit: boolean;
}

export interface SpendBenchmark {
  monthlyPerEmployee: number;
  monthlyPerDeveloper: number;
  referencePerDeveloper: number;
  interpretation: string;
}

export type AuditSegment = "high_savings" | "actionable" | "healthy";

export interface AuditResult {
  appName: string;
  totalMonthlySpend: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  savingsRate: number;
  score: number;
  segment: AuditSegment;
  credexEligible: boolean;
  creditReviewSpend: number;
  benchmark: SpendBenchmark;
  items: AuditLine[];
  summary: string;
  summarySource: "fallback" | "anthropic" | "openai";
  shareCopy: string;
  generatedAt: string;
}

interface CandidateRecommendation {
  action: string;
  plan: string;
  targetSpend: number;
  reason: string;
  confidence: AuditConfidence;
  sourceUrls: string[];
}

const HEALTHY_THRESHOLD = 100;
const CREDEX_SAVINGS_THRESHOLD = 500;

export function auditSpend(input: AuditInput): AuditResult {
  const normalized = normalizeAuditInput(input);
  const items = normalized.items.map((item) => evaluateItem(item, normalized));
  applyOverlapRules(normalized, items);

  const totalMonthlySpend = roundCurrency(
    items.reduce((sum, item) => sum + item.currentSpend, 0)
  );
  const totalMonthlySavings = roundCurrency(
    items.reduce((sum, item) => sum + item.monthlySavings, 0)
  );
  const totalAnnualSavings = roundCurrency(totalMonthlySavings * 12);
  const savingsRate = totalMonthlySpend > 0 ? totalMonthlySavings / totalMonthlySpend : 0;
  const creditReviewSpend = roundCurrency(
    items
      .filter((item) => item.creditReviewFit)
      .reduce((sum, item) => sum + item.currentSpend, 0)
  );
  const segment = getSegment(totalMonthlySavings);
  const score = Math.max(40, Math.round(100 - Math.min(savingsRate * 100, 60)));
  const benchmark = buildBenchmark(normalized, totalMonthlySpend);
  const summary = buildFallbackSummary(normalized, totalMonthlySavings, items);

  return {
    appName: APP_NAME,
    totalMonthlySpend,
    totalMonthlySavings,
    totalAnnualSavings,
    savingsRate,
    score,
    segment,
    credexEligible:
      totalMonthlySavings >= CREDEX_SAVINGS_THRESHOLD || creditReviewSpend >= 1500,
    creditReviewSpend,
    benchmark,
    items,
    summary,
    summarySource: "fallback",
    shareCopy: buildShareCopy(totalMonthlySavings, totalAnnualSavings, segment),
    generatedAt: new Date().toISOString()
  };
}

export function normalizeAuditInput(input: AuditInput): AuditInput {
  const teamSize = clampNumber(input.teamSize, 1, 10000);
  const useCase = USE_CASES.includes(input.useCase) ? input.useCase : "mixed";
  const items = input.items
    .filter((item) => isToolId(item.tool) && getPlan(item.tool, item.plan))
    .slice(0, 16)
    .map((item, index) => ({
      id: item.id || `item-${index + 1}`,
      tool: item.tool,
      plan: item.plan,
      monthlySpend: roundCurrency(clampNumber(item.monthlySpend, 0, 10000000)),
      seats: Math.round(clampNumber(item.seats, 1, 10000))
    }));

  return { teamSize, useCase, items };
}

function evaluateItem(item: SpendItemInput, input: AuditInput): AuditLine {
  const tool = getTool(item.tool);
  const plan = getPlan(item.tool, item.plan);

  if (!plan) {
    throw new Error(`Unknown plan ${item.plan} for ${item.tool}`);
  }

  const benchmarkSpend = expectedListSpend(plan, item.seats);
  const sourceUrls = Array.from(new Set([tool.sourceUrl, plan.sourceUrl]));
  const baseLine: AuditLine = {
    id: item.id,
    toolId: item.tool,
    toolName: tool.label,
    toolCategory: tool.category,
    planId: plan.id,
    planName: plan.label,
    seats: item.seats,
    currentSpend: item.monthlySpend,
    benchmarkSpend: benchmarkSpend === null ? null : roundCurrency(benchmarkSpend),
    recommendedAction: "Keep current plan",
    recommendedPlan: plan.label,
    recommendedSpend: benchmarkSpend === null ? null : roundCurrency(benchmarkSpend),
    monthlySavings: 0,
    annualSavings: 0,
    reason: "The selected plan is within the normal range for this stack and team size.",
    confidence: "medium",
    severity: "optimal",
    sourceUrls,
    creditReviewFit: isCreditReviewFit(item, plan)
  };

  const candidates = [
    getBillingDriftRecommendation(item, plan),
    getSameVendorRecommendation(item, plan, input),
    getAlternativeRecommendation(item, plan, input),
    getApiRecommendation(item, plan, input)
  ].filter(Boolean) as CandidateRecommendation[];

  const bestCandidate = candidates
    .filter((candidate) => candidate.targetSpend < item.monthlySpend * 0.98)
    .sort((a, b) => getSavings(item, b) - getSavings(item, a))[0];

  if (!bestCandidate) {
    if (baseLine.benchmarkSpend !== null && item.monthlySpend < baseLine.benchmarkSpend * 0.9) {
      baseLine.reason =
        "Your entered spend is already below current list pricing; keep the plan and watch renewal terms.";
      baseLine.severity = "optimal";
      baseLine.confidence = "high";
    }

    if (baseLine.creditReviewFit) {
      baseLine.recommendedAction = "Review credit sourcing";
      baseLine.reason =
        "The plan may be right, but the spend is large enough to price-check against discounted infrastructure credits.";
      baseLine.severity = "watch";
    }

    return baseLine;
  }

  return applyCandidate(baseLine, bestCandidate);
}

function getBillingDriftRecommendation(
  item: SpendItemInput,
  plan: ToolPlan
): CandidateRecommendation | null {
  const listSpend = expectedListSpend(plan, item.seats);
  if (listSpend === null || item.monthlySpend <= listSpend * 1.15) {
    return null;
  }

  return {
    action: "Audit invoice against list price",
    plan: plan.label,
    targetSpend: listSpend,
    reason: `The entered spend is more than 15% above current list pricing for ${item.seats} seat(s). Reconcile add-ons, taxes, stale seats, or annual-vs-monthly assumptions before renewing.`,
    confidence: "high",
    sourceUrls: [plan.sourceUrl]
  };
}

function getSameVendorRecommendation(
  item: SpendItemInput,
  plan: ToolPlan,
  input: AuditInput
): CandidateRecommendation | null {
  const planFor = (targetPlanId: string, action: string, reason: string): CandidateRecommendation | null => {
    const targetPlan = getPlan(item.tool, targetPlanId);
    if (!targetPlan) {
      return null;
    }

    const targetSpend = expectedListSpend(targetPlan, item.seats);
    if (targetSpend === null) {
      return null;
    }

    return {
      action,
      plan: targetPlan.label,
      targetSpend,
      reason,
      confidence: "high",
      sourceUrls: [targetPlan.sourceUrl]
    };
  };

  if (item.tool === "cursor") {
    if (plan.id === "enterprise" && input.teamSize < 50) {
      return planFor(
        "business",
        "Move to Cursor Business",
        "Enterprise controls usually pencil out after a larger deployment; a sub-50 person team can usually keep central billing, analytics, and privacy controls on Business."
      );
    }

    if (plan.id === "business" && item.seats <= 5 && input.teamSize <= 8) {
      return planFor(
        "pro",
        "Downgrade small team to Pro",
        "For a tiny engineering team, Cursor Pro preserves the core coding value while removing team-admin features that are rarely used below five seats."
      );
    }
  }

  if (item.tool === "github_copilot") {
    if (plan.id === "enterprise" && input.teamSize < 50) {
      return planFor(
        "business",
        "Move to Copilot Business",
        "Copilot Enterprise is mainly justified when GitHub.com knowledge integration and enterprise policy controls are required across a larger org."
      );
    }

    if (plan.id === "business" && input.teamSize <= 2) {
      return planFor(
        "individual",
        "Use Individual seats",
        "A one- or two-person team rarely needs organizational license management; individual Pro seats cover the core coding use case at lower list price."
      );
    }
  }

  if (item.tool === "claude") {
    if (plan.id === "team" && item.seats < 5) {
      return planFor(
        "pro",
        "Use Pro until Team minimum is justified",
        "Claude Team has a five-member minimum. Below that, Pro seats usually cover the same personal workflow without paying for unused Team seats."
      );
    }

    if (plan.id === "max" && ["writing", "data", "mixed"].includes(input.useCase)) {
      return planFor(
        "pro",
        "Right-size Max to Pro",
        "Max is for sustained high-volume work. For writing, data review, or mixed office usage, Pro is the better baseline unless users regularly hit limits."
      );
    }

    if (plan.id === "enterprise" && input.teamSize < 50) {
      return planFor(
        "team",
        "Use Team before Enterprise",
        "Claude Enterprise is strongest after security, search, and compliance controls are a hard requirement; Team is the safer default for smaller deployments."
      );
    }
  }

  if (item.tool === "chatgpt") {
    if (plan.id === "team" && item.seats < 2) {
      return planFor(
        "plus",
        "Use Plus for a solo seat",
        "ChatGPT Business starts at business collaboration needs; a single user gets the core assistant value from Plus."
      );
    }

    if (plan.id === "enterprise" && input.teamSize < 50) {
      return planFor(
        "team",
        "Use Team before Enterprise",
        "For sub-50 person teams, ChatGPT Team/Business usually captures shared workspace and admin value before Enterprise security terms are worth the premium."
      );
    }
  }

  if (item.tool === "gemini" && plan.id === "ultra" && input.useCase !== "research") {
    return planFor(
      "pro",
      "Use Gemini Pro",
      "Gemini Ultra is priced for highest-limit power users. For coding, writing, data, or mixed work, Pro is the rational default unless video and Deep Think limits drive usage."
    );
  }

  if (item.tool === "v0") {
    if (plan.id === "business" && input.teamSize < 10) {
      return planFor(
        "team",
        "Move v0 Business to Team",
        "v0 Business mostly buys privacy and stronger controls. Smaller teams can usually collaborate on Team before paying the Business seat premium."
      );
    }

    if (plan.id === "team" && item.seats < 2) {
      return planFor(
        "premium",
        "Use Premium for a solo builder",
        "A single builder does not need team billing or shared credits; Premium is the matching self-serve plan."
      );
    }
  }

  return null;
}

function getAlternativeRecommendation(
  item: SpendItemInput,
  plan: ToolPlan,
  input: AuditInput
): CandidateRecommendation | null {
  if (
    TOOL_CATALOG[item.tool].category === "coding_assistant" &&
    input.useCase !== "coding" &&
    item.monthlySpend > 20 * item.seats
  ) {
    return {
      action: "Switch non-coding seats to ChatGPT Plus",
      plan: "ChatGPT Plus",
      targetSpend: 20 * item.seats,
      reason:
        "The primary use case is not coding, so a general assistant subscription is a better fit than a dedicated coding IDE seat for those users.",
      confidence: "medium",
      sourceUrls: ["https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus"]
    };
  }

  if (
    item.tool === "v0" &&
    input.useCase !== "coding" &&
    plan.id !== "free" &&
    item.monthlySpend > 20 * item.seats
  ) {
    return {
      action: "Limit v0 to design-heavy users",
      plan: "v0 Premium",
      targetSpend: 20 * Math.min(item.seats, Math.max(1, Math.ceil(input.teamSize * 0.25))),
      reason:
        "v0 is valuable for product prototyping, but broad team-wide seats are hard to justify when the stated use case is not coding-heavy.",
      confidence: "medium",
      sourceUrls: ["https://v0.dev/pricing"]
    };
  }

  return null;
}

function getApiRecommendation(
  item: SpendItemInput,
  plan: ToolPlan,
  input: AuditInput
): CandidateRecommendation | null {
  const currentBlend = blendedApiCost(plan);
  if (currentBlend === null || item.monthlySpend <= 0) {
    return null;
  }

  const targetPlan = getTargetApiPlan(item.tool, plan.id, input.useCase);
  if (!targetPlan) {
    return null;
  }

  const targetBlend = blendedApiCost(targetPlan);
  if (targetBlend === null || targetBlend >= currentBlend) {
    return null;
  }

  const ratio = targetBlend / currentBlend;
  return {
    action: "Route routine API traffic to cheaper model",
    plan: targetPlan.label,
    targetSpend: item.monthlySpend * ratio,
    reason: `For ${input.useCase} workloads, ${targetPlan.label} is the cheaper fit. The estimate uses a 45/55 input-output blended token cost so the recommendation tracks actual API economics instead of just input price.`,
    confidence: "medium",
    sourceUrls: [plan.sourceUrl, targetPlan.sourceUrl]
  };
}

function getTargetApiPlan(
  toolId: ToolId,
  currentPlanId: string,
  useCase: UseCase
): ToolPlan | null {
  const cheaperWorkloads: readonly UseCase[] = ["writing", "data"];
  const balancedWorkloads: readonly UseCase[] = ["coding", "research", "mixed"];

  if (toolId === "anthropic_api") {
    if (cheaperWorkloads.includes(useCase)) {
      return currentPlanId === "haiku_4_5" ? null : getPlan(toolId, "haiku_4_5") ?? null;
    }

    if (balancedWorkloads.includes(useCase) && currentPlanId === "opus_4_7") {
      return getPlan(toolId, "sonnet_4_6") ?? null;
    }
  }

  if (toolId === "openai_api") {
    if (cheaperWorkloads.includes(useCase)) {
      return currentPlanId === "gpt_5_4_mini" ? null : getPlan(toolId, "gpt_5_4_mini") ?? null;
    }

    if (balancedWorkloads.includes(useCase) && currentPlanId === "gpt_5_5") {
      return getPlan(toolId, "gpt_5_4") ?? null;
    }
  }

  if (toolId === "gemini" && currentPlanId === "api_pro" && useCase !== "research") {
    return getPlan(toolId, "api_flash") ?? null;
  }

  return null;
}

function applyOverlapRules(input: AuditInput, lines: AuditLine[]) {
  if (input.useCase === "coding") {
    const codingTools = lines.filter(
      (line) =>
        (line.toolCategory === "coding_assistant" || line.toolCategory === "design_builder") &&
        line.currentSpend > 0
    );
    const codingSpend = codingTools.reduce((sum, line) => sum + line.currentSpend, 0);
    const perDeveloperSpend = codingSpend / Math.max(input.teamSize, 1);

    if (codingTools.length >= 2 && perDeveloperSpend > 55) {
      const keep = choosePrimaryCodingTool(codingTools);
      const redundant = codingTools
        .filter((line) => line.id !== keep.id)
        .sort((a, b) => b.currentSpend - a.currentSpend)[0];

      if (redundant && redundant.currentSpend > redundant.monthlySavings + 25) {
        const candidate: CandidateRecommendation = {
          action: `Consolidate coding seats around ${keep.toolName}`,
          plan: "Remove overlapping seat set",
          targetSpend: 0,
          reason: `The coding stack is paying for multiple overlapping assistants at $${Math.round(perDeveloperSpend)}/developer/month. Keep ${keep.toolName} as the primary workflow and re-add ${redundant.toolName} only for a named team that proves incremental usage.`,
          confidence: "medium",
          sourceUrls: redundant.sourceUrls
        };
        Object.assign(redundant, applyCandidate(redundant, candidate));
      }
    }
  }

  const generalAssistants = lines.filter(
    (line) => line.toolCategory === "general_assistant" && line.currentSpend > 0
  );
  const generalSpend = generalAssistants.reduce((sum, line) => sum + line.currentSpend, 0);

  if (generalAssistants.length >= 2 && generalSpend / Math.max(input.teamSize, 1) > 70) {
    const keep = choosePrimaryGeneralAssistant(generalAssistants, input.useCase);
    const redundant = generalAssistants
      .filter((line) => line.id !== keep.id)
      .sort((a, b) => b.currentSpend - a.currentSpend)[0];

    if (redundant && redundant.currentSpend > redundant.monthlySavings + 50) {
      const fallbackSeatCost = Math.max(20 * Math.min(redundant.seats, 2), 20);
      const candidate: CandidateRecommendation = {
        action: `Limit ${redundant.toolName} to two evaluator seats`,
        plan: "Two-seat evaluation pool",
        targetSpend: fallbackSeatCost,
        reason: `The team is carrying multiple broad assistants at enterprise-like spend. Keep ${keep.toolName} as the default and maintain only a small evaluation pool for ${redundant.toolName} until usage data proves a broader rollout.`,
        confidence: "medium",
        sourceUrls: redundant.sourceUrls
      };
      Object.assign(redundant, applyCandidate(redundant, candidate));
    }
  }
}

function choosePrimaryCodingTool(lines: AuditLine[]): AuditLine {
  return (
    lines.find((line) => line.toolId === "cursor") ??
    lines.find((line) => line.toolId === "github_copilot") ??
    lines[0]
  );
}

function choosePrimaryGeneralAssistant(lines: AuditLine[], useCase: UseCase): AuditLine {
  if (useCase === "research" || useCase === "writing") {
    return lines.find((line) => line.toolId === "claude") ?? lines[0];
  }

  if (useCase === "data") {
    return lines.find((line) => line.toolId === "chatgpt") ?? lines[0];
  }

  return lines.find((line) => line.toolId === "chatgpt") ?? lines[0];
}

function applyCandidate(line: AuditLine, candidate: CandidateRecommendation): AuditLine {
  const monthlySavings = roundCurrency(Math.max(0, line.currentSpend - candidate.targetSpend));
  return {
    ...line,
    recommendedAction: candidate.action,
    recommendedPlan: candidate.plan,
    recommendedSpend: roundCurrency(candidate.targetSpend),
    monthlySavings,
    annualSavings: roundCurrency(monthlySavings * 12),
    reason: candidate.reason,
    confidence: candidate.confidence,
    severity: monthlySavings >= HEALTHY_THRESHOLD ? "save" : "watch",
    sourceUrls: Array.from(new Set([...line.sourceUrls, ...candidate.sourceUrls]))
  };
}

function getSavings(item: SpendItemInput, candidate: CandidateRecommendation): number {
  return Math.max(0, item.monthlySpend - candidate.targetSpend);
}

function isCreditReviewFit(item: SpendItemInput, plan: ToolPlan): boolean {
  if (item.monthlySpend < 500) {
    return false;
  }

  return (
    plan.basis === "custom" ||
    plan.basis === "usage" ||
    ["cursor", "claude", "chatgpt", "anthropic_api", "openai_api", "gemini"].includes(item.tool)
  );
}

function buildBenchmark(input: AuditInput, totalMonthlySpend: number): SpendBenchmark {
  const monthlyPerEmployee = totalMonthlySpend / Math.max(input.teamSize, 1);
  const developerRatio = input.useCase === "coding" ? 1 : input.useCase === "mixed" ? 0.6 : 0.35;
  const estimatedDevelopers = Math.max(1, Math.round(input.teamSize * developerRatio));
  const monthlyPerDeveloper = totalMonthlySpend / estimatedDevelopers;
  const referencePerDeveloper = input.useCase === "coding" ? 60 : input.useCase === "mixed" ? 45 : 30;
  const interpretation =
    monthlyPerDeveloper > referencePerDeveloper * 1.4
      ? "above benchmark"
      : monthlyPerDeveloper < referencePerDeveloper * 0.65
        ? "lean"
        : "in range";

  return {
    monthlyPerEmployee: roundCurrency(monthlyPerEmployee),
    monthlyPerDeveloper: roundCurrency(monthlyPerDeveloper),
    referencePerDeveloper,
    interpretation
  };
}

function getSegment(totalMonthlySavings: number): AuditSegment {
  if (totalMonthlySavings >= CREDEX_SAVINGS_THRESHOLD) {
    return "high_savings";
  }

  if (totalMonthlySavings >= HEALTHY_THRESHOLD) {
    return "actionable";
  }

  return "healthy";
}

function buildFallbackSummary(
  input: AuditInput,
  totalMonthlySavings: number,
  lines: AuditLine[]
): string {
  const topAction = [...lines].sort((a, b) => b.monthlySavings - a.monthlySavings)[0];

  if (totalMonthlySavings === 0) {
    return `Your AI stack looks disciplined for a ${input.teamSize}-person team. The current spend is close to list pricing and the selected plans mostly match a ${input.useCase} workflow. Keep renewal dates visible, remove stale seats quickly, and sign up for optimization alerts rather than forcing a downgrade that could cost more time than it saves.`;
  }

  if (totalMonthlySavings < HEALTHY_THRESHOLD) {
    return `This audit found a modest $${Math.round(totalMonthlySavings).toLocaleString("en-US")} monthly optimization for a ${input.teamSize}-person ${input.useCase} team. The best move is ${topAction?.recommendedAction.toLowerCase() ?? "a light plan cleanup"} on ${topAction?.toolName ?? "the highest-cost tool"}. It is worth fixing at renewal, but the stack is already lean enough that Credex follow-up should be an alert rather than a sales call.`;
  }

  return `This audit found about $${Math.round(totalMonthlySavings).toLocaleString("en-US")} in monthly savings for a ${input.teamSize}-person ${input.useCase} team. The biggest lever is ${topAction?.toolName ?? "plan right-sizing"}: ${topAction?.recommendedAction.toLowerCase() ?? "right-size the highest-cost plan"}. Prioritize changes that do not remove core workflow value, then price-check any remaining high-spend retail commitments through Credex before renewal.`;
}

function buildShareCopy(
  totalMonthlySavings: number,
  totalAnnualSavings: number,
  segment: AuditSegment
): string {
  if (segment === "healthy") {
    return `${APP_NAME} says this AI stack is already spending well.`;
  }

  return `${APP_NAME} found $${Math.round(totalMonthlySavings).toLocaleString("en-US")}/mo ($${Math.round(totalAnnualSavings).toLocaleString("en-US")}/yr) in AI spend savings.`;
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }

  return Math.min(max, Math.max(min, value));
}

function roundCurrency(value: number): number {
  return Math.round((Number.isFinite(value) ? value : 0) * 100) / 100;
}
