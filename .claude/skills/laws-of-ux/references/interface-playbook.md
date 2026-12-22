# Interface Application and Verification Playbook

Use this playbook when auditing, designing, or implementing screens, flows, components, or code. Product patterns, verification checks, and acceptance criteria are original syntheses for this skill; separate normative standards from design preferences and never frame stylistic choices as psychological laws. Pair with [component-best-practices.md](component-best-practices.md) (cross-framework contracts) and the project's own existing checks.

## Contents

1. [Select Working Mode](#select-working-mode)
2. [Product Patterns](#product-patterns)
3. [Design All Interface States](#design-all-interface-states)
4. [Accessibility Verification](#accessibility-verification)
5. [Language, Content, and Design Systems](#language-content-and-design-systems)
6. [Speed and Feedback](#speed-and-feedback)
7. [Measurement Plan](#measurement-plan)
8. [Developer Handoff](#developer-handoff)

## Select Working Mode

| Input | Action | Epistemic boundary |
| --- | --- | --- |
| Screenshot / frame | Audit hierarchy, copy, grouping, visible state, task risks, margins, nesting, cramped targets, whitespace, and salience. | Never claim tested interaction, latency, or runtime usability. |
| Live page / prototype | Walk primary task and error/recovery paths; use the project's own checks and manual keyboard walkthroughs for live geometry, contrast, focus, and semantics. | Separate read-only inspection from state-changing actions; stay within authorization. |
| Codebase | Inspect components, tokens, accessibility relations, and state logic against [component-best-practices.md](component-best-practices.md). | Unexecuted code is not runtime verification; preserve the existing design system. |
| New concept | Define task model, core flow, IA, and state matrix; deliver requested design. | Never present assumed personas or projected conversion lifts as research. |
| Targeted fix | Isolate governing mechanism and smallest coherent change; verify in place. | Skip heavyweight research or full redesigns for narrow fixes. |
| Full audit | Triage all 30 principles (relevant, supporting, N/A, insufficient data); group findings by task. | Never count one defect five times across five principles. |

Open with a compact brief (short paragraph or mini-table): user, goal, entry point, success state, critical failure, device, evidence, assumptions, and constraints.

## Product Patterns

### 1. Forms, Signup, and Login
**Principles:** Cognitive Load, Proximity, Postel, Tesler, Working Memory.
- Group fields semantically with persistent labels and short format examples; never use placeholders as sole labels.
- Explain required fields and avoid re-asking data already entered in the same process (`WCAG 3.3.7`).
- Bind errors to fields, keep all other valid inputs on failure, and avoid premature errors mid-typing.
- Normalize formats without changing meaning: never silently guess ambiguous dates, currencies, phones, or country codes, and never silently alter passwords.
- **Verify:** Field error rate, false rejections, recovery, completion, back-navigation persistence, password managers, paste, and keyboard. Client validation never replaces server validation; see [component-best-practices.md](component-best-practices.md) for error-summary patterns.

### 2. Navigation, Search, and Filters
**Principles:** Jakob, Mental Model, Hick, Choice Overload, Selective Attention.
- Label around user tasks rather than org charts; evaluate hierarchy with real findability tasks.
- Keep active query, applied filters, result count, and sort visible; make single-filter and clear-all removal obvious.
- On zero results, state why and suggest concrete recovery; never wipe the query and reset the user.
- Preserve selection/filter context on back navigation, and clarify what autocomplete searches.
- **Verify:** First-click accuracy, target findability, wrong-category rate, and zero-result recovery. Large result sets or broad menus are not automatic failures.

### 3. Pricing Tables and Checkout
**Principles:** Choice Overload, Hick, Working Memory, Tesler, Peak-End.
- Compare tiers with aligned feature order, identical billing periods/units, and explicit deltas; justify any "Recommended" badge.
- Show total cost, recurring fees, scope, and mandatory terms at decision time; never confuse removing options with reducing load.
- Minimize redundant address entry while preserving separate billing/shipping control.
- On uncertain payment outcomes, clarify status before prompting retry; tie success strictly to server-confirmed state.
- Audit hidden fees, pre-selected costly tiers, fake countdowns, confirmshaming, and obstructed cancellation via the [Deceptive Design Audit Protocol](hci-research-and-ai-ux.md#deceptive-design-dark-patterns-audit-protocol).
- **Verify:** Tier accuracy, cost comprehension, abandonment reasons, recovery, and duplicate/erroneous orders. Higher conversion alone does not prove good UX.

### 4. Dashboards, Tables, and Admin Consoles
**Principles:** Chunking, Common Region, Similarity, Fitts, Pareto.
- Tie metrics, units, time ranges, and freshness to the concrete decision users must make.
- Bind row actions unambiguously to their record; state selected count and scope for bulk actions.
- Keep comparable columns in tables rather than shredding them into cards; do not strip expert density solely for visual sparseness.
- Separate destructive actions from primary triggers; provide undo for low-risk edits.
- **Verify:** Wrong-record actions, comparison accuracy, post-filter selection scope, targeting errors, and end-to-end task time.

### 5. Onboarding and Long-Running Tasks
**Principles:** Paradox of the Active User, Goal-Gradient, Flow, Zeigarnik, Working Memory.
- Reach the first real win with minimal upfront instruction; defer secondary guidance into context.
- Support skipping tours, rediscovering help, saving drafts, and resuming work.
- Show completed vs. remaining work honestly; never fake percentages for unknown durations or inject artificial head-start progress.
- Clarify at exit what was saved and what remains pending.
- **Verify:** Tour-skipper success, time to first outcome, post-interruption resume, data loss, and help retrieval. Never guarantee completion lift in Zeigarnik's name.

### 6. Content, News, and Landing Pages
**Principles:** Selective Attention, Chunking, Aesthetic-Usability, Von Restorff, Serial Position.
- Separate headline, source, date, and action clearly; never blur editorial content with ads.
- Chunk long text with descriptive headings; verify whether summaries suffice while keeping full detail reachable.
- Clarify one primary goal instead of competing with simultaneous motion, oversized buttons, and loud accents.
- Keep media playback and reading flow user-controlled; prevent unexpected audio and layout shifts.
- **Verify:** Core-message comprehension, findability, source/date awareness, and misclicks. Time on page is not automatic success.

### 7. Desktop Launchers and Updaters
**Principles:** Doherty, Mental Model, Fitts, Peak-End, Flow.
- Separate `ready`, `downloading`, `verifying`, `installing`, `error`, and `launching` instead of one vague "Loading…" state.
- Distinguish downloaded bytes from total job progress; when duration is unknown, display stage and honest status, not fake percentages.
- Match primary CTA to state, visibly explain disabled states, and guard against double launches or duplicate downloads.
- Offer retry, safe cancel, and plain-language diagnostics without dumping raw logs into the main flow.
- **Verify:** Network drops, low disk, interrupted downloads, relaunch recovery, and actual launch. Verify native keyboard and platform accessibility APIs ([component-best-practices.md](component-best-practices.md)); web checks do not certify native apps.

### 8. Assistants, Automation, and AI/Agent Interfaces
**Principles and frameworks:** Mental Model, Tesler, Postel, Cognitive Load, Peak-End; [Human-AI and Autonomous Agent Interfaces](hci-research-and-ai-ux.md#human-ai-and-autonomous-agent-interfaces).
- **Role, provenance, and state:** Make AI/agent identity clear, separate generated text from retrieved/verified sources, and distinguish `draft -> proposal -> running -> completed`. Never show unexecuted actions as done.
- **Overreliance and verification cost:** Fluent prose does not curb overreliance. Anchor claims with jump-to-source citations, diffs, or record links; add proportionate cognitive forcing (user-first judgment or approval gates) on high-stakes actions while weighing satisfaction trade-offs.
- **Autonomy checkpoints and recovery:** Offer intermediate autonomy between full delegation and manual control. Enforce approval gates before external or irreversible actions, reliable stop controls, clean takeover, and scoped undo preserving user edits.
- **Drift and chat fatigue:** Keep persistent memory, preferences, and delegated permissions inspectable and resettable. Break endless `prompt -> read -> re-prompt` loops with context pinning, scope narrowing, and direct-manipulation controls.
- **Conversational dark patterns:** Audit sycophancy, fabricated authority tone, interaction padding, implicit profiling, and undisclosed brand favoritism.
- **Design-system-bound generative UI:** Constrain agent-generated UI to validated schemas and component pools rather than free-form code.
- **Verify:** Error detection (calibrated trust), success under both optimal and suboptimal AI performance, stop/intervention speed, recovery, and total user effort. Fluency is not proof of accuracy.

## Design All Interface States

| State | User question | Example acceptance criterion |
| --- | --- | --- |
| First use | What is this for; how do I start? | First real task and help path are immediately findable. |
| Empty | No data yet, or filters hiding results? | Zero-data state differs clearly from zero-search-results. |
| Loading | Was input received; what is running? | Honest feedback shows; duplicate submissions are blocked. |
| Partial success | What succeeded vs. failed? | Retrying failed items never corrupts succeeded work. |
| Field error | What failed and how do I fix it? | Bound to field; other valid inputs persist. |
| Network / service error | Is state uncertain; is data safe? | Retry impact is explicit; safe recovery is reachable. |
| Permission limit | What is blocked; what alternative exists? | Blocked action cannot fire; access path or alternative shows. |
| Success | What happened; where is the result? | Reflects server-verified state with durable proof when needed. |
| Cancel / undo | What is lost vs. kept? | Side effects and reversibility limits are explicit upfront. |
| Return after interruption | Where did I leave off? | Drafts, selections, and context restore within safe scope. |

## Accessibility Verification

Laws of UX are not accessibility standards. This checklist covers selected **WCAG 2.2** criteria for web UIs, not full conformance; never mark uninspected criteria compliant.

| Check | Concrete verification | Official reference |
| --- | --- | --- |
| Target size (`2.5.8` AA; house floor `44 px`) | WCAG's AA floor is `24×24 CSS px`, but the house rule is `>=44×44 CSS px` on every interactive control, measured on real hit geometry, not icon glyph alone. | [Target Size Minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) |
| Enhanced target (`2.5.5` AAA) | `44×44 CSS px`; this is the house minimum for every project here, not an optional goal. | [Target Size Enhanced](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) |
| Dragging (`2.5.7` AA) | Every drag or slider operation has a single-pointer click/tap alternative unless dragging is essential. | [Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) |
| Text contrast (`1.4.3` AA) | `4.5:1` normal text, `3:1` large (`18 pt` or `14 pt` bold) with standard exceptions; never apply logo exemptions to body copy. | [Contrast Minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |
| Non-text contrast (`1.4.11` AA) | `3:1` against adjacent colors for UI controls and meaningful graphics; separate purely decorative lines. | [Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) |
| Non-color cues (`1.4.1` A) | Errors, selections, and states never rely on color alone; pair with text, icon, or shape. | [Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) |
| Keyboard (`2.1.1` A) | Full keyboard equivalence and logical order; apply path-dependent motion exceptions accurately. | [Keyboard](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) |
| Focus visibility (`2.4.11` AA) | Keep focus visible and never completely obscured by author content (target zero obstruction). | [Focus Not Obscured Minimum](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) |
| Modal dialogs (APG) | Move initial focus in, trap traversal, support `Esc`/close, and restore trigger focus on close. | [WAI-ARIA APG Modal Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) |
| Reflow & zoom (`1.4.10` AA) | At `320 CSS px` vertical flow, prevent info/function loss and 2D scroll; respect true 2D exceptions (tables, maps). | [Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) |
| Error ID (`3.3.1` A) | Identify auto-detected errors in text, link them to fields, and offer actionable recovery. | [Error Identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html) |
| Status messages (`4.1.3` AA) | Announce non-focus-stealing status updates to assistive tech without noisy over-announcement. | [Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) |
| Redundant entry (`3.3.7` A) | Auto-populate or make prior same-process entries selectable (respecting security/essential/invalidated exceptions). | [Redundant Entry](https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html) |
| Authentication (`3.3.8` AA) | Offer alternatives/assistance for login cognitive tests (signup is outside `3.3.8`); allow password managers/paste; never judge from CAPTCHA visuals alone. | [Accessible Authentication Minimum](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html) |

Start with semantic HTML and native controls ([component-best-practices.md](component-best-practices.md)); wire name, role, state, keyboard, and focus explicitly for custom widgets. Audit deceptive countdowns, auto-play, and hidden terms as accessibility barriers ([Pellkvist et al., 2026](https://arxiv.org/abs/2604.15338)). Pair the project's own automated checks with real-task keyboard and screen-reader checks; tool scores never certify accessibility. For COGA, mobile touch floors, and i18n/RTL, see [inclusive-and-mobile-ux.md](inclusive-and-mobile-ux.md).

## Language, Content, and Design Systems

- Reuse existing color, type, spacing, and component tokens; never invent ad-hoc style families for one screen ([component-best-practices.md](component-best-practices.md)).
- Base intra-group vs. inter-group spacing on meaning; never cite 4/8 px grids or font sizes as Laws of UX mandates.
- Align button copy with outcome: specify where "Continue" leads; separate "Save" from "Publish".
- Stress-test with long titles, real errors, translations, non-Latin scripts, and varied name formats; never silently coerce ambiguous regional numbers (`1.234,56` vs. `1,234.56`) or dates.
- Let task and content set density; use motion only to clarify state/transitions (and only as slow fades where the project says so) while honoring `prefers-reduced-motion` and never encoding meaning by motion alone.

## Speed and Feedback

Separate three durations: **input receipt -> visible feedback -> business completion**. A fast spinner is not finished work; skeletons hold layout only, never fake data or completion; optimistic UI requires visible failure rollback.

On the web, **INP (Interaction to Next Paint)** measures responsiveness to next paint, not full job completion. Official field p75 thresholds (mobile/desktop segmented): **<=200 ms Good**, **200–500 ms Needs Improvement**, **>500 ms Poor** ([web.dev — INP](https://web.dev/articles/inp)). Never equate INP thresholds with Doherty's 400 ms narrative. Check first response and full completion separately in local or lab testing, noting device, network, data volume, and sample size (never by adding field telemetry); avoid tail-percentile claims on tiny samples and never treat artificial delays or fake progress bars as UX wins.

## Measurement Plan

- Map method to open risk: IA/labels (`tree testing`, `card sorting`), first-step salience (`first-click`), flow/recovery (`think-aloud`), touch accuracy (`physical device`), and speed (`lab INP/completion`, local only). Never add analytics, field telemetry or A/B testing tools.
- Lock tasks, success criteria, and participant groups before testing; never leak UI labels in task prompts.
- Report unassisted completion, assisted completion, failures, and errors separately; never average timing over successes only or convert tiny `N` into population percentages.
- Never claim causality from before/after snapshots; prefer targeted verification for low-risk visual changes.
- See [research-and-experiments.md](research-and-experiments.md) for unbiased task scripts, full method matrix, standardized scales (`SEQ`, `UMUX-Lite`, `SUS`, `NASA-TLX`), and 5-user bounds.

## Developer Handoff

Include seven items for any component or flow spec (aligned with [component-best-practices.md](component-best-practices.md)):
1. **Task and evidence:** Whose problem is solved; what was observed vs. assumed.
2. **Visual hierarchy:** Grouping, spatial relationships, and existing design tokens.
3. **Real content:** Production headings, labels, helper text, error copy, and confirmation states.
4. **Interaction behavior:** Entry/exit, pointer, keyboard, focus, cancel, and back navigation.
5. **Data and state:** Loading, failure, retry, partial success, and preserved inputs.
6. **Adaptivity:** Long copy, `320 CSS px` reflow, `200%` zoom, touch floors, and native platform conventions.
7. **Acceptance criteria:** Observable, repeatable checks separating measurements from assumptions.

Skip new test harnesses for trivial tweaks; add behavioral verification whenever interaction, data preservation, or accessibility risk changes, and note test limits.
