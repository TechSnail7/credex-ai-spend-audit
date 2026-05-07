"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  RotateCcw,
  ShieldCheck
} from "lucide-react";
import type { AuditResult } from "@/src/lib/audit-engine";

export function AuditResults({
  auditId,
  auditUrl,
  result
}: {
  auditId: string;
  auditUrl: string;
  result: AuditResult;
}) {
  const credexUrl = process.env.NEXT_PUBLIC_CREDEX_CALENDLY_URL || "https://credex.rocks";
  const [copied, setCopied] = useState(false);

  async function copyShareUrl() {
    await navigator.clipboard.writeText(auditUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="result-page">
      <section className={`result-hero ${result.segment}`}>
        <div className="result-copy">
          <p className="eyebrow">Public AI spend report</p>
          <h1>
            {result.segment === "healthy"
              ? "You are spending well."
              : `${formatMoney(result.totalMonthlySavings)} saved monthly.`}
          </h1>
          <p>{result.summary}</p>
          <div className="hero-actions">
            <button className="icon-text secondary" type="button" onClick={copyShareUrl}>
              <Copy aria-hidden="true" size={18} />
              {copied ? "Copied" : "Share URL"}
            </button>
            <Link className="icon-text ghost" href="/">
              <RotateCcw aria-hidden="true" size={18} />
              New audit
            </Link>
          </div>
        </div>

        <div className="savings-board" aria-label="Savings summary">
          <div>
            <span>Monthly savings</span>
            <strong>{formatMoney(result.totalMonthlySavings)}</strong>
          </div>
          <div>
            <span>Annual savings</span>
            <strong>{formatMoney(result.totalAnnualSavings)}</strong>
          </div>
          <div>
            <span>Spend score</span>
            <strong>{result.score}/100</strong>
          </div>
          <div>
            <span>Per developer</span>
            <strong>{formatMoney(result.benchmark.monthlyPerDeveloper)}</strong>
          </div>
        </div>
      </section>

      <section className="result-band">
        <div className="result-grid">
          <div className="breakdown">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Breakdown</p>
                <h2>Recommended moves</h2>
              </div>
              <span className="benchmark-pill">{result.benchmark.interpretation}</span>
            </div>

            <div className="line-list">
              {result.items.map((item) => (
                <article className={`line-item ${item.severity}`} key={item.id}>
                  <div className="line-main">
                    <div>
                      <h3>{item.toolName}</h3>
                      <p>
                        {item.planName}
                        {" -> "}
                        {item.recommendedPlan}
                      </p>
                    </div>
                    <strong>{formatMoney(item.monthlySavings)}/mo</strong>
                  </div>
                  <div className="line-flow">
                    <span>{formatMoney(item.currentSpend)}</span>
                    <ArrowRight aria-hidden="true" size={16} />
                    <span>
                      {item.recommendedSpend === null
                        ? "Custom"
                        : formatMoney(item.recommendedSpend)}
                    </span>
                  </div>
                  <p>{item.reason}</p>
                </article>
              ))}
            </div>
          </div>

          <aside className="capture-panel">
            {result.totalMonthlySavings >= 500 ? (
              <div className="credex-callout">
                <ShieldCheck aria-hidden="true" size={22} />
                <h2>Credex can help capture the upside.</h2>
                <p>
                  Clean up plan waste first, then price-check the remaining high-spend tools through
                  discounted AI infrastructure credits.
                </p>
                <a className="icon-text primary" href={credexUrl} rel="noreferrer" target="_blank">
                  <CalendarClock aria-hidden="true" size={18} />
                  Book Credex consult
                  <ExternalLink aria-hidden="true" size={16} />
                </a>
              </div>
            ) : (
              <div className="credex-callout calm">
                <CheckCircle2 aria-hidden="true" size={22} />
                <h2>{result.segment === "healthy" ? "No forced savings." : "Worth a light follow-up."}</h2>
                <p>
                  {result.segment === "healthy"
                    ? "This stack is lean enough that alerts beat a sales call."
                    : "The savings are real but not yet consultation-sized."}
                </p>
              </div>
            )}

            <LeadCapture auditId={auditId} highSavings={result.totalMonthlySavings >= 500} />
          </aside>
        </div>
      </section>
    </main>
  );
}

function LeadCapture({
  auditId,
  highSavings
}: {
  auditId: string;
  highSavings: boolean;
}) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [teamSize, setTeamSize] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setMessage(null);

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          auditId,
          email,
          companyName,
          role,
          teamSize,
          website
        })
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error || "Unable to save email.");
      }

      setStatus("done");
      setMessage(
        highSavings
          ? "Report captured. Check your inbox; Credex can follow up on the savings case."
          : "Report captured. You are on the optimization alert list."
      );
    } catch (caught) {
      setStatus("error");
      setMessage(caught instanceof Error ? caught.message : "Unable to save email.");
    }
  }

  return (
    <form className="lead-form" onSubmit={submitLead}>
      <div>
        <p className="eyebrow">Capture report</p>
        <h2>{highSavings ? "Send this to your inbox." : "Get optimization alerts."}</h2>
      </div>

      <label>
        <span>Email</span>
        <input
          autoComplete="email"
          name="email"
          required
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>

      <div className="lead-grid">
        <label>
          <span>Company</span>
          <input
            autoComplete="organization"
            name="companyName"
            type="text"
            value={companyName}
            onChange={(event) => setCompanyName(event.target.value)}
          />
        </label>
        <label>
          <span>Role</span>
          <input
            autoComplete="organization-title"
            name="role"
            type="text"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          />
        </label>
      </div>

      <label>
        <span>Team size</span>
        <input
          min={1}
          name="leadTeamSize"
          type="number"
          value={teamSize}
          onChange={(event) => setTeamSize(event.target.value)}
        />
      </label>

      <label className="honeypot" aria-hidden="true">
        <span>Website</span>
        <input
          autoComplete="off"
          tabIndex={-1}
          name="website"
          type="text"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </label>

      <button className="icon-text primary" disabled={status === "loading" || status === "done"} type="submit">
        <Mail aria-hidden="true" size={18} />
        {status === "loading" ? "Saving..." : status === "done" ? "Saved" : "Email report"}
      </button>

      {message ? <p className={status === "error" ? "form-error" : "form-success"}>{message}</p> : null}
    </form>
  );
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
}
