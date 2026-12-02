# Contract: Backend Integration (Django)

## Calling rules (FR-015)

1. **Call after commit.** Notify from `transaction.on_commit(...)`, never inside the transaction.
   Otherwise the site may re-render from the old row.
2. **Name content, not pages.** Send catalog identifiers ([catalog.md](./catalog.md)). Use `pages` only
   for a single page's render.
3. **Batch per save.** One notification per save, ≤ 50 items. Split larger sets.
4. **Timeouts.** Connect 3 s. Read 10 s without warming, 35 s with `warm: true` (site caps warming at 25 s).
5. **Retries.** At most 3 attempts with exponential backoff (1 s, 2 s, 4 s + jitter), **only** on
   network errors, timeouts and HTTP 5xx. A 207 retries only the `failed` entries. **Never** retry
   400, 401, 405 or 413. Those are caller or config bugs, so log them as errors.
6. **Not fatal.** A failed notification must never fail the editor's save. The periodic window
   (catalog "Window" column) refreshes the page anyway.
7. **Run off the request path.** Prefer a task queue (Celery/RQ) or a thread so a slow site never
   blocks the admin.
8. **Secret.** `REVALIDATE_SECRET` lives in the backend's secret store, the same value as the site's,
   ≥ 32 random characters (e.g. `python -c "import secrets; print(secrets.token_urlsafe(48))"`). Rotate
   by updating both sides. During rotation, expect 401s until both match.
9. **Warm sparingly.** Use `warm: true` for editorial content (once a month). For high-frequency
   auction edits, `warm: false` is enough because those pages rebuild within 60 s anyway.
10. **Notify only when the read path is healthy.** A warm render that happens while the backend's
    public read endpoints are failing stores the page's error state (research R3).

## Python example (`requests`)

```python
# revalidation.py
import logging
import random
import time

import requests
from django.conf import settings
from django.db import transaction

log = logging.getLogger(__name__)

NON_RETRYABLE = {400, 401, 405, 413}


def _post(payload: dict, warm: bool) -> requests.Response:
    return requests.post(
        f"{settings.SITE_URL}/api/revalidate",
        json={**payload, "warm": warm},
        headers={"Authorization": f"Bearer {settings.REVALIDATE_SECRET}"},
        timeout=(3, 35 if warm else 10),
    )


def notify_site(targets: list[dict], pages: list[str] | None = None, warm: bool = False) -> None:
    payload: dict = {"targets": targets}
    if pages:
        payload["pages"] = pages

    for attempt in range(3):
        try:
            response = _post(payload, warm)
        except requests.RequestException as exc:  # network error / timeout -> retry
            log.warning("revalidate network error attempt=%s err=%s", attempt + 1, exc)
        else:
            body = response.json() if response.content else {}
            request_id = body.get("requestId")
            if response.status_code == 200:
                log.info("revalidate ok request_id=%s entries=%s", request_id, body.get("entries"))
                return
            if response.status_code in NON_RETRYABLE:
                log.error("revalidate rejected status=%s request_id=%s body=%s",
                          response.status_code, request_id, body)
                return
            if response.status_code == 207:
                failed_keys = {e["key"] for e in body.get("entries", []) if e["outcome"] == "failed"}
                payload["targets"] = [t for t in payload["targets"] if _key(t) in failed_keys]
                payload["pages"] = [p for p in payload.get("pages", []) if f"page:{p}" in failed_keys]
                if not payload["targets"] and not payload["pages"]:
                    return
            log.warning("revalidate retryable status=%s request_id=%s", response.status_code, request_id)
        time.sleep(2 ** attempt + random.random())

    log.error("revalidate gave up targets=%s pages=%s (periodic refresh will catch up)", targets, pages)


def _key(target: dict) -> str:
    parts = [target["content"]]
    for name in ("family", "uid", "collection", "companyId"):
        if name in target:
            parts.append(str(target[name]))
    return ":".join(parts)


# Usage from a model save / admin action (illustrative: model and field names are placeholders):
def on_terms_saved() -> None:
    transaction.on_commit(lambda: notify_site([{"content": "terms"}], warm=True))


def on_auction_saved(auction) -> None:
    family = {"products": "online", "sealed": "sealed", "multiple": "multiple"}[auction.kind]
    transaction.on_commit(lambda: notify_site([
        {"content": "auction-detail", "family": family, "uid": str(auction.uid).lower()},
        {"content": "auction-list", "family": family},
        {"content": "home-listings"},
    ]))
```

In production, wrap `notify_site` in a task (e.g. `notify_site_task.delay(...)`) so the retries'
`time.sleep` never runs in a web worker.

## Suggested trigger map

| Backend change | Targets |
|---|---|
| About / terms / participate / social support / contact / register / want-to-sell page content | the matching identifier, `warm: true` |
| Occupation catalog | `register-occupations` |
| Complaint-book options | `complaints-book` |
| Partner logos | `blog-partner-logos` |
| Home banners, featured lists, register banner, brand logos | `home-listings` |
| Auction created / published / closed / edited | `auction-detail` (family, uid) + `auction-list` (family) + `home-listings` (+ `auction-collection` if it belongs to one) |
| Auction ended / removed | `auction-detail` (family, uid) + `auction-list` (family) + `home-listings`, `warm: false` (the detail now answers 404; warming it would report `regeneration_failed` `http_404`) |
| Categories / companies in filters | `auction-filters` (family) |
| Testimonials | `auction-testimonials` |
| Company data or terms | `auction-company` (companyId) |

## Future improvement: signed requests (HMAC)

Deferred by the owner (2026-11-24). Today the backend authenticates with a static
`Authorization: Bearer <REVALIDATE_SECRET>`; a captured request could be replayed, but replay can only
invalidate cache entries in the catalog (no content change, never `/admin`, `/en-vivo` or the multiple room)
and the call travels over HTTPS.

If replay protection is wanted later: the backend sends `X-Revalidate-Timestamp` (Unix seconds) and
`X-Revalidate-Signature` = hex HMAC-SHA256 of `"{timestamp}.{raw body}"` with the shared secret; the site
recomputes it, compares in constant time and rejects timestamps older than 300 s. Requires backend changes
(about 10 lines in Django) and synchronized clocks. Not implemented.
