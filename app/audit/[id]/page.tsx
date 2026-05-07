import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuditResults } from "@/src/components/AuditResults";
import { getAuditUrl } from "@/src/lib/public-url";
import { getAudit } from "@/src/lib/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const audit = await getAudit(id);

  if (!audit) {
    return {
      title: "Audit not found - StackTrim"
    };
  }

  const title =
    audit.result.totalMonthlySavings >= 100
      ? `StackTrim found $${Math.round(audit.result.totalMonthlySavings).toLocaleString("en-US")}/mo in AI savings`
      : "StackTrim says this AI stack is spending well";
  const description = `${audit.result.items.length} tools audited. Annual savings: $${Math.round(audit.result.totalAnnualSavings).toLocaleString("en-US")}.`;

  return {
    title,
    description,
    alternates: { canonical: getAuditUrl(id) },
    openGraph: {
      title,
      description,
      type: "website",
      url: getAuditUrl(id),
      images: ["/og-image.svg"]
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-image.svg"]
    }
  };
}

export default async function AuditPage({ params }: PageProps) {
  const { id } = await params;
  const audit = await getAudit(id);

  if (!audit) {
    notFound();
  }

  return <AuditResults auditId={id} auditUrl={getAuditUrl(id)} result={audit.result} />;
}
