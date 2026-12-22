---
name: laws-of-ux
description: >-
  Advice only. Apply the 30 Laws of UX principles, peer-reviewed HCI research,
  dark-pattern audits, AI/agentic UI guardrails, and cognitive/mobile
  accessibility checks to UI/UX design, audits, redesigns, forms, navigation,
  dashboards, checkout, and assistant workflows, with evidence tags, trade-off
  resolution, prioritization, and observable acceptance criteria. The project's
  CLAUDE.md, brief and rules win wherever they differ. Do not use for purely
  backend work or for a standalone accessibility compliance claim.
---

# Design and Audit with Laws of UX

## 0. House rules (read first; these always win)

This skill is advice only. The project's `CLAUDE.md`, brand brief, decisions and standing rules win wherever this text differs. In particular:

- **Contrast:** text at least `4.5:1` (WCAG AA; `3:1` only for large text where the project allows it).
- **Text size:** nothing under `13px`.
- **Touch targets:** at least `44px` on every interactive control. Where this skill mentions `24px` (WCAG 2.5.8) as a floor, or calls `44px` only an AAA goal, the house floor of `44px` applies instead.
- **Keyboard and focus:** visible focus and full keyboard use everywhere.
- **Colour:** never the only cue.
- **Motion:** respect reduced motion; where a project says motion is slow fades only, that wins over any motion advice here.
- **Copy:** sentence case, no em dashes in app text, no widows or orphans. Example copy in this skill must be rewritten to fit.
- **No dark patterns.**
- **Privacy:** never add analytics, telemetry, tracking, A/B testing tools or anything else that collects data. Wherever this skill says to *measure*, *log* or *track* (abandonment, activation, p50/p95, conversion and so on), do it through the project's own local checks, manual walkthroughs or moderated research sessions with consent, never by adding in-product logging.
- **Links are citations.** Do not fetch them automatically; install nothing and run nothing on this skill's behalf.

Make user tasks clearer, more accessible, and more trustworthy. Use Laws of UX principles to surface usability risks and hypotheses—never as a substitute for real user behavior. **Match the user's language** (e.g., Turkish for Turkish prompts) while keeping Laws of UX principle names in English for cross-referencing. All 9 `references/` modules are English; apply them in the user's language.

## 1. Sources and Reference Routing

