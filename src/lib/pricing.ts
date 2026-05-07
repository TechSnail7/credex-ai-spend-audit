export const PRICING_VERIFIED_ON = "2026-05-08";

export const USE_CASES = ["coding", "writing", "data", "research", "mixed"] as const;

export type UseCase = (typeof USE_CASES)[number];

export type PriceBasis = "flat" | "perSeat" | "usage" | "custom";

export type PlanCapability =
  | "coding"
  | "writing"
  | "data"
  | "research"
  | "collaboration"
  | "governance"
  | "api"
  | "design";

export type ToolCategory =
  | "coding_assistant"
  | "general_assistant"
  | "api"
  | "design_builder";

export interface ToolPlan {
  id: string;
  label: string;
  monthlyPrice: number | null;
  basis: PriceBasis;
  minSeats?: number;
  capabilities: PlanCapability[];
  inputPerMTok?: number;
  outputPerMTok?: number;
  officialPlanName?: string;
  sourceUrl: string;
  notes?: string;
}

export interface ToolDefinition {
  id: string;
  label: string;
  category: ToolCategory;
  sourceUrl: string;
  plans: ToolPlan[];
}

const cursorPlans = [
  {
    id: "hobby",
    label: "Hobby",
    monthlyPrice: 0,
    basis: "flat",
    capabilities: ["coding"],
    sourceUrl: "https://cursor.com/pricing",
    notes: "Limited agent requests and tab completions."
  },
  {
    id: "pro",
    label: "Pro",
    monthlyPrice: 20,
    basis: "perSeat",
    capabilities: ["coding"],
    sourceUrl: "https://cursor.com/pricing"
  },
  {
    id: "business",
    label: "Business",
    officialPlanName: "Teams",
    monthlyPrice: 40,
    basis: "perSeat",
    minSeats: 2,
    capabilities: ["coding", "collaboration", "governance"],
    sourceUrl: "https://cursor.com/pricing",
    notes: "Cursor lists this business tier as Teams."
  },
  {
    id: "enterprise",
    label: "Enterprise",
    monthlyPrice: null,
    basis: "custom",
    minSeats: 25,
    capabilities: ["coding", "collaboration", "governance"],
    sourceUrl: "https://cursor.com/pricing"
  }
] satisfies ToolPlan[];

const githubPlans = [
  {
    id: "individual",
    label: "Individual",
    officialPlanName: "Copilot Pro",
    monthlyPrice: 10,
    basis: "perSeat",
    capabilities: ["coding"],
    sourceUrl: "https://docs.github.com/en/billing/concepts/product-billing/github-copilot-licenses"
  },
  {
    id: "business",
    label: "Business",
    officialPlanName: "Copilot Business",
    monthlyPrice: 19,
    basis: "perSeat",
    minSeats: 2,
    capabilities: ["coding", "governance"],
    sourceUrl: "https://docs.github.com/en/billing/concepts/product-billing/github-copilot-licenses"
  },
  {
    id: "enterprise",
    label: "Enterprise",
    officialPlanName: "Copilot Enterprise",
    monthlyPrice: null,
    basis: "custom",
    minSeats: 50,
    capabilities: ["coding", "collaboration", "governance"],
    sourceUrl: "https://github.com/features/copilot/plans",
    notes: "GitHub documentation says enterprise pricing varies."
  }
] satisfies ToolPlan[];

const claudePlans = [
  {
    id: "free",
    label: "Free",
    monthlyPrice: 0,
    basis: "flat",
    capabilities: ["writing", "research", "coding"],
    sourceUrl: "https://claude.com/pricing"
  },
  {
    id: "pro",
    label: "Pro",
    monthlyPrice: 20,
    basis: "perSeat",
    capabilities: ["writing", "research", "coding"],
    sourceUrl: "https://claude.com/pricing"
  },
  {
    id: "max",
    label: "Max",
    monthlyPrice: 100,
    basis: "perSeat",
    capabilities: ["writing", "research", "coding"],
    sourceUrl: "https://claude.com/pricing",
    notes: "Claude Max starts at $100/person/month."
  },
  {
    id: "team",
    label: "Team",
    officialPlanName: "Team Standard",
    monthlyPrice: 25,
    basis: "perSeat",
    minSeats: 5,
    capabilities: ["writing", "research", "coding", "collaboration", "governance"],
    sourceUrl: "https://claude.com/pricing",
    notes: "Monthly Team Standard price; annual billing is lower."
  },
  {
    id: "enterprise",
    label: "Enterprise",
    monthlyPrice: null,
    basis: "custom",
    minSeats: 50,
    capabilities: ["writing", "research", "coding", "collaboration", "governance"],
    sourceUrl: "https://claude.com/pricing"
  },
  {
    id: "api_direct",
    label: "API direct",
    monthlyPrice: null,
    basis: "usage",
    capabilities: ["api", "writing", "research", "coding"],
    sourceUrl: "https://claude.com/pricing"
  }
] satisfies ToolPlan[];

