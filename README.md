# Buildemics Student Public Directory

Students sign in, give consent, upload a resume or project notes, and AI turns them into an editable profile card
that appears in a public, searchable directory. Built for the Buildemics Tech Intern Assignment.

**Stack:** Next.js (App Router, TypeScript, Server Components), Tailwind CSS v4, PostgreSQL (Neon), Prisma 7,
Auth.js v5, Google Gemini with Zod-validated structured output.

## Flow

1. **Sign in** with Google or the reviewer test login.
2. **Consent**: an opt-in switch, off by default, revocable any time. A profile is public only if consent is on **and** it is published (`publicWhere` in `src/lib/directory.ts`, the single source of truth).
3. **Upload** a PDF resume (text is extracted server-side; the file is not stored) and/or paste project notes.
4. **Generate**: Gemini returns JSON for `name, school, grade, headline, skills, subjects, research, projects, links`. The output is validated with Zod and normalised (bad URLs dropped, duplicates removed, grades standardised).
5. **Edit every field**, then publish.
6. **Browse** the public directory at `/` with search and skill / subject / grade / project filters, no login needed.

## Semantic search

The directory search box understands meaning as well as keywords, so "students who did climate research" also finds
work on environmental science or water sustainability.

- Each profile's public text (headline, skills, subjects, research, projects; not name, school or links) is embedded with
  Gemini `gemini-embedding-001` (768 dimensions) when it is saved, and stored in Postgres as a float array.
- A query is embedded, compared to each profile by cosine similarity, and merged with the keyword match. A result needs a
  score of at least 0.60 and must be within 0.08 of the best match, so unrelated queries return nothing.
- Meaning-only matches are tagged "Related match". Exact filters (skill, subject, grade, project) always apply.
- Embeddings are never sent to the browser. Query embeddings are cached and throttled; if the embedding call fails, search
  falls back to keyword matching and says so.
- After seeding or changing the embedding model, run `npm run db:embed` to (re)compute embeddings.

## AI quality and safety

- The resume is treated as untrusted data: the prompt tells the model never to follow instructions inside it, never to invent facts, and to leave unknown fields empty. A planted "ignore all instructions" line in a test resume was ignored.
- Phone numbers, addresses and emails are excluded from the profile.
- Scanned or empty PDFs get a clear message asking for pasted text instead.
- Per-user 30-second cooldown protects the shared free-tier quota; quota errors show a friendly retry message.

## LLM / search-engine indexing

- Server-rendered profile pages at clean URLs: `/students/[slug]`.
- `schema.org` JSON-LD (`ProfilePage` wrapping a `Person`) on every profile.
- Dynamic `sitemap.xml`, `robots.txt` (AI crawlers allowed; dashboard and API blocked) and `/llms.txt`.
- Unique titles, canonical URLs, Open Graph and Twitter tags, plus a generated Open Graph image per profile.
- Non-public or revoked profiles return 404 and vanish from the sitemap and `llms.txt` immediately.
- Student-supplied links carry `rel="nofollow ugc"`.

## Privacy

- Nothing public without explicit consent; revocable instantly.
- Per-field privacy: hide school, hide grade, hide links, and an opt-in "show this email on my profile" switch
  (the sign-in email, or another address; off by default).
  Rules are applied in one place (`src/lib/directory.ts`), so a hidden field is also absent from search, filters,
  JSON-LD, `llms.txt` and the Open Graph image. Regenerating with AI never resets these choices.
- The admin page (`/admin`) lists every card with its entry ID, slug, status, and created / last-updated / consent
  timestamps (IST). See `/privacy`.

## Featured researchers

`isFeaturedResearcher` is an admin-only flag, toggled at `/admin` (users listed in `ADMIN_EMAILS`). Featured students get a
"Buildemics Researcher" badge and sort first.

## Run locally

```bash
npm install
cp .env.example .env   # then fill in values
npx prisma migrate deploy
npm run db:seed        # 9 fictional sample profiles
npm run db:embed       # compute search embeddings (needs GEMINI_API_KEY)
npm run dev
```

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string (use `sslmode=verify-full`) |
| `AUTH_SECRET` | Random string for signing sessions (`npx auth secret`) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google OAuth (optional; button hidden if unset) |
| `TEST_LOGIN_EMAIL`, `TEST_LOGIN_PASSWORD` | Reviewer test account |
| `ADMIN_EMAILS` | Comma-separated admin emails |
| `GEMINI_API_KEY`, `LLM_MODEL` | Gemini key; optional model to try first (otherwise fast "lite" models, with fallbacks) |
| `SITE_URL` | Public origin, used in sitemap, canonical URLs and JSON-LD |

## Sample data

`prisma/seed.ts` creates nine **fictional** students (fictional schools, mentors and projects; emails end in `@example.invalid`).

## What I would build next

See the submission note.
