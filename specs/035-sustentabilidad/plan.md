# Implementation Plan: Retire "Sustentabilidad" (`/sustentabilidad` → `/apoyo-social`)

**Branch**: `035-sustentabilidad` (spec folder only; work stays on `main`) | **Date**: 2026-11-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/035-sustentabilidad/spec.md`

## Summary

The owner retired Angular's `/sustentabilidad` page (DV1). plp-fend answers it with one **permanent (308)**
redirect to `/apoyo-social`, declared in `next.config.ts` `redirects()` next to the other legacy-path rules,
with a comment explaining why it is permanent. `app/__tests__/next-config.test.ts` gains one case (rule
shape + `/sustentabilidad` matches, `/sustentabilidad/x` does not). Query forwarding and trailing-slash
normalisation come from Next's defaults (research R1–R2). The sitemap is not touched (R3). Contract:
[contracts/redirect.md](./contracts/redirect.md).

## Technical Context

- **Language/Version**: TypeScript 5 strict, Next.js 16.3.6 (App Router). Next doc read:
  `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/redirects.md`.
- **Primary Dependencies**: none new (Next `redirects()`; test uses Next's compiled `path-to-regexp`, as the
  existing cases do).
- **Storage**: N/A.
- **Testing**: Vitest (unit project), extending `app/__tests__/next-config.test.ts`; HTTP check in quickstart.
- **Target Platform**: any client / crawler hitting the Next server.
- **Project Type**: web application (Next.js frontend).
- **Performance Goals**: N/A (edge-level redirect, no data read).
- **Constraints**: 308 only (never 307/404); only `next.config.ts` and its test change (SC-004); zero ESLint
  warnings.
- **Scale/Scope**: 1 config entry + 1 test case (~25 lines).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.* Constitution v2.1.0.

| Principle | Status | Notes |
| --- | --- | --- |
| I. Fixed stack | ✅ | Framework config only. |
| II. Feature structure | ✅ | No feature folder; no route under `app/`. |
| III. Server Components default | ✅ | No component. |
| IV. Typed client, states, no mocks | ✅ | No data flow. |
| V. Auth in httpOnly cookies | ✅ | Not touched. |
| VI. Next 16 mechanics | ✅ | Uses `redirects()` as documented for 16.3.6; no `proxy.ts` change (redirect is not route protection). |
| VII. Testing, Strict TDD | ✅ | RED: new `next-config.test.ts` case fails first; GREEN: add the rule. No module code to cover beyond config. |
| VIII. `@` imports, zero warnings | ✅ | Test already imports `@/next.config`. |
| IX. SEO | ✅ | 308 transfers the indexed URL to `/apoyo-social` (which has full metadata, 007); sitemap keeps `/apoyo-social` and never lists `/sustentabilidad`. |
| Env vars table | ✅ | No variable. |

**Result: PASS, no violations.** Post-design re-check: PASS (design adds nothing beyond the rule and test).

## Project Structure

### Documentation (this feature)

```text
specs/035-sustentabilidad/
├── spec.md
├── plan.md              # this file
├── research.md          # R1–R4
├── data-model.md        # no entities (redirect rule only)
├── quickstart.md        # unit test + HTTP checks
├── contracts/
│   └── redirect.md      # HTTP contract of /sustentabilidad
├── checklists/
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
next.config.ts                       # + { source: "/sustentabilidad", destination: "/apoyo-social", permanent: true } with comment
app/__tests__/next-config.test.ts    # + case: rule shape, /sustentabilidad matches, /sustentabilidad/x does not
```

**Structure Decision**: single Next.js app; config-only change. No `app/(public)/sustentabilidad/` route.

## Slices

| # | Slice | Story | Commit message |
| --- | --- | --- | --- |
| S1 | Permanent redirect + test | US1 | `feat(routing): retire /sustentabilidad with a permanent redirect to /apoyo-social` |

## Complexity Tracking

No constitution violations to justify.
