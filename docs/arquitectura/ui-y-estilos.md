---
id: ui-y-estilos
title: UI y estilos
sidebar_position: 11
description: Tailwind 4 con tokens en app/globals.css, la paleta y la tipografía del sitio, los componentes base de components/ui, los componentes compartidos de shared/, los iconos, los puntos de corte responsive, las animaciones con Motion y las reglas de accesibilidad.
---

# UI y estilos

La interfaz combina tres capas: **tokens** de diseño definidos como variables CSS en `app/globals.css`, **componentes primitivos** de `components/ui/` (basados en `@base-ui/react` y con estilo tipo shadcn) y **componentes de sitio** en `shared/components/`, que no conocen ningún módulo de negocio. Los estilos son utilidades de Tailwind 4 aplicadas directamente en el JSX. No hay archivos de configuración de Tailwind: la configuración vive en CSS.

## En este artículo

- Conceptos
- Cómo está implementado
- Hazlo / Evítalo
- Errores comunes
- Pasos siguientes

## Conceptos

| Concepto | Qué significa aquí | Dónde está |
|---|---|---|
| Token de diseño | Variable CSS con un valor de marca (color, radio, fuente). El sitio se copió de las hojas de estilo de referencia, no de una paleta genérica. | `app/globals.css`, bloque `:root` |
| Mapeo al tema | Un token se expone como utilidad de Tailwind (`--color-primary` genera `bg-primary` y `text-primary`). | `app/globals.css`, bloque `@theme inline` |
| Primitivo | Componente sin lógica de negocio, con variantes (`cva`) y accesibilidad de `@base-ui/react`. | `components/ui/` |
| Componente de sitio | Pieza reutilizable de la web (cabeceras de página, campos, banners). Puede tener estado de interfaz, nunca datos de un módulo. | `shared/components/` |
| Movimiento | Animaciones de Motion (`m.*`) y animaciones CSS puntuales. | `shared/animations/`, `app/globals.css` |

## Cómo está implementado

### Configuración de Tailwind 4

El punto de entrada es una única línea en CSS. El procesado lo hace el plugin de PostCSS.

```css title="app/globals.css" {1}
@import "tailwindcss";
@import "swiper/css";
```

