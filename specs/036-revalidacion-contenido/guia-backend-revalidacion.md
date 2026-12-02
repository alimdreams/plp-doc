# Guía para backend: revalidación de contenido del frontend

Esta guía explica cómo el backend (Django) debe avisar al frontend (Next.js) cuando publica o modifica
contenido, para que el sitio muestre los cambios de inmediato en lugar de esperar a que expire su caché.

## 1. Por qué hace falta

El frontend guarda en caché el contenido que lee del backend (páginas de contenido, listados y detalles de
subastas). Hoy, un cambio en el backend tarda en verse:

| Contenido | Tiempo máximo hasta verse hoy |
|---|---|
| Quiénes somos, términos, cómo participar, apoyo social, contacto, registro, etc. | 1 hora |
| Listados, home y detalle de subastas | 60 segundos |
| Datos de empresas | 5 minutos |

Con este aviso, el cambio se ve en la siguiente visita. Si el aviso falla, el contenido se sigue
actualizando solo al vencer esos tiempos, así que **un aviso fallido nunca rompe nada**.

## 2. Configuración

Agregar dos variables al backend:

```python
# settings.py
SITE_URL = env("SITE_URL")                    # e.g. https://www.pasalaposta.com (no trailing slash)
REVALIDATE_SECRET = env("REVALIDATE_SECRET")  # same value as the frontend, at least 32 characters
```

### El token compartido: `REVALIDATE_SECRET`

El frontend ya usa la variable de entorno `REVALIDATE_SECRET` para validar cada aviso. El backend debe tener
**exactamente el mismo token** y enviarlo en el header `Authorization: Bearer <token>`.

| Lado | Variable | Valor |
|---|---|---|
| Frontend (Next.js) | `REVALIDATE_SECRET` | el token |
| Backend (Django) | `REVALIDATE_SECRET` | **el mismo token**, carácter por carácter |

Generar el token una sola vez (mínimo 32 caracteres; el frontend rechaza tokens más cortos) y configurarlo en
los dos lados:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Qué pasa si no coinciden:

| Situación | Respuesta del frontend |
|---|---|
| Los dos tokens son iguales | `200` / `207`: el aviso se procesa |
| El backend envía otro token o no envía el header | `401`: no se invalida nada |
| El frontend no tiene `REVALIDATE_SECRET`, o tiene menos de 32 caracteres | `500`: no se invalida nada |

Para cambiar el token hay que actualizarlo en los dos lados. Mientras no coincidan, los avisos responden `401`
y el contenido se sigue actualizando solo al vencer la caché.

El token no se sube al repositorio, no se comparte por canales abiertos y no se escribe en logs.

## 3. El endpoint

```
POST {SITE_URL}/api/revalidate
Authorization: Bearer <REVALIDATE_SECRET>
Content-Type: application/json
```

Cuerpo:

```json
{
  "targets": [
    { "content": "terms" }
  ],
  "warm": true
}
```

| Campo | Obligatorio | Descripción |
|---|---|---|
| `targets` | sí | Lista de contenidos que cambiaron (ver sección 4). Máximo 50 elementos por llamada. |
| `warm` | no (por defecto `false`) | Si es `true`, además de invalidar, el frontend regenera las páginas afectadas para que la próxima visita ya las reciba listas. |
| `pages` | no | Rutas públicas puntuales, por ejemplo `["/subastas/<uid>"]`. Normalmente no hace falta: usar `targets`. |

Reglas de validación: cualquier campo desconocido, identificador inexistente, parámetro mal formado o cuerpo de
más de 16 KB hace que **toda** la llamada se rechace y no se invalide nada.

## 4. Qué enviar en `targets`

| `content` | Parámetros | Cuándo enviarlo |
|---|---|---|
| `about` | — | Se guardó el contenido de "Quiénes somos" |
| `terms` | — | Se guardaron los términos y condiciones |
| `participate` | — | Se guardó "Cómo participar" |
| `social-support` | — | Se guardó "Apoyo social" |
| `contact` | — | Se guardó el contenido de contacto |
| `register` | — | Se guardó el contenido de la página de registro |
| `register-occupations` | — | Cambió el catálogo de ocupaciones |
| `want-to-sell` | — | Se guardó el contenido de "Quiero vender" |
| `complaints-book` | — | Cambiaron las opciones del libro de reclamaciones |
| `blog-partner-logos` | — | Cambiaron los logos de partners |
| `home-listings` | — | Cambiaron banners, destacados o logos de marcas del home, o una subasta que aparece en el home |
| `auction-list` | `family` | Se creó, publicó, despublicó, cerró o reordenó una subasta |
| `auction-filters` | `family` | Cambiaron las categorías o empresas de los filtros |
| `auction-detail` | `family`, `uid` | Se editó o eliminó una subasta |
| `auction-testimonials` | — | Cambiaron los testimonios |
| `auction-collection` | `collection` | Cambió una colección (seminuevos, siniestrados, subastas del día) |
| `auction-company` | `companyId` | Cambiaron los datos o los términos de una empresa |

