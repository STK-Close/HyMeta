# Inclusive Design, Cognitive Accessibility, and Mobile Ergonomics

**Scope and evidence note:** Complements the [WCAG verification checklist](interface-playbook.md#accessibility-verification) with cognitive accessibility, aging/neurodiversity checks, mobile ergonomics, and global i18n/RTL rules. Separates normative WCAG 2.2 criteria, platform guidelines, and practitioner field observations. Verified access levels for every citation live in the [source registry](sources-and-evidence.md#inclusive-mobile-and-ux-measurement-sources).

## Contents

1. [Cognitive Accessibility (W3C COGA)](#cognitive-accessibility-w3c-coga)
2. [Aging, Low Literacy, and Neurodiversity Checks](#aging-low-literacy-and-neurodiversity-checks)
3. [Mobile Ergonomics and Touch Target Boundaries](#mobile-ergonomics-and-touch-target-boundaries)
4. [Localization, Text Expansion, Case-Folding, and RTL](#localization-text-expansion-case-folding-and-rtl)

## Cognitive Accessibility (W3C COGA)

[W3C COGA — Making Content Usable for People with Cognitive and Learning Disabilities](https://www.w3.org/TR/coga-usable/) (W3C Working Group Note, April 29, 2021) provides **supplementary design guidance**. **Key boundary:** It is an informative **W3C Group Note**, not a normative replacement for **WCAG 2.2**, yet it surfaces cognitive barriers that WCAG alone misses.

| COGA objective | Concrete audit and design rule |
| --- | --- |
| 1. Purpose and predictable structure | Clarify screen and control purpose at a glance; keep navigation layout, button roles, and icon meanings consistent. |
| 2. Findability and clear wayfinding | Chunk long content with descriptive headings; pair clear menus, breadcrumbs, and typo-tolerant search instead of one rigid path. |
| 3. Plain language and clear content | Cut jargon, double negatives, and unexplained acronyms; support ratios or math with concrete examples. |
| 4. Error prevention and recovery | State formats upfront, add review/confirm and undo around irreversible actions, and write non-blaming fix steps. |
| 5. Focus and attention control | Limit popups, flashing alerts, background motion, and concurrent notices; keep distractions easy to dismiss or pause. |
| 6. Memory-free tasks | Never require memorizing or transcribing codes, numbers, or rules across screens; keep summaries and prior inputs visible. |
| 7. Accessible help and support | Keep help, human escalation, and feedback in a consistent spot across screens with concise contextual guidance. |
| 8. Adaptation and personalization | Never block browser/OS text scaling, high contrast, reduced motion, autofill, or user assistive tools. |

### COGA Quick Audit Questions

- **Timeouts and drafts:** When timeouts are unavoidable, are users warned early, allowed to extend, and protected from silent draft wipeouts?
- **Recall load:** Must users remember totals, codes, or terms across steps? Keep persistent summaries in multi-step flows.
- **Label-action consistency:** Do identical-looking controls trigger different side effects? Are destructive actions clearly separated?
- **Help reachability:** After an error or hesitation, can users reach plain-language help or human support without losing their place?

## Aging, Low Literacy, and Neurodiversity Checks

Aging, low literacy, and neurodiversity (ADHD, dyslexia, autism, etc.) are not one profile, yet these checks catch the most common exclusion barriers:

| Barrier area | Concrete audit rule | Reference / criterion |
| --- | --- | --- |
| Text spacing and contrast | Maintain `4.5:1` body contrast (`3:1` large); increased line, paragraph, letter, and word spacing must never clip or overlap. | [WCAG 2.2 AA 1.4.12 Text Spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html) |
| Narrow viewports and zoom | Support `200%` text scaling (Dynamic Type / browser zoom) and `320 CSS px` reflow without info loss or horizontal scroll. | [WCAG 2.2 AA 1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) |
| Motor precision and dragging | Pair every drag-and-drop or slider gesture with a single-pointer click/tap alternative and safe target spacing. | [WCAG 2.2 AA 2.5.7 Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) |
| Time pressure and anxiety | Avoid fake countdowns and short timeouts; allow turning off, adjusting, or extending any essential time limit. | [WCAG 2.2 A 2.2.1 Timing Adjustable](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html) |
| Dense text walls | Split long blocks into short sentences, lists, and subheadings; never bury fees, cancellation rules, or deadlines in legal text. | [W3C COGA](https://www.w3.org/TR/coga-usable/) (Objective 3) |
| Motion and distraction | Disable parallax, zoom, and looping transitions under `prefers-reduced-motion`; keep auto-play media/alerts pausable. | [WCAG 2.2 AAA 2.3.3 Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) |
| Cognitive authentication | Never force memorized passwords, puzzles, or transcription on login; allow password managers, paste, and passkeys. | [WCAG 2.2 AA 3.3.8 Accessible Authentication](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html) |

- **Evidence boundary:** Accelerates auditing, but never replaces testing with assistive-technology users, older adults, and cognitively diverse participants.

## Mobile Ergonomics and Touch Target Boundaries

### Normative Standards vs. Platform Guidelines

Never collapse touch sizing to one magic number; separate the normative web floor from platform guidelines:

| Source | Tier | Minimum size | Audit note |
| --- | --- | --- | --- |
| [WCAG 2.2 AA — 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) | Normative web standard | `24×24 CSS px` (or spacing/inline exceptions) | Web conformance floor only; the house floor is `44×44 CSS px`. |
| [WCAG 2.2 AAA — 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) | Enhanced web standard | `44×44 CSS px` | The house minimum for every interactive control in these projects. |
| [Apple HIG — Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) | Platform guideline | `44×44 pt` (iOS, iPadOS, watchOS) | Keep hit regions `>=44×44 pt` even when the visual glyph is smaller. |
| [Android Developers](https://developer.android.com/guide/topics/ui/accessibility/apps) / [Material 3](https://m3.material.io/foundations/designing/structure) | Platform guideline | `48×48 dp` | Expand `24×24 dp` icons via padding to at least `48×48 dp` touch area. |

- **FFitts Law link:** Per [Modern HCI Limits on Classical Laws](hci-research-and-ai-ux.md#modern-hci-limits-on-classical-laws), finger touch imposes a distance-independent **absolute precision floor**. Never shrink targets assuming short travel distance compensates; verify accuracy on real devices for older adults, children, and moving users.
- **Mobile checks:** Separate hit-slop/padding from visual bounds, add spacing between small targets, and verify soft keyboards never cover the active field, error message, or primary CTA.

### One-Handed Grip and Thumb-Zone Evidence

**Steven Hoober's** field observations ([UXmatters, 2013](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php), 1,333 observations: **49% one-handed**, **36% cradled**, **15% two-handed**; [UXmatters, 2017](https://www.uxmatters.com/mt/archives/2017/03/design-for-fingers-touch-and-people-part-1.php): **75% tap with one thumb**, `<50%` hold one-handed) show comfortable thumb reach clusters in the lower-middle zone.

- **Epistemic boundary:** Practitioner **field observation**, not a physical law; users shift grips often mid-task. Never derive a dogma banning all top controls.
- **Rules:** Put frequent primary actions (navigation, create, submit, filter) in lower/middle reach and reserve the top for titles, back, and rare actions; physically separate destructive actions (delete, cancel, sign out) with confirmation/undo; honor OS gesture safe areas (`safe-area-inset`).

## Localization, Text Expansion, Case-Folding, and RTL

Global UIs need more than translated strings; verify layout elasticity, locale-aware casing/collation, regional formatting, and bidirectionality:

| Check area | Risk and design rule | Basis / global case study |
| --- | --- | --- |
| **Text expansion** | German, Turkish, Finnish, and French often run **30–50%** longer than English; short labels (`<=10` chars) can expand **200–300%**. Avoid fixed-pixel buttons, tabs, and badges; test real wrapping translations. | [W3C i18n — Text size in translation](https://www.w3.org/International/articles/article-text-size) |
| **Locale case-folding** | Locale-naive `toLowerCase()` / `toUpperCase()` silently breaks search, filters, tags, and login—e.g., Turkish/Azerbaijani dotted/dotless `İ / i / I / ı` (`İstanbul -> i̇stanbul` or `I -> i` mismatch), German `ß`, Greek final sigma. Use `toLocaleLowerCase(locale)` and `Intl.Collator(locale)`. | [Unicode FAQ — Case Mapping](https://www.unicode.org/faq/casemap_charprop.html) |
| **Dates, numbers, currency** | Never silently coerce ambiguous regional formats—e.g., `1.234,56` (`de-DE`, `tr-TR`) vs. `1,234.56` (`en-US`) or `DD.MM.YYYY` vs. `MM/DD/YYYY`—without locale context. Use `Intl.NumberFormat` / `Intl.DateTimeFormat` and explicit currencies (`€ / EUR`, `₺ / TRY`, `$ / USD`). | Ambiguity produces wrong payment totals and dates. |
| **Names, phones, addresses** | Reject brittle regexes that block multi-part names, diacritics/non-Latin scripts, international phone prefixes, or varied postal codes. | Rigid patterns exclude valid global users. |
| **RTL and logical CSS** | Set direction via HTML `dir="rtl"` at root/section scope; replace physical `left`/`right` CSS with logical properties (`margin-inline-start`, `padding-inline-end`, `text-align: start`). | [W3C i18n — qa-html-dir](https://www.w3.org/International/questions/qa-html-dir) |

### RTL Icon and Content Mirroring Rules

Per [Apple HIG — Right to Left](https://developer.apple.com/design/human-interface-guidelines/right-to-left) and [Material 3 — Bidirectionality & RTL](https://m3.material.io/foundations/layout/bidirectionality-rtl), never mirror visuals blindly:
- **Mirror:** Directional layouts and icons tied to reading order or progress (back/forward arrows, steppers, text/list alignment, drawer side).
- **Do not mirror:** Universal objects, media-transport direction, and LTR codes (clocks, play/rewind/fast-forward, logos, phone numbers, IBAN/alphanumeric codes).

### Inclusive and Mobile Audit Exit Gate

Check five concrete items before signing off; mark any skipped check **unverified**:
1. **Zoom and text spacing:** `200%` text scaling and `320 CSS px` reflow show zero clipping, overlap, or unintended horizontal scroll.
2. **Touch and soft keyboard:** Real device (or touch + keyboard sim) meets the `44 px` house floor (and `48 dp` on Android); soft keyboard keeps active field and primary CTA visible.
3. **Cognitive recovery and motion:** Valid inputs persist across errors/timeouts; `prefers-reduced-motion` halts non-essential motion; login allows password managers and paste.
4. **Global text and locale stress:** Expanded translations (e.g., German, Turkish) never overflow fixed widths; locale-sensitive search/sorting (including `İ / i / I / ı`) matches accurately; numbers, dates, and currencies stay consistent.
5. **RTL integrity (when supported):** `dir="rtl"` mirrors navigation and directional arrows while keeping clocks, media controls, and numeric codes intact.