```js title="postcss.config.mjs" {3}
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

Como no hay `tailwind.config.*`, cualquier extensión de tema va dentro de `@theme` o `@theme inline` en `app/globals.css`.

### Tokens de color, radio y tipografía

Los valores de `:root` son la fuente de verdad. Cuando un componente necesita un color, usa el token, no el hexadecimal.

```css title="app/globals.css" {4,16}
:root {
  --background: #ffffff;
  --foreground: #23252e;
  --primary: #2556f0;
  --primary-foreground: #ffffff;
  --secondary: #f2f3f5;
  --secondary-foreground: #23252e;
  --muted: #f2f3f5;
  --muted-foreground: #6b7280;
  --accent: #e1fe2f;
  --accent-foreground: #23252e;
  --destructive: #e11d48;
  --border: #e5e7eb;
  --input: #e5e7eb;
  --ring: #2556f0;
  --radius: 0.75rem;
```

El bloque `@theme inline` mapea esos tokens a utilidades y define los radios derivados y la fuente:

```css title="app/globals.css" {6-9}
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  /* ... resto de colores ... */
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --font-sans: var(--font-rubik);
```

**Tabla de tokens de marca.** Cada muestra es un fragmento de color en línea; el valor en código es el que debe usarse en el CSS.

| Muestra | Token | Valor | Uso |
|---|---|---|---|
| <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #e5e7eb;background:#ffffff;vertical-align:middle"></span> | `--background` | `#ffffff` | Fondo de página (`bg-background`) |
| <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #e5e7eb;background:#23252e;vertical-align:middle"></span> | `--foreground` | `#23252e` | Texto principal (`text-foreground`) |
| <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #e5e7eb;background:#2556f0;vertical-align:middle"></span> | `--primary` | `#2556f0` | Acción principal, enlaces, anillo de foco (`bg-primary`, `ring-ring`) |
| <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #e5e7eb;background:#e1fe2f;vertical-align:middle"></span> | `--accent` | `#e1fe2f` | Acento de marca (`bg-accent`) |
| <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #e5e7eb;background:#e11d48;vertical-align:middle"></span> | `--destructive` | `#e11d48` | Errores y acciones destructivas (`text-destructive`) |
| <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #e5e7eb;background:#f2f3f5;vertical-align:middle"></span> | `--secondary` y `--muted` | `#f2f3f5` | Superficies secundarias (`bg-muted`) |
| <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #e5e7eb;background:#6b7280;vertical-align:middle"></span> | `--muted-foreground` | `#6b7280` | Texto de apoyo |
| <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #e5e7eb;background:#e5e7eb;vertical-align:middle"></span> | `--border` y `--input` | `#e5e7eb` | Bordes de tarjetas y campos |
| <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #e5e7eb;background:#545c75;vertical-align:middle"></span> | `--text-secondary` | `#545c75` | Texto secundario de la marca (`text-text-secondary`) |
| <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #e5e7eb;background:#3773fa;vertical-align:middle"></span> | `--brand-2` | `#3773fa` | Segundo azul de marca (`text-brand-2`) |
| <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #e5e7eb;background:#8890a8;vertical-align:middle"></span> | `--terciary` | `#8890a8` | Borde de campos con contorno (`border-terciary`) |
| <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #e5e7eb;background:#d8f30d;vertical-align:middle"></span> | `--lime-dark` | `#d8f30d` | Widget de WhatsApp |

Otros tokens del mismo bloque (`--neutral` `#f6f7f9`, `--surface-subtle` `#f5f6f8`, `--line` `#ecedf2`, `--dark-gray` `#324054`, `--hover-gray` `#f1f5f9`, `--disabled` `#d6d8e1` y `--secondary-light` `#eff5ff`) siguen el mismo patrón.

El radio base es `--radius: 0.75rem`. Los tres radios de tema (`rounded-sm`, `rounded-md`, `rounded-lg`) se derivan de él, así que cambiar un valor cambia todo el sitio.

**Tipografía.** La fuente Rubik se carga una vez en el layout raíz con `next/font` y se expone como variable CSS. El bloque de tema la convierte en la fuente sans del sitio.

```tsx title="app/layout.tsx" {2}
const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["latin"],
});
```

El `<html>` aplica `rubik.variable` y `lang="es"`. No se importa Rubik en ningún componente.

### Componentes primitivos (`components/ui/`)

Hay siete primitivos: `accordion`, `button`, `dialog`, `select`, `skeleton`, `slider` y `tabs`. Cada uno envuelve un componente de `@base-ui/react` (la parte de comportamiento y accesibilidad) y añade estilos con `cva`.

```tsx title="components/ui/button.tsx" {6}
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg ...",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
```

*(La cadena base se muestra abreviada.)* Las variantes se eligen con props (`variant="outline"`, `size="sm"`). Una clase pasada por `className` se combina con `cn` y, por tanto, puede sobrescribir la variante.

`components.json` declara el estilo `base-nova`, la biblioteca de iconos `lucide` y `rsc: true`. Los primitivos importan `cn` desde el paquete `cn`, no desde `@/lib/utils`, porque ese archivo no existe en el repositorio. Esa discrepancia está registrada en Errores comunes.

### Componentes de sitio (`shared/components/`)

`shared/components/` agrupa piezas sin dominio: `page-banner.tsx`, `page-container.tsx`, `media-card.tsx`, `rich-text.tsx`, `retry-button.tsx`, `standalone-header.tsx`, `thanks-card.tsx`, `youtube-embed.tsx`, `recaptcha.tsx` y `legal-document.tsx`. Los campos de formulario viven en `shared/components/fields/`:

| Campo | Archivo | Función |
|---|---|---|
| Texto con etiqueta flotante | `outlined-field.tsx` (`OutlinedInput`) | Contorno de 56 px, etiqueta que flota y estados de error |
| Selector | `outlined-select.tsx` (`OutlinedSelect`) | Mismo aspecto que el campo de texto |
| Contraseña | `password-field.tsx` (`PasswordField`) | Contador de caracteres y botón para mostrar la contraseña |
| Casilla | `checkbox-box.tsx` | Casilla con el estilo del sitio |
| Mensaje de reCAPTCHA | `recaptcha-error.tsx` | Mensaje bajo el widget |

### Iconos

Los iconos vienen de `lucide-react`, que se importa en unos 44 archivos. El icono de error de los campos es un SVG propio (`ErrorIcon` en `outlined-field.tsx`) porque reproduce el de producción.

### Responsive

Los puntos de corte no son los de Tailwind por defecto. El proyecto usa valores arbitrarios, casi siempre con `min-[...]` y `max-[...]`:

| Punto de corte | Apariciones aproximadas | Uso típico |
|---|---|---|
| `min-[992px]` | 359 | Paso a la navegación de escritorio |
| `min-[768px]` | 136 | Márgenes laterales y columnas de tabletas |
| `min-[1200px]` | 80 | Contenedores amplios |
| `min-[1400px]` | 12 | Espaciados del formulario de acceso |
| `min-[576px]`, `min-[640px]`, `min-[480px]`, `min-[400px]` | pocas | Ajustes finos |

Un banner de página muestra cómo se combinan los puntos de corte para ocultar y colocar un elemento:

```tsx title="shared/components/page-banner.tsx" {3}
        hidden
          ? "sr-only"
          : "absolute top-1/2 -translate-y-1/2 max-[991px]:sr-only min-[992px]:left-[46px] min-[1200px]:left-[22px]",
```

Ojo: el banner oculta el título hasta 991 px con `max-[991px]:sr-only` y lo coloca desde 992 px con `min-[992px]`. Usa el par `max-[991px]` y `min-[992px]` para que no quede un hueco de un píxel.

### Animaciones

Las animaciones de componentes usan **Motion** con un proveedor único que se monta en `AppProviders`:

```tsx title="shared/animations/motion-provider.tsx" {16-17}
"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import type { ReactNode } from "react";

/**
 * Site-wide Motion setup (spec 042). Mount it once, in `AppProviders`.
 *
 * - `LazyMotion` + `strict`: only the `domAnimation` features are bundled, and
 *   every animated element must use `m.*` (a `motion.*` element throws in dev).
 * - `MotionConfig reducedMotion="user"`: transforms are dropped for users who
 *   ask for reduced motion; opacity fades still run.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
```

Los parámetros de muelle, duraciones y variantes están centralizados en `shared/animations/transitions.ts` (`SPRING_PANEL`, `SPRING_ITEM`, `EXIT`, `STAGGER`) y `shared/animations/variants.ts` (`dropdownPanel`, `cascadeItem`, `slideView`, `fadeIn`, `rotateOnOpen`). Un componente importa la variante, no escribe sus valores.

Para efectos sencillos sin movimiento, el CSS tiene keyframes propios que se activan con prefijo `motion-safe:`:

```css title="app/globals.css" {2}
--animate-thanks-pop: thanks-pop 500ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
--animate-step-in: step-in 250ms ease-out both;
```

### Accesibilidad

El proyecto aplica estas reglas, visibles en el código:

- **Errores de campo.** Un campo inválido lleva `aria-invalid`. El helper `focusFirstInvalid` busca el primer `[aria-invalid="true"]` en el DOM, lo lleva a la vista y le da foco.

```ts title="shared/lib/focus-first-invalid.ts" {2,6}
export function focusFirstInvalid(container: HTMLElement | null): boolean {
  const target = container?.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (!target) return false;
  // jsdom has no `scrollIntoView`.
  target.scrollIntoView?.({ block: "center", behavior: "smooth" });
  target.focus({ preventScroll: true });
  return true;
}
```

- **Texto solo para lectores de pantalla.** `sr-only` añade la información visual que falta. En una tarjeta de subasta, el tipo se anuncia sin ocupar espacio:

```tsx title="shared/components/media-card.tsx" {2}
            <span className="line-clamp-2">{title}</span>{" "}
            <span className="sr-only">{KIND_LABELS[kind]}</span>
```

- **Foco visible.** Los botones heredan `focus-visible:ring-3` de `buttonVariants`. Los botones que crea el script de la pasarela de recargas reciben un contorno propio en `app/globals.css`, porque la versión de producción lo quitaba.
- **Cursor.** Una regla de base hace que todos los botones habilitados muestren el cursor de puntero y los deshabilitados el de "no permitido".
- **Anuncio de errores.** Las pantallas de error usan `role="alert"` sobre el mensaje, como en `app/(public)/subastas/[uid]/error.tsx`.
- **Movimiento reducido.** `MotionConfig reducedMotion="user"` quita las transformaciones para quien lo pida. Las animaciones de opacidad siguen.

## Hazlo / Evítalo

| Hazlo | Evítalo |
|---|---|
| Usar `bg-primary`, `text-foreground` y demás utilidades de token. | Escribir `#2556f0` o `#23252e` dentro de un componente. |
| Añadir un color nuevo como token en `:root` y en `@theme inline`. | Definir un color solo en un `className` arbitrario que nadie más puede reutilizar. |
| Usar `shared/components` para piezas sin dominio. | Importar un componente de `features/*` desde `shared/`. |
| Usar `m.div` y `m.span` dentro de `LazyMotion`. | Usar `motion.div`: con `strict` lanza un error en desarrollo. |
| Ocultar texto visual con `sr-only` cuando el lector necesita la información. | Ocultar un campo con `display: none` si debe anunciarse. |
| Marcar el error con `aria-invalid` y enfocar con `focusFirstInvalid`. | Mostrar solo el color rojo del borde. |
| Importar `cn` desde `cn` como hacen los primitivos actuales. | Importar `cn` desde `@/lib/utils`, que no existe. |

## Errores comunes

- **Cambias el token `--destructive` o `--primary` y los campos de error no cambian.** Los campos de contorno en `outlined-field.tsx` tienen colores fijos para el error, escritos en hexadecimal:

```ts title="shared/components/fields/outlined-field.tsx" {1-2}
  "aria-invalid:border-[#f93232] aria-invalid:shadow-[inset_0_0_0_1px_#f93232]",
  "aria-invalid:focus:border-[#f93232] aria-invalid:focus:shadow-[inset_0_0_0_1px_#f93232]",
```

Estos valores reproducen la producción. Si cambian los tokens, hay que revisarlos a mano.

- **Un módulo no encuentra `cn`.** `components.json` apunta a `@/lib/utils`, pero los primitivos importan de `cn`. Usa la misma importación que el archivo vecino.
- **Una animación no se ve en móvil.** `MotionConfig` quita las transformaciones si el usuario tiene movimiento reducido. Si la animación depende solo de `x` o `y`, desaparece. Usa opacidad como respaldo.
- **El título de una página se ve duplicado en lectores de pantalla.** Se usó `sr-only` en el encabezado visible y en otro lugar. Un solo `h1` visible o uno oculto, no ambos.
- **Un botón de icono no tiene nombre accesible.** Falta `aria-label` o un `sr-only`. Los iconos de `lucide-react` no aportan texto.

## Pasos siguientes

- [Estado y datos](/docs/arquitectura/estado-y-datos): cómo se alimentan los componentes.
- [Manejo de errores](/docs/arquitectura/manejo-de-errores): las pantallas de error y los mensajes de los formularios.
- [Rendimiento y SEO](/docs/arquitectura/rendimiento-y-seo): imágenes, carga diferida y el coste de Motion y Swiper.
- [Convenciones](/docs/arquitectura/convenciones): nombres de archivos y alias de importación.
