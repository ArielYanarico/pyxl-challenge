# NewCo Vendor Network — Prototype

Focused full-stack prototype for turning messy vendor intake packets into structured, staff-verified records for Harbor Island.

> **Build status:** Step 5 Frontend complete (Intake, Records, Staff Review/Corrections, Evidence Verification, Approval & Approved List); 3 critical API integration tests next. Sections marked *TBD* will be filled in incrementally as each slice lands.

---

## Setup & Commands

Requirements: **Node.js 24+**, **pnpm** (`corepack enable` or `pnpm` v12+), **Ollama** and **Qween2.5:3b** (recomended).

```bash
# Install dependencies for both apps from the repo root
pnpm install

# Run backend (NestJS, default http://localhost:3000)
pnpm dev:server

# Run frontend (React 19 + Vite, default http://localhost:5173)
pnpm dev:client

# Build both workspace packages
pnpm build

# Run backend tests
pnpm test:server
```

### Seed & Integration Tests
* **Seed command:** `pnpm seed` (idempotent; creates the 5 SQLite tables if missing and inserts the 3 demo users)
* **3 critical outcome tests:** `TBD (Step 5 — API integration tests)`

---

## Demo Credentials & Model Config

* **Seeded demo accounts (`users` table via `GET /auth/demo-users`):**
  * `vendor-001` (`vendor` role) — `taylor@tide-hvac.example`
  * `vendor-002` (`vendor` role) — `alex@marsh-garden.example`
  * `staff-001` (`staff` role) — `reviewer@newco-demo.example`
  * *Session header:* pass `x-demo-user-id` (e.g., `vendor-001` or `staff-001`), validated against SQLite by `DemoAuthGuard`.
* **Environment & model config:** See [`.env.example`](./.env.example).
  * `PORT=3000`, `DB_PATH=./data/newco.db`
  * `MODEL_MODE=fixture` (`fixture` for deterministic offline simulation labeled `simulated: true`, or `ollama` for live local model runs)
  * `OLLAMA_URL=http://localhost:11434`, `OLLAMA_MODEL=qwen2.5:3b`
  * `POST /vendors/intake-ai` accepts optional `mode` (`fixture` | `ollama`) and `prompt_version` (`v1` | `v2`), saves a `draft` only, and falls back cleanly to an editable manual draft (`ai_status: 'fallback_manual'`) if Ollama is unreachable or returns bad JSON.

---

## Key Decisions (So Far)

