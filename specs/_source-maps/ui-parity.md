# Source map: UI parity (031-paridad-visual-ux)

Inventory of every in-scope route, dialog and shared component, Angular ↔ Next, for spec
`specs/031-paridad-visual-ux`. Initial version written by `/speckit-plan` (2026-11-03); each slice keeps it
current when a fix lands. Module-level detail stays in the per-module maps in this folder (linked, not
copied).

Path roots:

- **A** = Angular repo `pasalaposta-frontend/src/` (checkout `feature/live` @ `9cffef03`, 2026-10-12).
  `A/m/` = `A/app/main/modules/`; `ACORE` = `A/@core/`.
- **N** = this repo root.

Verified: 2026-11-03
- **Deployed QA** = `https://qa.pasalaposta.com` deploys Angular branch `main` @ `0d0902b6` (owner, T024, 2026-11-03), which contains `feature/live` @ `9cffef03` (15 commits ahead, 0 behind; `git diff origin/main feature/live -- src` is empty). Angular `file:line` refs stay valid; the running QA app is the reference.

"Suspected" mismatches come from reading code; the parity captures confirm or dismiss them.

## 1. Routes

Angular mounts `<app-toolbar>`, `<app-footer>`, `<app-menu-mobile>` inside each page component (e.g.
`A/m/front/index/index.component.html:5,304,305`); Next mounts the chrome in `N/app/(public)/layout.tsx`
and `N/app/(admin)/layout.tsx`. `(standalone)` has no layout (approved standalone layouts). Root router:
`A/app/app-routing.module.ts` ("root:L").