Valores de los parámetros:

| Parámetro | Valores |
|---|---|
| `family` | `online`, `sealed` (sobre cerrado), `multiple` |
| `uid` | UUID de la subasta **en minúsculas**, el mismo que aparece en la URL pública |
| `collection` | `seminuevos`, `siniestrados`, `today` |
| `companyId` | Entero positivo |

**Nunca se revalida:** `/admin/**`, `/en-vivo/**` ni `/sala-subasta-multiple/**`. Si se envían, la llamada se
rechaza con `400`.

## 5. Respuestas

Éxito (`200`):

```json
{
  "requestId": "860c31a3-cee8-4d1c-8a37-586496b4487f",
  "timestamp": "2026-11-24T22:44:58.766Z",
  "status": "success",
  "warm": false,
  "entries": [
    { "key": "terms", "outcome": "invalidated", "tags": ["terms-content"], "durationMs": 1 }
  ]
}
```

Valores posibles de `outcome` en cada entrada:

| `outcome` | Significado |
|---|---|
| `invalidated` | Caché invalidada. La próxima visita regenera la página con el contenido nuevo. |
| `regenerated` | Invalidada y ya regenerada (solo con `warm: true`). La próxima visita la recibe lista. |
| `regeneration_failed` | Invalidada, pero la regeneración falló. La próxima visita la regenera igual. |
| `not_warmable` | Invalidada. Afecta páginas sin una URL fija (por ejemplo, todos los detalles), que no se precalientan. |
| `failed` | No se pudo invalidar. Se puede reintentar. |

Códigos HTTP y qué hacer:

| Código | Significado | ¿Reintentar? |
|---|---|---|
| `200` | Todo correcto | No |
| `207` | Éxito parcial: alguna entrada tiene `outcome: "failed"` | Solo las entradas `failed` |
| `400` | Cuerpo inválido; `issues` indica qué campo falla | **No**, es un error del código que llama |
| `401` | Secreto faltante o incorrecto | **No**, es un error de configuración |
| `405` | Método distinto de `POST` | **No** |
| `413` | Cuerpo mayor a 16 KB | **No**, dividir la llamada |
| `500` / error de red / timeout | Falla temporal, o el frontend no tiene configurado el secreto | Sí, hasta 3 intentos |

Ejemplo de `400`:

```json
{
  "requestId": "88b12413-6259-4274-a4ea-eeca7451a495",
  "timestamp": "2026-11-24T22:44:58.766Z",
  "error": "invalid_request",
  "issues": [{ "path": "targets.0.extra", "message": "Unknown field" }]
}
```

## 6. Implementación sugerida

```python
# revalidation.py
import logging
import random
import threading
import time

import requests
from django.conf import settings
from django.db import transaction

log = logging.getLogger(__name__)

NON_RETRYABLE = {400, 401, 405, 413}


def _key(target: dict) -> str:
    """Entry key as the frontend reports it, used to retry only failed entries."""
    parts = [target["content"]]
    for name in ("family", "uid", "collection", "companyId"):
        if name in target:
            parts.append(str(target[name]))
    return ":".join(parts)


def notify_site(targets: list[dict], pages: list[str] | None = None, warm: bool = False) -> None:
    """Tell the frontend which content changed. Never raises: failures are only logged."""
    payload: dict = {"targets": targets, "warm": warm}
    if pages:
        payload["pages"] = pages

    for attempt in range(3):
        try:
            response = requests.post(
                f"{settings.SITE_URL}/api/revalidate",
                json=payload,
                headers={"Authorization": f"Bearer {settings.REVALIDATE_SECRET}"},
                timeout=(3, 35 if warm else 10),
            )
        except requests.RequestException as exc:
            log.warning("revalidate network error attempt=%s err=%s", attempt + 1, exc)
        else:
            try:
                body = response.json()
            except ValueError:
                body = {}
            request_id = body.get("requestId")

            if response.status_code == 200:
                log.info("revalidate ok request_id=%s entries=%s", request_id, body.get("entries"))
                return
            if response.status_code in NON_RETRYABLE:
                log.error(
                    "revalidate rejected status=%s request_id=%s body=%s",
                    response.status_code, request_id, body,
                )
                return
            if response.status_code == 207:
                failed = {e["key"] for e in body.get("entries", []) if e.get("outcome") == "failed"}
                payload["targets"] = [t for t in payload["targets"] if _key(t) in failed]
                payload["pages"] = [p for p in payload.get("pages", []) if f"page:{p}" in failed]
                if not payload["targets"] and not payload["pages"]:
                    return
            log.warning("revalidate retryable status=%s request_id=%s", response.status_code, request_id)

        time.sleep(2 ** attempt + random.random())

    log.error("revalidate gave up targets=%s pages=%s (periodic refresh will catch up)", targets, pages)


def notify_site_on_commit(targets: list[dict], pages: list[str] | None = None, warm: bool = False) -> None:
    """Notify after the transaction commits, off the request thread.

    If the project uses Celery/RQ, replace the thread with a task (e.g. notify_site_task.delay(...)).
    """
    transaction.on_commit(
        lambda: threading.Thread(target=notify_site, args=(targets, pages, warm), daemon=True).start()
    )
```