const chatgptPlans = [
  {
    id: "plus",
    label: "Plus",
    monthlyPrice: 20,
    basis: "perSeat",
    capabilities: ["writing", "research", "coding"],
    sourceUrl: "https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus"
  },
  {
    id: "team",
    label: "Team",
    officialPlanName: "Business",
    monthlyPrice: 30,
    basis: "perSeat",
    minSeats: 2,
    capabilities: ["writing", "research", "coding", "data", "collaboration", "governance"],
    sourceUrl: "https://openai.com/chatgpt/pricing",
    notes: "OpenAI now labels the team plan Business; monthly billing is $30/user/month."
  },
  {
    id: "enterprise",
    label: "Enterprise",
    monthlyPrice: null,
    basis: "custom",
    minSeats: 50,
    capabilities: ["writing", "research", "coding", "data", "collaboration", "governance"],
    sourceUrl: "https://openai.com/chatgpt/pricing"
  },
  {
    id: "api_direct",
    label: "API direct",
    monthlyPrice: null,
    basis: "usage",
    capabilities: ["api", "writing", "research", "coding", "data"],
    sourceUrl: "https://openai.com/api/pricing"
  }
] satisfies ToolPlan[];

const anthropicApiPlans = [
  {
    id: "haiku_4_5",
    label: "Haiku 4.5",
    monthlyPrice: null,
    basis: "usage",
    capabilities: ["api", "data", "writing"],
    inputPerMTok: 1,
    outputPerMTok: 5,
    sourceUrl: "https://claude.com/pricing"
  },
  {
    id: "sonnet_4_6",
    label: "Sonnet 4.6",
    monthlyPrice: null,
    basis: "usage",
    capabilities: ["api", "coding", "research", "writing"],
    inputPerMTok: 3,
    outputPerMTok: 15,
    sourceUrl: "https://claude.com/pricing"
  },
  {
    id: "opus_4_7",
    label: "Opus 4.7",
    monthlyPrice: null,
    basis: "usage",
    capabilities: ["api", "coding", "research"],
    inputPerMTok: 5,
    outputPerMTok: 25,
    sourceUrl: "https://claude.com/pricing"
  }
] satisfies ToolPlan[];

const openAiApiPlans = [
  {
    id: "gpt_5_4_mini",
    label: "GPT-5.4 mini",
    monthlyPrice: null,
    basis: "usage",
    capabilities: ["api", "data", "writing", "coding"],
    inputPerMTok: 0.75,
    outputPerMTok: 4.5,
    sourceUrl: "https://openai.com/api/pricing"
  },
  {
    id: "gpt_5_4",
    label: "GPT-5.4",
    monthlyPrice: null,
    basis: "usage",
    capabilities: ["api", "coding", "research", "writing"],
    inputPerMTok: 2.5,
    outputPerMTok: 15,
    sourceUrl: "https://openai.com/api/pricing"
  },
  {
    id: "gpt_5_5",
    label: "GPT-5.5",
    monthlyPrice: null,
    basis: "usage",
    capabilities: ["api", "coding", "research"],
    inputPerMTok: 5,
    outputPerMTok: 30,
    sourceUrl: "https://openai.com/api/pricing"
  }
] satisfies ToolPlan[];

const geminiPlans = [
  {
    id: "pro",
    label: "Pro",
    officialPlanName: "Google AI Pro",
    monthlyPrice: 19.99,
    basis: "perSeat",
    capabilities: ["writing", "research", "coding"],
    sourceUrl: "https://gemini.google/us/subscriptions/"
  },
  {
    id: "ultra",
    label: "Ultra",
    officialPlanName: "Google AI Ultra",
    monthlyPrice: 249.99,
    basis: "perSeat",
    capabilities: ["writing", "research", "coding", "data"],
    sourceUrl: "https://gemini.google/us/subscriptions/"
  },
  {
    id: "api_flash",
    label: "API direct - Gemini 3 Flash",
    monthlyPrice: null,
    basis: "usage",
    capabilities: ["api", "data", "writing"],
    inputPerMTok: 0.5,
    outputPerMTok: 3,
    sourceUrl: "https://ai.google.dev/pricing"
  },
  {
    id: "api_pro",
    label: "API direct - Gemini 3 Pro",
    monthlyPrice: null,
    basis: "usage",
    capabilities: ["api", "coding", "research"],
    inputPerMTok: 2,
    outputPerMTok: 12,
    sourceUrl: "https://ai.google.dev/pricing"
  }
] satisfies ToolPlan[];