| ID | Route | Next page (`N/app/…`) | Next main component | Angular route | Angular page component | Spec |
| --- | --- | --- | --- | --- | --- | --- |
| R-home | `/` | `(public)/page.tsx` | `features/home` (`HeroBanner`, `CategoryTabs`, `AuctionsSection`, `BrandsSection`) | root:6 → `A/m/front/index/index.module.ts:22` | `A/m/front/index/index.component.ts` | 001 |
| R-quienes-somos | `/quienes-somos` | `(public)/quienes-somos/page.tsx` | `features/about` | root:76 → `front/about/index.module.ts:16` | `front/about/index.component.ts` | 003 |
| R-como-participar | `/como-participar` | `(public)/como-participar/page.tsx` | `features/participate` | root:88 → `front/participate/index.module.ts:21` | `front/participate/index.component.ts` | 004 |
| R-quiero-vender | `/quiero-vender/paso/[step]` | `(public)/quiero-vender/paso/[step]/page.tsx` | `features/want-to-sell` | root:136 → `front/want-to-sell/index.module.ts:38,43` | `front/want-to-sell/index.component.ts` | 005 |
| R-quiero-vender-gracias | `/quiero-vender/gracias/[type]` | `(standalone)/quiero-vender/gracias/[type]/page.tsx` | `shared/components/thanks.tsx` | `want-to-sell/index.module.ts:51` | `front/want-to-sell/thank/index.component.ts` | 005 |
| R-contacto | `/contacto` | `(public)/contacto/page.tsx` | `features/contact` `ContactSection` | root:64 → `front/contact/index.module.ts:31` | `front/contact/index.component.ts` | 006 |
| R-contacto-gracias | `/contacto/gracias` | `(standalone)/contacto/gracias/page.tsx` | `Thanks` | `contact/index.module.ts:38` | `front/contact/thank/index.component.ts` | 006 |
| R-apoyo-social | `/apoyo-social` | `(public)/apoyo-social/page.tsx` | `features/social-support` | root:100 → `front/social-support/index.module.ts:21` | `front/social-support/index.component.ts` | 007 |
| R-faq | `/preguntas-frecuentes` | `(public)/preguntas-frecuentes/page.tsx` | `features/faq` | root:184 → `front/faq/index.module.ts:22` | `front/faq/index.component.ts` | 008 |
| R-privacidad | `/politica-de-privacidad` | `(public)/politica-de-privacidad/page.tsx` | `features/privacy-policies` | root:172 → `front/privacy-policies/index.module.ts:21` | `front/privacy-policies/index.component.ts` | 009 |
| R-terminos | `/terminos-y-condiciones` | `(public)/terminos-y-condiciones/page.tsx` | `features/terms-conditions` | root:160 → `front/terms-conditions/index.module.ts:21` | `front/terms-conditions/index.component.ts` | 010 |
| R-reclamaciones | `/libro-de-reclamaciones` | `(public)/libro-de-reclamaciones/page.tsx` | `features/complaints-book` | root:148 → `front/complaints-book/index.module.ts:31` | `front/complaints-book/index.component.ts` | 011 |
| R-reclamaciones-gracias | `/libro-de-reclamaciones/gracias` | `(standalone)/libro-de-reclamaciones/gracias/page.tsx` | `ComplaintsBookThanks` | `complaints-book/index.module.ts:38` | `front/complaints-book/thank/index.component.ts` | 011 |
| R-blog | `/blog` | `(public)/blog/page.tsx` | `features/blog` | root:194 → `front/news/index.module.ts:26` | `front/news/pages/news/index.component.ts` | 012 |
| R-blog-post | `/blog/[slug]` | `(public)/blog/[slug]/page.tsx` | `features/blog` | `news/index.module.ts:40` | `front/news/pages/detail/index.component.ts` | 012 |
| R-registrarse | `/registrarse` | `(public)/registrarse/page.tsx` | `features/register` | root:124 → `front/register/index.module.ts:38,42` | `front/register/index.component.ts` | 013 |
| R-registrarse-gracias | `/registrarse/gracias/[type]` | `(standalone)/registrarse/gracias/[type]/page.tsx` | `RegisterThanks` | `register/index.module.ts:47` | `front/register/thank/index.component.ts` | 013 |
| R-login | `/auth/login` | `(standalone)/auth/login/page.tsx` | `features/auth` `LoginForm` | root:54 → `front/auth/index.module.ts:29` | `front/auth/login/index.component.ts` | 014 |
| R-forgot | `/auth/forgot-password` (+ `/gracias`) | `(standalone)/auth/forgot-password/**` | `ForgotPasswordForm`, `Thanks` | `auth/index.module.ts:34,43` | `front/auth/forgot-password/**` | 014 |
| R-reset | `/auth/reset-password` (+ `/gracias`) | `(standalone)/auth/reset-password/**` | `ResetPasswordForm`, `Thanks` | `auth/index.module.ts:52,62` | `front/auth/reset-password/**` | 014 |
| R-subastas | `/subastas` | `(public)/subastas/page.tsx` | `AuctionListPage kind="auctions"` | root:18 → `front/auctions/pages/online/index.module.ts:49` | `…/online/list/index.component.ts` | 015 |
| R-subasta | `/subastas/[uid]` | `(public)/subastas/[uid]/page.tsx` | `AuctionDetailPage` | `online/index.module.ts:56` | `…/online/single/index.component.ts` | 015 |
| R-sobre-cerrado | `/subastas-sobre-cerrado` | `(public)/subastas-sobre-cerrado/page.tsx` | `AuctionListPage` | root:30 → `…/closed/index.module.ts:50` | `…/closed/list/index.component.ts` | 016 |
| R-sobre-cerrado-uid | `/subastas-sobre-cerrado/[uid]` | `(public)/subastas-sobre-cerrado/[uid]/page.tsx` | `SealedDetailPage` | `closed/index.module.ts:57` | `…/closed/single/index.component.ts` | 016 |
| R-multiples | `/subastas-multiples` | `(public)/subastas-multiples/page.tsx` | `AuctionListPage` | root:42 → `…/multiple/index.module.ts:46` | `…/multiple/list/index.component.ts` | 017, 028 |
| R-multiples-uid | `/subastas-multiples/[uid]` | `(public)/subastas-multiples/[uid]/page.tsx` | `MultipleDetailPage` | `multiple/index.module.ts:53` | `…/multiple/single/index.component.ts` | 017, 028 |
| R-seminuevos | `/vehiculos-seminuevos` | `(public)/vehiculos-seminuevos/page.tsx` | `CollectionListPage` | root:250 → `front/vehiculos-seminuevos/index.module.ts:10` | `front/vehicles-page/vehicles-page.component.ts` | 018 |
| R-siniestrados | `/vehiculos-siniestrados` | `(public)/vehiculos-siniestrados/page.tsx` | `CollectionListPage` | root:238 → `front/vehiculos-siniestrados/index.module.ts:10` | same | 019 |
| R-del-dia | `/subastas-del-dia` | `(public)/subastas-del-dia/page.tsx` | `CollectionListPage` | root:262 → `front/subastas-del-dia/index.module.ts:10` | same | 020 |
| R-perfil | `/admin/perfil` | `(admin)/admin/perfil/page.tsx` | `ProfilePage` | root:199 → `A/m/admin/admin.module.ts:9` → `admin/profile/index.module.ts:26` | `admin/profile/index.component.ts` | 021 |
| R-estado-cuenta | `/admin/estado-cuenta/listado` | `(admin)/admin/estado-cuenta/listado/page.tsx` | `StatementPage` | `admin.module.ts:42` → `status-account/index.module.ts:23` | `admin/status-account/list/index.component.ts` | 022 |
| R-recargar | `/admin/recargar-saldo` (+ `/checkout`) | `(admin)/admin/recargar-saldo/**` | `RechargePage`, `CheckoutPage` | `admin.module.ts:31` → `up-balance/index.module.ts:27,34` | `admin/up-balance/**` | 023 |
| R-recargar-resultado | `/admin/recargar-saldo/{gracias,error}/[id]` | `(standalone)/admin/recargar-saldo/**` | `ResultPage` | `up-balance/index.module.ts:41,48` | `admin/up-balance/{thank,error}/**` | 023 |
| R-recuperar | `/admin/recuperar-saldo` | `(admin)/admin/recuperar-saldo/page.tsx` | `RecoverPage` | `admin.module.ts:75` → `recover-balance/index.module.ts:27` | `admin/recover-balance/index.component.ts` | 024 |
| R-facturacion | `/admin/historial-facturacion` | `(admin)/admin/historial-facturacion/page.tsx` | `BillingPage` | `admin.module.ts:20` → `billing/index.module.ts:16` | `admin/billing/index.component.ts` | 025 |
| R-mis-subastas | `/admin/mis-subastas` | `(admin)/admin/mis-subastas/page.tsx` | `MyAuctionsPage` | `admin.module.ts:64` → `auction/index.module.ts:17` | `admin/auction/index.component.ts` | 026 |
| R-favoritos | `/admin/favoritos` | `(admin)/admin/favoritos/page.tsx` | `FavoritesPage` | `admin.module.ts:53` → `favorite/index.module.ts:13` | `admin/favorite/index.component.ts` | 027 |
| R-sala-multiple | `/sala-subasta-multiple/[slug]` | `(standalone)/sala-subasta-multiple/[slug]/page.tsx` | `MultipleAuctionRoom` | root:226 → `front/multiple-auction/index.module.ts:42` | `front/multiple-auction/index.component.ts` | 029 |
| R-en-vivo | `/en-vivo/[uid]` | `(standalone)/en-vivo/[uid]/page.tsx` | `LiveAuctionRoom` | root:204 → `front/live/index.module.ts:24` | `front/live/index.component.ts` | 030 |

