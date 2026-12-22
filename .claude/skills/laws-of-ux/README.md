# Laws of UX skill (vetted copy)

Advice for Claude Code when designing or reviewing screens: the 30 Laws of UX principles,
accessibility checks, dark-pattern checks and research habits.

## Source

- Upstream: https://github.com/CycleChain/lawofux-skill
- Commit: `666855e0c0b35efc5b48f791389b5e0cf880368b` (2026-12-04)
- Licence: MIT, copyright CycleChain. The original licence is kept in `LICENSE` in this folder.
- Copied and vetted: 2026-12-22. This is a trimmed, edited copy, not the upstream as published.

## What was kept

`SKILL.md` and the nine files in `references/`, edited as listed below.

## What was removed, and why

- `scripts/` (DOM and screenshot probes, a sync script that writes into home-directory skill
  folders) and `evals/` (code that calls outside AI services and runs other programs):
  running code and writing outside the project are not allowed.
- `extensions/`: told the agent to look in home-directory skill folders, and none of the
  supported UI frameworks is used here.
- `examples/`, `docs/`, `assets/`, `.github/`, `agents/` and the upstream READMEs: sample code,
  a website, images, CI files, another vendor's agent config, and install steps that clone into
  global skill folders. None is needed for the advice.
- A/B testing checklists, "guardrail metrics", field telemetry and pre-registered experiments:
  these mean collecting data, which breaks the privacy promises.
- Every instruction to run the removed probe scripts, and every link to removed files.

## What was changed

- A house-rules block at the top of `SKILL.md`: 4.5:1 contrast, nothing under 13px, 44px touch
  targets, visible focus and full keyboard use, colour never the only cue, reduced motion and
  slow fades where a project says so, sentence case, no em dashes in app text, no widows or
  orphans, no dark patterns, and no analytics or tracking.
- The upstream text treats 24px as the touch floor and calls 44px only an AAA goal. That was
  changed to the 44px house floor.
- "Measure", "log" and "track" in the principle cards now mean local checks, manual
  walkthroughs or moderated sessions with consent, never adding in-product logging.

## How to use it

Advice only. This project's `CLAUDE.md`, brief, decisions and rules win wherever this skill
differs. The links in it are citations: they are not fetched automatically. Nothing here installs
or runs anything.
