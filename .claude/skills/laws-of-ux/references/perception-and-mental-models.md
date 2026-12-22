# Perception, Mental Models, and Simplicity

**Scope & epistemic note:** Reviewed **November 15, 2026**. **Source summary** briefly describes each source page. **Apply**, **Boundary / misreading**, **Audit & verify**, and article syntheses are original application guidance created for this skill—never present them as experiments reported in the source or mandatory standards. Evaluate principles against target user, task, and context.

## Contents

- [Jakob's Law](#jakobs-law)
- [Law of Common Region](#law-of-common-region)
- [Law of Proximity](#law-of-proximity)
- [Law of Pragnanz](#law-of-pragnanz)
- [Law of Similarity](#law-of-similarity)
- [Law of Uniform Connectedness](#law-of-uniform-connectedness)
- [Mental Model](#mental-model)
- [Miller's Law](#millers-law)
- [Occam's Razor](#occams-razor)
- [Paradox of the Active User](#paradox-of-the-active-user)
- [Article: Familiar vs Novel](#article-familiar-vs-novel)
- [Article: Onboarding for Active Users](#article-onboarding-for-active-users)
- [Article: Designing with Occam's Razor](#article-designing-with-occams-razor)
- [Article: The Psychology of Design](#article-the-psychology-of-design)

## Jakob's Law

- **Source summary:** Users transfer behavioral expectations formed on familiar systems to similar products.
- **Apply:** Match navigation, back behavior, search, and form controls to target-platform conventions; preserve control meaning when visual styling changes. For novel interactions, state the expected task gain and learning cost; consider previews or phased transitions for major shifts.
- **Boundary / misreading:** Novelty is not forbidden. Familiarity depends on the target audience; this principle does not justify copying a competitor's mistakes or preserving legacy versions unconditionally.
- **Audit & verify:** Ask *"Do users predict a control's outcome accurately before using it?"* Evaluate novice and experienced users separately; compare first-action accuracy, task success, and backtracking errors.
- **Sources:** [Jakob's Law](https://lawsofux.com/jakobs-law/); [Familiar vs Novel](https://lawsofux.com/articles/2024/familiar-vs-novel/).

## Law of Common Region

- **Source summary:** Elements enclosed within a shared boundary or background tend to be perceived as a related group.
- **Apply:** Keep each record's title, data, and actions inside one conceptual container; do not place separate records' actions in an ambiguous shared area. Try whitespace and headings first; add borders or shared fills only if grouping stays unclear.
- **Boundary / misreading:** Excessive nested boxes add clutter. A visual container does not create programmatic grouping—verify headings, lists, fieldsets, and accessible names separately. Do not attribute all Gestalt principles to a single era; Common Region was formalized in later work.
- **Audit & verify:** Ask *"Is it unmistakable which action affects which record?"* Compare data-action mismatch rates across viewport widths and long content.
- **Sources:** [Law of Common Region](https://lawsofux.com/law-of-common-region/); [Palmer, 1992](https://doi.org/10.1016/0010-0285(92)90014-s); [Wagemans et al., 2012](https://doi.org/10.1037/a0029333); [NN/g: Common Region](https://www.nngroup.com/articles/common-region/) (also covers border overuse; do not cite as an original experimental study).

## Law of Proximity

- **Source summary:** Closely spaced elements tend to be perceived as sharing function or meaning.
- **Apply:** Position each label, field, help text, and error message together, with inter-group spacing clearly wider than intra-group spacing. Verify across mobile breakpoints, long translations, and zoom that items never group visually with the wrong neighbor.
- **Boundary / misreading:** Never derive universal pixel spacing or fixed ratios from this principle. Never crowd interactive targets just to increase proximity. Spacing supports visual grouping only; it does not establish label association or reading order on its own.
- **Audit & verify:** Ask *"Could a helper or error line be misread as belonging to the field above or below?"* Measure error-location time and wrong-field edits with realistic content.
- **Sources:** [Law of Proximity](https://lawsofux.com/law-of-proximity/); [Wagemans et al., 2012](https://doi.org/10.1037/a0029333).

## Law of Pragnanz

- **Source summary:** Complex or ambiguous visuals tend to be interpreted as the simplest, most orderly coherent form.
- **Apply:** Build primary structure through consistent alignment, clear silhouettes, and distinct typographic levels. Strip ornament that adds no hierarchy, state cue, or task value; explain complex relationships with explicit labels.
- **Boundary / misreading:** Perceptual simplicity does not mean hiding required information or forcing every screen to be sparse. Judge dense expert interfaces by task requirements; never substitute aesthetic minimalism for task success.
- **Audit & verify:** Ask *"Are the main task and section structure clear at a glance?"* Evaluate brief-glance section recognition alongside real task completion rates.
- **Sources:** [Law of Prägnanz](https://lawsofux.com/law-of-pr%C3%A4gnanz/); [Wagemans et al., 2012](https://doi.org/10.1037/a0029333).

## Law of Similarity

- **Source summary:** Similar color, shape, size, or motion makes separate elements appear related.
- **Apply:** Render identical functions with identical component and state styling; never style static labels like clickable links. Distinguish selected, error, and success states with text, icons, or shape alongside color, preserving design-system semantics.
- **Boundary / misreading:** Shared appearance is not proof of shared behavior. Color must never be the sole carrier of meaning—verify this separately against accessibility standards.
- **Audit & verify:** Ask *"Can users accurately tell which items are interactive and which is selected?"* Audit clickability and state-recognition errors, keyboard usability, and sufficiency of non-color cues.
- **Sources:** [Law of Similarity](https://lawsofux.com/law-of-similarity/); [Wagemans et al., 2012](https://doi.org/10.1037/a0029333).

## Law of Uniform Connectedness

- **Source summary:** Visually connected elements tend to be perceived as more related than unconnected elements.
- **Apply:** Add lines or arrows in steppers and flow diagrams only for genuine relationships; clarify whether direction signals sequence, causation, or dependency. Provide accessible equivalents via labeled sequences, lists, or tables, aligning endpoints unambiguously to their items.
- **Boundary / misreading:** Do not use decorative arrows that imply mandatory order or data flow. Shared borders overlap with Common Region—do not double-count one issue as two separate defects. Lines alone do not convey relationships to screen readers.
- **Audit & verify:** Ask *"Can users explain what each connector means?"* Compare direction and dependency comprehension across visual and textual representations.
- **Sources:** [Law of Uniform Connectedness](https://lawsofux.com/law-of-uniform-connectedness/); [Palmer & Rock, 1994](https://doi.org/10.3758/bf03200760); [Wagemans et al., 2012](https://doi.org/10.1037/a0029333).

## Mental Model

- **Source summary:** Users apply their beliefs about how a system works to predict unfamiliar situations and select actions.
- **Apply:** Probe what users expect before acting; match system terminology to user task language. Surface invisible states—autosave, sync, draft, sharing, publishing—through explicit status copy.
- **Boundary / misreading:** The designer's model is not the user's model, and different user groups hold different expectations for the same product. Never present assumed personas as research evidence. When mismatch persists, fix the system and copy rather than reinforcing a broken model.
- **Audit & verify:** Ask *"Do users confuse saving with publishing, or back navigation with moving up a hierarchy?"* Record expectation-outcome mismatches in think-aloud sessions; use card sorting and tree testing for information architecture.
- **Sources:** [Mental Model](https://lawsofux.com/mental-model/); [NN/g: Mental Models](https://www.nngroup.com/articles/mental-models/); affordance and bounded rationality: [Liao & Holz, 2025](https://doi.org/10.1145/3708359.3712114).

## Miller's Law

- **Source summary:** Explicitly warns against turning 7±2 into an arbitrary UI cap, stressing meaningful chunking, prior knowledge, and context instead.
- **Apply:** Keep comparison data visible; never ask users to memorize information from a previous screen. Group fields semantically, setting menu and step counts from user tasks and findability tests.
- **Boundary / misreading:** Never enforce hard quotas of seven menu items, five screen items, or four items citing modern memory research. Scanning visible options, immediate recall, and absolute judgment are distinct processes; Cowan's 3-5 meaningful chunks under constrained conditions is not a universal UI limit either.
- **Audit & verify:** Ask *"Can users finish the task without relying on recall?"* Measure cross-screen backtracking, comparison errors, and memory-driven mistakes.
- **Sources:** [Miller's Law](https://lawsofux.com/millers-law/); [Miller, 1956 (original paper)](https://psychclassics.yorku.ca/Miller/); [Cowan, 2010 (author abstract)](https://pubmed.ncbi.nlm.nih.gov/20445769/).

## Occam's Razor

- **Source summary:** Among equally adequate explanations, fewer assumptions are preferred; the source adapts this to cutting unnecessary UI complexity while preserving function.
- **Apply:** Justify every field, step, and control by task contribution; compare equivalent alternatives on user effort and error risk. Before removing an element, confirm its information, control, or error-recovery role remains covered.
- **Boundary / misreading:** Fewest screens, clicks, or lines of code is not automatically better UX. Hidden navigation, stripped labels, and unexplained defaults can shift complexity onto users.
- **Audit & verify:** Ask *"Did simplification hurt findability or error recovery?"* Compare task success and total completion time; never use click count alone as a success metric.
- **Sources:** [Occam's Razor](https://lawsofux.com/occams-razor/); [Designing with Occam's Razor](https://lawsofux.com/articles/2017/designing-with-occams-razor/).

## Paradox of the Active User

- **Source summary:** People tend to start doing the task immediately rather than reading documentation up front.
- **Apply:** Give immediate access to the first value-producing task; move guidance into the relevant action context and keep it skippable. Provide re-findable help, sample data, and safe experimentation so users who skip initial tours remain supported.
- **Boundary / misreading:** "Nobody ever reads" is not a universal rule. Never hide critical permissions or action consequences, and never rely on hover-only tooltips as the sole help channel.
- **Audit & verify:** Ask *"Can a tour-skipper complete the core task and re-find help later?"* Measure time to first task success, activation, help findability, and error recovery.
- **Sources:** [Paradox of the Active User](https://lawsofux.com/paradox-of-the-active-user/); [Onboarding for Active Users](https://lawsofux.com/articles/2024/onboarding-for-active-users/).

## Article: Familiar vs Novel

- **Source summary:** Leaves room for novelty when pursuing differentiation, new technology, or delight, while requiring audience research.
- **Apply & verify:** Document task gain, expected learning cost, accessible equivalent, and acceptance criteria for every non-standard interaction. Prioritize accuracy and fast learning in transactional dashboards versus exploration in experiential showcases, verifying core navigation and accessibility in both. Never treat differentiation from competitors as user value on its own. Test familiar and novel variants on the same task, measuring first-use cost separately from repeat-use gain. Treat named products in the article as historical examples; re-verify before making current-feature claims.
- **Source:** [Familiar vs Novel, 2024](https://lawsofux.com/articles/2024/familiar-vs-novel/).

## Article: Onboarding for Active Users

- **Source summary:** Illustrates contextual hints, progressive learning, and re-openable getting-started surfaces.
- **Apply & verify:** Identify the first real task first and defer non-essential education to the step where it applies. Support skipping, dismissing, and re-finding guidance, and define separate acceptance criteria for first-time users, experienced users, and tour-skippers. Never make tutorial completion rate the sole goal—measure first real task success, error recovery, and retention on return visits. Keep tooltips accessible via keyboard and touch, keep permanently needed information visible, and make help findable on demand instead of forcing a uniform linear sequence.
- **Source:** [Onboarding for Active Users, 2024](https://lawsofux.com/articles/2024/onboarding-for-active-users/).

## Article: Designing with Occam's Razor

- **Source summary:** Recommends starting from the simplest adequate solution and introducing complexity only when concrete need emerges.
- **Apply & verify:** Require a task rationale for both additions and removals. Redesign whenever visual simplicity undermines behavior predictability or reversibility. Compare alternatives on identical tasks, data, and user segments. In critiques, check what need each element serves and whether a simpler equivalent exists; never accept "looks cleaner" as an acceptance criterion. Re-verify findability, critical state clarity, and error recovery after simplification, separating visual clutter removal from stripping needed explanation.
- **Source:** [Designing with Occam's Razor, 2017](https://lawsofux.com/articles/2017/designing-with-occams-razor/).

## Article: The Psychology of Design

- **Source summary:** Links design to psychology through Hick's, Miller's, and Jakob's laws while stressing that psychology never replaces user research and requires ethical judgment.
- **Apply & verify:** Ground every recommendation in a real user goal and measure task success across readable grouping, progressive disclosure, and familiar conventions. During redesigns, assess disruption to learned habits; never cite product anecdotes alone as causal proof. Weigh accurate user outcomes, freedom of choice, and experience quality together—never equate engagement lift, "more addictive" loops, or longer sessions with good UX. Keep cited product examples in historical context and re-test takeaways on the target interface.
- **Source:** [The Psychology of Design, 2018](https://lawsofux.com/articles/2018/the-psychology-of-design/).