Out of scope (not ported): `sustentabilidad` (root:112), `front/landing`. `sobre-cerrado` (root:214): ported by 034 (`/sobre-cerrado`, `features/sealed-envelope`).

## 2. Dialogs

No `MAT_DIALOG_DEFAULT_OPTIONS` in Angular: Material defaults (`autoFocus` first tabbable, dark backdrop).
"dc" = `disableClose: true` (Escape and backdrop do nothing). Next primitives: Base UI `Dialog`
(`N/components/ui/dialog.tsx`) and the project `AlertDialog`
(`N/features/auctions/components/dialogs/alert-dialog.tsx`, defaults `width=400`, `dismissible=true`).

Angular shared dialog templates: `AppAlertDialog` (`ACORE components/alert-dialog/index.component.html`:
`<h1>` default "Mensaje", `.line`, `[innerHTML]` description, "Aceptar" → `true`, "Cancelar" → `false`
unless `hide`, full-width stacked buttons); `NoCredit` (`ACORE components/alert-dialog-no-credit/`:
"Saldo insuficiente", `dollar.png`, "Ir a recargar saldo.", "Aceptar"); `Confirm`
(`ACORE components/confirm-dialog/`: "Mensaje", line, "Aceptar", "Cancelar").

| ID | Angular component · open call | Angular config | Next component | Next dismiss | Next width | Routes | Suspected mismatch |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D01 | AppAlertDialog pre-offer terms gate · `A/m/front/auctions/pages/online/single/index.component.ts:423-451` (open `:435`). Trigger: signed-in, non-sanctioned user, auction not started, presses "Haz tu pre-oferta" with the terms box unchecked → "Antes de realizar una preoferta debes aceptar los términos y condiciones." `offert()` is bound only in the eligible footer (`index.component.html:293-298`); the guest card calls `login()` (`index.component.html:391`), so the guest branch (`:439`, "…debes inciar sesión o crear una cuenta.") is dead code. Needs the owner session (scenario `D01.terms-gate`, auth owner). | dc, 375px | `AlertDialog` @ `N/features/auctions/components/online/preoffer-footer.tsx:129` (same trigger: `press` `:65-70` with `checked` false; copy `AUCTION_COPY.dialogs.termsRequired`) | dismissible | 400 | R-subasta | width; dismiss; layout (line, centered text, stacked buttons). Not a mismatch: the guest copy (dead in Angular) and the guest path (both apps navigate to `/auth/login`). |
| D02 | AppAlertDialog pre-offer error · online `:362` | dc, 375, hide | `AlertDialog` @ `preoffer-footer.tsx:137` | dismissible | 400 | R-subasta | width; dismiss |
| D03 | AppAlertDialogNoCredit · online `:374` | dc, 375, hide | `NoCreditDialog` @ `N/features/auctions/components/dialogs/no-credit-dialog.tsx:24` | dismissible | 400 | R-subasta | width; dismiss; image 100px vs 120×81 |
| D04 | AppAlertDialog "CUENTA SUSPENDIDA" · online `:410` | dc, 375 (Cancelar shown) | `AlertDialog` @ `N/features/auctions/components/online/online-card.tsx:87` | dismissible | 400 | R-subasta | "Cancelar" missing; width; dismiss |
| D05 | AuctionsModalTermDialog read-only · online `:455`, closed `:405` | dc, 900px, `social-support-modal` | `TermsDialog` @ `N/features/auctions/components/dialogs/terms-dialog.tsx:18` | dismissible | 700 | R-subasta, R-sobre-cerrado-uid | width 900 vs 700 (028 research R3); dismiss; full screen < sm |
| D06 | AuctionsModalTermDialog company header · `A/m/front/auctions/components/company-header/index.component.ts:55` | autoFocus dialog, 900px, `social-support-modal` | `CompanyTermsDialog` read @ `N/features/auctions/components/terms/company-terms-dialog.tsx:75` | dismissible | 900 | R-subastas, R-multiples | full screen < sm |
| D07 | AppAlertDialog terms not accepted (closed) · `A/m/front/auctions/pages/closed/single/index.component.ts:302` | dc, 375 (Cancelar shown) | `AlertDialog` @ `N/features/auctions/components/sealed/sealed-offer-form.tsx:169` | dismissible | 400 | R-sobre-cerrado-uid | "Cancelar" missing; width; dismiss |
| D08 | AppAlertDialog guest schedules · closed `:378` | dc, 375, hide | `AlertDialog` @ `N/features/auctions/components/sealed/book-visit-button.tsx:54` | dismissible | 400 | R-sobre-cerrado-uid | width; dismiss |
| D09 | AuctionsModalMapDialog "AGENDA PARA LAS VISITAS" · closed `:344` | dc, 500px desktop / 100%, `modal-reservation` | `VisitReservationDialog` @ `N/features/auctions/components/sealed/visit-reservation-dialog.tsx:111` | dismissible | 500 ≥992 | R-sobre-cerrado-uid | dismiss; full height < xl, radius 0 < sm |
| D10 | AuctionsModalHelpDialog "REQUERIMIENTOS" · `A/m/front/auctions/components/modal-map/index.component.ts:59` | dc, 375px, maxHeight 80vh | `RequirementsDialog` @ `N/features/auctions/components/dialogs/requirements-dialog.tsx:16` | dismissible | 500 | R-sobre-cerrado-uid | width 375 vs 500; dismiss; max-height |
| D11 | AppAlertDialog "¿Estás seguro de registrar en este horario?" · modal-map `:81` | dc, 375 | `AlertDialog` @ `visit-reservation-dialog.tsx:131` (+ error `:143`) | dismissible | 400 | R-sobre-cerrado-uid | width; dismiss |
| D12 | ParticipateDialog video · `A/m/front/participate/index.component.ts:97` | 750px, maxWidth 95vw | `VideoDialog` @ `N/features/participate/components/video-dialog.tsx:28` | dismissible | 750 | R-como-participar | — (004 R8) |
| D13 | ParticipateDialog social · `A/m/front/social-support/index.component.ts:76` | 650px, `social-support-modal` | `SupportItemDialog` @ `N/features/social-support/components/support-item-dialog.tsx:32` | dismissible | 650 / 80vw | R-apoyo-social | — (007 R9) |
| D15 | ProfileAvatarDialog · `A/m/admin/profile/components/sidebar/index.component.ts:29` | 450px, `app-profile-avatar-dialog` | `AvatarDialog` @ `N/features/profile/components/avatar-dialog.tsx:34` | dismissible | 450 | R-perfil | backdrop: primitive default `bg-black/10` + blur vs rgba(0,0,0,.6) |
| D16 | AppAdsDialog notice · `A/m/admin/up-balance/index.component.ts:23` | dc, 580px | `NoticeDialog` @ `N/features/recharge-balance/components/notice-dialog.tsx:26` | X only | 580 / 80vw | R-recargar | backdrop .32 vs .6 |
| D17 | AppConfirmDialog recharge amount · `A/m/admin/up-balance/components/form/index.component.ts:50` | dc, 375 | `ConfirmDialog` @ `N/features/recharge-balance/components/confirm-dialog.tsx:24` | non-dismissible | 375 | R-recargar | backdrop default blur |
| D18 | AppConfirmDialog "¿Está seguro de enviar la información?" · `A/m/admin/recover-balance/components/form/index.component.ts:131` | dc, 375 | `ConfirmDialog` @ `N/features/recover-balance/components/confirm-dialog.tsx:33` | non-dismissible | 375 | R-recuperar | backdrop default blur |
| D19 | AppAlertDialog "Tu datos fueron enviados exitosamente" · recover `:176` | dc, 375, hide | `SuccessDialog` @ `N/features/recover-balance/components/success-dialog.tsx:18` | non-dismissible | 375 | R-recuperar | backdrop default blur |
| D20 | AppAlertDialog "Saldo insuficiente" live · `A/m/front/live/index.component.ts:406` | dc, 500px, `sw-socket`, backdrop `overlay-blur` | `BalanceDialog` @ `N/features/live-auction/components/balance-dialog.tsx:19` | non-dismissible, blur | 500 | R-en-vivo | `sw-socket` centered title/line; Safari blur 8px |
| D21 | AppAlertDialog terms load error live · live `:424` | dc, 375, hide | `AlertDialog` @ `N/features/live-auction/components/live-terms.tsx:34` | non-dismissible | 375 | R-en-vivo | layout only |
| D22 | AuctionsModalTermDialog acceptance live · live `:508` | dc, 900px, `social-support-modal`, requireAcceptance | `CompanyTermsDialog` accept @ `live-terms.tsx:26` | Escape/outside ignored | 900 | R-en-vivo | full screen < sm |
| D23 | LiveDialogComponent result · live `:573` | dc, 604px, `modal-live-full-width` | `LiveResultModal` @ `N/features/live-auction/components/live-result-modal.tsx:26` → `N/features/auctions/components/result/result-modal.tsx:32` | kept open | 604 ≥1200, full < 1200 | R-en-vivo | backdrop .32 vs .6; radius 4 vs 12 |
| D24 | ResultLiveDialogComponent · `A/m/front/multiple-auction/auction-aside/index.component.ts:162` | dc, 604px, `modal-live-full-width` | `ResultModal` multiple @ `N/features/multiple-auction-room/components/result-modal.tsx:7` | kept open | as D23 | R-sala-multiple | as D23 |
| D25 | StreamingModalDialog · aside `:174` | 350px, `modal-streaming`, hasBackdrop false | `CompanionPopup` @ `N/features/multiple-auction-room/components/companion-popup.tsx:44` | non-modal, X | 350 | R-sala-multiple | — |
| D26 | ParticipantsModalDialog "Usuarios en la sala" · `A/m/front/multiple-auction/index.component.ts:411` | 350px, maxHeight 350, hasBackdrop false | `ConnectedUsersPopup` @ `connected-users-popup.tsx:19` | non-modal | 350 | R-sala-multiple | max-height unchecked |
| D27 | AppAlertDialog exit confirm · multiple `:143` | dc, 300px, hideTitle | `ExitConfirm` @ `N/features/multiple-auction-room/components/exit-confirm.tsx:20` | non-dismissible | 300 | R-sala-multiple | button layout |
| D28 | AuctionSwiperModal gallery · multiple `:437` | 781px, `auction-swiper-modal` | `GalleryCarousel` @ `N/features/multiple-auction-room/components/gallery-carousel.tsx:47` | dismissible | 781 | R-sala-multiple | backdrop .7 vs .6 |
| D29 | AppAlertDialog `bid.error` · multiple `:462` | dc, 375, hide | `OfferErrorAlert` @ `offer-error-alert.tsx:16` (+ `lot-drawer.tsx:81`) | non-dismissible | 375 | R-sala-multiple | — (multiple-auction-room.md:478) |
| D30 | LoadingService "Procesando..." · `ACORE components/loading/index.service.ts` from multiple `:352` | dc, 160×160, `custom-modal` | `ProcessingLoader` @ `N/features/multiple-auction-room/components/processing-loader.tsx:18` | no close | 160×160 | R-sala-multiple | — (multiple-auction-room.md:481) |
| D31 | AppAlertDialog "Saldo insuficiente" multiple access · `A/m/front/multiple-auction/multiple-access.service.ts:51` | dismissible, 500px, `sw-socket`, hide | `AlertDialog` via `N/features/auctions/hooks/use-participation.ts:224` | dismissible | 400 | R-multiples, R-multiples-uid | width 500 vs 400; centered title |
| D32 | AuctionsModalTermDialog acceptance gate · multiple-access `:110` | dc, 900px, requireAcceptance | `CompanyTermsDialog` accept @ `use-participation.ts:214` | Escape/outside ignored | 900 | R-multiples, R-multiples-uid | full screen < sm |
| D33 | AppAlertDialog "Advertencia" terms load error · multiple-access `:134` | 400px, dismissible | `AlertDialog` @ `use-participation.ts:113` | dismissible | 400 | R-multiples, R-multiples-uid | — |
| D34 | AdminAuctionModal gallery · `A/m/admin/auction/index.component.ts:45` | 800px, `modal-full-swiper` | `GalleryTrigger` @ `N/features/my-auctions/components/gallery-trigger.tsx:41` | dismissible | 768 (`max-w-3xl`) | R-mis-subastas | 800 vs 768; blur kept |
| D35 | AppAlertDialog "ERROR!" register · `A/m/front/register/index.component.ts:319` | dc, 375, hide | toast @ `N/features/register/components/register-form.tsx:154` | — | — | R-registrarse | approved: 013 spec US3.4 (toast) |
| D36 | ProfileRequiredModal "Completa tus datos" · `A/app/layout/components/toolbar/index.component.ts:196` | dc, 480px | `ProfileRequiredGate` @ `N/features/profile-required/components/profile-required-gate.tsx` | — | 480 (`w-[480px]`, `max-w-[80vw]`) | global after login | ported by `specs/032-modal-perfil-requerido` (Angular reference kept; was `specs/014-auth-login/research.md:70-73`) |

