# Component Best Practices Across Web, Native, Game, and TUI

**Scope & verification note:** Reviewed live via browser on **December 4, 2026** across 14 official accessibility, design-system, and UI framework documentation sources (17 live URLs: 16 full-body captures plus 1 URL/title-only capture; 404 endpoints excluded). Audits must separate three authority tiers:

- **Normative accessibility standards:** W3C WAI-ARIA Authoring Practices Guide (APG) interaction and semantics contracts.
- **Platform design guidelines:** Apple Human Interface Guidelines (HIG), GNOME Libadwaita, and GOV.UK Design System.
- **Framework & engine API conventions:** React Aria, Base UI, Radix Primitives, daisyUI, Shoelace, PrimeVue, Vuetify, Kobalte, Godot 4, and Textual.

## Contents

1. [Eight Cross-Framework Component Invariants](#eight-cross-framework-component-invariants)
2. [Cross-Framework Pattern Matrix](#cross-framework-pattern-matrix)
3. [Verified Primary Sources (Inspected 2026-12-04)](#verified-primary-sources-inspected-2026-12-04)

## Eight Cross-Framework Component Invariants

### 1. Native Semantics Before ARIA ("No ARIA is better than Bad ARIA")
- **Rule:** Use native HTML elements (`<button>`, `<dialog>`, `<label>`, `<details>`) before adding ARIA roles to `<div>` or `<span>` shims.
- **Mechanism:** Native controls include built-in keyboard activation, focusability, top-layer stacking, and accessibility tree mappings; incomplete ARIA promises behaviors the UI fails to execute (W3C WAI-ARIA APG).
- **Framework alignment:** **daisyUI** explicitly recommends **Method 1: HTML `<dialog>`** (`showModal()` + `<form method="dialog">` + native `Esc` close) ahead of popover or CSS checkbox hacks. **React Aria** enforces matching rendered element types (never swap `<button>` for `<a>`), a single root DOM node, and full prop/ref forwarding.
- **Audit check:** Flag clickable `<div>`/`<span>` controls and custom modal overlays that omit native `<dialog>` or complete keyboard/focus parity.

### 2. Alert & Destructive Dialogs
- **Rule:** Reserve alert dialogs for interruptive, high-consequence decisions; require explicit confirmation and block accidental dismissal.
- **Normative contract (W3C APG AlertDialog):**
  - Container wrapping message and actions exposes `role="alertdialog"`, `aria-modal="true"`, `aria-labelledby` (or `aria-label` when untitled), and `aria-describedby` referencing the alert text.
  - Background must be both visually obscured and non-interactive (inert); in legacy `aria-hidden="true"` fallbacks, never place the dialog inside an `aria-hidden="true"` ancestor.
- **Framework alignment:**
  - **Vuetify:** Use `v-dialog` sparingly because dialogs interrupt flow; set `persistent` on destructive confirmations so outside clicks and `Esc` cannot dismiss; bind activator slot props (`v-bind="props"`).
  - **Base UI:** Compose `@base-ui/react/alert-dialog` via `Root`, `Trigger`, `Portal`, `Backdrop`, `Viewport`, `Popup`, `Title`, `Description`, `Close` (supports detached/multiple triggers and opening from menus).
  - **Kobalte:** Use `@kobalte/core/alert-dialog` (`AlertDialog`, `Trigger`, `Portal`, `Overlay`, `Content`, `CloseButton`, `Title`, `Description`) for WAI-ARIA announcements, focus trapping, and scroll locking.
  - **PrimeVue:** Pair `<ConfirmDialog>` (`primevue/confirmdialog`, optional `group`) with `useConfirm` and `severity="danger"` for destructive actions.
  - **Shoelace:** Guard `<sl-dialog>` closure via `sl-request-close` cancellation when user confirmation is mandatory.
- **Audit check:** Verify `Esc`, backdrop click, focus trap, inert background, and trigger focus restoration on close.

### 3. Form Validation & Error Recovery
- **Rule:** Turn off inconsistent browser-native HTML5 tooltips (`novalidate`), guide recovery from a focused error summary to identical inline messages, and prevent avoidable errors through tolerant input handling.
- **Platform contract (GOV.UK Design System):**
  - Render an error summary inside `<div role="alert">` with the heading `"There is a problem"` and move keyboard focus to it on failed submit.
  - Link every summary item directly to its invalid field, and word each summary entry identically to the field's inline error message.
  - Accept harmless format variance (Postel's Law: e.g., postcodes with or without spaces, names containing apostrophes or non-ASCII letters).
  - Separate eligibility, permission, and service-outage pages (`There is a problem with the service` / `Service unavailable`) from field validation.
- **Framework alignment:** **React Aria** `Form` supports native `action(formData)`, client `isRequired` checks, server-side `validationErrors` maps, and automatic focus transfer to the first invalid control.
- **Audit check:** Submit an empty and malformed form via keyboard; verify focus moves to the summary or first invalid input without clearing valid fields.

### 4. Tabs Keyboard & Activation Discipline
- **Rule:** Keep a tab list as a single stop in the page `Tab` sequence and match activation timing to switching cost.
- **Normative contract (W3C APG Tabs):**
  - `Tab` entering the tab list lands on the active tab; the next `Tab` moves directly to the active `tabpanel` (or its first meaningful focusable child).
  - `Left Arrow` and `Right Arrow` cycle horizontal tabs and wrap at ends (`first ↔ last`).
  - Use **automatic activation** (focus activates panel) only for instantaneous local panels; require **manual activation** (`Space` or `Enter`) whenever switching panels triggers network requests, heavy reflows, or state side effects.
- **Audit check:** Verify keyboard users can reach panel content in two `Tab` presses regardless of tab count.

### 5. Combobox Collapse & Autocomplete Semantics
- **Rule:** Keep combobox popups collapsed by default and align autocomplete rules with whether arbitrary input is allowed.
- **Normative contract (W3C APG Combobox):**
  - A combobox pairs an input with an associated popup (`listbox`, `grid`, `tree`, or `dialog`) hidden until an explicit trigger (`Down Arrow`, open button, focus, or thresholded character match).
  - Separate **predefined allowed values** (constrained domain where `listbox` or menu-button patterns may fit better) from **suggested values** (arbitrary values permitted, such as search suggestions) before choosing among the four autocomplete modes.
- **Audit check:** Reject comboboxes that trap freeform search text or auto-open popups obscuring form labels on page load.

### 6. Buttons, System Roles & Hit-Target Spacing
- **Rule:** Communicate action semantics with platform roles rather than color alone, and preserve generous hit targets and separation.
- **Platform contract (Apple HIG Buttons):**
  - Combine **Style** (size, color, shape), **Content** (symbol/icon, text label, or both), and system **Role** (semantic meaning affecting appearance, e.g., cancel/destructive) while distinguishing buttons from toggles, pop-up buttons, and segmented controls.
  - Leave enough visual and interactive spacing around each button so users distinguish targets and avoid accidental taps.
- **Target floor:** The house floor is `≥ 44×44 CSS px` (above WCAG 2.2 SC 2.5.8's `24×24` baseline), paired with FFitts fingertip precision floors (`≥ 44×44 pt` iOS, `≥ 48×48 dp` Android/Flutter; see [inclusive-and-mobile-ux.md](inclusive-and-mobile-ux.md) and [hci-research-and-ai-ux.md](hci-research-and-ai-ux.md#ffitts-law-for-touch-targets)).
- **Audit check:** Verify primary vs. destructive actions never rely on color alone, and measure both rendered box and inter-target gap on touch viewports.

### 7. Shadow DOM & Web Component Encapsulation
- **Rule:** Drive Web Component semantics through documented attributes, slots, and events instead of fragile internal DOM queries, and audit open shadow roots explicitly.
- **Framework alignment (Shoelace `<sl-dialog>`):**
  - Set `label="..."` for the accessible heading, place action buttons in `slot="footer"`, and apply `autofocus` to control initial focus.
  - Listen to `sl-after-hide` for state sync, and call `preventDefault()` on `sl-request-close` to guard unsaved or destructive flows.
- **Audit caveat:** Flat `document.querySelectorAll()` skips shadow trees; recursively inspect `el.shadowRoot` on Shoelace/Lit components before signing off on contrast, labels, or target size.

### 8. Desktop Native, Game Engine & TUI Focus Discipline
- **Desktop native (GNOME GTK4 / Libadwaita):**
  - Use `Adw.AlertDialog` with unique string response IDs, `Adw.ResponseAppearance.DESTRUCTIVE` (or suggested), and `set_default_response("cancel")` so `Enter` cannot trigger data loss.
  - Handle results via the `response` signal or async `choose()`, and rely on automatic horizontal/vertical response wrapping instead of fixed button widths.
- **Game engine (Godot 4):**
  - Invoke `Control.grab_focus.call_deferred()` (C#: `GrabFocus.CallDeferred()`) in `_ready()` so keyboard and gamepad navigation work immediately on scene entry.
  - Wire explicit 4-way `focus_neighbor_*` links rather than engine guessing, set `focus_mode` (`All`/`Click`/`None`), isolate `ui_*` focus actions from gameplay inputs, and recover focus if a focused node becomes hidden.
- **Terminal UI (Python Textual):**
  - Manage blocking confirmations on the screen stack (`push_screen` / `pop_screen` / `switch_screen`) with `ModalScreen`, bind `escape` explicitly for safe cancel, and return typed payloads via `dismiss(result)`.
- **Non-DOM audit boundary:** Web DOM checks are **inapplicable** on non-DOM targets (SwiftUI, GTK4, Qt/QML, Godot 4, Compose, Flutter, ImGui/egui, Textual); use platform accessibility inspectors (macOS Accessibility Inspector, AT-SPI/Accerciser, Godot Remote Inspector, Textual Devtools).

## Cross-Framework Pattern Matrix

Upstream reference implementations were not copied into this project; the matrix is a pattern summary only.

| Pattern | Web Native & Web Components | React Headless (React Aria, Base UI) | Vue & Solid (PrimeVue, Vuetify, Kobalte) | Native, Game & TUI (SwiftUI, GTK4, Godot 4, Textual) |
| --- | --- | --- | --- | --- |
| **Destructive Confirm** | `<dialog>` `showModal()`; Shadow DOM `sl-request-close` | Base UI `AlertDialog`; Radix/shadcn checkpoint | PrimeVue `ConfirmDialog` + `useConfirm`; Vuetify `persistent`; Kobalte `AlertDialog` | SwiftUI `.destructive` role; GTK4 `Adw.AlertDialog`; Textual `ModalScreen`; Qt QML |
| **Form Recovery** | `novalidate` + `role="alert"` summary; HTMX swap | React Aria `Form` `validationErrors` + auto-focus | Nuxt UI error summary + inline parity; mirror GOV.UK wording parity in Solid | Inline recovery & non-destructive sheets |
| **Command / Combobox** | Collapsed popup + `Down Arrow` expand | Allowed vs. suggested autocomplete per APG | Controlled `aria-expanded` + `aria-activedescendant` listbox | Keyboard-first search/command modal with `Esc` cancel (Textual & native search) |
| **Tabs** | `Tab` to active tab then panel; `Left/Right Arrow` wrap; manual `Space`/`Enter` on costly panels | Roving tabindex & lazy panels; stepped flows | APG arrow wrap (`first ↔ last`); defer heavy inactive panels | Native `TabView` / `Adw.ViewSwitcher` / Godot `TabContainer` with deterministic focus |
| **Focus & Hit Targets** | Visible `:focus-visible`; house floor `≥ 44×44 px`; traverse `shadowRoot` | Modal focus trap + trigger restore | Restore focus to `v-dialog` activator / Kobalte `Trigger` | Apple HIG `≥ 44×44 pt`; Android `≥ 48×48 dp`; Godot `grab_focus.call_deferred()` + `focus_neighbor_*` |

## Verified Primary Sources (Inspected 2026-12-04)

All 17 URLs across 14 sources were fetched live on **December 4, 2026** (404 endpoints excluded):

| Source | Authority Tier | Topic / Component | Verified Live URL |
| --- | --- | --- | --- |
| W3C WAI-ARIA APG | Normative standard | Alert and Message Dialogs | https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/ |
| W3C WAI-ARIA APG | Normative standard | Tabs | https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ |
| W3C WAI-ARIA APG | Normative standard | Combobox | https://www.w3.org/WAI/ARIA/apg/patterns/combobox/ |
| GOV.UK Design System | Platform guideline | Error summary | https://design-system.service.gov.uk/components/error-summary/ |
| GOV.UK Design System | Platform guideline | Recover from validation errors | https://design-system.service.gov.uk/patterns/validation/ |
| Apple HIG | Platform guideline | Buttons | https://developer.apple.com/design/human-interface-guidelines/buttons |
| GNOME Libadwaita | Platform guideline / API | `Adw.AlertDialog` | https://gnome.pages.gitlab.gnome.org/libadwaita/doc/main/class.AlertDialog.html |
| React Aria | Framework API | `Form` | https://react-aria.adobe.com/Form |
| Base UI | Framework API | `AlertDialog` | https://base-ui.com/react/components/alert-dialog |
| Radix Primitives | Framework API | `AlertDialog` *(URL/title live; CSR body unextracted)* | https://www.radix-ui.com/primitives/docs/components/alert-dialog |
| daisyUI | Framework API | Modal (`<dialog>`) | https://daisyui.com/components/modal/ |
| Shoelace | Framework API | `<sl-dialog>` | https://shoelace.style/components/dialog |
| PrimeVue | Framework API | `ConfirmDialog` | https://primevue.dev/confirmdialog/ |
| Vuetify | Framework API | `v-dialog` | https://vuetifyjs.com/en/components/dialogs/ |
| Kobalte | Framework API | `AlertDialog` | https://kobalte.dev/docs/core/components/alert-dialog |
| Godot Engine (stable) | Engine API | Keyboard/Controller Navigation and Focus | https://docs.godotengine.org/en/stable/tutorials/ui/gui_navigation.html |
| Textual | TUI API | Screens & `ModalScreen` | https://textual.textualize.io/guide/screens/ |