* **Why a `pnpm` monorepo (`client/` + `server/`):** Honestly, I didn't want to babysit two separate GitHub repos for a 6-hour prototype. Putting `client` and `server` in a single `pnpm` workspace means one `pnpm install`, simple root scripts to spin up both FE and BE from the same place, and a clean git history without setting up heavy monorepo tooling like Turborepo or a `shared` build package.
* **NestJS over raw Express:** Express starts faster, sure, but NestJS gives me clean boundaries out of the box (Guards for ownership/staff-only checks, DTOs for validation). The plan is to use only the NestJS pieces that actually pull their weight—no over-engineered patterns just to tick boxes.
* **Native `node:sqlite` + raw SQL over an ORM:** Since I'm on Node 24, `node:sqlite` (`DatabaseSync`) works right out of the box—no native C++ builds (`better-sqlite3`), no Prisma codegen, and no migration boilerplate for a 5-table prototype. Writing the SQL directly keeps every query transparent if I need to adjust a rule in the live follow-up, and `:memory:` databases make tests super fast.
* **Skipping `@nestjs/config` for now:** Right now `.env.example` is tiny (`PORT` and `DB_PATH`), so reading `process.env` with safe defaults avoids extra module wiring. If env config grows later and time permits, adding `@nestjs/config` is straightforward.
* **Pricing, evidence & `vendor_id` rules:** Modeling vendor pricing as `1:N` items so multi-line packets (like an hourly rate + callout fee + separate emergency quote) keep every qualifier and source snippet intact. Extracted insurance/license references always land as `unverified` until staff reviews them, and `vendor_records.vendor_id` avoids a strict FK to `users` so `VN-003` (`vendor-003`) can still be tested without inventing extra user sessions.
* **Guards + `ZodValidationPipe` over interceptors / `class-validator`:** Using `DemoAuthGuard` and `RolesGuard` instead of interceptors because NestJS runs Guards before pipes/handlers—clean `401`/`403` cutoffs before any payload work. Using a tiny `ZodValidationPipe` so backend and frontend share the same validation mental model without adding `class-validator`.
* **Pure approval policy (`as_of_date = 2026-12-08`):** Kept `evaluateApprovalPolicy` as a pure function enforcing contact info (`email` or `phone`), Harbor Island coverage, stated pricing basis, verified unexpired insurance (inclusive through `2026-12-08`), and verified unexpired license for `HVAC`.
* **Transactional vendor workflow & ownership isolation:** `VendorsService` wraps draft creation and staff edits in explicit SQLite transactions, forces `vendor_id` from the authenticated session for vendor callers (ignoring spoofed IDs), restricts `GET /vendors/approved`, `PATCH /vendors/:id/review`, `PATCH /vendors/:id/credentials/:credId/verify`, and `POST /vendors/:id/approve` to `staff`, logs every reviewed field change in `corrections`, and clears `approved` status if an approved record is later edited.
* **Product AI Agent (`qwen2.5:3b` + `fixture` + `v1`/`v2` learning):** Built a narrow tool-calling loop over Ollama `/api/chat` (`check_credential_expiry` and `lookup_policy_requirements`) alongside deterministic `fixture` extraction. On `VN-003`, `v1` models the controlled mistake (accepting *"We are fully insured"* without checking dates) while `v2` enforces date checks against `2026-12-08` and flags the `2026-11-30` expiry conflict. Testing `qwen2.5:3b` live confirmed it invokes tools and flags the conflict, though a 3B model can still leave `expires_on` null or guess `rates_effective_date`—solid proof of why AI only creates drafts and staff review remains mandatory.
* **Lean React 19 UI (custom CSS + `lucide-react`, no MUI or Zustand):** Skipped Material UI to avoid React 19 / TS 7 overhead and keep native `<label>` / keyboard accessibility straightforward, using a small reusable token CSS layer (`tokens.css` + `ui.css`) and `lucide-react` icons. Used React Router, TanStack Query, Zod, and a `localStorage` `SessionContext` starting with no active session until selected, skipping Zustand until complex shared client state actually demands it, and keeping every component under 100 lines.

---

## Time, Assumptions & Scope

* **Actual time spent:** *In progress — updating at wrap-up.*
* **1 feature deliberately left out:** `TBD`
* **1 assumption I'd validate with the client:** `TBD`
* **Unfinished items / Next 3 priorities:**
  1. Automated API integration tests covering the 3 critical outcomes (`Step 6`).
  2. Finalize README handoff fields (`actual time`, `1 omitted feature`, `1 client assumption`, `Review`, `1 rejected suggestion`, trace).
  3. Record the 6–8 min English Loom walkthrough.

---

## How Coding Agents Helped (Separate from the Product Agent)

*(Updated progressively as each phase finishes; the product extraction agent lives inside `server/` and is separate from this section.)*

* **Planning & design:** Used an AI Project Manager setup to critique the initial 6-hour plan, and lock down business-logic questions upfront. *My call:* Acted as Business Product Manager discussing tech stack choices with the agent (which can change if needed).
* **Implementation:** Helped me with boilerplate details across NestJS modules, Ollama/fixture extraction helpers, CSS tokens, and atomic React views (`<100` LOC per component across Intake, Records, Review/Corrections, and Approved List) while I drove the architecture, chose native CSS + `lucide-react` over MUI, and added 3 quick-load packet buttons for intake UX.
* **Testing:** Helped draft small unit tests across database, auth guards, policy expiry, `VendorsService`, and agent fixture/fallback cases (`17 passed` in `pnpm test:server`); I verified builds, lint, seed idempotency, and the live `qwen2.5:3b` run manually.
* **Review:** `TBD`

### One Agent Suggestion I Changed / Rejected
`TBD`