Custom overlays: **D37** `app-auction-modal` drawers (`ACORE components/auction-modal/`, backdrop .7) ↔
`N/features/multiple-auction-room/components/lot-drawer.tsx:50` (478px); **D38** live `.section-users`
(`A/m/front/live/index.component.html:485`) ↔ `N/features/live-auction/components/users-panel.tsx:23`;
**D39** navbar `.box-overlay` (`A/app/layout/components/navbar/index.component.ts:125`) ↔
`N/features/layout/components/mobile-menu.tsx:68`.

Next-only: sealed "Confirmar oferta" (`sealed-offer-form.tsx:172`, 016 research 360-369); sealed
result/error alerts (`sealed-card.tsx:55`) replacing Angular `window.alert`
(`closed/single/index.component.ts:327,329`, approved 016 FR-024).

Dead Angular opens (no Next work): `NotificationDialogComponent` (`A/app/app.component.ts:82`, call
commented at `:48`); `AppAlertPasswordDialog` (auth/forgot/reset/contact, never triggered); online `:290`;
every open in `pages/multiple/single/index.component.ts` (`auctions.md:476`); closed `:390`; complaints
`alert()`; status-account `alert()`; `AdminStatusAccountDialogComponent`. D14 belongs to the unported
`/sustentabilidad`.

