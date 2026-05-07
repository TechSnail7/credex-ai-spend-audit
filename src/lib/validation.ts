import {
  USE_CASES,
  getPlan,
  isToolId,
  type ToolId,
  type UseCase
} from "./pricing";
import type { AuditInput, SpendItemInput } from "./audit-engine";

export interface LeadInput {
  auditId: string;
  email: string;
  companyName?: string;
  role?: string;
  teamSize?: number;
  website?: string;
}

export function parseAuditInput(payload: unknown): AuditInput {
  if (!isRecord(payload)) {
    throw new Error("Request body must be an object.");
  }

  const teamSize = parseNumber(payload.teamSize, "teamSize", 1, 10000);
  const useCase = parseUseCase(payload.useCase);
  const rawItems = Array.isArray(payload.items) ? payload.items : [];

  if (rawItems.length === 0) {
    throw new Error("Add at least one AI tool.");
  }

  if (rawItems.length > 16) {
    throw new Error("A single audit supports up to 16 tools.");
  }

  const items: SpendItemInput[] = rawItems.map((rawItem, index) =>
    parseSpendItem(rawItem, index)
  );

  return { teamSize, useCase, items };
}

export function parseLeadInput(payload: unknown): LeadInput {
  if (!isRecord(payload)) {
    throw new Error("Request body must be an object.");
  }

  const auditId = parseString(payload.auditId, "auditId", 120);
  const email = parseString(payload.email, "email", 254).toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }

  return {
    auditId,
    email,
    companyName: parseOptionalString(payload.companyName, 120),
    role: parseOptionalString(payload.role, 120),
    teamSize:
      payload.teamSize === undefined || payload.teamSize === null || payload.teamSize === ""
        ? undefined
        : parseNumber(payload.teamSize, "teamSize", 1, 10000),
    website: parseOptionalString(payload.website, 300)
  };
}

function parseSpendItem(rawItem: unknown, index: number): SpendItemInput {
  if (!isRecord(rawItem)) {
    throw new Error(`Tool ${index + 1} must be an object.`);
  }

  const tool = parseToolId(rawItem.tool);
  const plan = parseString(rawItem.plan, `items[${index}].plan`, 120);

  if (!getPlan(tool, plan)) {
    throw new Error(`Unknown plan "${plan}" for ${tool}.`);
  }

  return {
    id: parseOptionalString(rawItem.id, 80) || crypto.randomUUID(),
    tool,
    plan,
    monthlySpend: parseNumber(rawItem.monthlySpend, "monthlySpend", 0, 10000000),
    seats: Math.round(parseNumber(rawItem.seats, "seats", 1, 10000))
  };
}

function parseToolId(value: unknown): ToolId {
  const raw = parseString(value, "tool", 80);
  if (!isToolId(raw)) {
    throw new Error(`Unsupported tool "${raw}".`);
  }

  return raw;
}

function parseUseCase(value: unknown): UseCase {
  const raw = parseString(value, "useCase", 40);
  if (!USE_CASES.includes(raw as UseCase)) {
    throw new Error("Unsupported primary use case.");
  }

  return raw as UseCase;
}

function parseString(value: unknown, fieldName: string, maxLength: number): string {
  if (typeof value !== "string") {
    throw new Error(`${fieldName} must be a string.`);
  }

  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${fieldName} is required.`);
  }

  if (trimmed.length > maxLength) {
    throw new Error(`${fieldName} is too long.`);
  }

  return trimmed;
}

function parseOptionalString(value: unknown, maxLength: number): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  return trimmed.slice(0, maxLength);
}

function parseNumber(
  value: unknown,
  fieldName: string,
  min: number,
  max: number
): number {
  const parsed = typeof value === "number" ? value : Number(value);

  if (!Number.isFinite(parsed)) {
    throw new Error(`${fieldName} must be a number.`);
  }

  if (parsed < min || parsed > max) {
    throw new Error(`${fieldName} must be between ${min} and ${max}.`);
  }

  return parsed;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
