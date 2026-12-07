# finPilot — your AI money co-pilot (Frontend-only demo build)

> **This is the frontend-only version of finPilot.** It runs completely in the browser (and in Expo Go) with **no backend, no API keys and no `.env` file**. Sign-in, the database and the AI features are simulated on the device so the full user interface can be demonstrated:
>
> | Full app | In this build |
> | --- | --- |
> | Clerk authentication | Local demo sign-in (`lib/mock/clerk.tsx`) |
> | Supabase (Postgres + RLS) | In-browser database saved in localStorage (`lib/mock/db.ts`) with the same query API |
> | Gemini receipt / voice extraction | Simulated AI results (`lib/services/extractTransaction.ts`) |
> | Gemini assistant | Answers calculated from your own transactions (`lib/services/assistant.ts`) |
>
> **Demo login:** `demo@finpilot.app` / `demo1234` (comes with sample accounts, transactions and a budget). You can also create a new account — any verification code is accepted.

## Run on the web

```bash
npm install
npx expo start --web
```

Then open the URL it prints (usually http://localhost:8081). To build static files for hosting:

```bash
npx expo export -p web      # output in dist/
npx serve -s dist           # preview the build locally
```

To reset the sample data, clear the site's local storage in your browser.

## Features

- **Accounts** — multiple accounts (cash, bank, credit card, savings) with a default account and running balances
- **Transactions** — income/expense tracking with categories, search, filters, and daily income vs. expense charts
- **AI receipt scanning** — snap or pick a photo of a receipt (simulated extraction in this build)
- **AI voice entry** — describe a transaction out loud (simulated extraction in this build)
- **Monthly budget** — set a budget and track spend against it on the dashboard
- **CSV export** — downloads a CSV of recent transactions (in the browser)
- **AI assistant** — ask questions about your spending
- **Onboarding** — first-run currency and starting balance setup
- **Biometric lock** — available in the mobile app only

## Tech stack

- [Expo](https://docs.expo.dev/versions/v58.0.0/) (SDK 58) + Expo Router
- [Supabase](https://supabase.com/) (Postgres + Row Level Security) as the backend, authenticated via Clerk's native third-party auth integration (no Supabase JWT template needed)
- [Google Gemini](https://ai.google.dev/) for receipt/voice extraction
- NativeWind (Tailwind for React Native)
- Zustand
- TanStack Query
- React Hook Form + ZOD

_Backend (Clerk, Supabase, Gemini) is part of the full version and is not included in this build._