## 3. Shared components

| ID | Component | Angular | Next | States |
| --- | --- | --- | --- | --- |
| C-header | Header / toolbar | `A/app/layout/components/toolbar/index.component.{ts,html,scss}` (balance tooltip html:60) | `N/features/layout/components/site-header.tsx:32`, `header-session.tsx`, `user-menu.tsx`, `guest-links.tsx`, `balance-tooltip.tsx:41` | guest, signed in, menu open |
| C-topbar | Countdown strip | `A/app/layout/components/swiper-top-bar/` | not ported (approved, `specs/002-layout-compartido/spec.md:30-34`) | masked |
| C-nav | Desktop nav / mega-menu | `A/app/layout/components/navbar/` (+ `mega-menu/`, `auction-menu/`) | `N/features/layout/components/nav-menu.tsx:54` | closed, hover, open |
| C-mobile-menu | Mobile drawer | `A/app/layout/components/menu-mobile/` (+ `mega-menu-mobile/`) | `N/features/layout/components/mobile-menu.tsx:29` | open at 375/768 |
| C-search | Header search | `A/app/layout/components/search/` (Axiforma, scss:13) | `N/features/layout/components/header-search.tsx` | empty, results, loading |
| C-footer | Footer + WhatsApp | `A/app/layout/components/footer/`, `wtsp-contact/`, `contact-options/`, `social-networks/` | `N/features/layout/components/site-footer.tsx:20`, `whatsapp-widget.tsx`, `contact-shortcuts.tsx`, `social-networks.tsx` | 4 widths |
| C-standalone | Standalone header + thanks | `A/app/main/core/components/thank/`, `thank-email/` | `N/shared/components/standalone-header.tsx:23`, `thanks.tsx:63` | — |
| C-button | Buttons | `ACORE scss/components/_button.scss` (`.btn` :1, `.btn-primary` :65, `.btn-danger` :102, `.btn-primary-yellow` :131) | `N/components/ui/button.tsx:5`, `N/shared/components/retry-button.tsx` | default, hover, focus, disabled, loading |
| C-input | Outlined input / password | `ACORE scss/base/_form.scss`, `_material.scss` | `N/shared/components/fields/outlined-field.tsx:102`, `password-field.tsx:93` | default, focus, filled, error, disabled |
| C-select | Select | `mat-select` (`ACORE scss/base/_material.scss:172-223`) | `N/shared/components/fields/outlined-select.tsx:38`, `N/components/ui/select.tsx` | closed, open, error |
| C-checkbox | Checkbox | `mat-checkbox` (modal-term), native (register, checkout) | `N/shared/components/fields/checkbox-box.tsx:14` | off, on, error, focus |
| C-error | Field error line | `<mat-error>` (`_material.scss:4-7`) | `outlined-field.tsx:7,24,60`, `fields/recaptcha-error.tsx` | — |
| C-auction-card | Auction cards | `A/app/main/core/components/auction/` (+ skeleton); `front/multiple-auction/auction-card/` | `N/features/auctions/components/auction-card.tsx:35`, `online/online-card.tsx`, `sealed/sealed-card.tsx`, `multiple/multiple-card.tsx`, `collection/collection-cards.tsx`; `multiple-auction-room/components/lot-card.tsx` | default, hover, favorite, skeleton |
| C-cards | Other cards | `A/app/main/core/components/{billing-card,social-support-card}/`, `front/news/components/{card,main-card}/` | `invoice-card.tsx`, `operation-card.tsx`, `post-card.tsx`, `favorite-card.tsx`, `my-auction-card.tsx`, `N/shared/components/media-card.tsx` | — |
| C-table | Tables | `mat-table` billing html:36-108, status-account html:108-146; `ACORE scss/base/_global.scss:724` | `invoices-table.tsx`, `operations-table.tsx`, live/multiple `ranking-table.tsx` | rows, empty, loading |
| C-tabs | Tabs | `.ngx-tabs` (`ACORE scss/base/_components.scss:240`); `mat-tab-group` (billing, status-account) | `N/components/ui/tabs.tsx`, `category-tabs.tsx:38`, `step-tabs.tsx:17`, `profile-tabs.tsx:18` | active, hover, focus |
| C-pagination | Paginator | `mat-paginator` billing html:115, status-account html:160; infinite scroll in lists | `billing-history/components/pager.tsx:29`, `account-statement/components/pager.tsx:29`, `auction-list-client.tsx:111` | first, middle, last |
| C-toast | Toasts | `MatSnackBar` via `A/app/main/core/services/alert.service.ts:10` (top, dark `--bg-black`, `_material-theme.scss:41-45`) | sonner `<Toaster richColors position="top-right">` @ `N/app/providers.tsx:16` | error, success |
| C-tooltip | Tooltips | `matTooltip` live html:210-213, 433-436; multiple users list html:16; toolbar `.tooltip` html:60 | `bid-error-tooltip.tsx:9`, `balance-tooltip.tsx:41` | shown |
| C-loader | Loaders | `ACORE components/loading/`; `mat-spinner` (search) | `processing-loader.tsx:16`, `gateway-loader.tsx:29`, `animate-spin` | — |
| C-skeleton | Skeletons | `ngx-skeleton-loader` (20 templates), `ACORE components/banner/skeleton.component.ts`, `main/core/components/auction/skeleton.component.ts` | `N/components/ui/skeleton.tsx`, `*-skeleton.tsx` per feature | loading |
| C-banner | Banners | `ACORE components/banner-cta/`, `banner/` | `N/shared/components/banner-cta.tsx`, `page-banner.tsx`, `hero-banner.tsx:53` | — |

