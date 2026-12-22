# Sources, Scope, and Evidence Boundaries

**Review dates:** Nov 15, 2026 (Laws of UX baseline); **Dec 4, 2026** (extended HCI, arXiv, inclusive/mobile, research, and component docs). **Laws of UX author:** Jon Yablonski. This skill is an independent, attributed design/audit workflow—not an official Laws of UX product or book translation.

## Contents

1. [Reviewed Scope](#reviewed-scope)
2. [Eight Laws of UX Articles Index](#eight-laws-of-ux-articles-index)
3. [Evidence Boundaries](#evidence-boundaries)
4. [Primary Research and Verifications](#primary-research-and-verifications)
5. [Extended HCI and arXiv Research Registry](#extended-hci-and-arxiv-research-registry)
6. [Standards and Technical Guides](#standards-and-technical-guides)
7. [Usage and Maintenance Rules](#usage-and-maintenance-rules)

## Reviewed Scope

- **30 Laws of UX principles:** Reviewed from [lawsofux.com](https://lawsofux.com/) and its [laws index](https://lawsofux.com/laws/) (definitions, Takeaways, Examples, Origins, Further Reading). Individual URLs are cited verbatim on every card in [cognition-and-action.md](cognition-and-action.md) (1–10), [perception-and-mental-models.md](perception-and-mental-models.md) (11–20), and [behavior-and-complexity.md](behavior-and-complexity.md) (21–30).
- **Articles and metadata:** Main text and examples of the 8 articles in [Articles](https://lawsofux.com/articles/); license/ownership from [Info](https://lawsofux.com/info/); scope overview only from [Book](https://lawsofux.com/book/).
- **Extended primary modules:** Supporting HCI/arXiv studies, inclusive/mobile specs, and research protocols live in [hci-research-and-ai-ux.md](hci-research-and-ai-ux.md), [inclusive-and-mobile-ux.md](inclusive-and-mobile-ux.md), and [research-and-experiments.md](research-and-experiments.md); 14 live-verified UI accessibility, platform, and framework docs (inspected Dec 4, 2026) live in [component-best-practices.md](component-best-practices.md).

**Out of scope:** Full book text, translations, posters, shop, interviews, and unread Further Reading links (a listed link never implies full-text review, and historical examples never prove live product behavior). **License (`CC BY-NC-ND 4.0`):** Info declares **CC BY-NC-ND 4.0** for site text and posters. Never copy source prose, artwork, or posters; use concise original summaries, critiques, attribution links, and independent recommendations, without inferring third-party reuse rights.

## Eight Laws of UX Articles Index

| Article | Year | Synthesis location |
| --- | --- | --- |
| [Familiar vs Novel](https://lawsofux.com/articles/2024/familiar-vs-novel/) | 2024 | [perception-and-mental-models.md](perception-and-mental-models.md) |
| [Onboarding for Active Users](https://lawsofux.com/articles/2024/onboarding-for-active-users/) | 2024 | [perception-and-mental-models.md](perception-and-mental-models.md) |
| [Tesler's Law](https://lawsofux.com/articles/2024/teslers-law/) | 2024 | [behavior-and-complexity.md](behavior-and-complexity.md) |
| [UX Psychology: Google Search](https://lawsofux.com/articles/2020/ux-psychology-google-search/) | 2020 | [cognition-and-action.md](cognition-and-action.md) |
| [Peak-End Rule](https://lawsofux.com/articles/2020/peak-end-rule/) | 2020 | [behavior-and-complexity.md](behavior-and-complexity.md) |
| [The Psychology of Design](https://lawsofux.com/articles/2018/the-psychology-of-design/) | 2018 | [perception-and-mental-models.md](perception-and-mental-models.md) *(moved from this file)* |
| [Designing with Occam's Razor](https://lawsofux.com/articles/2017/designing-with-occams-razor/) | 2017 | [perception-and-mental-models.md](perception-and-mental-models.md) |
| [Design Principles for Reducing Cognitive Load](https://lawsofux.com/articles/2015/design-principles-for-reducing-cognitive-load/) | 2015 | [cognition-and-action.md](cognition-and-action.md) |

## Evidence Boundaries

Not every "Law" has equal empirical strength. Calibrate claims across five operational tiers (working boundary, not a formal scientific taxonomy):

| Evidence tier | Examples | Claim-calibration rule |
| --- | --- | --- |
| Experimentally grounded model | Fitts, Hick | Account for modality, task, and lab bounds; never forecast exact UI timings uncalibrated. |
| Perceptual organization principle | Proximity, Similarity, Common Region | Guides perceived grouping; wire semantic/accessible relations separately. |
| Context-dependent behavioral/memory finding | Choice Overload, Peak-End, Goal-Gradient, Zeigarnik | Never guarantee unconditional effects; verify against real tasks. |
| Design/management heuristic or framework | Jakob, Pareto, Parkinson, Tesler, Occam, Postel | Decision framing only—never physical law or conformance mandate. |
| General cognitive construct | Cognitive Load, Working Memory, Mental Model | Separate UI behavior from mental state; never diagnose users from telemetry. |

## Primary Research and Verifications

- **Aesthetics/usability:** [Kurosu and Kashimura, 1995](https://chi1995.acm.org/proceedings/shortppr/mk_bdy.htm) (short paper reviewed). Separate appeal, perceived usability, and objective task performance.
- **Choice overload:** [Scheibehenne, Greifeneder, and Todd, 2010](https://doi.org/10.1086/651235) (abstract: near-zero mean effect, high heterogeneity); [Chernev, Böckenholt, and Goodman, 2015](https://chernev.com/wp-content/uploads/2017/02/ChoiceOverload_JCP_2015.pdf) (author PDF + [publisher abstract](https://www.sciencedirect.com/science/article/pii/S1057740814000916): choice complexity, task difficulty, preference uncertainty, and goal moderate effects). Avoid "no effect" and "fewer always wins."
- **Memory capacity:** [Miller, 1956](https://psychclassics.yorku.ca/Miller/) (university text); [Cowan, 2010](https://pubmed.ncbi.nlm.nih.gov/20445769/) (abstract); [Oberauer, 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6688548/) (review). Separate recall, absolute judgment, chunking, and visible scanning; never derive menu quotas from `7±2`, `3–5`, or `4`.
- **Zeigarnik update:** [Ghibellini and Meier, 2025](https://www.nature.com/articles/s41599-025-05000-w) (publisher search abstract/results; direct page hit cookie redirect). Meta-analysis finds no general memory advantage for unfinished tasks and separates the Ovsiankina resumption tendency; test draft/resume by resumption success.
- **Model/motivation bounds:** [Fitts, 1954](https://doi.org/10.1037/h0055392) (record/abstract + university copy; uncalibrated); [Hick, 1952](https://journals.sagepub.com/doi/10.1080/17470215208416600) (record/abstract; no blanket menu forecasts); [Kivetz, Urminsky, and Zheng, 2006](https://home.uchicago.edu/ourminsky/Goal-Gradient_Illusionary_Goal_Progress.pdf) (PDF; do not extrapolate loyalty cards universally); [Do, Rupert, and Wolford, 2008](https://link.springer.com/article/10.3758/PBR.15.1.96) (open abstract; Peak-End does not excuse neglecting the journey).
- **Postel's boundary:** [IAB RFC 9413](https://www.rfc-editor.org/rfc/rfc9413.html) (informational RFC reviewed). Broad tolerance creates ambiguity and interop risk; UX flexibility never weakens security/business validation. Not a normative UI standard.
- **Bibliographic note (Sweller 1988 vs. 1994):** The Cognitive Load page links *"Cognitive Load Theory, Learning Difficulty, and Instructional Design"* to 1988, whereas the [publisher record](https://www.sciencedirect.com/science/article/abs/pii/0959475294900035) dates it **1994**; Sweller's **1988** paper is [*"Cognitive Load During Problem Solving: Effects on Learning"*](https://doi.org/10.1207/s15516709cog1202_4) (records verified only; omit from routine reports).

## Extended HCI and arXiv Research Registry

Verified **Dec 4, 2026** across [hci-research-and-ai-ux.md](hci-research-and-ai-ux.md), [inclusive-and-mobile-ux.md](inclusive-and-mobile-ux.md), [research-and-experiments.md](research-and-experiments.md), and principle cards. Per Rule #6, each row states publication status and verified access level.

### Motor Interaction, Menus, Aesthetics, Gestalt, and Computational Rationality

| Study | Venue / status | Access seen | Skill role |
| --- | --- | --- | --- |
| [Bi, Li, and Zhai, 2013 — FFitts Law](https://doi.org/10.1145/2470654.2466180) | CHI 2013 (peer-reviewed) | Abstract + bib record | Absolute fingertip precision floor (touch Fitts bound) |
| [Woodward et al., 2020](https://doi.org/10.1145/3399715.3399844) | AVI 2020 (peer-reviewed) | Abstract + bib record | Children (`N=54`) touch Fitts/FFitts variance |
| [MacKenzie, 1992](https://doi.org/10.1207/s15327051hci0701_3) | HCI (peer-reviewed) | Bib record | Foundational HCI Fitts's Law reference |
| [Cockburn, Gutwin, and Greenberg, 2007](https://doi.org/10.1145/1240624.1240723) | CHI 2007 (peer-reviewed) | Abstract + bib record | Novice visual search vs. expert Hick-Hyman menus |
| [Bailly, Lecolinet, and Nigay, 2016](https://doi.org/10.1145/3002171) | ACM CSUR (peer-reviewed) | Abstract + bib record | Visual menu design space and taxonomy |
| [Hamborg, Hülsmann, and Kaspar, 2014](https://doi.org/10.1155/2014/946239) | Adv. HCI (peer-reviewed) | Abstract + bib record | Reverse aesthetic-usability effect (`N=88`) |
| [Tuch et al., 2012](https://doi.org/10.1016/j.chb.2012.03.024) | CHB (peer-reviewed) | Bib record | Usability, aesthetics, and affect interplay |
| [Wagemans et al., 2012](https://doi.org/10.1037/a0029333) | Psych. Bull. (peer-reviewed) | Abstract + bib record | Century review of classical and modern Gestalt |
| [Palmer, 1992](https://doi.org/10.1016/0010-0285(92)90014-s) | Cogn. Psych. (peer-reviewed) | Bib record | Primary Law of Common Region study |
| [Palmer and Rock, 1994](https://doi.org/10.3758/bf03200760) | PBR (peer-reviewed) | Bib record | Primary Law of Uniform Connectedness study |
| [Cockburn, Quinn, and Gutwin, 2015](https://doi.org/10.1145/2702123.2702139) | CHI 2015 (peer-reviewed) | Abstract + bib record | Peak-End preference in interactive software |
| [Harrison, Yeo, and Hudson, 2010](https://doi.org/10.1145/1753326.1753556) / [2012 ch.](https://doi.org/10.4018/978-1-4666-1628-8.ch016) | CHI 2010 / book ch. | Bib record (2010), abstract (2012) | Progress-bar pacing and perceived wait time |
| [Oulasvirta, Jokinen, and Howes, 2022](https://doi.org/10.1145/3491102.3517739) | CHI 2022 (peer-reviewed) | Abstract + bib record | Bounded-optimal computational rationality in HCI |
| [Liao and Holz, 2025](https://doi.org/10.1145/3708359.3712114) | IUI 2025 (peer-reviewed) | Abstract + bib record | Computational-rationality affordance model |
| [Bai, Jin, Zhao, and Oulasvirta, 2026](https://arxiv.org/abs/2603.06006) | arXiv:2603.06006 (preprint) | Abstract | Hierarchical resource rationality in reading/skimming |

### Deceptive Design, Human-AI Agent UX, and LLM Audit Limits

| Study | Venue / status | Access seen | Skill role |
| --- | --- | --- | --- |
| [Mathur et al., 2019](https://arxiv.org/abs/1907.07032) | CSCW 2019 (arXiv:1907.07032) | Abstract + HTML Table 1 | Dark-pattern taxonomy (7 cat., 15 types, 5 attrs) |
| [Gray, Santos, Bielova, and Mildner, 2024](https://doi.org/10.1145/3613904.3642436) | CHI 2024 (peer-reviewed) | Abstract + bib record | 3-tier ontology of 64 dark-pattern types (10 taxonomies) |
| [Pellkvist, Seaborn, and Kojima, 2026](https://arxiv.org/abs/2604.15338) | arXiv:2604.15338 (preprint) | Abstract | WCAG/EAA vs. dark patterns (Countdown, Auto-Play, Hidden Info) |
| [Shi, Xiao, Hu, Shen, and Shen, 2026](https://arxiv.org/abs/2509.10830) | CHI 2026 acc. (arXiv:2509.10830) | Abstract + HTML Table 1 | 5 categories / 11 LLM conversational dark patterns (`N=34`) |
| [Amershi et al., 2019](https://doi.org/10.1145/3290605.3300233) | CHI 2019 (peer-reviewed) | Abstract + bib record | 18 Human-AI guidelines (49 practitioners / 20 products) |
| [Li, Vorvoreanu, DeBellis, and Amershi, 2023](https://doi.org/10.1145/3511605) | TOCHI 2023 (peer-reviewed) | Abstract + bib record | Early eval under optimal and suboptimal AI |
| [Buçinca, Malaya, and Gajos, 2021](https://arxiv.org/abs/2102.09692) | CSCW 2021 (arXiv:2102.09692) | Abstract | Cognitive forcing, overreliance, satisfaction/equity trade-off (`N=199`) |
| [Vasconcelos et al., 2023](https://arxiv.org/abs/2212.06823) | CSCW 2023 (arXiv:2212.06823) | Abstract | AI verification cost-benefit framework (5 studies, `N=731`) |
| [Kang, Duan, and Mishra, 2026](https://arxiv.org/abs/2610.07800) | arXiv:2610.07800 (under review) | Abstract | Novice overreliance drift without feedback (`N=110`) |
| [Wang, Xiao, Zhu, and Shen, 2026](https://arxiv.org/abs/2611.00291) | arXiv:2611.00291 (preprint) | Abstract + HTML Sec. 4 & 6 | 12 human-agent failure modes (695 incidents) & checkpoints |
| [Wani, 2026](https://arxiv.org/abs/2609.00506) | UIST Adj. 2026 (arXiv:2609.00506) | Abstract | 4 chat-fatigue modes (pilot `N=12`; cite small-N caveat) |
| [Li, Jiang, and Selvaraj, 2025](https://arxiv.org/abs/2511.00843) | arXiv:2511.00843 (preprint) | Abstract | Schema/component-constrained generative UI (Portal UX Agent) |
| [Conklin, Capra, and North, 2026](https://arxiv.org/abs/2610.02369) | arXiv:2610.02369 (preprint) | Abstract + HTML headings | Machine-readable HCI/WCAG agent skills |
| [Zhong, McDonald, and Hsieh, 2025](https://arxiv.org/abs/2507.02306) | arXiv:2507.02306 (preprint) | Abstract + HTML Sec. 4.3, 6 & 7 | Multimodal LLM heuristic eval strengths & cross-screen blind spots |
| [Bian et al., 2025](https://arxiv.org/abs/2508.14104) | arXiv:2508.14104 (preprint) | Abstract | Runtime GUI dynamics unseen before clicking |
| [Duan et al., 2024](https://arxiv.org/abs/2407.08850) | UIST 2024 (arXiv:2407.08850) | Abstract | 983 mobile screens / 3,059 critiques (UICrit) & LLM critique gaps |

### Inclusive, Mobile, and UX Measurement Sources

| Study / source | Venue / status | Access seen | Skill role |
| --- | --- | --- | --- |
| [W3C COGA — Making Content Usable, 2021](https://www.w3.org/TR/coga-usable/) | W3C WG Note (informative; not WCAG) | W3C doc / headings (abstract, status, 8 objectives) | 8 cognitive and learning accessibility objectives |
| [WCAG 2.2 — Text Spacing (1.4.12)](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html) | W3C WAI Understanding (AA) | W3C doc / headings | Line, paragraph, letter, and word spacing resilience |
| [WCAG 2.2 — Timing Adjustable (2.2.1)](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html) | W3C WAI Understanding (A) | W3C doc / headings | Timeout extension and time-pressure mitigation |
| [WCAG 2.2 — Animation (2.3.3)](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) | W3C WAI Understanding (AAA) | W3C doc / headings | Motion reduction (`prefers-reduced-motion`) |
| [WCAG 2.2 — Dragging (2.5.7)](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) | W3C WAI Understanding (AA) | W3C doc / headings | Single-pointer drag alternatives |
| [Apple HIG — Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) | Platform guide (Apple) | Page + DocC JSON text | `44×44 pt` targets, Dynamic Type, Reduce Motion |
| [Apple HIG — Right to Left](https://developer.apple.com/design/human-interface-guidelines/right-to-left) | Platform guide (Apple) | Page + DocC JSON text | RTL directional mirroring vs. universal objects |
| [Android Accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps) / [Material 3 Structure](https://m3.material.io/foundations/designing/structure) / [RTL](https://m3.material.io/foundations/layout/bidirectionality-rtl) | Platform guide (Google) | Android text (`48×48 dp`) + M3 headings | `48×48 dp` touch floor and RTL layout rules |
| [Hoober, 2013](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php) & [2017](https://www.uxmatters.com/mt/archives/2017/03/design-for-fingers-touch-and-people-part-1.php) | UXmatters (field obs.; not peer-reviewed) | Article pages | Mobile grip distribution (`1,333` obs.) & dynamic thumb reach |
| [W3C i18n — Text size](https://www.w3.org/International/articles/article-text-size) & [qa-html-dir](https://www.w3.org/International/questions/qa-html-dir) | W3C i18n (informative) | W3C doc / headings | Translation expansion ratios & HTML `dir` RTL markup |
| [Unicode FAQ — Case Mapping](https://www.unicode.org/faq/casemap_charprop.html) | Unicode Consortium (FAQ) | Article page | Locale case-folding (e.g., Turkish/Azeri/Lithuanian `İ/i/I/ı`) |
| [Sauro and Dumas, 2009](https://doi.org/10.1145/1518701.1518946) | CHI 2009 (peer-reviewed) | Abstract + bib record | Post-task single-item SEQ comparison (`N=26`) |
| [Lewis, Utesch, and Maher, 2013](https://doi.org/10.1145/2470654.2481287) | CHI 2013 (peer-reviewed) | Abstract + bib record | 2-item UMUX-Lite (reliability `.82–.83`, SUS `r=.81`) |
| [Brooke, 1996](https://doi.org/10.1201/9781498710411-35) | *Usability Eval. in Industry* (peer-reviewed ch.) | Abstract + bib record | 10-item SUS (0–100; not a percentage) |
| [Hart and Staveland, 1988](https://doi.org/10.1016/S0166-4115%2808%2962386-9) & [Hart, 2006](https://doi.org/10.1177/154193120605000909) | *Adv. Psych.* 1988 / HFES 2006 (peer-reviewed) | Bib record (1988), abstract (2006) | 6-dim NASA-TLX & 550-study 20-year review (Raw TLX) |
| [Nielsen and Landauer, 1993](https://doi.org/10.1145/169059.169166) | INTERCHI 1993 (peer-reviewed) | Abstract + bib record | Poisson issue-discovery model (11 studies) |
| [Faulkner, 2003](https://doi.org/10.3758/BF03195514) | BRMIC (peer-reviewed) | Abstract + bib record | 5-user variance (`55%–99%`) across 60 users (`80%+` @10, `95%+` @20) |

## Standards and Technical Guides

[WCAG 2.2](https://www.w3.org/TR/WCAG22/) is the normative web accessibility standard. Links in [interface-playbook.md](interface-playbook.md#accessibility-verification) and [inclusive-and-mobile-ux.md](inclusive-and-mobile-ux.md) cover selected W3C Understanding docs, WAI-ARIA APG, W3C i18n, and [W3C COGA](https://www.w3.org/TR/coga-usable/) (Group Note); never equate informative notes or Apple HIG / Android / Material 3 guidelines with normative WCAG criteria. This skill does not cover all WCAG criteria. For the 14 live-verified UI accessibility, platform, and cross-framework docs, see [component-best-practices.md](component-best-practices.md).

[web.dev INP](https://web.dev/articles/inp) is the primary reference for web responsiveness (keep next-paint separate from job completion; re-verify thresholds if updated). Attribute NN/G, A List Apart, and practitioner posts as author analyses—anchor conformance checks to W3C, RFC, or primary studies.

## Usage and Maintenance Rules

1. Cite only principles actually used per finding; never dump all 30 links.
2. Separate *"source states"*, *"recommended for this task"*, and *"observed in testing"*.
3. Never invent rates, thresholds, or causal claims; label expected impact as a hypothesis.
4. Re-verify primary sources for live product behavior, updated standards, or new evidence; old screenshots never prove current behavior.
5. Update the 30-principle scope and routes if Laws of UX adds principles; never treat this snapshot as permanent.
6. State exact access seen for partial/gated sources (full text, abstract, bib record, or link only); never cite unread works as verified proof.
7. For disputed claims, still specify evaluation: user task, observable acceptance criteria, and measurement.
