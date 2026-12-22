# User Research and UX Measurement Scales

**Scope and evidence note:** Operationalizes the [measurement plan](interface-playbook.md#measurement-plan) with unbiased task scripts, method limits, standardized UX scales, and sample-size limits. All research here means moderated sessions with consenting participants or local checks; never add analytics, telemetry or A/B testing tools to a product. Principles produce hypotheses; validity requires real user observation and fit-for-purpose measurement. Verified access levels for all citations live in the [source registry](sources-and-evidence.md#inclusive-mobile-and-ux-measurement-sources).

## Contents

1. [Unbiased Usability Task Script Template](#unbiased-usability-task-script-template)
2. [Method Selection Matrix](#method-selection-matrix)
3. [Standardized UX Scales](#standardized-ux-scales)
4. [Sample Bounds and Reporting](#sample-bounds-and-reporting)

## Unbiased Usability Task Script Template

Giving UI labels or menu paths turns testing into command-following. Author each task card with four fields:

```markdown
Task ID / Segment: [e.g., T1 — First-time mobile subscriber]
Context: [Realistic scenario; zero product jargon or screen names]
  Example: "You need to send last month's subscription invoice to your accounting team."
Goal (no UI labels): [Outcome the user wants]
  Example: "Download the document so you can share it."
Observable success criteria:
  - Unassisted success: Finds and downloads the correct period's PDF invoice with no hints.
  - Partial success: Enters a wrong screen or stalls on filters, then recovers unassisted.
  - Failure: Downloads the wrong file, abandons, or needs moderator guidance.
```

### Common Task-Writing Pitfalls

| Leading prompt (avoid) | Unbiased prompt (use) | Why it matters |
| --- | --- | --- |
| "Go to Settings > Billing and download your invoice." | "Download last month's payment receipt for accounting." | Tests real menu and label findability. |
| "Did you like this new filter? Was it easy?" | "Compare two in-stock options priced under $50." | Captures behavior instead of politeness bias. |
| "Sign up, add a card, upgrade, and export an invoice." | One atomic outcome (e.g., pick a plan and verify total). | Pinpoints the exact step that breaks. |

### Non-Leading Think-Aloud Probes

- **Pause:** "What are you looking at right now?" / "What did you expect to see here?"
- **Unexpected reaction:** "What did you expect to happen when you clicked that?"
- **Decision point:** "How are you choosing between those options?"
- **Post-task:** "What made you hesitate or surprised you most?"
- **Avoid:** Leading or hypothetical questions ("Did you see the top-right icon?", "Wasn't that clear?", "Would you use this?").

**Execution rule:** Counterbalance task order to dampen learning effects. Intervene only at a complete dead end, and never count prompted trials as **unassisted success**.

## Method Selection Matrix

Match each method strictly to the uncertainty it resolves; never present one method's output as proof of another's scope:

| Method | When to choose | What it proves | What it CANNOT prove |
| --- | --- | --- | --- |
| **Think-aloud testing** | Finding mental-model clashes, critical errors, and recovery paths in prototypes or live flows. | Breakdown mechanics, label misreads, error recovery, visibility defects. | Population conversion, natural speed (talking slows tasks), long-term retention. |
| **First-click testing** | Checking whether users choose the right start point on homepages, nav, or landing layouts. | Initial orientation accuracy, visual hierarchy, primary CTA salience. | Multi-step completion, error recovery, interaction ergonomics. |
| **Tree testing** | Testing menu hierarchy and category labels without visual styling or search. | IA findability, label overlap, directness to target category. | Visual layout, search quality, touch/keyboard ergonomics. |
| **Card sorting** | Discovering user concept clusters (open) or testing proposed labels (closed) before building IA. | Mental grouping tendencies and terminology affinity. | Real-task findability (always confirm via tree or task testing). |

- **Discovery vs. sizing:** Small-sample observation answers *"Why do users fail?"*; it cannot quantify *"How much did the change move outcomes?"*, so never claim population-level effects from it.

## Standardized UX Scales

Measure perception with validated instruments rather than ad-hoc questions:

| Scale and source | Timing | Structure | Best fit | Critical limit |
| --- | --- | --- | --- | --- |
| **SEQ** — [Sauro and Dumas, CHI 2009](https://doi.org/10.1145/1518701.1518946) | Post-task | 1 item, 1–7 Likert (*"Overall, this task was..."*) | Low-burden task difficulty comparison; sensitive at small `N`. | Not overall satisfaction or objective success; pair with completion and errors. |
| **UMUX-Lite** — [Lewis, Utesch, and Maher, CHI 2013](https://doi.org/10.1145/2470654.2481287) | Post-study | 2 items, 1–7 Likert (*meets requirements* + *easy to use*) | Usefulness + usability without survey fatigue; `.81` SUS correlation. | No sub-dimension diagnosis; regression approximates SUS only roughly. |
| **SUS** — [Brooke, 1996](https://doi.org/10.1201/9781498710411-35) | Post-study | 10 alternating items (5+, 5-), 0–100 composite | Benchmarking perceived usability across releases, redesigns, or competitors. | **NOT a percentage (%)!** Never write "68 = 68% usable"; proves neither accessibility nor success. |
| **NASA-TLX** — [Hart and Staveland, 1988](https://doi.org/10.1016/S0166-4115%2808%2962386-9); [Hart, 2006](https://doi.org/10.1177/154193120605000909) | Post-task / scenario | 6 subscales: Mental, Physical, Temporal demand, Performance, Effort, Frustration | Isolating workload sources in dashboards, automation, and AI verification. | Pairwise weights add burden; unweighted **Raw TLX (RTLX)** is common—never mix weighted and unweighted scores. |

### Scoring and Interpretation Guardrails

- **Scores never hide errors:** High ease ratings alongside wrong totals or wrong records still mean an objective failure comes first.
- **Keep sub-dimensions visible:** UMUX-Lite *usefulness* vs. *ease* and NASA-TLX *Mental* vs. *Temporal* or *Frustration* drive distinct fixes.
- **Do not overclaim tiny `N`:** At `N=6`, never treat small SUS/SEQ deltas as statistical wins; show spread beside observed errors.

## Sample Bounds and Reporting

### Limits of the "5 Users Find 85% of Issues" Heuristic

- **Model scope:** [Nielsen and Landauer (INTERCHI 1993)](https://doi.org/10.1145/169059.169166) modeled issue discovery across 11 studies as a Poisson process with constant mean detection probability, estimating a medium-project benefit/cost peak at 4 and cost-justified evaluations up to 16.
- **Empirical variance:** [Faulkner (2003)](https://doi.org/10.3758/BF03195514) drew random subsets from 60 users and found 5-user groups caught **55% to 99%** of issues; minimum capture rose to **80%** at 10 users and **95%** at 20 users.
- **Decision rule:** Five users is a rough iterative heuristic for a **homogeneous audience and narrow task set**—not a universal guarantee or proof of low defect rates. Sample distinct roles, devices, and assistive-tech groups separately.

### Reporting Discipline

- **No population percentages from tiny `N`:** Write **"3 of 5 participants stalled on the invoice date filter"**, not "60% of users failed."
- **Report completion, errors, and time together:** Never drop failed trials from timing summaries; separate unassisted completion, assisted completion, failures, critical errors, and time spread.

### Findings and Measurement Report Template

Separate observed behavior, subjective scores, and product decisions:

| Report section | Required content | Pitfall to avoid |
| --- | --- | --- |
| **Participants and scope** | Raw count (`N=6`), segment, device, and environment (e.g., mobile live prototype). | Turning tiny `N` into percentages or "all users." |
| **Task performance** | Unassisted success, assisted success, failures, critical errors, and time spread. | Dropping failures and reporting speed for successes only. |
| **Subjective scales** | Standardized scale (`SEQ`, `UMUX-Lite`, `SUS`, `NASA-TLX`) plus subscale notes. | Treating SUS as `%` or hiding errors behind high scores. |
| **Evidence tier and limits** | What was verified, what was untested, and remaining uncertainties. | Citing first-click or card-sort results as end-to-end proof. |
