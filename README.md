# StackTrim

StackTrim is a free AI spend audit tool for startup founders and engineering managers who need a second opinion before renewing Cursor, Claude, ChatGPT, Copilot, Gemini, v0, or API spend. It shows savings before asking for email, creates a public share URL, and routes high-savings cases toward a Credex consultation.

Live URL: **add deployed URL here after Vercel/Netlify deployment**

## Screenshots

![Spend input form](docs/screenshots/form.svg)
![Audit result page](docs/screenshots/results.svg)
![Lead capture and Credex CTA](docs/screenshots/lead.svg)

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Run checks:

```bash
npm run lint
npm test
npm run build
```

## Deploy

1. Create the Supabase tables from `ARCHITECTURE.md`.
2. Configure the variables from `.env.example` in Vercel or Netlify.
3. Deploy the repo. Set `NEXT_PUBLIC_APP_URL` to the production URL so shared audit links and OG metadata resolve correctly.

Local development falls back to `.data/store.json`; production should use Supabase plus Resend.

## Decisions

1. **Next.js App Router over a static SPA:** share URLs need server-rendered metadata, API routes, and deploy-friendly backend behavior.
2. **Hardcoded audit rules over AI math:** the LLM only writes the summary. Pricing and recommendations stay deterministic and testable.
3. **Supabase REST instead of SDK:** fewer dependencies, no client-side secrets, and simple service-role writes from server routes.
4. **Email gate after value:** audits are saved before lead capture, so users see the report first and the product stays trust-building.
5. **No invented Credex discount percentage:** the app flags retail-credit review opportunities but only counts savings from plan, model, or consolidation moves with traceable math.

## Submission Honesty

`DEVLOG.md`, `REFLECTION.md`, and `USER_INTERVIEWS.md` include candidate-owned sections that must be completed from real work and real conversations before submission. Do not submit fabricated interview notes or backdated devlog entries.
