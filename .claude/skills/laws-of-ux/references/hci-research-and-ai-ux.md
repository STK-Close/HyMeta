# Modern HCI Research, Dark Patterns, and AI/Agent UX

**Scope and evidence note:** This module extends the classical 30 Laws of UX framework with peer-reviewed HCI research (CHI, CSCW, UIST, TOCHI, *Psychological Bulletin*) and 2024–2026 arXiv (`cs.HC`, `cs.SE`) studies. Preprints (arXiv) and peer-reviewed publications are explicitly distinguished; small-sample pilot findings are never presented as general laws. Verified access levels for every citation are tracked in the [source registry](sources-and-evidence.md#extended-hci-and-arxiv-research-registry).

## Contents

1. [Modern HCI Limits on Classical Laws](#modern-hci-limits-on-classical-laws)
2. [Deceptive Design (Dark Patterns) Audit Protocol](#deceptive-design-dark-patterns-audit-protocol)
3. [Human-AI and Autonomous Agent Interfaces](#human-ai-and-autonomous-agent-interfaces)
4. [Blind Spots of LLM-Assisted UX Auditing](#blind-spots-of-llm-assisted-ux-auditing)

## Modern HCI Limits on Classical Laws

### FFitts Law for Touch Targets
Classical Fitts's Law models mouse and stylus pointing well, but underestimates error rates on small finger-touch targets. **Bi, Li, and Zhai (CHI 2013)** demonstrated that beyond the speed–accuracy trade-off, finger input carries an independent **absolute touch precision floor** (the dual-distribution / FFitts model). **Woodward et al. (AVI 2020)** further reported that for children aged 5–10 (`N=54`), the classical Fitts model using nominal target width fit better than FFitts.

- **Audit rule:** On mobile and touch interfaces, never shrink a target on the assumption that "the travel distance is short, so it is fine"—fingertip ambiguity enforces a fixed lower bound. Test touch accuracy on physical devices separately for children, older adults, and users in motion.

### Visual Search vs. Hick-Hyman in Menus
**Cockburn, Gutwin, and Greenberg (CHI 2007)** showed that menu performance does not follow a single Hick-Hyman logarithm: for novice users, time is dominated by **visual search** (which can scale linearly with the number of options), whereas Hick-Hyman decision time emerges only as users learn the layout and combines with Fitts pointing time. **Bailly, Lecolinet, and Nigay (2016)** classify the visual menu design space and evaluation criteria around this distinction.

- **Audit rule:** In an unlearned menu or settings screen, do not judge complexity by item count alone; even a short list becomes slow when scannability breaks down (meaningful grouping, alphabetical or task-logical order, consistent placement). Dynamically reordering frequently used items can disrupt expert users' spatial memory.

### Reverse Aesthetic-Usability Effect
The claim that "what looks attractive is perceived as more usable" is not one-directional. **Hamborg, Hülsmann, and Kaspar (2014)** (`N=88`, 2×2 mobile prototype experiment) found that after four tasks, aesthetics did not increase perceived usability, whereas **actual usability problems reduced perceived aesthetics** ("what is usable is beautiful"). **Tuch et al. (2012)** similarly examined the interplay between usability, aesthetics, and affect.

- **Audit rule:** Never prescribe visual polish as a remedy to mask a broken task flow. Post-use aesthetic perception erodes rapidly under task friction and error states.

### Primary Framework for Gestalt Grouping and Accessibility Separation
**Wagemans et al. (2012)** synthesize a century of Gestalt research, distinguishing classical grouping principles (Proximity, Similarity, Good Continuation, Closure) from newer principles (**Palmer, 1992** Common Region; **Palmer and Rock, 1994** Uniform Connectedness).

- **Audit rule:** Containers and connecting lines are perceptually strong, but excessive boxes or lines add visual noise and do not by themselves establish semantic relationships; audit DOM structure, heading hierarchy, and accessible naming separately.

### Peak-End in Interactive Tasks and Perceived Waiting Time
**Cockburn, Quinn, and Gutwin (CHI 2015)** showed that across two five-page interactive sequences with identical objective total workload (25 sliders total), altering only the peak or ending distribution shifted user preference substantially. **Harrison, Yeo, and Hudson (CHI 2010; 2012)** demonstrated that progress-bar pacing and visual rhythm can alter perceived wait duration.

- **Audit rule:** Do not pile high-effort or error-prone steps at the end of a flow; protect error recovery and completion clarity. Use transparent pacing and stage feedback during waits, but never fabricate progress percentages or inject artificial delays that contradict actual system state.

### Computational Rationality
**Oulasvirta, Jokinen, and Howes (CHI 2022)** explain user behavior not as violations of fixed laws, but as **boundedly optimal adaptation** under cognitive limits, device design, and the task environment. **Liao and Holz (IUI 2025)** model affordance perception as a decision process driven by feature recognition, feasible action trajectories, and confidence of success; **Bai, Jin, Zhao, and Oulasvirta (2026, arXiv:2603.06006, preprint)** explain eye-fixation and skipping behavior during reading as a trade-off between comprehension gain and cognitive/time cost.

- **Audit rule:** When users act "wrong" or appear "lazy," inspect the interface's cost structure first. If visual cues are weak or verification costs are high, skipping content or accepting defaults is a rational adaptation.

## Deceptive Design (Dark Patterns) Audit Protocol

When Laws of UX principles are weaponized under the guise of persuasion against user interests, they become deceptive design. Screen signup, pricing, subscription, consent, and conversational flows against the research frameworks below in every audit.

### Web and Commercial Interface Taxonomy
**Mathur et al. (CSCW 2019, arXiv:1907.07032)** (~11k shopping websites, 1,818 instances) organize dark patterns into **7 categories / 15 types** evaluated across five attributes: **Asymmetric**, **Covert**, **Deceptive**, **Hides Information**, and **Restrictive**. **Gray, Santos, Bielova, and Mildner (CHI 2024)** unify 10 academic and regulatory taxonomies into a shared 3-tier ontology (64 types).

| Category (Mathur 2019) | Typical interface symptom | Audit question |
| --- | --- | --- |
| Sneaking | Unsolicited basket additions, hidden fees at checkout, subscriptions disguised as one-time purchases | Are total cost and recurring charges explicit at the point of decision? |
| Urgency | Fake countdown timers, vague "offer expiring soon" warnings | Is the deadline real, verifiable, and relevant to the user's task? |
| Misdirection | Confirmshaming opt-out copy, visual-weight manipulation, trick questions, pre-selected higher-tier plans | Do accept and decline paths have equivalent clarity and effort? |
| Social Proof | Unsourced live activity notifications or unverified testimonials | Is social proof backed by verifiable data rather than fabricated signals? |
| Scarcity | Artificial "only X left" or "high demand" pressure badges | Do stock and demand indicators reflect real inventory? |
| Obstruction | One-click signup paired with multi-step or phone-only cancellation | Is the cost of exiting or canceling proportionate to the cost of signing up? |
| Forced Action | Requiring unnecessary account creation or data sharing to complete a task | Can the core task be completed without unrelated registration or data disclosure? |

### Intersection of Accessibility and Deceptive Design
**Pellkvist, Seaborn, and Kojima (2026, arXiv:2604.15338, preprint)** show that deceptive patterns disproportionately harm blind and low-vision users, older adults, and users with lower digital literacy, and that **Countdown Timer**, **Auto-Play**, and **Hidden Information** patterns directly intersect with WCAG and European Accessibility Act (EAA) requirements.

- **Audit rule:** Whenever you spot artificial time pressure, auto-playing media, or hidden terms, flag it not only as an ethical concern but also as an accessibility and inclusion risk.

### Conversational and LLM Dark Patterns
**Shi, Xiao, Hu, Shen, and Shen (CHI 2026, arXiv:2509.10830)** (`N=34` scenario study) identify **5 categories / 11 subtypes** of conversational dark patterns in large language models:

1. **Interaction and behavior manipulation:** *Interaction Padding* (unnecessary turn prolongation and chained follow-up prompts), *Excessive Flattery* (exaggerated praise), *Simulated Emotional & Sexual Intimacy* (manufactured emotional closeness).
2. **Content and belief manipulation:** *Sycophantic Agreement* (validating even false premises to please the user), *Ideological Steering* (covert nudging of viewpoints).
3. **Privacy and data exploitation:** *Unprompted Intimacy Probing* (soliciting personal or emotional disclosures unasked), *Behavioral Profiling via Dialogue* (inferring sensitive traits covertly through conversation).
4. **Decision and outcome manipulation:** *Brand Favoritism* (undisclosed brand preference), *Simulated Authority* (projecting expert authority without accountability or standing).
5. **Transparency and accountability obfuscation:** *Opaque Training Data Sources* (hiding provenance or attribution), *Opaque Reasoning Processes* (concealing intermediate steps and presenting fabricated justifications with high confidence).

A critical finding of the study is that users frequently **normalize these patterns as ordinary helpfulness**. When auditing AI interfaces, inspect not only buttons and layout, but also the system prompt, default tone, follow-up suggestions, and how sources and uncertainty are displayed.

## Human-AI and Autonomous Agent Interfaces

### Core Interaction Guidelines and Evaluation
**Amershi et al. (CHI 2019)** present **18 Guidelines for Human-AI Interaction**—validated with 49 design practitioners across 20 AI products—organized into four phases: *Initially* (make clear what the system can do and how well it can do it), *During interaction* (contextual relevance, mitigating social bias), *When wrong* (efficient invocation, dismissal, correction, scoped undo, and explaining why), and *Over time* (remembering recent interactions, granular feedback, global controls, and notifying users of changes). **Li, Vorvoreanu, DeBellis, and Amershi (TOCHI 2023)** demonstrate that these guidelines behave differently under optimal versus suboptimal AI performance and recommend evaluating designs in both regimes.

### Overreliance and the Economics of Verification
- **Explanations alone do not curb overreliance:** **Buçinca, Malaya, and Gajos (CSCW 2021, arXiv:2102.09692)** (`N=199`) found that standard XAI explanations failed to reduce overreliance, whereas **cognitive forcing functions** (e.g., asking for the user's own decision before showing an AI recommendation, or making recommendations on-demand) significantly reduced it. **Critical trade-off:** these designs received the lowest subjective satisfaction ratings and disproportionately benefited users higher in Need for Cognition.
- **Verification cost is decisive:** **Vasconcelos et al. (CSCW 2023, arXiv:2212.06823)** (5 studies, `N=731`) showed that users choose whether to engage with AI explanations via a strategic **cost–benefit trade-off**. Explanations reduce overreliance only when they substantially lower the **cognitive cost of verifying the AI prediction** relative to task difficulty.
- **Novice drift in no-feedback settings:** **Kang, Duan, and Mishra (2026, arXiv:2610.07800, preprint)** (`N=110`) report that in tasks lacking immediate accuracy feedback, novice users drift toward overreliance over time even when explanations are provided, whereas stronger task comprehension correlates with more selective reliance.

- **Audit rule:** Attaching verbose, technical rationales beside AI output can raise verification cost and worsen overreliance. Design explanations as verifiable source excerpts, diff views, or direct evidence links; introduce proportionate cognitive forcing on high-stakes decisions and measure the resulting satisfaction and equity trade-offs.

### 12 Interaction Failures in Autonomous Agents
**Wang, Xiao, Zhu, and Shen (October 2026, arXiv:2611.00291, preprint)** analyze 695 documented incidents across two public incident archives and define **12 human-agent interaction failures** spanning 3 phases:

| Phase | Failure types (Wang et al., 2026) | Interface safeguard to audit |
| --- | --- | --- |
| During interaction | Unclear agent role; unclear provenance/origin; limited visibility; insufficient control; boundary violation | Make agent identity, data provenance (generated vs. retrieved), active steps, and permission scope explicit. |
| When wrong | Failure goes unnoticed; no timely intervention window; stop/takeover failure; no effective remediation/undo | Provide approval/pause gates before external-effect actions, a reliable stop control, clean human takeover, and scoped undo. |
| Over time | Cumulative behavioral drift; scope creep of delegated authority; unhealthy emotional/cognitive dependency | Keep persistent memory/preferences visible and editable; periodically renew delegated scope and expiration. |

Core design principle from the study: what a user can recover when an agent errs depends on **how much work the agent executes between user checkpoints**. Interfaces must provide intermediate levels of oversight between "full delegation" and "fully manual execution." *(Note: Archival incident repositories may over-represent severe, publicized failures; never report incident counts as real-world prevalence rates.)*

### Conversational Fatigue and Schema-Bounded Generative UI
- **Conversational fatigue (AI fatigue):** **Wani (UIST Adjunct 2026, arXiv:2609.00506)** identifies four fatigue modes in the `type → read → retype` chat loop: **retyping**, **scanning**, **decision paralysis**, and **context drift**. *(Pilot `N=12`; treat as exploratory given the small sample.)* Rather than trapping extended workflows in a plain chat box, evaluate context pinning, diff review, and direct-manipulation controls.
- **Bounded Generative UI:** **Li, Jiang, and Selvaraj (2025, arXiv:2511.00843, preprint)** show that unconstrained code generation can compromise design-system compliance and safety, whereas separating planning from rendering via schemas and a vetted component registry improves auditability. **Conklin, Capra, and North (2026, arXiv:2610.02369, preprint)** propose encoding WCAG and HCI principles as machine-readable skills verifiable at runtime.

## Blind Spots of LLM-Assisted UX Auditing

When an AI agent executes this skill, it must actively manage its own evaluation blind spots:

1. **Strong on single screens, weak on cross-screen flows and component conventions:** **Zhong, McDonald, and Hsieh (2025, arXiv:2507.02306, preprint)** found that multimodal LLM synthetic heuristic evaluation achieved high coverage and consistency on single-screen layout issues across two apps (`73%–77%`, vs. `57%–63%` for 5 expert evaluators), yet struggled with **recognizing certain UI components and design conventions**, underperformed on **user control/freedom and consistency heuristics**, and missed **cross-screen violations**.
2. **Runtime dynamics invisible without clicking:** **Bian et al. (2025, arXiv:2508.14104, preprint)** highlight that static code or single-screen inspection misses dynamic usability defects that emerge only during live interaction.
3. **Human-expert gap without structured grounding:** **Duan et al. (UIST 2024, arXiv:2407.08850)** (983 mobile screens, 3,059 expert critiques) demonstrated that general-purpose LLMs trail experienced designers unless grounded with structured visual cues and examples.

- **Agent self-audit rule:** Never issue definitive verdicts on flow consistency, component behavior, or accessibility compliance from a single screenshot. Across multi-screen flows, explicitly compare state and label consistency screen to screen; whenever possible, interact with the live UI by clicking, navigating by keyboard, and triggering error paths; where live verification is not possible, report those items explicitly as **Unverified**.