## 7. Ejemplos de uso

Los nombres de modelos y campos son ilustrativos: hay que adaptarlos a los modelos reales.

```python
from .revalidation import notify_site_on_commit

FAMILY_BY_KIND = {"online": "online", "sealed": "sealed", "multiple": "multiple"}  # adapt to real values


# Editorial content (changes about once a month): invalidate and warm the page
def on_terms_saved(instance):
    notify_site_on_commit([{"content": "terms"}], warm=True)


def on_about_saved(instance):
    notify_site_on_commit([{"content": "about"}], warm=True)


# Auction created, edited or published
def on_auction_saved(auction):
    family = FAMILY_BY_KIND[auction.kind]
    notify_site_on_commit([
        {"content": "auction-detail", "family": family, "uid": str(auction.uid).lower()},
        {"content": "auction-list", "family": family},
        {"content": "home-listings"},
    ])


# Auction ended or removed: the detail page now answers 404, so never warm it
def on_auction_ended(auction):
    family = FAMILY_BY_KIND[auction.kind]
    notify_site_on_commit([
        {"content": "auction-detail", "family": family, "uid": str(auction.uid).lower()},
        {"content": "auction-list", "family": family},
        {"content": "home-listings"},
    ], warm=False)


# Company data or terms changed
def on_company_saved(company):
    notify_site_on_commit([{"content": "auction-company", "companyId": company.id}])
```

Conexión con señales de Django (ejemplo):

```python
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

from .models import Auction, Terms  # illustrative


@receiver(post_save, sender=Terms)
def terms_saved(sender, instance, **kwargs):
    on_terms_saved(instance)


@receiver(post_save, sender=Auction)
def auction_saved(sender, instance, **kwargs):
    on_auction_saved(instance)


@receiver(post_delete, sender=Auction)
def auction_deleted(sender, instance, **kwargs):
    on_auction_ended(instance)
```

## 8. Reglas importantes

1. **Avisar después del commit** (`transaction.on_commit`), nunca dentro de la transacción. Si no, el
   frontend puede volver a leer los datos viejos.
2. **Nunca bloquear ni romper el guardado.** El aviso corre en segundo plano y sus errores solo se registran.
3. **Reintentar solo errores temporales** (red, timeout, `5xx`, entradas `failed` de un `207`), con un máximo
   de 3 intentos. Nunca reintentar `400`, `401`, `405` ni `413`.
4. **Una llamada por guardado**, con todos los contenidos afectados juntos (máximo 50).
5. **Usar `warm: true` solo para contenido editorial.** Para subastas no hace falta, y en subastas terminadas
   no se debe usar.
6. **Enviar los `uid` en minúsculas**, igual que en la URL pública.
7. **Avisar solo cuando la lectura pública del backend funciona.** Si se precalienta mientras la API pública
   falla, el frontend guarda la página en estado de error hasta la próxima regeneración.

## 9. Cómo probarlo

Con `curl`, reemplazando el dominio y el secreto:

```bash
SITE=https://www.pasalaposta.com
SECRET='<REVALIDATE_SECRET>'

# 1. Invalidate the terms page
curl -sS -X POST "$SITE/api/revalidate" \
  -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  --data '{"targets":[{"content":"terms"}]}'
# Expected: HTTP 200, entries[0].outcome = "invalidated"

# 2. Invalidate and warm "About us"
curl -sS -X POST "$SITE/api/revalidate" \
  -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  --data '{"targets":[{"content":"about"}],"warm":true}'
# Expected: HTTP 200, entries[0].outcome = "regenerated"

# 3. Wrong secret
curl -sS -o /dev/null -w '%{http_code}\n' -X POST "$SITE/api/revalidate" \
  -H "Authorization: Bearer wrong" -H "Content-Type: application/json" \
  --data '{"targets":[{"content":"terms"}]}'
# Expected: 401
```

Para comprobar que la caché se invalidó, mirar el header `x-nextjs-cache` de la página: después del aviso, la
primera visita devuelve `MISS` (regenerada) y las siguientes `HIT`.

```bash
curl -s -o /dev/null -D - "$SITE/terminos-y-condiciones" | grep -i x-nextjs-cache
```

## 10. Mejora futura (no implementada)

Hoy la autenticación es un secreto fijo en el header `Authorization`. Si más adelante se quiere protección
contra reenvío de peticiones capturadas, se puede pasar a una firma HMAC con timestamp. Eso requiere cambios en
ambos lados y no forma parte de esta implementación.
