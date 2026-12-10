# NewCo Vendor Network — Prototype

Focused full-stack prototype for turning messy vendor intake packets into structured, staff-verified records for Harbor Island.

> **Status:** Complete within the 6-hour cap (~5h 20m spent). All 3 critical automated outcome tests and workspace builds pass.

---

## Setup & Commands

Requirements: **Node.js 24+**, **pnpm** (`corepack enable` or `pnpm` v12+), and **Ollama** with **`qwen2.5:3b`** (optional for live runs; `fixture` mode runs offline).

```bash
# 1. Install dependencies for both apps from the repo root
pnpm install

# 2. Seed SQLite (idempotent; creates the 5 tables + 3 demo users)
pnpm seed

# 3. Run backend (NestJS, http://localhost:3000) & frontend (Vite, http://localhost:5173)
pnpm dev:server
pnpm dev:client

# 4. Build both workspace packages
pnpm build

# 5. Run unit tests (17 passed across 8 suites) & 3 critical API integration tests (4 passed across 2 suites)
pnpm test:server
pnpm test:e2e
```

---

## Demo Credentials & Model Config

* **Seeded demo accounts (`GET /auth/demo-users`, pass header `x-demo-user-id`):**
  * `vendor-001` (`vendor`) — `taylor@tide-hvac.example` (Tide HVAC)
  * `vendor-002` (`vendor`) — `alex@marsh-garden.example` (Marsh Garden)
  * `staff-001` (`staff`) — `reviewer@newco-demo.example` (NewCo Staff Reviewer)
* **Environment & model config:** See [`.env.example`](./.env.example).
  * `PORT=3000`, `DB_PATH=./data/newco.db`
  * `MODEL_MODE=fixture` (`fixture` for deterministic offline simulation labeled `Simulated Fixture`, or `ollama` for live local `qwen2.5:3b`)
  * `OLLAMA_URL=http://localhost:11434`, `OLLAMA_MODEL=qwen2.5:3b`
  * `POST /vendors/intake-ai` accepts optional `mode` (`fixture` | `ollama`) and `prompt_version` (`v1` | `v2`), saves `draft` records only, and falls back to an editable manual draft (`ai_status: 'fallback_manual'`) if Ollama fails.

---

## Key Decisions

* **Why a `pnpm` monorepo (`client/` + `server/`):** Honestly, I didn't want to babysit two separate GitHub repos for a 6-hour prototype. Putting `client` and `server` in one `pnpm` workspace gives me one `pnpm install`, simple root scripts, and zero Turborepo/`shared` build overhead.
* **NestJS over raw Express:** NestJS gives clean boundaries for a 30-minute live follow-up (`DemoAuthGuard` + `RolesGuard` run before pipes/handlers for `401`/`403` cutoffs, and a compact `ZodValidationPipe` keeps validation mental models aligned with React without `class-validator`).
* **Native `node:sqlite` + raw SQL over an ORM:** On Node 24, `node:sqlite` (`DatabaseSync`) works with zero native C++ builds (`better-sqlite3`), zero Prisma codegen, and transparent SQL queries. `:memory:` DBs keep tests fast.
* **Skipping `@nestjs/config` for now:** With only 5 env vars and safe defaults, reading `process.env` directly kept setup lean; easy to swap in `@nestjs/config` if config grows.
* **Pricing, evidence & `vendor_id` rules:** Pricing uses a `1:N` `pricing_items` table so multi-line packets (`hourly` + `per_visit` callout + `quote_required` with `null` amount) preserve every qualifier and `source_excerpt`. Extracted credentials always start `unverified` until staff reviews them, and `vendor_records.vendor_id` skips a strict FK to `users` so `VN-003` (`vendor-003`) can be tested without extra demo logins.
* **Extending categories beyond 3:** Currently `HVAC`, `Cleaning`, and `Landscaping` (plus `LICENSE_REQUIRED_CATEGORIES = ['HVAC']`) live in `server/src/policy/policy.constants.ts`. To scale, I'd move them into a `service_categories` config table storing required credential types and policy rules per category so `evaluateApprovalPolicy` stays data-driven without code edits.
* **Lean React 19 UI (custom CSS + `lucide-react`, no MUI or Zustand):** Skipped Material UI to keep native `<label>` / keyboard accessibility direct and avoid React 19 / TS 7 overhead. Used token CSS (`tokens.css` + `ui.css`), `lucide-react`, React Router, TanStack Query, Zod, and a `localStorage` `SessionContext` starting with **no active user** until chosen, keeping every component under 100 lines.

