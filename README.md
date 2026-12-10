# NewCo Vendor Network — Prototype

Focused full-stack prototype for turning messy vendor intake packets into structured, staff-verified records for Harbor Island.

> **Build status:** Step 1 (Monorepo scaffold). Sections marked *TBD* will be filled in incrementally as each slice lands.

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
* *Seed command:* `TBD (Step 2 — SQLite schema + seed for vendor-001, vendor-002, staff)`
* *3 critical outcome tests:* `TBD (Step 5 — API integration tests)`

---

## Demo Credentials & Model Config

* **Demo sessions:** `TBD (Step 2/3 — vendor-001, vendor-002, staff-001)`
* **Model configuration & `.env.example`:** `TBD (Step 3 — local model / CLI adapter + deterministic fixture mode)`

---

## Key Decisions (So Far)

* **Why a `pnpm` monorepo (`client/` + `server/`):** Honestly, I didn't want to babysit two separate GitHub repos for a 6-hour prototype. Putting `client` and `server` in a single `pnpm` workspace means one `pnpm install`, simple root scripts to spin up both FE and BE from the same place, and a clean git history without setting up heavy monorepo tooling like Turborepo or a `shared` build package.
* **NestJS over raw Express:** Express starts faster, sure, but NestJS gives me clean boundaries out of the box (Guards for ownership/staff-only checks, DTOs for validation). The plan is to use only the NestJS pieces that actually pull their weight—no over-engineered patterns just to tick boxes.
* **Pricing & evidence rules:** Modeling vendor pricing as `1:N` items so multi-line packets (like an hourly rate + callout fee + separate emergency quote) keep every qualifier and source snippet intact. Extracted insurance/license references will always land as `unverified` until staff reviews them.

---

## Time, Assumptions & Scope

* **Actual time spent:** *In progress — updating at wrap-up.*
* **1 feature deliberately left out:** `TBD`
* **1 assumption I'd validate with the client:** `TBD`
* **Unfinished items / Next 3 priorities:**
  1. SQLite schema + seed (`vendor-001`, `vendor-002`, `staff`).
  2. NestJS auth guards + approval policy (`as_of_date: 2026-12-08`).
  3. Product AI agent (local model / CLI adapter + deterministic `fixture` mode + `v1`/`v2` learning case).

---

## How Coding Agents Helped (Separate from the Product Agent)

*(Updated progressively as each phase finishes; the product extraction agent lives inside `server/` and is separate from this section.)*

* **Planning & design:** Used an AI Project Manager setup to critique the initial 6-hour plan, and lock down business-logic questions upfront. *My call:* Acted as Bussines Product Manager discussing with agent about tech stack (which can change if needed).
* **Implementation:** `TBD`
* **Testing:** `TBD (Step 2–5 — unit tests + 3 critical API integration tests)`
* **Review:** `TBD`

### One Agent Suggestion I Changed / Rejected
`TBD`
