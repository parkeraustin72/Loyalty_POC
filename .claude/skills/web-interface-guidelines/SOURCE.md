# Source: web-interface-guidelines

- **Repository:** https://github.com/vercel-labs/web-interface-guidelines
- **Path:** `AGENTS.md` (installed here as `SKILL.md`)
- **Commit:** `434b7f91364665f2f733b310ec54809bf8f37937` (pinned; every file was checked against its git blob hash)
- **Licence:** MIT. The upstream licence is in `LICENSE` next to this file.
- **Found via:** the owner's shortlist from a Claude chat (pasted 2026-12-07)
- **Reviewed:** 2026-12-07, independently by Claude Fable and Claude Opus, then decided by the lead (Claude Fable). Both reviewers reached the same verdict. The downloaded copy is in `C:\Jarvis\skills-vetting\vercel-labs__web-interface-guidelines\`.
- **Verdict:** Adopted with edits
- **Not installed:** the repository's `install.sh`, `command.md` and `README.md` were never downloaded. The upstream `web-design-guidelines` skill wrapper is not used because it fetches the rules from a remote URL on each run.

## Local changes from upstream
All line numbers refer to the upstream `AGENTS.md`.

1. Added skill frontmatter (`name`, `description`) and the "In Loyalty POC" note, so Claude Code loads the file as a skill. The note limits the MUST rules to code a task touches (reviewers' flags on lines 33, 40, 47 and 127).
2. Removed rules tied to React or another framework: line 22 (hydration-safe inputs), line 122 (React DevTools/React Scan), line 126 (controlled and uncontrolled inputs) and lines 141-144 (the Hydration section).
3. Line 42: `<a>`/`<Link>` became `<a>`.
4. Lines 114-115: Tailwind class names became the plain CSS they stand for (`text-overflow: ellipsis`, `line-clamp`, `overflow-wrap: break-word`, `min-width: 0`).
5. Removed line 130 (`preconnect` for CDN domains): the POC loads nothing from third-party hosts without the owner's approval.
6. Line 153: "prefer APCA over WCAG 2" became "Meet WCAG 2.2 AA contrast (4.5:1 text; 3:1 large text and UI components)". The `a11y` skill and the review checklist use WCAG 2.2 AA, which is the standard the law refers to; one rule is kept instead of two (Rule 7).

## Lead decisions where the reviewers differed
- Line 125 (mutations under 500 ms): one reviewer proposed deleting it as a backend concern. Kept: it is a target, not an action.
- Line 7 (link to the WAI-ARIA patterns): one reviewer proposed plain text. Kept: it is a reference to the W3C and nothing tells the agent to fetch it.

## Updating
Treat an update like a dependency update: ask the owner, download the new commit outside the repo, check blob hashes, get two independent reviews, carry these local changes forward, and change it through a PR.
