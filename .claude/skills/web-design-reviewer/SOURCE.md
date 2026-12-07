# Source: web-design-reviewer

- **Repository:** https://github.com/github/awesome-copilot
- **Path:** `skills/web-design-reviewer`
- **Commit:** `8d5f0a6ce22af2bf95525d1a547fc59793f5cf9e` (pinned; every file was checked against its git blob hash)
- **Licence:** MIT. The upstream licence is in `LICENSE` next to this file.
- **Found via:** the owner's shortlist from a Claude chat (pasted 2026-12-07)
- **Reviewed:** 2026-12-07, independently by Claude Fable and Claude Opus, then decided by the lead (Claude Fable). Both reviewers reached the same verdict. The downloaded copy is in `C:\Jarvis\skills-vetting\github__awesome-copilot\`.
- **Verdict:** Adopted with edits (heavy)

## Local changes from upstream
All line numbers refer to the upstream files.

### `SKILL.md`
1. Lines 3 and 8: the description and intro no longer say the skill reviews remote sites or fixes source on its own. Added the "In Loyalty POC" note.
2. Lines 24-25: removed staging and production as review targets; local development host only.
3. Line 27: "Browser automation" became the Claude desktop app's built-in browser.
4. Line 40 (flowchart) and Step 3: added an approval gate. Issues are reported with proposed fixes, and source is edited only when the task asked for fixes or the owner approves.
5. Line 104: page traversal is limited to the same origin.
6. Lines 177 and 181: the Copilot tool names `grep_search` and `semantic_search` became Grep and Glob.
7. Lines 291-326: removed the Playwright MCP reference implementation (including the `npx -y @playwright/mcp@latest` config, an unpinned package install) and the list of other automation tools. Replaced with a table mapping each capability to a built-in browser tool.
8. Lines 337 and 342: confirmation is needed for any source edit the task did not ask for, not only "major changes"; no refactoring beyond the reported issue.
9. Lines 362, 367 and 369: ask before running a build; revert only your own edit; removed "Consider using CSS Modules or scoped styles" (an architecture change).

### `references/framework-fixes.md`
1. Added the "In Loyalty POC" note: the spacing and z-index token examples are used only when the task asks.
2. Lines 9-23: the overflow fix no longer uses `overflow-x: hidden`, which hides the bug and clips reflowed content. It now fixes the overflowing element.
3. Removed lines 87-363: Tailwind, React + CSS Modules, styled-components / Emotion, Vue and Next.js sections.
4. Removed lines 434-439: a focus ring that replaces the outline with a half-transparent shadow, which can fail 3:1 contrast and disappears in forced-colors mode.
5. Removed lines 468-475: "Checking Contrast Ratio", which only pointed to an external site and browser extensions.

### `references/visual-checklist.md`
1. Line 50: `(...)` became `(…)`, matching `web-interface-guidelines`.
2. Line 67: the large-text threshold was wrong ("18px+ bold or 24px+"); it now matches WCAG (18pt / 24px, or 14pt / 18.67px bold).
3. Line 187: removed "(if possible)"; reduced motion is required.
4. Removed lines 216-236: "Verification Tools" (browser extensions, Playwright, and Percy / Chromatic, which upload screenshots to a cloud service).

## Updating
Treat an update like a dependency update: ask the owner, download the new commit outside the repo, check blob hashes, get two independent reviews, carry these local changes forward, and change it through a PR.
