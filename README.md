# SIMSwap SOS

An incident-response workspace for people in Nigeria who suspect their SIM was replaced without their permission. It helps them write down what happened, keep evidence, list the services that depend on their number, follow a short checklist backed by official sources, and prepare complaints they submit themselves.

**What it does not do:** detect a SIM swap, reverse one, freeze accounts, contact providers or banks, or guarantee recovery. It never asks for passwords, PINs, OTPs, BVN or card details.

## Stack
Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Supabase (Postgres, Auth, private Storage, RLS) · Google Gemini via `@google/genai` (server-side only) · Vercel.

## Run it
```bash
npm install
cp .env.example .env.local   # leave empty for demo mode
npm run dev
```
With no Supabase variables the app runs in **demo mode**: fictional data stored in your browser, no backend needed. Fill in `.env.local` to use real accounts and data.

Checks: `npm run lint`, `npx tsc --noEmit`, `npm run build`, `node --experimental-strip-types scripts/selfcheck.mjs`.

## Layout
```
src/app/            pages; src/app/api/** route handlers
src/components/     UI components (ui/ primitives, workspace/ case tabs)
src/lib/api/        typed API client + demo-mode mock backend
src/lib/ai/         Gemini adapter, mock, prompts, Zod output schemas
src/lib/server/     auth, ownership, rate limit, audit, responses
src/lib/validation/ request schemas, credential detection
src/lib/incidents/  status machine, recovery templates
src/types/          shared contract (domain + API)
supabase/           migration and seed
docs/               plan, API contract, schema, AI behaviour, security, design
```

## Status and next steps
See [HANDOFF.md](HANDOFF.md) for what works, what is untested, and the remaining work (Supabase, Gemini, Vercel, security items, official sources).
