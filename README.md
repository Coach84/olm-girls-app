# ⚽ OLM Girls — Training Hub

A coaching and team management app for OLM Girls U14s football team. Built with React, Supabase, and AI-powered drill generation.

## Features

### Available Now
- 🤖 **AI Drill Generation** — Generate training drills using Google Gemini AI
- 📋 **Drill Library** — Create, edit, search, and share training drills
- ⚽ **2D Pitch Visualisation** — Visual setup diagrams for every drill
- 👥 **Role-based Access** — Coach, Player, and Parent roles with appropriate permissions
- 📱 **Mobile-first PWA** — Works on any device, installable on phone
- 🔒 **Content Moderation** — All user inputs checked for inappropriate content
- 📋 **WhatsApp TLDR** — Copy drill summaries for sharing on WhatsApp
- 🛡️ **GDPR Compliant** — Parental consent flow, data minimisation, right to erasure

### Coming Soon
- 🎯 Animated Patterns of Play with coach voting
- 📅 Scheduling & Attendance (Spond replacement)
- 👕 Player Positions (4-3-3 with 1st/2nd/3rd choice)
- 🏃 Outside Training Challenges & Leaderboard
- 📊 Session Feedback from coaches, players & parents
- 🏟️ Game Day warm-ups & match feedback

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React + Vite + TypeScript + Tailwind CSS |
| Database & Auth | Supabase (PostgreSQL) |
| AI | Google Gemini API (free tier) |
| Content Moderation | Google Perspective API + local fallback |
| Hosting | Vercel |
| CI/CD | GitHub Actions |
| Testing | Vitest + React Testing Library |
| PWA | vite-plugin-pwa |

## Quick Start

### Prerequisites
- Node.js 20+
- A Supabase account (free): [supabase.com](https://supabase.com)
- A Google Gemini API key (free): [aistudio.google.com](https://aistudio.google.com/apikey)

### Setup

1. **Clone the repo**
   ```bash
   git clone https://github.com/Coach84/olm-girls-app.git
   cd olm-girls-app
   npm install
   ```

2. **Create a Supabase project**
   - Go to [supabase.com/dashboard](https://supabase.com/dashboard)
   - Create a new project
   - Go to SQL Editor and run the contents of `supabase/migrations/001_initial_schema.sql`
   - Go to Settings > API to get your URL and anon key

3. **Configure environment**
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` with your Supabase URL and anon key.

4. **Run locally**
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173)

5. **Set up AI** (in-app)
   - Sign in as a coach
   - Go to Settings
   - Paste your Gemini API key

### First Time Setup
1. Register as a coach (first coach account needs to be manually approved in Supabase dashboard)
2. Go to Settings and add your Gemini API key
3. Try generating a drill with AI!
4. Approve other users as they register

## Development

```bash
# Run dev server
npm run dev

# Run tests
npx vitest run --config vitest.config.ts

# Run tests in watch mode
npx vitest --config vitest.config.ts

# Type check
npx tsc --noEmit

# Build for production
npm run build

# Preview production build
npm run preview
```

## CI/CD Pipeline

Every push and PR triggers:
1. ✅ TypeScript type checking
2. ✅ Test suite
3. ✅ Production build

Merges to `main` additionally:
4. 🔒 Requires approval (GitHub Environment protection)
5. 🚀 Auto-deploys to Vercel

## Project Structure

```
src/
├── components/       # Reusable UI components
│   ├── auth/         # Auth-related components
│   ├── common/       # Shared components
│   ├── drills/       # Drill-specific components
│   ├── layout/       # App layout (nav, header)
│   ├── pitch/        # 2D pitch visualization
│   └── sessions/     # Session components
├── hooks/            # Custom React hooks
├── lib/              # External service clients (Supabase)
├── pages/            # Route page components
├── services/         # Business logic
│   └── ai/           # AI provider abstraction (Gemini, OpenAI, etc.)
├── stores/           # Zustand state stores
└── types/            # TypeScript type definitions

supabase/
└── migrations/       # Database schema SQL

tests/                # Test files
.github/workflows/    # CI/CD pipeline
```

## AI Provider System

The app uses a pluggable AI provider system. By default it uses Google Gemini (free), but coaches can configure alternative providers:

- **Google Gemini** (default, free) — Good quality, generous free tier
- **OpenAI** (optional, ~£3-5/month) — Better structured output
- **Any provider** — Implement the `AIProviderInterface` to add your own

API keys are stored locally on each user's device, never on the server.

## Data Protection & GDPR

This app is designed for a youth (U14) football team and complies with:
- **UK GDPR** / Data Protection Act 2018
- **ICO Children's Code** (Age Appropriate Design Code)
- **Scottish FA** safeguarding principles

Key protections:
- Parental consent required for all player accounts
- Minimal data collection (name + email only)
- Content moderation on all user inputs
- Data export and deletion capabilities
- No profiling or analytics of children
- Encrypted data in transit and at rest (Supabase)

## Contributing

This is an open-source project. PRs welcome! Please ensure:
1. All tests pass
2. TypeScript has no errors
3. New features include tests
4. Code follows existing patterns

## License

MIT
