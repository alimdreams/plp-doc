# Quickstart — Validación: Página de Inicio (Home)

Guía para correr y validar manualmente esta feature una vez implementada.
No sustituye los tests unitarios/E2E obligatorios (constitución, Principio
VII); es la validación de extremo a extremo antes de dar por cerrado el
módulo.

## Prerrequisitos

- Proyecto Next.js scaffoldeado (ver `research.md` §6 — si aún no existe,
  correr primero las tareas de bootstrap de `/speckit-tasks`).
- Variables de entorno mínimas configuradas en `.env.local`:
  `NEXT_PUBLIC_API_URL` apuntando a un backend de desarrollo/staging que
  exponga los endpoints de `contracts/home-api.md`.
- `core/http-client.ts` y `app/layout.tsx` (menú/footer compartido)
  disponibles — dependencias externas a esta feature (ver Clarifications).

## Levantar el entorno

```bash
npm install
npm run dev
```

## Escenarios a validar (mapeados a `spec.md`)

1. **Historia 1 — Oferta de subastas visible**: abrir `http://localhost:3000/`
   sin sesión iniciada. Verificar banner principal, y las tres secciones
   (destacadas, múltiples, sobre cerrado) con datos reales o su estado
   vacío/skeleton correspondiente.
2. **Historia 2 — Menú y tabs**: abrir el menú en viewport de escritorio y
   mobile (DevTools responsive), verificar navegación. Hacer clic en cada
   tab de categorías y verificar que el contenido cambia sin recarga de
   página (Network tab: no debe haber navegación de documento completo).
3. **Historia 3 — Footer**: hacer scroll hasta el footer, verificar links
   institucionales y logos de empresas.
4. **Historia 4 — Activación de cuenta**: abrir
   `http://localhost:3000/?activated=<token-valido>` y verificar el toast
   de éxito y que la URL queda limpia (`/`); repetir con un token inválido
   y verificar el toast de error.
5. **Revalidación por inactividad (FR-014)**: dejar la pestaña oculta más
   del umbral configurado (`research.md` §3) y volver; verificar en
   Network que se dispara un refetch de los datos de la home sin
   recarga completa de documento.
6. **Degradación ante error de backend (FR-012)**: simular un backend
   caído (o mockear una respuesta 500) y verificar que cada sección
   afectada muestra su estado de error, sin dejar la página en blanco.

## Comandos de test automatizados

```bash
npm run test          # Vitest + React Testing Library (unit/componente)
npm run test:coverage # verifica el umbral de 80% (constitución, Principio VII)
npm run test:e2e      # Playwright — cubre Historia 4 (flujo completo de activación)
```

## Criterio de cierre

Todos los escenarios de arriba pasan, `npm run test:coverage` reporta
≥80% para los archivos de `features/home/`, y no quedan referencias a
`localStorage`/dependencias Angular-only en el código de este módulo
(Definición de Terminado, constitución §"SDD Migration Workflow").
