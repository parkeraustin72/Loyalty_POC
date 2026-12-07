# Source: a11y

- **Repository:** https://github.com/github/awesome-copilot
- **Path:** `instructions/a11y.instructions.md` (installed here as `SKILL.md`)
- **Commit:** `8d5f0a6ce22af2bf95525d1a547fc59793f5cf9e` (pinned; every file was checked against its git blob hash)
- **Licence:** MIT. The upstream licence is in `LICENSE` next to this file.
- **Found via:** the owner's shortlist from a Claude chat (pasted 2026-12-07)
- **Reviewed:** 2026-12-07, independently by Claude Fable and Claude Opus, then decided by the lead (Claude Fable). Both reviewers reached the same verdict. The downloaded copy is in `C:\Jarvis\skills-vetting\github__awesome-copilot\`.
- **Verdict:** Adopted with edits

## Local changes from upstream
All line numbers refer to the upstream `a11y.instructions.md`.

1. Lines 1-4: the Copilot frontmatter (`applyTo: '**'`) became Claude Code skill frontmatter (`name`, `description`), so the file loads for UI work instead of for every file. Added the "In Loyalty POC" note, which covers the flags on lines 12-13 (fix timing), lines 90-98 (unverified legal summary) and V5 (reduced motion is treated as required).
2. Line 128: removed the Next.js and Vue/Nuxt sentences; the Angular one is kept.
3. Line 422: "Use reCAPTCHA v3 (invisible), hCaptcha accessibility mode, or alternative authentication" became "Avoid puzzle CAPTCHAs; offer an accessible alternative". The original recommends third-party services.
4. Line 443: "#999 on #fff is ~2.5:1" became "~2.8:1" (the ratio is 2.85:1).
5. Removed lines 531-564 (React / Next.js, RX1-RX4) and lines 609-645 (Vue, VU1-VU3). The Angular section (NG1-NG4) is kept.
6. NG2 and NG3: added one line each saying `@angular/cdk` needs the owner's approval before install, with the native fallback.

## Not checked
The legal dates and fines in "Legal Enforcement Context" were not verified against the sources.

## Updating
Treat an update like a dependency update: ask the owner, download the new commit outside the repo, check blob hashes, get two independent reviews, carry these local changes forward, and change it through a PR.
