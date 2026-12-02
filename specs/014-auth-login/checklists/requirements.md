# Specification Quality Checklist: Auth — login, session and logged-in header

**Purpose**: Validate specification completeness before planning
**Created**: 2026-09-24
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details leak into user stories (cookie/Route Handler details live in research/plan)
- [x] Focused on user value (log in, see account, log out, recover password)
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain (decisions delegated and recorded)
- [x] Requirements are testable and unambiguous (FR-001…FR-015)
- [x] Success criteria are measurable (4px parity, coverage, build output)
- [x] Edge cases identified (tampered cookie, balance failure, stale hint, missing token)
- [x] Scope bounded (profile modal, `/admin/*` pages and guard out)
- [x] Dependencies and assumptions identified (login response shape, token lifetime)

## Security

- [x] Token never exposed to client JS (httpOnly; view without token)
- [x] No open redirect after login (same-origin path only; `returnUrl` ignored)
- [x] No real auth request outside `AUTH_API_MODE=live`
- [x] Credentials only read from the environment in the opt-in spec

## Feature Readiness

- [x] Every FR maps to an acceptance scenario or edge case
- [x] Parity targets defined per page and for the header/dropdown
