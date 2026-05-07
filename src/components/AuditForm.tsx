"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus, Sparkles, Trash2 } from "lucide-react";
import {
  TOOL_CATALOG,
  USE_CASES,
  expectedListSpend,
  getPlan,
  type ToolId,
  type UseCase
} from "@/src/lib/pricing";
import type { AuditInput, SpendItemInput } from "@/src/lib/audit-engine";

const STORAGE_KEY = "stacktrim:audit-form:v1";

type FormItem = SpendItemInput;

const toolIds = Object.keys(TOOL_CATALOG) as ToolId[];

export function AuditForm() {
  const router = useRouter();
  const [teamSize, setTeamSize] = useState(8);
  const [useCase, setUseCase] = useState<UseCase>("coding");
  const [items, setItems] = useState<FormItem[]>([
    createItem("cursor", "business", 320, 8),
    createItem("chatgpt", "team", 240, 8)
  ]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return;
    }

    try {
      const parsed = JSON.parse(saved) as AuditInput;
      setTeamSize(parsed.teamSize || 8);
      setUseCase(USE_CASES.includes(parsed.useCase) ? parsed.useCase : "coding");
      if (Array.isArray(parsed.items) && parsed.items.length > 0) {
        setItems(parsed.items);
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const formState = useMemo<AuditInput>(
    () => ({
      teamSize,
      useCase,
      items
    }),
    [items, teamSize, useCase]
  );

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(formState));
  }, [formState]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formState)
      });
      const data = (await response.json()) as { id?: string; error?: string };

      if (!response.ok || !data.id) {
        throw new Error(data.error || "Audit failed.");
      }

      router.push(`/audit/${data.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Audit failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function updateItem(id: string, patch: Partial<FormItem>) {
    setItems((current) =>
      current.map((item) => {
        if (item.id !== id) {
          return item;
        }

        const next = { ...item, ...patch };
        if (patch.tool && patch.tool !== item.tool) {
          const firstPlan = TOOL_CATALOG[patch.tool].plans[0];
          next.plan = firstPlan.id;
          next.monthlySpend = expectedListSpend(firstPlan, next.seats) ?? next.monthlySpend;
        }

        return next;
      })
    );
  }

  function addTool() {
    setItems((current) => [...current, createItem("github_copilot", "business", 95, 5)]);
  }

  function removeTool(id: string) {
    setItems((current) =>
      current.length === 1 ? current : current.filter((item) => item.id !== id)
    );
  }

  function loadSample() {
    setTeamSize(18);
    setUseCase("coding");
    setItems([
      createItem("cursor", "enterprise", 2200, 18),
      createItem("github_copilot", "business", 342, 18),
      createItem("claude", "team", 750, 18),
      createItem("openai_api", "gpt_5_5", 1200, 1)
    ]);
  }

  return (
    <form className="audit-shell" onSubmit={handleSubmit}>
      <div className="form-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">AI spend audit</p>
            <h1>Find the waste in your AI stack.</h1>
          </div>
          <button className="icon-text ghost" type="button" onClick={loadSample}>
            <Sparkles aria-hidden="true" size={18} />
            Load sample
          </button>
        </div>

        <div className="top-grid">
          <label>
            <span>Team size</span>
            <input
              min={1}
              max={10000}
              name="teamSize"
              type="number"
              value={teamSize}
              onChange={(event) => setTeamSize(Number(event.target.value))}
            />
          </label>

          <label>
            <span>Primary use case</span>
            <select
              name="useCase"
              value={useCase}
              onChange={(event) => setUseCase(event.target.value as UseCase)}
            >
              {USE_CASES.map((option) => (
                <option key={option} value={option}>
                  {titleCase(option)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="tool-list" aria-label="Paid AI tools">
          {items.map((item, index) => (
            <ToolRow
              index={index}
              item={item}
              key={item.id}
              onChange={(patch) => updateItem(item.id, patch)}
              onRemove={() => removeTool(item.id)}
              removable={items.length > 1}
            />
          ))}
        </div>

        <div className="form-actions">
          <button className="icon-text secondary" type="button" onClick={addTool}>
            <Plus aria-hidden="true" size={18} />
            Add tool
          </button>
          <button className="icon-text primary" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Auditing..." : "Run audit"}
            <ArrowRight aria-hidden="true" size={18} />
          </button>
        </div>

        {error ? <p className="form-error" role="alert">{error}</p> : null}
      </div>

      <aside className="audit-aside" aria-label="Audit preview">
        <p className="eyebrow">Live stack total</p>
        <strong>{formatMoney(items.reduce((sum, item) => sum + item.monthlySpend, 0))}/mo</strong>
        <span>{items.length} tools, {items.reduce((sum, item) => sum + item.seats, 0)} seats entered</span>
        <div className="mini-bars" aria-hidden="true">
          {items.slice(0, 6).map((item) => (
            <span
              key={item.id}
              style={{
                height: `${Math.max(16, Math.min(100, item.monthlySpend / 20))}%`
              }}
            />
          ))}
        </div>
      </aside>
    </form>
  );
}

function ToolRow({
  index,
  item,
  onChange,
  onRemove,
  removable
}: {
  index: number;
  item: FormItem;
  onChange: (patch: Partial<FormItem>) => void;
  onRemove: () => void;
  removable: boolean;
}) {
  const tool = TOOL_CATALOG[item.tool];
  const selectedPlan = getPlan(item.tool, item.plan) ?? tool.plans[0];
  const listSpend = expectedListSpend(selectedPlan, item.seats);

  return (
    <fieldset className="tool-row">
      <legend>Tool {index + 1}</legend>
      <label>
        <span>Tool</span>
        <select
          value={item.tool}
          onChange={(event) => onChange({ tool: event.target.value as ToolId })}
        >
          {toolIds.map((toolId) => (
            <option key={toolId} value={toolId}>
              {TOOL_CATALOG[toolId].label}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span>Plan</span>
        <select value={item.plan} onChange={(event) => onChange({ plan: event.target.value })}>
          {tool.plans.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span>Monthly spend</span>
        <input
          min={0}
          name={`monthlySpend-${item.id}`}
          step="1"
          type="number"
          value={item.monthlySpend}
          onChange={(event) => onChange({ monthlySpend: Number(event.target.value) })}
        />
      </label>

      <label>
        <span>Seats</span>
        <input
          min={1}
          name={`seats-${item.id}`}
          step="1"
          type="number"
          value={item.seats}
          onChange={(event) => onChange({ seats: Number(event.target.value) })}
        />
      </label>

      <div className="row-meta">
        <span>{listSpend === null ? "Custom or usage-based" : `List ${formatMoney(listSpend)}/mo`}</span>
      </div>

      <button
        aria-label={`Remove ${tool.label}`}
        className="icon-only"
        disabled={!removable}
        onClick={onRemove}
        title="Remove tool"
        type="button"
      >
        <Trash2 aria-hidden="true" size={18} />
      </button>
    </fieldset>
  );
}

function createItem(
  tool: ToolId,
  plan: string,
  monthlySpend: number,
  seats: number
): FormItem {
  return {
    id: crypto.randomUUID(),
    tool,
    plan,
    monthlySpend,
    seats
  };
}

function titleCase(value: string): string {
  return value.slice(0, 1).toUpperCase() + value.slice(1);
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
}