## 4. Global styles

| Fact | Angular | Next | Note |
| --- | --- | --- | --- |
| Entry | `angular.json:45` → `A/styles.scss:1` → `ACORE scss/core.scss:1-37` | `N/app/globals.css:1-5` | |
| Fonts | self-hosted Axiforma 100–900 (`ACORE scss/base/_fonts.scss:1-63`) + Rubik variable (`:65-80`) | Rubik via `next/font/google` (`N/app/layout.tsx:1,6-9`), latin subset; **no Axiforma** | suspected: C-search |
| Body font | `--FT` Rubik (`_vars.scss:10`, `_reset.scss:13-18`) | `--font-sans` (`globals.css:75,87-92`) | |
| Base size | 14px rem base (`_vars.scss:4`, `_mixins.scss:2`) | 16px | check rem-derived sizes |
| Colors | `_vars.scss:24-111` (`--primary #e1fe2f` lime, `--secondary #2556f0` blue, `--bg-error #f93232`) | `globals.css:13-45` (`--primary #2556f0`, `--accent #e1fe2f`, `--destructive #e11d48`) | names inverted; error red differs except fields |
| Breakpoints | `_mixins.scss:166-256` (576/768/992/1200/1400/1600/1900) | Tailwind defaults 640/768/1024/1280/1536; arbitrary `min-[992px]` in specs | check plain `sm`/`lg`/`xl` |
| Overflow | `html, body, app-root { overflow-x: hidden }` (`_reset.scss:13-34`) | `globals.css:83-92` | |
| Dialog container | radius 12, padding 16 / 24 from lg (`_material.scss:371-380`); title margin-bottom 20 (`:383-395`) | `N/components/ui/dialog.tsx:58` (`rounded-xl p-4 sm:max-w-sm ring-1`); `alert-dialog.tsx:69` (`p-6`) | |
| Backdrop | `.cdk-overlay-dark-backdrop` rgba(0,0,0,.6) !important (`ACORE scss/base/_global.scss:850-852`) | primitive `bg-black/10 backdrop-blur-xs` (`dialog.tsx:33`); AlertDialog `bg-black/60` | suspected: every Base UI dialog without `overlayClassName` |
| Blur backdrop | `.overlay-blur` .25 + blur 25px (+ webkit 8px) (`_general.scss:324-327`) | `alert-dialog.tsx:31` | |
| Pane offset | `.cdk-overlay-pane { margin-top: 8px }` (`_general.scss:13-15`) | none | 8px vertical shift |
| panelClass | `sw-socket` (`_global.scss:2041-2048`), `social-support-modal` (`_components.scss:1315-1326`), `modal-live-full-width` (`:1270-1291`), `modal-full-swiper` (`:1293-1313`), `modal-reservation` (`_global.scss:832-848`), `app-profile-avatar-dialog` (`_components.scss:1357-1363`), `custom-modal` (`_global.scss:620-628`), `auction-swiper-modal` (`_general.scss:251-256`), `modal-streaming` (`_material.scss:404-408`) | per-dialog classes | |
| Alert internals | title `headline-medium`, 30×5 `.line` `--bg-brand2`, centered `--txt-secondary` text, full-width buttons margin 5px 0 (`ACORE components/alert-dialog/index.component.scss`) | `alert-dialog.tsx:72-89` (`text-lg`, no line, left text, inline right pills) | suspected: all AlertDialog users |
| Close button a11y name | — (Angular X icons) | `dialog.tsx:77` `sr-only` "Close" (English) | suspected copy finding |