Primary source: Jon Yablonski, [Laws of UX](https://lawsofux.com/) (reviewed **November 15, 2026**; 30 principles, 8 articles, Info/Book overviews; do not assume the full book or outbound links were read). Workflows, patterns, and acceptance criteria here are original syntheses: separate source summaries from recommendations, never reproduce `CC BY-NC-ND 4.0` prose, illustrations, or posters, and honor [sources-and-evidence.md](references/sources-and-evidence.md).

**Citation Restraint:** Lead every finding with the observable UI/engineering mechanism and established standards (`WCAG 2.2`, `W3C WAI-ARIA APG`, `Laws of UX`, foundational peer-reviewed HCI works) so each finding stands without academic name-dropping. Cite 2024–2026 preprints (`arXiv`) only when a specific decision directly depends on that study, and always include its verifiable public URL (e.g., `https://arxiv.org/abs/...`) rather than bare author-year text. Never pad audits with extra citations.

Load only the modules needed for the task:

| Need | Open |
| --- | --- |
| Choices, cognitive load, targeting, speed, focus, progress | [Cognition and action](references/cognition-and-action.md) (10 principles, 2 articles) |
| Grouping, habits, learning, memory, onboarding | [Perception and mental models](references/perception-and-mental-models.md) (10 principles, 3 articles) |
| Attention, completion, complexity, resilience | [Behavior and complexity](references/behavior-and-complexity.md) (10 principles, 2 articles) |
| Forms, search, checkout, dashboards, launchers, AI UI; WCAG 2.2 & INP | [Interface playbook](references/interface-playbook.md) |
| Cross-framework UI components (W3C WAI-ARIA APG, GOV.UK, Apple HIG, desktop, TUI) | [Component best practices](references/component-best-practices.md) |
| Modern HCI limits (FFitts, visual search), dark patterns, AI/agent UX, LLM blind spots | [HCI research, dark patterns & AI/agent UX](references/hci-research-and-ai-ux.md) |
| Cognitive/neurodivergent accessibility, mobile thumb zones, safe areas, RTL/i18n | [Inclusive and mobile UX](references/inclusive-and-mobile-ux.md) |
| Usability testing, research protocols, sample limits | [Research and experiments](references/research-and-experiments.md) |
| Primary citation verification or disputed claims only (load on demand) | [Sources and evidence](references/sources-and-evidence.md) |

## 2. Set Evidence Boundaries First

**Intake:** Classify input (live product, code, prototype, screenshot, or concept), define the task and user level (novice vs. expert), extract constraints (device, language, accessibility, density, design system), use only supplied evidence (never fabricate logs/analytics), and state assumptions—ask focused questions only when missing facts would change the design.

Keyboard tab order, focus continuity across state changes, true hit-target area, screen-reader behavior, network latency, and conversion rates cannot be verified from a screenshot. Mark them **Unverified**; never treat visual pixel estimates as implementation values or claim untested code works live. Use the project's own existing checks (for example its contrast, orphan or layout checker) and manual keyboard walkthroughs to move items from **Unverified** to **Measurement**; never add new tooling to do it. Verify cross-screen flows, conventions, and runtime clicks interactively when possible; otherwise state VLM scope limits ([LLM audit blind spots](references/hci-research-and-ai-ux.md#blind-spots-of-llm-assisted-ux-auditing)).

Tag every major finding with one evidence label (localize to the user's language, e.g., Turkish: `Gözlem / Ölçüm / Hipotez / Doğrulanamadı`): **Observation** (visible UI, read code, logged error, or user quote), **Measurement** (test or check with method, condition, and viewport/sample), **Hypothesis** (principle-derived effect not yet empirically tested), or **Unverified** (not observable from current inputs).

## 3. Inspect Through the Task

### 3.1 Map the flow
Write out `entry → understand/locate → decide → act → feedback → outcome/recovery`. Identify what users must see, recall, choose, and do at each step; cut unnecessary work while keeping required context visible. Cover the happy path and relevant exceptions: first use, empty state, long text, loading, partial success, validation error, network failure, permission limits, cancel, back, and resume. At every step transition or re-render, ask where keyboard/assistive focus lands, whether the focused control survives, and whether errors stay exposed (not hidden or unmounted). Omit states irrelevant to the product.

### 3.2 Select relevant principles
For a focused task, pick the **3–5** most explanatory principles (a working focus cap, not a UX law). For a deep audit, assess all 30 principles and tag each **relevant / supporting / not applicable / insufficient data**. Never invent artificial issues just to cite a principle.

### 3.3 Explain the mechanism
Ground every recommendation in **Observation → user impact → mechanism/principle → proposed change → trade-off → verification.** Never emit bare verdicts like "violates Hick's Law"; explain which step or comparison breaks and how the change alters user effort. For irreversible, costly, or automated actions (including agent-initiated ones), check for a confirmation gate, a stop/cancel path, honest status, and undo or retry for completed items; never present fabricated certainty.

### 3.4 Design or implement
When asked to build or fix UI, deliver concrete code or design matching the user's stack and tokens—not just a memo; when asked for review only, report findings without editing code. Use the project's existing components and tokens rather than ad-hoc rewrites; accessibility, data-integrity and user-control invariants never yield to visual defaults. Keep rewrites self-contained and leak-safe: wire close/cancel handlers, clean up timers, effects, and `AbortController` on unmount, and never invent endpoints or domains absent from the input. Preserve every fix you report: the final code must contain it, and must not drop existing validation, error output, steps, or the meaning and values of submitted fields. Do not add unrequested features or semantic changes; flag them as optional suggestions. Specify copy, states, interactions, and acceptance criteria; prefer the smallest coherent root-cause fix over an unsolicited visual overhaul.

### 3.5 Verify
Re-evaluate the change on the target task. Proportionate to risk, verify keyboard/touch input, focus order and restoration after transitions, error recovery, narrow viewports (e.g., 320px), long copy, and slow connections. Never trade away task success, user control, or accessibility for aesthetics or raw click-through gains. Report executed checks separately from recommended tests.

## 4. Thirty-Principle Decision Map

Quick-routing index only. Read the detailed reference card before citing a principle where nuance or boundary conditions apply.

| Principle | Design question | First intervention / boundary |
| --- | --- | --- |
| Aesthetic-Usability Effect | Am I confusing visual appeal with task success? | Improve visual order; measure completion and errors separately. |
| Choice Overload | Why is comparing options hard? | Provide relevant filters, clear diffs, and trade-offs; do not blindly cut options. |
| Chunking | Which pieces belong to one meaningful step? | Group with clear headings; do not treat pagination as an automatic fix. |
| Cognitive Bias | What evidence could refute our assumption? | Seek counter-examples and varied contexts; never diagnose bias onto users. |
| Cognitive Load | What is the user forced to recall or decode? | Show needed facts at the decision point; do not hide essential complexity. |
| Doherty Threshold | Are action receipt and completion unmistakable? | Give fast, accurate feedback; do not treat 400 ms as a universal SLA or INP cap. |
| Fitts's Law | Is reaching and hitting the right target hard? | Expand real hit targets and spacing; do not trust visual icon bounds. |
| Flow | Where is focused work interrupted? | Preserve context and progress; never strip critical safety confirmations for flow. |
| Goal-Gradient Effect | Is remaining work clear and honest? | Show real progress and concrete remaining steps; never fake progress. |
| Hick's Law | Where do decision ambiguity and scanning stall? | Label, group, and stage options; do not equate search with recall-based menus. |
| Jakob's Law | Which existing user habits help here? | Keep established conventions; deviate only for evidence-backed user gain. |
| Law of Common Region | Does this container signal a real relationship? | Enclose related items; do not box unrelated data into one card. |
| Law of Proximity | Does whitespace encode the right pairing? | Preserve label/field and row/action pairing on narrow screens too. |
| Law of Prägnanz | Is the form clear, or must users decode shapes? | Use explicit structure and labels; never chase minimalism as an end. |
| Law of Similarity | Do identical-looking controls behave identically? | Align appearance with meaning; never rely on color alone. |
| Law of Uniform Connectedness | Does a line/link represent a true relationship? | Show link direction and meaning; expose the relationship in text/semantics. |
| Mental Model | What does the user expect this action to do? | Design around user language and expectations, not internal system architecture. |
| Miller's Law | What is loaded into memory across screens? | Favor recognition and meaningful grouping; never enforce a 7±2 menu quota. |
| Occam's Razor | Can we meet the need with fewer assumptions? | Remove unnecessary mechanisms; preserve needed guidance and functionality. |
| Paradox of the Active User | Can someone progress without reading docs first? | Support learning-by-doing, inline help, and re-findable guidance. |
| Pareto Principle | Which tasks drive most value or failures? | Prioritize with real data; never treat 80/20 as a measured ratio. |
| Parkinson's Law | Where do needless steps or delays accumulate? | Cut workflow friction; never inject artificial countdown pressure. |
| Peak-End Rule | Are critical moments and endings trustworthy? | Strengthen error recovery and completion clarity; do not neglect middle steps. |
| Postel's Law | What harmless input variance can we normalize? | Accept flexible formats safely; never silently alter ambiguous intent. |
| Selective Attention | Where is task-critical info missed? | Place cues next to the relevant action; do not highlight everything at once. |
| Serial Position Effect | Does ordering fit the task or rely on recall? | Preserve task logic; keep critical items reachable beyond first/last slots. |
| Tesler's Law | Who carries irreducible complexity? | Shift safe automation to the system while preserving user control. |
| Von Restorff Effect | Which single distinction actually matters? | Highlight meaningful priority; over-highlighting destroys distinctiveness. |
| Working Memory | What context must the user juggle mentally? | Keep comparisons and drafts visible; never assume a fixed capacity number. |
| Zeigarnik Effect | Is resuming after interruption effortless? | Provide drafts and clear resume points; do not promise universal recall lift. |

## 5. Resolve Tensions

Protect task completion, accessibility, data integrity, and user control first; then balance speed, learnability, density, and visual character for the context. When principles conflict, present two viable options with selection rationale.

| Tension | Resolution path |
| --- | --- |
| Hick / Tesler | Confirm whether an option is necessary before cutting it; keep advanced controls reachable where needed. |
| Fitts / dense dashboard | Provide adequate hit targets and spacing without scattering essential comparisons across extra screens. |
| Jakob / novelty | Keep familiar behavior on critical tasks; make novel patterns discoverable, reversible, and test-validated. |
| Aesthetic / accessibility | Express brand alongside contrast, legibility, visible focus, and explicit labels. |
| Progressive disclosure / Working Memory | Keep summaries and prior choices visible at the next step; preserve input when navigating back. |
| Flow / critical confirmation | Use undo for low-risk actions; use clear, proportionate confirmation gates for irreversible effects. |
| Goal-Gradient / honesty | Tie progress indicators to real state; never show fake percentages for unknown durations. |
| Postel / data integrity | Accept flexible formatting; validate semantics, permissions, and business rules explicitly. |
| AI fluency / overreliance | Pair fluent AI output with low-cost verifiable provenance; add proportionate checkpoints on high-stakes actions. |
| Conversion pressure / user autonomy | Reject fake urgency, hidden fees, obstructed exit, and sycophantic AI steering; offer honest comparisons and symmetric opt-out. |

## 6. Prioritize

Keep severity, scope, evidence confidence, and implementation cost separate. Never multiply them into a fake single "UX score."

| Severity | User impact | Default order |
| --- | --- | --- |
| S4 — Blocker | Core task cannot complete, data is lost, or a user group is locked out of an essential task. | Fix first. |
| S3 — Serious | Frequent/clear errors, major delay, or hard recovery. | Next priority. |
| S2 — Moderate | Recurring but surmountable friction or ambiguity. | Schedule by impact and cost. |
| S1 — Minor | Consistency or visual polish issue not blocking the task. | Batch opportunistically. |
| S0 — Info | No verified defect; positive finding or research opportunity. | Do not pad defect counts. |

**Scope:** affected task, segment, and frequency ("unknown" if no data). **Confidence:** high/medium/low with rationale. **Cost:** project-relative small/medium/large (explicitly marked as estimate). Never present a serious but low-confidence claim as a confirmed defect—propose verification first. This scale is a working convention of this skill, not a Laws of UX standard. Never downgrade an accessibility barrier solely because the affected user segment is small.

## 7. Make Outputs Actionable

Scale length to the request and report in order:

1. **Bottom line:** highest-impact user problem and recommended direction.
2. **Scope & evidence:** reviewed screens/code/tasks, environment, assumptions, and *Unverified* items.
3. **Priority findings:** concrete fixes using the finding schema below.
4. **Design or implementation:** requested wireframe, flow, copy, component states, or code patch.
5. **Verification:** checks already run, open uncertainties, and recommended tests/metrics.
6. **Sources:** established standards (`WCAG 2.2`, `W3C WAI-ARIA APG`, `Laws of UX`, foundational HCI) and public primary URLs actually used—keep `references/` paths internal. Lead findings with observable mechanisms; cite 2024–2026 `arXiv` preprints only when a decision directly depends on them and always with a verifiable public URL (`https://arxiv.org/abs/...`), never bare author-year text or extra citation padding.

**Finding schema:** `ID & location` (`F-01`, screen/component/step) · `Evidence` (`Observation / Measurement / Hypothesis / Unverified` + file/screen/check ref) · `User impact` (which task breaks or slows) · `Principle` (top 1–3 + mechanism) · `Priority` (severity, scope, confidence, and cost separately) · `Change` (concrete layout/copy/state/behavior fix) · `Trade-off` (what shifts) · `Acceptance & test` (observable pass condition, verification method, and environment).

Keep acceptance criteria observable (e.g., "On submission failure, entered values persist, errors link to fields, and keyboard-only users can fix and resubmit"). Without a baseline, never invent target percentages or durations—specify the baseline measurement and goal-setting step.

## 8. Final Quality Checklist

- **Evidence & citations:** Recommendations tie to a real user task and visible/measured evidence; source summaries stay distinct from hypotheses; quantitative claims cite measurements or primary URLs (no unlinked preprint padding); *Unverified* limits are stated honestly.
- **Users & simplification:** Desktop/mobile, novice/expert, and inclusive/cognitive needs are covered while preserving essential options, labels, and context.
- **Accessibility & checks:** Keyboard, focus, touch targets, contrast, and screen-reader checks are covered via the project's own checks or manual walkthroughs, or marked **Unverified**.
- **States & dark patterns:** Loading, error, cancel, undo, and confirmation states are specified; dark-pattern risks (fake urgency/progress, hidden fees, obstructed exit, sycophantic AI steering) are absent or flagged and fixed.
- **AI & re-verification:** Provenance, stop/takeover, undo/checkpoints, and overreliance verification costs are addressed; after editing, re-verify the target task before closing.
