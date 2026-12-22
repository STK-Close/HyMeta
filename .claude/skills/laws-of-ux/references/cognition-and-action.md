# Cognition, Decision, and Action

**Scope & epistemic note:** Reviewed **November 15, 2026**. **Source summary** gives a brief conceptual overview of each Laws of UX page. **Apply**, **Boundary / misreading**, **Audit & verify**, and article syntheses are original recommendations created for this skill—never present them as experimental findings reported in the source. Evaluate every suggestion against target user, task, device, and real evidence; never infer mental states directly from behavioral telemetry.

## Contents

- [Aesthetic-Usability Effect](#aesthetic-usability-effect)
- [Choice Overload](#choice-overload)
- [Chunking](#chunking)
- [Cognitive Bias](#cognitive-bias)
- [Cognitive Load](#cognitive-load)
- [Doherty Threshold](#doherty-threshold)
- [Fitts's Law](#fittss-law)
- [Flow](#flow)
- [Goal-Gradient Effect](#goal-gradient-effect)
- [Hick's Law](#hicks-law)
- [Article: Design Principles for Reducing Cognitive Load](#article-design-principles-for-reducing-cognitive-load)
- [Article: UX Psychology: Google Search](#article-ux-psychology-google-search)

## Aesthetic-Usability Effect

- **Source summary:** Visual appeal can influence perceived ease of use and tolerance for minor issues, and can mask usability problems during evaluation.
- **Apply:** Improve visual consistency and legibility to support the primary task. Evaluate aesthetic appeal separately from task success, errors, and help requests.
- **Boundary / misreading:** Never treat attractive visuals as proof of functional quality or accessibility. Do not drop observed task failures because participants liked the design. The reverse effect also holds: modern experiments show poor usability lowers post-use perceived aesthetics ("what is usable is beautiful").
- **Audit & verify:** Ask *"Can users complete the task accurately and unassisted on a screen they rated positively?"* Log success, time, errors, and help requests for the same task, then compare separately against subjective appeal.
- **Sources:** [Laws of UX](https://lawsofux.com/aesthetic-usability-effect/); primary studies: [Kurosu & Kashimura, 1995](https://chi1995.acm.org/proceedings/shortppr/mk_bdy.htm); [Hamborg, Hülsmann & Kaspar, 2014](https://doi.org/10.1155/2014/946239); [Tuch et al., 2012](https://doi.org/10.1016/j.chb.2012.03.024).

## Choice Overload

- **Source summary:** Large option sets can impede decision-making under certain conditions; comparison, prioritization, and narrowing tools help manage that load.
- **Apply:** Make options comparable using consistent attribute order and clear criteria. Provide filters aligned to user preferences; explain why an option is recommended while keeping alternatives accessible.
- **Boundary / misreading:** Do not assume "fewer options are always better." Meta-analyses show context governs the effect: choice-set complexity, task difficulty, preference uncertainty, and decision goal all shift outcomes. Never arbitrarily trim every pricing table to three tiers.
- **Audit & verify:** Ask *"Do users know which criteria to decide by?"* Measure decision time, deferral/abandonment, choice confidence, and post-selection edits; separate novice and experienced users.
- **Sources:** [Laws of UX](https://lawsofux.com/choice-overload/); research syntheses: [Scheibehenne et al., 2010](https://doi.org/10.1086/651235); [Chernev et al., 2015](https://chernev.com/wp-content/uploads/2017/02/ChoiceOverload_JCP_2015.pdf).

## Chunking

- **Source summary:** Grouping related pieces of information into meaningful units supports scanning, relationship recognition, and comprehension.
- **Apply:** Label form sections and content groups in the user's task language. Keep heading, description, and action order consistent inside groups; separate groups by semantic relationship.
- **Boundary / misreading:** Do not split content into arbitrary groups of seven. Turning every item into a card or nesting sections deeply does not create clarity. Size each group to fit the task and content.
- **Audit & verify:** Ask *"Can users predict what they will find from each group heading?"* Measure time to target information, wrong-group detours, and comprehension errors.
- **Sources:** [Laws of UX](https://lawsofux.com/chunking/). Related concepts: Miller's Law, Working Memory, and Law of Proximity.

## Cognitive Bias

- **Source summary:** Mental shortcuts speed up decisions but also produce systematic judgment errors; awareness alone does not eliminate them.
- **Apply:** Seek observations that both support and refute design hypotheses. Write non-leading research tasks, define success criteria before viewing findings, and include diverse user groups.
- **Boundary / misreading:** Do not label every behavior with an ad-hoc bias name or claim to know a user's mental cause from a screenshot. Never weaponize bias knowledge to build fake scarcity, hidden fees, or obstructed cancellation.
- **Audit & verify:** Ask *"Were negative findings judged under the same criteria as positive ones?"* Compare observation logs against pre-defined criteria and flag disagreements across independent reviewers.
- **Sources:** [Laws of UX](https://lawsofux.com/cognitive-bias/). For deceptive-design and LLM manipulation checks, see the [dark-patterns audit protocol](hci-research-and-ai-ux.md#deceptive-design-dark-patterns-audit-protocol) ([Mathur et al., 2019](https://arxiv.org/abs/1907.07032); [Gray et al., 2024](https://doi.org/10.1145/3613904.3642436); [Shi et al., 2026](https://arxiv.org/abs/2509.10830)). Never cite books listed on the source page as read evidence without reading them.

## Cognitive Load

- **Source summary:** Understanding and executing a task consumes mental resources; distinguish effort intrinsic to the task from unnecessary presentation and interaction overhead.
- **Apply:** Keep prior choices, critical values, and task state visible where needed. Cut duplicate data entry, place guidance beside the relevant field, and support complex workflows with clear intermediate states.
- **Boundary / misreading:** Hiding copy or controls may not lower load—it can shift effort into recall and discovery cost. Do not assume visual simplification alone eliminates complex domain logic.
- **Audit & verify:** Track *"What on-screen information is the user forced to carry in memory?"* Evaluate backtracking, field corrections, help usage, task completion, and post-task perceived effort together.
- **Sources:** [Laws of UX](https://lawsofux.com/cognitive-load/) and [Article: Design Principles for Reducing Cognitive Load](#article-design-principles-for-reducing-cognitive-load).

## Doherty Threshold

- **Source summary:** Associates interaction responses under roughly 400 ms with sustained attention and productivity, and recommends feedback during waits.
- **Apply:** Acknowledge input rapidly and clearly; prevent accidental duplicate triggers of the same action. For longer operations, show real status or stages plus cancel and retry controls where appropriate.
- **Boundary / misreading:** Never treat 400 ms as a universal quality threshold or modern web performance standard. Do not conflate initial acknowledgment with real completion. Do not blindly apply the source page's artificial-delay or accuracy-agnostic progress suggestions; never show fake percentages for unmeasurable waits.
- **Audit & verify:** Ask *"Can users distinguish input received, in progress, and completed?"* Measure time to first feedback and actual completion separately; log p50/p95, network/device conditions, repeat clicks, and abandonment.
- **Sources:** [Laws of UX](https://lawsofux.com/doherty-threshold/). Progress-bar pacing and perceived wait: [Harrison, Yeo & Hudson, 2010](https://doi.org/10.1145/1753326.1753556); [Harrison et al., 2012](https://doi.org/10.4018/978-1-4666-1628-8.ch016). Never generalize historical system-response observations to a live product without measuring it.

## Fitts's Law

- **Source summary:** Time to reach a target relates to its distance and size, calling for adequate hit area, spacing, and reachable placement.
- **Apply:** Inspect the visible icon and actual hit target separately; enlarge interactive bounds where needed. Place co-used actions within easy reach while separating destructive actions (such as delete) against accidental hits.
- **Boundary / misreading:** Never derive fixed universal millisecond or pixel cutoffs from the formula. Small touch targets deviate from classical Fitts: **FFitts Law** (Bi, Li & Zhai, 2013) shows fingertips carry an absolute precision floor independent of the speed-accuracy trade-off, and model fit differs further for children (Woodward et al., 2020). Enlarging hit area does not make tiny text readable. Do not treat mouse, touch, keyboard, and assistive-technology results as interchangeable; apply accessibility criteria separately.
- **Audit & verify:** Ask *"Is the entire target interactive, and are adjacent controls triggered by mistake?"* Measure accurate selection, errors, corrections, and acquisition time across input modalities.
- **Sources:** [Laws of UX](https://lawsofux.com/fittss-law/); primary studies: [Fitts, 1954](https://doi.org/10.1037/h0055392); [MacKenzie, 1992](https://doi.org/10.1207/s15327051hci0701_3); [Bi, Li & Zhai, 2013 (FFitts)](https://doi.org/10.1145/2470654.2466180); [Woodward et al., 2020](https://doi.org/10.1145/3399715.3399844).

## Flow

- **Source summary:** Balance between task challenge and user skill, a sense of control, and relevant feedback can support deep focus.
- **Apply:** Reduce unrelated modals and notifications during critical tasks; prevent input and progress loss. Provide contextual guidance for novices and discoverable shortcuts for experienced users.
- **Boundary / misreading:** Never treat long session duration as proof of good UX or flow. Never hinder exiting; preserve pause, save, and leave paths. Not every workflow benefits from gamification.
- **Audit & verify:** Observe *"Which task-irrelevant interruptions break context?"* Record interruptions, context recovery, and progress loss; interpret alongside task success and user self-reports.
- **Sources:** [Laws of UX](https://lawsofux.com/flow/). Never diagnose subjective flow from interaction telemetry alone.

## Goal-Gradient Effect

- **Source summary:** Perceived proximity to a goal can increase effort; visible progress can support persistence in some tasks.
- **Apply:** Show completed and remaining work accurately according to real task structure. Preserve user effort in resume flows and mark pre-completed steps transparently.
- **Boundary / misreading:** Never understate remaining work or introduce surprise requirements near the end. Transparent bonus stamps on a loyalty card do not justify fake software progress percentages. Loyalty-program findings do not guarantee identical gains in every onboarding flow.
- **Audit & verify:** Ask step by step: *"Does the progress indicator match real remaining work?"* Measure abandonment, completion, resume success, and error rate; confirm higher speed does not degrade accuracy.
- **Sources:** [Laws of UX](https://lawsofux.com/goal-gradient-effect/); directly linked study: [Kivetz, Urminsky & Zheng, 2006](https://home.uchicago.edu/ourminsky/Goal-Gradient_Illusionary_Goal_Progress.pdf).

## Hick's Law

- **Source summary:** The number and complexity of options can influence decision time; simplifying time-critical choices cleanly can help.
- **Apply:** Identify each step's core decision; present related options in meaningful, comparable groups. Introduce learnable features at the point of need without hiding option availability.
- **Boundary / misreading:** Do not convert a laboratory choice-reaction relationship into a universal menu-timing formula. **Cockburn, Gutwin & Greenberg (2007)** show novices perform **visual search** rather than logarithmic Hick-Hyman selection in menus, with Hick-Hyman decision time emerging only as layouts are learned. Hiding options can raise search and recall costs. Do not break apart learned tasks or essential comparisons solely to shrink item count.
- **Audit & verify:** Ask *"Is the bottleneck option count, or ambiguous labels and decision criteria?"* Measure correct first choice, decision time, backtracking, and end-to-end task completion.
- **Sources:** [Laws of UX](https://lawsofux.com/hicks-law/); primary studies: [Hick, 1952](https://journals.sagepub.com/doi/10.1080/17470215208416600); [Cockburn, Gutwin & Greenberg, 2007](https://doi.org/10.1145/1240624.1240723); [Bailly, Lecolinet & Nigay, 2016](https://doi.org/10.1145/3002171).

## Article: Design Principles for Reducing Cognitive Load

- **Source summary:** Discusses eliminating unnecessary elements, familiar patterns, editable defaults, reusing prior information, legibility, and descriptive icon labels.
- **Apply & verify:** Apply per task—write the user's goal first, then justify every control and data item against it. Before removing an option, confirm discoverability and comparability remain intact. Never rely on designer familiarity for icon meaning; add visible text labels when needed. Measure whether re-entry and recall demands drop on real tasks, judging success by accurate comprehension and task completion rather than sparser screens. Treat the article's product and icon examples as historical context, not universal or current behavioral proof.
- **Source:** [Design Principles for Reducing Cognitive Load, 2015](https://lawsofux.com/articles/2015/design-principles-for-reducing-cognitive-load/).

## Article: UX Psychology: Google Search

- **Source summary:** Analyzes focusing entry on search, lowering input effort with query predictions, presenting filters in results context, and keeping the query visible.
- **Apply & verify:** Use this pattern for task continuity—preserve query visibility, active filters, and editing controls on results screens. Structure results with consistent attribute order and clear grouping, surfacing secondary options where relevant. Measure input-effort savings alongside wrong-suggestion, discovery, and backtracking costs. Treat the article's Google screenshots as historical examples, not verified current behavior. When explaining framed content groups, distinguish Common Region from Uniform Connectedness rather than mechanically repeating article labels.
- **Source:** [UX Psychology: Google Search, 2020](https://lawsofux.com/articles/2020/ux-psychology-google-search/).