## 5. Volatile regions (mask or freeze)

| Region | Next | Angular |
| --- | --- | --- |
| Hero carousel (autoplay) | `features/home/components/hero-banner.tsx:86-89` | `ACORE components/banner/index.component.html:5-6`; `front/vehicles-page/vehicles-page.component.html:2` |
| Brands marquee | `features/home/components/brands-section.tsx:33`; `globals.css:129` | `A/app/main/core/components/brands-section/` |
| Top-bar countdown (Angular only) | — | `A/app/layout/components/swiper-top-bar/index.component.html:1-7` (mask; expect header height offset) |
| Detail countdowns | `features/auctions/components/detail/countdown.tsx:23`, `hooks/use-countdown.ts` | `app-countdown-auction` online single html:200,351; closed :398,731; multiple :363 |
| Relative-time badges, card dates | `features/auctions/components/relative-time-badge.tsx:31` | `A/app/main/core/components/auction/index.component.html:76` |
| Galleries / promotions | `detail/gallery.tsx`, `promotions-carousel.tsx` | closed single html:40,76,854 |
| Blog/participate carousels | `latest-posts-carousel.tsx`, `video-carousel.tsx` | news detail, participate html |
| Live room countdown and counters | `features/live-auction/components/pre-start-countdown.tsx:23`, `live-counters.tsx:17`, `ranking-table.tsx` | `front/live/index.component.html:37-61,298-322`; counters :114,181,374,515 |
| Multiple room countdown, lots, ranking | `close-countdown.tsx:108`, `gallery-carousel.tsx`, `lot-card.tsx`, `ranking-table.tsx` | `front/multiple-auction/countdown/`, `auction-aside/index.component.html:45,88`, `auction-card/index.component.html:40`, `auction-users-list/index.component.html:16` |
| API HTML (blog body, terms, privacy, thanks, auction details; FAQ answers are not masked: same QA API in both apps and collapsed in the capture, calibration.md) | `post-body.tsx:24,53`, `legal-document.tsx:26`, `rich-text.tsx:21`, `thanks.tsx:87` | news detail html:43,51; terms/privacy html:21; modal-term html:54; faq html:23; online single :126,182 |
| Admin live data (balance, statement, billing) | `balance-tooltip.tsx`, statement/billing tables | toolbar balance; `status-account/list`, `billing` |
| reCAPTCHA widget (anchor iframe only: `iframe[src*="recaptcha"][src*="/anchor"]`; the hidden bframe is not masked, calibration.md) | `N/shared/components/recaptcha.tsx` | `ng-recaptcha` in forms |
