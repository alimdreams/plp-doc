# Quickstart: Retire "Sustentabilidad"

## Prerequisites

`npm install`; `.env.local` as for any local run (`/apoyo-social` reads 007's content API).

## 1. Unit test (Strict TDD)

```bash
npx vitest run app/__tests__/next-config.test.ts
```

Expected: the new `/sustentabilidad` case is RED before the rule exists and GREEN after; all other cases
stay green. Rule shape and matching per [contracts/redirect.md](./contracts/redirect.md).

## 2. HTTP checks (production build)

```bash
npm run build && npm run start   # port 3000
curl -sI http://localhost:3000/sustentabilidad                    # Q1: 308, location: /apoyo-social
curl -sI "http://localhost:3000/sustentabilidad?utm_source=x"     # Q2: 308, location: /apoyo-social?utm_source=x
curl -sIL http://localhost:3000/sustentabilidad/ | rg -i '^(HTTP|location)'   # Q3: 308, 308, 200
curl -s http://localhost:3000/sitemap.xml | rg -c sustentabilidad  # Q4: no match (exit 1)
```

## 3. Slice checkpoint

```bash
npm run lint -- --max-warnings=0 && npx tsc --noEmit && npx vitest run app/__tests__/next-config.test.ts
git diff --stat   # only next.config.ts and app/__tests__/next-config.test.ts (SC-004)
```
