# JobFit AI

> AI-powered resume analyzer that scores your resume against a target job description, flags missing keywords, checks ATS compatibility, and rewrites weak bullet points — in real time.

**[Live Demo](https://jobfit-ai-pi.vercel.app)** · **[Report an Issue](https://github.com/rahul-nishad5708/jobfit-ai/issues)**

![Landing Page](./docs/screenshots/landing-page.png)

## Overview

JobFit AI is a full-stack SaaS application built to solve a real problem in the job search: generic resumes get filtered out by ATS software before a human ever sees them. Users upload a resume and paste a target job description, and the app returns a match score, missing keywords, ATS formatting warnings, and AI-rewritten bullet points — streamed live as the AI generates them.

This was built as an end-to-end product, not just a UI demo: it includes real authentication, a real payment flow, usage-based tiering, and production deployment.

## Features

- 🔐 **Authentication** — Email/password and Google OAuth via NextAuth.js, with protected routes and session management
- 📄 **Resume Parsing** — Server-side text extraction from PDF and DOCX files, including a custom ligature-repair pass for LaTeX/Overleaf-generated PDFs that strip characters like "fi" and "fl"
- 🤖 **AI Analysis** — Google Gemini API integration with streaming responses (Server-Sent Events), defensive JSON parsing, and structured output validation
- 📊 **Match Scoring** — Match percentage, missing keyword detection, ATS-friendliness check, and before/after bullet point suggestions
- 🗂️ **History** — Every analysis is saved and viewable later, tied to the logged-in user
- 💳 **Payments** — Razorpay integration (one-time order flow) with HMAC signature verification and webhook-based Pro tier activation
- 🚦 **Usage Limits** — Free tier capped at 5 analyses/month; Pro tier unlocks unlimited analyses for 30 days per purchase

## Screenshots

| Sign In | Analysis Results |
|---|---|
| ![Login](./docs/screenshots/login.png) | ![Results](./docs/screenshots/analysis-results.png) |

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router), TypeScript |
| Styling | Tailwind CSS |
| Database | PostgreSQL (Neon), Prisma ORM |
| Auth | NextAuth.js (Credentials + Google OAuth) |
| AI | Google Gemini API (streaming) |
| Payments | Razorpay (Orders API, webhooks) |
| Deployment | Vercel |

## Architecture Notes

A few decisions worth calling out for anyone reviewing the code:

- **PDF extraction** uses `unpdf` (a serverless wrapper around Mozilla's PDF.js) instead of `pdf-parse`, because LaTeX-generated PDFs use font encodings that `pdf-parse` fails to read reliably. A post-processing ligature-repair step catches the common failure cases (`work ow` → `workflow`, `e ciency` → `efficiency`).
- **AI responses are streamed** via Server-Sent Events rather than awaited in full — the client renders raw text as it arrives, then transitions to the structured results UI once the full JSON payload is validated.
- **Payments use a one-time Orders flow**, not Razorpay Subscriptions — a Pro purchase sets a `proExpiresAt` timestamp 30 days out rather than registering a recurring mandate. This was a deliberate tradeoff to avoid India's e-mandate authorization requirements while still demonstrating a full signature-verified payment flow with webhook handling.

## Getting Started (Local Development)

```bash
git clone https://github.com/rahul-nishad5708/jobfit-ai.git
cd jobfit-ai
npm install
```

Create a `.env` file with the following variables:

```
DATABASE_URL=
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GEMINI_API_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

Then run:

```bash
npx prisma db push
npm run dev
```

Visit `http://localhost:3000`.

## License

This project was built for portfolio and learning purposes.
