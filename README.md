# NewCo Vendor Network — Prototype

Focused full-stack prototype for turning messy vendor intake packets into structured, staff-verified records for Harbor Island.

> **Build status:** Step 3 complete (`auth`, `policy`, and `vendors` API ready; Step 4 Product AI agent next). Sections marked *TBD* will be filled in incrementally as each slice lands.

---

## Setup & Commands

Requirements: **Node.js 24+** and **pnpm** (`corepack enable` or `pnpm` v12+).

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
* **Environment & model config:** Base variables live in [`.env.example`](./.env.example) (`PORT`, `DB_PATH`). Local model / CLI adapter + deterministic `fixture` mode config: `TBD (Step 3/4)`.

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

---

## Time, Assumptions & Scope

* **Actual time spent:** *In progress — updating at wrap-up.*
* **1 feature deliberately left out:** `TBD`
* **1 assumption I'd validate with the client:** `TBD`
* **Unfinished items / Next 3 priorities:**
  1. Product AI agent (local model / CLI adapter + deterministic `fixture` mode + `v1`/`v2` learning case on `VN-003`).
  2. React 19 UI (session switcher, intake, staff review/verification, approved vendor list).
  3. Step 5 API integration tests covering the 3 critical outcomes + final README/Loom wrap-up.

---

## How Coding Agents Helped (Separate from the Product Agent)

*(Updated progressively as each phase finishes; the product extraction agent lives inside `server/` and is separate from this section.)*

* **Planning & design:** Used an AI Project Manager setup to critique the initial 6-hour plan, and lock down business-logic questions upfront. *My call:* Acted as Business Product Manager discussing tech stack choices with the agent (which can change if needed).
* **Implementation:** Helped me with boilerplate details on `DatabaseService`, `DemoAuthGuard`/`RolesGuard`, `ZodValidationPipe`, policy helpers, and `VendorsService` SQLite transactions while I drove the architecture and reviewed every commit slice.
* **Testing:** Helped draft small unit tests for `DatabaseService`, auth guards, policy expiry edge cases, and `VendorsService` review/approval flows (`12 passed` in `pnpm test:server`); I verified builds, lint, and idempotent seeding manually.
* **Review:** `TBD`

### One Agent Suggestion I Changed / Rejected
`TBD`
