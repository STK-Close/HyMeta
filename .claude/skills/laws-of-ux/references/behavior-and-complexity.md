# Behavior, Memory, and Complexity

**Scope & epistemic note:** Covers 10 Laws of UX principles and 2 long-form articles (reviewed **November 15, 2026**). **Source summary** briefly states the source idea; **Apply**, **Boundary / misreading**, **Audit & verify**, and article syntheses are original design syntheses for this skill. Treat them as hypotheses to validate—never as proven performance or conversion guarantees.

## Contents

1. [Pareto Principle](#pareto-principle)
2. [Parkinson's Law](#parkinsons-law)
3. [Peak-End Rule](#peak-end-rule)
4. [Postel's Law](#postels-law)
5. [Selective Attention](#selective-attention)
6. [Serial Position Effect](#serial-position-effect)
7. [Tesler's Law](#teslers-law)
8. [Von Restorff Effect](#von-restorff-effect)
9. [Working Memory](#working-memory)
10. [Zeigarnik Effect](#zeigarnik-effect)
11. [Article: Peak-End Rule](#article-peak-end-rule)
12. [Article: Tesler's Law](#article-teslers-law)

## Pareto Principle

- **Source summary:** Contributions to outcomes can be uneven; a small set of issues or functions may account for most observed impact.
- **Apply:** Rank tasks, support tickets, and defects by real user impact; select top contributors via measurement. Separately prioritize low-frequency defects that cause data loss, access barriers, or unrecoverable failure.
- **Boundary / misreading:** 80/20 is neither a fixed ratio nor a substitute for data. Investing only in high-frequency majority paths can leave critical minority needs invisible; the NN/g source explicitly notes there is no ratio guarantee and warns against majority-only focus.
- **Audit & verify:** Ask *"Which defects drive most failures, and which severe issues vanish in frequency counts?"* Measure failed tasks, impact weight, and cumulative share by category and user segment; compare task success after fixes.
- **Sources:** [Laws of UX](https://lawsofux.com/pareto-principle/); [NN/g: Pareto Principle](https://www.nngroup.com/articles/pareto-principle/).

## Parkinson's Law

- **Source summary:** Draws from the adage that work expands to fill allotted time to argue for cutting avoidable task duration.
- **Apply:** Stop re-asking for known information; keep autofill transparent and editable. On multi-step flows, show scope, required inputs, and remaining steps up front and remove needless stages.
- **Boundary / misreading:** Originated as a satirical management essay—never treat it as a universal empirical UX law. Never build fake countdowns, overly short timeouts, or pressure flows; never trade away comprehension or accuracy for speed.
- **Audit & verify:** Ask *"Is this task slow due to essential work or UI-added repetition?"* Measure median and p90 duration alongside correction count and task success; confirm speed gains do not increase errors.
- **Sources:** [Laws of UX](https://lawsofux.com/parkinsons-law/).

## Peak-End Rule

- **Source summary:** Retrospective evaluations of an experience often weigh intense moments (peaks) and the ending disproportionately.
- **Apply:** Clarify state, outcome, and recovery options at critical confirmations, errors, and waits. On completion screens, state what happened, confirm record status, and offer a relevant next step.
- **Boundary / misreading:** A strong ending does not erase earlier harm or broken trust; do not neglect middle steps. Keep remembered evaluation separate from in-moment task success, and never present historical product examples as current behavior.
- **Audit & verify:** Ask *"Where is uncertainty highest, and what does the user know upon leaving?"* Log in-task friction separately from retrospective ratings; measure abandonment, error recovery, and outcome comprehension.
- **Sources:** [Laws of UX](https://lawsofux.com/peak-end-rule/); [Do, Rupert & Wolford, 2008 (open abstract)](https://link.springer.com/article/10.3758/PBR.15.1.96); interactive task sequences: [Cockburn, Quinn & Gutwin, 2015](https://doi.org/10.1145/2702123.2702139).

## Postel's Law

- **Source summary:** Recommends tolerating unambiguous input variations while keeping outputs consistent, with clear boundaries and feedback.
- **Apply:** Accept meaning-preserving format variance (such as spaces in phone numbers) and normalize using documented rules. Never silently guess ambiguous dates or amounts; show expected format and correction guidance beside the field.
- **Boundary / misreading:** Usability tolerance never replaces server validation or authorization checks. Never silently alter passwords. RFC 9413 documents long-term harm from unconditionally accepting malformed or ambiguous inputs—do not equate UX input flexibility with unbounded protocol leniency.
- **Audit & verify:** Ask *"Does normalization preserve meaning, and which transformations should users notice?"* Build an accept/reject matrix covering valid variations, locale formats, boundary values, and invalid inputs; measure false rejections and false acceptances separately.
- **Sources:** [Laws of UX](https://lawsofux.com/postels-law/); [IAB — RFC 9413](https://www.rfc-editor.org/rfc/rfc9413.html); [Design with Difficult Data](https://alistapart.com/article/design-with-difficult-data/).

## Selective Attention

- **Source summary:** People attend to only part of the available stimuli, primarily cues linked to their active goal.
- **Apply:** Place action outcomes near the user's working area and limit simultaneous competing state updates. Separate task-critical information from ad-like styling, and pair visual updates with textual and assistive-technology feedback.
- **Boundary / misreading:** Brighter color or motion does not guarantee noticeability. Critical notices styled like ads get ignored, while persistent motion distracts. Never assume users read every toast notification.
- **Audit & verify:** Ask *"Does a task-focused user notice this change?"* Measure state-change detection rate, reaction time, and redundant repeat clicks during active tasks; audit outcome comprehension separately with keyboard and screen-reader users.
- **Sources:** [Laws of UX](https://lawsofux.com/selective-attention/); [NN/g: Change Blindness](https://www.nngroup.com/articles/change-blindness-definition/); [NN/g: Banner Blindness](https://www.nngroup.com/articles/banner-blindness-old-and-new-findings/); boundedly optimal attention and reading models: [Oulasvirta, Jokinen & Howes, 2022](https://doi.org/10.1145/3491102.3517739) and [Bai et al., 2026](https://arxiv.org/abs/2603.06006).

## Serial Position Effect

- **Source summary:** Items at the start and end of a sequence are often recalled more easily than items in the middle.
- **Apply:** Consider placing high-priority items at salient sequence positions while preserving semantic order and user task flow. Provide grouping and search for long lists; never rely on position alone to keep essential items accessible.
- **Boundary / misreading:** Recall is not the same as findability or accurate selection. Do not enforce a blanket "primary action must be on the right/end" rule—reading direction, platform conventions, and task order frequently take precedence.
- **Audit & verify:** Ask *"Does this order support the task, and are essential middle items overlooked?"* Measure first-choice accuracy, find time, and mis-selections; test delayed recall separately only if memorability matters to the task.
- **Sources:** [Laws of UX](https://lawsofux.com/serial-position-effect/).

## Tesler's Law

- **Source summary:** Irreducible task complexity cannot vanish completely; design determines how much is borne by the user versus the system.
- **Apply:** Avoid re-requesting data the system already knows; reduce repetitive effort through sensible defaults and automation. Keep automated outputs visible and editable, with undo or correction paths for wrong inferences.
- **Boundary / misreading:** Hiding fields does not remove complexity. Never strip essential pricing, terms, controls, or recovery paths in the name of simplicity. Treat this heuristic as a design trade-off lens, not a physical conservation law.
- **Audit & verify:** Ask *"Is the user performing this step solely because the system did not handle it?"* Measure manual steps and re-entry alongside automation errors, correction time, and task success.
- **Sources:** [Laws of UX](https://lawsofux.com/teslers-law/); [Tesler's Law article](https://lawsofux.com/articles/2024/teslers-law/).

## Von Restorff Effect

- **Source summary:** Among similar elements, the visually distinctive item is more likely to be remembered.
- **Apply:** Apply restrained emphasis to critical information or actions and establish clear priority among competing accents. Reinforce color distinction with text, shape, or icons; never make motion mandatory to convey meaning.
- **Boundary / misreading:** Highlighting everything erases distinction, and ad-like emphasis triggers banner blindness. Memorability does not guarantee usability or conversion; account for motion sensitivity.
- **Audit & verify:** Ask *"Does the critical action separate cleanly, and how many other elements compete with identical emphasis?"* Measure action-find time and misclick rate; confirm meaning persists under reduced color differentiation and disabled motion.
- **Sources:** [Laws of UX](https://lawsofux.com/von-restorff-effect/).

## Working Memory

- **Source summary:** A limited-capacity system that temporarily holds and processes information required for the active task.
- **Apply:** Keep comparable prices, attributes, and terms in the same view so users avoid mental comparison. Preserve prior choices and progress, surfacing needed context at the decision point.
- **Boundary / misreading:** Never treat the source page's 4-7 chunks or 20-30 seconds figures as exact universal limits across people and tasks, and never turn them into menu, card, or field quotas. Separate visible on-screen information from information users must recall.
- **Audit & verify:** Ask *"What must the user recall from a prior screen to make this decision?"* Measure backtracking, memory-driven errors, and post-interruption resumption; verify how task success shifts when required context stays visible.
- **Sources:** [Laws of UX](https://lawsofux.com/working-memory/); [NN/g: Working Memory and External Memory](https://www.nngroup.com/articles/working-memory-external-memory/); [Oberauer, 2019 (memory and attention review)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6688548/).

## Zeigarnik Effect

- **Source summary:** Links the idea that unfinished tasks may be remembered better to interface progress indicators.
- **Apply:** Persist drafts and resume position; display true completion state and remaining work honestly. Keep resume prompts and notifications under user control so pausing and returning stays safe.
- **Boundary / misreading:** Never turn the source page's artificial-progress suggestion into fake percentages or coercive pressure. **Ghibellini & Meier (2025)** find no general Zeigarnik memory advantage in their meta-analysis and separate it from the Ovsiankina effect (the tendency to resume interrupted tasks). Never claim Zeigarnik as a universal law or guaranteed completion lift.
- **Audit & verify:** Ask *"Is progress accurate, and can users resume from the exact spot without losing data?"* Measure resume success, re-entry need, abandonment, and notification dismissals together; keep recall distinct from task continuation.
- **Sources:** [Laws of UX](https://lawsofux.com/zeigarnik-effect/); [Ghibellini & Meier, 2025 (meta-analysis)](https://www.nature.com/articles/s41599-025-05000-w).

## Article: Peak-End Rule

- **Source summary:** Examines mapping intense moments and endings across a user journey to identify high-leverage UX improvements.
- **Apply & verify:** Do not restrict peak analysis to success screens; map user, scenario, expectation, stage, action, emotion, and friction in a research-backed journey table. Assign an improvement opportunity, owner, and metric to each intense moment, marking unverified emotions as assumptions. Pair failure endings with actionable recovery rather than replacing fixes with humor. Separate in-moment task success, ending comprehension, and remembered evaluation. Treat the article's Mailchimp and Uber screens as 2019 examples—never cite them as current features or performance proof. Show real system state and concrete next steps during delays instead of masking waits with playful animation, and validate improvements through task observation.
- **Source:** [Peak-End Rule, 2020](https://lawsofux.com/articles/2020/peak-end-rule/).

## Article: Tesler's Law

- **Source summary:** Explores shifting irreducible complexity from users to systems through sensible defaults, progressive disclosure, and automation.
- **Apply & verify:** Identify required user decisions first, then isolate repetitive work the system can absorb. Design accuracy, editability, and error rollback alongside autofill and recommendations. Never equate greater complexity with greater capability. Keep advanced options findable under progressive disclosure without hiding decision-critical pricing or limits. Deliver guidance at the point of need rather than assuming upfront manual reading, and handle ambiguous intent and bad outputs in natural-language interfaces as well. Treat the article's Gmail, Stripe, and Mixpanel examples (2023) and Amazon Go image (2019) as historical context, not current verification. Never ship hover-only historical patterns without keyboard and touch equivalents, and preserve user control even as system workload grows.
- **Source:** [Tesler's Law, 2024](https://lawsofux.com/articles/2024/teslers-law/).
