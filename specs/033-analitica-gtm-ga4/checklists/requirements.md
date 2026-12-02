# Specification Quality Checklist: Site analytics (GTM, GA4, Meta Pixel)

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-11-11
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain (all resolved in Clarifications Session 2026-11-11: FR-001, FR-009, FR-014)
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- Validation iteration 1: all non-clarification items pass. The spec names third-party tools (GTM, GA4,
  Meta Pixel), their ids, the verification meta tag and environment variable names; these are the
  feature's subject and parity contracts (constitution Principle I and the variable table), not an
  implementation choice — same convention as 013/021/030/032.
- Deviations from Angular are listed and justified (DV1–DV4); everything else is parity with
  `specs/_source-maps/analytics.md`.
- Key finding: Angular never loads GTM (map §2, AN1). Enabling it is a constitution-driven deviation.
- Validation iteration 2 (clarify, 2026-11-11): owner moved GA4 and the Meta Pixel into the GTM
  container, approved the deferred GTM loading pattern from `new-web-aviva` (DV5) and production-only
  analytics (DV6). Deviations now DV1–DV6. No markers remain; ready for `/speckit-plan`.
- Open planning point: the repo has no explicit production-vs-QA flag; the spec relies on
  `NEXT_PUBLIC_GTM_ID` being set only in production plus `NODE_ENV` (see spec Assumptions).