### One Learning Demonstrated (`v1` vs `v2` on `VN-003`)
* **Before (`v1`) -> After (`v2`):** `v1` models a controlled mistake—accepting *"We are fully insured"* without cross-checking dates. `v2` treats packet text as untrusted and enforces `check_credential_expiry` against `2026-12-08`, flagging `DEMO-COI-003` (`2026-11-30`) as a `conflict`. Staff corrections are persisted in `corrections` (`original_suggestion`, `corrected_value`, `source_excerpt`, `reason`, `actor_id`, `created_at`).
* **Why it helped & what remains unproven:** Explicit tool-backed date checks caught narrative vs. document contradictions deterministically in `fixture` mode and prompted `qwen2.5:3b` to flag the conflict live. What remains unproven: `qwen2.5:3b` (3B) still occasionally leaves `expires_on` null or guesses `rates_effective_date`, and evaluation only covered the 3 synthetic packets—not unseen multi-page PDFs.

---

## Time, Assumptions & Scope

* **Actual time spent:** ~5 hours 20 minutes (within the 6-hour cap, leaving buffer for the Loom recording).
* **1 feature deliberately left out:** Inline UI editing for `pricing_items` arrays and credential `expires_on` dates inside `StaffReviewForm` (the backend `PATCH /vendors/:id/review` already supports updating both, while the React form focuses on scalar vendor fields + explicit credential verification buttons to stay lean inside the 6-hour cap). Also left out `@nestjs/config`, multi-tenant auth, and browser E2E.
* **1 assumption I'd validate with the client:** Based on `demo_policy.json`, `Cleaning` and `Landscaping` require verified unexpired insurance only while trade licenses are only mandatory for `HVAC`—I'd confirm with NewCo whether Harbor Island permits or chemical/landscaping endorsements are also required, and whether minor staff typo fixes on an already-approved record should really force re-approval.
* **Unfinished items & Next 3 priorities:**
  1. Wire `@nestjs/config` + expose inline pricing/credential expiry editing in `StaffReviewForm` + polish a semantic CSS utility/component layer.
  2. Expand seeded synthetic vendor records in `seed.ts` for broader manual QA demos.
  3. Increase unit/UI test coverage (React component tests + Playwright smoke test) and benchmark larger hosted models on extraction accuracy.

---

## How Coding Agents Helped (Separate from the Product Agent)

*(The product extraction agent lives in `server/src/agent/`; below is how coding-assistant tooling supported my development workflow.)*

* **Planning & design:** Used an AI Project Manager setup to critique the initial 6-hour plan and surface business-logic edge cases upfront. *My call:* Acted as Business Product Manager debating stack choices (NestJS over Express, `node:sqlite` over ORM, no MUI) before writing code.
* **Implementation:** Helped draft boilerplate for NestJS modules, Ollama/fixture extraction helpers, CSS tokens, and `<100` LOC React components while I directed the architecture, added the 3 fixture quick-load buttons on Intake, and reviewed every commit slice manually.
* **Testing:** Helped scaffold focused unit tests (`17 passed` in `pnpm test:server`) and the 3 critical outcome Supertest cases (`4 passed` in `pnpm test:e2e`); I verified builds, lint, idempotent seeding, and live `qwen2.5:3b` runs manually.
* **Review:** Used atomic ~200 LOC commit checkpoints and `wc -l` / `oxlint` / `eslint` checks to catch `erasableSyntaxOnly` TS issues and keep all 15 React components/pages under 100 lines.
* **Handoff:** Structured the `.env.example`, progressive README decision log, and Loom walkthrough checklist against the assessment rubric.

### Edit-and-Check Trace & Changed Suggestion
* **Edit-and-check trace (Step 6):** First run of `pnpm test:e2e` failed (`vendor-002` returned records from local `./data/newco.db` instead of `:memory:`, which also revealed `qwen2.5:3b` returning array/boolean `availability` fields in `VN-002`). Registered `DB_PATH_TOKEN` in `DatabaseModule` for clean test isolation and added Zod `z.preprocess` coercion in `ollama.client.ts`, then re-ran `pnpm test:server` (`17/17`), `pnpm test:e2e` (`4/4`), and `pnpm build` (0 errors).
* **Agent suggestion I changed/rejected:** Rejected putting Zustand upfront in React and building a heavy Playwright browser E2E suite in Step 5—kept React Context + TanStack Query for demo session state and fast Supertest API integration tests for the 3 mandatory outcomes instead.
