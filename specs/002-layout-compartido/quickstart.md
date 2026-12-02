# Quickstart — Validación: Layout Compartido (Header, Menú, Footer)

Guía para correr y validar manualmente esta feature una vez implementada.
No sustituye los tests unitarios/E2E obligatorios (constitución, Principio
VII); es la validación de extremo a extremo antes de dar por cerrado el
módulo.

## Prerrequisitos

- `app/layout.tsx` con el placeholder actual (`001-pagina-inicio`, T010)
  reemplazado por `features/layout`.
- Variables de entorno mínimas en `.env.local`: `NEXT_PUBLIC_API_URL`
  apuntando a un backend que exponga `GET /search/`
  (`contracts/layout-api.md`).
- Assets estáticos de los dos logos (`plp-primary-logo`,
  `plp-secondary-logo`) exportados a `public/images/` (research.md §5).

## Levantar el entorno

```bash
npm install
npm run dev
```

## Escenarios a validar (mapeados a `spec.md`)

1. **Historia 1 — Navegación desktop**: abrir `http://localhost:3000/`
   en viewport de escritorio. Verificar logo, buscador, 5 íconos de
   redes, botones "Ingresar"/"¡Regístrate ya!", y los 9 ítems del menú.
   Hacer clic en "Subastas" y "Vehículos" y verificar que despliegan su
   mega-menú (2 y 3 categorías respectivamente) sin navegar; clic fuera
   del mega-menú lo cierra.
2. **Historia 1 — Buscador**: escribir un término con coincidencias en
   el buscador, esperar ~500ms, verificar que aparecen resultados
   navegables; probar un término sin coincidencias y verificar el
   mensaje "Sin resultados"; simular un backend caído y verificar que
   el header sigue siendo usable (FR-015).
3. **Historia 2 — Navegación mobile**: reducir el viewport (DevTools
   responsive, ≤768px). Verificar que el header muestra solo logo,
   hamburger y buscador. Tocar el hamburger, verificar el menú
   full-screen con los 9 ítems + accesos rápidos + redes sociales.
   Tocar "Subastas"/"Vehículos" y verificar la vista de submenú con
   botón "← Regresar" — confirmar que las rutas de "Vehículos
   seminuevos"/"Vehículos siniestrados" coinciden con las del desktop
   (research.md §7 — no reproducir el bug del origen).
4. **Cierre de menú al navegar**: con un mega-menú o el menú mobile
   abierto, navegar a cualquier ítem y verificar que el menú se cierra
   automáticamente (FR-010) y el scroll de fondo se restaura (FR-011).
5. **Historia 3 — Footer**: hacer scroll hasta el final de cualquier
   página (no solo `/`) y verificar los 6 links institucionales, los 4
   de políticas/legal, el texto de RUC exacto, y que cada link navega
   correctamente.
6. **Historia 4 — Widget de WhatsApp**: verificar que el botón flotante
   es visible en cualquier posición de scroll, y que el clic abre
   `https://wa.me/51969606368` en pestaña nueva.
7. **Resaltado de ruta activa (FR-006)**: navegar a `/quienes-somos` y
   verificar que "Quienes somos" aparece visualmente resaltado en el
   menú, tanto en desktop como dentro del menú mobile.

## Comandos de test automatizados

```bash
npm run test          # Vitest + React Testing Library (unit/componente)
npm run test:coverage # verifica el umbral de 80% (constitución, Principio VII)
npm run test:e2e      # Playwright — layout-navigation.spec.ts (desktop y mobile)
```

## Criterio de cierre

Todos los escenarios de arriba pasan, `npm run test:coverage` reporta
≥80% para `features/layout/`, `app/layout.tsx` ya no tiene los
comentarios `TODO(shared-layout)` de `001-pagina-inicio`, y no quedan
referencias a `localStorage`/dependencias Angular-only en el código de
este módulo (Definición de Terminado, constitución §"SDD Migration
Workflow").
