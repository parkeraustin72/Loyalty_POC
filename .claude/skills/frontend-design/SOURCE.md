# Source: frontend-design

- **Repository:** https://github.com/anthropics/skills
- **Path:** `skills/frontend-design`
- **Commit:** `c82f95bc9d46711013adb11f692bcd915f559ce0` (pinned; every file was checked against its git blob hash)
- **Licence:** Apache 2.0. The upstream licence is in `LICENSE.txt` next to this file.
- **Found via:** the owner's shortlist from a Claude chat (pasted 2026-12-07)
- **Reviewed:** 2026-12-07, independently by Claude Fable and Claude Opus, then decided by the lead (Claude Fable). Both reviewers reached the same verdict. The downloaded copy is in `C:\Jarvis\skills-vetting\anthropics__skills\`.
- **Verdict:** Adopted with edits

## Local changes from upstream
All line numbers refer to the upstream `SKILL.md`.

1. Added the "In Loyalty POC" note after the frontmatter. It covers the reviewers' flags on line 9 ("take aesthetic risk"), line 17 (animations, live demos), line 21 (non-default typefaces, which could pull in remote fonts), line 34 (invented copy) and line 45 (which rules win).
2. Line 59: "Build to a quality floor without announcing it" became "Build to a quality floor, and report any part of it not met". The original conflicts with Rule 12 (fail loud).
3. Line 59: removed the last sentence, which tells the agent to keep its own notes file about past attempts.

## Updating
Treat an update like a dependency update: ask the owner, download the new commit outside the repo, check blob hashes, get two independent reviews, carry these local changes forward, and change it through a PR.