const v0Plans = [
  {
    id: "free",
    label: "Free",
    monthlyPrice: 0,
    basis: "flat",
    capabilities: ["design", "coding"],
    sourceUrl: "https://v0.dev/pricing"
  },
  {
    id: "premium",
    label: "Premium",
    monthlyPrice: 20,
    basis: "perSeat",
    capabilities: ["design", "coding"],
    sourceUrl: "https://v0.dev/pricing"
  },
  {
    id: "team",
    label: "Team",
    monthlyPrice: 30,
    basis: "perSeat",
    minSeats: 2,
    capabilities: ["design", "coding", "collaboration"],
    sourceUrl: "https://v0.dev/pricing"
  },
  {
    id: "business",
    label: "Business",
    monthlyPrice: 100,
    basis: "perSeat",
    minSeats: 5,
    capabilities: ["design", "coding", "collaboration", "governance"],
    sourceUrl: "https://v0.dev/pricing"
  },
  {
    id: "enterprise",
    label: "Enterprise",
    monthlyPrice: null,
    basis: "custom",
    minSeats: 25,
    capabilities: ["design", "coding", "collaboration", "governance"],
    sourceUrl: "https://v0.dev/pricing"
  }
] satisfies ToolPlan[];

export const TOOL_CATALOG = {
  cursor: {
    id: "cursor",
    label: "Cursor",
    category: "coding_assistant",
    sourceUrl: "https://cursor.com/pricing",
    plans: cursorPlans
  },
  github_copilot: {
    id: "github_copilot",
    label: "GitHub Copilot",
    category: "coding_assistant",
    sourceUrl: "https://github.com/features/copilot/plans",
    plans: githubPlans
  },
  claude: {
    id: "claude",
    label: "Claude",
    category: "general_assistant",
    sourceUrl: "https://claude.com/pricing",
    plans: claudePlans
  },
  chatgpt: {
    id: "chatgpt",
    label: "ChatGPT",
    category: "general_assistant",
    sourceUrl: "https://openai.com/chatgpt/pricing",
    plans: chatgptPlans
  },
  anthropic_api: {
    id: "anthropic_api",
    label: "Anthropic API direct",
    category: "api",
    sourceUrl: "https://claude.com/pricing",
    plans: anthropicApiPlans
  },
  openai_api: {
    id: "openai_api",
    label: "OpenAI API direct",
    category: "api",
    sourceUrl: "https://openai.com/api/pricing",
    plans: openAiApiPlans
  },
  gemini: {
    id: "gemini",
    label: "Gemini",
    category: "general_assistant",
    sourceUrl: "https://gemini.google/us/subscriptions/",
    plans: geminiPlans
  },
  v0: {
    id: "v0",
    label: "v0",
    category: "design_builder",
    sourceUrl: "https://v0.dev/pricing",
    plans: v0Plans
  }
} as const satisfies Record<string, ToolDefinition>;

export type ToolId = keyof typeof TOOL_CATALOG;

export function getTool(toolId: ToolId): ToolDefinition {
  return TOOL_CATALOG[toolId];
}

export function getPlan(toolId: ToolId, planId: string): ToolPlan | undefined {
  return TOOL_CATALOG[toolId].plans.find((plan) => plan.id === planId);
}

export function expectedListSpend(plan: ToolPlan, seats: number): number | null {
  if (plan.monthlyPrice === null) {
    return null;
  }

  if (plan.basis === "perSeat") {
    const billableSeats = Math.max(seats, plan.minSeats ?? 1);
    return plan.monthlyPrice * billableSeats;
  }

  return plan.monthlyPrice;
}

export function blendedApiCost(plan: ToolPlan): number | null {
  if (typeof plan.inputPerMTok !== "number" || typeof plan.outputPerMTok !== "number") {
    return null;
  }

  return plan.inputPerMTok * 0.45 + plan.outputPerMTok * 0.55;
}

export function isToolId(value: string): value is ToolId {
  return Object.prototype.hasOwnProperty.call(TOOL_CATALOG, value);
}
