# Metrics

The North Star metric is **qualified savings dollars captured per week**. Completed audits alone are not enough because this is a B2B lead-generation product, not a daily-use consumer app. The product wins when it finds real, credible savings and turns the right cases into Credex conversations. "Qualified" means the audit found at least $500/month in potential savings or at least $1,500/month in retail spend that deserves a credit review.

Three input metrics drive the North Star. First, audit completion rate from landing page visit, because the form has to feel fast enough for a cold founder. Second, qualified-audit rate, because a large number of tiny consumer audits will not create Credex revenue. Third, qualified audit to consultation booking rate, because the CTA and follow-up need to convert high-intent users without feeling predatory.

I would instrument `audit_started`, `tool_added`, `audit_completed`, `public_report_viewed`, `share_clicked`, `lead_captured`, `credex_cta_clicked`, and `consultation_booked`. The first dashboard should split results by primary use case, team size band, total spend band, and acquisition channel. I would also track LLM failure rate because summary quality affects perceived polish but should never block the report.

The pivot trigger is simple: after 500 completed audits, if fewer than 5% are qualified and fewer than 8% of qualified audits click or submit the Credex path, the product is attracting the wrong audience or making recommendations that are not economically urgent. The first pivot would be narrower distribution toward engineering teams with 10+ paid AI seats rather than broader "AI tool users."
